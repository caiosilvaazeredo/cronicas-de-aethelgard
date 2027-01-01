import { describe, expect, it, vi } from 'vitest';
import '../test/setup-node';
vi.mock('phaser', async () => await import('../test/phaser-stub'));

const { clean, DEFAULTS, resetSettings, setSetting, speechMs, textPx, textScale } = await import('./settings');

describe('configurações lidas do navegador', () => {
  it('arquivo estragado volta ao padrão', () => {
    for (const v of [null, 1, 'x', [], [1, 2]]) expect(clean(v)).toEqual(DEFAULTS);
  });
  it('opção com tipo errado volta ao padrão; as boas ficam', () => {
    const s = clean({ music: 3, shake: 'muito', flashes: 0, keys: null, pad: [1], brightness: NaN, quips: false, extra: 1 });
    expect(s.music).toBe(3);
    expect(s.quips).toBe(false);
    expect(s.shake).toBe(DEFAULTS.shake);
    expect(s.flashes).toBe(DEFAULTS.flashes);
    expect(s.keys).toEqual({});
    expect(s.pad).toEqual({});
    expect(s.brightness).toBe(DEFAULTS.brightness);
    expect('extra' in s).toBe(false);
  });
  it('teclas trocadas pelo jogador continuam', () => {
    const keys = { 'kb-full': { jump: [32] } };
    expect(clean({ keys }).keys).toEqual(keys);
  });
  it('número fora do que o menu deixa escolher volta ao padrão', () => {
    const bad = clean({ brightness: 0, shake: -3, master: 11, textSpeed: 9, touchSize: 1.5, resolution: 5, bestOf: 4, music: 2 });
    expect(bad.brightness).toBe(DEFAULTS.brightness);
    expect(bad.shake).toBe(DEFAULTS.shake);
    expect(bad.master).toBe(DEFAULTS.master);
    expect(bad.textSpeed).toBe(DEFAULTS.textSpeed);
    expect(bad.touchSize).toBe(DEFAULTS.touchSize);
    expect(bad.resolution).toBe(DEFAULTS.resolution);
    expect(bad.bestOf).toBe(DEFAULTS.bestOf);
    expect(bad.music).toBe(2);
    // As pontas de cada faixa valem.
    const ok = clean({ brightness: 5, shake: 0, touchOpacity: 2, textSpeed: 3, resolution: 4, houseStyle: 0, bestOf: 1 });
    expect([ok.brightness, ok.shake, ok.touchOpacity, ok.textSpeed, ok.resolution, ok.houseStyle, ok.bestOf]).toEqual([5, 0, 2, 3, 4, 0, 1]);
    expect(clean({ bestOf: 5 }).bestOf).toBe(5);
  });

  it('os valores padrão passam na própria limpeza', () => {
    expect(clean(DEFAULTS)).toEqual(DEFAULTS);
  });

  it('aba AJUDA: tamanho do texto e tiro automático com lixo voltam ao padrão', () => {
    expect(DEFAULTS.textSize).toBe(0);
    expect(DEFAULTS.autoFire).toBe(false);
    expect(clean({ textSize: 3 }).textSize).toBe(0);
    expect(clean({ textSize: 1.5 }).textSize).toBe(0);
    expect(clean({ textSize: '2' }).textSize).toBe(0);
    expect(clean({ textSize: 2 }).textSize).toBe(2);
    expect(clean({ autoFire: 1 }).autoFire).toBe(false);
    expect(clean({ autoFire: true }).autoFire).toBe(true);
  });
});

describe('tamanho do texto', () => {
  // Sem navegador: um `document` mínimo para o applySettings().
  const g = globalThis as unknown as { document?: { querySelector?: () => null } };
  g.document ??= {};
  g.document.querySelector ??= () => null;
  it('com 100% os px ficam iguais aos de antes; 125% e 150% crescem com teto', () => {
    resetSettings();
    expect(textScale()).toBe(1);
    expect([textPx(17), textPx(15), textPx(27, 1.25), textPx(40, 1.25)]).toEqual(['17px', '15px', '27px', '40px']);
    setSetting('textSize', 1);
    expect(textPx(17)).toBe('21px');
    expect(textPx(27, 1.25)).toBe('34px');
    setSetting('textSize', 2);
    expect(textPx(17)).toBe('26px');
    // A visual novel não passa de 125% (a caixa deitada só cabe 3 linhas).
    expect(textPx(27, 1.25)).toBe('34px');
    resetSettings();
  });
  it('ajudas motoras: desligadas por padrão e com lixo no lugar', () => {
    const s = clean({ safetyNet: 'sim', boneShield: 1 });
    expect([s.safetyNet, s.boneShield, DEFAULTS.safetyNet, DEFAULTS.boneShield]).toEqual([false, false, false, false]);
  });
  it('tempo das falas segue a velocidade do texto', () => {
    expect([0, 1, 2, 3].map((v) => (setSetting('textSpeed', v), speechMs(1000)))).toEqual([1600, 1000, 850, 850]);
    resetSettings();
  });
});
