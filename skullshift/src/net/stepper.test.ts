import { describe, expect, it } from 'vitest';
import { FixedStepper, STEP_MS } from './stepper';

describe('relógio de passo fixo', () => {
  it('60 passos por segundo, seja qual for a taxa de quadros da tela', () => {
    for (const fps of [30, 60, 144, 47]) {
      const s = new FixedStepper();
      let steps = 0;
      for (let i = 0; i < fps * 10; i++) steps += s.advance(1000 / fps, () => true);
      expect(Math.abs(steps - 600)).toBeLessThanOrEqual(1);
    }
  });

  it('esperando a rede: não acumula atraso para despejar depois', () => {
    const s = new FixedStepper();
    let ok = false;
    for (let i = 0; i < 60; i++) s.advance(16.7, () => ok);
    ok = true;
    expect(s.advance(16.7, () => ok)).toBeLessThanOrEqual(2);
  });

  it('aba parada por muito tempo não dispara centenas de passos', () => {
    const s = new FixedStepper();
    expect(s.advance(5000, () => true)).toBeLessThanOrEqual(8);
  });

  it('o passo é de 1/60 s', () => {
    expect(STEP_MS).toBeCloseTo(1000 / 60);
  });
});
