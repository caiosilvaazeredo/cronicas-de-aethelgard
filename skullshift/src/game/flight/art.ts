import type Phaser from 'phaser';
import { Px } from '../../ui/pixelart';

/** Onda sônica (morcego) e ferrão (abelha), em pixel art. */
export function makeFlightArt(scene: Phaser.Scene): void {
  if (scene.textures.exists('sonic_wave')) return;
  const ink = 0x1d1a2b;
  const w = new Px(9, 22);
  for (let y = 0; y < 22; y++) {
    const x = Math.round(1 + 5 * Math.sin((Math.PI * y) / 21));
    w.set(x, y, 0xbfe9ff);
    w.set(x + 1, y, 0xffffff);
    if (y > 3 && y < 18) w.set(x - 1, y, 0x7fb8ff);
  }
  w.outline(ink);
  w.toTexture(scene, 'sonic_wave', 2);
  const st = new Px(14, 5);
  st.rect(0, 1, 9, 3, 0xffe066);
  st.rect(2, 1, 2, 3, 0x2a2a3a);
  st.rect(9, 2, 5, 1, 0xe8f0f8);
  st.rect(9, 1, 3, 3, 0xd8e0e8);
  st.outline(ink);
  st.toTexture(scene, 'stinger', 2);
  // Faísca de acerto (2 quadros: cheia e vazada).
  for (let f = 0; f < 2; f++) {
    const p = new Px(11, 11);
    const arm = f ? [3, 4] : [0, 1, 2, 3, 4];
    for (const k of arm) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) p.set(5 + dx * k, 5 + dy * k, k > 2 ? 0xffd36b : 0xffffff);
    if (!f) for (const [dx, dy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) p.set(5 + dx, 5 + dy, 0xfff2a0);
    p.outline(ink);
    p.toTexture(scene, `hit_spark${f}`, 3);
  }
  // Tiros inimigos em pixel art, 2 quadros cada (a cauda tremula), no lugar da faísca genérica.
  // Todos com miolo claro (0xfff2a0) e halo escuro de 2 px (contorno duplo 0x1d1a2b): no céu de
  // brasa e no noturno a cor do tiro some no fundo, o halo e o miolo é que garantem a leitura.
  // `o` = margem de 2 px para o halo não ser cortado na borda da textura.
  const o = 2;
  const halo = (p: Px) => {
    p.outline(ink);
    p.outline(ink, true);
  };
  for (let f = 0; f < 2; f++) {
    // Bola de fogo: cometa com a cabeça à direita (gira na direção do voo).
    const fb = new Px(16 + o * 2, 10 + o * 2);
    const tail = f ? [3, 4, 3, 2, 2, 1] : [4, 3, 4, 3, 1, 2];
    tail.forEach((h, i) => fb.rect(o + i, o + 5 - h / 2, 1, h, i < 3 ? 0xc0301a : 0xff5a1a));
    fb.disc(o + 10, o + 5, 4, 0xff5a1a);
    fb.disc(o + 11, o + 5, 3, 0xffa030);
    fb.disc(o + 11, o + 5, 2, 0xfff2a0);
    fb.set(o + 12, o + 4, 0xffffff);
    fb.set(o + (f ? 7 : 6), o + (f ? 2 : 7), 0xffa030);
    halo(fb);
    fb.toTexture(scene, `fireball${f}`, 3);
    // Bola de mel: gota âmbar com fio de mel escorrendo atrás (cabeça à direita, gira no voo).
    const hb = new Px(16 + o * 2, 10 + o * 2);
    const thread = f ? [1, 2, 1, 2, 2, 3] : [2, 1, 2, 1, 3, 2];
    thread.forEach((h, i) => hb.rect(o + i, o + 5 - Math.floor(h / 2) + (i % 2 ? f : 1 - f), 1, h, i < 3 ? 0xc06a08 : 0xe08a10));
    hb.disc(o + 10, o + 5, 4, 0xc06a08);
    hb.disc(o + 10, o + 5, 3, 0xffb428);
    hb.disc(o + 11, o + 5, 2, 0xfff2a0);
    hb.set(o + 12, o + 4, 0xffffff);
    hb.set(o + 8, o + 8, 0xe08a10);
    hb.set(o + (f ? 6 : 7), o + 9, 0xe08a10);
    halo(hb);
    hb.toTexture(scene, `honey${f}`, 3);
    // Orbe de sangue do morcego: esfera rubra com anel pulsando.
    const ob = new Px(11 + o * 2, 11 + o * 2);
    ob.disc(o + 5, o + 5, f ? 5 : 4, 0x7a1020);
    ob.disc(o + 5, o + 5, 3, 0xff4a5a);
    ob.disc(o + 5, o + 5, 2, 0xfff2a0);
    ob.set(o + 4, o + 4, 0xffffff);
    halo(ob);
    ob.toTexture(scene, `bloodorb${f}`, 3);
    // Céu de brasa: tiro frio (violeta com núcleo branco), para não sumir no laranja do céu.
    const cb = new Px(16 + o * 2, 10 + o * 2);
    const trail = f ? [2, 3, 2, 3, 2, 1] : [3, 2, 3, 2, 1, 2];
    trail.forEach((h, i) => cb.rect(o + i, o + 5 - Math.floor(h / 2), 1, h, i < 3 ? 0x6a3ac0 : 0x8a5ae0));
    cb.disc(o + 10, o + 5, 4, 0x8a5ae0);
    cb.disc(o + 10, o + 5, 3, 0xb07aff);
    cb.disc(o + 11, o + 5, 2, 0xffffff);
    cb.set(o + (f ? 7 : 6), o + (f ? 2 : 8), 0xb07aff);
    halo(cb);
    cb.toTexture(scene, `coldbolt${f}`, 3);
  }
}

export type ShotKind = 'fireball' | 'honey' | 'bloodorb' | 'coldbolt';

/** Qual arte de tiro cada cor de inimigo usa. */
export function shotKind(color: number): ShotKind {
  if (color === 0xffd36b) return 'honey';
  if (color === 0xff4a5a || color === 0xff6a7a) return 'bloodorb';
  return 'fireball';
}

