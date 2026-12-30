/**
 * R5-02: a picareta sobe 2 blocos de cada vez (R5-01). Numa fase de chave e porta, nenhuma parede
 * entre segmentos vizinhos pode passar de 2 blocos sem uma escada ou tábua no meio do caminho
 * (a ≤ 2 blocos do chão e a ≤ 3 tiles da parede). Fases com cogumelo ou nado ficam de fora:
 * lá o pulo alto vem de outro lugar.
 */
import { describe, expect, it, vi } from 'vitest';
import './setup-node';
vi.mock('phaser', async () => await import('./phaser-stub'));
const L = await import('../game/level');

type Def = (typeof L.LEVELS)[number];
type Seg = readonly [number, number, number?];

/** Mais alto que a picareta vence sozinha (em blocos). */
const MAX_CLIMB = 2;
/** Distância (em tiles) da parede até onde uma escada ou tábua ainda ajuda. */
const NEAR = 3;

/**
 * Exceções comentadas: só entram se o robô passar a fase com ≥ 90% (com o motivo).
 * Hoje nenhuma.
 */
const EXCEPTIONS: Record<string, string> = {};

/** Paredes altas demais, como "fase c<cenário> t<tile> <de>→<para>". */
export function tallWalls(d: Def): string[] {
  const out: string[] = [];
  const ladders = d.puzzle?.ladders ?? [];
  d.screens.forEach((sc, s) => {
    const segs = [...sc.segments].sort((a, b) => a[0] - b[0]) as Seg[];
    for (let i = 0; i + 1 < segs.length; i++) {
      const a = segs[i];
      const b = segs[i + 1];
      const ha = a[2] ?? 0;
      const hb = b[2] ?? 0;
      // Só subidas no sentido da fase (da esquerda para a direita): a descida é um pulo para baixo.
      if (hb - ha <= MAX_CLIMB) continue;
      // A parede fica no começo de b; o lado de baixo é o de a.
      const wall = b[0];
      const low = ha;
      const high = hb;
      const lowSide: [number, number] = [a[0], wall];
      const near = (t0: number, t1: number) =>
        t1 > Math.max(lowSide[0], wall - NEAR) && t0 < Math.min(lowSide[1], wall + NEAR);
      // Sobe o que der: chão, tábuas e escadas perto da parede, 2 blocos por vez.
      let reach = low;
      for (let changed = true; changed; ) {
        changed = false;
        for (const [ft, fn, fh = 0] of sc.floats ?? []) {
          if (fh > reach && fh <= reach + MAX_CLIMB && near(ft, ft + fn)) {
            reach = fh;
            changed = true;
          }
        }
        for (const [ls, lt, from, to] of ladders) {
          if (ls === s && to > reach && from <= reach + MAX_CLIMB && near(lt, lt + 1)) {
            reach = to;
            changed = true;
          }
        }
      }
      if (high - reach > MAX_CLIMB) out.push(`${d.id} c${s} t${wall} ${ha}→${hb}`);
    }
  });
  return out;
}

const all = [...L.LEVELS, ...L.BONUS_LEVELS, ...L.PROLOGUE_LEVELS].map((d) => L.levelFor(d, true));
const keyLevels = all.filter((d) => d.puzzle?.key && !d.field?.mushrooms && !d.undersea && !d.sea && !EXCEPTIONS[d.id]);

describe('picareta: fases de chave sem paredes acima de 2 blocos (R5-02)', () => {
  it('há fases de chave para conferir, e a Torre do Escalador está entre elas', () => {
    expect(keyLevels.length).toBeGreaterThan(5);
    expect(keyLevels.some((d) => d.id === 'key5')).toBe(true);
  });

  it('nenhuma fase de chave tem parede acima de 2 blocos sem escada ou tábua', () => {
    expect(keyLevels.flatMap(tallWalls)).toEqual([]);
  });

  it('o teste acha uma torre de 5 num caso falso (a key5 antiga)', () => {
    const fake = {
      id: 'falsa',
      screens: [{ segments: [[0, 6, 0], [6, 3, 5], [9, 11, 0]], floats: [[13, 2, 3]] }],
      puzzle: { key: [0, 7, 5], door: [0, 17, 0], gifts: [[0, 1, 0], [0, 2, 0], [0, 3, 0]] },
    } as unknown as Def;
    expect(tallWalls(fake)).toEqual(['falsa c0 t6 0→5']);
  });

  it('uma escada perto da parede resolve a torre', () => {
    const fake = {
      id: 'escada',
      screens: [{ segments: [[0, 6, 0], [6, 3, 5], [9, 11, 0]] }],
      puzzle: { key: [0, 7, 5], door: [0, 17, 0], gifts: [[0, 1, 0], [0, 2, 0], [0, 3, 0]], ladders: [[0, 5, 0, 5]] },
    } as unknown as Def;
    expect(tallWalls(fake)).toEqual([]);
  });
});
