import Phaser from 'phaser';
import { recolorSheet } from './sheets';
// Arte do Rei Gnoll (separada de gnollking.ts).

/** Rei Gnoll: pelo dourado, manchas roxas (as cores do Xamã), olhos acesos. */
const GNOLL_KING_PALETTE: Record<number, number> = {
  0xefe054: 0xe0a83a,
  0xaf8c58: 0x8a5a2a,
  0xb492a7: 0x7a2a8a,
  0x6d5e51: 0x4a2a5a,
  0x514744: 0x2a1a3a,
};

export function makeGnollKing(scene: Phaser.Scene): void {
  if (scene.textures.exists('king_gnoll_idle')) return;
  for (const [part, n, fps, repeat] of [
    ['idle', 6, 10, -1],
    ['run', 8, 12, -1],
    ['attack', 8, 14, 0],
  ] as const) {
    const src = scene.textures.get(`gnoll_${part}`).getSourceImage() as HTMLImageElement;
    recolorSheet(scene, `gnoll_${part}`, `king_gnoll_${part}`, 192, 192, GNOLL_KING_PALETTE);
    const frames = Math.max(1, Math.floor(src.width / 192));
    scene.anims.create({ key: `king_gnoll_${part}`, frames: scene.anims.generateFrameNumbers(`king_gnoll_${part}`, { start: 0, end: Math.min(n, frames) - 1 }), frameRate: fps, repeat });
  }
}
