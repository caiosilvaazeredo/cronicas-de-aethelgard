import Phaser from 'phaser';
import { FONT, PORTRAIT, VIEW, W } from '../config';
import { boxTr } from '../i18n';
import { cssScale } from './fit';

/**
 * Fundo das telas de menu: céu + faixas diagonais de mar nas laterais, e o título.
 * Devolve a área livre: `top` logo abaixo do título (100 deitado) e `bottom` acima da margem da borda.
 */
export function backdrop(scene: Phaser.Scene, title: string): { top: number; bottom: number } {
  const H = scene.scale.height;
  scene.add.image(0, 0, 'sky').setOrigin(0).setDisplaySize(W, H);
  scene.add.rectangle(0, 0, W, H, 0x10223a, 0.35).setOrigin(0);
  const g = scene.add.graphics();
  // Bordas em zigue-zague com listras, lembrando ondas.
  for (const side of [0, 1]) {
    const x0 = side === 0 ? 0 : W;
    const dir = side === 0 ? 1 : -1;
    g.fillStyle(0x2a8fd1, 1);
    g.beginPath();
    g.moveTo(x0, 0);
    for (let y = 0; y <= H; y += 40) g.lineTo(x0 + dir * (y % 80 === 0 ? 34 : 54), y);
    g.lineTo(x0, H);
    g.closePath();
    g.fillPath();
    g.lineStyle(6, 0x1c6aa3, 0.8);
    for (let y = -40; y < H + 40; y += 28) g.lineBetween(x0, y, x0 + dir * 30, y + 30);
  }
  const y = VIEW.portrait ? Math.max(130, PORTRAIT.topPad + 50) : 56;
  const t = scene.add
    .text(W / 2, y, title, {
      fontFamily: FONT,
      fontSize: VIEW.portrait ? '76px' : '52px',
      color: '#fff7dc',
      stroke: '#10223a',
      strokeThickness: 12,
    })
    .setOrigin(0.5);
  boxTr(t, W - 160);
  return { top: VIEW.portrait ? Math.round(y + 76) : 100, bottom: Math.round(H - Math.max(20, 8 / cssScale())) };
}
