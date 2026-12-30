import type Phaser from 'phaser';
import { VIEW, W } from '../config';
import { cardButton, type Card, type CardTone } from './card';
import { compact, legible, tapSize } from './fit';
import type { FocusItem } from './focus';
import { hotkey } from './hotkey';
import { icon, type IconId } from './icons';

/** Rodapé das telas de entrada: VOLTAR à esquerda, ação amarela à direita, o resto no meio. */
export interface FootBtn {
  label: string;
  act: () => void;
  /** Tecla e botão do controle mostrados no selo. Nos extras o rodapé já liga os dois; voltar e amarelo são do focusNav. */
  key: string;
  pad: number;
  w?: number;
  icon?: IconId;
  /** Centro, só deitado. Sem ele, o rodapé distribui sozinho. */
  x?: number;
  tone?: CardTone;
}
export interface FootItem extends FocusItem {
  obj: Card & { setLabel(s: string): void };
}

interface Slot {
  x: number;
  y: number;
  w: number;
}
const GAP = 16;

/** Conta pura: onde fica cada botão. Ordem da resposta: voltar, extras, principal. */
export function footerSlots(P: boolean, HH: number, back: { w?: number }, extra: Array<{ w?: number; x?: number }>, main?: { w?: number }): Slot[] {
  if (P) {
    const [y1, y2, full] = [HH - 310, HH - 130, W - 96];
    const vao = extra.length > 2 ? 32 : 24;
    const ew = (full - vao * (extra.length - 1)) / Math.max(1, extra.length);
    const bw = main ? 440 : 480;
    const out: Slot[] = [{ x: 48 + bw / 2, y: y2, w: bw }];
    extra.forEach((_, i) => out.push({ x: 48 + ew / 2 + i * (ew + vao), y: y1, w: ew }));
    if (main) out.push({ x: W - 48 - (full - bw - 24) / 2, y: y2, w: full - bw - 24 });
    return out;
  }
  const y = 668;
  const bw = back.w ?? 210;
  const mw = main?.w ?? 250;
  const out: Slot[] = [{ x: 40 + bw / 2, y, w: bw }];
  const from = 40 + bw + GAP;
  const to = main ? W - 45 - mw - GAP : W - 48;
  const want = extra.map((e) => e.w ?? 210);
  const sum = want.reduce((a, b) => a + b, 0);
  const k = Math.min(1, (to - from - GAP * (extra.length - 1)) / Math.max(1, sum));
  const ws = want.map((v) => Math.floor(v * k));
  const used = ws.reduce((a, b) => a + b, 0);
  // Com o amarelo na ponta, os extras se espalham no meio; sem ele, encostam à direita.
  const gap = main ? Math.max(GAP, Math.min(90, (to - from - used) / (extra.length + 1))) : GAP;
  const block = used + gap * (extra.length - 1);
  let x = main ? from + (to - from - block) / 2 : to - block;
  extra.forEach((e, i) => {
    out.push({ x: e.x ?? Math.round(x + ws[i] / 2), y, w: ws[i] });
    x += ws[i] + gap;
  });
  if (main) out.push({ x: W - 45 - mw / 2, y, w: mw });
  return out;
}

export function footer(scene: Phaser.Scene, o: { back: FootBtn; main?: FootBtn; extra?: FootBtn[] }): FootItem[] {
  const P = VIEW.portrait;
  const extra = o.extra ?? [];
  const slots = footerSlots(P, scene.scale.height, o.back, extra, o.main);
  const h = P ? Math.min(168, Math.max(110, tapSize(110))) : compact() ? 77 : 58;
  const btns = [o.back, ...extra, ...(o.main ? [o.main] : [])];
  return btns.map((b, i) => {
    const s = slots[i];
    const main = b === o.main;
    const font = P ? legible(main ? 54 : 44, 13) : compact() ? 32 : main ? 29 : 26;
    const px = P ? 5 : 3;
    const obj = cardButton(scene, s.x, s.y, b.label, {
      w: s.w,
      h,
      act: b.act,
      tone: b.tone ?? (main ? 'main' : 'plain'),
      font: Math.min(font, Math.round(h * 0.52)),
      icon: b.icon && icon(scene, 0, 0, b.icon, 16 * Math.min(px, Math.floor((h - 14) / 16))),
    });
    // ESC, ENTER, A e B são do focusNav; os extras têm tecla própria, ligada aqui.
    hotkey(scene, obj, b.key, b.pad, extra.includes(b) ? () => obj.press() : undefined);
    return { obj, act: () => obj.press() };
  });
}
