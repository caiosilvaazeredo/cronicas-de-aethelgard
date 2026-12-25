import { describe, expect, it, vi } from 'vitest';

const LEVELS = vi.hoisted(() => [{ id: 'shore' }, { id: 'cave' }] as Array<{ id: string; secret?: boolean }>);
vi.mock('./level', () => ({ LEVELS }));

import { COOP_START, coopDef, coopIdAt, coopIndex, isCoopIndex } from './coopslot';
import { COOP_LEVEL_IDS } from '../data/coop';

describe('coopslot', () => {
  it('põe as 4 fases do coop no fim de LEVELS, secretas, na ordem dos ids', () => {
    expect(COOP_START).toBe(2);
    expect(LEVELS.slice(2).map((l) => l.id)).toEqual(COOP_LEVEL_IDS);
    expect(LEVELS.slice(2).every((l) => l.secret)).toBe(true);
    expect(LEVELS[0].secret).toBeUndefined();
  });

  it('índice ↔ id', () => {
    for (const id of COOP_LEVEL_IDS) {
      expect(isCoopIndex(coopIndex(id))).toBe(true);
      expect(coopIdAt(coopIndex(id))).toBe(id);
    }
    expect(isCoopIndex(0)).toBe(false);
    expect(coopIdAt(1)).toBeUndefined();
  });

  it('aceita COOP_LEVELS como lista ou como Record', () => {
    const d = { id: 'coop_2', name: 'x' } as never;
    expect(coopDef('coop_2', [d])).toBe(d);
    expect(coopDef('coop_2', { coop_2: d })).toBe(d);
    expect(() => coopDef('coop_3', [d])).toThrow();
  });
});
