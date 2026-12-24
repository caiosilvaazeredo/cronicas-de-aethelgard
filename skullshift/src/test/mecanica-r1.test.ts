/**
 * Rodada 1 de qualidade (mecânica): pulo variável, vidas do HUD e vida dos chefes de voo.
 */
import { describe, expect, it, vi } from 'vitest';
import './setup-node';
vi.mock('phaser', async () => await import('./phaser-stub'));

const { cutJumpVy, JUMP_CUT_V, COYOTE_MS, JUMP_BUFFER_MS } = await import('../game/Fighter');
const { GRAVITY, JUMP_V } = await import('../config');
const { shmupBossHp, BOSS_DASH_WINDUP } = await import('../game/shmup');
const { livesLeft } = await import('../scenes/GameScene');

/** Altura do pulo (px) a 60 quadros/s, segurando PULAR por `heldFrames` quadros. */
function jumpHeight(heldFrames: number): number {
  const dt = 1 / 60;
  let vy = -JUMP_V;
  let y = 0;
  let top = 0;
  for (let f = 1; f < 200 && (vy < 0 || f === 1); f++) {
    vy = cutJumpVy(vy, f < heldFrames);
    vy += GRAVITY * dt;
    y += vy * dt;
    top = Math.min(top, y);
  }
  return -top;
}

describe('pulo variável', () => {
  it('segurado inteiro é igual ao pulo de sempre', () => {
    const full = jumpHeight(999);
    expect(full).toBeGreaterThan(100);
    // Segurar até o topo não corta nada.
    expect(jumpHeight(Math.ceil((JUMP_V / GRAVITY) * 60) + 1)).toBe(full);
  });
  it('toque curto fica em 45 px ou menos', () => {
    expect(jumpHeight(1)).toBeLessThanOrEqual(45);
    expect(jumpHeight(2)).toBeLessThanOrEqual(45);
  });
  it('só corta quem sobe rápido e já soltou', () => {
    expect(cutJumpVy(-500, true)).toBe(-500);
    expect(cutJumpVy(-500, false)).toBe(-JUMP_CUT_V);
    expect(cutJumpVy(-100, false)).toBe(-100);
    expect(cutJumpVy(200, false)).toBe(200);
  });
  it('janelas de coyote e buffer', () => {
    expect(COYOTE_MS).toBe(100);
    expect(JUMP_BUFFER_MS).toBe(120);
  });
});

describe('vidas do HUD', () => {
  it('desce já na primeira morte (Padrão: 5→0)', () => {
    expect([0, 1, 2, 3, 4, 5].map((d) => livesLeft(6, d))).toEqual([5, 4, 3, 2, 1, 0]);
    expect(livesLeft(Infinity, 3)).toBeNull();
  });
});

describe('chefes de voo', () => {
  it('rota do morcego: vida para 15 s ou mais de tiro triplo contínuo', () => {
    const hitsPerSec = 3 / 0.19;
    expect(shmupBossHp('imp', 'bat') / hitsPerSec).toBeGreaterThanOrEqual(15);
    expect(shmupBossHp('king', 'bat') / hitsPerSec).toBeGreaterThanOrEqual(15);
  });
  it('rota da abelha sem mudança', () => {
    expect(shmupBossHp('imp', 'bee')).toBe(40);
    expect(shmupBossHp('king', 'bee')).toBe(60);
  });
  it('bote avisa 450 ms antes', () => expect(BOSS_DASH_WINDUP).toBe(0.45));
});
