import type Phaser from 'phaser';
import { Px, rng } from '../../ui/pixelart';

/** Arte dos cenários do voo: tudo em pixel 3×, desenhado uma vez só. */
const S = 3;
const INK = 0x1d1a2b;

const once = (s: Phaser.Scene, key: string, draw: () => Px): string => {
  if (!s.textures.exists(key)) draw().toTexture(s, key, S);
  return key;
};

/** Altura da coluna do raio (px de tela). */
export const BOLT_TOP = 96;
const BOLT_ROWS = 176;

/** Chuva, coluna de aviso e raio. */
export function makeStormArt(s: Phaser.Scene): void {
  // Um pingo por partícula seria ralo com 28 vivas: cada uma leva um punhado.
  once(s, 'fly_rain', () => {
    const p = new Px(40, 60);
    for (const [x, y, n] of [[8, 0, 8], [30, 9, 6], [18, 24, 9], [36, 34, 7], [6, 42, 6], [25, 50, 8]]) {
      for (let k = 0; k < n; k++) p.set(x - Math.floor(k / 3), y + k, k > n - 4 ? 0xe4f2ff : 0x9fbfe6);
    }
    return p;
  });
  // Aviso: bordas tracejadas e a placa "!" no alto.
  once(s, 'fly_boltwarn', () => {
    const p = new Px(22, BOLT_ROWS);
    for (let y = 18; y < BOLT_ROWS; y++) if (y % 8 < 5) (p.set(1, y, 0xbfe9ff), p.set(20, y, 0xbfe9ff));
    for (let y = 0; y < 14; y++) {
      const h = Math.floor(y / 2);
      p.rect(10 - h, 1 + y, 2 + h * 2, 1, y > 11 ? 0xe0a020 : 0xffd84a);
    }
    p.rect(10, 5, 2, 5, INK);
    p.rect(10, 11, 2, 2, INK);
    p.outline(INK);
    return p;
  });
  // Miolo do aviso: enche de cima para baixo até a hora do raio.
  once(s, 'fly_boltfill', () => {
    const p = new Px(18, BOLT_ROWS);
    p.rect(0, 0, 18, BOLT_ROWS, 0xbfe9ff);
    return p;
  });
  for (const [k, seed] of [[0, 5], [1, 23]]) {
    once(s, `fly_bolt${k}`, () => {
      const p = new Px(34, BOLT_ROWS);
      const r = rng(seed);
      // Traço em zigue-zague: desce inclinado e volta num degrau curto, afinando até a ponta.
      const path: Array<[number, number]> = [];
      const line = (x0: number, y0: number, x1: number, y1: number) => {
        const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
        for (let i = 0; i <= n; i++) path.push([x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n]);
      };
      let x = 17;
      let y = 0;
      let side = seed % 2 ? 1 : -1;
      const twigs: Array<[number, number, number]> = [];
      while (y < BOLT_ROWS - 4) {
        const ny = Math.min(BOLT_ROWS - 3, y + 16 + Math.floor(r() * 14));
        const nx = 16 + side * (5 + Math.floor(r() * 5));
        line(x, y, nx, ny);
        if (ny > BOLT_ROWS - 6) break;
        if (r() < 0.55) twigs.push([nx, ny, side]);
        line(nx, ny, nx - side * 6, ny - 2);
        x = nx - side * 6;
        y = ny - 2;
        side = -side;
      }
      const w = (yy: number) => (yy > BOLT_ROWS - 24 ? 1 : yy > BOLT_ROWS * 0.55 ? 2 : 3);
      for (const [tx, ty, d] of twigs) for (let i = 0; i < 8; i++) p.rect(Math.round(tx + d * i * 0.6), ty + i, i < 4 ? 2 : 1, 1, 0x9fd0ff);
      for (const [px, py] of path) p.rect(Math.round(px) - 1, Math.round(py), w(py) + 2, 1, 0x7fb8ff);
      for (const [px, py] of path) p.rect(Math.round(px), Math.round(py), w(py), 1, 0xffffff);
      p.outline(INK);
      return p;
    });
  }
}

/** Sol grande com halo em degrau e um céu de estrelas (ladrilho). */
export function makeDuskArt(s: Phaser.Scene): void {
  once(s, 'fly_sun', () => {
    const p = new Px(61, 61);
    p.disc(30, 30, 30, 0xff8a5a);
    p.disc(30, 30, 28, 0xffb45a);
    p.disc(28, 28, 24, 0xffce6e);
    p.disc(25, 24, 15, 0xffe59a);
    // Faixas finas de nuvem na metade de baixo.
    for (const [y, x, n] of [[38, 4, 30], [39, 8, 40], [46, 22, 32], [47, 14, 34], [53, 18, 20]]) for (let i = 0; i < n; i++) p.paintIf(x + i, y, 0xff9a5e);
    return p;
  });
  once(s, 'fly_sunhalo', () => {
    const p = new Px(97, 97);
    p.disc(48, 48, 48, 0xffc27a);
    return p;
  });
  for (const k of [0, 1]) once(s, `fly_stars${k}`, () => {
    const p = new Px(214, 150);
    const r = rng(77 + k * 13);
    for (let i = 0; i < 26; i++) {
      const x = 3 + Math.floor(r() * 208);
      const y = 3 + Math.floor(r() * 144);
      const c = r() < 0.3 ? 0xbfd8ff : 0xfff7dc;
      p.set(x, y, c);
      if (i % 6 === 0) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) p.set(x + dx, y + dy, 0xa8a4c8);
    }
    return p;
  });
}

/** Corrente de vento: faixa clara de borda ondulada e a seta (aponta para cima). */
const WIND_ROWS = 230;
export function makeWindArt(s: Phaser.Scene): void {
  once(s, 'fly_windband', () => {
    const p = new Px(107, WIND_ROWS);
    for (let y = 0; y < WIND_ROWS; y++) {
      const o = Math.round(2 + 2 * Math.sin((y / WIND_ROWS) * Math.PI * 10));
      p.rect(o, y, 107 - 2 * o, 1, 0xdff6ff);
    }
    return p;
  });
  once(s, 'fly_windarrow', () => {
    const p = new Px(19, 20);
    for (let k = 0; k < 2; k++) for (let i = 0; i < 8; i++) {
      const y = 1 + i + k * 8;
      for (const x of [9 - i, 9 + i]) {
        p.rect(x, y, 1, 3, 0xffffff);
        p.set(x, y + 2, 0xa8dcf4);
      }
    }
    p.outline(0x3f86b8);
    return p;
  });
}

/** Tamanho do palácio na tela (px). */
export const PALACE_W = 150 * S;
/** Palácio voador do reino inimigo, nas cores da noite, e 4 grupos de janelas acesas (camadas). */
export function makePalaceArt(s: Phaser.Scene, enemy: 'bat' | 'bee'): void {
  if (s.textures.exists(`fly_palace_${enemy}`)) return;
  const bee = enemy === 'bee';
  const [ST, SD, SL] = bee ? [0x775e5c, 0x584454, 0x9a7d66] : [0x5c5294, 0x443a76, 0x786cb0];
  const [RF, RD, RL] = bee ? [0xa07438, 0x704e38, 0xc4984c] : [0x3a3064, 0x2a2350, 0x54478a];
  const LINE = 0x1f1a38;
  const HOT = bee ? 0xffc04a : 0xff4a5a;
  const CORE = bee ? 0xfff2a0 : 0xffc0b0;
  const W = 150;
  const H = 126;
  const p = new Px(W, H);
  const lit = [0, 1, 2, 3].map(() => new Px(W, H));

  // Rocha em gota, com lóbulos.
  for (let y = 76; y < 120; y++) {
    const t = (y - 76) / 44;
    const half = Math.round(68 * (1 - t) ** 0.85 + (y > 82 ? 3 * Math.sin(y * 0.9) + 2 * Math.sin(y * 0.37) : 0));
    for (let dx = -half; dx < half; dx++) {
      p.set(75 + dx, y, y < 80 || dx < -half + 4 ? SL : dx > half * 0.3 || t > 0.62 ? SD : ST);
    }
  }
  // Lascas da rocha: riscos curtos e irregulares com um fio de luz em cima.
  const r = rng(31);
  for (let i = 0; i < 26; i++) {
    const x = 20 + Math.floor(r() * 100);
    const y = 83 + Math.floor(r() * 26);
    const n = 4 + Math.floor(r() * 6);
    for (let k = 0; k < n; k++) if (p.get(x + k, y) === ST && p.get(x + k, y + 2) !== -1) (p.set(x + k, y, SL), p.set(x + k, y + 1, SD), k > 1 && k < n - 1 && p.set(x + k, y + 2, SD));
  }
  p.rect(5, 73, 140, 4, bee ? 0x7a7a4a : 0x4a6a70);
  p.rect(5, 73, 90, 1, bee ? 0xa09a58 : 0x648a88);
  for (let x = 8; x < 142; x += 7) p.rect(x, 77, 3, 1 + (x % 3), bee ? 0x5c5c40 : 0x38525e);
  // Pedras soltas.
  for (const [x, y, n] of [[20, 106, 6], [118, 110, 7], [100, 120, 4]]) (p.rect(x, y, n, n - 1, ST), p.rect(x + n - 2, y + 1, 2, n - 2, SD), p.set(x, y, SL));

  /** Janela: escura no desenho base e acesa na camada do grupo. */
  const win = (g: number, x: number, y: number, w: number, h: number) => {
    const paint = (q: Px, edge: number, mid: number) => {
      for (let j = 0; j < h; j++) {
        // Abelha: sextavada; morcego: ogiva.
        const cut = bee ? Math.max(0, Math.floor(w / 3) - Math.min(j, h - 1 - j)) : Math.max(0, Math.floor(w / 2) - j - (w > 3 ? 0 : 1));
        for (let i = cut; i < w - cut; i++) q.set(x + i, y + j, i === cut || j === h - 1 ? edge : mid);
      }
    };
    paint(p, LINE, LINE);
    paint(lit[g], HOT, CORE);
  };
  const roof = (cx: number, base: number, w: number) => {
    if (bee) {
      // Colmeia: domo em gomos.
      const h = Math.round(w * 0.95);
      for (let k = 0; k < h; k++) {
        const half = Math.round((w / 2 + 1) * Math.sqrt(1 - (k / h) ** 2)) - (k % 4 === 3 ? 1 : 0);
        for (let dx = -half; dx < half; dx++) p.set(cx + dx, base - k, k % 4 === 3 ? RD : dx > half * 0.35 ? RD : dx < -half * 0.45 ? RL : RF);
      }
      p.rect(cx - 1, base - h - 2, 2, 3, RD);
    } else {
      // Agulha alta com beiral em ponta de asa.
      const h = Math.round(w * 1.5);
      for (let k = 0; k < h; k++) {
        const half = Math.max(1, Math.round((w / 2 + 2) * (1 - k / h) ** 1.25));
        for (let dx = -half; dx < half; dx++) p.set(cx + dx, base - k, dx > half * 0.2 ? RD : dx < -half * 0.5 ? RL : RF);
      }
      const o = Math.round(w / 2) + 2;
      for (const d of [-1, 1]) for (let k = 0; k < 5; k++) p.rect(cx + d * (o + (k > 2 ? 1 : 0)) - (d < 0 ? 0 : 1), base - 2 - k + 3, 2, 1, RF);
    }
  };
  const tower = (cx: number, top: number, w: number) => {
    const x = cx - w / 2;
    p.rect(x, top, w, 73 - top, ST);
    p.rect(x, top, 2, 73 - top, SL);
    p.rect(x + Math.ceil(w * 0.62), top, w - Math.ceil(w * 0.62), 73 - top, SD);
    for (let y = top + 6; y < 72; y += 7) (p.rect(x + 3 + ((y * 3) % 4), y, 3, 1, SD), p.set(x + w - 3, y + 3, LINE));
    p.rect(x - 1, top, w + 2, 2, SL);
    p.rect(x - 1, top + 2, w + 2, 1, SD);
    roof(cx, top - 1, w);
  };
  tower(44, 42, 16);
  tower(108, 38, 16);
  tower(76, 34, 28);
  // Muralha.
  p.rect(16, 58, 120, 15, ST);
  for (let x = 16; x < 136; x += 8) (p.rect(x, 54, 5, 4, ST), p.rect(x, 54, 5, 1, SL), p.rect(x + 4, 55, 1, 3, SD));
  p.rect(16, 58, 120, 1, SL);
  p.rect(16, 71, 120, 2, SD);
  for (let y = 62; y < 71; y += 4) for (let x = 20 + (y % 8); x < 132; x += 12) p.rect(x, y, 4, 1, SD);
  tower(20, 50, 14);
  tower(132, 48, 14);
  // Portão e estandartes na cor do reino.
  for (let y = 0; y < 13; y++) {
    const c = Math.max(0, 3 - y);
    p.rect(68 + c, 60 + y, 16 - 2 * c, 1, LINE);
    if (y > 1) lit[2].rect(70 + c, 60 + y, 12 - 2 * c, 1, y > 9 ? HOT : y < 4 ? HOT : CORE);
  }
  for (let x = 72; x < 82; x += 3) for (let y = 62; y < 73; y++) if (lit[2].get(x, y) !== -1) lit[2].set(x, y, LINE);
  for (const x of [56, 91]) {
    p.rect(x, 59, 6, 9, bee ? 0xc88a2a : 0x8a2a4a);
    p.rect(x + 4, 59, 2, 9, bee ? 0x94602a : 0x651f40);
    p.rect(x, 68, 2, 2, bee ? 0xc88a2a : 0x8a2a4a);
    p.rect(x + 4, 68, 2, 2, bee ? 0x94602a : 0x651f40);
  }
  win(0, 18, 55, 4, 6);
  win(0, 130, 53, 4, 6);
  win(1, 41, 45, 5, 7);
  win(1, 105, 41, 5, 7);
  for (const x of [30, 41, 105, 116]) win(2, x, 62, 4, 5);
  win(3, 71, 39, 9, 11);
  win(3, 65, 43, 3, 5);
  win(3, 84, 43, 3, 5);
  p.outline(LINE);
  p.toTexture(s, `fly_palace_${enemy}`, S);
  lit.forEach((q, i) => q.toTexture(s, `fly_palace_${enemy}_w${i}`, S));
}

/** Quadros da sombra do Diabrete. */
export const SHADE_FRAMES = 4;
/**
 * Sombra do Diabrete: a silhueta do próprio sprite, dobrada com o contorno arredondado (Scale2x) para o
 * pixel não ficar maior que o do resto da tela. Dois tons e o olho aceso.
 */
export function makeShadeArt(s: Phaser.Scene): void {
  if (s.textures.exists('fly_shade0')) return;
  const src = s.textures.get('imp_idle');
  const names = src.getFrameNames();
  for (let f = 0; f < SHADE_FRAMES; f++) {
    const fr = src.get(names[Math.floor((f * names.length) / SHADE_FRAMES)]);
    const w = fr.cutWidth;
    const h = fr.cutHeight;
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const g = cv.getContext('2d', { willReadFrequently: true })!;
    g.drawImage(fr.source.image as CanvasImageSource, fr.cutX, fr.cutY, w, h, 0, 0, w, h);
    const d = g.getImageData(0, 0, w, h).data;
    // A sombra no chão do sprite é translúcida: fica de fora.
    const on = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 200;
    const p = new Px(w * 2, h * 2);
    const fill = (x: number, y: number) => {
      const i = (y * w + x) * 4;
      return on(x, y) && d[i] > 215 && d[i + 1] > 190 && d[i + 2] < 110 ? 0xffd36b : 0x6a2418;
    };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const e = on(x, y);
      const [a, b, c, z] = [on(x, y - 1), on(x + 1, y), on(x - 1, y), on(x, y + 1)];
      const q = [c === a && c !== z && a !== b ? a : e, a === b && a !== c && b !== z ? b : e, z === c && z !== b && c !== a ? c : e, b === z && b !== a && z !== c ? z : e];
      q.forEach((v, k) => v && p.set(x * 2 + (k & 1), y * 2 + (k >> 1), fill(x, y)));
    }
    // Luz de cima: fio claro na borda.
    for (let y = p.h - 1; y > 1; y--) for (let x = 0; x < p.w; x++) if (p.get(x, y) === 0x6a2418 && (p.get(x, y - 2) === -1)) p.set(x, y, 0x8c3622);
    p.toTexture(s, `fly_shade${f}`, 2);
  }
}
