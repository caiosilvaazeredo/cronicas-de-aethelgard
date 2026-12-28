import type Phaser from 'phaser';
import { Px } from '../ui/pixelart';
// Enfeites de cenário em pixel art (contorno INK e luz de cima, como o resto do pacote).

const INK = 0x1d1a2b;

/** Barril de madeira com aros; `tnt` ganha faixa vermelha e pavio (o "barril com pavio" da mina). */
function barrel(scene: Phaser.Scene, key: string, tnt: boolean): void {
  if (scene.textures.exists(key)) return;
  const p = new Px(18, tnt ? 26 : 22);
  const y0 = tnt ? 5 : 1;
  for (let y = 0; y < 20; y++) {
    const bulge = y > 3 && y < 16 ? 1 : 0;
    const x = 2 - bulge;
    const w = 14 + bulge * 2;
    p.rect(x, y0 + y, w, 1, 0x9a6a36);
    p.rect(x, y0 + y, 2, 1, 0xb8844a);
    p.rect(x + w - 3, y0 + y, 3, 1, 0x6e4422);
  }
  for (const xx of [6, 10]) p.rect(xx, y0 + 1, 1, 18, 0x7a4c26);
  for (const yy of [2, 9, 16]) p.rect(1, y0 + yy, 16, 2, tnt && yy === 9 ? 0xc0392b : 0x5a5868);
  p.rect(3, y0, 12, 2, 0x6e4422);
  if (tnt) {
    p.rect(6, y0 + 9, 6, 2, 0xf4e4c0);
    p.rect(9, 1, 1, 4, 0x3a3028);
    p.set(10, 0, 0xffd36b);
    p.set(8, 0, 0xff8a3a);
  }
  p.outline(INK);
  p.toTexture(scene, key, 3);
}

/** Tronco morto: queimado (vulcão, com brasa nas rachaduras) ou de pântano (musgo pendurado).
 * Grade 45x66 em pixel 2 (mesmos 90x132): tronco que afina e entorta, galhos que afinam de 3 para 2 px,
 * raízes abertas e casca em 3 tons (luz em cima e à esquerda, sombra embaixo e à direita). */
function snag(scene: Phaser.Scene, key: string, burnt: boolean): void {
  if (scene.textures.exists(key)) return;
  const p = new Px(45, 66);
  const BARK = burnt ? 0x5a4040 : 0x6e5e48;
  const BARK_L = burnt ? 0x7a5a52 : 0x8e7c5e;
  const BARK_D = burnt ? 0x3a2828 : 0x4a3e30;
  const MASK = 0x010101;
  // Tronco: afina para cima com uma curva leve.
  for (let y = 14; y < 62; y++) {
    const t = (y - 14) / 47;
    const w = Math.round(4 + t * 5);
    const bend = Math.round(Math.sin(t * 3.2) * 1.5);
    p.rect(21 - Math.floor(w / 2) + bend, y, w, 1, MASK);
  }
  // Traço grosso por uma linha quebrada, afinando de w0 para w1.
  const line = (pts: Array<[number, number]>, w0: number, w1: number) => {
    const seg: number[] = [];
    let tot = 0;
    for (let i = 1; i < pts.length; i++) {
      const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      seg.push(d);
      tot += d;
    }
    let acc = 0;
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1];
      const [bx, by] = pts[i];
      const n = Math.ceil(seg[i - 1]);
      for (let k = 0; k <= n; k++) {
        const f = k / n;
        const w = Math.round(w0 + (w1 - w0) * ((acc + seg[i - 1] * f) / tot));
        const x = Math.round(ax + (bx - ax) * f);
        const y = Math.round(ay + (by - ay) * f);
        p.rect(x - Math.floor(w / 2), y - Math.floor(w / 2), w, w, MASK);
      }
      acc += seg[i - 1];
    }
  };
  // Raízes.
  line([[18, 56], [13, 60], [8, 63]], 4, 2);
  line([[25, 56], [30, 60], [36, 63]], 4, 2);
  line([[21, 58], [22, 63]], 4, 3);
  p.rect(9, 62, 29, 2, MASK);
  // Galhos tortos.
  line([[23, 36], [29, 33], [33, 27], [38, 24]], 3, 2);
  line([[33, 28], [37, 30], [40, 29]], 2, 2);
  line([[19, 30], [14, 27], [11, 21], [6, 18]], 3, 2);
  line([[12, 23], [9, 24], [5, 24]], 2, 2);
  line([[21, 20], [26, 14], [27, 9], [30, 5]], 3, 2);
  line([[20, 16], [17, 10], [18, 4]], 2, 2);
  line([[26, 13], [31, 11]], 2, 2);
  // Tons pela vizinhança da máscara.
  const tones: Array<[number, number, number]> = [];
  for (let y = 0; y < p.h; y++)
    for (let x = 0; x < p.w; x++) {
      if (p.get(x, y) !== MASK) continue;
      const left = p.get(x - 1, y) === -1;
      const up = p.get(x, y - 1) === -1;
      const right = p.get(x + 1, y) === -1;
      const down = p.get(x, y + 1) === -1;
      const right2 = p.get(x + 2, y) === -1;
      tones.push([x, y, left || (up && !right) ? BARK_L : right || down || (right2 && y > 40) ? BARK_D : BARK]);
    }
  for (const [x, y, c] of tones) p.set(x, y, c);
  // Veios da casca.
  for (const [x, y, n] of [[21, 24, 4], [22, 34, 5], [21, 44, 4], [23, 48, 4]] as const) p.rect(x, y, 1, n, BARK_D);
  if (burnt) {
    for (const [x, y] of [[22, 36], [23, 49], [19, 26], [30, 32]] as const) p.set(x, y, 0xff8a3a);
    p.set(22, 35, 0xffd36b);
    p.set(21, 45, 0xffd36b);
  } else {
    const MOSS = 0x8a9a7a;
    const MOSS_D = 0x6a7a5a;
    for (const [x, y, n] of [[33, 28, 5], [36, 30, 4], [12, 24, 6], [8, 24, 4], [27, 16, 4], [18, 40, 3]] as const) {
      p.rect(x, y, 1, n, MOSS);
      p.set(x, y + n, MOSS_D);
    }
    p.rect(17, 50, 4, 1, MOSS);
    p.rect(17, 51, 4, 1, MOSS_D);
    p.rect(12, 59, 4, 1, MOSS);
  }
  p.outline(INK);
  p.toTexture(scene, key, 2);
}

/** Baú de ouro fechado (enfeite de tesouro). */
function chest(scene: Phaser.Scene): void {
  if (scene.textures.exists('prop_chest')) return;
  const p = new Px(20, 16);
  p.rect(1, 6, 18, 9, 0x8a5a2a);
  p.rect(1, 2, 18, 5, 0x9a6a36);
  p.rect(2, 1, 16, 1, 0xb8844a);
  p.rect(1, 6, 18, 1, 0x5a3416);
  for (const x of [3, 15]) p.rect(x, 1, 2, 14, 0xb08a30);
  p.rect(8, 5, 4, 4, 0xd8b040);
  p.set(9, 7, INK);
  p.rect(2, 2, 3, 1, 0xffe08a);
  p.outline(INK);
  p.toTexture(scene, 'prop_chest', 3);
}

/** Trono de pedra com almofada vermelha e um crânio de enfeite. */
function throne(scene: Phaser.Scene): void {
  if (scene.textures.exists('prop_throne')) return;
  const p = new Px(28, 40);
  const ST = 0x7a6a60;
  const ST_L = 0x9a8a7c;
  const ST_D = 0x54483f;
  p.rect(4, 2, 20, 26, ST);
  p.rect(4, 2, 2, 26, ST_L);
  p.rect(22, 2, 2, 26, ST_D);
  for (const x of [4, 12, 20]) p.rect(x, 0, 4, 3, ST_L);
  p.rect(8, 6, 12, 18, 0x8a2424);
  p.rect(8, 6, 12, 2, 0xb03a3a);
  p.rect(1, 22, 26, 6, ST);
  p.rect(1, 22, 26, 1, ST_L);
  p.rect(2, 28, 24, 12, ST_D);
  p.rect(4, 30, 20, 2, ST);
  p.disc(14, 4, 2, 0xe8e0c8);
  p.set(13, 4, INK);
  p.set(15, 4, INK);
  p.rect(6, 24, 16, 3, 0xb03a3a);
  p.outline(INK);
  p.toTexture(scene, 'prop_throne', 3);
}

/** Cria (uma vez) as texturas dos enfeites. */
export function makeProps(scene: Phaser.Scene): void {
  barrel(scene, 'prop_barrel', false);
  barrel(scene, 'prop_barrel_tnt', true);
  snag(scene, 'prop_snag_burnt', true);
  snag(scene, 'prop_snag_swamp', false);
  chest(scene);
  throne(scene);
}

/**
 * Combinações da Oficina (item 12): asinha do inimigo voador (`combo_wing`, aponta para a esquerda;
 * a do outro lado é espelhada), e o baú em duas partes (`chest_base`, `chest_lid`) para a tampa
 * subir ao abrir. Mesmas cores do `prop_chest`; o fundo do baú aberto mostra o interior escuro.
 */
export function makeComboArt(scene: Phaser.Scene): void {
  if (!scene.textures.exists('combo_wing')) {
    const p = new Px(12, 9);
    const W0 = 0xf4f0e6;
    const W1 = 0xc8c0d8;
    p.rect(6, 1, 5, 2, W0);
    p.rect(3, 2, 8, 2, W0);
    p.rect(1, 4, 10, 2, W0);
    p.rect(2, 6, 4, 1, W1);
    p.rect(6, 6, 4, 1, W0);
    for (const x of [2, 5, 8]) p.set(x, 5, W1);
    p.rect(9, 1, 2, 5, 0xffffff);
    p.outline(INK);
    p.toTexture(scene, 'combo_wing', 3);
  }
  if (!scene.textures.exists('chest_base')) {
    const p = new Px(20, 10);
    p.rect(1, 0, 18, 9, 0x8a5a2a);
    p.rect(2, 0, 16, 2, 0x2a1810);
    p.rect(1, 2, 18, 1, 0x5a3416);
    for (const x of [3, 15]) p.rect(x, 0, 2, 9, 0xb08a30);
    p.rect(8, 2, 4, 3, 0xd8b040);
    p.set(9, 3, INK);
    p.outline(INK);
    p.toTexture(scene, 'chest_base', 3);
  }
  if (!scene.textures.exists('chest_lid')) {
    const p = new Px(20, 7);
    p.rect(1, 1, 18, 5, 0x9a6a36);
    p.rect(2, 0, 16, 1, 0xb8844a);
    for (const x of [3, 15]) p.rect(x, 0, 2, 6, 0xb08a30);
    p.rect(8, 4, 4, 2, 0xd8b040);
    p.rect(2, 1, 3, 1, 0xffe08a);
    p.outline(INK);
    p.toTexture(scene, 'chest_lid', 3);
  }
}
