import { describe, expect, it, vi } from 'vitest';
vi.mock('./settings', () => ({ audio: () => null, settings: () => ({ master: 8, music: 6, sfx: 8 }) }));
import { DORIAN, GUI_LO, OCA_HI, OCA_LO, compile, hash, parseChord, parseLead, type Bar, type Theme } from './score';
import { composeMenu } from './themes/menu';
import { COVER } from './themes/niveis';

const { THEMES } = await import('./music');
const real = (bars: Bar[]) => bars.flatMap((b) => b.events.filter((e) => e.lead));
const force = (bars: Bar[]) => bars.flatMap((b) => b.events.filter((e) => !e.layer)).reduce((s, e) => s + (e.vel / 100) ** 2 * (e.inst === 'golpe' ? 0.6 : 1), 0) / bars.length;

describe('escrita das partituras', () => {
  it('lê graus, oitavas, acidentes, pausas e apojaturas', () => {
    const [[a, b, c, d]] = parseLead("1:2 ^b3' -:2 5,", DORIAN, 6);
    expect(a).toMatchObject({ at: 0, len: 2, semi: 0 });
    expect(b).toMatchObject({ at: 2, len: 1, semi: 14, grace: true });
    expect(c.semi).toBeNull();
    expect(d).toMatchObject({ at: 5, semi: -5 });
  });
  it('avisa compasso que não fecha e nota inválida', () => {
    expect(() => parseLead('1:2 3', DORIAN, 6, 'X')).toThrow(/X compasso 1/);
    expect(() => parseLead('9:6', DORIAN, 6)).toThrow(/inválida/);
    expect(() => parseChord('9', DORIAN)).toThrow(/inválido/);
  });
  it('acordes da escala e forçados', () => {
    expect(parseChord('1', DORIAN).tones).toEqual([0, 3, 7]);
    expect(parseChord('5M7', DORIAN).tones).toEqual([7, 11, 14, 17]);
    expect(parseChord('b2', DORIAN).tones[0]).toBe(1);
  });
});

describe('recursos do motor', () => {
  const song = (sec: Partial<Theme['sections'][string]>, more: Partial<Theme> = {}): Theme => ({
    bpm: 100, root: 57, mode: DORIAN, meter: 4, form: ['A'],
    sections: { A: { lead: '1:8 | 5:8', chords: '1 4', groove: 'arpejo', dyn: 0.5, ...sec } }, ...more,
  });
  const gui = (b: Bar) => b.events.filter((e) => e.inst === 'guitar' && !e.layer);
  it('acordes com sétima maior, nona, diminuto e baixo invertido', () => {
    expect(parseChord('47M', DORIAN).tones).toEqual([5, 9, 12, 16]);
    expect(parseChord('19', DORIAN).tones).toEqual([0, 3, 7, 14]);
    expect(parseChord('7o', DORIAN).tones).toEqual([10, 13, 16]);
    expect(parseChord('1.b7', DORIAN).bass).toBe(9);
    expect(parseChord('5M', DORIAN).bass).toBeUndefined();
  });
  it('o baixo invertido é o que o violão toca no 1º tempo', () => {
    const low = (ch: string) => Math.min(...gui(compile(song({ chords: `${ch} 4` })).stages[0][0]).filter((e) => e.at < 0.1).map((e) => e.midi)) % 12;
    expect(low('1')).toBe(57 % 12);
    expect(low('1.3')).toBe((57 + 3) % 12);
  });
  it('baixo que desce por grau desce até o fim (o Mi não pula para a oitava de cima)', () => {
    const c = compile(song({ lead: '1:8 | 5:8 | 4:8 | 5:8', chords: '1 5m.b7 4.b6 5M' }, { root: 45 })).stages[0];
    const low = c.map((b) => Math.min(...gui(b).filter((e) => e.at < 0.1).map((e) => e.midi)));
    for (let i = 1; i < low.length; i++) expect(low[i], low.join(' ')).toBeLessThan(low[i - 1]);
  });
  it('a voz escrita do violão entra e a levada cala na região dela', () => {
    const b = compile(song({ gui: '1,:4 5,:4 | -:8' })).stages[0][0];
    expect(gui(b).filter((e) => e.midi === 45 && e.at === 0)).toHaveLength(1);
    expect(() => compile(song({ gui: '1:8' }))).toThrow(/violão com 1/);
  });
  it('voltas ímpares: melodia e ordem próprias, com o mesmo tamanho', () => {
    const c = compile(song({ leadAlt: '1:8 | 4:8' }));
    expect(real(c.stages[0])[1].midi).not.toBe(real(c.alts[0])[1].midi);
    const B = { lead: '3:8', chords: '1', groove: 'arpejo' as const, dyn: 0.5 };
    const two = { ...song({}), form: ['A', 'B'], formAlt: ['B', 'A'] };
    two.sections = { ...two.sections, B };
    expect(compile(two).alts[0].map((b) => b.section)).toEqual(['B', 'A', 'A']);
    expect(() => compile({ ...two, formAlt: ['A'] })).toThrow(/formAlt com 2/);
  });
  it('dyn em rampa cresce', () => {
    const [a, b] = compile(song({ dyn: [0.1, 1] })).stages[0];
    expect(Math.max(...gui(b).map((e) => e.vel))).toBeGreaterThan(Math.max(...gui(a).map((e) => e.vel)));
  });
  it('a corda não soa por cima do acorde seguinte', () => {
    for (const [t, th] of Object.entries(THEMES) as Array<[string, Theme]>) {
      const bars = compile(th).stages.flatMap((s) => s);
      const bad = bars.slice(0, -1).filter((b, i) => bars[i + 1].section === b.section && gui(b).some((e) => e.at + e.len > b.size + 0.1 && !bars[i + 1].chordPcs.includes(e.midi % 12)));
      expect(bad.length, t).toBe(0);
    }
  });
});

describe('menu: música aprovada', () => {
  it('nota por nota igual ao retrato', () => {
    const txt = [false, true].map((alt) => composeMenu(alt).map((b) => b.events.map((e) => [e.inst, e.at.toFixed(4), e.midi, e.len.toFixed(4), e.vel, e.layer ?? ''].join(',')).join(';')).join('|')).join('#');
    expect(hash(txt)).toBe(678953023);
  });
});

describe.each(Object.entries(THEMES) as Array<[string, Theme]>)('tema %s', (track, th) => {
  const variants = [undefined, ...new Set([...Object.keys(th.levels ?? {}), ...(COVER[track as keyof typeof COVER] ?? [])])];
  const all = variants.map((v) => ({ v, c: compile(th, v) }));
  it('todas as fases do tema têm um jeito próprio', () => {
    expect((COVER[track as keyof typeof COVER] ?? []).filter((id) => !th.levels?.[id])).toEqual([]);
  });
  it('só ocarina, violão e golpe, dentro das regiões', () => {
    // Um expect por tema (um por nota estourava o tempo com a máquina cheia).
    const range: Record<string, [number, number]> = { ocarina: [OCA_LO, OCA_HI], guitar: [GUI_LO, 76], golpe: [-Infinity, Infinity] };
    const ok = (e: { inst: string; midi: number; vel: number }) => !!range[e.inst] && (e.inst === 'golpe' || (e.midi >= range[e.inst][0] && e.midi <= range[e.inst][1])) && e.vel > 0 && e.vel <= 127;
    const bad = all.flatMap(({ v, c }) => [c.intro, ...c.stages, ...c.alts].flat().flatMap((b) => b.events.filter((e) => !ok(e)).map((e) => `${v}: ${JSON.stringify(e)}`)));
    expect(bad).toEqual([]);
  });
  it('a melodia apoia no acorde e não dá saltos impossíveis', () => {
    for (const { v, c } of all) {
      const bars = [...c.stages, ...c.alts].flat();
      const strong = bars.flatMap((b) => b.events.filter((e) => e.lead && e.at < 0.1 && e.len > 0.18).map((e) => b.chordPcs.includes(e.midi % 12)));
      expect(strong.filter(Boolean).length / Math.max(1, strong.length), `${track}:${v}`).toBeGreaterThanOrEqual(0.7);
      const l = real(c.stages.flat()).filter((e) => e.len > 0.18);
      for (let i = 1; i < l.length; i++) expect(Math.abs(l[i].midi - l[i - 1].midi), `${track}:${v} nota ${i}`).toBeLessThanOrEqual(14);
    }
  });
  it('nunca fica muda e tem camada calma e tensa em todo compasso', () => {
    for (const { c } of all)
      for (const b of c.stages.flat()) {
        expect(b.events.filter((e) => !e.layer).length).toBeGreaterThan(2);
        expect(b.events.some((e) => e.layer === 'calm')).toBe(true);
        expect(b.events.some((e) => e.layer === 'tense')).toBe(true);
      }
  });
  if (th.stages) it('cada etapa cresce em relação à primeira', () => {
    for (const { v, c } of all) {
      if (c.stages.length < 2) continue;
      const f = c.stages.map(force);
      for (const x of f.slice(1)) expect(x, `${track}:${v} ${f.map((n) => n.toFixed(1))}`).toBeGreaterThan(f[0]);
    }
  });
});

describe('voo: música que cresce', () => {
  it('etapas de cada voo: decolagem, ondas, auge e chefe (com chefe de verdade, uma por parte da vida)', () => {
    for (const id of COVER.flight!) {
      const f = compile(THEMES.flight, id).stages.map(force);
      const boss = id === 'flight' || id === 'plane';
      expect(f.length, id).toBe(boss ? 6 : 4);
      // A última parte da luta nunca toca mais fraca que a primeira.
      if (boss) expect(f[5], `${id} ${f.map((n) => n.toFixed(1))}`).toBeGreaterThanOrEqual(f[3]);
      expect(f[2], id).toBeGreaterThan(f[1] * 1.08);
      expect(f[3], id).toBeGreaterThan(f[1] * 1.08);
    }
  });
});
