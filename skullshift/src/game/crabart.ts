import Phaser from 'phaser';
import { Px } from '../ui/pixelart';
// Arte do caranguejo (separada de puzzle.ts: o resto só baixa com as fases).

/** Caranguejo em pixel art (2 quadros de passinho). */
export function makeCrabArt(scene: Phaser.Scene): void {
  if (scene.textures.exists('crab')) return;
  const INK_C = 0x1d1a2b;
  const frame = (k: number) => {
    const c = new Px(26, 16);
    c.rect(6, 6, 14, 6, 0xd84a2a);
    c.rect(7, 5, 12, 1, 0xd84a2a);
    c.rect(8, 6, 10, 2, 0xff8a5a);
    for (const ex of [10, 15]) {
      c.rect(ex, 2, 1, 4, 0xd84a2a);
      c.rect(ex - 1, 1, 3, 2, 0xffffff);
      c.set(ex, 1, INK_C);
    }
    // Garras.
    c.rect(1, 4 - k, 4, 4, 0xe85a3a);
    c.rect(21, 4 - k, 4, 4, 0xe85a3a);
    c.set(1, 4 - k, 0xffb090);
    c.set(24, 4 - k, 0xffb090);
    c.rect(4, 8, 3, 1, 0xd84a2a);
    c.rect(19, 8, 3, 1, 0xd84a2a);
    // Perninhas.
    for (const [lx, side] of [[7, -1], [10, -1], [16, 1], [19, 1]]) c.rect(lx + (k ? side : 0), 12, 1, 3, 0xb83a1a);
    c.outline(INK_C);
    return c;
  };
  const cv = document.createElement('canvas');
  cv.width = 26 * 3 * 2;
  cv.height = 16 * 3;
  const ctx = cv.getContext('2d')!;
  [frame(0), frame(1)].forEach((f, i) => f.draw(ctx, i * 78, 0, 3));
  scene.textures.addSpriteSheet('crab', cv as unknown as HTMLImageElement, { frameWidth: 78, frameHeight: 48 });
  scene.anims.create({ key: 'crab', frames: scene.anims.generateFrameNumbers('crab', { start: 0, end: 1 }), frameRate: 8, repeat: -1 });
}
