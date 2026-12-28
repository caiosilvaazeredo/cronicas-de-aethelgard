/**
 * R4-10: com `tightBack`, o golpe do inimigo só alcança atrás no 1º quadro ativo (goblin-tocha,
 * panda). R4-11: a picareta sobe no máximo 2 blocos; a aranha sobe o paredão inteiro.
 */
import { describe, expect, it, vi } from 'vitest';
import './setup-node';
vi.mock('phaser', async () => await import('./phaser-stub'));

const { Fighter } = await import('../game/Fighter');
const { CHARS } = await import('../game/characters');
const { TILE } = await import('../config');

type HB = { x1: number; x2: number } | null;
const hitBox = (f: object): HB => (Fighter.prototype.activeHitBox as () => HB).call(f);

/** Goblin-tocha olhando para a direita, em x = 500, no quadro `frame` do golpe. */
function torch(frame: number, tightBack: boolean, isPlayer = false) {
  const def = CHARS.torchgob;
  return {
    def,
    state: 'attack',
    x: 500,
    feet: 600,
    facing: 1,
    attackLow: false,
    isPlayer,
    tightBack,
    attackFrame: () => frame,
  };
}

/** O alvo 40 px atrás está dentro da caixa? */
const hitsBehind = (f: object) => {
  const hb = hitBox(f);
  return !!hb && hb.x1 <= 500 - 40;
};

describe('golpe para trás no quadro certo (R4-10)', () => {
  it('a ficha do goblin-tocha começa no quadro 2 e alcança atrás', () => {
    expect(CHARS.torchgob.melee?.from).toBe(2);
    expect(CHARS.torchgob.melee?.back ?? 0).toBeGreaterThan(40);
  });

  it('com tightBack: o quadro 3 não acerta 40 px atrás; o quadro 2 acerta', () => {
    expect(hitsBehind(torch(3, true))).toBe(false);
    expect(hitsBehind(torch(2, true))).toBe(true);
  });

  it('sem tightBack (coop, Versus), acerta atrás como hoje em todo quadro ativo', () => {
    expect(hitsBehind(torch(3, false))).toBe(true);
    expect(hitsBehind(torch(5, false))).toBe(true);
  });

  it('a forma do jogador não muda, mesmo com a regra ligada', () => {
    expect(hitsBehind(torch(3, true, true))).toBe(true);
  });

  it('a frente do golpe é a mesma com e sem a regra', () => {
    expect(hitBox(torch(3, true))!.x2).toBe(hitBox(torch(3, false))!.x2);
  });
});

/** Caveira (ou aranha) encostada numa parede alta à direita, com física de mentira. */
function climber(climb: boolean) {
  const body = {
    blocked: { left: false, right: true },
    velocity: { x: 0, y: 0 },
    setVelocity(x: number, y: number) {
      body.velocity.x = x;
      body.velocity.y = y;
    },
  };
  const sprite = { setAngle: () => sprite, play: () => sprite, anims: { currentAnim: null } };
  const f = {
    def: { id: climb ? 'spider' : 'skull', climb },
    body,
    sprite,
    isPlayer: true,
    facing: 1,
    feet: 600,
    intent: { move: 1, jump: false },
    climbDir: 0,
    climbHop: 0,
    climbFromY: 0,
    climbArmed: true,
    wallProbe: undefined,
  };
  const top = 600 - 6 * TILE;
  const update = (Fighter.prototype as unknown as { updateClimb: (dt: number, grounded: boolean) => void }).updateClimb;
  const step = (dt: number) => {
    const grounded = f.feet >= 600 && body.velocity.y >= 0;
    update.call(f, dt, grounded);
    // Gravidade e posição; a parede acaba em `top` (passou dela, não está mais encostado).
    body.velocity.y += 1500 * dt;
    f.feet = Math.min(600, f.feet + body.velocity.y * dt);
    body.blocked.right = f.feet > top && body.velocity.x > 0;
  };
  return { f, step, top };
}

describe('picareta sobe 2 blocos (R4-11)', () => {
  it('com a picareta, 3 s segurando contra a parede de 6 blocos sobem no máximo 2', () => {
    const { f, step } = climber(false);
    let best = f.feet;
    for (let t = 0; t < 3; t += 1 / 60) {
      step(1 / 60);
      best = Math.min(best, f.feet);
    }
    expect(600 - best).toBeLessThanOrEqual(2 * TILE + 8);
    expect(600 - best).toBeGreaterThan(TILE);
    // Fica presa lá em cima, sem escorregar até o chão.
    expect(f.feet).toBeLessThan(600 - TILE);
  });

  it('soltando a direção, a caveira desgruda e cai', () => {
    const { f, step } = climber(false);
    for (let t = 0; t < 1.5; t += 1 / 60) step(1 / 60);
    f.intent.move = 0;
    for (let t = 0; t < 1.5; t += 1 / 60) step(1 / 60);
    expect(f.feet).toBe(600);
  });

  it('a aranha chega ao topo do paredão', () => {
    const { f, step, top } = climber(true);
    let best = f.feet;
    for (let t = 0; t < 3; t += 1 / 60) {
      step(1 / 60);
      best = Math.min(best, f.feet);
    }
    expect(best).toBeLessThanOrEqual(top);
  });
});
