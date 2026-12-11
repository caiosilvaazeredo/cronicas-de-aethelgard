import { beforeEach, describe, expect, it, vi } from 'vitest';
import './setup-node';
vi.mock('phaser', async () => await import('./phaser-stub'));

const { LEVELS } = await import('../game/level');
const P = await import('../game/progress');
const A = await import('../game/areas');
const { ABILITIES, levelNeeds } = await import('../game/abilities');

function needs(id: string): string[] {
  const d: any = LEVELS.find((l) => l.id === id);
  const p = d?.puzzle;
  const out: string[] = [];
  if (p?.stones?.length) out.push('hammer');
  if (p?.trees?.length) out.push('axe');
  if (p) out.push('carry');
  return out;
}

/** Joga tudo que der sem nunca concluir `skip`; devolve as fases que ficaram liberadas. */
function reachableWithout(skip: string): Set<string> {
  const open = new Set<string>();
  for (let guard = 0; guard < 1000; guard++) {
    let moved = false;
    for (const a of A.ALL_AREAS) {
      if (!A.areaUnlocked(a)) continue;
      a.levels.forEach((id, i) => {
        if (A.kingSealed(a, i)) P.markDungeonDone(a.id);
        if (!A.levelUnlocked(a, i)) return;
        open.add(id);
        if (P.isDone(id) || id === skip) return;
        P.completeLevel(A.levelIndex(id));
        if (id === 'princes') P.setPact('bee');
        moved = true;
      });
    }
    if (!moved) break;
  }
  return open;
}

describe('habilidades chegam antes das fases que precisam delas', () => {
  beforeEach(() => {
    window.localStorage.clear();
    P.setFreePlay(false);
    P.newSlot(1, 'normal');
  });
  const used = LEVELS.filter((l) => needs(l.id).length).map((l) => l.id);
  it('há fases que usam habilidades', () => expect(used.length).toBeGreaterThan(0));
  for (const ab of ABILITIES) {
    it(`${ab.id}: fase que abre antes de ${ab.after} recebe a habilidade emprestada`, () => {
      const open = reachableWithout(ab.after);
      const early = used.filter((id) => needs(id).includes(ab.id) && open.has(id) && id !== ab.after);
      const bad = early.filter((id) => !levelNeeds(LEVELS.find((l) => l.id === id)!).includes(ab.id));
      expect(bad).toEqual([]);
      // Hoje só o Veio de Ouro (Minas) pode vir antes do Martelo (Forja).
      if (ab.id === 'hammer') expect(early).toEqual(['goldvein']);
      else expect(early).toEqual([]);
    });
  }
});

describe('levelNeeds', () => {
  it('pedras pedem o martelo, árvores pedem o machado, nada pede nada', () => {
    expect(levelNeeds({})).toEqual([]);
    expect(levelNeeds({ puzzle: { stones: [1] } })).toEqual(['hammer']);
    expect(levelNeeds({ puzzle: { trees: [1] } })).toEqual(['axe']);
    expect(levelNeeds({ puzzle: { stones: [1], trees: [2] } })).toEqual(['hammer', 'axe']);
    expect(levelNeeds({ puzzle: { stones: [], trees: [] } })).toEqual([]);
  });
});
