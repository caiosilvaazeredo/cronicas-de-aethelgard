import type Phaser from 'phaser';
import { isDesktop } from '../game/platform';

/**
 * Alta resolução no computador.
 *
 * O jogo é feito em 1280×720 (coordenadas, câmeras, toque, tudo). Antes, a tela também tinha
 * 1280×720 pixels e o navegador esticava a imagem até o tamanho da janela, o que deixava texto
 * e bordas grossos ou borrados num monitor grande.
 *
 * Agora, no computador, a tela de desenho tem o tamanho real da janela (até 2×): o canvas fica
 * maior e cada área de desenho na tela (viewport e recorte) é multiplicada pelo mesmo fator. O
 * resto do jogo continua achando que a tela tem 1280×720. Texturas internas (efeitos de câmera,
 * imagens geradas) seguem no tamanho normal.
 *
 * No celular nada muda (desenhar 4× mais pixels pesaria). Dá para desligar nos Ajustes.
 */

/** Computador: mouse como ponteiro principal (ou a versão Steam). */
export function isComputer(): boolean {
  if (isDesktop()) return true;
  try {
    return window.matchMedia('(pointer: fine)').matches && !window.matchMedia('(pointer: coarse)').matches;
  } catch {
    return false;
  }
}

/** Fator de desenho para a janela atual (1 = sem ganho). */
export function wantedScale(cssWidth: number, dpr: number, baseWidth: number, max = 2): number {
  const k = (cssWidth * dpr) / baseWidth;
  if (!(k > 1.1)) return 1;
  return Math.min(max, Math.round(k * 4) / 4);
}

type GL = WebGLRenderingContext & { __hires?: boolean };

let game: Phaser.Game | undefined;
let enabledFn: () => boolean = () => true;

export function installHiRes(g: Phaser.Game, enabled: () => boolean): void {
  game = g;
  enabledFn = enabled;
  const r = g.renderer as Phaser.Renderer.WebGL.WebGLRenderer;
  const gl = (r as unknown as { gl?: GL }).gl;
  if (!gl || gl.__hires || !isComputer()) return;
  gl.__hires = true;
  const canvas = g.canvas;
  const proto = Object.getPrototypeOf(gl) as object;
  const dbw = Object.getOwnPropertyDescriptor(proto, 'drawingBufferWidth')?.get;
  const dbh = Object.getOwnPropertyDescriptor(proto, 'drawingBufferHeight')?.get;
  if (!dbw || !dbh) return;
  const base = () => g.scale.baseSize;
  // Fator atual = tamanho real do canvas / tamanho do jogo (sempre coerente, mesmo no meio de uma troca).
  const kx = () => canvas.width / base().width;
  const ky = () => canvas.height / base().height;
  let onScreen = true;
  const viewport = gl.viewport.bind(gl);
  const scissor = gl.scissor.bind(gl);
  type Area = [number, number, number, number];
  const put = (fn: (x: number, y: number, w: number, h: number) => void, [x, y, w, h]: Area) => {
    const a = onScreen ? kx() : 1;
    const b = onScreen ? ky() : 1;
    fn(Math.round(x * a), Math.round(y * b), Math.round(w * a), Math.round(h * b));
  };
  // Última área pedida, em px do jogo. O Phaser troca de alvo sem pedir a área de novo (câmera com
  // efeito): sem reaplicar, a cena saía ampliada e cortada dentro da textura do efeito.
  let vp: Area | undefined;
  let sc: Area | undefined;
  gl.viewport = (...a: Area) => put(viewport, (vp = a));
  gl.scissor = (...a: Area) => put(scissor, (sc = a));
  const bind = gl.bindFramebuffer.bind(gl);
  gl.bindFramebuffer = (target: number, fb: WebGLFramebuffer | null) => {
    bind(target, fb);
    if (onScreen === (fb === null)) return;
    onScreen = fb === null;
    if (vp) put(viewport, vp);
    if (sc) put(scissor, sc);
  };
  // O Phaser calcula o recorte com a altura da tela: ele vê a altura "do jogo".
  Object.defineProperty(gl, 'drawingBufferWidth', { configurable: true, get: () => Math.round(dbw.call(gl) / kx()) });
  Object.defineProperty(gl, 'drawingBufferHeight', { configurable: true, get: () => Math.round(dbh.call(gl) / ky()) });
  // Foto (modo foto): lê a tela grande e reduz para o tamanho pedido.
  const readPixels = gl.readPixels.bind(gl) as (...a: unknown[]) => void;
  (gl as unknown as { readPixels: (x: number, y: number, w: number, h: number, fmt: number, type: number, out: ArrayBufferView) => void }).readPixels = (x, y, w, h, fmt, type, out) => {
    const a = kx();
    const b = ky();
    if (!onScreen || (a === 1 && b === 1) || !(out instanceof Uint8Array) || fmt !== gl.RGBA || type !== gl.UNSIGNED_BYTE) return readPixels(x, y, w, h, fmt, type, out);
    const W = Math.max(1, Math.round(w * a));
    const H = Math.max(1, Math.round(h * b));
    const big = new Uint8Array(W * H * 4);
    readPixels(Math.round(x * a), Math.round(y * b), W, H, fmt, type, big);
    for (let j = 0; j < h; j++) {
      const sj = Math.min(H - 1, Math.floor((j + 0.5) * b));
      for (let i = 0; i < w; i++) {
        const si = Math.min(W - 1, Math.floor((i + 0.5) * a));
        const s = (sj * W + si) * 4;
        const d = (j * w + i) * 4;
        out[d] = big[s];
        out[d + 1] = big[s + 1];
        out[d + 2] = big[s + 2];
        out[d + 3] = big[s + 3];
      }
    }
  };
  // Reaplica quando o tamanho do jogo muda (celular girando não vem aqui) ou a janela muda.
  g.scale.on('resize', () => setTimeout(updateHiRes, 0));
  window.addEventListener('resize', () => setTimeout(updateHiRes, 50));
  document.addEventListener('fullscreenchange', () => setTimeout(updateHiRes, 50));
  updateHiRes();
}

/** Recalcula o fator (ao mudar a janela ou o ajuste). */
export function updateHiRes(): void {
  const g = game;
  if (!g) return;
  const gl = (g.renderer as unknown as { gl?: GL }).gl;
  if (!gl?.__hires) return;
  const canvas = g.canvas;
  const b = g.scale.baseSize;
  const css = canvas.getBoundingClientRect().width || g.scale.displaySize.width;
  const k = enabledFn() ? wantedScale(css, window.devicePixelRatio || 1, b.width) : 1;
  const w = Math.round(b.width * k);
  const h = Math.round(b.height * k);
  if (canvas.width === w && canvas.height === h) return;
  canvas.width = w;
  canvas.height = h;
  // Refaz viewport e recorte com o tamanho novo (o jogo continua 1280×720 por dentro).
  const r = g.renderer as Phaser.Renderer.WebGL.WebGLRenderer;
  r.resize(b.width, b.height);
}
