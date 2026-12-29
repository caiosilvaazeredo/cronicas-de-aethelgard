import { VIEW, W, wantsTouchControls } from '../config';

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
  return scaleFor(window.innerWidth, window.innerHeight, VIEW.h);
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
