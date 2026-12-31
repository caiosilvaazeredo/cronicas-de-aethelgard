import { describe, expect, it, vi } from 'vitest';
import '../test/setup-node';
import type { Layer } from './shape';
vi.mock('phaser', async () => await import('../test/phaser-stub'));
const { roundRoom } = await import('./inputart');
const { axis, rowSpan } = await import('./shape');

const box = (r: number, h?: number): Layer => ({ c: 0, in: [0, 0, 0, 0], r, h });

describe('caixa assada em textura', () => {
  it('a beira cobre a curva inteira e cai no pixel em qualquer escala', () => {
    const a = axis(27.5, 41, 500);
    expect(a).toEqual({ a: 28, b: 44 });
    for (const k of [1, 1.25, 1.5, 1.75, 2]) expect(Number.isInteger(a.a * k)).toBe(true);
  });
  it('peça menor que as duas beiras é assada inteira', () => {
    expect(axis(28, 28, 50)).toEqual({ a: 50, b: 0, size: 50 });
  });
  it('canto redondo: linha de cima curta, a do meio cheia, e simétrica', () => {
    const l = box(10);
    const top = rowSpan(l, 40, 40, 1, 0)!;
    expect(top[0]).toBeGreaterThan(3);
    expect(top[0]).toBe(40 - top[1]);
    expect(rowSpan(l, 40, 40, 1, 39)).toEqual(top);
    expect(rowSpan(l, 40, 40, 1, 20)).toEqual([0, 40]);
  });
  it('fio de altura fixa para onde deve', () => {
    expect(rowSpan(box(0, 6), 40, 40, 1, 5)).toEqual([0, 40]);
    expect(rowSpan(box(0, 6), 40, 40, 1, 6)).toBeNull();
  });
});

it('o nome no botão redondo tem menos espaço que o diâmetro, e nenhum se a letra passa dele', () => {
  expect(roundRoom(34, 5, 45)).toBeGreaterThan(80);
  expect(roundRoom(34, 5, 45)).toBeLessThan(34 * 5);
  expect(roundRoom(10, 3, 60)).toBe(0);
});
