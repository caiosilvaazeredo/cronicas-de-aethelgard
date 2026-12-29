import type Phaser from 'phaser';
import { Px } from '../../ui/pixelart';
import { makeFlightArt } from './art';

const INK = 0x1d1a2b;

/** Hexágono de ponta para cima, raio lógico `r`: dentro? */
const inHex = (x: number, y: number, r: number) => Math.abs(x) <= r * 0.87 && Math.abs(x) * 0.577 + Math.abs(y) <= r;

/** Aro hexagonal de `th` px de grossura, com contorno escuro. */
function hexRing(r: number, th: number, base: number, light: number): Px {
  const n = 2 * (r + 2) + 1;
  const c = r + 2;
  const p = new Px(n, n);
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (inHex(x, y, r) && !inHex(x, y, r - th)) p.set(c + x, c + y, y < 0 && x < r * 0.3 ? light : base);
  p.outline(INK);
  return p;
}

/** Comprimento das linhas de aviso (px na tela); cada uso recorta o pedaço de que precisa. */
export const WARN_LINE = 1500;

/** Arte dos chefes de voo: favo, ferrão do rei, mira hexagonal, lança da guarda, avisos e cacos. */
export function makeBossArt(scene: Phaser.Scene): void {
  makeFlightArt(scene);
  if (scene.textures.exists('fb_comb0')) return;

  // Favo: placa de cera com sete alvéolos; no 2º quadro o mel acende (vai abrir).
  for (let f = 0; f < 2; f++) {
    const p = new Px(23, 23);
    for (let y = -9; y <= 9; y++) for (let x = -9; x <= 9; x++) if (inHex(x, y, 9)) p.set(11 + x, 11 + y, y > 4 ? 0xb8601a : f ? 0xffe27a : 0xffb428);
    for (const [cx, cy] of [[0, 0], [5, 0], [-5, 0], [3, 5], [-3, 5], [3, -5], [-3, -5]]) {
      p.rect(11 + cx - 1, 11 + cy - 1, 3, 3, f ? 0xfff7dc : 0x8a4a14);
      p.set(11 + cx, 11 + cy - 2, f ? 0xfff7dc : 0x4a2410);
      p.set(11 + cx, 11 + cy + 2, f ? 0xffd36b : 0xd8862a);
    }
    p.outline(INK);
    p.outline(INK, true);
    p.toTexture(scene, `fb_comb${f}`, 3);
  }

  // Ferrão do rei: agulha branca e rosa com farpas, ponta à direita (gira no voo).
  for (let f = 0; f < 2; f++) {
    const p = new Px(20, 11);
    p.rect(2, 5 - f, 2, 1, 0xff7ac0);
    p.rect(2, 5 + f, 3, 1, 0xff7ac0);
    p.rect(4, 4, 4, 3, 0xd42a7c);
    p.rect(5, 3, 2, 5, 0xffc23a);
    p.rect(8, 4, 5, 3, 0xff7ac0);
    p.rect(8, 4, 8, 1, 0xffffff);
    p.rect(8, 5, 10, 1, 0xffffff);
    p.set(10, 2, 0xff7ac0);
    p.set(11, 3, 0xffffff);
    p.set(10, 8, 0xff7ac0);
    p.set(11, 7, 0xffffff);
    p.outline(INK);
    p.outline(INK, true);
    p.toTexture(scene, `fb_sting${f}`, 3);
  }

  // Mira hexagonal: só os seis cantos enquanto segue; aro inteiro e vermelho quando trava.
  for (let f = 0; f < 2; f++) {
    const r = f ? 13 : 16;
    const p = hexRing(r, 2, f ? 0xff5c5c : 0xffe066, f ? 0xffb0a0 : 0xfff7dc);
    const c = r + 2;
    if (!f)
      for (let y = 0; y < p.h; y++)
        for (let x = 0; x < p.w; x++) {
          const a = ((Math.atan2(y - c, x - c) * 180) / Math.PI + 390) % 60;
          if (a > 14 && a < 46) p.set(x, y, -1);
        }
    p.rect(c - 1, c, 3, 1, f ? 0xff5c5c : 0xffe066);
    p.rect(c, c - 1, 1, 3, f ? 0xff5c5c : 0xffe066);
    p.toTexture(scene, `fb_aim${f}`, 3);
  }

  // Lança da guarda, ponta à esquerda.
  const l = new Px(34, 9);
  l.rect(9, 4, 23, 1, 0xc8955a);
  l.rect(9, 5, 23, 1, 0x8a5a35);
  for (let i = 0; i < 9; i++) l.rect(1 + i, 4 - Math.floor(i / 3), 1, 1 + 2 * Math.floor(i / 3), i > 6 ? 0xb8a088 : 0xf4ead0);
  l.rect(10, 3, 2, 4, 0xffc23a);
  l.rect(13, 6, 3, 2, 0xd42a7c);
  l.outline(INK);
  l.toTexture(scene, 'fb_spear', 3);

  // Linhas de aviso: tracejada amarela (vai sair daqui) e cheia vermelha (agora).
  const n = WARN_LINE / 3;
  const d = new Px(n, 4);
  for (let x = 0; x < n; x += 10) {
    d.rect(x, 1, 6, 1, 0xffe066);
    d.rect(x, 2, 6, 1, INK);
  }
  d.toTexture(scene, 'fb_line0', 3);
  const u = new Px(n, 4);
  u.rect(0, 0, n, 1, INK);
  u.rect(0, 1, n, 2, 0xff5c5c);
  u.rect(0, 3, n, 1, INK);
  u.toTexture(scene, 'fb_line1', 3);

  // Risco curto: a direção em que o favo vai soltar cada gota.
  const k = new Px(12, 5);
  k.rect(1, 2, 7, 1, 0xffe066);
  k.rect(7, 1, 2, 3, 0xffe066);
  k.set(9, 2, 0xfff7dc);
  k.set(10, 2, 0xfff7dc);
  k.outline(INK);
  k.toTexture(scene, 'fb_tick', 3);

  // Anel do rugido em três tamanhos já prontos (nada de esticar o pixel).
  [18, 52, 96].forEach((r, i) => hexRing(r, 3, 0xffb428, 0xfff2a0).toTexture(scene, `fb_hex${i}`, 3));

  // Gotinha de mel e caco de cera (enfeites, sem dano).
  const g = new Px(7, 9);
  g.disc(3, 5, 2, 0xffb428);
  g.rect(3, 1, 1, 3, 0xe08a10);
  g.set(2, 4, 0xfff2a0);
  g.outline(INK);
  g.toTexture(scene, 'fb_drip', 3);
  const h = new Px(9, 9);
  for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) if (inHex(x, y, 3)) h.set(4 + x, 4 + y, y < 0 ? 0xffe27a : 0xd8862a);
  h.outline(INK);
  h.toTexture(scene, 'fb_shard', 3);

  // Olhos do Rei dos Morcegos no escuro: marcam onde ele vai surgir.
  const e = new Px(25, 10);
  for (const s of [-1, 1])
    for (let i = 0; i < 7; i++) {
      const x = 12 + s * (3 + i);
      e.rect(x, 6 - Math.ceil(i * 0.7), 1, Math.max(1, 3 - Math.floor(i / 3)), i < 5 ? 0xff4a5a : 0xa01e30);
      if (i === 2 || i === 3) e.set(x, 5, 0xfff2a0);
    }
  e.outline(INK);
  e.toTexture(scene, 'fb_eyes', 4);

  // Estrela de tonto (chefe atordoado pelo grito).
  const st = new Px(13, 13);
  const row = [1, 1, 3, 9, 7, 5, 7, 5];
  row.forEach((n, k) => st.rect(6 - (n - 1) / 2, 2 + k, n, 1, k < 4 ? 0xffe066 : 0xffb52e));
  st.rect(5, 7, 3, 3, 0xffb52e);
  st.set(6, 9, -1);
  st.set(5, 5, 0xfffbe0);
  st.outline(INK);
  st.toTexture(scene, 'fb_star', 3);
}
