/**
 * N2/N5 sem navegador: um jogador que sempre joga a próxima fase liberada consegue terminar o
 * jogo a partir de um save novo? Usa o progresso e as regras de liberação de verdade (só o
 * Phaser é de mentira). Pega trava de progressão: área que nunca abre, fase que nunca libera.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import './setup-node';
vi.mock('phaser', async () => await import('./phaser-stub'));

const { LEVELS } = await import('../game/level');
const P = await import('../game/progress');
const A = await import('../game/areas');

/** Joga até não haver mais nada liberado. 'pact' é o acordo feito ao vencer os Príncipes. */
function playAll(pact: 'bat' | 'bee' | null, dungeons = true): string[] {
  const order: string[] = [];
  for (let guard = 0; guard < 1000; guard++) {
    let moved = false;
    for (const a of A.ALL_AREAS) {
      if (!A.areaUnlocked(a)) continue;
      a.levels.forEach((id, i) => {
        if (P.isDone(id)) return;
        // A masmorra da área quebra o selo do rei.
        if (dungeons && A.kingSealed(a, i)) P.markDungeonDone(a.id);
        if (!A.levelUnlocked(a, i)) return;
        P.completeLevel(A.levelIndex(id));
        if (id === 'princes' && pact) P.setPact(pact);
        order.push(id);
        moved = true;
      });
    }
    if (!moved) break;
  }
  return order;
}

describe('progressão do modo história', () => {
  beforeEach(() => {
    window.localStorage.clear();
    P.setFreePlay(false);
    P.newSlot(1, 'normal');
  });

  for (const pact of ['bee', 'bat'] as const) {
    it(`save novo, acordo com ${pact === 'bee' ? 'as abelhas' : 'os morcegos'}: dá para chegar ao fim`, () => {
      const order = playAll(pact);
      const missing = A.ALL_AREAS.flatMap((a) => a.levels).filter((id) => !P.isDone(id));
      expect(missing).toEqual([]);
      // O fim é a última fase jogada, e a ilha central só abre depois de todos os reis.
      expect(order[order.length - 1]).toBe('finale');
      const firstCenter = order.indexOf(A.CENTER.levels[0]);
      for (const a of A.AREAS) expect(order.indexOf(a.levels[a.levels.length - 1]), a.id).toBeLessThan(firstCenter);
    });
  }

  it('o prólogo vem primeiro e as Ilhas da Maré antes da Pradaria', () => {
    const order = playAll('bee');
    const last = (ids: string[]) => Math.max(...ids.map((id) => order.indexOf(id)));
    const first = (ids: string[]) => Math.min(...ids.map((id) => order.indexOf(id)));
    expect(order[0]).toBe(A.PROLOGUE.levels[0]);
    expect(first(A.areaById('mare')!.levels)).toBeGreaterThan(order.indexOf(A.PROLOGUE.levels[0]));
    expect(first(A.areaById('pradaria')!.levels)).toBeGreaterThan(last(A.areaById('mare')!.levels));
  });

  it('antes dos Príncipes, o reino das asas fica fechado', () => {
    expect(A.areaUnlocked(A.areaById('reino')!)).toBe(false);
  });

  it('sem fazer as masmorras, nenhum rei libera (selo) e nada mais além trava', () => {
    playAll('bee', false);
    for (const a of A.AREAS) {
      const king = a.levels[a.levels.length - 1];
      expect(P.isDone(king), a.id).toBe(false);
      // Todas as outras fases da área (que abriu) foram jogadas.
      if (A.areaUnlocked(a)) expect(a.levels.slice(0, -1).every((id) => P.isDone(id)), a.id).toBe(true);
    }
  });

  it('save com os Príncipes vencidos mas sem acordo gravado não trava o fim do jogo', () => {
    // Joga sem gravar o acordo (como um save de antes do acordo existir).
    const order = playAll(null);
    expect(order).toContain('princes');
    expect(A.areaUnlocked(A.areaById('reino')!)).toBe(true);
    expect(A.CENTER.levels.every((id) => P.isDone(id))).toBe(true);
  });

  it('toda fase que não é secreta nem masmorra está em alguma área (ou é bônus de uma)', () => {
    const inArea = new Set(A.ALL_AREAS.flatMap((a) => a.levels));
    const loose = LEVELS.filter((l) => !l.secret && !(l as { dungeon?: unknown }).dungeon && !l.bonus && !inArea.has(l.id)).map((l) => l.id);
    expect(loose).toEqual([]);
  });
});
