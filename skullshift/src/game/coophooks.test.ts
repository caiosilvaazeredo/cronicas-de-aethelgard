/**
 * Ganchos do coop nos sistemas de fase (docs/coop/ARQUITETURA.md §3.2): com `players` no host, os perigos e
 * peças do campo e do mar enxergam os DOIS jogadores; sem o campo (história), só `player()`, como antes.
 */
import { describe, expect, it, vi } from 'vitest';
import '../test/setup-node';
vi.mock('phaser', async () => await import('../test/phaser-stub'));
vi.mock('./settings', () => ({ sfx: () => undefined, settings: () => ({}) }));
vi.mock('./fieldart', () => ({ makeFieldArt: () => undefined }));
vi.mock('./seaart', () => ({ makeSeaArt: () => undefined, makeShipArt: () => undefined }));
vi.mock('./bake', () => ({ bakeGfx: () => undefined }));

const { FieldSystem } = await import('./field');
const { SeaSystem } = await import('./sea');
const { W, FLOOR_Y, TILE } = await import('../config');

/** Objeto de cena de mentira: guarda x/y, qualquer método encadeia. */
function deep(t: Record<string, unknown> = {}): unknown {
  const p: unknown = new Proxy(t, {
    get: (o, k) => (k in o ? o[k as string] : k === Symbol.toPrimitive ? () => 0 : () => p),
    set: (o, k, v) => ((o[k as string] = v), true),
  });
  return p;
}

function scene() {
  return {
    time: { now: 0, delayedCall: () => undefined },
    add: {
      image: (x: number, y: number) => deep({ x, y, angle: 0 }),
      sprite: (x: number, y: number) => deep({ x, y, angle: 0, anims: { timeScale: 1 } }),
      graphics: () => deep(),
      zone: (x: number, y: number) => deep({ x, y, body: deep({ enable: true }) }),
      tileSprite: () => deep(),
      text: () => deep(),
    },
    physics: { add: { existing: () => undefined } },
    tweens: { add: () => undefined, killTweensOf: () => undefined },
    cameras: { main: { shake: () => undefined, scrollX: 0, width: W } },
  };
}

const level = (extra: Record<string, unknown> = {}) => ({
  tileX: (sc: number, t: number) => sc * W + t * TILE + TILE / 2,
  screenOf: (x: number) => Math.max(0, Math.floor(x / W)),
  landingY: () => null,
  groundY: () => FLOOR_Y,
  ground: { add: () => undefined },
  tide: 0,
  waterY: 2000,
  ...extra,
});

function fighter(x: number) {
  const vel = { y: 0 };
  return {
    alive: true,
    invulnerable: false,
    zipping: false,
    onGround: true,
    x,
    feet: FLOOR_Y,
    facing: 1,
    intent: { attack: false },
    vel,
    activeHitBox: () => null,
    blocksFrom: () => false,
    body: { velocity: vel, setVelocityY: (v: number) => (vel.y = v) },
  };
}

describe('FieldSystem com dois jogadores', () => {
  const mush = { mushrooms: [[0, 10, 1]] };

  it('cogumelo quica o segundo jogador (coop) e não quica sem `players` (história)', () => {
    const mx = 10 * TILE + TILE / 2;
    const top = FLOOR_Y - TILE;
    const [a, b] = [fighter(100), fighter(mx)];
    b.feet = top - 30;
    b.vel.y = 300;
    const killed: unknown[] = [];
    const coop = new FieldSystem({ scene: scene(), level: level(), player: () => a, players: () => [a, b], killPlayer: (p?: unknown) => killed.push(p), popText: () => undefined } as never, mush as never);
    coop.update(16, 0.016);
    expect(b.vel.y).toBe(-1050);

    // História: só o jogador conta; quem não é o jogador em cima do cogumelo não quica.
    const c = fighter(mx);
    c.feet = top - 30;
    c.vel.y = 300;
    const story = new FieldSystem({ scene: scene(), level: level(), player: () => a, killPlayer: () => undefined, popText: () => undefined } as never, mush as never);
    story.update(16, 0.016);
    expect(c.vel.y).toBe(300);
    expect(killed).toEqual([]);
  });

  it('estouro da manada derruba quem estiver no caminho, cada um pelo seu nome', () => {
    const [a, b] = [fighter(5000), fighter(-80)];
    const killed: unknown[] = [];
    const sc = scene();
    const fs = new FieldSystem({ scene: sc, level: level(), player: () => a, players: () => [a, b], killPlayer: (p?: unknown) => killed.push(p), popText: () => undefined } as never, { stampede: { every: 100, count: 1, from: 'left' } } as never);
    for (let t = 0; t < 400; t += 16) {
      sc.time.now = t;
      fs.update(t, 0.016);
      if (killed.length) break;
    }
    expect(killed[0]).toBe(b);
    expect(killed).not.toContain(a);
  });
});

describe('SeaSystem com dois jogadores', () => {
  it('a água-viva derruba o segundo jogador e o killPlayer recebe quem foi', () => {
    const jx = 6 * TILE + TILE / 2;
    const [a, b] = [fighter(100), fighter(jx)];
    const killed: unknown[] = [];
    const sea = new SeaSystem({ scene: scene(), level: level(), player: () => a, players: () => [a, b], killPlayer: (p?: unknown) => killed.push(p), popText: () => undefined } as never, { jellies: [[0, 6, 0, 0]] } as never);
    for (let i = 0; i < 5 && !killed.length; i++) sea.update(i * 16, 0.016);
    expect(killed).toEqual([b]);
  });

  it('alavanca: o golpe do segundo jogador muda a maré; os dois no mesmo quadro contam uma vez', () => {
    const lx = 4 * TILE + TILE / 2;
    const lvl = level();
    const [a, b] = [fighter(3000), fighter(lx)];
    const sea = new SeaSystem({ scene: scene(), level: lvl, player: () => a, players: () => [a, b], killPlayer: () => undefined, popText: () => undefined } as never, { tide: { high: 200, hold: 1000, move: 1000 }, levers: [[0, 4, 0]] } as never);
    const target = () => (sea as unknown as { tideTarget: number }).tideTarget;
    expect(target()).toBe(0);
    b.intent.attack = true;
    sea.update(16, 0.016);
    expect(target()).toBe(200);
    // Segurando: sem borda, não troca de novo.
    sea.update(32, 0.016);
    expect(target()).toBe(200);
    // Os dois batem juntos perto da alavanca: troca uma vez só.
    a.x = lx;
    a.intent.attack = false;
    b.intent.attack = false;
    sea.update(48, 0.016);
    a.intent.attack = true;
    b.intent.attack = true;
    sea.update(64, 0.016);
    expect(target()).toBe(0);
  });
});

describe('sons do coop (R3-05)', () => {
  it('toda chave passada a host.sfx em coopscene.ts e coopboss.ts existe no mapa do host', async () => {
    const { readFileSync } = await import('node:fs');
    const { COOP_SFX, COOP_JINGLES } = await import('./coopscene');
    const keys = new Set<string>();
    for (const f of ['coopscene.ts', 'coopboss.ts']) {
      const src = readFileSync(new URL(`./${f}`, import.meta.url), 'utf8');
      for (const m of src.matchAll(/sfx\?\.\('(\w+)'/g)) keys.add(m[1]);
    }
    // A lista que o teste espera (sons novos do R3-05 inclusive).
    for (const k of ['catch', 'drop', 'deny', 'guard', 'slam', 'wall', 'rock', 'defeated', 'death', 'lose', 'win']) expect(keys).toContain(k);
    const known = new Set<string>([...Object.keys(COOP_SFX), ...COOP_JINGLES]);
    expect([...keys].filter((k) => !known.has(k))).toEqual([]);
  });
});
