import Phaser from 'phaser';
import type { LadderPalette } from '../game/secrets';

/**
 * Pequeno "editor de pixels": desenha em baixa resolução (um pixel lógico por vez) e
 * depois amplia sem suavizar, para as artes geradas por código ficarem com o mesmo
 * pixel grosso, contorno escuro e sombreamento em degraus do resto do jogo.
 */
export class Px {
  readonly data: Int32Array;
  constructor(
    readonly w: number,
    readonly h: number,
  ) {
    this.data = new Int32Array(w * h).fill(-1);
  }

  get(x: number, y: number): number {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return -1;
    return this.data[y * this.w + x];
  }

  set(x: number, y: number, c: number): void {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    this.data[y * this.w + x] = c;
  }

  rect(x: number, y: number, w: number, h: number, c: number): void {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c);
  }

  /** Disco "pixelado" (círculo de raio inteiro, sem serrilhado suave). */
  disc(cx: number, cy: number, r: number, c: number): void {
    for (let y = -r; y <= r; y++)
      for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * 0.6) this.set(cx + x, cy + y, c);
  }

  /** Só pinta onde já existe algo (para sombras e brilhos dentro de uma forma). */
  paintIf(x: number, y: number, c: number): void {
    if (this.get(x, y) !== -1) this.set(x, y, c);
  }

  /** Contorno de 1 pixel em volta de tudo que foi desenhado. */
  outline(ink: number, diagonal = false): void {
    const add: number[] = [];
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) {
        if (this.get(x, y) !== -1) continue;
        const n =
          this.get(x - 1, y) !== -1 ||
          this.get(x + 1, y) !== -1 ||
          this.get(x, y - 1) !== -1 ||
          this.get(x, y + 1) !== -1 ||
          (diagonal &&
            (this.get(x - 1, y - 1) !== -1 || this.get(x + 1, y - 1) !== -1 || this.get(x - 1, y + 1) !== -1 || this.get(x + 1, y + 1) !== -1));
        if (n) add.push(y * this.w + x);
      }
    for (const i of add) this.data[i] = ink;
  }

  /** Copia para um canvas real, ampliando cada pixel em `s`×`s`. */
  draw(ctx: CanvasRenderingContext2D, ox: number, oy: number, s: number): void {
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) {
        const c = this.data[y * this.w + x];
        if (c === -1) continue;
        ctx.fillStyle = `#${c.toString(16).padStart(6, '0')}`;
        ctx.fillRect(ox + x * s, oy + y * s, s, s);
      }
  }

  /**
   * Desenha num Graphics do Phaser (para quem já desenha em Graphics e depois assa).
   * Cada fileira vira poucos retângulos (cores iguais seguidas viram um só), em posições
   * inteiras: sai pixel duro, sem serrilhado suave.
   */
  drawGraphics(g: Phaser.GameObjects.Graphics, ox: number, oy: number, s: number): void {
    ox = Math.round(ox);
    oy = Math.round(oy);
    for (let y = 0; y < this.h; y++) {
      let x = 0;
      while (x < this.w) {
        const c = this.data[y * this.w + x];
        let e = x + 1;
        while (e < this.w && this.data[y * this.w + e] === c) e++;
        if (c !== -1) g.fillStyle(c).fillRect(ox + x * s, oy + y * s, (e - x) * s, s);
        x = e;
      }
    }
  }

  /** Vira textura do Phaser (ampliada em `s`). */
  toTexture(scene: Phaser.Scene, key: string, s: number): void {
    if (scene.textures.exists(key)) scene.textures.remove(key);
    const tex = scene.textures.createCanvas(key, this.w * s, this.h * s)!;
    this.draw(tex.getContext(), 0, 0, s);
    tex.refresh();
  }
}

/** Várias imagens do mesmo tamanho lado a lado, viram uma folha com quadros 0..n-1. */
export function sheetTexture(scene: Phaser.Scene, key: string, frames: Px[], s: number): void {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const fw = frames[0].w * s;
  const fh = frames[0].h * s;
  const tex = scene.textures.createCanvas(key, fw * frames.length, fh)!;
  const ctx = tex.getContext();
  frames.forEach((f, i) => {
    f.draw(ctx, i * fw, 0, s);
    tex.add(i, 0, i * fw, 0, fw, fh);
  });
  tex.refresh();
}

/** Gerador pseudoaleatório com semente (a arte sai sempre igual). */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Ruído suave 1D (valor interpolado), bom para cristas de montanha. */
export function noise1(seed: number, period: number): (x: number) => number {
  const r = rng(seed);
  const pts: number[] = [];
  for (let i = 0; i < 512; i++) pts.push(r());
  return (x: number) => {
    const p = x / period;
    const i = Math.floor(p);
    const f = p - i;
    const a = pts[((i % 512) + 512) % 512];
    const b = pts[(((i + 1) % 512) + 512) % 512];
    const t = f * f * (3 - 2 * f);
    return a + (b - a) * t;
  };
}

/** Xadrez para transições em degrau (dithering). */
export const checker = (x: number, y: number): boolean => ((x + y) & 1) === 0;

// ------------------------------------------------------------------
// Vulcão (fase e mapa)
// ------------------------------------------------------------------

/** Paleta de rocha vulcânica: da face iluminada (esquerda) à sombra (direita). */
const ROCK = [0x8a4a3a, 0x6b3830, 0x522a28, 0x3e1f22, 0x2c151a];
const LAVA = { hot: 0xfff1a8, yellow: 0xffd36b, orange: 0xff9a2a, red: 0xe8501f, dark: 0xb8321a, crust: 0x7a1e16 };

interface ConeOpts {
  cx: number;
  peak: number;
  base: number;
  half: number;
  crater: number;
  seed: number;
  palette?: number[];
  rivers?: number;
  /** Rios foscos (laranja queimado): para o fundo não competir com a lava jogável. */
  dull?: boolean;
  ink?: number;
}

/**
 * Cone vulcânico em pixel art: bordas irregulares, faces com sombreamento em degraus
 * (com xadrez na transição), estratos de rocha, pedrinhas iluminadas, cratera acesa
 * e rios de lava escorrendo em zigue-zague.
 */
export function drawCone(px: Px, o: ConeOpts): void {
  const pal = o.palette ?? ROCK;
  const r = rng(o.seed);
  const edgeL = noise1(o.seed + 1, 5);
  const edgeR = noise1(o.seed + 2, 5);
  const halfAt = (y: number) => {
    const t = (y - o.peak) / (o.base - o.peak);
    return o.crater / 2 + Math.pow(t, 0.85) * (o.half - o.crater / 2);
  };
  // Silhueta e sombreamento.
  for (let y = o.peak; y <= o.base; y++) {
    const hw = halfAt(y);
    const l = Math.round(o.cx - hw - edgeL(y) * 4);
    const rr = Math.round(o.cx + hw + edgeR(y) * 4);
    for (let x = l; x <= rr; x++) {
      const u = (x - o.cx) / Math.max(1, hw);
      // Luz vem da esquerda e de cima.
      let k = u < -0.6 ? 0 : u < -0.15 ? 1 : u < 0.35 ? 2 : u < 0.75 ? 3 : 4;
      // Transição em xadrez entre faixas.
      const edges = [-0.6, -0.15, 0.35, 0.75];
      for (const e of edges) if (Math.abs(u - e) < 2 / Math.max(1, hw) && checker(x, y)) k = Math.min(pal.length - 1, k + (u < e ? 1 : 0));
      px.set(x, y, pal[Math.min(pal.length - 1, k)]);
    }
  }
  // Estratos: rachaduras horizontais escuras com brilho logo abaixo.
  for (let y = o.peak + 6; y < o.base - 2; y += 5 + Math.floor(r() * 4)) {
    const hw = halfAt(y);
    let x = Math.round(o.cx - hw + 2 + r() * 4);
    while (x < o.cx + hw - 2) {
      const len = 2 + Math.floor(r() * 6);
      for (let i = 0; i < len; i++) {
        px.paintIf(x + i, y, pal[pal.length - 1]);
        if (r() < 0.6) px.paintIf(x + i, y + 1, pal[Math.max(0, Math.round(((x + i - (o.cx - hw)) / (2 * hw)) * (pal.length - 1)) - 1)]);
      }
      x += len + 2 + Math.floor(r() * 7);
    }
  }
  // Pedrinhas soltas iluminadas.
  for (let i = 0; i < (o.half * (o.base - o.peak)) / 60; i++) {
    const y = Math.round(o.peak + 4 + r() * (o.base - o.peak - 6));
    const hw = halfAt(y);
    const x = Math.round(o.cx - hw * 0.9 + r() * hw * 1.6);
    px.paintIf(x, y, pal[0]);
    px.paintIf(x + 1, y + 1, pal[pal.length - 1]);
  }
  // Rios de lava: saem da cratera e descem serpenteando.
  const rivers = o.rivers ?? 2;
  const L = o.dull ? { hot: 0xc8743a, yellow: 0xb8602e, orange: 0x9a4a28, red: 0x8a3a24, dark: 0x6e2a20, crust: 0x521c18 } : LAVA;
  for (let k = 0; k < rivers; k++) {
    let x = o.cx + (k === 0 ? -o.crater / 4 : k === 1 ? o.crater / 4 : 0) + Math.round((r() - 0.5) * 2);
    const dir = k === 0 ? -1 : k === 1 ? 1 : r() < 0.5 ? -1 : 1;
    const stop = o.peak + (o.base - o.peak) * (0.55 + r() * 0.4);
    for (let y = o.peak + 1; y < stop; y++) {
      if (r() < 0.45) x += dir * (r() < 0.75 ? 1 : 0);
      if (r() < 0.1) x -= dir;
      const t = (y - o.peak) / (o.base - o.peak);
      const w = 1 + Math.round(t * 2);
      for (let i = -w; i <= w; i++) {
        const c = i === 0 ? L.yellow : Math.abs(i) === w ? L.dark : L.orange;
        px.paintIf(Math.round(x) + i, y, c);
      }
      if (t < 0.25) px.paintIf(Math.round(x), y, L.hot);
    }
    // Pocinha onde o rio esfria.
    const yy = Math.round(stop);
    for (let i = -3; i <= 3; i++) px.paintIf(Math.round(x) + i, yy, Math.abs(i) > 2 ? L.crust : L.dark);
  }
  // Cratera: boca escura com lava borbulhando.
  const cw = Math.round(o.crater / 2);
  for (let i = -cw; i <= cw; i++) {
    px.set(o.cx + i, o.peak - 1, Math.abs(i) >= cw - 1 ? pal[3] : LAVA.red);
    px.set(o.cx + i, o.peak, Math.abs(i) >= cw - 1 ? pal[2] : Math.abs(i) < cw / 2 ? LAVA.hot : LAVA.yellow);
    px.set(o.cx + i, o.peak + 1, Math.abs(i) >= cw ? pal[2] : LAVA.orange);
  }
  // Bordas da cratera (lábios de rocha).
  px.rect(o.cx - cw - 2, o.peak - 1, 2, 2, pal[1]);
  px.rect(o.cx + cw + 1, o.peak - 1, 2, 2, pal[3]);
  if (o.ink !== undefined) px.outline(o.ink);
}

/**
 * Brilho da cratera: anéis sólidos de pixel (sem xadrez) só sobre o céu (pixels vazios
 * ou de céu). Miolo laranja, depois brasa e um anel de vermelho escuro que some no céu.
 */
function craterGlow(px: Px, cx: number, cy: number, r: number, isSky: (c: number) => boolean): void {
  for (let y = cy - r; y <= cy + Math.round(r * 0.7); y++)
    for (let x = cx - r; x <= cx + r; x++) {
      const d = Math.hypot((x - cx) * 0.8, (y - cy) * 1.3);
      if (d > r) continue;
      const c = px.get(x, y);
      if (!isSky(c)) continue;
      if (d < r * 0.32) px.set(x, y, 0xd65a22);
      else if (d < r * 0.62) px.set(x, y, 0xb53d1f);
      else if (d < r * 0.9) px.set(x, y, 0x7a2120);
    }
}

/**
 * Fundo da fase do vulcão (pixel 2×, a mesma escala dos personagens): céu em faixas,
 * cordilheira, dois vulcões e rochedos. As medidas foram pensadas em pixel 3× e são
 * multiplicadas por F para o desenho ocupar o mesmo lugar na tela.
 */
export function makeVolcanoBackdrop(scene: Phaser.Scene, key: string, width: number, height: number): { craters: Array<[number, number]> } {
  const S = 2;
  const F = 3 / S;
  const n = (v: number) => Math.round(v * F);
  const lw = Math.ceil(width / S);
  const lh = Math.ceil(height / S);
  const px = new Px(lw, lh);
  const horizon = Math.round(520 / S);
  // Céu em faixas com transição em xadrez.
  const sky = [0x1c0814, 0x260a17, 0x340d1a, 0x46121d, 0x5e181f, 0x7a2120, 0x972d1f, 0xb53d1f, 0xd2521f];
  const skySet = new Set(sky.concat([0xff7a1a, 0xd65a22, 0xb9421f, 0x962e1f, 0x6a5058]));
  const bandH = horizon / sky.length;
  for (let y = 0; y < lh; y++) {
    const f = y / bandH;
    const i = Math.min(sky.length - 1, Math.floor(f));
    const frac = f - Math.floor(f);
    for (let x = 0; x < lw; x++) {
      let k = i;
      if (frac > 0.82 && checker(x, y) && i < sky.length - 1) k = i + 1;
      px.set(x, y, sky[k]);
    }
  }
  // Pontinhos de cinza/estrelas apagadas no alto.
  const r = rng(77);
  for (let i = 0; i < 70; i++) px.set(Math.floor(r() * lw), Math.floor(r() * horizon * 0.5), r() < 0.3 ? 0x6a5058 : 0x4a2a34);

  // Cordilheira distante (sem contorno, cor de névoa): crista clara de 1 px e o corpo chapado.
  const far = noise1(5, n(22));
  const far2 = noise1(6, n(7));
  for (let x = 0; x < lw; x++) {
    const top = Math.round(horizon - n(26) - far(x) * n(22) - far2(x) * n(6));
    for (let y = top; y < lh; y++) px.set(x, y, y < top + 2 ? 0x5a2230 : 0x42182a);
  }

  // Vulcão pequeno à esquerda (mais distante, sem contorno) e o grande ao centro-direita.
  const small = { cx: Math.round(lw * 0.17), peak: horizon - n(78), base: horizon + n(4), half: n(70), crater: n(14) };
  const big = { cx: Math.round(lw * 0.66), peak: horizon - n(122), base: horizon + n(6), half: n(132), crater: n(22) };
  craterGlow(px, small.cx, small.peak, n(18), (c) => skySet.has(c));
  craterGlow(px, big.cx, big.peak, n(30), (c) => skySet.has(c));
  const sub = new Px(lw, lh);
  drawCone(sub, { ...small, seed: 11, palette: [0x6a3434, 0x55292c, 0x452226, 0x371b20, 0x2a141a], rivers: 2, dull: true });
  drawCone(sub, { ...big, seed: 23, rivers: 3, ink: 0x1d1a2b, dull: true });
  for (let i = 0; i < sub.data.length; i++) if (sub.data[i] !== -1) px.data[i] = sub.data[i];

  // Rochedos de basalto na frente, com topo iluminado e contorno.
  const fg = new Px(lw, lh);
  const ridge = noise1(9, n(9));
  const spikes = rng(31);
  for (let x = 0; x < lw; x++) {
    let top = Math.round(horizon - n(8) - ridge(x) * n(12));
    if (spikes() < 0.04) top -= n(6) + Math.floor(spikes() * n(10));
    for (let y = top; y < lh; y++) {
      const c = y < top + 2 ? 0x5c2a2a : y > horizon + 2 ? 0x2a1016 : 0x3a171c;
      fg.set(x, y, c);
    }
  }
  // Colunas de basalto (pilares) aqui e ali: borda clara à esquerda, escura à direita.
  for (let i = 0; i < 9; i++) {
    const x = Math.floor(spikes() * lw);
    const h = n(10) + Math.floor(spikes() * n(18));
    const w = n(3) + Math.floor(spikes() * n(3));
    for (let y = horizon - n(8) - h; y < horizon; y++)
      for (let j = 0; j < w; j++) fg.set(x + j, y, j === 0 ? 0x5c2a2a : j === w - 1 ? 0x24101a : 0x3a171c);
  }
  fg.outline(0x1d1a2b);
  for (let i = 0; i < fg.data.length; i++) if (fg.data[i] !== -1) px.data[i] = fg.data[i];
  // Reflexo da lava no pé dos rochedos (faixa sólida, sem xadrez).
  for (let x = 0; x < lw; x++)
    for (let y = horizon + 3; y <= horizon + 4; y++) if (px.get(x, y) === 0x2a1016) px.set(x, y, 0x521c18);

  px.toTexture(scene, key, S);
  return { craters: [[small.cx * S + 1, small.peak * S - 4], [big.cx * S + 1, big.peak * S - 4]] };
}

/**
 * Vulcão dos mapas em pixel art (Px 84×63 ampliado 4×: 336×252, pés no meio da borda de
 * baixo; no mapa usa escala 0,5, o que dá pixel 2× como os personagens). Cone com o mesmo
 * `drawCone` do fundo da fase: luz à esquerda, sombra à direita, estratos, cratera acesa e
 * dois rios de lava; pedras na base e contorno escuro. Brilho da cratera e sombra no chão são
 * anéis sólidos de pixel com alfa por anel (nada de elipse lisa nem degradê).
 * Também gera 'map_smoke' (Px 16×12 ampliado 4×: 64×48), fumaça de pufes com contorno.
 */
export function makeMapVolcano(scene: Phaser.Scene, key: string): void {
  const S = 4;
  const LW = 84;
  const LH = 63;
  const INK = 0x1d1a2b;
  const cx = 42;
  const peak = 15;
  const base = 58;
  // Sombra no chão: meia-elipse achatada em degraus.
  const shadow = new Px(LW, LH);
  for (let y = base - 3; y <= base + 3; y++)
    for (let x = 0; x < LW; x++) if (((x - cx - 2) / 38) ** 2 + ((y - base) / 4) ** 2 <= 1) shadow.set(x, y, 0x000000);
  // Brilho da cratera: dois anéis.
  const glowOut = new Px(LW, LH);
  const glowIn = new Px(LW, LH);
  for (let y = 0; y < peak + 4; y++)
    for (let x = 0; x < LW; x++) {
      const d = Math.hypot((x - cx) / 1.9, y - peak + 1);
      if (d <= 7) glowIn.set(x, y, 0xff8a2a);
      else if (d <= 11) glowOut.set(x, y, 0xff8a2a);
    }
  // Cone e pedras.
  const px = new Px(LW, LH);
  drawCone(px, { cx, peak, base, half: 36, crater: 18, seed: 41, rivers: 2, palette: [0xb87c62, 0x9c6450, 0x7a4a3c, 0x5a3430, 0x4a2a28] });
  const stone = (x: number, y: number, r: number) => {
    px.disc(x, y, r, 0x6a6470);
    for (let j = -r; j <= r; j++)
      for (let i = -r; i <= r; i++) {
        if (px.get(x + i, y + j) !== 0x6a6470) continue;
        if (j > r / 3 || i > r / 2) px.set(x + i, y + j, 0x4a4652);
        else if (j < 0 && i < 0) px.set(x + i, y + j, 0x9a94a0);
      }
  };
  stone(9, base - 1, 3);
  stone(16, base + 1, 2);
  stone(72, base - 1, 4);
  stone(64, base + 1, 2);
  px.outline(INK);

  if (scene.textures.exists(key)) scene.textures.remove(key);
  const tex = scene.textures.createCanvas(key, LW * S, LH * S)!;
  const ctx = tex.getContext();
  ctx.globalAlpha = 0.18;
  shadow.draw(ctx, 0, 0, S);
  ctx.globalAlpha = 0.16;
  glowOut.draw(ctx, 0, 0, S);
  ctx.globalAlpha = 0.3;
  glowIn.draw(ctx, 0, 0, S);
  ctx.globalAlpha = 1;
  px.draw(ctx, 0, 0, S);
  tex.refresh();

  // Fumaça da cratera: três pufes, luz em cima à esquerda, sombra embaixo, contorno.
  const sm = new Px(16, 12);
  for (const [x, y, r] of [[5, 7, 3], [8, 5, 4], [11, 7, 3]] as const) sm.disc(x, y, r, 0x8a7f88);
  for (let y = 0; y < 12; y++)
    for (let x = 0; x < 16; x++) {
      if (sm.get(x, y) === -1) continue;
      if (sm.get(x, y + 1) === -1 || sm.get(x + 1, y + 1) === -1) sm.set(x, y, 0x6e6470);
      else if (sm.get(x, y - 1) === -1 || sm.get(x - 1, y) === -1) sm.set(x, y, 0xb8aeb4);
    }
  sm.outline(INK);
  sm.toTexture(scene, 'map_smoke', S);
}

/**
 * Fumaça em pixel art (3 tamanhos): nuvenzinha clara, luz no alto à esquerda, sombra só no
 * degrau de baixo à direita e borda cinza-rosada (nada de contorno quase-preto de pedra).
 */
export function makeSmoke(scene: Phaser.Scene): void {
  const variants: Array<[string, number, number, Array<[number, number, number]>]> = [
    ['vsmoke_0', 22, 18, [[7, 10, 5], [13, 8, 6], [16, 12, 4], [10, 13, 4]]],
    ['vsmoke_1', 16, 14, [[6, 8, 4], [10, 6, 4], [11, 9, 3]]],
    ['vsmoke_2', 10, 9, [[4, 5, 3], [6, 4, 2]]],
  ];
  const BODY = 0xc9c1c4, LIGHT = 0xece6e4, SHADE = 0x9a8e94, EDGE = 0x7e6e74;
  for (const [key, w, h, discs] of variants) {
    const px = new Px(w, h);
    for (const [x, y, r] of discs) px.disc(x, y, r, BODY);
    const shape = Int32Array.from(px.data);
    const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && shape[y * w + x] !== -1;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        if (!inside(x, y)) continue;
        // Sombra: só a borda de baixo-direita (1 degrau). Luz: borda de cima-esquerda.
        if (!inside(x, y + 1) && !inside(x + 1, y + 1)) px.set(x, y, SHADE);
        else if (!inside(x + 1, y) && !inside(x, y + 2)) px.set(x, y, SHADE);
        else if (!inside(x, y - 2) || !inside(x - 2, y - 1)) px.set(x, y, LIGHT);
      }
    px.outline(EDGE);
    px.toTexture(scene, key, 3);
  }
  // Cinza que cai (vulcão): lasquinha clara em 2 tons, para receber o tint de cinza no uso.
  const ash = new Px(4, 3);
  ash.rect(0, 1, 4, 1, 0xf2eeee);
  ash.rect(1, 0, 2, 1, 0xffffff);
  ash.rect(1, 2, 3, 1, 0xc4bcbc);
  ash.toTexture(scene, 'ash_px', 2);
}

// ------------------------------------------------------------------
// Lava animada
// ------------------------------------------------------------------

/** Superfície da lava (pixel 2×, emendável): crista clara ondulada e casca escura. */
export function makeLavaTextures(scene: Phaser.Scene): void {
  const TW = 64;
  // Topo com ondinhas.
  const top = new Px(TW, 16);
  for (let x = 0; x < TW; x++) {
    const crest = 4 + Math.round(Math.sin((x / TW) * Math.PI * 4) * 1.6 + Math.sin((x / TW) * Math.PI * 2) * 0.8);
    top.set(x, crest - 1, 0x5a1a14);
    for (let y = crest; y < 16; y++) {
      const d = y - crest;
      const c = d === 0 ? LAVA.hot : d === 1 ? LAVA.yellow : d === 2 ? (checker(x, y) ? LAVA.yellow : LAVA.orange) : d < 5 ? LAVA.orange : d < 7 && checker(x, y) ? LAVA.orange : LAVA.red;
      top.set(x, y, c);
    }
  }
  top.toTexture(scene, 'lava_top', 2);

  // Corpo da lava: quase chapado, como o líquido do Tiny Swords. Base laranja-avermelhada,
  // umas poucas cascas pequenas esfriando (miolo escuro, brilho só na borda de cima) e um ou
  // dois pontos quentes. Emendável nos 4 lados (as cascas dão a volta na borda).
  const BW = 64;
  const BH = 48;
  const body = new Px(BW, BH);
  body.rect(0, 0, BW, BH, 0xe8502a);
  const wrapSet = (x: number, y: number, c: number) => body.set(((x % BW) + BW) % BW, ((y % BH) + BH) % BH, c);
  const crusts: Array<[number, number, number]> = [[6, 6, 4], [27, 15, 3], [48, 4, 3], [13, 30, 3], [40, 34, 4], [58, 22, 2], [30, 42, 2]];
  for (const [x, y, w] of crusts) {
    // Casca: losango achatado de 2 fileiras (w e w-1), brilho na borda de cima.
    for (let i = -w; i <= w; i++) wrapSet(x + i, y, 0xb8361e);
    for (let i = -w + 1; i <= w - 1; i++) wrapSet(x + i, y + 1, 0xb8361e);
    for (let i = -w + 1; i <= w - 1; i++) wrapSet(x + i, y - 1, 0xff8a3a);
  }
  for (const [x, y] of [[20, 22], [52, 40]]) {
    wrapSet(x, y, 0xffd36b);
    wrapSet(x + 1, y, 0xffd36b);
    wrapSet(x, y - 1, 0xff8a3a);
  }
  body.toTexture(scene, 'lava_body', 2);

  // Bolha que cresce e estoura (6 quadros, pixel 2×).
  const frames: Px[] = [];
  const radii = [1, 2, 3, 4];
  for (const rad of radii) {
    const f = new Px(14, 10);
    for (let y = -rad; y <= 0; y++)
      for (let x = -rad - 1; x <= rad + 1; x++) if ((x * x) / ((rad + 1) * (rad + 1)) + (y * y) / (rad * rad) <= 1) f.set(7 + x, 8 + y, LAVA.orange);
    f.set(7 - Math.max(1, rad - 1), 8 - rad + 1, LAVA.hot);
    if (rad > 1) f.set(7 - rad + 1, 8 - rad + 2, LAVA.yellow);
    f.outline(LAVA.dark);
    frames.push(f);
  }
  // Estouro: anel quebrado e gotinhas.
  const pop = new Px(14, 10);
  for (const [x, y] of [[2, 7], [3, 5], [5, 4], [9, 4], [11, 5], [12, 7]]) pop.set(x, y, LAVA.yellow);
  for (const [x, y] of [[1, 3], [7, 1], [13, 2]]) pop.set(x, y, LAVA.hot);
  pop.rect(5, 8, 5, 1, LAVA.orange);
  frames.push(pop);
  const drops = new Px(14, 10);
  for (const [x, y] of [[0, 2], [7, 0], [13, 1]]) drops.set(x, y, LAVA.orange);
  drops.rect(6, 8, 3, 1, LAVA.dark);
  frames.push(drops);
  sheetTexture(scene, 'lava_bubble', frames, 2);
}

// ------------------------------------------------------------------
// Tocha (item do Goblin da Tocha)
// ------------------------------------------------------------------

/**
 * Tocha em pixel art: cabo de madeira com veio, faixas de couro, cesto de ferro com
 * rebites e chama em 4 quadros (tremulando). 'torch_item' é o quadro parado;
 * 'torch_item_anim' é a folha da chama.
 */
export function makeTorch(scene: Phaser.Scene): void {
  const INK = 0x1d1a2b;
  const frames: Px[] = [];
  // Formato da chama: meia-largura por linha (de cima para baixo) em cada quadro, e o balanço.
  const shapes: Array<{ rows: number[]; sway: number[] }> = [
    { rows: [0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 5, 4], sway: [1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
    { rows: [1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 5, 4], sway: [-1, -1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
    { rows: [0, 1, 1, 1, 2, 3, 3, 4, 4, 5, 5, 5, 4], sway: [-1, -1, -1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
    { rows: [1, 1, 2, 3, 3, 4, 4, 4, 5, 5, 5, 4], sway: [1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  ];
  for (const shape of shapes) {
    const p = new Px(32, 32);
    const cx = 15;
    // Cabo (madeira com luz à esquerda e veio).
    for (let y = 16; y < 30; y++) {
      p.set(cx - 1, y, 0xb07a48);
      p.set(cx, y, 0x8a5a35);
      p.set(cx + 1, y, 0x5e3a22);
    }
    p.set(cx, 20, 0x5e3a22);
    p.set(cx, 25, 0x5e3a22);
    // Faixas de couro.
    for (const y of [18, 23]) p.rect(cx - 1, y, 3, 1, 0x6b3f2a);
    p.set(cx - 1, 28, 0x6b3f2a);
    // Ponta do cabo.
    p.rect(cx - 1, 30, 3, 1, 0x4a2c1a);
    // Cesto de ferro.
    p.rect(cx - 3, 13, 7, 3, 0x6c7385);
    p.rect(cx - 2, 16, 5, 1, 0x4c5262);
    p.rect(cx - 3, 13, 7, 1, 0x9aa3b5);
    p.set(cx - 2, 14, 0xc8d0dc);
    p.set(cx + 2, 14, 0x3a3f4c);
    p.set(cx, 15, 0x3a3f4c);
    // Chama.
    const rows = shape.rows;
    const top = 13 - rows.length;
    rows.forEach((hw, i) => {
      const y = top + i;
      const sx = cx + shape.sway[i];
      for (let x = -hw; x <= hw; x++) {
        const a = Math.abs(x);
        const inner = hw - a;
        const deep = i / rows.length;
        let c = 0xe8501f;
        if (inner >= 1) c = 0xff9f1c;
        if (inner >= 2 && deep > 0.35) c = 0xffe066;
        if (inner >= 3 && deep > 0.55) c = 0xfff7d6;
        p.set(sx + x, y, c);
      }
    });
    p.outline(INK);
    frames.push(p);
  }
  // Fagulhas soltas (fora do contorno), diferentes por quadro.
  const sparks: Array<Array<[number, number]>> = [[[19, 2]], [[11, 3], [20, 6]], [[18, 1]], [[12, 0], [10, 5]]];
  frames.forEach((f, i) => sparks[i].forEach(([x, y]) => f.set(x, y, 0xffd36b)));
  frames[0].toTexture(scene, 'torch_item', 2);
  sheetTexture(scene, 'torch_item_anim', frames, 2);
  if (!scene.anims.exists('torch_flame'))
    scene.anims.create({
      key: 'torch_flame',
      frames: [0, 1, 2, 3].map((frame) => ({ key: 'torch_item_anim', frame })),
      frameRate: 9,
      repeat: -1,
    });
}

// ------------------------------------------------------------------
// Casulo de teia (morcego enrolado pela aranha)
// ------------------------------------------------------------------

/** Bola de teia em pixel art: oval branco com voltas de fio cinza e contorno escuro. */
export function makeCocoon(scene: Phaser.Scene): void {
  const p = new Px(22, 28);
  for (let y = 0; y < 28; y++)
    for (let x = 0; x < 22; x++) {
      const dx = (x - 10.5) / 10;
      const dy = (y - 14) / 13;
      if (dx * dx + dy * dy <= 1) p.set(x, y, 0xeef6f8);
    }
  // Sombra à direita/embaixo e brilho à esquerda.
  for (let y = 0; y < 28; y++)
    for (let x = 0; x < 22; x++) {
      if (p.get(x, y) === -1) continue;
      if (p.get(x + 2, y) === -1 || p.get(x, y + 2) === -1) p.set(x, y, checker(x, y) ? 0xb9c6cc : 0xcfdbe0);
      else if (p.get(x - 2, y) === -1 && y < 16) p.set(x, y, 0xffffff);
    }
  // Voltas de fio em diagonal.
  for (let k = -24; k < 30; k += 5)
    for (let x = 0; x < 22; x++) {
      const y = k + Math.round(x * 0.5);
      if (p.get(x, y) !== -1) p.set(x, y, 0x9aa8b0);
    }
  for (let k = 4; k < 50; k += 9)
    for (let x = 0; x < 22; x++) {
      const y = k - Math.round(x * 0.7);
      if (p.get(x, y) !== -1 && checker(x, y)) p.set(x, y, 0xb9c6cc);
    }
  p.outline(0x1d1a2b);
  // Fiapos soltos em cima e embaixo.
  p.set(10, 0, 0xeef6f8);
  p.set(11, 27, 0xeef6f8);
  p.toTexture(scene, 'cocoon', 2);
}

// ------------------------------------------------------------------
// Casas assombradas (fases 6-8)
// ------------------------------------------------------------------

const HINK = 0x1d1a2b;

/** Tijolos de pedra arroxeada (com rejunte e luz em cima de cada tijolo). */
function bricks(px: Px, x0: number, y0: number, w: number, h: number): void {
  for (let y = y0; y < y0 + h; y++)
    for (let x = x0; x < x0 + w; x++) {
      const row = Math.floor((y - y0) / 8);
      const off = row % 2 ? 8 : 0;
      const bx = (x - x0 + off) % 16;
      const by = (y - y0) % 8;
      let c = 0x4a4060;
      if (by === 7 || bx === 15) c = 0x2a2238;
      else if (by === 0) c = 0x5e5478;
      else if ((bx + by * 3 + row * 5) % 11 === 0) c = 0x423858;
      px.set(x, y, c);
    }
}

/** Tábuas de madeira escura (piso do casarão). */
function planks(px: Px, x0: number, y0: number, w: number, h: number): void {
  for (let y = y0; y < y0 + h; y++)
    for (let x = x0; x < x0 + w; x++) {
      const seam = (x - x0 + (y - y0 > 2 ? 5 : 0)) % 12 === 0;
      let c = y === y0 ? 0x9a7050 : y === y0 + h - 1 ? 0x3a2418 : 0x6b4a3a;
      if (seam && y > y0) c = 0x3a2418;
      if (y === y0 + 1 && !seam) c = 0x7e5a44;
      px.set(x, y, c);
    }
}

export function makeHauntArt(scene: Phaser.Scene): void {
  // Piso: tábuas em cima, tijolos embaixo (tile 64x64).
  const top = new Px(32, 32);
  planks(top, 0, 0, 32, 6);
  bricks(top, 0, 6, 32, 26);
  top.toTexture(scene, 'hfloor_top', 2);
  const body = new Px(32, 32);
  bricks(body, 0, 0, 32, 32);
  body.toTexture(scene, 'hfloor_body', 2);
  // Piso que desaba: igualzinho, só com rachaduras finas (quem olha com atenção percebe).
  const crack = new Px(32, 32);
  planks(crack, 0, 0, 32, 6);
  bricks(crack, 0, 6, 32, 26);
  for (const [x, y] of [[9, 1], [10, 2], [10, 3], [11, 4], [22, 2], [21, 3], [21, 4], [12, 8], [13, 9], [13, 10], [20, 12], [19, 13]]) crack.set(x, y, 0x1a1020);
  crack.toTexture(scene, 'hfloor_crack', 2);
  // Prateleira flutuante (tábua com mãos-francesas).
  const shelf = new Px(32, 12);
  planks(shelf, 0, 0, 32, 5);
  for (const bx of [4, 26]) for (let k = 0; k < 6; k++) shelf.set(bx + Math.min(k, 2) - 1, 5 + k, 0x3a2418), shelf.set(bx + Math.min(k, 2), 5 + k, 0x5a3826);
  shelf.outline(HINK);
  shelf.toTexture(scene, 'hplank', 2);
  // Ponte-fantasma: ligada (brilho lilás) e desligada (só o contorno tracejado).
  const gon = new Px(32, 8);
  for (let y = 1; y < 7; y++) for (let x = 0; x < 32; x++) gon.set(x, y, y === 1 ? 0xffffff : y < 3 ? 0xe2d6ff : checker(x, y) ? 0xb9a6ff : 0x9d86f0);
  for (let x = 0; x < 32; x += 6) gon.set(x, 4, 0xffffff);
  gon.toTexture(scene, 'gplank_on', 2);
  const goff = new Px(32, 8);
  for (let x = 0; x < 32; x++) if (x % 4 < 2) goff.set(x, 1, 0x8a7ad0), goff.set(x, 6, 0x8a7ad0);
  goff.toTexture(scene, 'gplank_off', 2);

  // Porta: arco de pedra, tábuas, faixas de ferro e maçaneta. Saída com moldura dourada.
  const door = (gold: boolean, open: boolean) => {
    const p = new Px(24, 38);
    for (let y = 0; y < 38; y++)
      for (let x = 0; x < 24; x++) {
        const dx = x - 11.5;
        const inArch = y >= 8 || dx * dx + (y - 8) * (y - 8) * 1.4 <= 132;
        if (!inArch) continue;
        const inner = (y >= 10 || dx * dx + (y - 9) * (y - 9) * 1.6 <= 72) && x >= 3 && x <= 20 && y >= 3;
        if (!inner) p.set(x, y, gold ? (x + y) % 5 === 0 ? 0xffe066 : 0xd8a530 : (x + y) % 6 === 0 ? 0x6e6488 : 0x5c5276);
        else if (open) p.set(x, y, y > 30 ? 0xfff1a8 : checker(x, y) ? 0xffe9a0 : 0xfff7dc);
        else {
          const seam = (x - 3) % 5 === 0;
          p.set(x, y, seam ? 0x3a2418 : x % 5 === 1 ? 0x7a5236 : 0x5a3826);
        }
      }
    if (!open) {
      for (const y of [14, 28]) for (let x = 3; x <= 20; x++) p.set(x, y, 0x3a3f4c);
      p.rect(16, 21, 2, 2, 0xd8a530);
      p.set(16, 21, 0xffe066);
      if (gold) {
        // Janelinha com luz esverdeada (é a saída).
        p.rect(9, 6, 6, 4, 0x9dffb0);
        p.rect(10, 7, 4, 2, 0xe8fff0);
      }
    }
    p.outline(HINK);
    return p;
  };
  door(false, false).toTexture(scene, 'door', 3);
  door(true, false).toTexture(scene, 'door_exit', 3);
  door(true, true).toTexture(scene, 'door_open', 3);

  // Símbolos das plaquinhas das portas.
  const sym = (key: string, draw: (p: Px) => void) => {
    const p = new Px(11, 11);
    draw(p);
    p.outline(HINK);
    p.toTexture(scene, key, 3);
  };
  const moon = (c: number, c2: number) => (p: Px) => {
    for (let y = 0; y < 11; y++)
      for (let x = 0; x < 11; x++) {
        const a = (x - 5) ** 2 + (y - 5) ** 2 <= 20;
        const b = (x - 7.5) ** 2 + (y - 3.5) ** 2 <= 16;
        if (a && !b) p.set(x, y, x < 4 ? c2 : c);
      }
  };
  sym('sym_moon', moon(0xf4f0d0, 0xffffff));
  sym('sym_redmoon', moon(0xe04848, 0xff8a7a));
  sym('sym_sun', (p) => {
    p.disc(5, 5, 3, 0xffd36b);
    p.set(4, 4, 0xfff1a8);
    for (const [x, y] of [[5, 0], [5, 10], [0, 5], [10, 5], [1, 1], [9, 1], [1, 9], [9, 9]]) p.set(x, y, 0xffb347);
  });
  sym('sym_star', (p) => {
    const pts = [[5, 0], [5, 1], [4, 2], [5, 2], [6, 2], [0, 3], [1, 3], [2, 3], [3, 3], [4, 3], [5, 3], [6, 3], [7, 3], [8, 3], [9, 3], [10, 3], [2, 4], [3, 4], [4, 4], [5, 4], [6, 4], [7, 4], [8, 4], [3, 5], [4, 5], [5, 5], [6, 5], [7, 5], [3, 6], [4, 6], [6, 6], [7, 6], [2, 7], [3, 7], [7, 7], [8, 7], [2, 8], [8, 8]];
    for (const [x, y] of pts) p.set(x, y + 1, y < 4 ? 0xfff1a8 : 0xffd36b);
  });
  sym('sym_skull', (p) => {
    p.disc(5, 4, 3, 0xeee3c8);
    p.rect(3, 7, 5, 2, 0xeee3c8);
    p.set(4, 4, HINK);
    p.set(6, 4, HINK);
    p.set(5, 6, 0x8a7a66);
  });

  // Chave dourada.
  const key = new Px(18, 9);
  for (let y = 0; y < 9; y++) for (let x = 0; x < 7; x++) if ((x - 3) ** 2 + (y - 4) ** 2 <= 10 && (x - 3) ** 2 + (y - 4) ** 2 > 2) key.set(x, y, y < 4 ? 0xffe066 : 0xd8a530);
  key.rect(7, 3, 10, 2, 0xd8a530);
  key.rect(7, 3, 10, 1, 0xffe066);
  key.rect(13, 5, 2, 2, 0xd8a530);
  key.rect(16, 5, 1, 3, 0xd8a530);
  key.outline(HINK);
  key.toTexture(scene, 'key_item', 3);

  // Alavanca: base de pedra e haste com bola vermelha (desligada inclinada à esquerda).
  const lever = (on: boolean) => {
    const p = new Px(14, 16);
    p.rect(2, 12, 10, 4, 0x5c5276);
    p.rect(2, 12, 10, 1, 0x6e6488);
    for (let k = 0; k < 9; k++) p.set(7 + (on ? 1 : -1) * Math.floor(k / 2), 11 - k, 0x8a95a3);
    const tipX = 7 + (on ? 1 : -1) * 4;
    p.disc(tipX, 2, 2, on ? 0x58b947 : 0xe04848);
    p.set(tipX - 1, 1, 0xffffff);
    p.outline(HINK);
    return p;
  };
  lever(false).toTexture(scene, 'lever_off', 3);
  lever(true).toTexture(scene, 'lever_on', 3);

  // Velas: pequena (castiçal) e grande (candelabro de 3 velas). Quadro 0 apagada, 1-3 acesas.
  const flameAt = (p: Px, cx: number, top: number, f: number) => {
    const shapes = [[0, 1, 1, 2, 2, 2, 1], [1, 1, 2, 2, 2, 1], [0, 1, 1, 1, 2, 2, 1]];
    const sway = [[0, 0, 0, 0, 0, 0, 0], [1, 1, 0, 0, 0, 0], [-1, 0, 0, 0, 0, 0, 0]];
    const rows = shapes[f];
    rows.forEach((hw, i) => {
      for (let x = -hw; x <= hw; x++) {
        const inner = hw - Math.abs(x);
        const c = inner >= 2 ? 0xfff7d6 : inner >= 1 ? 0xffe066 : 0xff9f1c;
        p.set(cx + x + sway[f][i], top + i - rows.length + 1, c);
      }
    });
  };
  const candleFrames = (big: boolean): Px[] => {
    const out: Px[] = [];
    for (let f = 0; f < 4; f++) {
      const p = new Px(big ? 26 : 12, big ? 34 : 24);
      const stick = (cx: number, top: number, h: number) => {
        p.rect(cx - 1, top, 3, h, 0xf2e8d0);
        p.set(cx - 1, top, 0xffffff);
        p.rect(cx + 1, top + 1, 1, h - 1, 0xc8b89a);
        p.set(cx, top - 1, 0x3a2418);
        if (f > 0) flameAt(p, cx, top - 2, f - 1);
      };
      if (big) {
        p.rect(4, 30, 18, 3, 0xd8a530);
        p.rect(12, 18, 2, 12, 0xd8a530);
        p.rect(4, 17, 18, 2, 0xd8a530);
        p.rect(4, 15, 2, 2, 0xd8a530);
        p.rect(20, 15, 2, 2, 0xd8a530);
        p.rect(11, 14, 4, 2, 0xd8a530);
        stick(5, 9, 6);
        stick(21, 9, 6);
        stick(13, 6, 8);
      } else {
        p.rect(2, 20, 8, 3, 0xd8a530);
        p.rect(5, 18, 2, 2, 0xd8a530);
        stick(6, 10, 8);
      }
      p.outline(HINK);
      out.push(p);
    }
    return out;
  };
  sheetTexture(scene, 'candle', candleFrames(false), 3);
  sheetTexture(scene, 'candelabra', candleFrames(true), 3);
  for (const k of ['candle', 'candelabra'])
    if (!scene.anims.exists(`${k}_lit`))
      scene.anims.create({ key: `${k}_lit`, frames: [1, 2, 3, 2].map((frame) => ({ key: k, frame })), frameRate: 8, repeat: -1 });

  // Luz em degraus (anéis de alpha), para "apagar" a escuridão em volta de quem ilumina.
  if (scene.textures.exists('light_px')) scene.textures.remove('light_px');
  const lt = scene.textures.createCanvas('light_px', 128, 128)!;
  const lc = lt.getContext();
  for (const [r, a] of [[64, 0.25], [54, 0.5], [44, 0.75], [34, 1]] as const) {
    lc.fillStyle = `rgba(255,255,255,${a})`;
    lc.beginPath();
    lc.arc(64, 64, r, 0, Math.PI * 2);
    lc.fill();
  }
  lt.refresh();
}

/**
 * Interior do casarão (pixel 3×): papel de parede listrado com arabescos, lambris de madeira,
 * janelas em arco com lua e céu noturno, cortinas rasgadas, quadros com olhos e teias.
 */
export function makeHauntBackdrop(scene: Phaser.Scene, key: string, width: number, height: number): void {
  const S = 3;
  const lw = Math.ceil(width / S);
  const lh = Math.ceil(height / S);
  const px = new Px(lw, lh);
  const floor = Math.round(520 / S);
  // Papel de parede.
  for (let y = 0; y < lh; y++)
    for (let x = 0; x < lw; x++) {
      const stripe = Math.floor(x / 10) % 2;
      let c = stripe ? 0x2c1c3c : 0x34224a;
      if (stripe && (x % 10 === 5) && (y % 14 === 3 || y % 14 === 4)) c = 0x452e5e;
      if (!stripe && (x % 10 === 5) && y % 14 === 10) c = 0x3e2954;
      px.set(x, y, c);
    }
  // Sombra no alto (teto escuro).
  for (let y = 0; y < 22; y++) for (let x = 0; x < lw; x++) if (y < 12 || checker(x, y)) px.set(x, y, y < 6 ? 0x150c1e : 0x1e1229);
  // Lambris de madeira na parte de baixo.
  const wain = floor - 46;
  for (let y = wain; y < lh; y++)
    for (let x = 0; x < lw; x++) {
      let c = 0x3e2a22;
      if (y === wain) c = 0x6b4a3a;
      else if (y === wain + 1) c = 0x24160f;
      else if (x % 28 === 0 || x % 28 === 27) c = 0x2a1a12;
      else if ((y - wain) % 40 === 6 || (y - wain) % 40 === 36) c = 0x2a1a12;
      else if (x % 28 === 1) c = 0x54392c;
      px.set(x, y, c);
    }
  // Janelas em arco com lua.
  const r = rng(13);
  const windows = [Math.round(lw * 0.18), Math.round(lw * 0.5), Math.round(lw * 0.82)];
  windows.forEach((wx, i) => {
    const ww = 34;
    const wt = 34;
    const wb = wain - 10;
    for (let y = wt - 18; y <= wb; y++)
      for (let x = wx - ww / 2; x <= wx + ww / 2; x++) {
        const dx = x - wx;
        const arch = y >= wt || dx * dx + (y - wt) * (y - wt) <= (ww / 2) ** 2;
        if (!arch) continue;
        const frame = Math.abs(dx) >= ww / 2 - 2 || y >= wb - 1 || (y < wt && dx * dx + (y - wt) * (y - wt) >= (ww / 2 - 2) ** 2);
        const bar = Math.abs(dx) <= 0 || y === wt + 14;
        let c = frame || bar ? 0x24160f : y < wt + 6 ? 0x1c2a52 : 0x22346a;
        if (!frame && !bar && r() < 0.02) c = 0xcfd8ff;
        px.set(x, y, c);
      }
    if (i === 1) {
      // Lua cheia atrás do vidro do meio.
      px.disc(wx + 8, wt + 4, 5, 0xf4f0d0);
      px.set(wx + 6, wt + 3, 0xd8d0b0);
      px.set(wx + 10, wt + 6, 0xd8d0b0);
    }
    // Cortinas rasgadas.
    for (const side of [-1, 1])
      for (let y = wt - 20; y < wb + 4; y++) {
        const wdt = 5 + Math.round(Math.sin(y / 5) * 1.5) + (y > wb - 10 ? -2 : 0);
        for (let k = 0; k < wdt; k++) {
          const x = wx + side * (ww / 2 + 1) - side * k + side * 3;
          if (y > wb - 4 && (x + y) % 3 === 0) continue;
          px.set(x, y, k === 0 ? 0x4a1020 : k < 2 ? 0x8a2034 : 0x6e1a2a);
        }
      }
  });
  // Quadros com olhos (entre as janelas).
  for (const qx of [Math.round(lw * 0.34), Math.round(lw * 0.66)]) {
    const qy = 46;
    for (let y = qy - 14; y <= qy + 14; y++)
      for (let x = qx - 10; x <= qx + 10; x++) {
        const edge = Math.abs(x - qx) >= 9 || Math.abs(y - qy) >= 13;
        px.set(x, y, edge ? ((x + y) % 4 === 0 ? 0xffe066 : 0xd8a530) : 0x1a1426);
      }
    px.disc(qx, qy - 1, 6, 0x2e2440);
    px.set(qx - 2, qy - 2, 0xff5c5c);
    px.set(qx + 2, qy - 2, 0xff5c5c);
  }
  // Teias nos cantos de cima.
  for (const [cx, dir] of [[0, 1], [lw - 1, -1]] as const)
    for (let k = 0; k < 18; k++) {
      px.set(cx + dir * k, 22 + Math.round(k * 0.2), 0x8a7ad0);
      px.set(cx + dir * Math.round(k * 0.6), 22 + k, 0x8a7ad0);
    }
  // Vazio escuro embaixo (o chão do casarão é feito de plataformas; entre elas, o breu).
  for (let y = floor - 4; y < lh; y++) for (let x = 0; x < lw; x++) if (y > floor || checker(x, y)) px.set(x, y, y > floor + 6 ? 0x07040c : 0x120a1a);
  px.toTexture(scene, key, S);
}

/** Casarão do mapa-múndi (pixel 3×): torre, telhado torto e janelas acesas. */
export function makeMapMansion(scene: Phaser.Scene, key: string): void {
  const p = new Px(60, 52);
  // Corpo.
  p.rect(6, 22, 40, 28, 0x4a4060);
  for (let y = 22; y < 50; y += 5) for (let x = 6; x < 46; x++) if ((x + (y % 10 ? 4 : 0)) % 9 === 0) p.set(x, y, 0x2a2238);
  // Telhado torto.
  for (let y = 10; y < 22; y++) for (let x = 2 + (22 - y); x < 50 - (22 - y) + 2; x++) p.set(x, y, y % 3 === 0 ? 0x2a1a3a : 0x3a2650);
  // Torre.
  p.rect(42, 12, 12, 38, 0x544a6e);
  for (let y = 0; y < 12; y++) for (let x = 48 - Math.floor(y / 2); x <= 48 + Math.floor(y / 2); x++) p.set(x, y, 0x2a1a3a);
  // Janelas acesas.
  for (const [x, y] of [[11, 28], [21, 28], [31, 28], [11, 38], [31, 38], [46, 20], [46, 32]]) {
    p.rect(x, y, 5, 6, 0xd8ff8a);
    p.rect(x, y, 5, 1, 0xf4ffd0);
    p.set(x + 2, y + 2, 0x2a2238);
  }
  // Porta.
  p.rect(20, 40, 8, 10, 0x3a2418);
  p.set(26, 45, 0xd8a530);
  p.outline(HINK);
  p.toTexture(scene, key, 3);
}

// ------------------------------------------------------------------
// Chefes: explosão em pixel, orbe de energia e bola de teia
// ------------------------------------------------------------------

/** Explosão 8-bit em 6 quadros (pixel 3×): núcleo branco, anel amarelo, laranja e fumaça. */
export function makeBossFx(scene: Phaser.Scene): void {
  const frames: Px[] = [];
  const steps: Array<[number, number, number]> = [
    [2, 0, 0],
    [4, 2, 0],
    [6, 4, 2],
    [8, 6, 4],
    [9, 8, 7],
    [10, 10, 9],
  ];
  steps.forEach(([outer, mid, inner], f) => {
    const p = new Px(22, 22);
    const c = 11;
    for (let y = 0; y < 22; y++)
      for (let x = 0; x < 22; x++) {
        const d = Math.hypot(x - c + 0.5, y - c + 0.5);
        if (d > outer) continue;
        let col = f < 4 ? 0xff7a1a : 0x5c4a52;
        if (d <= mid) col = f < 4 ? 0xffd36b : 0x7e6a70;
        if (d <= inner) col = f < 3 ? 0xfff7dc : -1;
        if (f >= 4 && (x + y) % 2 === 0 && d > mid) col = -1;
        if (col !== -1) p.set(x, y, col);
      }
    if (f < 4) p.outline(0x1d1a2b);
    frames.push(p);
  });
  sheetTexture(scene, 'boom', frames, 3);
  if (!scene.anims.exists('boom')) scene.anims.create({ key: 'boom', frames: [0, 1, 2, 3, 4, 5].map((frame) => ({ key: 'boom', frame })), frameRate: 18 });

  // Orbe de energia (anéis em degrau).
  const orb = new Px(12, 12);
  orb.disc(6, 6, 5, 0x7fd8ff);
  orb.disc(6, 6, 3, 0xd8f4ff);
  orb.disc(5, 5, 1, 0xffffff);
  orb.outline(0x1d1a2b);
  orb.toTexture(scene, 'orb', 3);

  // Bola de teia (cuspe da Aranha-Rainha).
  const web = new Px(14, 14);
  web.disc(7, 7, 6, 0xeef6f8);
  for (let k = -6; k <= 6; k++) {
    web.paintIf(7 + k, 7, 0xb9c6cc);
    web.paintIf(7, 7 + k, 0xb9c6cc);
    web.paintIf(7 + k, 7 + k, 0xcfdbe0);
  }
  web.outline(0x1d1a2b);
  web.toTexture(scene, 'web_ball', 3);

  // Coroa da Rainha-Aranha.
  const crown = new Px(16, 10);
  crown.rect(1, 5, 14, 5, 0xd8a530);
  for (const x of [1, 7, 13]) crown.rect(x, 1, 2, 4, 0xd8a530), crown.set(x, 0, 0xffe066);
  crown.rect(1, 5, 14, 1, 0xffe066);
  crown.set(4, 7, 0xd42a3c);
  crown.set(11, 7, 0xd42a3c);
  crown.set(8, 7, 0x7fd8ff);
  crown.outline(0x1d1a2b);
  crown.toTexture(scene, 'queen_crown', 3);
}

// ------------------------------------------------------------------
// Onda gigante de lava (Fuga da Forja)
// ------------------------------------------------------------------

/**
 * Onda de lava em pixel art (pixel 3×, 4 quadros): corpo em faixas de calor, crista quente que
 * se enrola para a frente, veios de casca escura que correm e gotas espirrando da ponta.
 * A frente da onda é o lado direito do quadro.
 */
export function makeLavaWave(scene: Phaser.Scene): void {
  const WW = 112;
  const WH = 112;
  const frames: Px[] = [];
  const band = (d: number, x: number, y: number) => {
    if (d <= 0) return 0xfff1a8;
    if (d < 3) return 0xffd36b;
    if (d < 6) return checker(x, y) ? 0xffd36b : 0xff9a2a;
    if (d < 12) return 0xff9a2a;
    if (d < 16) return checker(x, y) ? 0xff9a2a : 0xe8501f;
    if (d < 30) return 0xe8501f;
    if (d < 34) return checker(x, y) ? 0xe8501f : 0xb8321a;
    return 0xb8321a;
  };
  for (let f = 0; f < 4; f++) {
    const p = new Px(WW, WH);
    const cx = 74;
    const cy = 36;
    const R = 24;
    // Corpo: sobe em curva suave da esquerda até o topo do tubo.
    const surf = (x: number) => {
      const t = Math.min(1, x / cx);
      const e = t * t * (3 - 2 * t);
      return Math.round(WH - 4 - e * (WH - 4 - (cy - R)) + Math.sin((x + f * 5) / 6) * 1.2);
    };
    for (let x = 0; x <= cx; x++) {
      const top = surf(x);
      for (let y = top; y < WH; y++) {
        let c = band(y - top, x, y);
        const vein = (x * 2 + y * 3 - f * 7 + 400) % 29;
        if (y - top > 10 && vein < 2) c = 0x7a1e16;
        p.set(x, y, c);
      }
    }
    // Face da onda abaixo do tubo (parede que cai até a lava), mais escura.
    for (let x = cx; x < cx + 10; x++)
      for (let y = cy + R - 4; y < WH; y++) {
        const d = x - cx;
        p.set(x, y, d < 2 ? 0xe8501f : checker(x, y) ? 0xb8321a : 0x7a1e16);
      }
    // Interior do tubo: sombra quente.
    for (let y = cy - R; y <= cy + R; y++)
      for (let x = cx - R; x <= cx + R; x++) {
        const dd = Math.hypot(x - cx, y - cy);
        if (dd < R - 6 && x > cx - 8) p.set(x, y, dd < R - 12 ? (checker(x, y) ? 0x2a0a08 : 0x4a1410) : 0x7a1e16);
      }
    // Lábio da crista: faixa grossa que contorna o tubo e enrola para dentro.
    for (let a = -110; a <= 170; a += 2) {
      const rad = (a * Math.PI) / 180;
      const r = R - Math.max(0, (a - 60) / 12);
      const thick = Math.round(a < 0 ? 8 : 8 - (a / 170) * 5);
      for (let k = 0; k < thick; k++) {
        const x = Math.round(cx + Math.cos(rad) * (r - k));
        const y = Math.round(cy + Math.sin(rad) * (r - k));
        p.set(x, y, band(k - 1, x, y));
      }
    }
    // Espuma de fogo e gotas espirrando da ponta (mudam a cada quadro).
    const sprayBase: Array<[number, number]> = [
      [cx + 22, cy - 20],
      [cx + 28, cy - 10],
      [cx + 16, cy - 28],
      [cx + 32, cy - 2],
      [cx + 10, cy - 32],
    ];
    sprayBase.forEach(([x, y], i) => {
      const ox = ((f + i) % 4) * 2;
      const oy = -((f * 3 + i * 2) % 6);
      p.set(x + ox, y + oy, i % 2 ? 0xfff1a8 : 0xffd36b);
      if (i < 3) p.set(x + ox + 1, y + oy, 0xff9a2a);
      if (i === 0) p.set(x + ox, y + oy + 1, 0xff9a2a);
    });
    p.outline(0x2a0a08);
    frames.push(p);
  }
  sheetTexture(scene, 'lava_wave', frames, 3);
  if (!scene.anims.exists('lava_wave'))
    scene.anims.create({ key: 'lava_wave', frames: [0, 1, 2, 3].map((frame) => ({ key: 'lava_wave', frame })), frameRate: 8, repeat: -1 });
}

// ------------------------------------------------------------------
// Fases de chave e porta (quebra-cabeças) e fases estilo desenho antigo
// ------------------------------------------------------------------

/**
 * Escada de madeira no estilo do resto, com as cores do mundo (madeira, corda e cipó vêm da paleta).
 * Cria `ladder_<id>` (emendável na vertical) e `ladder_top_<id>` uma vez só e devolve as chaves.
 */
export function makeLadder(scene: Phaser.Scene, pal: LadderPalette): { body: string; top: string } {
  const keys = { body: `ladder_${pal.id}`, top: `ladder_top_${pal.id}` };
  if (scene.textures.exists(keys.top)) return keys;
  // Escada de madeira no estilo do resto (contorno escuro grosso, madeira com luz e sombra,
  // amarrações de corda nas juntas). Tile 64x64 emendável na vertical + topo que passa da borda.
  const [W_HI, W_MID, W_LO, W_DEEP] = pal.wood;
  const [ROPE, ROPE_LO] = pal.rope;
  const [V_HI, V_MID, V_LO] = pal.vine;
  const INK = 0x1d1a2b;
  const ladder = (top: boolean): Px => {
    const p = new Px(32, 32);
    const y0 = top ? 3 : 0;
    // Montantes de galho: 5 px (luz, meio, sombra) e levemente tortos (emenda com y 0 e 31 retos).
    const bend = (x0: number, y: number) => (x0 === 3 ? (y >= 11 && y <= 20 ? 1 : 0) : y >= 3 && y <= 9 ? -1 : 0);
    for (const x0 of [3, 24]) {
      for (let y = y0; y < 32; y++) {
        const x = x0 + bend(x0, y);
        p.set(x, y, W_HI);
        p.set(x + 1, y, W_MID);
        p.set(x + 2, y, W_MID);
        p.set(x + 3, y, W_LO);
        p.set(x + 4, y, W_DEEP);
      }
      // nós e casca
      for (const ky of x0 === 3 ? [7, 25] : [14, 27]) if (ky >= y0 + 2) {
        const x = x0 + bend(x0, ky);
        p.set(x + 1, ky, W_LO);
        p.set(x + 2, ky, W_DEEP);
        p.set(x + 2, ky + 1, W_LO);
      }
      if (top) {
        p.set(x0, y0, -1);
        p.set(x0 + 4, y0, -1);
        p.rect(x0 + 1, y0, 3, 1, W_HI);
      }
    }
    // Travessas de tábua torta, com as pontas saindo para fora dos montantes.
    const rungs: Array<[number, number]> = top ? [[18, 1]] : [[5, 1], [21, -1]];
    for (const [ry, tilt] of rungs) {
      for (let x = 1; x <= 30; x++) {
        const dy = tilt > 0 ? (x > 16 ? 1 : 0) : x < 14 ? 1 : 0;
        const y = ry + dy;
        p.set(x, y, W_HI);
        p.set(x, y + 1, W_MID);
        p.set(x, y + 2, W_LO);
      }
      p.set(11, ry + 2, W_DEEP);
      p.set(20, ry + 1, W_LO);
      // amarração de corda nas juntas
      for (const x0 of [3, 24]) {
        const x = x0 + bend(x0, ry);
        p.rect(x + 1, ry - 1, 3, 1, ROPE);
        p.rect(x + 1, ry + 3, 3, 1, ROPE_LO);
        p.set(x, ry + 1, ROPE);
        p.set(x + 4, ry + 2, ROPE_LO);
      }
    }
    if (top) {
      p.rect(3, 8, 5, 2, ROPE);
      p.rect(24, 8, 5, 2, ROPE);
      p.rect(3, 9, 5, 1, ROPE_LO);
      p.rect(24, 9, 5, 1, ROPE_LO);
    }
    // Cipó grosso enrolado nos dois montantes, cheio de folhas. Período de 32 px: emenda sem
    // corte entre os tiles.
    const vine = (cx: number, phase: number, from: number) => {
      for (let y = from; y < 32; y++) {
        const t = ((y + phase) / 32) * Math.PI * 2;
        const vx = Math.round(cx + Math.sin(t) * 4);
        const front = Math.cos(t) > -0.35;
        if (!front && Math.abs(vx - cx) < 3) continue; // passa por trás do galho
        p.set(vx - 1, y, V_LO);
        p.set(vx, y, V_MID);
        p.set(vx + 1, y, V_MID);
        p.set(vx + 2, y, V_LO);
        if (front) p.set(vx, y, V_HI);
      }
    };
    const leaf = (x: number, y: number, dir: number) => {
      // folha de 4x3 com nervura
      p.set(x, y, V_MID);
      p.set(x + dir, y, V_MID);
      p.set(x + dir * 2, y, V_HI);
      p.set(x + dir * 3, y - 1, V_HI);
      p.set(x + dir, y - 1, V_HI);
      p.set(x + dir * 2, y - 1, V_HI);
      p.set(x + dir, y + 1, V_LO);
      p.set(x + dir * 2, y + 1, V_MID);
    };
    const from = top ? 10 : 0;
    vine(5, 0, from);
    vine(26, 16, from);
    for (let y = from + 2; y < 32; y += 5) {
      const t = (y / 32) * Math.PI * 2;
      const lx = Math.round(5 + Math.sin(t) * 4);
      leaf(lx + (y % 10 < 5 ? 2 : -1), y, y % 10 < 5 ? 1 : -1);
      const t2 = ((y + 16) / 32) * Math.PI * 2;
      const rx = Math.round(26 + Math.sin(t2) * 4);
      if (y % 10 >= 5) leaf(rx - 1, y + 2, -1);
      else leaf(rx + 2, y + 2, 1);
    }
    if (top) {
      leaf(2, 5, -1);
      leaf(29, 5, 1);
    }
    if (pal.flower !== undefined) {
      for (const [fx, fy] of top ? [[1, 13], [30, 24]] : [[1, 9], [30, 3], [0, 25], [29, 18]]) {
        p.set(fx, fy, pal.flower);
        p.set(fx, fy - 1, pal.flower);
        p.set(fx + 1, fy, pal.flower);
      }
    }
    p.outline(INK);
    return p;
  };
  ladder(false).toTexture(scene, keys.body, 2);
  ladder(true).toTexture(scene, keys.top, 2);
  return keys;
}

/** Pé de feijão mágico (segredo): dois caules enrolados com folhas grandes; emenda na vertical. */
export function makeBeanstalk(scene: Phaser.Scene): void {
  if (scene.textures.exists('beanstalk_top')) return;
  const INK = 0x1d1a2b;
  const HI = 0xa8ec6a;
  const MID = 0x5fb847;
  const LO = 0x2f7a33;
  const stalk = (top: boolean): Px => {
    const p = new Px(32, 32);
    const from = top ? 8 : 0;
    for (const phase of [0, 16]) {
      for (let y = from; y < 32; y++) {
        const t = ((y + phase) / 32) * Math.PI * 2;
        const x = Math.round(16 + Math.sin(t) * 6);
        const front = Math.cos(t) > 0;
        p.set(x - 2, y, LO);
        p.set(x - 1, y, MID);
        p.set(x, y, front ? HI : MID);
        p.set(x + 1, y, MID);
        p.set(x + 2, y, LO);
      }
    }
    // folhas grandes, alternando os lados
    const leaf = (x: number, y: number, dir: number) => {
      for (let i = 0; i < 7; i++) {
        const w = i < 2 ? 1 : i < 5 ? 2 : 1;
        for (let k = -w; k <= w; k++) p.set(x + dir * i, y + k - (i > 3 ? 1 : 0), k < 0 ? HI : k > 0 ? LO : MID);
      }
    };
    for (let y = from + 4; y < 32; y += 8) leaf(y % 16 < 8 ? 20 : 11, y, y % 16 < 8 ? 1 : -1);
    if (top) {
      // ponta enrolada
      for (const [x, y] of [[16, 7], [17, 6], [18, 5], [18, 4], [17, 3], [16, 3], [15, 4]]) {
        p.set(x, y, MID);
        p.set(x, y + 1, LO);
      }
      p.set(16, 4, HI);
    }
    p.outline(INK);
    return p;
  };
  stalk(false).toTexture(scene, 'beanstalk', 2);
  stalk(true).toTexture(scene, 'beanstalk_top', 2);
}

/**
 * Mão-francesa dos tablados flutuantes: uma diagonal de madeira em degraus (S=2, luz em cima /
 * à esquerda, contorno INK) numa caixa de `w`×`h` pixels de arte; o X são duas cópias, uma
 * espelhada (`flipX`). A altura é arredondada para múltiplos de 4. Devolve a chave
 * (`fplank_brace_<w>x<h>`), gerada uma vez por tamanho.
 */
export function makeFloatBrace(scene: Phaser.Scene, w: number, h: number): string {
  w = Math.max(6, Math.round(w));
  h = Math.max(8, Math.round(h / 4) * 4);
  const key = `fplank_brace_${w}x${h}`;
  if (scene.textures.exists(key)) return key;
  const LIGHT = 0xa8743f;
  const DARK = 0x7a4a26;
  const p = new Px(w, h);
  const steep = h > w;
  const n = Math.max(w, h);
  for (let i = 0; i <= n; i++) {
    const x = Math.round(1 + ((w - 4) * i) / n);
    const y = Math.round(1 + ((h - 4) * i) / n);
    if (steep) p.set(x, y, LIGHT), p.set(x + 1, y, DARK);
    else p.set(x, y, LIGHT), p.set(x, y + 1, DARK);
  }
  p.outline(0x1d1a2b);
  p.toTexture(scene, key, 2);
  return key;
}

/** Mistura de duas cores RGB (t = 0 → a, t = 1 → b). */
function mixRgb(a: number, b: number, t: number): number {
  const ch = (sh: number) => Math.round(((a >> sh) & 255) * (1 - t) + ((b >> sh) & 255) * t);
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
}

export function makePuzzleArt(scene: Phaser.Scene): void {
  const INK = 0x1d1a2b;

  // Mola: quadro 0 parada, 1 comprimida.
  const spring = (squash: boolean) => {
    const p = new Px(20, 16);
    p.rect(2, 13, 16, 3, 0x6c7385);
    p.rect(2, 13, 16, 1, 0x9aa3b5);
    const coils = squash ? [10, 8] : [11, 8, 5];
    coils.forEach((y) => p.rect(5, y, 10, 2, 0xd8a530));
    p.rect(3, squash ? 6 : 2, 14, 3, 0xe04848);
    p.rect(3, squash ? 6 : 2, 14, 1, 0xff8a7a);
    p.outline(INK);
    return p;
  };
  sheetTexture(scene, 'spring', [spring(false), spring(true)], 3);

  // Pedra do tilemap em 3 tons (luz em cima à esquerda) e multiplicador de tom para as peças desligadas.
  const STONE = [0x9aa6b0, 0x6e7a88, 0x4a5260] as const;
  const dim = (c: number, f: number) =>
    (Math.round(((c >> 16) & 255) * f) << 16) | (Math.round(((c >> 8) & 255) * f) << 8) | Math.round((c & 255) * f);

  // Blocos vermelho e azul: bloco de pedra com gema no centro. Desligado: só o "molde" — moldura
  // de pedra fina (tons × 0,6) e o engaste do losango na cor escura da gema, miolo transparente.
  const block = (gem: readonly [number, number, number], on: boolean) => {
    const p = new Px(32, 32);
    if (!on) {
      const [L, M, D] = STONE.map((c) => dim(c, 0.6));
      p.rect(1, 1, 30, 2, M);
      p.rect(1, 29, 30, 2, M);
      p.rect(1, 1, 2, 30, M);
      p.rect(29, 1, 2, 30, M);
      p.rect(1, 1, 30, 1, L);
      p.rect(1, 1, 1, 30, L);
      p.rect(1, 30, 30, 1, D);
      p.rect(30, 1, 1, 30, D);
      p.set(1, 30, M), p.set(30, 1, M);
      // Engaste vazado: anel do losango em 2 tons da gema escura (luz em cima à esquerda).
      const lift = mixRgb(gem[2], gem[1], 0.3);
      const cx = 15.5, cy = 15.5;
      for (let y = 0; y < 32; y++)
        for (let x = 0; x < 32; x++) {
          const d = Math.abs(x - cx) + Math.abs(y - cy);
          if (d <= 8 && d > 6) p.set(x, y, d > 7 && x + y < 31 ? lift : gem[2]);
        }
      p.outline(INK);
      return p;
    }
    const [L, M, D] = STONE;
    p.rect(1, 1, 30, 30, M);
    p.rect(1, 1, 30, 2, L);
    p.rect(1, 1, 2, 30, L);
    p.rect(1, 29, 30, 2, D);
    p.rect(29, 1, 2, 30, D);
    p.set(1, 30, M), p.set(2, 29, M), p.set(30, 1, M), p.set(29, 2, M);
    // Lascas e veios da pedra.
    for (const [x, y] of [[6, 7], [7, 7], [24, 6], [6, 23], [7, 24], [23, 25], [24, 25], [25, 24]]) p.set(x, y, D);
    for (const [x, y] of [[5, 6], [23, 5], [5, 22], [22, 24]]) p.set(x, y, L);
    // Engaste da gema (losango escuro) e a gema em 3 tons.
    const cx = 15.5, cy = 15.5;
    for (let y = 0; y < 32; y++)
      for (let x = 0; x < 32; x++) {
        const d = Math.abs(x - cx) + Math.abs(y - cy);
        if (d <= 8) p.set(x, y, D);
        if (d <= 6) p.set(x, y, x + y < 29 ? gem[0] : x + y > 33 ? gem[2] : gem[1]);
      }
    p.set(13, 12, 0xffffff), p.set(12, 13, gem[0]);
    p.outline(INK);
    return p;
  };
  for (const [name, gem] of [
    ['red', [0xff8a7a, 0xe04848, 0x8a2034]],
    ['blue', [0x8fd9ff, 0x2f86e0, 0x1c4f8a]],
  ] as const) {
    block(gem, true).toTexture(scene, `block_${name}`, 2);
    block(gem, false).toTexture(scene, `block_${name}_off`, 2);
  }

  // Alavanca de cor (vermelha / azul): base de pedra, haste de ferro e pomo na cor da gema.
  for (const [name, gem] of [
    ['red', [0xff8a7a, 0xe04848, 0x8a2034]],
    ['blue', [0x8fd9ff, 0x2f86e0, 0x1c4f8a]],
  ] as const) {
    const p = new Px(16, 16);
    p.rect(2, 12, 12, 4, STONE[1]);
    p.rect(2, 12, 12, 1, STONE[0]);
    p.rect(2, 12, 1, 4, STONE[0]);
    p.rect(2, 15, 12, 1, STONE[2]);
    p.rect(13, 13, 1, 3, STONE[2]);
    p.rect(6, 11, 4, 1, STONE[2]);
    const dir = name === 'red' ? -1 : 1;
    for (let k = 0; k < 9; k++) {
      const x = 8 + dir * Math.floor(k / 2);
      p.set(x, 11 - k, 0x8a95a3);
      p.set(x + 1, 11 - k, 0x5c6474);
    }
    const kx = 8 + dir * 4;
    p.disc(kx, 2, 2, gem[1]);
    p.set(kx + 1, 3, gem[2]), p.set(kx + 2, 2, gem[2]), p.set(kx, 4, gem[2]);
    p.set(kx - 1, 1, gem[0]), p.set(kx, 1, gem[0]), p.set(kx - 1, 2, gem[0]);
    p.set(kx - 1, 1, 0xffffff);
    p.outline(INK);
    p.toTexture(scene, `switch_${name}`, 3);
  }

  // Placa de pressão (solta / apertada): moldura de pedra com botão de latão e losango gravado.
  const BRASS = [0xffe066, 0xd8a530, 0x8a6a1a] as const;
  for (const [key, down] of [
    ['plate_up', false],
    ['plate_down', true],
  ] as const) {
    const p = new Px(28, 8);
    // Laje e bordas da moldura.
    p.rect(1, 5, 26, 1, STONE[1]);
    p.rect(1, 6, 26, 1, STONE[2]);
    for (const x0 of [1, 23]) {
      p.rect(x0, 3, 4, 3, STONE[1]);
      p.rect(x0, 3, 4, 1, STONE[0]);
      p.rect(x0, 3, 1, 3, STONE[0]);
      p.rect(x0 + 3, 4, 1, 2, STONE[2]);
    }
    if (!down) {
      p.rect(5, 1, 18, 4, BRASS[1]);
      p.rect(5, 1, 18, 1, BRASS[0]);
      p.rect(5, 1, 1, 3, BRASS[0]);
      p.rect(5, 4, 18, 1, BRASS[2]);
      p.rect(22, 2, 1, 3, BRASS[2]);
      p.set(13, 1, BRASS[2]), p.set(14, 1, BRASS[2]);
      p.rect(12, 2, 4, 1, BRASS[2]);
      p.set(13, 3, BRASS[2]), p.set(14, 3, BRASS[2]);
      p.set(13, 2, BRASS[0]);
    } else {
      // Afundado 2 px, no meio-tom (sem brilho em cima).
      p.rect(5, 3, 18, 2, BRASS[1]);
      p.rect(5, 4, 18, 1, BRASS[2]);
      p.rect(12, 3, 4, 1, BRASS[2]);
      p.set(13, 4, 0x6a5010), p.set(14, 4, 0x6a5010);
    }
    p.outline(INK);
    p.toTexture(scene, key, 2);
  }

  // Portão de ferro. `gate` é o corpo (tile 64x64 que se empilha): barras em 3 tons e uma só
  // travessa no meio. `gate_top` é a peça de cima: pontas de lança e a travessa do topo.
  const IRON = [0x9aa3b5, 0x6c7385, 0x4c5262] as const;
  const BARS = [3, 11, 19, 27];
  const bar = (p: Px, cx: number, y0: number) => {
    for (let y = y0; y < 32; y++) p.set(cx - 1, y, IRON[0]), p.set(cx, y, IRON[1]), p.set(cx + 1, y, IRON[2]);
  };
  const crossbar = (p: Px, y: number) => {
    p.rect(0, y, 32, 1, IRON[0]);
    p.rect(0, y + 1, 32, 1, IRON[1]);
    p.rect(0, y + 2, 32, 1, IRON[2]);
    for (const cx of BARS) p.set(cx, y + 1, IRON[0]), p.set(cx + 1, y + 2, 0x3a3f4c);
  };
  const gate = new Px(32, 32);
  for (const cx of BARS) bar(gate, cx, 0);
  crossbar(gate, 15);
  gate.outline(INK);
  gate.toTexture(scene, 'gate', 2);

  const gateTop = new Px(32, 32);
  for (const cx of BARS) {
    bar(gateTop, cx, 9);
    // Ponta de lança em losango.
    gateTop.set(cx, 3, IRON[0]);
    gateTop.set(cx - 1, 4, IRON[0]), gateTop.set(cx, 4, IRON[0]), gateTop.set(cx + 1, 4, IRON[1]);
    gateTop.set(cx - 2, 5, IRON[0]), gateTop.set(cx - 1, 5, IRON[1]), gateTop.set(cx, 5, IRON[1]), gateTop.set(cx + 1, 5, IRON[2]), gateTop.set(cx + 2, 5, IRON[2]);
    gateTop.set(cx - 1, 6, IRON[1]), gateTop.set(cx, 6, IRON[1]), gateTop.set(cx + 1, 6, IRON[2]);
    gateTop.set(cx, 7, IRON[2]);
    gateTop.set(cx - 1, 8, IRON[0]), gateTop.set(cx, 8, IRON[1]), gateTop.set(cx + 1, 8, IRON[2]);
  }
  crossbar(gateTop, 11);
  gateTop.outline(INK);
  gateTop.toTexture(scene, 'gate_top', 2);

  // Rolo de filme (item secreto que abre a fase em preto e branco).
  const reel = new Px(18, 18);
  reel.disc(9, 9, 8, 0x3a3f4c);
  reel.disc(9, 9, 6, 0x6c7385);
  for (const [x, y] of [[9, 5], [5, 9], [13, 9], [9, 13]]) reel.disc(x, y, 1, 0x1d1a2b);
  reel.disc(9, 9, 1, 0xd8d0c0);
  reel.rect(14, 14, 4, 3, 0x2a2a2a);
  reel.outline(INK);
  reel.toTexture(scene, 'film_reel', 3);

  // Urna do mausoléu (o que é preciso proteger).
  const urn = new Px(22, 28);
  for (let y = 4; y < 26; y++) {
    const w = Math.round(6 + Math.sin(((y - 4) / 22) * Math.PI) * 4);
    for (let x = 11 - w; x <= 11 + w; x++) urn.set(x, y, x < 11 - w + 3 ? 0xd8d0c0 : x > 11 + w - 3 ? 0x8a8478 : 0xb8b0a0);
  }
  urn.rect(6, 1, 10, 4, 0x8a8478);
  urn.rect(6, 1, 10, 1, 0xd8d0c0);
  urn.rect(4, 25, 14, 3, 0x6c6458);
  for (let x = 6; x < 17; x++) if (x % 3 === 0) urn.set(x, 14, 0xd8a530);
  urn.outline(INK);
  urn.toTexture(scene, 'urn', 3);

  // Brilho de presente (anel atrás dos presentes coloridos).
  const ring = new Px(24, 24);
  for (let y = 0; y < 24; y++)
    for (let x = 0; x < 24; x++) {
      const d = Math.hypot(x - 11.5, y - 11.5);
      if (d < 11 && d > 8) ring.set(x, y, checker(x, y) ? 0xfff1a8 : 0xffe066);
    }
  ring.toTexture(scene, 'gift_ring', 3);

  // Riscos de película antiga (filtro anos 1930).
  if (scene.textures.exists('film_grain')) scene.textures.remove('film_grain');
  const fg = scene.textures.createCanvas('film_grain', 256, 256)!;
  const c = fg.getContext();
  for (let i = 0; i < 1400; i++) {
    const v = Math.random() < 0.5 ? 0 : 255;
    c.fillStyle = `rgba(${v},${v},${v},${Math.random() * 0.35})`;
    c.fillRect(Math.floor(Math.random() * 256), Math.floor(Math.random() * 256), 2, 2);
  }
  fg.refresh();
}
