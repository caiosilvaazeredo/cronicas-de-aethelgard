import Phaser from 'phaser';
import { recolorSheet } from './sheets';
// Arte do Rei Tubarão (separada de sharkking.ts).

/** Rei Tubarão-Arpão: azul-real e ouro (espinhos dourados, olhos vermelhos). */
const KING_SHARK_PALETTE: Record<number, number> = {
  // Azul-real em 3 tons; o mais escuro bem acima do contorno (R2-06).
  0x289092: 0x2a50b0,
  0x195d6b: 0x1e3a7a,
  0x40ac92: 0x3a6ad8,
  0xbfc3bf: 0xf4e4b0,
  0xe0dbcf: 0xfff1c8,
  0x9ec9be: 0xd8c890,
  0xfef07c: 0xff3a3a,
  0x6f9193: 0xd8a530,
  0x365862: 0x8a6a20,
};

export function makeKingShark(scene: Phaser.Scene): void {
  if (scene.textures.exists('king_shark_idle')) return;
  const parts: Array<[string, number, number, number]> = [
    ['idle', 8, 10, -1],
    ['run', 6, 12, -1],
    ['attack', 8, 16, 0],
  ];
  for (const [part, n, fps, repeat] of parts) {
    recolorSheet(scene, `shark_${part}`, `king_shark_${part}`, 192, 192, KING_SHARK_PALETTE);
    scene.anims.create({ key: `king_shark_${part}`, frames: scene.anims.generateFrameNumbers(`king_shark_${part}`, { start: 0, end: n - 1 }), frameRate: fps, repeat });
  }
}
