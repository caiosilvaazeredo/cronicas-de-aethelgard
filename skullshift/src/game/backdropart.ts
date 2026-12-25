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
  // Madeira do kit (portão/torre pirata): luz à esquerda, meio, sombra; veio de 1 px quebrado.
  const WD_L = 0xa8743f;
  const WD = 0x8a5a35;
  const WD_D = 0x5a3a22;
  const GRAIN = 0x6e4628;
  const wood = (x: number, y: number, w: number, h: number, vertical: boolean) => {
    b.rect(x, y, w, h, WD);
    if (vertical) {
      b.rect(x, y, 2, h, WD_L);
      b.rect(x + w - 2, y, 2, h, WD_D);
      // Veio vertical a cada 3 px dentro do esteio, em trechos desencontrados.
      for (let gx = x + 3; gx < x + w - 2; gx += 3)
        for (let yy = y + ((gx * 7) % 9); yy < y + h - 2; yy += 14) b.rect(gx, yy, 1, 8, GRAIN);
      // Nós da madeira.
      for (let yy = y + 20; yy < y + h - 6; yy += 37) {
        b.rect(x + 3, yy, 2, 2, WD_D);
        b.set(x + 3, yy, GRAIN);
      }
    } else {
      b.rect(x, y, w, 2, WD_L);
      b.rect(x, y + h - 2, w, 2, WD_D);
      b.rect(x, y, 1, h, WD_L);
      for (let gy = y + 3; gy < y + h - 2; gy += 3)
        for (let xx = x + 2 + ((gy * 5) % 7); xx < x + w - 3; xx += 13) b.rect(xx, gy, 7, 1, GRAIN);
    }
  };
  // Esteios mais finos (9 px) e viga com 1 px de margem: o contorno fecha e a peça pesa menos na tela.
  wood(4, 11, 9, H - 11, true);
  wood(W - 13, 11, 9, H - 11, true);
  wood(1, 1, W - 2, 10, false);
  // Mãos-francesas (reforço na diagonal entre esteio e viga), em 3 tons.
  for (let i = 0; i < 9; i++) {
    b.set(13 + i, 11 + i, WD_L);
    b.rect(14 + i, 11 + i, 2, 1, WD);
    b.rect(13 + i, 12 + i, 3, 1, WD_D);
    b.set(W - 14 - i, 11 + i, WD);
    b.rect(W - 16 - i, 11 + i, 2, 1, WD_L);
    b.rect(W - 16 - i, 12 + i, 3, 1, WD_D);
  }
  // Pregos nas juntas, com sombra.
  for (const x of [6, 10, W - 11, W - 7]) {
    b.set(x, 4, 0xc4beca);
    b.set(x + 1, 5, 0x6a6a7a);
  }
  // Gancho do lampião no meio da viga.
  b.rect(32, 11, 2, 2, 0x3a3a48);
  b.set(32, 11, 0x5a5868);
  b.outline(INK);
  b.toTexture(scene, 'mine_brace', 3);

  // Lampião: armação de ferro em 2 tons, vidro âmbar em 3 tons e chama acesa no meio.
  const FE = 0x3a3a48;
  const FE_L = 0x5a5868;
  const l = new Px(14, 26);
  for (let y = 0; y < 8; y++) l.rect(6, y, 2, 1, y % 2 ? FE_L : FE);
  l.rect(4, 7, 6, 1, FE);
  l.rect(3, 8, 8, 2, FE);
  l.rect(4, 8, 5, 1, FE_L);
  l.rect(3, 10, 8, 11, 0xffb040);
  l.rect(3, 10, 3, 11, 0xffd36b);
  l.rect(3, 10, 8, 1, 0xffd36b);
  l.rect(10, 11, 1, 10, 0xe08a30);
  // Chama: miolo claro e ponta branca.
  l.rect(6, 13, 2, 6, 0xfff1b0);
  l.rect(5, 15, 4, 3, 0xfff1b0);
  l.set(6, 12, 0xfff1b0);
  l.set(6, 15, 0xffffff);
  l.set(7, 16, 0xffffff);
  // Montantes da armação (o da esquerda pega luz).
  l.rect(2, 10, 1, 11, FE_L);
  l.rect(11, 10, 1, 11, FE);
  l.rect(2, 21, 10, 2, FE);
  l.rect(2, 21, 9, 1, FE_L);
  l.rect(4, 23, 6, 1, 0x2a2a34);
  l.outline(INK);
  l.toTexture(scene, 'mine_lamp', 3);
}

/** Santuário flutuante do Xamã ao fundo: ilha de pedra com torres e cúpula, em pixel art. */
export function makeSanctuary(scene: Phaser.Scene): void {
  if (scene.textures.exists('sanctuary_isle')) return;
  const p = new Px(64, 60);
  // Peça de fundo (parallax 0,15): lilás um pouco dessaturado, contraste menor e contorno no tom escuro
  // da própria paleta (0x5a4a7a) em vez do INK, para não competir com o primeiro plano.
  const STONE = 0x9286c0;
  const STONE_D = 0x6a5aa0;
  const STONE_L = 0xb2a8dc;
  const ROOF = 0x5e4a8a;
  const ROOF_L = 0x7a66a6;
  const GLOW = 0xffd9ff;
  // Rocha da ilha em "gota" com lóbulos: luz à esquerda, sombra à direita e embaixo.
  for (let y = 34; y < 56; y++) {
    const t = (y - 34) / 22;
    const half = Math.round(28 * (1 - t) ** 0.8 + (y > 40 ? 2 * Math.sin(y * 1.3) : 0));
    for (let dx = -half; dx < half; dx++) {
      const x = 32 + dx;
      let c = STONE;
      if (y < 37) c = STONE_L;
      else if (y > 47 || dx > half * 0.35) c = STONE_D;
      else if (dx < -half + 3) c = STONE_L;
      p.set(x, y, c);
    }
  }
  p.rect(16, 52, 3, 4, STONE_D);
  p.set(16, 52, STONE);
  p.rect(44, 50, 3, 5, STONE_D);
  p.rect(30, 56, 4, 3, STONE_D);
  p.set(30, 56, STONE);
  // Grama no topo em 3 tons.
  p.rect(5, 33, 54, 2, 0x8ec28a);
  p.rect(5, 33, 30, 1, 0xa8d4a0);
  p.rect(5, 35, 54, 1, 0x6a8f72);
  // Muralha.
  p.rect(12, 26, 40, 7, STONE);
  for (let x = 12; x < 52; x += 4) p.rect(x, 24, 2, 2, STONE);
  p.rect(12, 26, 40, 1, STONE_L);
  p.rect(36, 27, 16, 6, STONE_D);
  p.rect(29, 28, 6, 5, 0x3a2f5a);
  // Torres com telhado cônico: metade direita na sombra.
  const tower = (x: number, top: number, w: number) => {
    const h = 26 - top + 7;
    p.rect(x, top, w, h, STONE);
    p.rect(x, top, 1, h, STONE_L);
    p.rect(x + Math.ceil(w / 2), top, Math.floor(w / 2), h, STONE_D);
    for (let k = 0; k < 7; k++) {
      const rx = x - 1 + Math.floor(k / 2);
      const rw = w + 2 - Math.floor(k / 2) * 2;
      p.rect(rx, top - 1 - k, rw, 1, ROOF);
      p.set(rx, top - 1 - k, ROOF_L);
    }
    p.set(x + Math.floor(w / 2) - 1, top + 4, GLOW);
    p.set(x + Math.floor(w / 2) - 1, top + 5, GLOW);
  };
  tower(14, 10, 6);
  tower(44, 13, 6);
  // Cúpula central.
  p.disc(32, 18, 7, STONE);
  p.rect(25, 18, 15, 8, STONE);
  for (let y = 11; y < 26; y++) for (let x = 34; x < 40; x++) if (p.get(x, y) === STONE) p.set(x, y, STONE_D);
  p.disc(30, 15, 2, STONE_L);
  p.rect(31, 8, 2, 4, ROOF);
  p.set(31, 8, ROOF_L);
  p.set(32, 7, GLOW);
  p.rect(30, 20, 4, 4, GLOW);
  p.outline(0x5a4a7a);
  p.toTexture(scene, 'sanctuary_isle', 3);
}

/** Portão de paliçada (troncos pontudos, cintas de ferro e cadeado de caveira): barreira das áreas "limpe a área". */
export function makeLockGate(scene: Phaser.Scene): void {
  if (scene.textures.exists('lock_gate')) return;
  const p = new Px(22, 96);
  for (let i = 0; i < 3; i++) {
    const x = 1 + i * 7;
    const top = i === 1 ? 0 : 5;
    p.rect(x, top + 4, 6, 96 - top - 4, i === 1 ? 0x8a5a2b : 0x7a4c24);
    p.rect(x, top + 4, 1, 96 - top - 4, 0xb07c44);
    p.rect(x + 5, top + 4, 1, 96 - top - 4, 0x5a3418);
    // Ponta afiada.
    p.rect(x + 1, top + 2, 4, 2, 0x8a5a2b);
    p.rect(x + 2, top, 2, 2, 0xb07c44);
    for (let y = top + 16; y < 92; y += 23) p.rect(x + 2, y, 2, 1, 0x5a3418);
  }
  // Cintas de ferro com rebites.
  for (const y of [22, 70]) {
    p.rect(0, y, 22, 4, 0x4c5262);
    p.rect(0, y, 22, 1, 0x8a92a6);
    for (let x = 2; x < 22; x += 6) p.set(x, y + 2, 0xc8d0e0);
  }
  // Cadeado com caveira vermelha no meio.
  p.rect(7, 40, 8, 10, 0xb02a2a);
  p.rect(8, 37, 6, 3, 0x4c5262);
  p.rect(9, 38, 4, 2, -1);
  p.disc(11, 44, 2, 0xe8dcc0);
  p.set(10, 44, 0x1d1a2b);
  p.set(12, 44, 0x1d1a2b);
  p.outline(INK);
  p.toTexture(scene, 'lock_gate', 3);
}

/**
 * Tablado de madeira das plataformas flutuantes (no lugar do torrão de terra com grama no ar):
 * peças de 64x20 (ponta esquerda, meio, ponta direita e peça única) e o esteio que desce até o chão.
 */
export function makeFloatPlank(scene: Phaser.Scene): void {
  if (scene.textures.exists('fplank_1')) return;
  const piece = (key: string, left: boolean, right: boolean) => {
    const p = new Px(32, 12);
    const x0 = left ? 1 : 0;
    const x1 = right ? 31 : 32;
    const w = x1 - x0;
    p.rect(x0, 1, w, 9, 0x9a6432);
    p.rect(x0, 1, w, 2, 0xd09a58);
    p.rect(x0, 3, w, 1, 0xb88044);
    p.rect(x0, 8, w, 2, 0x6a4020);
    // Juntas entre as tábuas e pregos.
    for (const sx of [10, 21]) if (sx > x0 && sx < x1) p.rect(sx, 2, 1, 7, 0x4a2a14);
    for (const sx of [4, 15, 26]) if (sx > x0 && sx < x1 - 1) {
      p.set(sx, 5, 0x3a3040);
      p.set(sx, 6, 0x9a92a8);
    }
    // Viga de apoio por baixo (mais curta nas pontas).
    const b0 = left ? 4 : 0;
    p.rect(b0, 10, (right ? 28 : 32) - b0, 1, 0x4a2a14);
    p.outline(INK);
    p.toTexture(scene, key, 2);
  };
  piece('fplank_0', true, false);
  piece('fplank_1', false, false);
  piece('fplank_2', false, true);
  piece('fplank_3', true, true);
  // Esteio (repetido na vertical).
  const s = new Px(6, 8);
  s.rect(0, 0, 6, 8, INK);
  s.rect(1, 0, 4, 8, 0x7a4c24);
  s.rect(1, 0, 1, 8, 0xa0703a);
  s.rect(1, 7, 4, 1, 0x5a3416);
  s.toTexture(scene, 'fplank_post', 2);
}

/** Céu de Brasa ao fundo: ilha de rocha vulcânica com rachaduras em brasa e fumaça (sem palácio). */
export function makeEmberIsle(scene: Phaser.Scene): void {
  if (scene.textures.exists('ember_isle')) return;
  const p = new Px(64, 52);
  const ROCK = 0x5a3a3a;
  const ROCK_D = 0x3e2629;
  const ROCK_L = 0x7d5048;
  const EMBER = 0xff8a3a;
  const HOT = 0xffd36b;
  for (let y = 22; y < 48; y++) {
    const half = Math.round(27 * (1 - (y - 22) / 26) ** 0.75);
    p.rect(32 - half, y, half * 2, 1, y < 25 ? ROCK_L : y > 38 ? ROCK_D : ROCK);
  }
  p.rect(14, 44, 3, 5, ROCK_D);
  p.rect(41, 42, 3, 6, ROCK_D);
  p.rect(30, 48, 4, 3, ROCK_D);
  // Picos de basalto no topo.
  const peak = (x: number, h: number, w: number) => {
    for (let k = 0; k < h; k++) {
      const hw = Math.max(1, Math.round((w / 2) * (1 - k / h)));
      p.rect(x - hw, 22 - k, hw * 2, 1, k > h - 3 ? ROCK_L : ROCK);
    }
  };
  peak(20, 10, 12);
  peak(38, 16, 16);
  peak(48, 7, 8);
  // Cratera do pico maior e rachaduras em brasa descendo.
  p.rect(35, 7, 6, 2, EMBER);
  p.rect(36, 7, 4, 1, HOT);
  for (const [x, y0, n] of [[38, 10, 9], [22, 16, 12], [30, 26, 10], [44, 24, 8]] as const) {
    for (let k = 0; k < n; k++) p.set(x + (k % 3 === 2 ? 1 : 0) - Math.floor(k / 4), y0 + k, k % 4 === 0 ? HOT : EMBER);
  }
  p.outline(INK);
  p.toTexture(scene, 'ember_isle', 3);
}

/** Pás de moinho (cruz de quatro velas de lona em treliça), para girar sobre a torre. */
export function makeWindmillBlades(scene: Phaser.Scene): void {
  if (scene.textures.exists('windmill_blades')) return;
  const S = 50;
  const c = 25;
  const p = new Px(S, S);
  const WOOD = 0x8a5a2a;
  const CLOTH = 0xf0e4c8;
  const CLOTH_D = 0xcdbb98;
  // Velas: cada braço com um painel de lona de um lado, em simetria de rotação.
  const panel = (x: number, y: number, w: number, h: number) => {
    p.rect(x, y, w, h, CLOTH);
    for (let yy = y + 3; yy < y + h; yy += 4) p.rect(x, yy, w, 1, CLOTH_D);
    for (let xx = x + 2; xx < x + w; xx += 3) p.rect(xx, y, 1, h, CLOTH_D);
  };
  panel(c + 1, 2, 7, c - 6); // braço de cima, vela à direita
  panel(c + 4, c + 1, c - 6, 7); // braço da direita, vela embaixo
  panel(c - 8, c + 4, 7, c - 6); // braço de baixo, vela à esquerda
  panel(2, c - 8, c - 6, 7); // braço da esquerda, vela em cima
  p.rect(c - 1, 1, 2, S - 2, WOOD);
  p.rect(1, c - 1, S - 2, 2, WOOD);
  p.disc(c, c, 3, 0x5a3416);
  p.set(c, c, 0xa0703a);
  p.outline(INK);
  p.toTexture(scene, 'windmill_blades', 3);
}
