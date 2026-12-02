import Phaser from 'phaser';
import { Px } from '../ui/pixelart';
import { recolorSheet } from './sheets';
// Arte da Maré (separada de sea.ts: o resto só baixa com as fases).

/**
 * Tilesets da Maré, feitos trocando as cores do tileset de grama: madeira de navio (convés
 * claro, casco escuro) e areia de praia.
 */
export function makeSeaTiles(scene: Phaser.Scene): void {
  recolorSheet(scene, 'tilemap', 'tiles_ship', 64, 64, {
    0x9bb94e: 0xb07a40,
    0x80ac5e: 0x8a5a2a,
    0xb8b958: 0xd09a5a,
    0x618559: 0x6a4020,
    0x669d9d: 0x7a4a22,
    0x506a69: 0x5a3416,
    0x354f59: 0x3a2210,
    0x3c7662: 0x4a2a14,
    0x8cc3c4: 0xa0703a,
    0xc6f0db: 0xc89a6a,
  });
  recolorSheet(scene, 'tilemap', 'tiles_sand', 64, 64, {
    0x9bb94e: 0xe8d090,
    0x80ac5e: 0xd8b870,
    0xb8b958: 0xf4e4b0,
    0x618559: 0xb89a58,
  });
}

const INK = 0x1d1a2b;

/** Desenhos do mar (pixel art em código). */
export function makeSeaArt(scene: Phaser.Scene): void {
  if (scene.textures.exists('cannon')) return;
  // Canhão de ferro numa carreta de madeira (olhando para a direita).
  const c = new Px(28, 18);
  c.rect(4, 3, 20, 8, 0x3a3a48);
  c.rect(4, 3, 20, 2, 0x6a6a7a);
  c.rect(22, 2, 4, 10, 0x2a2a34);
  c.rect(1, 5, 4, 4, 0x2a2a34);
  c.rect(3, 11, 18, 4, 0x8a5a2a);
  c.disc(7, 15, 3, 0x5a3a1a);
  c.disc(18, 15, 3, 0x5a3a1a);
  c.set(7, 15, 0xd8a530);
  c.set(18, 15, 0xd8a530);
  c.outline(INK);
  c.toTexture(scene, 'cannon', 3);
  const ball = new Px(8, 8);
  ball.disc(4, 4, 3, 0x2a2a34);
  ball.rect(2, 2, 2, 1, 0x8a8a9a);
  ball.outline(INK);
  ball.toTexture(scene, 'cannonball', 3);
  // Água-viva: sino lilás translúcido e tentáculos (2 quadros: contrai e solta).
  const jelly = (k: number) => {
    const j = new Px(18, 22);
    for (let y = 0; y < 9; y++) {
      const half = Math.round(Math.sqrt(Math.max(0, 64 - (8 - y) * (8 - y))) * (k ? 0.85 : 1));
      for (let x = 9 - half; x <= 8 + half; x++) j.set(x, y + 1, y < 3 ? 0xf0c8ff : 0xc890f0);
    }
    j.rect(5, 3, 2, 2, 0xffffff);
    for (const tx of [4, 7, 10, 13]) for (let y = 10; y < 20 - k * 3; y++) j.set(tx + ((y + tx + k) % 4 < 2 ? 0 : 1), y, 0xa070d0);
    j.outline(INK);
    return j;
  };
  const sheet = [jelly(0), jelly(1)];
  const cv = document.createElement('canvas');
  cv.width = 18 * 3 * 2;
  cv.height = 22 * 3;
  const ctx = cv.getContext('2d')!;
  sheet.forEach((f, i) => f.draw(ctx, i * 18 * 3, 0, 3));
  scene.textures.addSpriteSheet('jelly', cv as unknown as HTMLImageElement, { frameWidth: 54, frameHeight: 66 });
  scene.anims.create({ key: 'jelly', frames: scene.anims.generateFrameNumbers('jelly', { start: 0, end: 1 }), frameRate: 3, repeat: -1 });
  // Coral de fogo: galhos laranja com pontas brancas.
  const coral = new Px(20, 16);
  const branch = (x: number, top: number) => {
    for (let y = top; y < 16; y++) coral.set(x + (y % 3 === 0 ? 1 : 0), y, 0xff6a3a);
    coral.set(x, top, 0xfff7dc);
  };
  [[3, 4], [6, 1], [9, 6], [12, 2], [15, 5], [17, 8]].forEach(([x, t]) => branch(x, t));
  coral.rect(1, 13, 18, 3, 0xd84a2a);
  coral.outline(INK);
  coral.toTexture(scene, 'coral', 3);
  // Caixote de madeira.
  const crate = new Px(21, 14);
  crate.rect(0, 0, 21, 14, 0xb87a3a);
  crate.rect(0, 0, 21, 2, 0xd89a5a);
  for (const x of [0, 10, 20]) crate.rect(x, 0, 1, 14, 0x7a4a1a);
  crate.rect(0, 13, 21, 1, 0x7a4a1a);
  for (let i = 0; i < 10; i++) crate.set(i, Math.round(i * 1.3), 0x7a4a1a);
  crate.outline(INK);
  crate.toTexture(scene, 'crate', 3);
  // Bloco de basalto (boia na lava) e laje de obsidiana (afunda).
  const bas = new Px(21, 14);
  bas.rect(0, 0, 21, 14, 0x4a3a3a);
  bas.rect(0, 0, 21, 2, 0x7a5a4a);
  for (const [x, y] of [[4, 5], [12, 8], [17, 4]]) bas.rect(x, y, 2, 2, 0x2a1e1e);
  bas.rect(0, 12, 21, 2, 0xd84a2a);
  bas.outline(INK);
  bas.toTexture(scene, 'basalt', 3);
  const obs = new Px(21, 5);
  obs.rect(0, 0, 21, 5, 0x2a2a38);
  obs.rect(0, 0, 21, 1, 0x6a5aa0);
  obs.set(6, 2, 0x9a7aff);
  obs.set(15, 3, 0x9a7aff);
  obs.outline(INK);
  obs.toTexture(scene, 'obsidian_plank', 3);
  // Fio de teia esticado (ponte que se rompe).
  const wp = new Px(21, 5);
  for (let x = 0; x < 21; x++) {
    wp.set(x, 1 + (x % 7 === 3 ? 1 : 0), 0xe8e8f0);
    wp.set(x, 3, 0xc8c8d8);
    if (x % 4 === 0) wp.rect(x, 1, 1, 3, 0xffffff);
  }
  wp.outline(INK);
  wp.toTexture(scene, 'web_plank', 3);
  // Tábua solta.
  const plank = new Px(21, 5);
  plank.rect(0, 0, 21, 5, 0x9a6a3a);
  plank.rect(0, 0, 21, 1, 0xc89a6a);
  plank.set(4, 2, 0x5a3a1a);
  plank.set(16, 2, 0x5a3a1a);
  plank.outline(INK);
  plank.toTexture(scene, 'plank', 3);
}
