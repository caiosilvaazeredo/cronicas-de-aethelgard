import Phaser from 'phaser';
import { recolorSheet } from './sheets';
// Arte dos reis (separada de kings.ts).

/** Folhas recoloridas de um rei (idle/run/attack) e as animações. */
function royal(scene: Phaser.Scene, base: string, key: string, counts: [number, number, number], palette: Record<number, number>): void {
  if (scene.textures.exists(`${key}_idle`)) return;
  (['idle', 'run', 'attack'] as const).forEach((part, i) => {
    recolorSheet(scene, `${base}_${part}`, `${key}_${part}`, 192, 192, palette);
    scene.anims.create({
      key: `${key}_${part}`,
      frames: scene.anims.generateFrameNumbers(`${key}_${part}`, { start: 0, end: counts[i] - 1 }),
      frameRate: part === 'attack' ? 14 : 10,
      repeat: part === 'attack' ? 0 : -1,
    });
  });
}

export function makeKings(scene: Phaser.Scene): void {
  // Rei Gnomo: chapéu roxo com faixa dourada (as cores do Xamã), barba branca.
  royal(scene, 'sgnome', 'king_gnome', [10, 6, 9], { 0xe09844: 0x7a2a8a, 0x9c664b: 0x4a1a5a, 0xf2ec7d: 0xd8a530, 0x9cbeaa: 0x2a4a6a });
  // Rei Goblin da Tocha: capuz roxo-escuro e ouro, chama vermelha (sombra do capuz acima do contorno: R2-06).
  royal(scene, 'torchgob', 'king_torchgob', [8, 6, 8], { 0x714646: 0x4a2a5a, 0xcf8935: 0xd8a530, 0xffdc00: 0xff5a2a, 0x955c3c: 0x8a1a1a, 0x8d6e52: 0x6a4a7e });
  // Rei Lagarto: verde-água e ouro, saia roxa.
  royal(scene, 'lizard', 'king_lizard', [7, 6, 9], { 0x3cbe57: 0x2a8a7a, 0x4b867b: 0x1a5a5a, 0xffed44: 0xffd36b, 0x693d5b: 0x6a2a7a });
}
