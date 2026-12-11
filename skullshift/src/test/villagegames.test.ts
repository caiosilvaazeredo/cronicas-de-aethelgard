/**
 * Contadores dos jogos da vila: a recompensa cai a cada partida no mesmo dia, e os contadores de
 * dias passados saem do save (senão ele cresce um pouco a cada dia jogado).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import './setup-node';
vi.mock('phaser', async () => await import('./phaser-stub'));

const P = await import('../game/progress');
const V = await import('../game/villagegames');

const mgKeys = () => Object.keys(P.loadSlot(1)?.stats ?? {}).filter((k) => k.startsWith('mg_'));

describe('jogos da vila', () => {
  beforeEach(() => {
    window.localStorage.clear();
    P.setFreePlay(false);
    P.newSlot(1, 'normal');
  });
  afterEach(() => vi.useRealTimers());

  it('recompensa: 100%, 75%, 50%, 25% e fica em 25%', () => {
    const ks: number[] = [];
    for (let i = 0; i < 6; i++) {
      ks.push(V.dailyFactor('sheep').k);
      V.countPlay('sheep');
    }
    expect(ks).toEqual([1, 0.75, 0.5, 0.25, 0.25, 0.25]);
    // Cada jogo conta à parte.
    expect(V.dailyFactor('race').k).toBe(1);
  });

  it('no dia seguinte volta a 100%, e os contadores de ontem saem do save', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 4, 10, 15));
    V.countPlay('sheep');
    V.countPlay('arena');
    V.countPlay('arena');
    expect(mgKeys().sort()).toEqual(['mg_arena_20260510', 'mg_sheep_20260510']);
    vi.setSystemTime(new Date(2026, 4, 11, 9));
    expect(V.dailyFactor('arena').k).toBe(1);
    V.countPlay('race');
    expect(mgKeys()).toEqual(['mg_race_20260511']);
    // Um ano jogando todo dia não deixa o save com mais de um dia de contadores.
    for (let d = 12; d < 12 + 365; d++) {
      vi.setSystemTime(new Date(2026, 4, d, 12));
      V.countPlay('sheep');
      V.countPlay('race');
    }
    expect(mgKeys()).toHaveLength(2);
  });

  it('outros contadores do save não são tocados', () => {
    P.addStat('kills', 7);
    V.countPlay('sheep');
    expect(P.getStat('kills')).toBe(7);
  });
});
