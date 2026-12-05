import { afterEach, describe, expect, it } from 'vitest';
import { between, chance, fbetween, pickOne, rand, useSeed } from './random';

afterEach(() => useSeed(null));

describe('sorteio do jogo', () => {
  it('fora do online é o Math.random de sempre', () => {
    useSeed(null);
    const xs = Array.from({ length: 5 }, () => rand());
    expect(new Set(xs).size).toBe(5);
  });

  it('no online, a mesma semente dá a mesma partida', () => {
    useSeed(77);
    const a = [rand(), between(1, 10), fbetween(0.5, 0.9), pickOne(['x', 'y', 'z']), chance(0.5)];
    useSeed(77);
    const b = [rand(), between(1, 10), fbetween(0.5, 0.9), pickOne(['x', 'y', 'z']), chance(0.5)];
    expect(a).toEqual(b);
  });

  it('faixas certas', () => {
    useSeed(3);
    for (let i = 0; i < 500; i++) {
      const n = between(8000, 13000);
      expect(n).toBeGreaterThanOrEqual(8000);
      expect(n).toBeLessThanOrEqual(13000);
      const f = fbetween(0.45, 0.75);
      expect(f).toBeGreaterThanOrEqual(0.45);
      expect(f).toBeLessThan(0.75);
    }
  });
});
