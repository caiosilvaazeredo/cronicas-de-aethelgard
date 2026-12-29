import { describe, expect, it } from 'vitest';
import { hashValues, levelSigOf } from './hash';

describe('resumo do estado', () => {
  it('mesmos valores, mesmo resumo', () => {
    expect(hashValues([1.5, 2, true, 'skull'])).toBe(hashValues([1.5, 2, true, 'skull']));
  });
  it('qualquer mudança muda o resumo (até 1 milésimo de pixel)', () => {
    const base = hashValues([100.25, 3, false, 'bat']);
    expect(hashValues([100.251, 3, false, 'bat'])).not.toBe(base);
    expect(hashValues([100.25, 3, true, 'bat'])).not.toBe(base);
    expect(hashValues([100.25, 3, false, 'bee'])).not.toBe(base);
    expect(hashValues([3, 100.25, false, 'bat'])).not.toBe(base);
  });
  it('0 e -0 são iguais; undefined e null contam', () => {
    expect(hashValues([0])).toBe(hashValues([-0]));
    expect(hashValues([undefined])).not.toBe(hashValues([0]));
  });
  it('é um inteiro de 32 bits sem sinal', () => {
    const h = hashValues([Math.PI, 'x']);
    expect(Number.isInteger(h)).toBe(true);
    expect(h).toBeGreaterThanOrEqual(0);
    expect(h).toBeLessThan(2 ** 32);
  });
});

describe('assinatura da fase (V9)', () => {
  const base = { id: 'x', name: 'Ilhas', screens: [{ segments: [[0, 10, 0]], sign: [1, 'ATAQUE na hora'] }], tiles: 'shore' };
  it('placa, nome ou ordem das chaves diferentes: a mesma assinatura', () => {
    const other = { tiles: 'shore', screens: [{ sign: [1, 'ATTACK on time'], segments: [[0, 10, 0]] }], name: 'Islands', id: 'x' };
    expect(levelSigOf(other)).toBe(levelSigOf(base));
  });
  it('chão diferente (ou a placa em outro lugar): outra assinatura', () => {
    expect(levelSigOf({ ...base, screens: [{ segments: [[0, 9, 0]], sign: [1, 'ATAQUE na hora'] }] })).not.toBe(levelSigOf(base));
    expect(levelSigOf({ ...base, screens: [{ segments: [[0, 10, 0]], sign: [2, 'ATAQUE na hora'] }] })).not.toBe(levelSigOf(base));
  });
});
