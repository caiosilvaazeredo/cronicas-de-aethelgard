/**
 * Rodada 2 de qualidade (mecânica): defesa contra inimigo de golpe curto, preparo mínimo dos
 * golpes da IA, aviso da aranha pendurada, língua do Rei Lagarto e fumaça/lampejo.
 */
import { describe, expect, it, vi } from 'vitest';
import './setup-node';
vi.mock('phaser', async () => await import('./phaser-stub'));

const { guardBreakRange, guardStunMs, mixColor, HANGER_WARN_MS, MEMORY_VEIL } = await import('../scenes/GameScene');
const { enemyWindup, ENEMY_WINDUP_S } = await import('../game/Fighter');
const { tongueY } = await import('../game/kings');
const { CHARS } = await import('../game/characters');
const { CROUCH_SCALE } = await import('../game/crouch');
const { GRAVITY, FLOOR_Y } = await import('../config');

describe('R2-01: quebra de defesa', () => {
  it('inimigo de golpe curto a reach×0,85 não quebra a defesa', () => {
    for (const id of ['torchgob', 'bee', 'pig', 'bat'] as const) {
      const reach = CHARS[id].melee!.reach;
      expect(reach * 0.85).toBeGreaterThan(guardBreakRange(false, reach));
    }
  });
  it('Versus jogador × jogador continua 58 px e 950 ms', () => {
    expect(guardBreakRange(true, 80)).toBe(58);
    expect(guardStunMs(true, true)).toBe(950);
  });
  it('IA quebrando a defesa do jogador atordoa 600 ms', () => {
    expect(guardStunMs(false, true)).toBe(600);
    // Contra do jogador na IA segue igual.
    expect(guardStunMs(true, false)).toBe(950);
  });
});

describe('R2-02: preparo mínimo dos golpes inimigos', () => {
  const windupMs = (id: keyof typeof CHARS) => {
    const d = CHARS[id];
    return (enemyWindup(false, d.melee!.from, d.attack.fps) + d.melee!.from / d.attack.fps) * 1000;
  };
  it('porco e goblin levam ≥ 300 ms do aviso ao acerto', () => {
    expect(windupMs('pig')).toBeGreaterThanOrEqual(ENEMY_WINDUP_S * 1000 - 1e-6);
    expect(windupMs('goblin')).toBeGreaterThanOrEqual(ENEMY_WINDUP_S * 1000 - 1e-6);
  });
  it('minotauro (já lento) não muda', () => {
    const d = CHARS.minotaur;
    expect(enemyWindup(false, d.melee!.from, d.attack.fps)).toBe(0);
  });
  it('formas do jogador não mudam', () => {
    for (const d of Object.values(CHARS)) expect(enemyWindup(true, d.melee?.from, d.attack.fps)).toBe(0);
  });
});

describe('R2-03: aranha pendurada', () => {
  it('do "!" ao impacto em quem está em pé leva ≥ 650 ms', () => {
    // Cai de HANG_FEET (236) com 120 px/s para baixo até a cabeça de quem está no chão.
    const dist = FLOOR_Y - 70 - 236;
    const dt = 1 / 60;
    let y = 0;
    let vy = 120;
    let t = 0;
    while (y < dist) {
      vy += GRAVITY * dt;
      y += vy * dt;
      t += dt;
    }
    expect(HANGER_WARN_MS + t * 1000).toBeGreaterThanOrEqual(650);
  });
});

describe('R2-04: língua do Rei Lagarto', () => {
  it('alta acerta quem está em pé e passa por cima de quem agacha', () => {
    const floor = 600;
    const y = tongueY(false, floor);
    const top = y - 8;
    const bottom = y + 8;
    // Topo agachado em floor-33: a língua passa por cima.
    expect(bottom).toBeLessThan(floor - 33);
    // Em pé o corpo é 1/CROUCH_SCALE mais alto: o topo (≈ floor-50) fica dentro da língua.
    const standTop = floor - 33 / CROUCH_SCALE;
    expect(standTop).toBeLessThan(bottom);
    expect(top).toBeLessThan(floor - 33);
  });
  it('baixa continua na altura de pular', () => {
    expect(tongueY(true, 600)).toBe(576);
  });
});

describe('R2-05: fumaça e lampejo', () => {
  it('baforada mistura 40% da cor do efeito', () => {
    expect(mixColor(0xffffff, 0x000000, 0.4)).toBe(0x999999);
    expect(mixColor(0x000000, 0xb46bff, 0)).toBe(0);
  });
  it('véu do lampejo ≥ 0,45', () => {
    expect(MEMORY_VEIL).toBeGreaterThanOrEqual(0.45);
  });
});
