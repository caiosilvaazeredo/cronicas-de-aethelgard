/**
 * Escadas (Climb) com uma caveira de mentira: quando dá para subir ou descer, agarrar, subir e
 * descer, sair no alto passando para a plataforma, sair no pé andando, pular para fora e o que
 * acontece se a caveira morre agarrada.
 */
import { describe, expect, it, vi } from 'vitest';
import './setup-node';
vi.mock('phaser', async () => await import('./phaser-stub'));

const { Climb } = await import('../game/climb');

type Intent = { move: number; jump: boolean; crouch: boolean; climb?: boolean };

function setup(opts: { blocked?: boolean; platform?: (x: number) => boolean } = {}) {
  const tweens: { onUpdate?: (t: { getValue: () => number }) => void; onComplete?: () => void }[] = [];
  const self: unknown = new Proxy({}, { get: () => () => self });
  const scene = {
    time: { now: 0 },
    add: { text: () => self, image: () => self, tileSprite: () => self },
    tweens: { addCounter: (cfg: (typeof tweens)[number]) => tweens.push(cfg) },
  };
  // Plataforma do alto (y = 300) só onde `platform` diz.
  const level = { landingY: (x: number) => ((opts.platform ?? (() => false))(x) ? 300 : null) };
  const climb = new Climb(scene as never, level as never, () => !!opts.blocked);
  // Escada em x = 500, do chão (600) até o alto (300).
  climb.add(500, 300, 600);
  const vel = { x: 0, y: 0 };
  const p = {
    alive: true,
    x: 480,
    feet: 600,
    facing: 1 as 1 | -1,
    zipping: false,
    labelHeight: 40,
    def: { feetY: 32, frame: 64 }, // pé no centro do corpo: feet = y do corpo
    intent: { move: 0, jump: false, crouch: false } as Intent,
    sprite: { anims: { timeScale: 1 } },
    body: {
      moves: true,
      reset: (x: number, y: number) => {
        p.x = x;
        p.feet = y;
      },
      setVelocity: (x: number, y: number) => {
        vel.x = x;
        vel.y = y;
      },
    },
  };
  const step = (it: Partial<Intent>, dt = 0.1) => {
    p.intent = { move: 0, jump: false, crouch: false, ...it };
    climb.update(p as never, dt);
  };
  return { climb, p, vel, step, tweens };
}

describe('escadas', () => {
  it('perto do pé: ▲ sobe; perto do alto: ▼ desce; longe, nada', () => {
    const { climb, p } = setup();
    expect(climb.ladderFor(p as never)?.dir).toBe('up');
    p.feet = 300;
    expect(climb.ladderFor(p as never)?.dir).toBe('down');
    p.x = 560; // 60 px de lado
    expect(climb.ladderFor(p as never)).toBeUndefined();
    p.x = 500;
    p.feet = 640; // abaixo do pé da escada
    expect(climb.ladderFor(p as never)).toBeUndefined();
  });

  it('morto ou com a escada bloqueada não agarra', () => {
    const a = setup({ blocked: true });
    expect(a.climb.ladderFor(a.p as never)).toBeUndefined();
    const b = setup();
    b.p.alive = false;
    expect(b.climb.ladderFor(b.p as never)).toBeUndefined();
  });

  it('pular perto da escada não agarra; ▲ agarra e centraliza na escada', () => {
    const { climb, p, step } = setup();
    step({ jump: true });
    expect(climb.isClimbing).toBe(false);
    step({ climb: true });
    expect(climb.isClimbing).toBe(true);
    expect(p.body.moves).toBe(false);
    step({ climb: true });
    expect(p.x).toBe(500);
    expect(p.feet).toBeCloseTo(576);
  });

  it('agarrado, andar para o lado no meio da escada não solta', () => {
    const { climb, step } = setup();
    step({ climb: true });
    for (let i = 0; i < 4; i++) step({ climb: true });
    step({ move: 1 });
    expect(climb.isClimbing).toBe(true);
  });

  it('chega no alto e passa em arco para a plataforma do lado', () => {
    // Plataforma só à esquerda da escada.
    const { climb, p, step, tweens } = setup({ platform: (x) => x < 470 });
    step({ climb: true });
    for (let i = 0; i < 20 && climb.isClimbing; i++) step({ climb: true });
    expect(climb.isClimbing).toBe(false);
    expect(tweens).toHaveLength(1);
    expect(p.facing).toBe(-1);
    tweens[0].onComplete?.();
    expect(p.x).toBeLessThan(470);
    expect(p.feet).toBeCloseTo(298);
    expect([p.zipping, p.body.moves]).toEqual([false, true]);
  });

  it('no alto sem plataforma por perto, dá um impulso para cima', () => {
    const { climb, vel, step, tweens } = setup();
    step({ climb: true });
    for (let i = 0; i < 20 && climb.isClimbing; i++) step({ climb: true });
    expect(climb.isClimbing).toBe(false);
    expect(tweens).toHaveLength(0);
    expect(vel.y).toBe(-300);
  });

  it('do alto, ▼ agarra e desce até o pé, e lá solta', () => {
    const { climb, p, step } = setup();
    p.x = 505;
    p.feet = 300;
    step({ crouch: true });
    expect(climb.isClimbing).toBe(true);
    expect(p.feet).toBeCloseTo(308);
    for (let i = 0; i < 11; i++) step({ crouch: true });
    expect(p.feet).toBeCloseTo(572);
    expect(climb.isClimbing).toBe(true);
    for (let i = 0; i < 3 && climb.isClimbing; i++) step({ crouch: true });
    expect(climb.isClimbing).toBe(false);
    expect(p.feet).toBe(600);
  });

  it('agarrado no pé, andar para o lado solta', () => {
    const { climb, vel, step } = setup();
    step({ climb: true });
    expect(climb.isClimbing).toBe(true);
    step({ move: -1 });
    expect(climb.isClimbing).toBe(false);
    expect(vel.x).toBe(-160);
  });

  it('pular agarrado solta com impulso', () => {
    const { climb, vel, step } = setup();
    step({ climb: true });
    step({ climb: true });
    step({ jump: true, move: 1 });
    expect(climb.isClimbing).toBe(false);
    expect([vel.x, vel.y]).toEqual([220, -520]);
  });

  it('morrer agarrado solta a escada', () => {
    const { climb, p, step } = setup();
    step({ climb: true });
    p.alive = false;
    step({});
    expect(climb.isClimbing).toBe(false);
  });

  it('parado na escada a animação para; subindo ou descendo ela anda', () => {
    const { p, step } = setup();
    step({ climb: true });
    step({ climb: true });
    expect(p.sprite.anims.timeScale).toBe(1.4);
    step({});
    expect(p.sprite.anims.timeScale).toBe(0);
  });

  it('no pé da escada, agachar não agarra (só ▲ sobe)', () => {
    const { climb, p, step } = setup();
    step({ crouch: true });
    expect(climb.isClimbing).toBe(false);
    expect(p.feet).toBe(600);
  });

  it('longe da escada, ▲ não faz nada; no meio do passo em arco também não agarra', () => {
    const a = setup();
    a.p.x = 900;
    a.step({ climb: true });
    expect(a.climb.isClimbing).toBe(false);
    const b = setup();
    b.p.zipping = true;
    b.step({ climb: true });
    expect(b.climb.isClimbing).toBe(false);
  });

  it('pular segurando ▲ no meio da escada solta pulando, não como se chegasse no alto', () => {
    const { climb, vel, step, tweens } = setup({ platform: () => true });
    step({ climb: true });
    step({ climb: true });
    step({ climb: true, jump: true, move: -1 });
    expect(climb.isClimbing).toBe(false);
    expect(tweens).toHaveLength(0);
    expect([vel.x, vel.y]).toEqual([-220, -520]);
  });
});
