/**
 * IA dos inimigos (EnemyAI) com lutadores de mentira: quando acorda, tempo de reação, aproximar
 * e golpear, não cair de degrau, quem arremessa mantém distância, defender o golpe do jogador,
 * investida do Tubarão-Martelo, Lagarto de Areia enterrado e nadar atrás do jogador.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import './setup-node';
vi.mock('phaser', async () => await import('./phaser-stub'));

// Sorteios controlados: sem acaso nos testes.
const R = { chance: false, fb: 0 as number | null };
vi.mock('../net/random', () => ({
  chance: () => R.chance,
  fbetween: (a: number) => (R.fb === null ? a : R.fb),
}));

const { EnemyAI } = await import('../game/ai');

type F = Record<string, unknown> & { x: number; feet: number };
const DT = 100; // ms por quadro (stepDelta)

function world(groundAt: (x: number) => number | null = () => 500) {
  const scene = { stepDelta: DT, time: { now: 0 }, add: { graphics: () => new Proxy({}, { get: (_t, k) => (k === 'destroy' || k === 'clear' ? () => g : () => g) }) } };
  const g: unknown = new Proxy({}, { get: () => () => g });
  const fighter = (x: number, extra: Record<string, unknown> = {}): F => ({
    x,
    feet: 500,
    alive: true,
    state: 'idle',
    attackId: 0,
    facing: 1,
    faceTarget: null,
    freeSwim: false,
    onGround: true,
    buried: false,
    def: { melee: { reach: 80 } },
    sprite: { scene, depth: 5 },
    ...extra,
  });
  const level = { groundY: groundAt };
  return { scene, fighter, level: level as never };
}

beforeEach(() => {
  R.chance = false;
  R.fb = 0;
});

describe('quando o inimigo age', () => {
  it('sem alvo ou com o alvo morto fica parado', () => {
    const w = world();
    const me = w.fighter(0);
    expect(new EnemyAI(me as never, () => null, w.level).read()).toMatchObject({ move: 0, attack: false });
    const dead = w.fighter(50, { alive: false });
    expect(new EnemyAI(me as never, () => dead as never, w.level).read()).toMatchObject({ move: 0, attack: false });
    expect(me.faceTarget).toBeNull();
  });

  it('jogador longe (mais de 520) ou bem mais alto: não persegue', () => {
    const w = world();
    const me = w.fighter(0);
    const far = w.fighter(600);
    expect(new EnemyAI(me as never, () => far as never, w.level).read().move).toBe(0);
    const above = w.fighter(100, { feet: 300 });
    expect(new EnemyAI(me as never, () => above as never, w.level).read().move).toBe(0);
  });

  it('ao avistar, espera o tempo de reação antes do primeiro golpe', () => {
    const w = world();
    R.fb = 0.45;
    const me = w.fighter(0);
    const p = w.fighter(50);
    const ai = new EnemyAI(me as never, () => p as never, w.level);
    const hits: boolean[] = [];
    for (let i = 0; i < 8; i++) hits.push(ai.read().attack);
    // 0,45 s de reação a 0,1 s por quadro: golpeia no 6º quadro, não antes.
    expect(hits.indexOf(true)).toBe(5);
    expect(me.faceTarget).toBe(50);
  });
});

describe('corpo a corpo', () => {
  it('anda até o jogador e golpeia quando chega perto', () => {
    const w = world();
    const me = w.fighter(0);
    const p = w.fighter(300);
    const ai = new EnemyAI(me as never, () => p as never, w.level);
    expect(ai.read().move).toBeCloseTo(0.75);
    p.x = -300;
    expect(ai.read().move).toBeCloseTo(-0.75);
    // Chegou: depois do tempo de reação, golpeia.
    p.x = 60;
    let attacked = false;
    for (let i = 0; i < 6 && !attacked; i++) attacked = ai.read().attack;
    expect(attacked).toBe(true);
  });

  it('não golpeia de novo no meio do próprio golpe', () => {
    const w = world();
    const me = w.fighter(0, { state: 'attack' });
    const p = w.fighter(60);
    const ai = new EnemyAI(me as never, () => p as never, w.level);
    for (let i = 0; i < 10; i++) expect(ai.read().attack).toBe(false);
  });

  it('não anda para o buraco nem despenca do degrau', () => {
    // Chão só até x = 100; depois um buraco.
    const w = world((x) => (x <= 100 ? 500 : null));
    const me = w.fighter(90);
    const p = w.fighter(380);
    expect(new EnemyAI(me as never, () => p as never, w.level).read().move).toBe(0);
    // Degrau (chão 40 px mais baixo) também não.
    const w2 = world((x) => (x <= 100 ? 500 : 540));
    const me2 = w2.fighter(90);
    expect(new EnemyAI(me2 as never, () => w2.fighter(380) as never, w2.level).read().move).toBe(0);
  });

  it('colado no jogador, recua um passo de vez em quando', () => {
    const w = world();
    const me = w.fighter(0);
    const p = w.fighter(20);
    const ai = new EnemyAI(me as never, () => p as never, w.level);
    R.fb = 5; // golpes bem espaçados
    const moves: number[] = [];
    for (let i = 0; i < 30; i++) moves.push(ai.read().move);
    // Um passo a cada 0,8 s: em 3 s, uns 4 passos, não todo quadro.
    const back = moves.filter((m) => m === -1).length;
    expect(back).toBeGreaterThanOrEqual(3);
    expect(back).toBeLessThanOrEqual(5);
    expect(moves.every((m) => m <= 0)).toBe(true);
  });

  it('a meia distância do golpe não recua; sem chão atrás também não', () => {
    const w = world();
    R.fb = 5;
    const p = w.fighter(60);
    const mid = new EnemyAI(w.fighter(0) as never, () => p as never, w.level);
    for (let i = 0; i < 20; i++) expect(mid.read().move).toBe(0);
    const w2 = world((x) => (x >= 0 ? 500 : null));
    const p2 = w2.fighter(20);
    const edge = new EnemyAI(w2.fighter(0) as never, () => p2 as never, w2.level);
    for (let i = 0; i < 20; i++) expect(edge.read().move).toBe(0);
  });
});

describe('quem arremessa', () => {
  it('perto demais recua, longe demais se aproxima, no meio arremessa parado', () => {
    const w = world();
    R.fb = 0.25; // tempo de reação
    const me = w.fighter(0, { def: { projectile: {} } });
    const p = w.fighter(100);
    const ai = new EnemyAI(me as never, () => p as never, w.level);
    let it = ai.read();
    expect(it.move).toBeCloseTo(-0.8);
    p.x = 500;
    it = ai.read();
    expect(it.move).toBeCloseTo(0.7);
    p.x = 300;
    it = ai.read();
    expect([it.attack, it.move]).toEqual([false, 0]);
    it = ai.read();
    expect([it.attack, it.move]).toEqual([true, 0]);
  });

  it('não arremessa com o jogador em outra altura', () => {
    const w = world();
    const me = w.fighter(0, { def: { projectile: {} } });
    const p = w.fighter(300, { feet: 430 });
    const ai = new EnemyAI(me as never, () => p as never, w.level);
    for (let i = 0; i < 10; i++) expect(ai.read().attack).toBe(false);
  });
});

describe('reações e habilidades', () => {
  it('golpe do jogador ao alcance: às vezes defende, uma vez por golpe', () => {
    const w = world();
    const me = w.fighter(0);
    const p = w.fighter(100, { state: 'attack', attackId: 1 });
    const ai = new EnemyAI(me as never, () => p as never, w.level);
    R.chance = true;
    // Defende uns quadros (0,45 s) e depois para.
    const g: boolean[] = [];
    for (let i = 0; i < 8; i++) g.push(ai.read().guard);
    expect(g.slice(0, 4)).toEqual([true, true, true, true]);
    expect(g.slice(5)).toEqual([false, false, false]);
    // Mesmo golpe (mesmo id) não faz defender de novo.
    expect(ai.read().guard).toBe(false);
    p.attackId = 2;
    expect(ai.read().guard).toBe(true);
  });

  it('golpe do jogador fora do alcance não faz defender; arremesso de longe faz', () => {
    const w = world();
    R.chance = true;
    const me = w.fighter(0);
    const p = w.fighter(300, { state: 'attack', attackId: 1 });
    expect(new EnemyAI(me as never, () => p as never, w.level).read().guard).toBe(false);
    const thrower = w.fighter(300, { state: 'attack', attackId: 1, def: { projectile: {} } });
    expect(new EnemyAI(w.fighter(0) as never, () => thrower as never, w.level).read().guard).toBe(true);
  });

  it('investida: de média distância dispara correndo', () => {
    const w = world();
    const me = w.fighter(0);
    const p = w.fighter(300);
    const ai = new EnemyAI(me as never, () => p as never, w.level, 'charge');
    let it = ai.read();
    for (let i = 0; i < 4; i++) it = ai.read();
    expect([it.move, it.sprint]).toEqual([1, true]);
  });

  it('Lagarto de Areia: enterrado até o jogador chegar, sai pulando e atacando', () => {
    const w = world();
    const me = w.fighter(0);
    const p = w.fighter(300);
    const ai = new EnemyAI(me as never, () => p as never, w.level, 'burrow');
    expect(me.buried).toBe(true);
    expect(ai.read()).toMatchObject({ move: 0, jump: false, attack: false });
    p.x = 150;
    const it = ai.read();
    expect([it.jump, it.attack, me.buried]).toEqual([true, true, false]);
  });

  it('Lagarto de Areia: longe do jogador por 3,5 s volta para baixo da areia', () => {
    const w = world();
    const me = w.fighter(0);
    const p = w.fighter(150);
    const ai = new EnemyAI(me as never, () => p as never, w.level, 'burrow');
    ai.read();
    expect(me.buried).toBe(false);
    p.x = 400;
    w.scene.time.now = 3000;
    ai.read();
    expect(me.buried).toBe(false);
    w.scene.time.now = 3600;
    ai.read();
    expect(me.buried).toBe(true);
  });

  it('debaixo d\'água segue o jogador para cima e para baixo', () => {
    const w = world(() => null);
    const me = w.fighter(0, { freeSwim: true });
    const p = w.fighter(200, { feet: 300 });
    const ai = new EnemyAI(me as never, () => p as never, w.level);
    let it = ai.read();
    expect([it.up, it.crouch]).toEqual([true, false]);
    expect(it.move).toBeCloseTo(0.75);
    p.feet = 700;
    it = ai.read();
    expect([it.up, it.crouch]).toEqual([false, true]);
  });
});
