import type Phaser from 'phaser';
import { FONT, VIEW } from '../config';
import { KEY_LAYOUTS, padOrdinal, type DeviceId, type KeyLayout } from '../game/controls';
import { solidArrow } from '../game/buttons';
import { PAD_DEFAULT, PAD_NAME, keyName, merged, type PadAct, type PadLayout } from '../game/remap';
import { settings } from '../game/settings';
import { boxTr } from '../i18n';
import { ACT_COLOR, INK, PAD_COLOR, block, darker, handPx, lighter, mousePx, stamp, type MouseBtn } from './deviceart';
import { legible } from './fit';
import { inputMode } from './hotkey';
import { Px, sheetTexture } from './pixelart';

/**
 * A tecla, o botão ou o gesto de verdade de cada ação, com o que a pessoa trocou em "Trocar botões".
 * Toda peça tem dois quadros (solta e afundada) e a textura é desenhada uma vez por tamanho.
 */
export type MoveId = 'walk' | 'jump' | 'attack' | 'pick' | 'guard' | 'counter' | 'crouch' | 'run' | 'reserve' | 'drop';
export interface InputArt extends Phaser.GameObjects.Container {
  /** Afunda e solta, 1 ou 2 vezes. */
  tap(times?: 1 | 2): void;
  /** Afunda e fica por `ms`. Em CORRER sem tecla própria: um toque curto e depois segura. */
  hold(ms: number): void;
}

const COLOR: Record<MoveId, number> = {
  walk: ACT_COLOR.move, run: ACT_COLOR.move, jump: ACT_COLOR.jump, attack: ACT_COLOR.attack, counter: ACT_COLOR.attack,
  pick: ACT_COLOR.pick, reserve: ACT_COLOR.pick, drop: ACT_COLOR.pick, guard: ACT_COLOR.guard, crouch: ACT_COLOR.crouch,
};
const CREAM = { l: 0xffffff, m: 0xfff7dc, d: 0xcbb68c };
const SPACE = 32;

// ---------- o que cada ação usa ----------

const layoutOf = (d: DeviceId): KeyLayout | undefined => {
  const base = KEY_LAYOUTS[d];
  return base && (merged(base, settings().keys?.[d]) as KeyLayout);
};

/** Códigos de tecla da ação neste aparelho (vazio fora do teclado). */
export function inputCodes(d: DeviceId, m: MoveId): number[] {
  const k = layoutOf(d);
  if (!k) return [];
  switch (m) {
    case 'walk': return [...k.left, ...k.right];
    case 'run': return k.sprint ?? [];
    case 'counter': return k.attack;
    case 'reserve': case 'drop': return k.reserve ?? [];
    default: return k[m];
  }
}

const LONG: Record<string, string> = { '.': 'PONTO', ',': 'VÍRGULA', "'": 'ASPAS' };
/** Nome da tecla como aparece no desenho (chave da tradução). */
export function keyLabel(code: number): string {
  const n = keyName(code);
  return LONG[n] ?? solidArrow(n);
}

/** Uma peça da fileira. `hot`: afunda na ação. */
export type Part =
  | { k: 'key' | 'wide' | 'round' | 'face'; label: string; hot?: boolean }
  | { k: 'dpad'; dir: 'x' | 'right' | 'down'; hot?: boolean }
  | { k: 'hand' | 'mouse'; mark: 'none' | 'tap'; btn?: MouseBtn; go?: [number, number]; hot?: boolean }
  | { k: 'arrow'; dir: 'left' | 'right' | 'up' | 'down'; twice?: boolean; hot?: boolean }
  | { k: 'plus' | 'twice' | 'or' | 'slot' | 'ring'; hot?: boolean };

/** As peças de uma ação, ou null quando ela não existe neste aparelho com os ajustes atuais. */
export function inputParts(d: DeviceId, m: MoveId): Part[] | null {
  if (d === 'cpu') return null;
  const tapRun = settings().doubleTapSprint;
  const plus: Part = { k: 'plus' };
  const k = layoutOf(d);
  if (k) {
    const key = (codes: number[] | undefined, hot = true): Part | null => (codes?.length ? { k: 'key', label: keyLabel(codes[0]), hot } : null);
    const all = (...ps: Array<Part | null>): Part[] | null => (ps.every(Boolean) ? (ps as Part[]) : null);
    switch (m) {
      case 'walk': return all(key(k.left, false), key(k.right));
      // Espaço também pula no padrão, e é a tecla que todo mundo procura.
      case 'jump': return all(key(k.jump.includes(SPACE) ? [SPACE] : k.jump));
      case 'run': return k.sprint?.length ? all(key(k.sprint)) : tapRun ? all({ k: 'twice' }, key(k.right)) : null;
      case 'reserve': return all(key(k.crouch), plus, key(k.pick), { k: 'or' }, key(k.reserve, false));
      case 'drop': return all(key(k.reserve));
      case 'counter': return all(key(k.attack));
      default: return all(key(k[m]));
    }
  }
  if (padOrdinal(d) !== null) {
    const map = merged(PAD_DEFAULT, settings().pad) as PadLayout;
    const btn = (a: PadAct, hot = true): Part => {
      const label = PAD_NAME[map[a][0]] ?? `#${map[a][0]}`;
      return { k: PAD_COLOR[label] ? 'face' : 'wide', label, hot };
    };
    switch (m) {
      case 'walk': return [{ k: 'dpad', dir: 'x', hot: true }];
      case 'crouch': return [{ k: 'dpad', dir: 'down', hot: true }];
      case 'run': return tapRun ? [{ k: 'twice' }, { k: 'dpad', dir: 'right', hot: true }] : null;
      case 'reserve': return [{ k: 'dpad', dir: 'down', hot: true }, plus, btn('pick'), { k: 'or' }, btn('reserve', false)];
      case 'drop': return [btn('reserve')];
      case 'counter': return [btn('attack')];
      default: return [btn(m)];
    }
  }
  if (d === 'touch') {
    const b = (label: string, hot = true): Part => ({ k: 'round', label, hot });
    switch (m) {
      case 'walk': return [b('◀', false), b('▶')];
      case 'jump': return [b('PULA')];
      case 'attack': case 'counter': return [b('ATQ')];
      case 'pick': return [b('PEGA')];
      case 'guard': return [b('DEF')];
      case 'crouch': return [b('▼')];
      case 'run': return tapRun ? [{ k: 'twice' }, b('▶')] : null;
      case 'reserve': return [b('▼'), plus, b('PEGA')];
      case 'drop': return [{ k: 'hand', mark: 'tap', hot: true }, { k: 'slot', hot: true }];
    }
  }
  // Gestos: a mão no toque, o mouse fora dele.
  const touch = inputMode() === 'touch';
  const it = (mark: 'none' | 'tap', o: { btn?: MouseBtn; go?: [number, number]; hot?: boolean } = {}): Part => ({ k: touch ? 'hand' : 'mouse', mark, btn: o.btn ?? 'left', go: o.go, hot: o.hot ?? true });
  switch (m) {
    case 'walk': return [{ k: 'arrow', dir: 'left' }, it('none', { go: [5, 0] }), { k: 'arrow', dir: 'right', hot: true }];
    case 'jump': return [it('none', { go: [0, -6] }), { k: 'arrow', dir: 'up', hot: true }];
    case 'attack': case 'counter': return [it('tap')];
    case 'pick': return [it('none'), { k: 'ring', hot: true }];
    case 'guard': return touch ? [it('none', { hot: false }), plus, it('tap')] : [it('tap', { btn: 'right' })];
    case 'crouch': return [it('none', { go: [0, 5] }), { k: 'arrow', dir: 'down', hot: true }];
    case 'run': return [it('none', { go: [8, 0] }), { k: 'arrow', dir: 'right', twice: true, hot: true }];
    // Guardar não tem gesto no dedo: ali só existe soltar, tocando na caixa.
    case 'drop': return [it('tap'), { k: 'slot', hot: true }];
    case 'reserve': return touch ? [it('tap'), { k: 'slot', hot: true }] : [{ k: 'arrow', dir: 'down', hot: true }, plus, it('tap', { btn: 'wheel' })];
  }
}

// ---------- desenho das peças (em pixels lógicos) ----------

const DROP = 3;
/** Tecla clara, com a cor da ação só numa faixa embaixo. */
function capPx(w: number, h: number, color: number, dark: boolean, down: boolean): Px {
  const p = new Px(w, h);
  const t = dark ? { l: 0x98a2bc, m: 0x6d7692, d: 0x3a4058 } : CREAM;
  const fh = h - 2 - DROP;
  const y = down ? 1 + DROP : 1;
  if (!down) block(p, 1, 1 + DROP, w - 2, fh, t.d, 2);
  block(p, 1, y, w - 2, fh, t.m, 2);
  p.rect(3, y, w - 6, 1, t.l);
  p.rect(1, y + 2, 1, fh - 6, t.l);
  // Faixa da cor, acompanhando os cantos cortados.
  p.rect(1, y + fh - 4, w - 2, 1, lighter(color, 0.35));
  p.rect(1, y + fh - 3, w - 2, 1, color);
  p.rect(2, y + fh - 2, w - 4, 1, color);
  p.rect(3, y + fh - 1, w - 6, 1, darker(color, 0.25));
  p.outline(INK);
  return p;
}
/** Botão redondo (controle e tela de toque). */
function roundPx(g: number, color: number, down: boolean): Px {
  const p = new Px(g, g);
  const r = Math.floor((g - 3 - DROP) / 2);
  const x = Math.floor(g / 2);
  const y = 1 + r;
  if (!down) for (let k = DROP; k > 0; k--) p.disc(x, y + k, r, darker(color, 0.5));
  const yy = down ? y + DROP : y;
  p.disc(x, yy, r, color);
  // Meia-lua clara no alto, à esquerda.
  for (let j = -r; j <= r; j++)
    for (let i = -r; i <= r; i++) {
      const q = i * i + j * j;
      if (q <= r * r + r * 0.6 && q > (r - 1.5) ** 2 && i + j < -r * 0.6) p.set(x + i, yy + j, lighter(color, 0.6));
      if (q <= r * r + r * 0.6 && q > (r - 1.5) ** 2 && i + j > r * 0.8) p.set(x + i, yy + j, darker(color, 0.2));
    }
  p.outline(INK);
  return p;
}
/** O mesmo botão esticado de lado, quando o nome não cabe no redondo. */
function pillPx(w: number, h: number, color: number, down: boolean): Px {
  const from = roundPx(h, color, down);
  const p = new Px(w, h);
  const mid = Math.floor(h / 2);
  const more = w - h;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const c = from.get(x <= mid ? x : x >= mid + more ? x - more : mid, y);
      if (c !== -1) p.set(x, y, c);
    }
  return p;
}
/** Largura livre para o nome dentro de um botão redondo de `g` pixels, numa letra de `size` (px do jogo). */
export function roundRoom(g: number, px: number, size: number): number {
  const r = Math.floor((g - 3 - DROP) / 2) - 1;
  const half = (size * 0.36) / px;
  return half < r ? 2 * Math.sqrt(r * r - half * half) * px - px : 0;
}
function dpadPx(g: number, dir: 'x' | 'right' | 'down', color: number, down: boolean): Px {
  const p = new Px(g, g);
  const a = Math.max(3, Math.floor((g - 2 - DROP) / 3)); // braço
  const s = a * 3;
  const o = Math.floor((g - s) / 2);
  const T = { l: 0x98a2bc, m: 0x6d7692, d: 0x3a4058 };
  const cross = (dy: number, c: number) => {
    block(p, o + a, 1 + dy, a, s, c, 1);
    block(p, o, 1 + a + dy, s, a, c, 1);
  };
  for (let k = DROP; k > 0; k--) cross(k, T.d);
  cross(0, T.m);
  p.rect(o + a + 1, 1, a - 2, 1, T.l);
  p.rect(o + 1, 1 + a, a - 1, 1, T.l);
  const arm = (x: number, y: number, hot: boolean, d: 'left' | 'right' | 'down') => {
    const dy = hot && down ? 1 : 0;
    p.rect(x, y + dy, a, a, hot && down ? darker(color, 0.25) : color);
    if (!(hot && down)) p.rect(x, y, a, 1, lighter(color, 0.5));
    // Setinha.
    const [cx, cy] = [x + (a - 1) / 2, y + dy + (a - 1) / 2];
    const n = Math.max(2, Math.floor(a / 3));
    for (let k = 0; k < n; k++)
      for (let q = -k; q <= k; q++) {
        const f = Math.floor(n / 2) - k;
        if (d === 'down') p.set(Math.floor(cx) + q, Math.floor(cy) + f, INK);
        else p.set(Math.floor(cx) + (d === 'right' ? f : -f), Math.floor(cy) + q, INK);
      }
  };
  if (dir === 'x') arm(o, 1 + a, false, 'left');
  if (dir !== 'down') arm(o + a * 2, 1 + a, true, 'right');
  else arm(o + a, 1 + a * 2, true, 'down');
  p.outline(INK);
  return p;
}
/** Três riscos acima da ponta do dedo ou do botão do mouse: toque rápido. */
function markPx(p: Px, x: number, y: number, color: number, down: boolean): void {
  for (const dx of [-1, 0, 1])
    for (let k = down ? 0 : 1; k < 3; k++) p.set(x + dx * (3 + k), y - 2 - k - (dx ? 0 : 1), color);
}
/** Segurar parado: um relógio que se completa. */
function ringPx(color: number, down: boolean): Px {
  const p = new Px(17, 17);
  p.disc(8, 8, 7, 0xfff7dc);
  for (let j = -7; j <= 7; j++)
    for (let i = -7; i <= 7; i++) {
      const q = Math.hypot(i, j);
      if (q > 7.4 || p.get(8 + i, 8 + j) === -1) continue;
      const on = down || (i >= 0 && j <= 0);
      if (q > 4.4) p.set(8 + i, 8 + j, on ? (i + j < -5 ? lighter(color) : color) : 0xcbb68c);
    }
  p.rect(8, 5, 1, 4, INK);
  if (down) p.rect(6, 8, 3, 1, INK);
  else p.rect(8, 8, 3, 1, INK);
  p.outline(INK);
  return p;
}
function pointerPx(kind: 'hand' | 'mouse', mark: 'none' | 'tap', btn: MouseBtn, color: number, down: boolean): Px {
  const hand = kind === 'hand';
  const top = mark === 'none' ? 0 : hand ? 6 : 5;
  const p = hand ? new Px(20, 21 + top) : new Px(mark === 'none' ? 18 : 22, 24 + top);
  const dy = down && hand ? 1 : 0;
  const [mx, my] = hand ? [7, top + dy] : [btn === 'left' ? 7 : btn === 'right' ? 15 : 11, top];
  if (mark !== 'none') {
    markPx(p, mx, my, color, down);
    p.outline(INK);
  }
  stamp(p, hand ? handPx(color) : mousePx(down ? btn : undefined, btn, 16, 20), hand ? 1 : mark === 'none' ? 0 : 2, top + (hand ? dy : 1));
  return p;
}
function arrowPx(dir: 'left' | 'right' | 'up' | 'down', twice: boolean, color: number, down: boolean): Px {
  const flat = dir === 'left' || dir === 'right';
  const [len, n] = [6, twice ? 2 : 1];
  const long = len * n + (n - 1) + 2;
  const p = flat ? new Px(long, 13) : new Px(13, long);
  const c = down ? lighter(color, 0.35) : color;
  for (let a = 0; a < n; a++)
    for (let k = 0; k < len; k++)
      for (let q = -(len - 1 - k); q <= len - 1 - k; q++) {
        const along = 1 + a * (len + 1) + k;
        const v = dir === 'left' || dir === 'up' ? long - 1 - along : along;
        const lit = q === -(len - 1 - k) || k === 0;
        p.set(flat ? v : 6 + q, flat ? 6 + q : v, lit ? lighter(c, 0.35) : c);
      }
  p.outline(INK);
  return p;
}
function slotPx(down: boolean): Px {
  const p = new Px(20, 20);
  block(p, 1, 1, 18, 18, down ? 0xffe066 : 0x98a2bc, 2);
  block(p, 3, 3, 14, 14, 0x2c3350, 1);
  // Osso guardado na caixa.
  for (let k = 0; k < 6; k++) p.rect(7 + k, 12 - k, 2, 1, 0xfff7dc);
  for (const [x, y] of [[5, 12], [7, 14], [12, 5], [14, 7]]) p.rect(x, y, 2, 2, 0xfff7dc);
  p.outline(INK);
  return p;
}
function signPx(kind: 'plus' | 'or'): Px {
  if (kind === 'or') {
    const p = new Px(3, 20);
    for (let y = 0; y < 20; y += 3) p.rect(1, y, 1, 2, 0x8a7a5a);
    return p;
  }
  const p = new Px(9, 9);
  p.rect(3, 0, 3, 9, 0x10223a);
  p.rect(0, 3, 9, 3, 0x10223a);
  return p;
}

// ---------- peça montada ----------

interface Piece {
  part: Part;
  img?: Phaser.GameObjects.Image;
  text?: Phaser.GameObjects.Text;
  w: number;
  /** Altura do desenho em pixels lógicos. */
  g: number;
  /** Nome que não pode encolher (botão da tela de toque). */
  firm?: boolean;
  /** Quanto a letra desce ao afundar (px do jogo). */
  drop: number;
  x: number;
  y: number;
  ty: number;
}

export function inputArt(scene: Phaser.Scene, x: number, y: number, d: DeviceId, m: MoveId, o: { w: number; h: number }): InputArt | null {
  const parts = inputParts(d, m);
  if (!parts) return null;
  const color = COLOR[m];
  // Direção em botão redondo ou direcional: clara, para não parecer desligada.
  const pale = m === 'walk' || m === 'run' ? CREAM.m : color;
  // Um só tamanho de pixel: 3 deitado, 5 em pé. Numa faixa muito baixa, um degrau a menos.
  let px = VIEW.portrait ? 5 : 3;
  while (px > 2 && o.h / px < 15) px--;
  const tall = parts.some((p) => p.k === 'hand' || p.k === 'mouse');
  while (px > 2 && tall && o.h / px < 24) px--;
  const g = Math.min(26, Math.floor(o.h / px));
  /** Botão de toque com nome: maior, para a letra respirar dentro dele. */
  const big = Math.max(g, Math.min(34, Math.floor(o.h / px)));
  const gap = 2 * px;
  const tex = (key: string, make: (down: boolean) => Px): string => {
    const k = `ui_in_${key}`;
    if (!scene.textures.exists(k)) sheetTexture(scene, k, [make(false), make(true)], 1);
    return k;
  };
  const hex = color.toString(16);
  const c = scene.add.container(x, y) as InputArt;

  // 1) Quanto cada peça quer de largura.
  const font = Math.max(legible(20, 11.3), Math.round(g * px * 0.42));
  const pieces: Piece[] = parts.map((part) => {
    const pc: Piece = { part, w: 0, g, drop: 0, x: 0, y: 0, ty: 0 };
    if (part.k === 'key' || part.k === 'wide' || part.k === 'round' || part.k === 'face') {
      const small = part.label.length > 2;
      const ink = part.k === 'wide' || (part.k === 'face' && part.label !== 'Y') ? '#ffffff' : '#10223a';
      pc.text = scene.add.text(0, 0, part.label, { fontFamily: FONT, fontSize: `${small ? Math.max(legible(22, 11.3), Math.round(font * 0.72)) : font}px`, color: ink }).setOrigin(0.5);
      pc.w = part.k === 'round' || part.k === 'face' ? g * px : Math.max(Math.round(g * 0.92) * px, pc.text.width + 9 * px);
      pc.drop = DROP * px;
      if (part.k === 'round' && small) {
        // Cabe no redondo? Se não, o botão estica de lado e a letra fica do mesmo tamanho.
        const size = parseFloat(String(pc.text.style.fontSize));
        const fits = pc.text.width <= roundRoom(big, px, size);
        pc.firm = true;
        pc.g = fits ? big : Math.min(big, 30);
        pc.w = fits ? big * px : Math.max(pc.g + 2, Math.ceil(pc.text.width / px) + 12) * px;
      }
    } else if (part.k === 'twice') {
      pc.text = scene.add.text(0, 0, '2×', { fontFamily: FONT, fontSize: `${font}px`, color: '#10223a' }).setOrigin(0.5);
      pc.w = pc.text.width;
    } else if (part.k === 'dpad') pc.w = g * px;
    else if (part.k === 'hand' || part.k === 'mouse' || part.k === 'arrow' || part.k === 'slot' || part.k === 'ring') {
      let key = 'slot';
      let make = slotPx;
      if (part.k === 'arrow') {
        const { dir, twice = false } = part;
        key = `arrow_${dir}${twice ? 2 : ''}_${hex}`;
        make = (dn) => arrowPx(dir, twice, color, dn);
      } else if (part.k === 'hand' || part.k === 'mouse') {
        const { k: kind, mark, btn = 'left' } = part;
        key = `${kind}_${mark}_${btn}_${hex}`;
        make = (dn) => pointerPx(kind, mark, btn, color, dn);
      } else if (part.k === 'ring') {
        key = `ring_${hex}`;
        make = (dn) => ringPx(color, dn);
      }
      pc.img = scene.add.image(0, 0, tex(key, make), 0).setScale(px);
      pc.w = pc.img.displayWidth;
    } else {
      const k = `ui_in_${part.k}`;
      if (!scene.textures.exists(k)) signPx(part.k).toTexture(scene, k, 1);
      const s = Math.max(1, px - 1);
      pc.img = scene.add.image(0, 0, k).setScale(s, part.k === 'or' ? Math.max(1, Math.floor((g * px) / 20)) : s);
      pc.w = pc.img.displayWidth;
    }
    return pc;
  });

  // 2) Não coube? As teclas cedem a folga até onde o nome ainda se lê. Nem assim: sai o que vem depois
  // do tracejado (a tecla de soltar a reserva tem desenho próprio, 'drop').
  const total = () => pieces.reduce((a, p) => a + p.w, 0) + gap * (pieces.length - 1);
  const least = (p: Piece) => (p.firm ? p.w : p.part.k === 'dpad' ? 17 * px : 'label' in p.part ? Math.min(p.w, Math.max(14 * px, (p.text?.width ?? 0) * 0.85 + 6 * px)) : p.w);
  const floor = () => total() + pieces.reduce((a, p) => a + least(p) - p.w, 0);
  const cut = pieces.findIndex((p) => p.part.k === 'or');
  if (cut > 0 && floor() > o.w) pieces.splice(cut).forEach((p) => (p.img?.destroy(), p.text?.destroy()));
  if (total() > o.w) {
    const spare = total() - floor();
    const k = spare > 0 ? Math.max(0, (o.w - floor()) / spare) : 0;
    for (const p of pieces) p.w = least(p) + (p.w - least(p)) * k;
    // Ainda sobra? Só então o botão com nome cede.
    const firm = pieces.find((p) => p.firm);
    if (firm && total() > o.w) firm.w = Math.max(firm.g * px, firm.w - (total() - o.w));
  }

  /** Largura livre do nome: no redondo, a do círculo naquela altura; no esticado, a folga das pontas. */
  const firmRoom = (p: Piece) => (p.w > p.g * px ? p.w - 10 * px : roundRoom(p.g, px, parseFloat(String(p.text!.style.fontSize))));

  // 3) Desenha e põe em fila, tudo alinhado no pixel.
  const width = total();
  let cx = -width / 2;
  for (const pc of pieces) {
    const part = pc.part;
    if ('label' in part || part.k === 'dpad') {
      const gw = Math.max(10, Math.floor(pc.w / px));
      const round = part.k === 'round' || part.k === 'face' || part.k === 'dpad';
      const s = round ? Math.min(gw, pc.g) : gw;
      const long = part.k === 'round' && gw > pc.g;
      const key =
        part.k === 'dpad'
          ? tex(`dpad_${part.dir}_${s}_${pale.toString(16)}`, (dn) => dpadPx(s, part.dir, pale, dn))
          : part.k === 'face'
            ? tex(`face_${part.label}_${s}`, (dn) => roundPx(s, PAD_COLOR[part.label], dn))
            : long
              ? tex(`pill_${gw}x${s}_${pale.toString(16)}`, (dn) => pillPx(gw, s, pale, dn))
            : part.k === 'round'
              ? tex(`round_${s}_${pale.toString(16)}`, (dn) => roundPx(s, pale, dn))
              : tex(`${part.k}_${s}x${g}_${hex}`, (dn) => capPx(s, g, color, part.k === 'wide', dn));
      pc.img = scene.add.image(0, 0, key, 0).setScale(px);
    }
    pc.x = Math.round(cx + pc.w / 2);
    pc.img?.setPosition(pc.x, 0);
    if (pc.img) c.add(pc.img);
    if (pc.text) {
      const cap = part.k === 'key' || part.k === 'wide';
      const inner = pc.img ? (cap ? pc.img.displayWidth - 5 * px : pc.firm ? firmRoom(pc) : pc.img.displayWidth * 0.84) : pc.w + 4;
      boxTr(pc.text, inner);
      // Centro da face: acima da base e, na tecla, também da faixa de cor.
      pc.ty = pc.img ? Math.round((-(DROP + (cap ? 4 : 0)) * px) / 2) : 0;
      c.add(pc.text.setPosition(pc.x, pc.ty));
    }
    cx += pc.w + gap;
  }
  // A mão e o mouse passam na frente das setas.
  for (const p of pieces) if (p.img && (p.part.k === 'hand' || p.part.k === 'mouse')) c.bringToTop(p.img);
  c.setSize(Math.round(width), Math.max(...pieces.map((p) => p.g)) * px);

  // 4) Movimento: cada chamada cancela a anterior.
  let turn = 0;
  const press = (pc: Piece, down: boolean) => {
    if (!pc.img?.scene) return;
    pc.img.setFrame(down ? 1 : 0);
    if (pc.drop) pc.text?.setY(pc.ty + (down ? pc.drop : 0));
    const go = 'go' in pc.part ? pc.part.go : undefined;
    if (!go || !settings().motionFx) return;
    scene.tweens.killTweensOf(pc.img);
    scene.tweens.add({ targets: pc.img, x: pc.x + (down ? go[0] * px : 0), y: down ? go[1] * px : 0, duration: 110, ease: 'Quad.easeOut' });
  };
  const hot = pieces.filter((p) => p.part.hot);
  const all = (down: boolean) => hot.forEach((p) => press(p, down));
  const plan = (steps: Array<[at: number, fn: () => void]>) => {
    const me = ++turn;
    all(false);
    for (const [at, fn] of steps) {
      const run = () => me === turn && c.scene && fn();
      if (at) scene.time.delayedCall(at, run);
      else run();
    }
  };
  /** Combinação (agachar + pegar): a primeira segura, a segunda entra depois. */
  const combo = m === 'reserve' && hot.length > 1;
  const twice = parts.some((p) => p.k === 'twice');
  c.hold = (ms) => {
    if (combo) return plan([[0, () => press(hot[0], true)], [Math.min(260, ms / 2), () => press(hot[1], true)], [ms, () => all(false)]]);
    if (twice) return plan([[0, () => all(true)], [90, () => all(false)], [190, () => all(true)], [Math.max(320, ms), () => all(false)]]);
    plan([[0, () => all(true)], [ms, () => all(false)]]);
  };
  c.tap = (times = 1) => {
    if (combo || twice) return c.hold(600);
    plan(Array.from({ length: times }, (_, i) => [[i * 280, () => all(true)], [i * 280 + 140, () => all(false)]] as Array<[number, () => void]>).flat());
  };
  return c;
}
