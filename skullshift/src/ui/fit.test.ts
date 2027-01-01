import { afterEach, describe, expect, it, vi } from 'vitest';
import { applyView, VIEW } from '../config';
import { atLeast, contrast, fitInto, readable, readMs, scaledPx, scaleFor, worldPx } from './fit';

const screen = (innerWidth: number, innerHeight: number) => vi.stubGlobal('window', { innerWidth, innerHeight });
afterEach(() => {
  vi.unstubAllGlobals();
  applyView({ portrait: false, h: 720, pad: 0 });
});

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
  it('letra no mundo conta o zoom da câmera', () => {
    screen(1280, 720);
    expect(worldPx(14, 1)).toBe(14);
    screen(844, 390);
    expect(worldPx(14, 1) * 0.542).toBeGreaterThanOrEqual(11.9);
    applyView({ portrait: true, h: 2770, pad: 118 });
    screen(390, 844);
    expect(VIEW.h).toBe(2770);
    expect(worldPx(14, 2.2) * 0.305 * 2.2).toBeGreaterThanOrEqual(11.7);
  });
  it('tempo de ler: letra japonesa vale duas, com mínimo e máximo', () => {
    expect(readMs('oi')).toBe(3000);
    expect(readMs('a'.repeat(70))).toBe(4200);
    expect(readMs('あ'.repeat(35))).toBe(4200);
    expect(readMs('a'.repeat(200))).toBe(5200);
    expect(readMs('a'.repeat(10), 100, 900, 50)).toBe(500);
  });
  it('letra dentro de botão encolhido: 11 px na tela, e a base no computador', () => {
    screen(1280, 720);
    expect(scaledPx(26, 0.3)).toBe(26);
    screen(844, 390);
    expect(scaledPx(26, 0.7) * 0.7 * 0.542).toBeGreaterThanOrEqual(11);
    expect(scaledPx(26, 0.1)).toBe(42);
  });
});

describe('cor de texto legível', () => {
  it('azul, vermelho e laranja dos jogadores chegam a 4,5:1 sobre o contorno; o que já se lê não muda', () => {
    for (const c of [0x2f7de1, 0xe5463a, 0xff9f1c]) expect(contrast(parseInt(readable(c).slice(1), 16), 0x10223a)).toBeGreaterThanOrEqual(4.5);
    expect(readable(0xff9f1c)).toBe('#ff9f1c');
  });
});
