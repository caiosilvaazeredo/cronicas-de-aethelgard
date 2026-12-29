import { describe, expect, it, vi } from 'vitest';
import './setup-node';
vi.mock('phaser', async () => await import('./phaser-stub'));
vi.mock('../game/seaart', () => ({ makeSeaArt: () => undefined, makeShipArt: () => undefined }));
vi.mock('../game/bake', () => ({ bakeGfx: () => undefined }));
vi.mock('../game/settings', () => ({ sfx: () => undefined }));

const { SeaSystem } = await import('../game/sea');
const { COOP_LEVEL_2 } = await import('../game/coopLevels');
const { STEP_MS } = await import('../net/stepper');
const { WATER_Y, W } = await import('../config');

/**
 * Testes v1, volta 4 (S2-6): quem fica em pé no caixote do mar acompanha o caixote na subida e na descida da
 * maré, mesmo num quadro lento em que o caixote anda vários passos de uma vez.
 */
const any = (): unknown =>
  new Proxy(function () {}, {
    get: (_t, k) => (k === 'prototype' ? {} : k === Symbol.toPrimitive ? () => 0 : any()),
    apply: () => any(),
  });

/** Lutador de mentira: `feet` é o fundo do corpo, como no Fighter. */
function rider(x: number, feet: number, vy = 0) {
  const body = { y: feet - 60, height: 60, width: 30, velocity: { y: vy }, get bottom() { return this.y + this.height; } };
  return { x, alive: true, intent: { attack: false }, sprite: { y: feet - 30 }, body, get feet() { return body.bottom; } };
}

function world(riders: ReturnType<typeof rider>[]) {
  const zones: Array<{ x: number; y: number }> = [];
  const add = new Proxy(
    {
      zone: (x: number, y: number) => {
        const z = { x, y, body: any(), setPosition: (nx: number, ny: number) => ((z.x = nx), (z.y = ny), z) };
        zones.push(z);
        return z;
      },
    } as Record<string | symbol, unknown>,
    { get: (t, k) => (k in t ? t[k] : any()) },
  );
  const scene = new Proxy({ add, time: { now: 0 } } as Record<string | symbol, unknown>, { get: (t, k) => (k in t ? t[k] : any()) });
  const level = {
    tide: 0,
    get waterY() {
      return WATER_Y - this.tide;
    },
    ground: { add: () => undefined },
    tileX: (sc: number, t: number) => sc * W + t * 64 + 32,
    screenOf: (x: number) => Math.floor(x / W),
    landingY: () => null,
  };
  const hero = riders[0] ?? { x: 0, feet: 0, alive: false, invulnerable: true, intent: { attack: false } };
  const sea = new SeaSystem(
    { scene: scene as never, level: level as never, player: () => hero as never, players: () => riders as never, killPlayer: () => undefined, popText: () => undefined },
    COOP_LEVEL_2.sea!,
  );
  return { sea, zones, level, step: (f: number) => sea.update(f * STEP_MS, STEP_MS / 1000) };
}

describe('caixote do mar leva quem está em cima (S2-6)', () => {
  it('maré inteira (sobe e desce), com quadros lentos de 6 passos: os pés ficam no topo do caixote', () => {
    const probe = world([]);
    probe.step(1);
    const z = probe.zones[1];
    const a = rider(z.x - 20, z.y - 8);
    const b = rider(z.x + 20, z.y - 8);
    const w = world([a, b]);
    w.step(1);
    let moved = 0;
    for (let f = 7; f <= 1200; f += 6) {
      const before = w.zones[1].y;
      w.step(f);
      if (w.zones[1].y !== before) moved++;
      const top = w.zones[1].y - 8;
      expect(a.feet, `quadro ${f}`).toBe(top);
      expect(b.feet, `quadro ${f}`).toBe(top);
    }
    expect(moved).toBeGreaterThan(20);
    expect(w.level.tide).toBeGreaterThan(0);
  });

  it('quem pula (vy < 0), está longe na horizontal ou caído não é levado', () => {
    const probe = world([]);
    probe.step(1);
    const z = probe.zones[1];
    const jump = rider(z.x, z.y - 8, -300);
    const far = rider(z.x + 200, z.y - 8);
    const dead = rider(z.x, z.y - 8);
    dead.alive = false;
    const w = world([jump, far, dead]);
    w.step(1);
    const feet0 = [jump.feet, far.feet, dead.feet];
    for (let f = 7; f <= 600; f += 6) w.step(f);
    expect([jump.feet, far.feet, dead.feet]).toEqual(feet0);
  });
});
