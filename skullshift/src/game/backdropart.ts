import type Phaser from 'phaser';
import { Px } from '../ui/pixelart';
// Peças de fundo desenhadas em pixel art (mesmo contorno e luz do Tiny Swords).

const INK = 0x1d1a2b;

/** Escora de madeira da mina (dois esteios e uma viga, com mãos-francesas) e o lampião. */
export function makeMineBrace(scene: Phaser.Scene): void {
  if (scene.textures.exists('mine_brace')) return;
  const W = 66;
  const H = 124;
  const b = new Px(W, H);
  const wood = (x: number, y: number, w: number, h: number, vertical: boolean) => {
    b.rect(x, y, w, h, 0x8a5a2a);
    if (vertical) {
      b.rect(x, y, 2, h, 0xa0703a);
      b.rect(x + w - 2, y, 2, h, 0x5a3416);
      for (let yy = y + 6; yy < y + h - 3; yy += 11) b.rect(x + 3 + ((yy * 3) % (w - 6)), yy, 1, 4, 0x6e4422);
    } else {
      b.rect(x, y, w, 2, 0xa0703a);
      b.rect(x, y + h - 2, w, 2, 0x5a3416);
      for (let xx = x + 5; xx < x + w - 4; xx += 9) b.rect(xx, y + 3 + ((xx * 5) % (h - 6)), 4, 1, 0x6e4422);
    }
  };
  wood(3, 9, 10, H - 9, true);
  wood(W - 13, 9, 10, H - 9, true);
  wood(0, 0, W, 11, false);
  // Mãos-francesas (reforço na diagonal entre esteio e viga).
  for (let i = 0; i < 9; i++) {
    b.rect(13 + i, 11 + i, 3, 2, i % 3 ? 0x8a5a2a : 0x6e4422);
    b.rect(W - 16 - i, 11 + i, 3, 2, i % 3 ? 0x8a5a2a : 0x6e4422);
  }
  // Pregos nas juntas.
  for (const x of [6, 10, W - 10, W - 6]) b.rect(x, 4, 1, 1, 0x3a3a48);
  // Gancho do lampião no meio da viga.
  b.rect(32, 11, 2, 2, 0x3a3a48);
  b.outline(INK);
  b.toTexture(scene, 'mine_brace', 3);

  const l = new Px(14, 26);
  for (let y = 0; y < 8; y++) l.rect(6, y, 2, 1, y % 2 ? 0x6a6a7a : 0x3a3a48);
  l.rect(3, 8, 8, 2, 0x3a3a48);
  l.rect(2, 10, 10, 11, 0xffd36b);
  l.rect(5, 12, 4, 7, 0xfff1b0);
  l.rect(2, 10, 1, 11, 0x3a3a48);
  l.rect(11, 10, 1, 11, 0x3a3a48);
  l.rect(6, 10, 2, 11, 0x5a4a3a);
  l.rect(2, 21, 10, 2, 0x3a3a48);
  l.rect(4, 23, 6, 1, 0x2a2a34);
  l.outline(INK);
  l.toTexture(scene, 'mine_lamp', 3);
}
