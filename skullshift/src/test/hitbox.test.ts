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
function climber(climb: boolean, wallTiles = 6, startFeet = 600) {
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
    feet: startFeet,
    intent: { move: 1, jump: false },
    climbDir: 0,
    climbHop: 0,
    climbFromY: 0,
    climbArmed: true,
    climbGroundFeet: 600,
    climbSpent: false,
    wallProbe: undefined,
  };
  const top = 600 - wallTiles * TILE;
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
    // R5-01: 2 blocos + 12 px de folga para a borda do degrau (+ 1 quadro de subida).
    expect(600 - best).toBeLessThanOrEqual(2 * TILE + 12 + 8);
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

/**
 * R5-01: física de mentira com andar no ar (a direção empurra para a parede quando a picareta não
 * está agindo), para medir o pulo da posição presa e a borda do degrau.
 */
function walker(climb: boolean, wallTiles: number, startFeet = 600) {
  const c = climber(climb, wallTiles, startFeet);
  const { f, top } = c;
  const body = f.body;
  const update = (Fighter.prototype as unknown as { updateClimb: (dt: number, grounded: boolean) => void }).updateClimb;
  let wallX = 0; // distância até a parede (0 = encostado)
  let onTop = false;
  const step = (dt: number) => {
    const floor = onTop ? top : 600;
    const grounded = f.feet >= floor && body.velocity.y >= 0;
    const vx0 = body.velocity.x;
    update.call(f, dt, grounded);
    // Fora da picareta, a direção anda (como o controle do jogo).
    if (f.climbHop <= 0 && f.climbDir === 0 && body.velocity.x === vx0) body.velocity.x = f.intent.move * 200;
    body.velocity.y += 1500 * dt;
    wallX = Math.max(0, wallX - body.velocity.x * dt);
    // Passou da borda e andou para cima do degrau: o topo vira chão.
    if (f.feet <= top && wallX === 0 && body.velocity.x > 0) onTop = true;
    f.feet = Math.min(onTop ? top : 600, f.feet + body.velocity.y * dt);
    body.blocked.right = wallX === 0 && f.feet > top && body.velocity.x > 0;
  };
  return { f, step, top, onTop: () => onTop };
}

describe('picareta sem regrudar e contada do chão (R5-01)', () => {
  it('presa, PULAR a cada 0,3 s por 3 s numa parede de 6: não passa de 2 blocos + 1 pulo', () => {
    const { f, step } = walker(false, 6);
    let best = f.feet;
    let t = 0;
    for (let i = 0; i < 180; i++, t += 1 / 60) {
      f.intent.jump = i % 18 === 0 && t > 0.6;
      step(1 / 60);
      best = Math.min(best, f.feet);
    }
    expect(600 - best).toBeLessThanOrEqual(2 * TILE + 12 + 48);
  });

  it('cravando a 199 px do chão numa parede de 4, não chega ao topo', () => {
    const { f, step, top } = walker(false, 4, 600 - 199);
    f.climbArmed = true;
    let best = f.feet;
    for (let i = 0; i < 180; i++) {
      f.intent.jump = i % 18 === 9;
      step(1 / 60);
      best = Math.min(best, f.feet);
    }
    expect(best).toBeGreaterThan(top);
  });

  it('degrau de 2 blocos saindo do chão: passa a borda e pisa em cima', () => {
    const { f, step, top, onTop } = walker(false, 2);
    for (let i = 0; i < 120; i++) step(1 / 60);
    expect(onTop()).toBe(true);
    expect(f.feet).toBe(top);
  });

  it('a aranha chega ao topo de 6 (sem mudança)', () => {
    const { step, onTop } = walker(true, 6);
    for (let i = 0; i < 240; i++) step(1 / 60);
    expect(onTop()).toBe(true);
  });

  it('depois do pulo da posição presa, não gruda de novo até pisar no chão', () => {
    const { f, step } = climber(false);
    const update = (Fighter.prototype as unknown as { updateClimb: (dt: number, grounded: boolean) => void }).updateClimb;
    for (let i = 0; i < 90; i++) step(1 / 60);
    f.intent.jump = true;
    step(1 / 60);
    f.intent.jump = false;
    expect(f.climbSpent).toBe(true);
    // Encosta de novo no ar: a picareta não age (nem sobe, nem prende).
    f.climbHop = 0;
    f.body.blocked.right = true;
    f.body.velocity.y = 50;
    update.call(f, 1 / 60, false);
    expect(f.climbDir).toBe(0);
    expect(f.body.velocity.y).toBe(50);
    // Pisou no chão: a flag zera.
    update.call(f, 1 / 60, true);
    expect(f.climbSpent).toBe(false);
  });
});
