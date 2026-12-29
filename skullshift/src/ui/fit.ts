import type Phaser from 'phaser';
import { VIEW, W, gameBox, wantsTouchControls } from '../config';

/**
 * Responsividade: o jogo é desenhado em 1280 px de largura e o navegador encolhe tudo para caber na
 * tela. Num celular deitado, 1 px do jogo vira ~0,54 px na tela; em pé, ~0,30. Uma letra de "14px"
 * chega ao olho com 7. Estas contas dizem o tamanho no jogo para chegar ao olho (ou ao dedo) com o
 * tamanho pedido. No computador, em 1280x720 ou mais, nada muda: o tamanho base já passa do mínimo.
 */

/** Conta pura: px de CSS por px do jogo numa janela iw x ih. */
export function scaleFor(iw: number, ih: number, viewH: number): number {
  return Math.min(iw / W, ih / viewH) || 1;
}

/** Quanto 1 px do jogo mede na tela, em px de CSS (1 fora do navegador). */
export function cssScale(): number {
  if (typeof window === 'undefined' || !window.innerWidth) return 1;
  const b = gameBox();
  return scaleFor(b.w, b.h, VIEW.h);
}

/** Deitado e pequeno (celular): pouco espaço, letra e botão precisam crescer e o texto encurtar. */
export function compact(): boolean {
  return !VIEW.portrait && cssScale() < 0.8;
}

/** Conta pura: `base`, ou o necessário para medir `min` px de CSS, sem passar de `max` vezes a base. */
export function atLeast(base: number, min: number, k: number, max = 2.2): number {
  return Math.round(Math.min(base * max, Math.max(base, min / k)));
}

/** Tamanho de letra que chega ao olho com pelo menos `min` px de CSS (12 = texto de ler; 11 = etiqueta). */
export function legible(base: number, min = 12): number {
  return atLeast(base, min, cssScale());
}
/** O mesmo, pronto para `fontSize`. */
export function fpx(base: number, min = 12): string {
  return `${legible(base, min)}px`;
}

/** Letra de um texto do MUNDO (placa, balão): conta a escala da tela e o zoom da câmera. */
export function worldPx(base: number, zoom: number, min = 12): number {
  return atLeast(base, min, cssScale() * (zoom || 1));
}

/** Tempo (ms) para ler um texto JÁ traduzido. Letra japonesa ou chinesa vale por duas. */
export function readMs(text: string, min = 3000, max = 5200, perChar = 60): number {
  let n = 0;
  for (const ch of text) n += /[\u3040-\u30ff\u3400-\u9fff\uf900-\ufaff\uff66-\uff9f]/.test(ch) ? 2 : 1;
  return Math.round(Math.min(max, Math.max(min, n * perChar)));
}

/** Lado (px do jogo) de um alvo que o dedo acerta: `min` px de CSS no toque; no mouse, a base. */
export function tapSize(base: number, min = 40): number {
  return wantsTouchControls() ? atLeast(base, min, cssScale(), 3) : base;
}

interface Fits {
  width: number;
  height: number;
  scaleX: number;
  setScale(s: number): unknown;
}
/** Encolhe `o` só o necessário para caber em `w` x `h`. Devolve a escala usada. */
export function fitInto(o: Fits, w: number, h = Infinity, max = 1): number {
  const s = Math.min(max, w / Math.max(1, o.width), h / Math.max(1, o.height));
  o.setScale(s);
  return s;
}

type Scaled = Phaser.GameObjects.Container;

/** Escala do objeto na tela do jogo (a dele, ou a de repouso informada, vezes a dos pais). */
export function restScale(o: Scaled, own = o.scaleY): number {
  const up = o.parentContainer?.getWorldTransformMatrix().scaleY ?? 1;
  return Math.abs(own * up);
}

/** Chama `fn` no primeiro quadro em que `o` já tem escala: ela costuma ser dada depois da criação. */
export function onFirstRender(o: Scaled, fn: () => void): void {
  const ev = o.scene.sys.events;
  const off = () => void ev.off('prerender', run);
  const run = () => {
    if (!o.scene) return off();
    if (restScale(o) < 0.05) return;
    off();
    fn();
  };
  ev.on('prerender', run);
  o.once('destroy', off);
}

/**
 * Letra (px do jogo) de um texto dentro de algo com escala `s`, para chegar ao olho com `min` px.
 * No computador em 1280x720 ou mais, devolve a base: o tamanho desenhado é o de referência.
 */
export function scaledPx(base: number, s: number, min = 11, max = 1.6): number {
  const k = cssScale();
  return k < 0.95 ? Math.ceil(Math.min(base * max, Math.max(base, min / (k * s)))) : base;
}
