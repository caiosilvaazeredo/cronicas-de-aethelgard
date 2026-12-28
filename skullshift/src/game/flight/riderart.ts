import { Px } from '../../ui/pixelart';
import { bitOf, frameCount, POSE, seatOf, type BeastFrame, type Pact } from './riderpose';

/**
 * Arte do cavaleiro do voo, na grade 1× das folhas das montarias: Ossian sentado e inclinado à
 * frente, pernas no flanco, mãos nas rédeas, espada na cinta e manto ao vento. A cabeça é a do
 * sprite original (`skull_attack`, que já olha inclinada para a frente), copiada pixel a pixel.
 */
const INK = 0x1d1a2b;
const BONE = 0xefe1ab;
const BONE_L = 0xfff4cf;
const BONE_D = 0xc8a876;
const BONE_X = 0xa88774;
const RED = [0xff6a6a, 0xd42a3c, 0x8a1a2a] as const;
const LEATHER = [0xb07a48, 0x8a5a35, 0x5e3a22] as const;
const GOLD = [0xffe066, 0xd8a530] as const;
const REIN = 0xc8955a;
const PAL: Record<string, number> = { '#': INK, b: BONE, d: BONE_D, r: 0xff4242 };

/** Quadro do cavaleiro e onde fica a bacia (assento) dentro dele. */
export const RIDER = { w: 88, h: 88, sx: 38, sy: 60 } as const;
export const CAPE = { w: 48, h: 34, kx: 45, ky: 11, frames: 4 } as const;
export const WING = { w: 60, h: 64, rx: 54, ry: 34, frames: 3 } as const;
export const REINS = { w: 44, h: 48 } as const;

const HEAD = [
  '...........#####dddddd',
  '.........#######dddddddddd',
  '.......######bbbbbbbbdddddd',
  '......#####bbddbbbbbbbbbddddd',
  '.....####bbdddddbbbbbbbbbbdddd',
  '....####bddddddbbbbbbbbbbbbddddd',
  '...###bbddddddbbbbbbbbbbbbbbbdddd',
  '...##bbddddddbbbbbbbbbbbbbbbbbdddd',
  '..##bbddddddbbbbbbbbbbbbbbbbbbbddd',
  '.##bbbdddddbbbbbbbbbbbbbbbbbbbbbddd',
  '.##bbddddddbbbbbbbbbbbbbbbbbbbbbbddd',
  '##bbddddddbbbbbbbbbdddbbbbbbbbbbbbdd',
  '##bbdddddbbbbbbbbbbddddddbbbbbbbbbddd',
  '##bbdddddbbbbbbbbbbddddddddbbbbbbbbdd',
  '##bdddddbbbbbbbbbbbddddddddbbbbbbbbddd',
  '##bdddddbbbbbbb###bbddddddbbbbbbbbbddd',
  '##bdddddbbbbbb######bdddbbbbbbbbbbbbdd',
  '##bdddddbbbbb#######bbdbb###bbbbbbbbdd',
  '##bddddddbbbb########bbb#####bbbbbbbdd',
  '.##bdddddbbb#########bb######bbbbbbbdd',
  '.##bdddddddb#########d########bbbbbb##',
  '..##ddddddddd####rr###d########dbbbb##',
  '..###dddddddd####rr###d########ddddd##',
  '...####ddd##ddd########d###rr####dddd#',
  '....##########bbd######d####rr####dddd',
  '......#########bbb#####d#########dddd#',
  '.............##bbbd##dd#########dddd##',
  '.............##bbbbdddd######dddddd##',
  '.............##bbbbddddbbddddddddd##',
];
/** Queixo com os dentes: desce separado para abrir a boca. */
const JAW = ['.............##bbbbdddbbbbbbddddd###', '.............##bbbb#bbbbbbbb######', '..............##bb##bbbbbb####', '...............####bbbbb###', '..................#######'];
/** Olhos fechados de dor (`skull_attack`, quadro 3), a partir da linha 15 da cabeça. */
const PAIN = [
  '##bdddddbbbbbbbbbbbbddddddbbbbbbbbbddd',
  '##bdddddbbbbbbbbbbbbbdddbbbbbbbbbbbbdd',
  '##bdddddbbbbb##bbbbbbbdbbbbbbbbbbbbbdd',
  '##bddddddbbbbb###bbbbbbbbbbbbbbbbbbbdd',
  '.##bdddddbbbbbb####bbbbbbbbbbbbbbbbbdd',
  '.##bdddddddddddd####ddddddd###bbbbbb##',
  '..##ddddddddddddd#####dddd####ddbbbb##',
  '..###dddddddd##########dd####ddddddd##',
  '...####ddd##ddddd#######d####dddddddd#',
  '....##########bbdddddddddd#######ddddd',
  '......#########bbbddddddddddd#####ddd#',
  '.............##bbbdddddddddddddddddd##',
  '.............##bbbbdddddddddddddddd##',
];

function stamp(p: Px, rows: readonly string[], ox: number, oy: number): void {
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) if (row[x] !== '.') p.set(ox + x, oy + y, PAL[row[x]]);
  });
}

/** Cola uma peça por cima, com `w` px de tinta em volta. */
function glue(to: Px, part: Px, w = 2): void {
  for (let i = 0; i < w; i++) part.outline(INK, i === 1);
  for (let y = 0; y < to.h; y++) for (let x = 0; x < to.w; x++) if (part.get(x, y) !== -1) to.set(x, y, part.get(x, y));
}

/** Traço grosso (pincel quadrado de `w` px) em degraus de pixel, com a borda de baixo mais escura. */
function limb(p: Px, pts: ReadonlyArray<readonly [number, number]>, w: number, light: number, dark: number): void {
  const dots: Array<[number, number]> = [];
  for (let k = 1; k < pts.length; k++) {
    const [x0, y0] = pts[k - 1];
    const [x1, y1] = pts[k];
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++) dots.push([Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n)]);
  }
  for (const [x, y] of dots) p.rect(x, y, w, w, dark);
  for (const [x, y] of dots) p.rect(x, y, w - 1, w - 1, light);
}

interface Shape {
  /** Deslocamento da cabeça. */
  hx: number;
  hy: number;
  /** Deslocamento dos ombros. */
  bx: number;
  jaw?: number;
  pain?: boolean;
  knee?: number;
}
const SHAPES: Record<number, Shape> = {
  [POSE.base]: { hx: 0, hy: 0, bx: 0 },
  [POSE.heavy]: { hx: 0, hy: 1, bx: 0, knee: 1 },
  [POSE.light]: { hx: 0, hy: -1, bx: 0 },
  [POSE.climb]: { hx: 2, hy: 1, bx: 1 },
  [POSE.dive]: { hx: -2, hy: 0, bx: -1 },
  [POSE.shot]: { hx: -2, hy: -1, bx: -1 },
  [POSE.scream]: { hx: -3, hy: -6, bx: -2, jaw: 5 },
  [POSE.hurt]: { hx: -2, hy: 3, bx: -1, pain: true, knee: 1 },
};
export const RIDER_FRAMES = Object.keys(SHAPES).length;

/** Medidas que mudam com a montaria: a abelha é estreita e o olho dela não pode ser coberto. */
const FIT = {
  bat: { head: [-6, -47], knee: [10, 5], foot: [3, 17], hand: [17, -8], saddle: 12 },
  bee: { head: [-13, -47], knee: [5, 5], foot: [-3, 16], hand: [14, -8], saddle: 10 },
} as const;

export function riderFrame(pact: Pact, pose: number): Px {
  const f = FIT[pact];
  const s = SHAPES[pose];
  const X = RIDER.sx;
  const Y = RIDER.sy;
  const out = new Px(RIDER.w, RIDER.h);
  const part = () => new Px(RIDER.w, RIDER.h);

  // Espada na cinta, apontando para trás (na abelha ela embaralharia com as asas).
  if (pact === 'bat') {
    const sw = part();
    for (let i = 0; i < 20; i++) {
      const y = Y - 4 + Math.floor(i / 3);
      const h = i > 17 ? 1 : i > 15 ? 3 : 5;
      sw.rect(X - 11 - i, y, 1, h, 0x9cbeaa);
      sw.set(X - 11 - i, y, 0xd4edc2);
      if (h > 3) sw.set(X - 11 - i, y + h - 1, 0x688c8a);
    }
    sw.rect(X - 11, Y - 7, 3, 9, 0x9f976a);
    sw.rect(X - 9, Y - 7, 1, 9, 0x7a6756);
    glue(out, sw);
  }

  // Sela: manta vermelha com barra dourada e o couro por cima, de bordas viradas.
  const w = f.saddle;
  const sd = part();
  sd.rect(X - w + 1, Y, w * 2 - 2, 8, RED[1]);
  sd.rect(X - w + 1, Y + 6, w * 2 - 2, 1, GOLD[0]);
  sd.rect(X - w + 1, Y + 7, w * 2 - 2, 1, GOLD[1]);
  sd.rect(X - w, Y - 2, w * 2, 4, LEATHER[1]);
  sd.rect(X - w, Y - 2, w * 2, 1, LEATHER[0]);
  sd.rect(X - w, Y + 1, w * 2, 1, LEATHER[2]);
  sd.rect(X - w - 1, Y - 5, 3, 5, LEATHER[0]);
  sd.rect(X + w - 2, Y - 5, 3, 5, LEATHER[0]);
  sd.rect(X + w, Y - 4, 1, 4, LEATHER[1]);
  glue(out, sd);

  // Mão de trás, já na rédea.
  const [hx, hy] = [X + f.hand[0], Y + f.hand[1]];
  const fh = part();
  fh.rect(hx + 5, hy - 2, 4, 5, BONE_D);
  glue(out, fh);

  // Tronco: espinha, bacia e três costelas, cada fileira 1 px mais à frente.
  const t = part();
  const bx = X + s.bx;
  t.rect(X - 5, Y - 5, 10, 4, BONE);
  t.rect(X - 5, Y - 2, 10, 1, BONE_D);
  t.rect(X - 2, Y - 8, 4, 3, BONE_X);
  for (let k = 0; k < 3; k++) {
    const y = Y - 11 - k * 4;
    const x = bx - 5 + k;
    t.rect(x, y, 12, 3, BONE);
    t.rect(x, y, 3, 3, BONE_D);
    t.rect(x + 3, y + 2, 9, 1, BONE_D);
    if (k) t.rect(x, y + 3, 12, 1, INK);
  }
  glue(out, t);

  // Perna: coxa para a frente, canela para trás abraçando o flanco, pé no estribo.
  const [kx, ky] = [X + f.knee[0] + (s.knee ?? 0), Y + f.knee[1]];
  const [px, py] = [X + f.foot[0], Y + f.foot[1]];
  const strap = part();
  strap.rect(px + 2, Y + 4, 2, py - Y - 2, LEATHER[1]);
  glue(out, strap, 1);
  const lg = part();
  limb(lg, [[kx, ky], [px, py]], 4, BONE, BONE_D);
  lg.rect(px, py + 1, 8, 4, BONE);
  lg.rect(px, py + 4, 8, 1, BONE_D);
  lg.rect(px + 1, py + 5, 6, 1, GOLD[1]);
  glue(out, lg);
  const th = part();
  limb(th, [[X - 2, Y - 4], [kx, ky]], 5, BONE, BONE_D);
  th.set(kx, ky, BONE_L);
  th.set(kx + 1, ky, BONE_L);
  glue(out, th);

  // Cabeça (contorno completado do lado da luz) e queixo.
  const head = part();
  const [ox, oy] = [X + f.head[0] + s.hx, Y + f.head[1] + s.hy];
  const jaw = s.jaw ?? 0;
  // Boca escancarada: vão escuro entre os dentes de cima e o queixo.
  if (jaw) head.rect(ox + 14, oy + 26, 18, jaw + 4, INK);
  stamp(head, jaw ? JAW.slice(1) : JAW, ox, oy + HEAD.length + jaw + (jaw ? 1 : 0));
  stamp(head, HEAD, ox, oy);
  if (jaw) {
    // Dentes de cima, dentes de baixo e o osso que liga o queixo ao crânio.
    const m = oy + HEAD.length;
    for (const x of [19, 23, 27]) head.rect(ox + x, m, 3, 2, BONE_L);
    for (const x of [21, 25]) head.rect(ox + x, m + jaw - 1, 3, 2, BONE_L);
    head.rect(ox + 15, m, 3, jaw + 1, BONE_D);
    head.rect(ox + 18, m + jaw + 1, 11, 2, BONE);
  }
  if (s.pain) stamp(head, PAIN, ox, oy + 15);
  rim(head);
  glue(out, head, 0);

  // Lenço no pescoço: a mesma cor do manto, amarra uma coisa na outra.
  const sc = part();
  const [nx, ny] = [ox + 5, oy + 27];
  sc.rect(nx, ny, 9, 4, RED[1]);
  sc.rect(nx, ny, 8, 1, RED[0]);
  sc.rect(nx + 1, ny + 3, 8, 1, RED[2]);
  glue(out, sc);

  // Braço da frente e punho fechado na rédea.
  const arm = part();
  const shx = bx - 1;
  limb(arm, [[shx, Y - 15], [shx + 5, Y - 7], [hx - 1, hy]], 4, BONE, BONE_D);
  glue(out, arm);
  const fist = part();
  fist.rect(hx, hy - 2, 6, 6, BONE);
  fist.rect(hx, hy - 2, 5, 1, BONE_L);
  fist.rect(hx, hy + 3, 6, 1, BONE_D);
  glue(out, fist);
  out.rect(hx + 2, hy, 4, 1, INK);
  return out;
}

/** Tinta só onde a cor encosta no vazio (o lado da luz): não engrossa o contorno que já existe. */
function rim(p: Px): void {
  for (let y = 0; y < p.h; y++)
    for (let x = 0; x < p.w; x++) {
      if (p.get(x, y) === -1 || p.get(x, y) === INK) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (p.get(x + dx, y + dy) === -1) p.set(x + dx, y + dy, INK);
    }
}

/** Manto ao vento: a onda corre do nó para a ponta, rasgada em dois bicos. */
export function capeFrame(f: number): Px {
  const p = new Px(CAPE.w, CAPE.h);
  const L = 38;
  for (let i = 0; i < L; i++) {
    const wave = (k: number) => Math.sin(k * 0.24 - (f * Math.PI) / 2);
    const amp = Math.min(1, i / 14) * 2.6;
    const top = Math.round(CAPE.ky - 3 + i * 0.12 + wave(i) * amp);
    const h = Math.min(13, 6 + Math.floor(i / 3));
    for (let j = 0; j < h; j++) {
      // Ponta rasgada: dois bicos.
      const cut = Math.abs(((j / h) * 2) % 1 - 0.5) * 14;
      if (i > L - 1 - cut) continue;
      // Dobra: sombra na descida da onda, luz na crista.
      const fold = wave(i + j * 0.6 + 4);
      p.set(CAPE.kx - i, top + j, j >= h - 2 || fold < -0.55 ? RED[2] : j < 2 || fold > 0.8 ? RED[0] : RED[1]);
    }
  }
  p.outline(INK);
  p.outline(INK, true);
  return p;
}

/** Asa da abelha (folha com nervuras) em 3 posições: alta, no meio e baixa. `far` = a de trás. */
export function wingFrame(f: number, far: boolean): Px {
  const p = new Px(WING.w, WING.h);
  const a = [-0.72, -0.18, 0.36][f] + (far ? -0.3 : 0);
  const len = far ? 34 : 40;
  const wide = f === 1 ? 7 : 9;
  const [light, base, dark] = far ? [0xbfe9ff, 0x7fb8ff, 0x4a86d8] : [0xf4fbff, 0xbfe9ff, 0x7fb8ff];
  for (let y = 0; y < WING.h; y++)
    for (let x = 0; x < WING.w; x++) {
      const dx = WING.rx - x;
      const dy = y - WING.ry;
      const u = (dx * Math.cos(a) + dy * Math.sin(a)) / len;
      const v = -dx * Math.sin(a) + dy * Math.cos(a);
      if (u < 0 || u > 1) continue;
      // Estreita na raiz e redonda na ponta.
      const half = wide * Math.sqrt(Math.sin(Math.PI * Math.pow(u, 1.6)));
      if (Math.abs(v) > half) continue;
      const vein = Math.abs(v - half * 0.15) < 0.6 || (u > 0.4 && Math.abs(Math.abs(v) - (u - 0.4) * 14) < 0.6);
      p.set(x, y, vein ? dark : v < -half * 0.25 ? light : v > half * 0.7 ? dark : base);
    }
  p.outline(INK);
  p.outline(INK, true);
  return p;
}

/** Quadros da montaria na ordem da folha de rédeas. */
export function reinFrames(pact: Pact): BeastFrame[] {
  return (['idle', 'attack'] as const).flatMap((sheet) => Array.from({ length: frameCount(pact, sheet) }, (_, i) => ({ sheet, i })));
}

/** Canto da folha de rédeas em relação ao assento. */
export const REIN_AT = { x: 14, y: -14 } as const;

/** Rédeas: do punho até a boca (ou base das antenas), com barriga de 2 px; 1 px de couro e tinta embaixo. */
export function reinFrame(pact: Pact, b: BeastFrame): Px {
  const p = new Px(REINS.w, REINS.h);
  const seat = seatOf(pact, b);
  const bit = bitOf(pact, b);
  const [hx, hy] = FIT[pact].hand;
  const x0 = hx + 4 - REIN_AT.x;
  const y0 = hy + 2 - REIN_AT.y;
  const x1 = bit[0] - seat[0] - REIN_AT.x;
  const y1 = bit[1] - seat[1] - REIN_AT.y;
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2;
  const pts: Array<[number, number]> = [];
  for (let i = 0; i <= n; i++) {
    const k = i / n;
    const sag = Math.sin(Math.PI * k) * 2;
    pts.push([Math.round(x0 + (x1 - x0) * k - sag), Math.round(y0 + (y1 - y0) * k + sag)]);
  }
  for (const [x, y] of pts) p.rect(x, y, 2, 2, REIN);
  // Argola de ouro na ponta.
  p.rect(x1 - 1, y1 - 1, 4, 4, GOLD[1]);
  p.rect(x1 - 1, y1 - 1, 3, 1, GOLD[0]);
  p.rect(x1, y1, 2, 2, INK);
  p.outline(INK);
  return p;
}
