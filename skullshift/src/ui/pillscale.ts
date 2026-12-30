import { cssScale, legible } from './fit';
import { wantsTouchControls } from '../config';

/** Altura desenhada de um pillButton em escala 1 (58 do corpo + 10 da sombra). */
const PILL_H = 68;

/** Escala de um pillButton: a pedida ou, no toque, a que o desenha com pelo menos `min` px de CSS de altura. */
export function pillScale(base: number, min = 28): number {
  return wantsTouchControls() ? Math.max(base, min / (PILL_H * cssScale())) : base;
}

/** Largura que o botão precisa ter para ocupar `w` px do jogo já na escala `s`, sem passar de `max`. */
export function pillWidth(w: number, s: number, max: number): number {
  return Math.round(Math.min(max, w / s));
}

/** Duas fileiras de botões no pé da tela em pé: centros (`y1` a de cima) e onde começa a área de toque delas. */
export function pillRows(HH: number): { y1: number; y2: number; top: number } {
  const gap = Math.max(170, legible(170, 48));
  const y2 = HH - Math.max(130, Math.round(gap * 0.58));
  return { y1: y2 - gap, y2, top: Math.round(y2 - gap * 1.45) };
}
