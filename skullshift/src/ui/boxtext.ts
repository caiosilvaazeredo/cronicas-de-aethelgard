import type Phaser from 'phaser';
import { baseFont } from '../i18n';
import { legible } from './fit';
import { inputMode, type InputMode } from './hotkey';

/**
 * Texto de várias linhas numa caixa: quebra em `w` e, se passar de `h`, a letra encolhe até caber
 * (uma palavra só mais larga que a caixa também encolhe). Para uma linha só, use boxTr (i18n).
 */
export function wrapFit<T extends Phaser.GameObjects.Text>(t: T, w: number, h: number, size = baseFont(t)): T {
  t.setWordWrapWidth(w);
  let s = size;
  t.setFontSize(s);
  while (s > 8 && (t.height > h || t.width > w + 1)) t.setFontSize((s = Math.max(8, Math.floor(s * 0.94))));
  return t;
}

/** Etiqueta curta: 11 px no olho, com a folga do arredondamento. */
export const tagPx = (base: number): string => `${legible(base, 11.3)}px`;

/** Letra (px do jogo) para um texto dentro de algo com escala `s`: `min` px de CSS no olho. */
export function innerPx(base: number, s: number, min = 11.3): string {
  return `${Math.round((legible(base * s, min) / s) * 10) / 10}px`;
}

/** Chama `fn` agora e a cada troca entre teclado, controle e toque, enquanto a cena viver. */
export function onInputMode(scene: Phaser.Scene, fn: (m: InputMode) => void): void {
  let m = inputMode();
  fn(m);
  const check = () => {
    const now = inputMode();
    if (now !== m) fn((m = now));
  };
  scene.events.on('update', check);
  scene.events.once('shutdown', () => scene.events.off('update', check));
}

/** Dica de rodapé que só fala do que a pessoa tem na mão (vazia = some). */
export function modeHint<T extends Phaser.GameObjects.Text>(t: T, by: Record<InputMode, string>): T {
  onInputMode(t.scene, (m) => t.scene && t.setText(by[m]).setVisible(!!by[m]));
  return t;
}

/** Centro dos botões do alto em tela baixa: com teclado ou controle descem, para a etiqueta da tecla não ser cortada. */
export const topRow = (y: number): number => (inputMode() === 'touch' ? y : y + 11);
