/**
 * Renascer (Fighter.respawn): quem morre agarrado (escada, tirolesa da Fuga da Forja, teia,
 * morcego) volta solto. Antes a caveira voltava parada no ar e sem poder pegar outra tirolesa.
 */
import { describe, expect, it, vi } from 'vitest';
import './setup-node';
vi.mock('phaser', async () => await import('./phaser-stub'));

const { Fighter } = await import('../game/Fighter');

function dead(extra: Record<string, unknown> = {}) {
  const chain: unknown = new Proxy({}, { get: (_t, k) => (k === 'anims' ? { timeScale: 0 } : () => chain) });
  const body = { moves: false, setEnable: () => body, setVelocity: () => body };
  return {
    alive: false,
    reviving: true,
    zipping: true,
    baseChar: 'skull',
    scene: { time: { now: 0 }, tweens: { killTweensOf: () => undefined } },
    sprite: chain,
    body,
    applyChar: () => undefined,
    setMarkersVisible: () => undefined,
    updateMarkers: () => undefined,
    ...extra,
  };
}

describe('renascer', () => {
  it('quem morreu agarrado (tirolesa, escada) renasce solto e se mexendo', () => {
    const f = dead();
    Fighter.prototype.respawn.call(f as never, 100, 500);
    expect(f.alive).toBe(true);
    expect(f.reviving).toBe(false);
    expect(f.zipping).toBe(false);
    expect(f.body.moves).toBe(true);
  });
});
