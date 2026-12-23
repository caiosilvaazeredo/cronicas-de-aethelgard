import { describe, expect, it } from 'vitest';
import { FLOOR_Y, TILE } from '../config';
import { feetTile } from './areatrigger';
import { triggerInside, type TriggerDef } from '../editor/triggers';

describe('feetTile', () => {
  it('pés no chão base: altura 0 e tile global pela posição', () => {
    expect(feetTile(3 * TILE + 10, FLOOR_Y)).toEqual({ g: 3 + 10 / TILE, h: 0 });
  });
  it('pés em cima de um bloco de altura 2', () => {
    expect(feetTile(0, FLOOR_Y - 2 * TILE).h).toBe(2);
  });
  it('com triggerInside: zona do cenário 1 dispara só nas colunas dela', () => {
    const t: TriggerDef = { screen: 1, tile: 4, h: 0, n: 2, a: 'sign', t: 'Oi' };
    const at = (tile: number, h = 0) => {
      const { g, h: hh } = feetTile((20 + tile) * TILE + TILE / 2, FLOOR_Y - h * TILE);
      return triggerInside(t, g, hh);
    };
    expect(at(3)).toBe(false);
    expect(at(4)).toBe(true);
    expect(at(5)).toBe(true);
    expect(at(6)).toBe(false);
    expect(at(4, 5)).toBe(false);
  });
});
