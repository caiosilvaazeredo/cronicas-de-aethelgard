import type Phaser from 'phaser';
import { VIEW } from '../config';
import { connectedPads, type DeviceId } from '../game/controls';
import { settings } from '../game/settings';
import { PLAYER_TINT } from './devices';
import { inputMode } from './hotkey';
import { Px, sheetTexture } from './pixelart';

/**
 * Os aparelhos numa família só, em pixel: até 66x46 pixels, contorno escuro, três tons, luz do alto
 * à esquerda. Cada textura é desenhada uma vez, com dois quadros: solto e com uma tecla afundada.
 */
export type DeviceArtId = 'kb' | 'kb-left' | 'kb-right' | 'pad' | 'phone' | 'phone-half' | 'hand' | 'mouse' | 'cpu';

export const INK = 0x1d1a2b;
/** Corpo dos aparelhos (cinza-azulado), tecla clara e as cores das ações. */
const BODY = { l: 0x98a2bc, m: 0x6d7692, d: 0x4c5370 };
const CAP = { l: 0xfff7dc, m: 0xe9dcbc, d: 0xb09c78 };
const DIM = { l: 0x8089a4, m: 0x7780a0, d: 0x565e7c };
const LIGHT = { l: 0xffffff, m: 0xdfe6ee, d: 0xa7b2c4 };
export const ACT_COLOR = { move: 0x7a90bc, jump: 0x4caf50, crouch: 0x9b6bf0, guard: 0x1ec8c8, attack: 0xff8c1a, pick: 0xd8a530 };
export const PAD_COLOR: Record<string, number> = { A: 0x4caf50, B: 0xe5533d, X: 0x3f7fd9, Y: 0xf2c230 };

/** Mistura duas cores (k de 0 a 1). */
export function mix(a: number, b: number, k: number): number {
  const ch = (s: number) => Math.round(((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k) << s;
  return ch(16) | ch(8) | ch(0);
}
export const lighter = (c: number, k = 0.4): number => mix(c, 0xffffff, k);
export const darker = (c: number, k = 0.35): number => mix(c, INK, k);

const GLYPH: Record<string, string[]> = {
  A: ['.#.', '#.#', '###', '#.#', '#.#'],
  B: ['##.', '#.#', '##.', '#.#', '##.'],
  X: ['#.#', '#.#', '.#.', '#.#', '#.#'],
  Y: ['#.#', '#.#', '.#.', '.#.', '.#.'],
};
function glyph(p: Px, x: number, y: number, ch: string, c: number): void {
  GLYPH[ch].forEach((r, j) => [...r].forEach((v, i) => v === '#' && p.set(x + i, y + j, c)));
}

/** Retângulo de cantos cortados. */
export function block(p: Px, x: number, y: number, w: number, h: number, c: number, cut = 1): void {
  for (let j = 0; j < h; j++) {
    const e = Math.max(0, cut - Math.min(j, h - 1 - j));
    p.rect(x + e, y + j, w - e * 2, 1, c);
  }
}
/** Luz na borda de cima, sombra embaixo, só na cor `m`. */
function bevel(p: Px, t: { l: number; m: number; d: number }, low = 2): void {
  const src = p.data.slice();
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= p.w || y >= p.h ? -1 : src[y * p.w + x]);
  for (let y = 0; y < p.h; y++)
    for (let x = 0; x < p.w; x++) {
      if (at(x, y) !== t.m) continue;
      if (at(x, y - 1) === -1 || at(x - 1, y) === -1) p.set(x, y, t.l);
      let below = false;
      for (let k = 1; k <= low; k++) if (at(x, y + k) === -1) below = true;
      if (below) p.set(x, y, t.d);
    }
}
// ---------- teclado ----------

type Side = 'full' | 'left' | 'right';
function keyboard(side: Side, tint: number, down: boolean): Px {
  const p = new Px(64, 32);
  block(p, 1, 1, 62, 29, BODY.m, 2);
  bevel(p, BODY, 3);
  const key = (x: number, y: number, w: number, lit: boolean, dim: boolean, press = false) => {
    const t = lit ? { l: lighter(tint, 0.45), m: tint, d: darker(tint, 0.45) } : dim ? DIM : CAP;
    if (press) {
      p.rect(x, y + 1, w, 4, t.d);
      p.rect(x, y + 2, w, 3, t.m);
      return;
    }
    p.rect(x, y, w, 4, t.m);
    p.rect(x, y, w, 1, t.l);
    p.rect(x, y + 4, w, 1, t.d);
  };
  const LEFT = ['1,2', '2,1', '2,2', '2,3', '2,4'];
  const RIGHT = ['2,9', '3,8', '3,9', '3,10', '1,10'];
  const used = new Set([...(side !== 'right' ? LEFT : []), ...(side !== 'left' ? RIGHT : [])]);
  // F e Enter só acendem nas metades: no teclado inteiro bastam os dois jeitos de andar.
  if (side === 'full') ['2,4', '1,10'].forEach((k) => used.delete(k));
  const hit = side === 'right' ? '3,10' : '2,3';
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < 11; c++) {
      if (r === 3 && c > 1 && c < 8) continue;
      const id = `${r},${c}`;
      const dim = side === 'left' ? c > 5 : side === 'right' ? c < 7 : false;
      key(5 + c * 5, 4 + r * 6, 4, used.has(id), dim, down && id === hit);
    }
  key(15, 22, 29, false, side === 'right');
  p.outline(INK);
  return p;
}

// ---------- controle ----------

function gamepad(tint: number, down: boolean): Px {
  const p = new Px(64, 45);
  const oval = (cx: number, cy: number, rx: number, ry: number, c: number) => {
    for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) if ((x * x) / (rx * rx) + (y * y) / (ry * ry) <= 1.05) p.set(cx + x, cy + y, c);
  };
  block(p, 6, 4, 52, 25, BODY.m, 5);
  oval(12, 27, 10, 15, BODY.m);
  oval(51, 27, 10, 15, BODY.m);
  bevel(p, BODY, 3);
  // Botões de cima (LB e RB).
  for (const x of [10, 41]) {
    block(p, x, 1, 13, 3, BODY.d, 1);
    p.rect(x + 1, 1, 11, 1, BODY.m);
  }
  // Direcional.
  const [dx, dy] = [16, 15];
  p.rect(dx - 2, dy - 5, 5, 12, INK);
  p.rect(dx - 5, dy - 2, 11, 6, INK);
  p.rect(dx - 1, dy - 4, 3, 9, CAP.m);
  p.rect(dx - 4, dy - 1, 9, 3, CAP.m);
  p.rect(dx - 1, dy - 4, 3, 1, CAP.l);
  p.rect(dx - 4, dy - 1, 3, 1, CAP.l);
  p.rect(dx - 1, dy + 5, 3, 1, CAP.d);
  p.rect(dx - 4, dy + 2, 3, 1, CAP.d);
  p.rect(dx + 2, dy + 2, 3, 1, CAP.d);
  // Analógicos.
  for (const x of [25, 38]) {
    p.disc(x, 26, 5, INK);
    p.disc(x, 26, 4, BODY.d);
    p.disc(x, 25, 3, BODY.m);
    p.rect(x - 2, 23, 3, 1, BODY.l);
  }
  // Luz na cor de quem joga e os dois botões do meio.
  p.rect(27, 7, 10, 4, INK);
  p.rect(28, 8, 8, 2, tint);
  p.rect(28, 8, 3, 1, lighter(tint, 0.6));
  p.rect(27, 14, 3, 2, CAP.d);
  p.rect(34, 14, 3, 2, CAP.d);
  // A, B, X e Y com a letra.
  const [bx, by] = [48, 15];
  const face: Array<[string, number, number]> = [['Y', 0, -7], ['X', -7, 0], ['B', 7, 0], ['A', 0, 7]];
  for (const [, x, y] of face) p.disc(bx + x, by + y, 4, INK);
  for (const [ch, x, y] of face) {
    const press = down && ch === 'A';
    const c = PAD_COLOR[ch];
    p.disc(bx + x, by + y, 3, press ? darker(c, 0.3) : c);
    if (!press) p.rect(bx + x - 1, by + y - 3, 3, 1, lighter(c, 0.55));
    glyph(p, bx + x - 1, by + y - 2, ch, ch === 'Y' ? INK : 0xffffff);
  }
  p.outline(INK);
  return p;
}

// ---------- celular ----------

const SKULL = ['.OOOO.', 'OOOOOo', 'OkOkOo', 'OOOOoo', '.OkOo.', '..OOo.', '.OooO.', '..o.o.'];
const GOBLIN = ['g..g..', 'gGGgg.', '.kGkg.', '.GGgg.', '.rrrs.', 'grrrsg', '.r.s..', '.b.b..'];
const BIT: Record<string, number> = { O: 0xfff7dc, o: 0xd6c49a, k: INK, G: 0xa6e27a, g: 0x55ad4a, r: 0xe5463a, s: 0xa62c30, b: 0x7a4c28 };
function sprite(p: Px, x: number, y: number, rows: string[]): void {
  rows.forEach((r, j) => [...r].forEach((c, i) => c !== '.' && p.set(x + i, y + j, BIT[c])));
}
/** Recorte do jogo: céu, montanha, grama e mar. */
function world(p: Px, x: number, y: number, w: number, h: number, floor: number): void {
  p.rect(x, y, w, h, 0x4fb6b8);
  p.rect(x, y, w, Math.round((floor - y) * 0.4), 0x62d8b4);
  for (let i = 0; i < 9; i++) {
    const mx = x + Math.round(w * 0.42);
    for (let k = -i; k <= i; k++) if (mx + k >= x && mx + k < x + w && floor - 9 + i >= y) p.set(mx + k, floor - 9 + i, k < 0 ? (i < 3 ? 0xe8f4fa : 0x8ab8d8) : 0x6896be);
  }
  p.rect(x, floor, w, 2, 0x9ccb4a);
  p.rect(x, floor + 2, w, 1, 0x5e9434);
  p.rect(x, floor + 3, w, 2, 0x5f9a9c);
  p.rect(x, floor + 5, w, Math.max(0, y + h - floor - 5), 0x39a5ec);
}

function phone(down: boolean): Px {
  const p = new Px(66, 38);
  block(p, 1, 1, 64, 35, BODY.m, 3);
  bevel(p, BODY, 2);
  p.rect(6, 3, 54, 29, INK);
  world(p, 7, 4, 52, 27, 18);
  sprite(p, 24, 10, SKULL);
  sprite(p, 38, 10, GOBLIN);
  // Polegar esquerdo anda; o direito pula e ataca.
  for (const [x, dir] of [[12, -1], [23, 1]] as const) {
    p.disc(x, 26, 4, INK);
    p.disc(x, 26, 3, CAP.m);
    p.rect(x - 1, 23, 3, 1, CAP.l);
    for (let k = 0; k < 2; k++) p.rect(x + dir * (1 - k), 26 - k, 1, 1 + k * 2, INK);
  }
  const btn = (x: number, y: number, r: number, c: number, hit: boolean) => {
    p.disc(x, y, r, INK);
    p.disc(x, y, r - 1, hit ? darker(c, 0.35) : c);
    if (!hit) p.rect(x - 1, y - r + 1, 3, 1, lighter(c, 0.6));
  };
  btn(42, 27, 4, ACT_COLOR.jump, false);
  btn(53, 14, 4, ACT_COLOR.guard, false);
  btn(53, 25, 5, ACT_COLOR.attack, down);
  p.rect(3, 17, 1, 4, BODY.d);
  p.outline(INK);
  return p;
}

/** Uma metade da tela para cada um: a do dono acesa, a outra escura. Em pé, o celular também está. */
function phoneHalf(tint: number, half: 1 | 2, tall: boolean, down: boolean): Px {
  const p = tall ? new Px(32, 46) : new Px(66, 38);
  const [w, h] = [p.w - 2, p.h - 3];
  block(p, 1, 1, w, h, BODY.m, 3);
  bevel(p, BODY, 2);
  const dark = 0x2c3350;
  const btn = (x: number, y: number, c: number, hit = false) => {
    p.disc(x, y, 3, INK);
    p.disc(x, y, 2, down && hit ? darker(c, 0.35) : c);
    if (!(down && hit)) p.rect(x - 1, y - 2, 2, 1, lighter(c, 0.6));
  };
  if (tall) {
    p.rect(3, 5, 26, 35, INK);
    p.rect(4, 6, 24, 16, dark);
    world(p, 4, 23, 24, 16, 30);
    sprite(p, 13, 22, SKULL);
    p.rect(4, 22, 24, 1, INK);
    p.rect(4, 38, 24, 1, tint);
    btn(8, 35, CAP.m);
    btn(16, 35, CAP.m);
    btn(24, 34, ACT_COLOR.attack, true);
  } else {
    p.rect(6, 3, 54, 29, INK);
    const x0 = half === 1 ? 7 : 34;
    p.rect(half === 1 ? 34 : 7, 4, 25, 27, dark);
    world(p, x0, 4, 25, 27, 17);
    sprite(p, x0 + 9, 9, SKULL);
    p.rect(x0, 4, 25, 1, tint);
    const cx = half === 1 ? [11, 20, 28] : [54, 45, 37];
    btn(cx[0], 26, CAP.m);
    btn(cx[1], 26, CAP.m);
    btn(cx[2], 25, ACT_COLOR.attack, true);
  }
  p.outline(INK);
  return p;
}

// ---------- mão e mouse ----------

/** Mão de luva apontando para cima; a ponta do dedo fica em (6, 0). */
const HAND = [
  '.....OO.........',
  '....OOOo........',
  '....OOOo........',
  '....OOOo........',
  '....OOOo........',
  '....OOOoOo......',
  '....OOOoOOoOo...',
  '.OO.OOOoOOoOOoo.',
  'OOOoOOOOOOOOOoOo',
  'OOOOOOOOOOOOOOOo',
  '.OOOOOOOOOOOOOOo',
  '..OOOOOOOOOOOOoo',
  '..OOOOOOOOOOOOo.',
  '...OOOOOOOOOOoo.',
  '....OOOOOOOOoo..',
  '....aaaaaaaac...',
  '....aaaaaaaac...',
];
export function handPx(cuff = PLAYER_TINT[0]): Px {
  const p = new Px(18, 19);
  const pal: Record<string, number> = { O: CAP.l, o: 0xd6c49a, a: cuff, c: darker(cuff) };
  HAND.forEach((r, y) => [...r].forEach((c, x) => c !== '.' && p.set(x + 1, y + 1, pal[c])));
  p.outline(INK);
  return p;
}
/** Mouse sem fio: esquerdo laranja (atacar), direito ciano (defender), roda dourada (pegar). */
export type MouseBtn = 'left' | 'right' | 'wheel';
export function mousePx(down?: MouseBtn, only?: MouseBtn, w = 26, h = 38): Px {
  const p = new Px(w + 2, h + 3);
  const mid = w / 2;
  const split = Math.round(h * 0.4);
  const cut = Math.round(w * 0.32);
  const shape = (x: number, y: number) => {
    const e = y < cut ? cut - Math.sqrt(cut * cut - (cut - y) ** 2) : y > h - cut ? cut - Math.sqrt(cut * cut - (cut - (h - 1 - y)) ** 2) : 0;
    return x >= Math.round(e) && x < w - Math.round(e);
  };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (shape(x, y)) p.set(x + 1, y + 1, LIGHT.m);
  bevel(p, LIGHT, 3);
  const paint = (id: MouseBtn, c: number, from: number, to: number) => {
    const on = !only || only === id;
    const t = on ? c : LIGHT.d;
    for (let y = 0; y < split; y++)
      for (let x = from; x < to; x++) {
        if (!shape(x, y)) continue;
        const top = !shape(x, y - 1) || y === 0;
        p.set(x + 1, y + 1, down === id ? darker(t, 0.3) : top || x === from ? lighter(t, 0.45) : y >= split - 2 ? darker(t, 0.25) : t);
      }
  };
  paint('left', ACT_COLOR.attack, 0, mid);
  paint('right', ACT_COLOR.guard, mid, w);
  p.rect(1, split + 1, w, 1, INK);
  p.rect(mid, 1, 2, split, INK);
  // Roda.
  const wh = Math.max(5, Math.round(split * 0.55));
  const wy = Math.round(split * 0.25) + 1;
  const wc = !only || only === 'wheel' ? 0xf2c230 : LIGHT.d;
  p.rect(mid - 2, wy, 6, wh + 2, INK);
  p.rect(mid - 1, wy + 1, 4, wh, down === 'wheel' ? darker(wc) : wc);
  if (down !== 'wheel') p.rect(mid - 1, wy + 1, 2, wh, lighter(wc, 0.5));
  for (let k = 2; k < wh; k += 2) p.rect(mid - 1, wy + k, 4, 1, darker(wc, 0.3));
  p.outline(INK);
  return p;
}

/** Cola `src` em `p`. */
export function stamp(p: Px, src: Px, x: number, y: number): void {
  for (let j = 0; j < src.h; j++) for (let i = 0; i < src.w; i++) if (src.get(i, j) !== -1) p.set(x + i, y + j, src.get(i, j));
}
/** Seta cheia, com contorno. */
function chevron(p: Px, x: number, y: number, dir: 1 | -1, c: number): void {
  for (let k = 0; k < 5; k++) p.rect(x + (dir > 0 ? k : -k), y - 4 + k, 1, 9 - k * 2, k === 0 ? lighter(c) : c);
}

function hand(tint: number, down: boolean): Px {
  const p = new Px(60, 42);
  // Rastro do dedo, da esquerda para a direita, crescendo.
  [[7, 1], [13, 2], [20, 2], [28, 3]].forEach(([x, r]) => p.disc(x, 13, r, ACT_COLOR.attack));
  [[6, 12], [12, 11], [19, 11], [27, 10]].forEach(([x, y]) => p.rect(x, y, 2, 1, lighter(ACT_COLOR.attack, 0.6)));
  chevron(p, 51, 13, 1, ACT_COLOR.attack);
  p.outline(INK);
  // Onda do toque, em volta da ponta do dedo.
  const r = down ? 8 : 6;
  for (let y = -r; y <= r; y++)
    for (let x = -r; x <= r; x++) {
      const d = Math.hypot(x, y);
      if (d <= r + 0.4 && d > r - 1.6) p.set(40 + x, 13 + y, d > r - 0.6 ? INK : 0xffe066);
    }
  stamp(p, handPx(tint), 33, down ? 14 : 12);
  return p;
}
function mouse(down: boolean): Px {
  const p = new Px(56, 44);
  chevron(p, 7, 22, -1, ACT_COLOR.attack);
  chevron(p, 48, 22, 1, ACT_COLOR.attack);
  p.outline(INK);
  stamp(p, mousePx(down ? 'left' : undefined), 14, 1);
  return p;
}

// ---------- computador ----------

const FACE = [
  '...OOOOOOOO...',
  '..OOOOOOOOOo..',
  '.OOOOOOOOOOoo.',
  '.OOOOOOOOOOoo.',
  '.OkkkOOkkkOoo.',
  '.OkekOOkekOoo.',
  '.OkkkOOkkkOoo.',
  '.OOOOkkOOOOoo.',
  '..OOOkkOOOoo..',
  '...OOOOOOoo...',
  '...OkOkOkOo...',
  '...OkOkOkOo...',
];
function cpu(tint: number, down: boolean): Px {
  const p = new Px(50, 45);
  block(p, 1, 1, 48, 34, BODY.m, 3);
  bevel(p, BODY, 3);
  p.rect(5, 4, 40, 25, INK);
  p.rect(6, 5, 38, 23, 0x26305a);
  for (let y = 6; y < 28; y += 3) p.rect(6, y, 38, 1, 0x2f3b6c);
  const pal: Record<string, number> = { O: down ? 0xfff7dc : 0xe6dcc0, o: 0xb8a884, k: INK, e: down ? 0xffe066 : 0xe5463a };
  FACE.forEach((r, y) => [...r].forEach((c, x) => c !== '.' && p.set(18 + x, 10 + y, pal[c])));
  p.rect(40, 31, 4, 2, tint);
  p.rect(6, 31, 10, 1, BODY.d);
  // Pé.
  p.rect(20, 35, 10, 4, BODY.d);
  block(p, 13, 39, 24, 4, BODY.m, 1);
  p.rect(14, 39, 22, 1, BODY.l);
  p.rect(13, 41, 24, 1, BODY.d);
  p.outline(INK);
  return p;
}

// ---------- peça pronta ----------

/** Tudo cinza, para o aparelho que não está ligado. */
function gray(p: Px): Px {
  for (let i = 0; i < p.data.length; i++) {
    const c = p.data[i];
    if (c === -1) continue;
    const v = (((c >> 16) & 255) * 0.3 + ((c >> 8) & 255) * 0.59 + (c & 255) * 0.11) * 0.6 + 74;
    p.data[i] = (Math.round(v) << 16) | (Math.round(v * 0.97) << 8) | Math.round(v * 0.91);
  }
  return p;
}
function paint(id: DeviceArtId, tint: number, half: 1 | 2, tall: boolean, down: boolean): Px {
  switch (id) {
    case 'kb': return keyboard('full', tint, down);
    case 'kb-left': return keyboard('left', tint, down);
    case 'kb-right': return keyboard('right', tint, down);
    case 'pad': return gamepad(tint, down);
    case 'phone': return phone(down);
    case 'phone-half': return phoneHalf(tint, half, tall, down);
    case 'hand': return hand(tint, down);
    case 'mouse': return mouse(down);
    case 'cpu': return cpu(tint, down);
  }
}

export interface DeviceArt extends Phaser.GameObjects.Container {
  /** Uma tecla (ou botão) afunda uma vez. Sem "Efeitos de movimento", não faz nada. */
  wake(): void;
  setOff(on: boolean): void;
}
export interface DeviceArtOpts {
  /** Espaço disponível: o desenho usa a maior escala inteira que cabe, até `px`. */
  w: number;
  h: number;
  /** Maior tamanho do pixel. Padrão: 3 deitado, 5 em pé, igual em todos os aparelhos da tela. */
  px?: number;
  /** Cor de quem joga, num detalhe (teclas usadas, luz do controle, punho da mão). Padrão: azul. */
  tint?: number;
  off?: boolean;
  /** Só em 'phone-half': de quem é a metade acesa. Em pé, a do 2 aparece de cabeça para baixo. */
  half?: 1 | 2;
}

export function deviceArt(scene: Phaser.Scene, x: number, y: number, id: DeviceArtId, o: DeviceArtOpts): DeviceArt {
  const tint = o.tint ?? PLAYER_TINT[0];
  const half = o.half ?? 1;
  const tall = id === 'phone-half' && VIEW.portrait;
  // O que não muda o desenho não entra na chave, para não repetir textura.
  const part = id === 'phone-half' ? (tall ? '_t' : `_${half}`) : '';
  const plain = id === 'phone' || id === 'mouse';
  const key = (off: boolean) => {
    const k = `ui_dev_${id}${part}${off ? '_off' : plain ? '' : `_${tint.toString(16)}`}`;
    if (!scene.textures.exists(k)) sheetTexture(scene, k, [false, true].map((d) => (off ? gray(paint(id, tint, half, tall, false)) : paint(id, tint, half, tall, d))), 1);
    return k;
  };
  let off = !!o.off;
  const img = scene.add.image(0, 0, key(off), 0);
  img.setScale(Math.max(1, Math.min(o.px ?? (VIEW.portrait ? 5 : 3), Math.floor(Math.min(o.w / img.width, o.h / img.height)))));
  if (tall && half === 2) img.setAngle(180);
  const c = scene.add.container(x, y, [img]).setSize(img.displayWidth, img.displayHeight) as DeviceArt;
  c.wake = () => {
    if (off || !settings().motionFx) return;
    img.setFrame(1);
    scene.time.delayedCall(140, () => img.scene && img.setFrame(0));
  };
  c.setOff = (on) => {
    if (on !== off) img.setTexture(key((off = on)), 0);
  };
  return c;
}

/** Desenho de cada aparelho. Gestos: a mão no toque, o mouse fora dele. */
export function deviceArtId(d: DeviceId): DeviceArtId {
  if (d === 'gesture') return inputMode() === 'touch' ? 'hand' : 'mouse';
  if (d === 'kb-full') return 'kb';
  if (d === 'pad0' || d === 'pad1') return 'pad';
  if (d === 'touch') return 'phone';
  return d;
}

/** Nome e frase de cada aparelho nas telas de entrada, em português (a chave da tradução). */
export function deviceText(scene: Phaser.Scene, d: DeviceId): { name: string; detail: string } {
  const two = connectedPads(scene).length > 1;
  switch (d) {
    case 'kb-full': return { name: 'TECLADO', detail: 'WASD ou setas' };
    case 'kb-left': return { name: 'TECLADO ESQUERDO', detail: 'WASD + F' };
    case 'kb-right': return { name: 'TECLADO DIREITO', detail: 'Setas + Enter' };
    case 'pad0': return { name: two ? 'CONTROLE 1' : 'CONTROLE', detail: 'Xbox, PlayStation ou similar' };
    case 'pad1': return { name: 'CONTROLE 2', detail: 'Xbox, PlayStation ou similar' };
    case 'touch': return { name: 'BOTÕES', detail: 'Dois polegares' };
    case 'gesture': return inputMode() === 'touch' ? { name: 'GESTOS', detail: 'Um dedo, sem botões' } : { name: 'MOUSE', detail: 'Arraste e clique' };
    case 'cpu': return { name: 'COMPUTADOR', detail: 'Joga contra você' };
  }
}
