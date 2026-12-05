import { describe, expect, it } from 'vitest';
import { SeededRng } from './rng';

describe('SeededRng', () => {
  it('gera a mesma sequência para a mesma semente', () => {
    const a = new SeededRng(42);
    const b = new SeededRng(42);
    const sa = Array.from({ length: 100 }, () => a.next());
    const sb = Array.from({ length: 100 }, () => b.next());
    expect(sa).toEqual(sb);
  });

  it('sementes diferentes dão sequências diferentes', () => {
    const a = new SeededRng(1);
    const b = new SeededRng(2);
    expect(Array.from({ length: 10 }, () => a.next())).not.toEqual(Array.from({ length: 10 }, () => b.next()));
  });

  it('fica sempre em [0, 1)', () => {
    const r = new SeededRng(7);
    for (let i = 0; i < 10000; i++) {
      const x = r.next();
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(1);
    }
  });

  it('semente 0 não trava em zero', () => {
    const r = new SeededRng(0);
    const xs = Array.from({ length: 5 }, () => r.next());
    expect(new Set(xs).size).toBeGreaterThan(1);
  });

  it('o estado pode ser salvo e restaurado (para comparar e, no futuro, voltar no tempo)', () => {
    const r = new SeededRng(99);
    r.next();
    const saved = r.state;
    const after = [r.next(), r.next(), r.next()];
    r.state = saved;
    expect([r.next(), r.next(), r.next()]).toEqual(after);
  });

  it('between e pick são inclusivos e determinísticos', () => {
    const r = new SeededRng(5);
    for (let i = 0; i < 1000; i++) {
      const n = r.between(3, 6);
      expect(Number.isInteger(n)).toBe(true);
      expect(n).toBeGreaterThanOrEqual(3);
      expect(n).toBeLessThanOrEqual(6);
    }
    const seen = new Set(Array.from({ length: 200 }, () => r.pick(['a', 'b', 'c'])));
    expect(seen).toEqual(new Set(['a', 'b', 'c']));
  });
});
