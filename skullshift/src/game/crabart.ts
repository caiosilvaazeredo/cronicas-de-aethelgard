import Phaser from 'phaser';
import { Px } from '../ui/pixelart';
// Arte do caranguejo (separada de puzzle.ts: o resto só baixa com as fases).

/** Contorno dos originais do Tiny Swords (o mesmo dos inimigos ao lado). */
const INK_C = 0x161c2e;

/**
 * Sombreia um material: borda de cima/esquerda com luz, de baixo/direita com sombra
 * (luz de cima à esquerda, como nos originais). "Fora" é qualquer pixel de outra cor.
 */
function shade(p: Px, mat: number, light: number, dark: number, band = 1): void {
  const out = (x: number, y: number) => p.get(x, y) !== mat;
  const todo: Array<[number, number, number]> = [];
  for (let y = 0; y < p.h; y++)
    for (let x = 0; x < p.w; x++) {
      if (p.get(x, y) !== mat) continue;
      let up = 99;
      let down = 99;
      for (let d = 1; d <= band; d++) {
        if (up === 99 && out(x, y - d)) up = d;
        if (down === 99 && out(x, y + d)) down = d;
      }
      if (down <= band && down <= up) todo.push([x, y, dark]);
      else if (up <= band || out(x - 1, y)) todo.push([x, y, light]);
      else if (out(x + 1, y)) todo.push([x, y, dark]);
    }
  for (const [x, y, c] of todo) p.set(x, y, c);
}

/** Linha de pixel (Bresenham), para pernas e braços. */
function line(p: Px, x0: number, y0: number, x1: number, y1: number, c: number): void {
  const dx = Math.abs(x1 - x0);
  const dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  for (;;) {
    p.set(x0, y0, c);
    if (x0 === x1 && y0 === y1) return;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      x0 += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y0 += sy;
    }
  }
}

/**
 * Caranguejo em pixel art 2× (39×24 lógicos → quadro de 78×48, o mesmo tamanho de antes):
 * carapaça em 3 tons com brilho no alto à esquerda, garras com luz, 4 quadros de passinho.
 */
export function makeCrabArt(scene: Phaser.Scene): void {
  if (scene.textures.exists('crab')) return;
  const SHELL = 0xd84a2a;
  const SHELL_L = 0xff8a5a;
  const SHELL_D = 0x9a2a1a;
  const CLAW = 0xe85a3a;
  const CLAW_D = 0xb83a1a;
  const TIP = 0xffb090;
  const LEG = 0xb83a1a;
  const frame = (k: number) => {
    const c = new Px(39, 24);
    const bob = k % 2;
    const lift = [0, 1, 2, 1][k];
    // Perninhas (atrás do corpo): dois pares, cada par dá o passo num quadro.
    const legs: Array<[number, number]> = [[13, -1], [16, -1], [23, 1], [26, 1]];
    legs.forEach(([lx, side], i) => {
      const step = (i + k) % 2;
      const kx = lx + side * (2 + step);
      line(c, lx, 16 + bob, kx, 19, LEG);
      line(c, kx, 19, kx + side * (1 - step), 22, LEG);
      c.set(kx + side * (1 - step), 22, SHELL_D);
    });
    // Braços até as garras.
    const cy = 9 - lift + bob;
    for (const [ax, bx] of [[11, 6], [27, 32]]) {
      line(c, ax, 13 + bob, bx, cy + 2, CLAW_D);
      line(c, ax, 14 + bob, bx, cy + 3, CLAW_D);
    }
    // Garras (pinça aberta para fora).
    for (const [gx, dir] of [[5, -1], [33, 1]]) {
      c.disc(gx, cy, 3, CLAW);
      c.rect(gx - 1, cy - 4, 3, 1, CLAW);
      for (let j = 0; j < 3; j++) c.set(gx + dir * (1 + j), cy, -1);
      c.set(gx + dir * 3, cy - 1, -1);
    }
    // Olhos nas hastes.
    for (const ex of [16, 22]) {
      c.rect(ex, 5 + bob, 1, 4, SHELL);
      c.rect(ex - 1, 2 + bob, 3, 3, 0xf4f4f4);
      c.set(ex, 3 + bob, INK_C);
      c.set(ex - 1, 2 + bob, 0xffffff);
    }
    // Carapaça: elipse larga e baixa.
    for (let y = 8; y <= 18; y++) {
      const t = (y - 13) / 5.6;
      const half = Math.round(10.5 * Math.sqrt(Math.max(0, 1 - t * t)));
      if (half > 0) c.rect(19 - half, y + bob, half * 2 + 1, 1, SHELL);
    }
    shade(c, SHELL, SHELL_L, SHELL_D, 2);
    // Brilho do casco e boquinha.
    c.rect(13, 10 + bob, 3, 1, TIP);
    c.set(13, 11 + bob, TIP);
    c.rect(18, 15 + bob, 3, 1, SHELL_D);
    shade(c, CLAW, TIP, CLAW_D);
    c.outline(INK_C);
    return c;
  };
  const frames = [0, 1, 2, 3].map(frame);
  const cv = document.createElement('canvas');
  cv.width = 78 * frames.length;
  cv.height = 48;
  const ctx = cv.getContext('2d')!;
  frames.forEach((f, i) => f.draw(ctx, i * 78, 0, 2));
  scene.textures.addSpriteSheet('crab', cv as unknown as HTMLImageElement, { frameWidth: 78, frameHeight: 48 });
  scene.anims.create({ key: 'crab', frames: scene.anims.generateFrameNumbers('crab', { start: 0, end: frames.length - 1 }), frameRate: 8, repeat: -1 });
}
