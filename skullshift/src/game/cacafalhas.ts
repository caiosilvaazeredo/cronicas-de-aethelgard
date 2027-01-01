/**
 * Ossian, o Caça-Falhas: a roupa exclusiva de quem achou uma falha de verdade (src/game/bounty.ts).
 * Chapéu de explorador com duas antenas de besouro que piscam, lupa de latão na órbita da frente,
 * olhos de vaga-lume, lâmina acesa como lampião e escudo de carapaça.
 *
 * Aqui só há pixels (sem Phaser): recebe uma folha já carregada e devolve a mesma folha vestida,
 * com os mesmos quadros do mesmo tamanho. A cabeça é achada em cada quadro, então serve para
 * parado, correndo, atacando, defendendo, agachado e montado no voo.
 */
export interface Bitmap {
  data: Uint8ClampedArray;
  width: number;
  height: number;
}

const INK = 0x161c2e;
const FELT = [0x58b8a4, 0x2f8288, 0x1f5869] as const;
const BRASS = [0xffe066, 0xe8a82e, 0xa8661e] as const;
const LIME = [0xf0ffb0, 0xb4f04a, 0x5fa83a] as const;
const GLASS = [0xe8fff0, 0x8fe8c0] as const;

/** Cores do sprite original → as da roupa (o osso e o contorno ficam como são). */
const SWAP: Record<number, number> = {
  // Olhos.
  0xff4242: 0xd8ff5a,
  // Lâmina e o corte dela: lampião.
  0xd4edc2: LIME[0],
  0x9cbeaa: LIME[1],
  0x688c8a: LIME[2],
  // Escudo e cabo: carapaça com aro de latão.
  0x7a6756: FELT[1],
  0x494544: FELT[2],
  0x9f976a: BRASS[1],
};
/** Manto, lenço e sela do voo (src/game/flight/riderart.ts): do vermelho para o tecido do chapéu. */
export const SWAP_VOO: Record<number, number> = { ...SWAP, 0xff6a6a: FELT[0], 0xd42a3c: FELT[1], 0x8a1a2a: FELT[2] };
/** Retrato: a placa vira carapaça. */
const SWAP_RETRATO: Record<number, number> = { ...SWAP, 0xbbb552: FELT[1], 0x6f5a48: FELT[2], 0xa78f62: 0x276c76, 0xe6e195: BRASS[1], 0xa74b6c: LIME[2] };

/** O que passa na frente do chapéu: lâmina, rastro do corte e escudo (já nas cores originais). */
const FRONT = new Set([0xd4edc2, 0x9cbeaa, 0x688c8a, 0xffffff, 0xf3fff8, 0x7a6756, 0x494544, 0x9f976a]);
const BONES = new Set([0xefe1ab, 0xc8a876, 0xfff4cf]);

/**
 * Chapéu (pixel 1×, olhando para a direita). f/F/d tecido claro/médio/escuro · b/B/o latão ·
 * # contorno. O `HAT_AT` diz onde o topo do crânio cai nele.
 */
const HAT = [
  '..................############..................',
  '...............#################................',
  '.............####ffffffffFFFFF####..............',
  '............###ffffffffFFFFFFFFF###.............',
  '...........###fffffffFFFFFFFFFFFF###............',
  '..........###fffffffFFFFFFFFFFFFFd###...........',
  '..........##fffffffFFFFFFFFFFFFFFdd##...........',
  '.........###ffffffFFFFFFFFFFFFFFFdd###..........',
  '.........##fffffffFFFFFFFFFFFFFFFddd##..........',
  '.........##bbbbbbbbBBBBBBBBBBBBBBBoo##..........',
  '.........##bBBBBBBBBBBBBBBBBBBBBBBoo##..........',
  '......#####oooooooooooooooooooooooooo#####......',
  '...#####ffffffffffFFFFFFFFFFFFFFFFFFFFF######...',
  '.####ffffffffffFFFFFFFFFFFFFFFFFFFFFFFFFFdd####.',
  '####fffffffFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFddd####',
  '##ffffFFFFddddddddddddddddddddddddddddFFFFFdd###',
  '####dddddd############################ddddddd###',
  '.########..............................########.',
  '...####..................................####...',
];
/** (x, y) do chapéu que cai em (meio da cabeça, primeira linha do crânio). */
const HAT_AT = { x: 23, y: 4 } as const;
/** Antenas: pontos do talo em relação ao mesmo ponto de encaixe; a ponta acesa é o último. */
const STALKS: ReadonlyArray<ReadonlyArray<readonly [number, number]>> = [
  [[-6, -3], [-7, -5], [-8, -7], [-10, -9], [-12, -10]],
  [[5, -3], [6, -5], [8, -7], [10, -9], [13, -10]],
];
const COLOR: Record<string, number> = { '#': INK, f: FELT[0], F: FELT[1], d: FELT[2], b: BRASS[0], B: BRASS[1], o: BRASS[2] };

const at = (b: Bitmap, x: number, y: number): number => {
  const i = (y * b.width + x) * 4;
  return b.data[i + 3] < 200 ? -1 : (b.data[i] << 16) | (b.data[i + 1] << 8) | b.data[i + 2];
};
function put(b: Bitmap, x: number, y: number, c: number): void {
  const i = (y * b.width + x) * 4;
  b.data[i] = c >> 16;
  b.data[i + 1] = (c >> 8) & 255;
  b.data[i + 2] = c & 255;
  b.data[i + 3] = 255;
}

export interface Head {
  /** Meio da cabeça e a primeira linha do crânio, dentro do quadro. */
  x: number;
  y: number;
  /** Centro da órbita da frente (pelo olho aceso; sem ele, a posição de sempre). */
  ex: number;
  ey: number;
}

/** Acha o crânio no quadro que começa em ox: a primeira cúpula de osso larga, de cima para baixo. */
export function findHead(b: Bitmap, ox: number, fw: number): Head | null {
  /** Maior fileira de osso da linha (o risco de tinta e a sombra não a partem). */
  const run = (y: number): [number, number] | null => {
    let best: [number, number] | null = null;
    let from = -1;
    let gap = 0;
    for (let x = 0; x <= fw; x++) {
      const bone = x < fw && y < b.height && BONES.has(at(b, ox + x, y));
      if (bone) {
        if (from < 0) from = x;
        gap = 0;
      } else if (from >= 0 && (++gap > 3 || x === fw)) {
        const to = x - gap;
        if (!best || to - from > best[1] - best[0]) best = [from, to];
        from = -1;
      }
    }
    return best;
  };
  for (let y = 0; y < b.height - 12; y++) {
    const top = run(y);
    if (!top || top[1] - top[0] < 4) continue;
    const low = run(y + 9);
    if (!low || low[1] - low[0] < 21) continue;
    // O lado da luz do desenho não tem contorno: a borda de trás é a tinta, 2 px antes do osso.
    const right = Math.max(...[7, 8, 9, 10].map((k) => run(y + k)?.[1] ?? 0));
    const x = Math.round((top[0] + top[1]) / 2 + right - 17) >> 1;
    let ex = -1;
    let ey = 0;
    for (let j = y + 10; j < Math.min(b.height, y + 30); j++)
      for (let i = Math.max(0, x - 20); i < Math.min(fw, x + 24); i++) if (at(b, ox + i, j) === 0xff4242 && i > ex && i > x + 4) [ex, ey] = [i, j];
    return { x, y, ex: ex < 0 ? x + 9 : ex, ey: ex < 0 ? y + 21 : ey };
  }
  return null;
}

/** Veste um quadro. `f` é o número dele (as pontas das antenas se revezam). */
function dressFrame(src: Bitmap, out: Bitmap, ox: number, fw: number, f: number, lens: boolean): void {
  const h = findHead(src, ox, fw);
  if (!h) return;
  const free = (x: number, y: number): boolean => {
    if (x < 0 || y < 0 || x >= fw || y >= src.height) return false;
    // Tudo que está na frente da cabeça, com os 2 px de contorno dele.
    for (let dy = -2; dy <= 2; dy++)
      for (let dx = -2; dx <= 2; dx++) {
        const [i, j] = [x + dx, y + dy];
        if (i >= 0 && j >= 0 && i < fw && j < src.height && Math.abs(dx) + Math.abs(dy) < 4 && FRONT.has(at(src, ox + i, j))) return false;
      }
    return true;
  };
  const dot = (x: number, y: number, c: number): void => {
    if (free(x, y)) put(out, ox + x, y, c);
    // Nesga de osso entre o chapéu e a lâmina: vira contorno.
    else if (x >= 0 && y >= 0 && x < fw && y < src.height && BONES.has(at(src, ox + x, y))) put(out, ox + x, y, INK);
  };
  // Lupa: aro de latão em volta da órbita da frente, com um brilho no vidro.
  if (lens) {
    const [cx, cy] = [h.ex, h.ey - 1];
    for (let y = -7; y <= 7; y++)
      for (let x = -7; x <= 7; x++) {
        const r = x * x + y * y;
        if (r > 52 || r <= 20) continue;
        dot(cx + x, cy + y, r > 38 ? INK : x + y < -3 ? BRASS[0] : x + y > 4 ? BRASS[2] : BRASS[1]);
      }
    for (const [x, y, c] of [[-3, -2, 0], [-2, -3, 0], [-3, -1, 1], [2, 3, 1]] as const) dot(cx + x, cy + y, GLASS[c]);
  }
  // Antenas (atrás da copa), com a ponta acesa.
  STALKS.forEach((pts, k) => {
    const pix: Array<[number, number]> = [];
    for (let n = 1; n < pts.length; n++) {
      const [x0, y0] = pts[n - 1];
      const [x1, y1] = pts[n];
      const m = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
      for (let i = 0; i <= m; i++) pix.push([h.x + Math.round(x0 + ((x1 - x0) * i) / m), h.y + Math.round(y0 + ((y1 - y0) * i) / m)]);
    }
    const [tx, ty] = pix[pix.length - 1];
    for (const [x, y] of pix) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) dot(x + dx, y + dy, INK);
    for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) if (x * x + y * y <= 11) dot(tx + x, ty + y, INK);
    for (const [x, y] of pix) dot(x, y, FELT[0]);
    const on = (f >> 1) % 2 === k;
    for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) if (x * x + y * y <= 5) dot(tx + x, ty + y, on ? (x + y < 1 ? LIME[0] : LIME[1]) : x + y < 0 ? LIME[1] : LIME[2]);
  });
  // Chapéu.
  HAT.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) if (row[x] !== '.') dot(h.x - HAT_AT.x + x, h.y - HAT_AT.y + y, COLOR[row[x]]);
  });
  // Besourinho preso na fita.
  const [bx, by] = [h.x + 7, h.y - HAT_AT.y + 9];
  for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) if (x * x + y * y <= 11) dot(bx + x, by + y, x * x + y * y > 5 ? INK : x === 0 ? INK : x + y < 0 ? LIME[0] : LIME[1]);
}

function swap(b: Bitmap, pal: Record<number, number>): void {
  const d = b.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] === 0) continue;
    const to = pal[(d[i] << 16) | (d[i + 1] << 8) | d[i + 2]];
    if (to === undefined) continue;
    d[i] = to >> 16;
    d[i + 1] = (to >> 8) & 255;
    d[i + 2] = to & 255;
  }
}

/** A folha vestida (mesmo tamanho, mesmos quadros). `lens`: com a lupa (no perfil do voo a órbita é outra). */
export function dressSheet(src: Bitmap, fw: number, opts: { pal?: Record<number, number>; lens?: boolean } = {}): Bitmap {
  const out: Bitmap = { data: new Uint8ClampedArray(src.data), width: src.width, height: src.height };
  swap(out, opts.pal ?? SWAP);
  for (let f = 0; f * fw + fw <= src.width; f++) dressFrame(src, out, f * fw, fw, f, opts.lens ?? true);
  return out;
}

/** Só troca as cores (manto do voo). */
export function recolor(src: Bitmap, pal: Record<number, number>): Bitmap {
  const out: Bitmap = { data: new Uint8ClampedArray(src.data), width: src.width, height: src.height };
  swap(out, pal);
  return out;
}

/** O retrato do HUD (256×256, cabeça inclinada): o mesmo chapéu, maior e com a mesma inclinação dela. */
export function dressPortrait(src: Bitmap): Bitmap {
  const out = recolor(src, SWAP_RETRATO);
  const s = src.width / 256;
  const ang = (-17 * Math.PI) / 180;
  const [c, n] = [Math.cos(ang), Math.sin(ang)];
  const K = 2.8;
  /** Ponto do retrato onde o encaixe do chapéu cai. */
  const [ax, ay] = [109 * s, 71 * s];
  const stamp = (x: number, y: number, color: number) => x >= 0 && y >= 0 && x < src.width && y < src.height && put(out, x, y, color);
  // Lupa na órbita acesa.
  const [lx, ly] = [119 * s, 126 * s];
  for (let y = -24; y <= 24; y++)
    for (let x = -24; x <= 24; x++) {
      const r = Math.hypot(x, y * 0.94);
      if (r > 22 || r < 14) continue;
      stamp(Math.round(lx + x * s), Math.round(ly + y * s), r > 20 || r < 15.4 ? INK : x + y < -8 ? BRASS[0] : x + y > 11 ? BRASS[2] : BRASS[1]);
    }
  for (const [x, y, w] of [[-9, -6, 4], [-7, -9, 4], [-9, -3, 2]]) for (let i = 0; i < w; i++) for (let j = 0; j < 2; j++) stamp(Math.round(lx + (x + i) * s), Math.round(ly + (y + j) * s), GLASS[0]);
  // Chapéu e antenas: percorre o retrato e pergunta que pixel do desenho cai ali.
  const art = new Map<number, number>();
  const key = (x: number, y: number) => (y + 64) * 256 + x + 64;
  const dot = (x: number, y: number, col: number) => art.set(key(x, y), col);
  STALKS.forEach((pts, k) => {
    const [tx, ty] = pts[pts.length - 1];
    for (let m = 1; m < pts.length; m++)
      for (let i = 0; i <= 4; i++) {
        const x = Math.round(pts[m - 1][0] + ((pts[m][0] - pts[m - 1][0]) * i) / 4);
        const y = Math.round(pts[m - 1][1] + ((pts[m][1] - pts[m - 1][1]) * i) / 4);
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!art.has(key(x + dx, y + dy))) dot(x + dx, y + dy, INK);
        dot(x, y, FELT[0]);
      }
    for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) if (x * x + y * y <= 11) dot(tx + x, ty + y, x * x + y * y > 5 ? INK : k ? (x + y < 0 ? LIME[1] : LIME[2]) : x + y < 1 ? LIME[0] : LIME[1]);
  });
  HAT.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) if (row[x] !== '.') dot(x - HAT_AT.x, y - HAT_AT.y, COLOR[row[x]]);
  });
  for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) if (x * x + y * y <= 11) dot(7 + x, 5 + y, x * x + y * y > 5 || x === 0 ? INK : x + y < 0 ? LIME[0] : LIME[1]);
  for (let y = 0; y < src.height; y++)
    for (let x = 0; x < src.width; x++) {
      const [dx, dy] = [(x - ax) / (K * s), (y - ay) / (K * s)];
      const col = art.get(key(Math.round(dx * c + dy * n), Math.round(-dx * n + dy * c)));
      if (col !== undefined) put(out, x, y, col);
    }
  return out;
}
