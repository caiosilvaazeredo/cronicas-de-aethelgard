import { existsSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
vi.mock('./settings', () => ({ audio: () => null, settings: () => ({ master: 8, music: 6, sfx: 8 }) }));
import { BEATS } from './beats';
import { ENSEMBLES, ensembleOf } from './ensembles';
import { instrumentsOf, vestir } from './ensemble';
import { infoOf, INSTRUMENTS, isDrum } from './instruments';
import { compile, type Theme } from './score';

const { THEMES, songFor, instrumentsFor } = await import('./music');
type T = keyof typeof THEMES;
const all = (Object.entries(THEMES) as Array<[T, Theme]>).flatMap(([t, th]) => [undefined, ...Object.keys(th.levels ?? {})].map((v) => ({ t, v, key: v ? `${t}:${v}` : t })));

describe('conjuntos', () => {
  it('todo conjunto é de uma música que existe, e toda música tem o seu', () => {
    const keys = all.map((x) => x.key);
    expect(Object.keys(ENSEMBLES).filter((k) => !keys.includes(k as never))).toEqual([]);
    expect(keys.filter((k) => !(k in ENSEMBLES))).toEqual([]);
  });
  it('seções citadas existem e as amostras também', () => {
    for (const { t, v, key } of all) {
      const e = ensembleOf(t, v);
      if (!e) continue;
      const names = new Set([...compile(THEMES[t], v).stages.flat(), ...compile(THEMES[t], v).alts.flat()].map((b) => b.section));
      expect(Object.keys(e.leadIn ?? {}).filter((s) => !names.has(s)), key).toEqual([]);
    }
    for (const i of Object.keys(INSTRUMENTS)) expect(existsSync(`public/assets/sf/${i}-mp3.js`), i).toBe(true);
  });
  it('o menu continua o duo de ocarina e violão', () => {
    expect(new Set(songFor('menu').stages.flat().flatMap((b) => b.events.map((e) => e.inst)))).toEqual(new Set(['ocarina', 'guitar']));
  });
  it('pluralidade: a ocarina canta em poucas, e nenhum cantor domina', () => {
    const count: Record<string, number> = {};
    for (const { t, v } of all) {
      const l = ensembleOf(t, v)?.lead ?? 'ocarina';
      count[l] = (count[l] ?? 0) + 1;
    }
    expect(count.ocarina).toBeLessThanOrEqual(6);
    expect(Object.keys(count).length).toBeGreaterThanOrEqual(20);
    expect(Math.max(...Object.values(count)) / all.length).toBeLessThan(0.16);
  });
});

describe('vestir', () => {
  it('não muda a melodia: mesmas notas, mesmo lugar, só a oitava', () => {
    for (const { t, v, key } of all) {
      const e = ensembleOf(t, v);
      if (!e) continue;
      const sing = (bars: ReturnType<typeof compile>['intro']) => bars.flatMap((b) => b.events.filter((x) => x.lead).map((x) => `${x.at.toFixed(3)}:${x.midi % 12}`));
      const c = compile(THEMES[t], v);
      expect(sing(vestir(c, e).stages.flat()), key).toEqual(sing(c.stages.flat()));
    }
  });
  it('tudo dentro da região do instrumento e baixado antes', () => {
    const bad: string[] = [];
    for (const { t, v, key } of all) {
      const needs = new Set<string>([...instrumentsFor(t, v), 'ocarina', 'guitar', 'golpe']);
      for (const b of [...songFor(t, v).stages, ...songFor(t, v).alts].flat())
        for (const x of b.events) {
          const i = infoOf(x.inst);
          if (!needs.has(x.inst) || !(x.vel > 0 && x.vel <= 127) || (i && !isDrum(x.inst) && (x.midi < i.lo || x.midi > i.hi))) bad.push(`${key} ${x.inst} ${x.midi} ${x.vel}`);
        }
    }
    expect([...new Set(bad)].slice(0, 10)).toEqual([]);
  });
  it('a melodia não salta feio quando uma nota não cabe no instrumento', () => {
    const bad: string[] = [];
    for (const { t, v, key } of all) {
      const e = ensembleOf(t, v);
      if (!e) continue;
      const a = compile(THEMES[t], v).stages.flat().flatMap((b) => b.events.filter((x) => x.lead));
      const z = songFor(t, v).stages.flat().flatMap((b) => b.events.filter((x) => x.lead));
      let n = 0;
      for (let i = 1; i < a.length; i++) if (z[i].inst === z[i - 1].inst && a[i].midi - a[i - 1].midi !== z[i].midi - z[i - 1].midi) n++;
      if (n / a.length > 0.04) bad.push(`${key} ${e.lead} ${n}/${a.length}`);
    }
    expect(bad).toEqual([]);
  });
  it('camadas calma e tensa em todo compasso', () => {
    for (const { t, v, key } of all)
      for (const b of songFor(t, v).stages.flat()) {
        expect(b.events.some((e) => e.layer === 'calm'), key).toBe(true);
        expect(b.events.filter((e) => !e.layer).length, key).toBeGreaterThan(0);
      }
  });
  it('desenhos de percussão com o tamanho certo', () => {
    for (const [n, d] of Object.entries(BEATS)) for (const m of [3, 4] as const) for (const lv of d[m]) for (const l of Object.values(lv)) expect(l, n).toMatch(m === 4 ? /^[.oxX]{16}$/ : /^[.oxX]{12}$/);
  });
  it('conjunto sem repetição de instrumento', () => {
    for (const e of Object.values(ENSEMBLES)) if (e) expect(new Set(instrumentsOf(e)).size).toBe(instrumentsOf(e).length);
  });
});
