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
  // Fio de teia esticado (ponte que se rompe): dois cordões grossos com nós, contorno escuro.
  const wp = new Px(23, 8);
  for (let x = 1; x < 22; x++) {
    const sag = x > 5 && x < 17 ? 1 : 0;
    wp.set(x, 2 + sag, 0xf4f4fa);
    wp.set(x, 5 + sag, 0xd0d0e0);
    if (x % 5 === 1) wp.rect(x, 2 + sag, 1, 4, 0xffffff);
  }
  wp.outline(INK);
  wp.toTexture(scene, 'web_plank', 3);
  // Tábua solta (afunda): madeira clara e lisa, com uma rachadura no meio e pregos soltos.
  const plank = new Px(23, 7);
  plank.rect(1, 1, 21, 5, 0xd8b078);
  plank.rect(1, 1, 21, 1, 0xf0d098);
  plank.rect(1, 5, 21, 1, 0xa87a48);
  for (const [x, y] of [[9, 2], [10, 3], [11, 3], [12, 4], [13, 4], [11, 2]]) plank.set(x, y, 0x5a3a1a);
  plank.set(3, 3, 0x6a6a7a);
  plank.set(19, 3, 0x6a6a7a);
  plank.outline(INK);
  plank.toTexture(scene, 'plank', 3);
}

/**
 * Navio em pixel art (mesmo contorno e luz do Tiny Swords): tábuas do convés, costado em fiadas,
 * verga/cesto, vela enfunada com caveira e bandeira. Usado pela fase do convés e pelos mastros.
 */
export function makeShipArt(scene: Phaser.Scene): void {
  if (scene.textures.exists('ship_sail')) return;
  // Convés: tábuas claras com juntas e pregos (64x16 na tela).
  const d = new Px(32, 8);
  d.rect(0, 0, 32, 8, 0xc08a4a);
  d.rect(0, 0, 32, 1, 0xdcae6c);
  d.rect(0, 6, 32, 2, 0x8a5a2a);
  for (const x of [9, 21]) d.rect(x, 1, 1, 5, 0x7a4a22);
  for (const x of [3, 15, 27]) d.set(x, 3, 0x4a3a2a);
  d.toTexture(scene, 'ship_deck', 2);
  // Costado: fiadas de tábua com emendas desencontradas (64x32 na tela, repete).
  const h = new Px(32, 16);
  for (let r = 0; r < 4; r++) {
    const y = r * 4;
    h.rect(0, y, 32, 4, r % 2 ? 0x7a4a22 : 0x8a5a2a);
    h.rect(0, y, 32, 1, r % 2 ? 0x8a5a2a : 0xa0703a);
    h.rect(0, y + 3, 32, 1, 0x4a2a14);
    const j = (r * 11) % 32;
    h.rect(j, y, 1, 3, 0x4a2a14);
  }
  h.toTexture(scene, 'ship_hull', 2);
  // Verga / plataforma de madeira (64x16): tronco roliço com amarras de corda.
  const b = new Px(32, 8);
  b.rect(0, 1, 32, 6, 0x8a5a2a);
  b.rect(0, 1, 32, 2, 0xa0703a);
  b.rect(0, 6, 32, 1, 0x5a3416);
  for (const x of [5, 26]) b.rect(x, 0, 2, 8, 0xd8c08a);
  b.toTexture(scene, 'ship_beam', 2);
  // Escotilha redonda (vidro azul com aro de latão).
  const p = new Px(12, 12);
  p.disc(6, 6, 5, 0xd8a530);
  p.disc(6, 6, 3, 0x2a5a8a);
  p.set(5, 4, 0x9fd8ff);
  p.outline(INK);
  p.toTexture(scene, 'ship_port', 2);
  // Vela enfunada: mais larga no meio, barra de baixo curva, sombra nos lados e costuras.
  const SW = 72;
  const SH = 84;
  const v = new Px(SW + 2, SH + 2);
  const cx = SW / 2;
  for (let y = 0; y < SH; y++) {
    const half = Math.round(32 + 4 * Math.sin((Math.PI * y) / SH));
    for (let dx = -half; dx < half; dx++) {
      const x = cx + dx;
      const bottom = SH - 2 - Math.round(7 * (1 - (dx / half) ** 2));
      if (y > bottom) continue;
      let c = 0xf4ead0;
      if (dx < -half + 6) c = 0xe2d4b0;
      if (dx > half - 8) c = 0xd2c29a;
      if (y % 14 === 13) c = 0xdccfaa;
      if (dx === -12 || dx === 12) c = 0xe6d8b6;
      v.set(x + 1, y + 1, c);
    }
  }
  // Caveira no meio da vela.
  const my = Math.round(SH * 0.46);
  v.disc(cx + 1, my, 10, 0x2a2a3a);
  v.disc(cx + 1, my - 1, 6, 0xf4ead0);
  v.rect(cx - 2, my + 4, 7, 3, 0xf4ead0);
  v.rect(cx - 2, my - 2, 2, 2, 0x2a2a3a);
  v.rect(cx + 3, my - 2, 2, 2, 0x2a2a3a);
  v.outline(INK);
  v.toTexture(scene, 'ship_sail', 3);
  // Cesto de gávea.
  const n = new Px(26, 12);
  n.rect(0, 0, 26, 3, 0xa0703a);
  n.rect(1, 3, 24, 9, 0x8a5a2a);
  for (const x of [4, 9, 14, 19]) n.rect(x, 3, 1, 9, 0x5a3416);
  n.outline(INK);
  n.toTexture(scene, 'ship_nest', 2);
  // Bandeira pirata.
  const f = new Px(16, 11);
  f.rect(0, 0, 16, 11, 0x1d1a2b);
  f.rect(15, 0, 1, 11, 0x2a2a3a);
  f.disc(8, 4, 3, 0xf4ead0);
  f.rect(6, 7, 5, 2, 0xf4ead0);
  f.set(7, 4, 0x1d1a2b);
  f.set(9, 4, 0x1d1a2b);
  f.toTexture(scene, 'ship_flag', 3);
}
