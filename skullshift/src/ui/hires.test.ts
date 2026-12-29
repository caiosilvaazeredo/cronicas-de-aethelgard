import { describe, expect, it, vi } from 'vitest';
import { installHiRes, wantedScale } from './hires';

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

/** WebGL de mentira que só guarda a última área de desenho. */
class FakeGL {
  area: number[] = [];
  get drawingBufferWidth() { return 1920; }
  get drawingBufferHeight() { return 1080; }
  bindFramebuffer() {}
  viewport(...a: number[]) { this.area = a; }
  scissor() {}
  readPixels() {}
}

it('câmera com efeito: trocar de alvo sem pedir a área de novo mantém a cena inteira', () => {
  const fino = { matchMedia: (q: string) => ({ matches: q.includes('fine') }), addEventListener: () => {}, devicePixelRatio: 1 };
  vi.stubGlobal('window', fino);
  vi.stubGlobal('document', { addEventListener: () => {} });
  const gl = new FakeGL();
  const canvas = { width: 1280, height: 720, getBoundingClientRect: () => ({ width: 1920 }) };
  const g = { canvas, renderer: { gl, resize: () => {} }, scale: { baseSize: { width: 1280, height: 720 }, displaySize: { width: 1920 }, on: () => {} } };
  installHiRes(g as never, () => true);
  expect(canvas.width).toBe(1920);
  const c = gl as unknown as WebGLRenderingContext;
  c.viewport(0, 0, 1280, 720);
  expect(gl.area).toEqual([0, 0, 1920, 1080]);
  c.bindFramebuffer(1, {} as WebGLFramebuffer);
  expect(gl.area).toEqual([0, 0, 1280, 720]);
  c.bindFramebuffer(1, null);
  expect(gl.area).toEqual([0, 0, 1920, 1080]);
  vi.unstubAllGlobals();
});
