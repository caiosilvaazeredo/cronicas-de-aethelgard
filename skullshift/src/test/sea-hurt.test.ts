/**
 * R4-02: perigos do mar (coral, água-viva) ferem em vez de matar quando o host sabe ferir
 * (`hurtPlayer`, só na história no Fácil e no Padrão). Sem ele (coop, Versus, Difícil), matam
 * como antes. A morte por perigo ganha causa própria (`hazard`) no mapa de mortes.
 */
import { describe, expect, it, vi } from 'vitest';
import './setup-node';
vi.mock('phaser', async () => await import('./phaser-stub'));
vi.mock('../game/seaart', () => ({ makeSeaArt: () => undefined, makeShipArt: () => undefined }));
vi.mock('../game/bake', () => ({ bakeGfx: () => undefined }));
vi.mock('../game/settings', () => ({ sfx: () => undefined }));
vi.mock('../game/secrets', () => ({ ladderPalette: () => ({}) }));
vi.mock('../ui/pixelart', () => ({ makeLadder: () => ({}) }));
vi.mock('../game/crabart', () => ({ makeCrabArt: () => undefined }));
vi.mock('../game/houses', () => ({ openDoor: () => undefined }));

const { SeaSystem } = await import('../game/sea');
const { DeathLog } = await import('../game/deathmap');
const { FLOOR_Y, TILE, W, WATER_Y } = await import('../config');

/** Objeto do Phaser de mentira: qualquer acesso ou chamada devolve outro igual. */
const any = (): unknown =>
  new Proxy(function () {}, {
    get: (_t, k) => (k === 'prototype' ? {} : k === Symbol.toPrimitive ? () => 0 : any()),
    apply: () => any(),
  });

type Def = ConstructorParameters<typeof SeaSystem>[1];

function world(def: Def, withHurt: boolean) {
  const sprites: Array<{ x: number; y: number }> = [];
  const add = new Proxy(
    {
      sprite: (x: number, y: number) => {
        const sp = { x, y, active: true, setScale: () => sp, setDepth: () => sp, play: () => sp };
        sprites.push(sp);
        return sp;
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
    tileX: (sc: number, t: number) => sc * W + t * TILE + TILE / 2,
    screenOf: (x: number) => Math.floor(x / W),
    landingY: () => null,
  };
  const hero = { x: 0, feet: 0, alive: true, invulnerable: false, intent: { attack: false }, blocksFrom: () => false };
  const kills: unknown[] = [];
  const hurts: Array<[unknown, number]> = [];
  const sea = new SeaSystem(
    {
      scene: scene as never,
      level: level as never,
      player: () => hero as never,
      killPlayer: (p) => void kills.push(p),
      hurtPlayer: withHurt ? (p, fromX) => void hurts.push([p, fromX]) : undefined,
      popText: () => undefined,
    },
    def,
  );
  return { sea, hero, kills, hurts, sprites, level };
}

describe('perigos do mar ferem (R4-02)', () => {
  // Coral no cenário 0, tile 5, no chão (h 0): a caveira em cima dele.
  const coralDef = { corals: [[0, 5, 0]] } as Def;
  const coralX = 5 * TILE + TILE / 2;

  it('com hurtPlayer, o coral só fere (0 killPlayer) e diz de onde veio', () => {
    const w = world(coralDef, true);
    w.hero.x = coralX + 4;
    w.hero.feet = FLOOR_Y;
    w.sea.update(16, 0.016);
    expect(w.kills).toHaveLength(0);
    expect(w.hurts).toHaveLength(1);
    expect(w.hurts[0][1]).toBe(coralX);
  });

  it('sem hurtPlayer (coop, Versus, Difícil), o coral mata como antes', () => {
    const w = world(coralDef, false);
    w.hero.x = coralX + 4;
    w.hero.feet = FLOOR_Y;
    w.sea.update(16, 0.016);
    expect(w.kills).toHaveLength(1);
  });

  it('água-viva: com hurtPlayer só fere; sem ele, mata', () => {
    const def = { jellies: [[0, 5, 3, 3]] } as Def;
    for (const hurt of [true, false]) {
      const w = world(def, hurt);
      const j = w.sprites[0];
      w.hero.x = j.x;
      w.hero.feet = FLOOR_Y - 3 * TILE - 40 + 30; // a água-viva parada no topo (h 3), 40 px acima
      w.sea.update(16, 0.016);
      expect(w.kills.length, `hurt=${hurt}`).toBe(hurt ? 0 : 1);
      expect(w.hurts.length, `hurt=${hurt}`).toBe(hurt ? 1 : 0);
    }
  });

  it('invulnerável não é ferido', () => {
    const w = world(coralDef, true);
    w.hero.x = coralX;
    w.hero.feet = FLOOR_Y;
    w.hero.invulnerable = true;
    w.sea.update(16, 0.016);
    expect(w.hurts).toHaveLength(0);
  });

  it('a morte por perigo fica como `hazard` no mapa de mortes, separada de `hit`', () => {
    let raw: string | null = null;
    const log = new DeathLog({ get: () => raw, set: (v) => (raw = v) });
    log.add('reef', 400, FLOOR_Y, 'hazard');
    log.add('reef', 420, FLOOR_Y, 'hit');
    const r = log.report().find((x) => x.level === 'reef')!;
    expect(r.causes).toEqual({ hazard: 1, hit: 1 });
  });
});

describe('ferida não é morte (R4-02, volta 2)', () => {
  it('a ferida gasta vida (mortes + feridas), mas só a última vira morte', async () => {
    const { hazardOutcome, livesLeft } = await import('../scenes/GameScene');
    // Padrão (6): 0 mortes e 4 feridas → ainda fere e sobra 1 vida; com 5 gastas, mata.
    expect(hazardOutcome(6, 0)).toBe('wound');
    expect(hazardOutcome(6, 4)).toBe('wound');
    expect(livesLeft(6, 0 + 5)).toBe(0);
    expect(hazardOutcome(6, 5)).toBe('death');
    expect(hazardOutcome(Infinity, 99)).toBe('wound');
  });
});

describe('beliscão do caranguejo fere (R5-08)', () => {
  type Pinch = (c: unknown, ps: unknown[]) => void;
  const pinchWith = async (withHurt: boolean) => {
    const { PuzzleSystem } = await import('../game/puzzle');
    const kills: unknown[] = [];
    const hurts: Array<[unknown, number]> = [];
    const host = {
      killPlayer: (p: unknown) => void kills.push(p),
      hurtPlayer: withHurt ? (p: unknown, fromX: number) => void hurts.push([p, fromX]) : undefined,
    };
    const crab = { sprite: { x: 500 }, floor: FLOOR_Y };
    const hero = { x: 510, feet: FLOOR_Y, alive: true, invulnerable: false, zipping: false };
    (PuzzleSystem.prototype as unknown as { crabPinch: Pinch }).crabPinch.call({ host }, crab, [hero]);
    return { kills, hurts, hero };
  };

  it('com hurtPlayer, o caranguejo chama só ele (e diz de onde veio)', async () => {
    const { kills, hurts, hero } = await pinchWith(true);
    expect(kills).toHaveLength(0);
    expect(hurts).toEqual([[hero, 500]]);
  });

  it('sem hurtPlayer (coop, Versus, Difícil), chama killPlayer', async () => {
    const { kills, hurts } = await pinchWith(false);
    expect(kills).toHaveLength(1);
    expect(hurts).toHaveLength(0);
  });
});
