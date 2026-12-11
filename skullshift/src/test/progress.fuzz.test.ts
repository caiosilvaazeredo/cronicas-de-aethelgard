/**
 * Save sob uso sorteado (N7): milhares de ações do jogo em sequência, trocando de save, apagando,
 * ligando o modo livre e começando Novo Jogo+. Depois de cada ação, o save gravado continua
 * coerente; e nada feito no modo livre muda um save gravado.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import './setup-node';
vi.mock('phaser', async () => await import('./phaser-stub'));

const P = await import('../game/progress');
const { LEVELS } = await import('../game/level');
const { SeededRng } = await import('../net/rng');

const ids = new Set(LEVELS.map((l) => l.id));
const snapshot = () => [1, 2, 3].map((n) => localStorage.getItem(`skullshift.save.${n}`));

function check(n: number): void {
  const d = P.loadSlot(n);
  if (!d) return;
  expect(Number.isFinite(d.coins) && d.coins! >= 0).toBe(true);
  expect(Number.isFinite(d.xp) && d.xp! >= 0).toBe(true);
  expect(d.completed).toBe(d.done!.length);
  expect(new Set(d.done).size).toBe(d.done!.length);
  for (const id of [...d.done!, ...d.secretDone!]) expect(ids.has(id), id).toBe(true);
  // Fase principal concluída nunca vai para a lista das secretas, nem o contrário.
  for (const id of d.done!) expect(LEVELS.find((l) => l.id === id)!.secret ?? false).toBe(false);
  for (const id of d.secretDone!) expect(LEVELS.find((l) => l.id === id)!.secret).toBe(true);
  expect(new Set(d.ach).size).toBe(d.ach!.length);
  for (const v of Object.values(d.smith!)) expect(Number.isInteger(v) && v >= 0).toBe(true);
}

describe('save sob uso sorteado', () => {
  beforeEach(() => {
    localStorage.clear();
    P.setFreePlay(false);
  });

  for (const seed of [1, 2, 3, 4, 5]) {
    it(`semente ${seed}: 3000 ações`, () => {
      const r = new SeededRng(seed);
      const int = (n: number) => Math.floor(r.next() * n);
      const pick = <T,>(a: readonly T[]): T => a[int(a.length)];
      P.newSlot(1, 'normal');
      for (let step = 0; step < 3000; step++) {
        const free = P.isFreePlay();
        const before = free ? snapshot() : null;
        const op = int(22);
        switch (op) {
          case 0: P.completeLevel(int(LEVELS.length + 2) - 1); break; // inclui -1 e uma além do fim
          case 1: P.addCoins(int(200) - 60); break;
          case 2: P.addXp(int(300)); break;
          case 3: P.markGift(pick(LEVELS).id, int(3)); break;
          case 4: P.findSecret(pick(['retro', 'x', 'y'])); break;
          case 5: P.setPact(pick(['bat', 'bee'] as const)); break;
          case 6: P.setEnding(pick(['free', 'home', 'chosen'] as const)); break;
          case 7: P.addStat(pick(['kills', 'parries', 'shifts'])); break;
          case 8: P.unlockAch(pick(['a1', 'a2', 'a3'])); break;
          case 9: P.setReserve(pick(['potion', undefined])); break;
          case 10: P.markSeen(pick(['s1', 's2'])); break;
          case 11: P.unmarkSeen(pick(['s1', 's2'])); break;
          case 12: P.markDungeonDone(pick(['mare', 'pradaria'])); break;
          case 13: P.buySmith(pick(['heart', 'luck']), int(150)); break;
          case 14: P.saveUpgrade(pick(['candle', 'cloak'])); break;
          case 15: if (r.next() < 0.05) P.startNewGamePlus(); break;
          case 16: if (r.next() < 0.1) P.useSlot(1 + int(3)); break;
          case 17: if (r.next() < 0.03) P.deleteSlot(1 + int(3)); break;
          case 18: if (r.next() < 0.03) P.newSlot(1 + int(3), pick(['easy', 'normal', 'hard'] as const)); break;
          case 19: if (r.next() < 0.05) P.setFreePlay(!free); break;
          case 20: P.saveRunData(r.next() < 0.5 ? '{"x":1}' : null); break;
          default: P.addCoins(int(50)); break;
        }
        // Modo livre: nenhuma ação (fora sair dele ou trocar de save) muda um save gravado.
        if (before && op !== 16 && op !== 17 && op !== 18 && op !== 19) expect(snapshot()).toEqual(before);
        if (!P.isFreePlay()) check(P.currentSlot());
      }
      for (const n of [1, 2, 3]) check(n);
    });
  }
});
