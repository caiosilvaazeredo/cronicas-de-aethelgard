import Phaser from 'phaser';
import { recolorSheet } from './sheets';
import { Px } from '../ui/pixelart';
// Arte do bosque/minas/pradaria (separada de field.ts: o resto só baixa com as fases).

/** Arte do bosque e da mina (pixel art em código). */
export function makeFieldArt(scene: Phaser.Scene): void {
  if (scene.textures.exists('mushroom')) return;
  const INK = 0x1d1a2b;
  // Cogumelo-mola na família do cogumelo da torre dos gnomos (Tiny Swords): chapéu fofo de borda
  // ondulada em 3 tons, pintas arredondadas creme com sombra, aba escura e haste que alarga no pé.
  const CAP_L = 0xe05a48;
  const CAP = 0xc0392b;
  const CAP_D = 0x8a2424;
  const ST_L = 0xf0e0c0;
  const ST_D = 0xc8b088;
  const m = new Px(22, 18);
  for (let y = 1; y < 10; y++) {
    const dy = (9.5 - y) / 9;
    const half = Math.round(10 * Math.sqrt(Math.max(0, 1 - dy * dy)));
    for (let x = 11 - half; x <= 10 + half; x++) {
      const lx = x - 10.5;
      let c = CAP;
      if (lx + (y - 5) * 1.3 < -6) c = CAP_L;
      else if (lx * 0.55 + (y - 5) > 3) c = CAP_D;
      m.set(x, y, c);
    }
  }
  // Borda ondulada: três lóbulos pendurados embaixo do chapéu.
  for (const [x0, x1] of [[2, 5], [9, 12], [16, 19]]) m.rect(x0, 10, x1 - x0 + 1, 1, CAP_D);
  // Pintas arredondadas (oval 4x3 sem cantos; uma menor 2x2), com sombra embaixo à direita.
  for (const [x, y] of [[5, 4], [13, 2], [15, 6], [8, 7]]) {
    m.rect(x + 1, y, 2, 1, 0xf4e4c0);
    m.rect(x, y + 1, 4, 1, 0xf4e4c0);
    m.rect(x + 1, y + 2, 2, 1, 0xd8c8a0);
    m.set(x + 3, y + 1, 0xd8c8a0);
  }
  m.rect(2, 7, 2, 2, 0xf4e4c0);
  m.set(3, 8, 0xd8c8a0);
  m.rect(18, 4, 2, 2, 0xf4e4c0);
  m.set(19, 5, 0xd8c8a0);
  // Brilho no alto-esquerdo do chapéu.
  m.rect(7, 1, 3, 1, 0xf08a70);
  m.set(5, 2, 0xf08a70);
  // Haste creme: sombra sob o chapéu e no lado direito, pé alargado.
  m.rect(8, 10, 6, 6, ST_L);
  m.rect(7, 14, 8, 1, ST_L);
  m.rect(6, 15, 10, 2, ST_L);
  m.rect(8, 10, 6, 1, ST_D);
  m.rect(12, 11, 2, 4, ST_D);
  m.rect(13, 14, 2, 1, ST_D);
  m.rect(13, 15, 3, 2, ST_D);
  m.rect(6, 16, 10, 1, ST_D);
  m.set(9, 12, 0xfff4dc);
  m.outline(INK);
  m.toTexture(scene, 'mushroom', 3);
  // Tora rolando (vista de lado: anéis do tronco).
  const lg = new Px(18, 18);
  lg.disc(9, 9, 8, 0x8a5a2a);
  lg.disc(9, 9, 6, 0xc89a5a);
  lg.disc(9, 9, 4, 0xa0703a);
  lg.disc(9, 9, 2, 0xc89a5a);
  lg.outline(INK);
  lg.toTexture(scene, 'log_roll', 3);
  // Tora boiando (plataforma no rio): tronco redondo, casca escura com sulcos e o corte da ponta
  // mostrando os anéis (bem diferente da tábua clara e rachada, que afunda).
  const lf = new Px(23, 12);
  lf.rect(3, 1, 17, 10, 0x6a4020);
  lf.disc(3, 6, 5, 0x6a4020);
  lf.rect(3, 2, 17, 2, 0x9a6232);
  lf.rect(3, 9, 17, 1, 0x4a2a14);
  for (const [x, y] of [[5, 5], [9, 7], [13, 4], [16, 7], [7, 3]]) lf.rect(x, y, 3, 1, 0x4a2a14);
  lf.disc(19, 6, 5, 0xc89a5a);
  lf.disc(19, 6, 3, 0xa0703a);
  lf.disc(19, 6, 1, 0xd8b070);
  lf.outline(INK);
  lf.toTexture(scene, 'log_float', 3);
  // Meteoro (rocha em brasa com rastro).
  // Cai reto: a rocha embaixo e a cauda de fogo para cima.
  const met = new Px(17, 22);
  for (let y = 1; y < 13; y++) {
    const w = Math.max(1, Math.round((y / 12) * 5));
    met.rect(8 - w, y, w * 2 + 1, 1, y < 5 ? 0xffe066 : y < 9 ? 0xff9a2a : 0xe8502a);
  }
  met.disc(8, 15, 5, 0x4a2a2a);
  met.disc(8, 15, 3, 0xd84a2a);
  met.disc(7, 14, 1, 0xffe066);
  met.outline(INK);
  met.toTexture(scene, 'meteor', 3);
  // Nuvem de brasa (se desfaz ao pisar): três pufes em 3 tons de brasa, luz no alto-esquerdo e
  // linha de sombra na base (paleta do chão de nuvem de brasa). S=2: 64x20 na tela (era 63x21).
  const cp = new Px(32, 10);
  const puffs: Array<[number, number, number]> = [
    [8, 5, 3],
    [16, 5, 4],
    [24, 5, 3],
  ];
  for (const [cx, cy, r] of puffs) cp.disc(cx, cy, r, 0xffc8a8);
  cp.rect(6, 5, 21, 4, 0xffc8a8);
  cp.rect(0, 9, 32, 1, -1);
  for (const [cx, cy, r] of puffs)
    for (let y = cy - r; y < cy; y++)
      for (let x = cx - r; x < cx; x++) {
        const dx = x - (cx - 1);
        const dy = y - (cy - 1);
        if (dx * dx + dy * dy <= (r - 1.5) * (r - 1.5)) cp.paintIf(x, y, 0xfff0e4);
      }
  for (let x = 0; x < 32; x++) {
    cp.paintIf(x, 7, 0xf0906a);
    cp.paintIf(x, 8, 0xc0503a);
  }
  // Recorte dos pufes na sombra (arco curto sob cada pufe de cima).
  for (const x of [11, 12, 20, 21]) cp.paintIf(x, 6, 0xf0906a);
  cp.outline(INK);
  cp.toTexture(scene, 'cloud_plank', 2);
  // Vitória-régia (afunda ao pisar, na lagoa).
  // Folha redonda vista de lado (elipse com o corte em V), não uma tábua verde.
  const lily = new Px(21, 7);
  const rows: Array<[number, number, number]> = [
    [5, 15, 0x8ad86a],
    [2, 18, 0x6cc04a],
    [1, 19, 0x5aa83a],
    [0, 20, 0x5aa83a],
    [1, 19, 0x4a9030],
    [3, 17, 0x2f6a2a],
    [6, 14, 0x24502a],
  ];
  rows.forEach(([x0, x1, c], y) => lily.rect(x0, y, x1 - x0 + 1, 1, c));
  // Corte em V e nervuras.
  lily.rect(9, 0, 3, 1, -1);
  lily.set(10, 1, 0x2a5a2a);
  lily.rect(4, 2, 3, 1, 0x7ccc5a);
  lily.rect(14, 2, 3, 1, 0x7ccc5a);
  // Florzinha.
  lily.set(15, 1, 0xff9ac0);
  lily.set(16, 1, 0xffd0e0);
  lily.set(15, 0, 0xffd0e0);
  lily.outline(INK);
  lily.toTexture(scene, 'lily', 3);
}

/** Capim dourado (recolor do tileset de grama) para a Pradaria. */
export function makeFieldTiles(scene: Phaser.Scene): void {
  // Minas: terra e rocha em tons de ocre (a caverna das teias é azul-esverdeada).
  recolorSheet(scene, 'tiles_cave', 'tiles_mine', 64, 64, {
    0x569b8d: 0x9a7a4a,
    0x528e89: 0x8a6a3a,
    0x63a486: 0xb08a50,
    0x669d9d: 0x7a6a5a,
    0x506a69: 0x5a4a3a,
    0x3e4c56: 0x3a2e2a,
    0x3b6566: 0x4a3a2a,
    0x8cc3c4: 0xa89a8a,
    0xc6f0db: 0xe8d8b0,
    0x47777c: 0x6a5a3a,
  });
  // Bosque: grama verde-escura. Lagoa: verde-musgo, pedra limosa.
  recolorSheet(scene, 'tilemap', 'tiles_forest', 64, 64, { 0x9bb94e: 0x5a9a3a, 0x80ac5e: 0x3f7a32, 0xb8b958: 0x7ab84a, 0x618559: 0x2f5a2a });
  recolorSheet(scene, 'tilemap', 'tiles_swamp', 64, 64, {
    0x9bb94e: 0x7a8a3a,
    0x80ac5e: 0x5a6a32,
    0xb8b958: 0x9aa85a,
    0x618559: 0x3a4a2a,
    0x669d9d: 0x5a7a5a,
    0x506a69: 0x3a5a4a,
    0x8cc3c4: 0x7a9a7a,
    0xc6f0db: 0xa8c8a0,
  });
  recolorSheet(scene, 'tilemap', 'tiles_prairie', 64, 64, {
    0x9bb94e: 0xc8b85a,
    0x80ac5e: 0xa89a4a,
    0xb8b958: 0xe0d070,
    0x618559: 0x7a6a30,
  });
}
