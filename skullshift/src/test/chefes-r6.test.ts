import { describe, expect, it, vi } from 'vitest';
vi.mock('phaser', () => ({ default: { Scene: class {}, Input: { Keyboard: { KeyCodes: {} } } } }));
const { HAZARD, highY, rootedWait, MIN_WARN } = await import('../game/boss');
const { BAR_TRACK, contrast, liftColor } = await import('../ui/barcolor');

describe('régua de alturas dos chefes (CH5-06)', () => {
  const floor = 472;
  it('golpe alto pega quem está em pé (50 px) e passa por cima de quem agacha (33 px)', () => {
    for (const h of [14, 16, 26, 30, 36, 44]) {
      const bottom = highY(floor, h) + h / 2;
      expect(bottom).toBeGreaterThan(floor - 50);
      expect(bottom).toBeLessThan(floor - 33);
    }
  });
  it('onda no chão cabe debaixo do pulinho mais curto (34 px)', () => {
    expect(HAZARD.waveY + HAZARD.waveH / 2).toBeLessThan(34);
    expect(HAZARD.waveY - HAZARD.waveH / 2).toBe(0);
  });
});

describe('Aranha-Rainha (CH5-12)', () => {
  it('com o jogador preso, o golpe espera ele se soltar e ainda avisa', () => {
    expect(rootedWait(400, 0)).toBe(400);
    expect(rootedWait(400, 1300) - 1300).toBeGreaterThanOrEqual(MIN_WARN);
  });
});

describe('barras dos chefes (CH5-05)', () => {
  it('todos os chefes ficam a 3:1 ou mais do trilho; quem já estava não muda', () => {
    // Tubarão, Gnomo, Rei dos Morcegos, Rei das Abelhas, Minotauro, Aranha, Príncipe, Lagarto, Mercador.
    for (const c of [0x1e3a8a, 0x7a2a8a, 0xa01e30, 0xb0306a, 0xc8452e, 0xd42a3c, 0x2f4fb8, 0x2a8a7a, 0x9a6ae0]) expect(contrast(liftColor(c, BAR_TRACK), BAR_TRACK)).toBeGreaterThanOrEqual(3);
    expect(contrast(0x1e3a8a, BAR_TRACK)).toBeLessThan(1.5);
    expect(liftColor(0xd8a530, BAR_TRACK)).toBe(0xd8a530);
  });
});
