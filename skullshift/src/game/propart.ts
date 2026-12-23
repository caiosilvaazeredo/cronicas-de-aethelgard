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

/** Tronco morto: queimado (vulcão, com brasa nas rachaduras) ou de pântano (musgo pendurado). */
function snag(scene: Phaser.Scene, key: string, burnt: boolean): void {
  if (scene.textures.exists(key)) return;
  const p = new Px(30, 44);
  const BARK = burnt ? 0x3a2a2a : 0x5e5040;
  const BARK_L = burnt ? 0x584040 : 0x7e6c52;
  const BARK_D = burnt ? 0x241818 : 0x40362a;
  // Tronco afinando para cima, com raízes.
  for (let y = 10; y < 44; y++) {
    const w = 4 + Math.round(((y - 10) / 34) * 4) + (y > 40 ? 4 : 0);
    const x = 15 - Math.floor(w / 2);
    p.rect(x, y, w, 1, BARK);
    p.set(x, y, BARK_L);
    p.set(x + w - 1, y, BARK_D);
  }
  // Galhos tortos.
  const branch = (x: number, y: number, dx: number, n: number) => {
    for (let k = 0; k < n; k++) p.rect(x + dx * k, y - Math.floor(k / 2), 2, 2, BARK);
  };
  branch(17, 20, 1, 9);
  branch(12, 16, -1, 8);
  branch(16, 12, 1, 5);
  p.rect(14, 3, 2, 8, BARK);
  p.rect(13, 1, 2, 3, BARK);
  if (burnt) {
    for (const [x, y] of [[14, 28], [15, 29], [15, 30], [13, 36], [14, 37], [16, 22]] as const) p.set(x, y, y % 2 ? 0xff8a3a : 0xffd36b);
  } else {
    for (const [x, y, n] of [[22, 16, 6], [26, 13, 5], [8, 12, 7], [5, 9, 4]] as const) p.rect(x, y, 1, n, 0x7a9a5a);
    p.rect(12, 30, 2, 3, 0x7a9a5a);
  }
  p.outline(INK);
  p.toTexture(scene, key, 3);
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
