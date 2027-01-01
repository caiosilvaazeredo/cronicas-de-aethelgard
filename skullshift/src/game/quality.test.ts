import { describe, expect, it, vi } from 'vitest';
import '../test/setup-node';
vi.mock('phaser', async () => await import('../test/phaser-stub'));

const { clean, DEFAULTS, imageFilter, SFX_PART } = await import('./settings');
const { AUTO, AutoQuality, CUSTOM, DrawGate, GFX_KEYS, presetOf, PRESETS, presetValues } = await import('./quality');
const { drawSize } = await import('../ui/hires');

describe('opções novas: saneamento', () => {
  it('ajustes antigos (sem as chaves novas) carregam como a predefinição ALTA, o jogo de sempre', () => {
    const old = clean({ music: 3, hires: true, brightness: 12 });
    expect([old.music, old.brightness]).toEqual([3, 12]);
    expect(presetOf(old)).toBe(2);
    expect([old.fpsCap, old.perf, old.windowMode, old.vsync, old.bgSound, old.contrast, old.saturation]).toEqual([0, 0, 0, true, true, 10, 10]);
  });
  it('quem tinha a alta resolução desligada continua com ela desligada', () => {
    const old = clean({ hires: false });
    expect(old.hires).toBe(false);
    expect(presetOf(old)).toBe(CUSTOM);
    // No celular ela não existe: conta como ALTA.
    expect(presetOf(old, false)).toBe(2);
  });
  it('lixo e valor fora da faixa voltam ao padrão', () => {
    const s = clean({ renderScale: 9, particles: -1, shadows: '2', layers: 1.5, weather: null, glow: 1, textRes: 3, fpsCap: 60, contrast: 0, saturation: 16, perf: NaN, windowMode: 3, monitor: 99, vsync: 'n', sfxUi: 11, gfxAuto: 'sim' });
    for (const k of ['renderScale', 'particles', 'shadows', 'layers', 'weather', 'glow', 'textRes', 'fpsCap', 'contrast', 'saturation', 'perf', 'windowMode', 'monitor', 'vsync', 'sfxUi', 'gfxAuto'] as const) expect(s[k], k).toBe(DEFAULTS[k]);
  });
  it('contraste nunca apaga a tela; cor pode ir a zero', () => {
    expect(clean({ contrast: 5, saturation: 0 })).toMatchObject({ contrast: 5, saturation: 0 });
    expect(imageFilter({ brightness: 10, contrast: 10, saturation: 10 })).toBe('');
    expect(imageFilter({ brightness: 12, contrast: 9, saturation: 0 })).toBe('brightness(1.2) contrast(0.9) saturate(0)');
  });
  it('todo efeito sonoro pertence a uma das três partes', () => {
    for (const p of Object.values(SFX_PART)) expect(['sfxUi', 'sfxHits', 'sfxAmb']).toContain(p);
  });
});

it('ao abrir, os ajustes guardados valem de verdade', async () => {
  window.localStorage.setItem('skullshift.settings.v1', JSON.stringify({ music: 3, brightness: 12, vibrate: false }));
  vi.resetModules();
  const again = await import('./settings');
  expect(again.settings()).toEqual({ ...again.DEFAULTS, music: 3, brightness: 12, vibrate: false });
  window.localStorage.removeItem('skullshift.settings.v1');
});

describe('predefinições', () => {
  it('cada uma passa na limpeza e é reconhecida pelos valores', () => {
    PRESETS.forEach((p, i) => {
      const s = clean({ ...DEFAULTS, ...presetValues(i) });
      expect(s).toMatchObject(p);
      expect(presetOf(s)).toBe(i);
    });
  });
  it('nenhuma mexe em opção que não seja gráfica', () => {
    PRESETS.forEach((p, i) => expect(Object.keys(presetValues(i)).filter((k) => k !== 'gfxAuto').sort()).toEqual(Object.keys(p).sort()));
    expect([...GFX_KEYS].sort()).toEqual(Object.keys(PRESETS[0]).sort());
    for (const k of ['motionFx', 'flashes', 'shake', 'fpsCap']) expect(GFX_KEYS as readonly string[]).not.toContain(k);
  });
  it('do mais leve para o mais pesado, nenhuma opção diminui (fora a suavização)', () => {
    for (let i = 1; i < PRESETS.length; i++) for (const k of GFX_KEYS) if (k !== 'smooth') expect(Number(PRESETS[i][k]), `${i} ${k}`).toBeGreaterThanOrEqual(Number(PRESETS[i - 1][k]));
  });
  it('mexer numa opção vira PERSONALIZADA; a automática guarda os valores escolhidos', () => {
    expect(presetOf({ ...DEFAULTS, layers: 1 })).toBe(CUSTOM);
    expect(presetValues(AUTO)).toEqual({ gfxAuto: true });
    expect(presetOf({ ...DEFAULTS, gfxAuto: true })).toBe(AUTO);
  });
});

describe('automática', () => {
  const run = (a: InstanceType<typeof AutoQuality>, n: number, ms: (level: number) => number, work = (_l: number) => 3) => {
    const seen: number[] = [];
    for (let i = 0; i < n; i++) if (a.feed(ms(a.level), work(a.level))) seen.push(a.level);
    return seen;
  };
  it('aparelho lento desce um degrau por vez e para no que aguenta', () => {
    const a = new AutoQuality(3);
    expect(run(a, 3000, (l) => (l >= 2 ? 24 : 16.7), () => 12)).toEqual([2, 1]);
  });
  it('um tranco ou a aba escondida não mudam nada', () => {
    const a = new AutoQuality(2);
    for (let i = 0; i < 600; i++) expect(a.feed(i === 50 ? 300 : i === 200 ? 5000 : 16.7, 12)).toBe(false);
  });
  it('só sobe com folga, e sem folga fica', () => {
    expect(run(new AutoQuality(1), 1200, () => 16.7, () => 2)).toEqual([2, 3]);
    expect(run(new AutoQuality(1), 6000, () => 16.7, () => 12)).toEqual([]);
  });
  it('não oscila: a subida que não deu certo demora cada vez mais para ser tentada', () => {
    // ALTA cabe; ULTRA derruba para 40 quadros. Dez minutos de jogo.
    const a = new AutoQuality(2);
    const at: number[] = [];
    for (let i = 0; i < 36000; i++) if (a.feed(a.level === 3 ? 25 : 16.7, 3) && a.level === 3) at.push(i);
    expect(at.length).toBeLessThanOrEqual(5);
    for (let k = 2; k < at.length; k++) expect(at[k] - at[k - 1]).toBeGreaterThan((at[k - 1] - at[k - 2]) * 1.5);
    expect(a.level).toBe(2);
  });
  it('abaixo de 30 quadros desce já na primeira medida', () => {
    const a = new AutoQuality(2);
    expect(run(a, 120, () => 50, () => 40)).toEqual([1]);
  });
});

describe('limite de quadros', () => {
  const count = (hz: number, fps: number) => {
    const g = new DrawGate();
    let n = 0;
    for (let i = 0; i < hz * 10; i++) if (g.due(1000 + (i * 1000) / hz, fps)) n++;
    return n / 10;
  };
  it('desenha no limite em monitores de 60, 144 e 240 Hz', () => {
    expect(count(60, 30)).toBeCloseTo(30, 0);
    for (const hz of [60, 144, 240]) expect(Math.abs(count(hz, 60) - 60), `${hz}`).toBeLessThan(1.2);
    expect(Math.abs(count(240, 120) - 120)).toBeLessThan(1.5);
    expect(count(60, 120)).toBeCloseTo(60, 0);
    expect(count(144, 0)).toBe(144);
  });
  it('depois de uma parada não desenha em rajada para compensar', () => {
    const g = new DrawGate();
    g.due(0, 30);
    expect(g.due(5000, 30)).toBe(true);
    expect(g.due(5010, 30)).toBe(false);
  });
});

it('tela de desenho: escala por cima da base, com teto de 3× e da área do aparelho', () => {
  expect(drawSize(1280, 720, 1, 1)).toEqual([1280, 720]);
  expect(drawSize(1280, 720, 1, 0.5)).toEqual([640, 360]);
  expect(drawSize(1280, 720, 1.5, 1.5)).toEqual([2880, 1620]);
  expect(drawSize(1280, 720, 4, 1)[0]).toBe(3840);
  const [w, h] = drawSize(1280, 2770, 3, 1.5);
  expect(w * h).toBeLessThanOrEqual(16_010_000);
});
