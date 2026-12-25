import { describe, expect, it, vi } from 'vitest';
import '../test/setup-node';
vi.mock('phaser', async () => await import('../test/phaser-stub'));

const { foeGlows, FOE_GLOW_R, FOE_GLOW_RANGE, SHOT_GLOW_R } = await import('./haunt');

describe('escuridão: halos de quem bate (VIS-01)', () => {
  it('inimigo perto ganha halo na altura do corpo; longe continua no escuro', () => {
    const g = foeGlows(1000, [{ x: 1200, feet: 600 }, { x: 1000 + FOE_GLOW_RANGE + 10, feet: 600 }], []);
    expect(g).toEqual([{ x: 1200, y: 560, r: FOE_GLOW_R }]);
  });
  it('todo tiro inimigo ganha um halo menor', () => {
    const g = foeGlows(0, [], [{ x: 3000, y: 400 }]);
    expect(g).toEqual([{ x: 3000, y: 400, r: SHOT_GLOW_R }]);
    expect(SHOT_GLOW_R).toBeLessThan(FOE_GLOW_R);
  });
});
