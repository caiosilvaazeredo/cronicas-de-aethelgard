import { describe, expect, it } from 'vitest';
import { isRealKey } from '../config';

describe('teclado de verdade x teclado da tela', () => {
  it('digitar numa caixa de texto não prova que há teclado', () => {
    expect(isRealKey({ tagName: 'INPUT' })).toBe(false);
    expect(isRealKey({ tagName: 'TEXTAREA' })).toBe(false);
    expect(isRealKey({ tagName: 'DIV', isContentEditable: true })).toBe(false);
  });
  it('tecla no jogo prova', () => {
    expect(isRealKey({ tagName: 'BODY' })).toBe(true);
    expect(isRealKey({ tagName: 'CANVAS' })).toBe(true);
    expect(isRealKey(null)).toBe(true);
  });
});
