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
const { PuzzleSystem } = await import('../game/puzzle');
const { hashValues } = await import('../net/hash');
const { COOP_LEVEL_1 } = await import('../game/coopLevels');
const { COOP_LEVEL_2, COOP_LEVEL_3 } = await import('../game/coopLevels');
const { STEP_MS } = await import('../net/stepper');
const { WATER_Y, W } = await import('../config');

/**
 * Regra do mar no online (V1): duas SeaSystem com a mesma fase do coop, no mesmo passo fixo, dão o mesmo
 * chão (topo de cada caixote), a mesma maré e as águas-vivas no mesmo lugar. Antes o caixote nascia com
 * `Math.random()` na fase e cada aparelho tinha um chão diferente.
 */

/** Objeto do Phaser de mentira: qualquer acesso ou chamada devolve outro igual. */
const any = (): unknown =>
  new Proxy(function () {}, {
    get: (_t, k) => (k === 'prototype' ? {} : k === Symbol.toPrimitive ? () => 0 : any()),
    apply: () => any(),
  });

function world(def: typeof COOP_LEVEL_2) {
  const zones: Array<{ x: number; y: number }> = [];
  const sprites: Array<{ x: number; y: number }> = [];
  const add = new Proxy(
    {
      zone: (x: number, y: number) => {
        const z = { x, y, body: any(), setPosition: (nx: number, ny: number) => ((z.x = nx), (z.y = ny), z) };
        zones.push(z);
        return z;
      },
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
    tileX: (sc: number, t: number) => sc * W + t * 64 + 32,
    screenOf: (x: number) => Math.floor(x / W),
    landingY: () => null,
  };
  const hero = { x: 0, feet: 0, alive: false, invulnerable: true, intent: { attack: false } };
  const sea = new SeaSystem(
    { scene: scene as never, level: level as never, player: () => hero as never, players: () => [], killPlayer: () => undefined, popText: () => undefined },
    def.sea!,
  );
  // O coop_2 só tem caixotes (as tábuas também seriam zonas).
  const step = (f: number) => sea.update(f * STEP_MS, STEP_MS / 1000);
  return { sea, zones, sprites, level, step };
}

describe('mar determinístico no online (V1)', () => {
  it('coop_2: duas SeaSystem dão o mesmo topo de todo caixote e a mesma maré em 600 quadros', () => {
    const a = world(COOP_LEVEL_2);
    const b = world(COOP_LEVEL_2);
    expect(a.zones.length).toBe(COOP_LEVEL_2.sea!.crates!.length);
    const tops = new Set<number>();
    for (let f = 1; f <= 600; f++) {
      a.step(f);
      b.step(f);
      a.zones.forEach((z, i) => {
        expect(b.zones[i].y, `caixote ${i} no quadro ${f}`).toBe(z.y);
        tops.add(z.y);
      });
      expect(b.level.tide).toBe(a.level.tide);
      expect(b.sea.netValues()).toEqual(a.sea.netValues());
    }
    // Eles boiam de verdade (sobem e descem), e cada um no seu ritmo.
    expect(tops.size).toBeGreaterThan(3);
  });

  it('nem sorteio nem trigonometria do motor na regra (o coop_2 não tem efeito visual com Math.sin)', () => {
    const rnd = vi.spyOn(Math, 'random');
    const sin = vi.spyOn(Math, 'sin');
    const cos = vi.spyOn(Math, 'cos');
    const w2 = world(COOP_LEVEL_2);
    for (let f = 1; f <= 300; f++) w2.step(f);
    expect(sin).not.toHaveBeenCalled();
    expect(cos).not.toHaveBeenCalled();
    // coop_3: as tábuas balançam com Math.sin (só visual), mas sorteio nenhum.
    const w3 = world(COOP_LEVEL_3);
    for (let f = 1; f <= 300; f++) w3.step(f);
    expect(rnd).not.toHaveBeenCalled();
    vi.restoreAllMocks();
  });

  it('coop_3: as águas-vivas (que derrubam) ficam no mesmo lugar nos dois', () => {
    const a = world(COOP_LEVEL_3);
    const b = world(COOP_LEVEL_3);
    expect(a.sprites.length).toBeGreaterThan(0);
    for (let f = 1; f <= 600; f++) {
      a.step(f);
      b.step(f);
      a.sprites.forEach((s, i) => {
        expect(b.sprites[i].x).toBe(s.x);
        expect(b.sprites[i].y).toBe(s.y);
      });
    }
  });

  it('netValues: a maré subindo muda o resumo', () => {
    const a = world(COOP_LEVEL_2);
    const before = a.sea.netValues();
    for (let f = 1; f <= 420; f++) a.step(f);
    expect(a.sea.netValues()).not.toEqual(before);
  });
});

describe('resumo do quebra-cabeça e do mar no online (V2)', () => {
  /** O que a GameScene.netState soma ao `misc` (só quando o sistema existe). */
  const misc = (base: number[], puzzle?: { netValues(): number[] }, sea?: { netValues(): number[] }) => hashValues([...base, ...(puzzle?.netValues() ?? []), ...(sea?.netValues() ?? [])]);

  it('mudar o estado de um portão (ou a cor das alavancas) muda o hash', () => {
    const def = COOP_LEVEL_1.puzzle!;
    const scene = new Proxy({ time: { now: 0 } } as Record<string | symbol, unknown>, { get: (t, k) => (k in t ? t[k] : any()) });
    const level = new Proxy({ tileX: (sc: number, t: number) => sc * W + t * 64 + 32, groundY: () => 472, undersideAt: () => 0 } as Record<string | symbol, unknown>, { get: (t, k) => (k in t ? t[k] : any()) });
    const pz = new PuzzleSystem({ scene: scene as never, level: level as never, player: () => any() as never, players: () => [], pickLabel: () => '', giftsBefore: [], gift: () => undefined, win: () => undefined, popText: () => undefined }, { ...def, gates: [[1, 5, 0, 3, 'g1']] });
    const base = [1, 2, 3];
    const before = misc(base, pz);
    const gates = (pz as unknown as { gates: Array<{ open: boolean }> }).gates;
    gates[0].open = true;
    expect(misc(base, pz)).not.toBe(before);
    gates[0].open = false;
    expect(misc(base, pz)).toBe(before);
    (pz as unknown as { active: string }).active = 'blue';
    expect(misc(base, pz)).not.toBe(before);
  });

  it('Versus (sem quebra-cabeça nem mar): o mesmo hash de antes', () => {
    const base = [0, 1, '-', 900, 1200, 1, 0, 0, 0, 12345, 1500] as number[];
    expect(misc(base)).toBe(hashValues(base));
  });
});
