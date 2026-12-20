import type Phaser from 'phaser';
import { Px } from './pixelart';

// Interior do Empório em pixel art (mesmo contorno escuro do resto do jogo): paredes de tábua,
// prateleiras cheias de frascos, balcão, lampião, janela para a noite e a lousa do Mercador.

const INK = 0x1d1a2b;

export function makeShopArt(scene: Phaser.Scene): void {
  if (scene.textures.exists('shop_counter')) return;
  // Parede: tábuas verticais com juntas e pregos (64x64 na tela).
  const w = new Px(32, 32);
  for (let x = 0; x < 32; x++) {
    const plank = Math.floor(x / 8);
    const c = plank % 2 ? 0x5a3a22 : 0x654228;
    w.rect(x, 0, 1, 32, x % 8 === 0 ? 0x3a2414 : x % 8 === 1 ? 0x76502f : c);
  }
  for (const [x, y] of [[4, 3], [12, 28], [20, 5], [28, 26]]) w.set(x, y, 0x2a1a0e);
  w.rect(0, 15, 32, 1, 0x4a2e1a);
  w.toTexture(scene, 'shop_wall', 2);
  // Assoalho: tábuas deitadas.
  const f = new Px(32, 16);
  for (let y = 0; y < 16; y++) f.rect(0, y, 32, 1, y % 8 === 0 ? 0x3a2414 : y % 8 === 1 ? 0x9a6a3a : 0x84582f);
  f.rect(11, 1, 1, 7, 0x3a2414);
  f.rect(25, 9, 1, 7, 0x3a2414);
  f.toTexture(scene, 'shop_floor', 2);
  // Prateleira com frascos, caveira, moedas e pergaminho.
  const s = new Px(96, 34);
  s.rect(0, 28, 96, 4, 0x8a5a2b);
  s.rect(0, 28, 96, 1, 0xb07c44);
  s.rect(4, 32, 4, 2, 0x5a3a22);
  s.rect(88, 32, 4, 2, 0x5a3a22);
  const bottle = (x: number, h: number, c: number, cl: number) => {
    s.rect(x, 28 - h, 7, h, c);
    s.rect(x + 1, 28 - h + 1, 2, h - 3, cl);
    s.rect(x + 2, 28 - h - 4, 3, 4, 0xd8e8f0);
    s.rect(x + 2, 28 - h - 5, 3, 1, 0x8a5a2b);
  };
  bottle(6, 12, 0xc0303a, 0xff7a80);
  bottle(16, 16, 0x2f6fd0, 0x8ac0ff);
  bottle(26, 10, 0x3aa04a, 0x9ae08a);
  // Caveira.
  s.disc(44, 21, 5, 0xe8dcc0);
  s.rect(40, 24, 9, 4, 0xe8dcc0);
  s.rect(41, 20, 2, 2, INK);
  s.rect(46, 20, 2, 2, INK);
  s.rect(43, 25, 1, 2, INK);
  s.rect(45, 25, 1, 2, INK);
  // Pilha de moedas.
  for (let k = 0; k < 4; k++) s.rect(56 + (k % 2), 25 - k * 3, 9, 3, k % 2 ? 0xffd84a : 0xe0a820);
  // Pergaminho e um frasco grande roxo.
  s.rect(70, 22, 8, 6, 0xf0e0b0);
  s.rect(69, 21, 2, 8, 0xd8c08a);
  s.rect(77, 21, 2, 8, 0xd8c08a);
  bottle(82, 18, 0x8a3ad0, 0xd0a0ff);
  s.outline(INK);
  s.toTexture(scene, 'shop_shelf', 3);
  // Balcão: tampo claro e frente com painéis.
  const c = new Px(160, 44);
  c.rect(0, 0, 160, 6, 0xb07c44);
  c.rect(0, 0, 160, 1, 0xd8a868);
  c.rect(0, 6, 160, 2, 0x5a3a22);
  c.rect(3, 8, 154, 36, 0x7a4c28);
  for (let x = 8; x < 150; x += 38) {
    c.rect(x, 13, 32, 26, 0x6a4022);
    c.rect(x, 13, 32, 1, 0x4a2c16);
    c.rect(x, 13, 1, 26, 0x4a2c16);
    c.rect(x + 31, 13, 1, 26, 0x8a5a32);
    c.rect(x, 38, 32, 1, 0x8a5a32);
    c.rect(x + 13, 24, 6, 3, 0xd8a530);
  }
  c.outline(INK);
  c.toTexture(scene, 'shop_counter', 3);
  // Lampião pendurado.
  const l = new Px(14, 22);
  l.rect(6, 0, 2, 4, 0x3a3a4a);
  l.rect(3, 4, 8, 3, 0x2a2a3a);
  l.rect(2, 7, 10, 11, 0xffd27a);
  l.rect(4, 9, 6, 7, 0xfff2c0);
  l.rect(2, 7, 1, 11, 0x2a2a3a);
  l.rect(11, 7, 1, 11, 0x2a2a3a);
  l.rect(6, 7, 2, 11, 0x2a2a3a);
  l.rect(3, 18, 8, 3, 0x2a2a3a);
  l.outline(INK);
  l.toTexture(scene, 'shop_lamp', 3);
  // Janela arredondada: noite, lua e estrelas, com a cruz de madeira.
  const j = new Px(36, 46);
  j.disc(18, 16, 15, 0x1a2a5a);
  j.rect(3, 16, 31, 27, 0x1a2a5a);
  j.rect(3, 34, 31, 9, 0x24386a);
  j.disc(25, 12, 5, 0xfff2c0);
  j.disc(27, 11, 4, 0x1a2a5a);
  for (const [x, y] of [[9, 9], [14, 22], [27, 26], [7, 30], [20, 6]]) j.set(x, y, 0xffffff);
  j.rect(17, 1, 3, 44, 0x6a4022);
  j.rect(3, 24, 31, 3, 0x6a4022);
  j.rect(0, 43, 36, 3, 0x8a5a2b);
  j.outline(INK);
  j.toTexture(scene, 'shop_window', 3);
  // Lousa do Mercador (ele não fala: escreve a giz).
  const b = new Px(60, 40);
  b.rect(0, 0, 60, 40, 0x8a5a2b);
  b.rect(0, 0, 60, 1, 0xb07c44);
  b.rect(3, 3, 54, 31, 0x23392e);
  b.rect(3, 3, 54, 1, 0x1a2a22);
  b.rect(8, 35, 6, 2, 0xf0f0e0);
  b.rect(40, 34, 12, 3, 0xc0a070);
  b.outline(INK);
  b.toTexture(scene, 'shop_board', 4);
}
