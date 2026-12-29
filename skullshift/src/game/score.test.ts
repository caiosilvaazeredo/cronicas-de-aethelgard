import { describe, expect, it, vi } from 'vitest';
vi.mock('smplr', () => ({ Soundfont: class {} }));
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
      const bars = c.stages.flat();
      const strong = bars.flatMap((b) => b.events.filter((e) => e.lead && e.at < 0.1 && e.len > 0.18).map((e) => b.chordPcs.includes(e.midi % 12)));
      expect(strong.filter(Boolean).length / Math.max(1, strong.length), `${track}:${v}`).toBeGreaterThanOrEqual(0.7);
      const l = real(bars).filter((e) => e.len > 0.18);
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
