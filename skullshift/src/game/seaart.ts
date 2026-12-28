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
  // Coral de fogo: 3 colônias de galhos de 2 px (luz à esquerda, sombra à direita), pontas claras e
  // base de rocha em 3 tons. Grade 30x24 em pixel 2 (mesmos 60x48); contorno só por fora do conjunto.
  const coral = new Px(30, 24);
  const CO_L = 0xff9a6a;
  const CO = 0xe05a3a;
  const CO_D = 0xa03a2a;
  const TIP = 0xfff7dc;
  const RK_L = 0x8a7a70;
  const RK = 0x6a5a54;
  const RK_D = 0x4a3e3a;
  const MASK = 0x010101;
  const stem = (x: number, y0: number, y1: number) => coral.rect(x, y1, 2, y0 - y1 + 1, MASK);
  const diag = (x: number, y: number, dx: number, n: number) => {
    for (let k = 0; k < n; k++) coral.rect(x + dx * k, y - k, 2, 2, MASK);
  };
  stem(5, 18, 12);
  diag(5, 12, -1, 3);
  stem(2, 10, 5);
  diag(6, 13, 1, 2);
  stem(7, 12, 8);
  stem(14, 18, 11);
  diag(14, 11, -1, 3);
  stem(11, 9, 2);
  diag(15, 11, 1, 3);
  stem(17, 9, 4);
  coral.rect(9, 6, 2, 2, MASK);
  coral.rect(19, 7, 2, 2, MASK);
  stem(23, 18, 10);
  diag(23, 10, 1, 3);
  stem(25, 8, 4);
  diag(22, 14, -1, 2);
  stem(21, 13, 11);
  const tones: Array<[number, number, number]> = [];
  for (let y = 0; y < coral.h; y++)
    for (let x = 0; x < coral.w; x++) {
      if (coral.get(x, y) !== MASK) continue;
      const left = coral.get(x - 1, y) === -1;
      const right = coral.get(x + 1, y) === -1;
      tones.push([x, y, left && !right ? CO_L : right && !left && y >= 12 ? CO_D : CO]);
    }
  for (const [x, y, c] of tones) coral.set(x, y, c);
  for (let y = 0; y < coral.h; y++)
    for (let x = 0; x < coral.w; x++) if (coral.get(x, y) === CO && coral.get(x, y + 1) === -1 && coral.get(x + 1, y) !== -1) coral.set(x, y, CO_D);
  for (const [x, y] of [[2, 5], [7, 8], [11, 2], [17, 4], [25, 4], [21, 11]]) coral.rect(x, y, 2, 1, TIP);
  coral.set(9, 6, TIP);
  coral.rect(3, 19, 23, 1, RK_L);
  coral.rect(2, 20, 26, 2, RK);
  coral.rect(1, 21, 2, 1, RK);
  coral.rect(4, 22, 22, 1, RK_D);
  coral.rect(26, 20, 2, 2, RK_D);
  coral.set(2, 21, RK_D);
  coral.rect(8, 20, 3, 1, RK_L);
  coral.rect(17, 20, 2, 1, RK_L);
  coral.set(13, 21, RK_D);
  coral.set(21, 21, RK_D);
  coral.outline(INK);
  coral.toTexture(scene, 'coral', 2);
  // Caixote de madeira: moldura de tábuas em 3 tons, travessa em X e pregos, com 1 px de margem
  // para o contorno fechar nas 4 bordas (mesmo tamanho 63x42).
  const crate = new Px(21, 14);
  const CR_L = 0xd89a5a;
  const CR = 0xb87a3a;
  const CR_M = 0x9a6230;
  const CR_D = 0x7a4a1a;
  crate.rect(1, 1, 19, 12, CR);
  crate.rect(1, 1, 19, 1, CR_L);
  crate.rect(1, 1, 1, 12, CR_L);
  crate.rect(19, 2, 1, 11, CR_D);
  crate.rect(1, 12, 19, 1, CR_D);
  // Painel recuado (mais escuro) com a sombra da moldura no alto e à esquerda.
  crate.rect(4, 4, 13, 6, CR_M);
  crate.rect(4, 4, 13, 1, CR_D);
  crate.rect(4, 4, 1, 6, CR_D);
  // Travessa em X (tábua de 2 px, luz no fio de cima).
  for (let i = 0; i < 13; i++) {
    const y = 4 + Math.round((i * 5) / 12);
    const y2 = 9 - Math.round((i * 5) / 12);
    crate.set(4 + i, y, CR_L);
    crate.set(4 + i, y + 1, CR);
    crate.set(4 + i, y2 - 1, CR_L);
    crate.set(4 + i, y2, CR);
  }
  // Juntas das tábuas da moldura e pregos com sombra.
  crate.rect(10, 2, 1, 2, CR_D);
  crate.rect(10, 10, 1, 2, CR_D);
  for (const [x, y] of [[2, 2], [17, 2], [2, 10], [17, 10]]) {
    crate.set(x, y, 0xc4beca);
    crate.set(x + 1, y + 1, 0x6a6a7a);
  }
  crate.outline(INK);
  crate.toTexture(scene, 'crate', 3);
  // Bloco de basalto (boia na lava): rocha em 3 tons com fendas em brasa de 2 tons. Margem de 1 px.
  const bas = new Px(21, 14);
  const BA_L = 0x7a5a4a;
  const BA = 0x4a3a3a;
  const BA_M = 0x3a2c2c;
  const BA_D = 0x2a1e1e;
  bas.rect(1, 1, 19, 12, BA);
  bas.rect(2, 1, 17, 1, BA_L);
  bas.rect(1, 2, 1, 9, BA_L);
  bas.rect(2, 2, 6, 1, BA_L);
  bas.rect(19, 2, 1, 10, BA_D);
  bas.rect(2, 11, 17, 2, BA_M);
  bas.rect(1, 12, 19, 1, BA_D);
  // Facetas: blocos de luz e sombra que dão volume à pedra.
  bas.rect(12, 3, 4, 2, 0x5a4642);
  bas.rect(5, 7, 3, 2, BA_M);
  // Fendas em brasa (zigue-zague: borda vermelha, miolo laranja).
  const crack = (pts: Array<[number, number]>) => {
    pts.forEach(([x, y], i) => bas.set(x, y, i % 2 ? 0xd84a2a : 0xff8a3a));
  };
  crack([[4, 3], [5, 4], [5, 5], [6, 6]]);
  crack([[11, 6], [12, 7], [13, 7], [14, 8], [14, 9], [15, 10]]);
  crack([[17, 4], [16, 5]]);
  // Brilho da lava por baixo, em pontos (não uma faixa reta).
  for (const x of [3, 4, 8, 12, 13, 17]) bas.set(x, 12, x % 2 ? 0xd84a2a : 0xff8a3a);
  bas.outline(INK);
  bas.toTexture(scene, 'basalt', 3);
  // Laje de obsidiana (afunda): vidro escuro em 3 tons com reflexo lilás. Margem de 1 px.
  const obs = new Px(21, 5);
  obs.rect(1, 1, 19, 3, 0x3a3a52);
  obs.rect(1, 1, 19, 1, 0x6a5aa0);
  obs.rect(1, 3, 19, 1, 0x2a2a38);
  obs.rect(19, 1, 1, 3, 0x2a2a38);
  obs.rect(3, 1, 3, 1, 0x9a8ad0);
  obs.set(7, 2, 0x9a7aff);
  obs.set(15, 2, 0x9a7aff);
  obs.set(16, 1, 0x9a8ad0);
  obs.outline(INK);
  obs.toTexture(scene, 'obsidian_plank', 3);
  // Fio de teia esticado (ponte que se rompe): dois cordões com travessas e nós em gota, na família
  // do web_px (0x9fc6cc) e contorno azul-escuro (teia não tem contorno preto no Tiny Swords).
  const WEB_L = 0xd6e6ea;
  const WEB = 0x9fbcc4;
  const WEB_D = 0x5f7f8a;
  const wp = new Px(23, 8);
  for (let x = 1; x < 22; x++) {
    const sag = x > 5 && x < 17 ? 1 : 0;
    wp.set(x, 2 + sag, WEB_L);
    wp.set(x, 5 + sag, WEB);
    if (x % 5 === 1) wp.rect(x, 3 + sag, 1, 2, WEB_D);
  }
  // Nós em gota (2x2) nas emendas, com 1 px de brilho.
  for (const x of [6, 16]) {
    wp.rect(x, 2, 2, 2, WEB);
    wp.set(x, 2, 0xffffff);
    wp.set(x + 1, 3, WEB_D);
  }
  wp.outline(0x2a3a44);
  wp.toTexture(scene, 'web_plank', 3);
  // Tábua solta (afunda): madeira do kit em 3 tons, veio, rachadura com borda clara e pregos soltos.
  const WD_L = 0xc8945a;
  const WD = 0xa8743f;
  const WD_D = 0x7a4a26;
  const plank = new Px(23, 7);
  plank.rect(1, 1, 21, 5, WD);
  plank.rect(1, 1, 21, 1, WD_L);
  plank.rect(1, 5, 21, 1, WD_D);
  plank.rect(21, 2, 1, 3, WD_D);
  for (const [x, w] of [[3, 4], [15, 5]]) plank.rect(x, 3, w, 1, 0x8e5e32);
  // Rachadura: corte escuro com borda clara de 1 px acima (lê como corte, não como risco).
  for (const [x, y] of [[9, 2], [10, 3], [11, 3], [12, 4], [13, 4]]) {
    plank.set(x, y, 0x4a2a14);
    plank.set(x, y - 1, WD_L);
  }
  for (const x of [3, 19]) {
    plank.set(x, 2, 0xc4beca);
    plank.set(x, 3, 0x6a6a7a);
  }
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
