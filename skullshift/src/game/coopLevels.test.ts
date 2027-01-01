import { describe, expect, it } from 'vitest';
import { COOP_LEVELS, COOP_LEVEL_4, COOP_LEVEL_META, COOP_MUSIC } from './coopLevels';
import { COOP_BEATS, COOP_CHAPTERS, COOP_LEVEL_IDS } from '../data/coop';
import type { Segment } from './level';

/** Vãos [começo, largura] entre os trechos de chão de um cenário. */
const gaps = (segs: Segment[]) => segs.slice(1).map((s, i) => [segs[i][0] + segs[i][1], s[0] - segs[i][0] - segs[i][1]]).filter((g) => g[1] > 0);

describe('fases do coop', () => {
  it('fase, metadados, trilha, falas e capítulo para cada id, na ordem do mapa', () => {
    expect(COOP_LEVELS.map((l) => l.id)).toEqual(COOP_LEVEL_IDS);
    for (const id of COOP_LEVEL_IDS) {
      expect(COOP_LEVEL_META[id].id).toBe(id);
      expect(COOP_MUSIC[id]).toBeTruthy();
      expect(COOP_BEATS[id].length).toBeGreaterThan(0);
      expect(COOP_CHAPTERS[id].lines).toHaveLength(4);
    }
  });

  it('todo portão tem placa dos dois lados; toda placa abre um portão que existe', () => {
    for (const l of COOP_LEVELS) {
      const { gates = [], plates = [] } = l.puzzle ?? {};
      for (const [sc, t, , , id] of gates) {
        const mine = plates.filter((p) => p[3] === id && p[0] === sc);
        expect(mine.some((p) => p[1] < t) && mine.some((p) => p[1] > t), `${l.id} ${id}`).toBe(true);
      }
      for (const p of plates) expect(gates.some((g) => g[4] === p[3]), `${l.id} ${p[3]}`).toBe(true);
    }
  });
});

describe('coop_4 (A Fenda sem Lua)', () => {
  it('o abismo pede as asas (≥ 10 tiles) e a alternativa lenta tem vãos de até 2 tiles', () => {
    const s = COOP_LEVEL_4.screens[1];
    expect(gaps(s.segments)).toEqual([[5, 10]]);
    const stones = (COOP_LEVEL_4.puzzle!.blocks ?? []).filter((b) => b[0] === 1).map((b) => [b[1], 1] as Segment);
    expect(Math.max(...gaps([s.segments[0], ...stones, s.segments[1]]).map((g) => g[1]))).toBeLessThanOrEqual(2);
  });

  it('o alto do último cenário fica acima do pulo duplo (190 px), com folga', () => {
    const [near, pillar, far] = COOP_LEVEL_4.screens[4].segments;
    expect([near[2], pillar[2]]).toEqual([0, 0]);
    expect(far[2]! * 64).toBeGreaterThanOrEqual(190 + 30);
  });

  it('as fontes cobrem toda forma que um cenário pede, sobre chão firme', () => {
    const src = COOP_LEVEL_META.coop_4.formSources;
    const has = (sc: number, item: string) => src.some((q) => q.at[0] === sc && q.item === item);
    expect([has(1, 'wing'), has(2, 'torch'), has(3, 'torch'), has(4, 'wing'), has(4, 'torch')]).toEqual([true, true, true, true, true]);
    for (const { at } of src) expect(COOP_LEVEL_4.screens[at[0]].segments.some(([a, n, h = 0]) => at[1] >= a && at[1] < a + n && at[2] === h), at.join()).toBe(true);
  });

  it('o escuro é só visual: nada do haunt que entra na regra (portas, alavancas, pisos)', () => {
    expect(Object.keys(COOP_LEVEL_4.haunt!).sort()).toEqual(['candles', 'dark', 'darkFrom', 'torches']);
    expect(COOP_LEVEL_4.haunt!.candles!.some((c) => c.big)).toBe(false);
  });
});
