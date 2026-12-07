import { describe, expect, it } from 'vitest';
import { CpuController } from './cpu';

const fighter = (x: number, extra: Record<string, unknown> = {}) => ({ x, feet: 500, alive: true, onGround: true, state: 'idle', attackId: 0, faceTarget: null, def: { melee: { reach: 70 } }, ...extra });
const level = (gap?: [number, number]) => ({ groundY: (x: number) => (gap && x > gap[0] && x < gap[1] ? null : 500) });

function cpu(me: object, foe: object, opts: { goal?: number; gap?: [number, number]; item?: boolean } = {}) {
  return new CpuController({
    level: level(opts.gap) as never,
    self: () => me as never,
    foe: () => foe as never,
    goal: opts.goal ?? -1,
    itemNear: () => !!opts.item,
    dt: () => 1 / 60,
    rand: () => 0,
  });
}

describe('CPU do Versus', () => {
  it('sem ninguém no caminho, corre para o objetivo', () => {
    const it = cpu(fighter(1000), fighter(1500)).read();
    expect(it.move).toBe(-1);
    expect(it.sprint).toBe(true);
  });

  it('pula o buraco à frente', () => {
    const it = cpu(fighter(1000), fighter(3000), { gap: [900, 960] }).read();
    expect(it.jump).toBe(true);
  });

  it('com o outro no caminho e ao alcance, golpeia (depois da reação inicial)', () => {
    const c = cpu(fighter(1000), fighter(950));
    let hit = false;
    for (let k = 0; k < 60 && !hit; k++) hit = c.read().attack;
    expect(hit).toBe(true);
  });

  it('responde ao golpe do outro no tempo do contra', () => {
    const foe = fighter(940);
    const c = cpu(fighter(1000), foe);
    for (let k = 0; k < 60; k++) c.read(); // gasta o primeiro golpe
    foe.state = 'attack';
    foe.attackId = 7;
    let frames = 0;
    let atk = false;
    while (!atk && frames < 30) {
      atk = c.read().attack;
      frames++;
    }
    expect(atk).toBe(true);
    expect(frames).toBeGreaterThan(3); // não é instantâneo
  });

  it('pega o item ao alcance', () => {
    const it = cpu(fighter(1000), fighter(3000), { item: true }).read();
    expect(it.pick).toBe(true);
  });

  it('morto não faz nada', () => {
    const it = cpu(fighter(1000, { alive: false }), fighter(900)).read();
    expect(it.move).toBe(0);
  });
});
