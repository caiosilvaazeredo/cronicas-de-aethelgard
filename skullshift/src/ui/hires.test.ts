import { describe, expect, it } from 'vitest';
import { wantedScale } from './hires';

describe('alta resolução: fator de desenho', () => {
  it('janela do tamanho do jogo: sem mudança', () => {
    expect(wantedScale(1280, 1, 1280)).toBe(1);
    expect(wantedScale(1320, 1, 1280)).toBe(1);
  });
  it('monitor Full HD em tela cheia: 1,5×', () => {
    expect(wantedScale(1920, 1, 1280)).toBe(1.5);
  });
  it('tela Retina: até 2×', () => {
    expect(wantedScale(1440, 2, 1280)).toBe(2);
    expect(wantedScale(3840, 1, 1280)).toBe(2);
  });
  it('janela pequena: não diminui', () => {
    expect(wantedScale(640, 1, 1280)).toBe(1);
  });
});
