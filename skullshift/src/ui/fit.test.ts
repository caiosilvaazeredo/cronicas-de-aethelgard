import { describe, expect, it } from 'vitest';
import { atLeast, fitInto, scaleFor } from './fit';

describe('responsividade: contas de tamanho', () => {
  it('escala segue o lado que aperta', () => {
    expect(scaleFor(1280, 720, 720)).toBe(1);
    expect(scaleFor(844, 390, 720)).toBeCloseTo(0.542, 3);
    expect(scaleFor(390, 844, 2770)).toBeCloseTo(0.305, 3);
  });
  it('no computador o tamanho não muda; no celular a letra chega ao mínimo', () => {
    expect(atLeast(14, 12, 1)).toBe(14);
    expect(atLeast(14, 12, 0.542) * 0.542).toBeGreaterThanOrEqual(11.9);
  });
  it('não cresce sem limite numa janela minúscula', () => {
    expect(atLeast(14, 12, 0.1)).toBe(31);
  });
  it('fitInto só encolhe', () => {
    const o = { width: 200, height: 50, scaleX: 1, setScale(s: number) { this.scaleX = s; } };
    expect(fitInto(o, 100)).toBe(0.5);
    expect(fitInto(o, 400)).toBe(1);
  });
});
