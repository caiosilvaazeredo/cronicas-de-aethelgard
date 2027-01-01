import Phaser from 'phaser';
import { Px, sheetTexture } from '../ui/pixelart';
import { PLAYER_TINT } from '../ui/devices';
import { CHARS } from './characters';
import { recolorSheet } from './sheets';
import type { CoopBase } from './coop';

/**
 * Arte do modo coop "O Elo Partido" (estilo Tiny Swords).
 *
 * - Pico (goblin batedor, P1 azul) e Bolota (gnomo de funda, P2 vermelho) são RECOLOR dos sprites
 *   originais `goblin_*` e `gnome_*` (só troca de paleta, pixel intacto). Como a v1 não tem CharId
 *   novo, o Fighter continua tocando `goblin_*`/`gnome_*`; `attachCoopSkin` troca, depois da
 *   animação de cada quadro, a textura pela recolorida com o mesmo quadro (duas atribuições por
 *   quadro, sem recriar animação). As folhas recoloridas são feitas na primeira vez que aparecem.
 * - O resto é desenhado em `Px` na grade 1× dos sprites (cocoon: 2×, igual ao `cocoon` original),
 *   contorno `0x1d1a2b` de 2 px (1 px nas peças de longe) e 2–3 tons por cor, luz de cima à esquerda.
 *
 * Tudo é gerado uma vez (`textures.exists`).
 */

const INK = 0x1d1a2b;

/** Base do coop → personagem do Tiny Swords usado (contrato: ARQUITETURA §3). */
export const COOP_BASE_CHAR: Record<CoopBase, 'goblin' | 'gnome'> = { pico: 'goblin', bolota: 'gnome' };

/** Pico: túnica vermelha do goblin vira azul do P1 (capacete, pele e lança iguais ao original). */
export const PICO_PALETTE: Record<number, number> = {
  0xb65555: 0x3f86d8,
  0x693d5b: 0x2b4f8f,
};

/** Bolota: gorro laranja do Gnomo de Brasa vira vermelho do P2, barra da roupa vinho. */
export const BOLOTA_PALETTE: Record<number, number> = {
  0xef6735: 0xd8413a,
  0xf7bd90: 0xf28a6e,
  0x975454: 0x7a2a3a,
};

/** Gorro e barra da Bolota na cor real do P2 (laranja com as cores para daltonismo). */
function palette(base: CoopBase): Record<number, number> {
  if (base === 'pico' || PLAYER_TINT[1] === 0xe5463a) return base === 'pico' ? PICO_PALETTE : BOLOTA_PALETTE;
  const [lt, mid, dk] = tonesFor(PLAYER_TINT[1]);
  return { 0xef6735: mid, 0xf7bd90: lt, 0x975454: dk };
}
/** Tons do jogador `n` agora (as peças do coop são refeitas quando a cor muda, ver `freshColors`). */
const tones = (n: 1 | 2): Tones => tonesFor(PLAYER_TINT[n - 1]);

/** Tons (luz, base, sombra) das cores dos jogadores (PLAYER_TINT = 0x2f86e0 / 0xe5463a). */
export const PLAYER_TONES: ReadonlyArray<readonly [number, number, number]> = [
  [0x6fb4ff, 0x2f86e0, 0x1f4f99],
  [0xff8a6e, 0xe5463a, 0x8f2430],
];

type Tones = readonly [number, number, number];

/** Tons escolhidos à mão de outras cores de jogador (P2 laranja das cores para daltonismo, settings.ts). */
const EXTRA_TONES: ReadonlyArray<Tones> = [[0xffd27a, 0xff9f1c, 0xa8580c]];

// Ossos e caveira: tons do `skull` original.
const BONE_L = 0xfff4cf;
const BONE = 0xefe1ab;
const BONE_D = 0xc8a876;
const SOCKET = 0x494544;

// ------------------------------------------------------------------
// Recolor de Pico e Bolota
// ------------------------------------------------------------------

/** Chave recolorida para uma chave do personagem base (`goblin_run` → `pico_run`), ou null. */
export function coopSkinKey(base: CoopBase, key: string): string | null {
  const pre = `${COOP_BASE_CHAR[base]}_`;
  return key.startsWith(pre) ? `${base}_${key.slice(pre.length)}` : null;
}

const made = new Set<string>();
const missing = new Set<string>();

/** Garante a folha recolorida `dst` a partir de `src` (mesmo tamanho de quadro). */
function ensureSkinSheet(scene: Phaser.Scene, base: CoopBase, src: string, dst: string): boolean {
  if (made.has(dst) && scene.textures.exists(dst)) return true;
  if (missing.has(src)) return false;
  if (!scene.textures.exists(src)) {
    missing.add(src);
    return false;
  }
  const f0 = scene.textures.get(src).get(0);
  const fw = f0?.width || CHARS[COOP_BASE_CHAR[base]].frame;
  const fh = f0?.height || fw;
  recolorSheet(scene, src, dst, fw, fh, palette(base));
  made.add(dst);
  return true;
}

/**
 * Folhas `pico_idle/run/attack` e `bolota_idle/run/attack` com animações de mesmo nome (mesmos
 * quadros/fps do original). Para a tela da dupla, o mapa e o final mostrarem a dupla parada/andando.
 */
export function makeCoopSkins(scene: Phaser.Scene): void {
  for (const base of ['pico', 'bolota'] as const) {
    const id = COOP_BASE_CHAR[base];
    const def = CHARS[id];
    for (const part of ['idle', 'run', 'attack'] as const) {
      const dst = `${base}_${part}`;
      if (!ensureSkinSheet(scene, base, `${id}_${part}`, dst)) continue;
      if (scene.anims.exists(dst)) continue;
      const a = def[part];
      scene.anims.create({
        key: dst,
        frames: scene.anims.generateFrameNumbers(dst, { start: 0, end: a.n - 1 }),
        frameRate: a.fps,
        repeat: part === 'attack' ? 0 : -1,
      });
    }
    // Retrato do HUD (256×256, placa e contorno intactos): `pico_avatar` / `bolota_avatar`.
    const av = `${base}_avatar`;
    if (!scene.textures.exists(av) && scene.textures.exists(`${id}_avatar`)) {
      const img = scene.textures.get(`${id}_avatar`).getSourceImage() as HTMLImageElement;
      recolorSheet(scene, `${id}_avatar`, av, img.width || 256, img.height || 256, palette(base));
    }
  }
}

/**
 * Veste o sprite do Fighter com a cor de Pico/Bolota enquanto ele estiver na forma-base: a cada
 * quadro (depois das animações), se a textura atual é `goblin_*`/`gnome_*`, troca pela recolorida
 * com o mesmo quadro (inclusive agachar/nadar, gerados na hora). Em outra forma nada muda.
 * Devolve a função que desliga (chamar no fim da fase / `shutdown`).
 */
export function attachCoopSkin(scene: Phaser.Scene, getSprite: () => Phaser.GameObjects.Sprite | undefined, base: CoopBase): () => void {
  const onPost = (): void => {
    const spr = getSprite();
    if (!spr || !spr.active || !spr.texture) return;
    const key = spr.texture.key;
    const dst = coopSkinKey(base, key);
    if (!dst || !ensureSkinSheet(scene, base, key, dst)) return;
    const tex = scene.textures.get(dst);
    const name = spr.frame.name;
    if (!tex.has(name as string)) return;
    spr.texture = tex;
    spr.frame = tex.get(name);
  };
  scene.events.on(Phaser.Scenes.Events.POST_UPDATE, onPost);
  const off = (): void => {
    scene.events.off(Phaser.Scenes.Events.POST_UPDATE, onPost);
  };
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, off);
  return off;
}

// ------------------------------------------------------------------
// Ajudantes de desenho
// ------------------------------------------------------------------

/** Luz nas bordas de cima/esquerda e sombra nas de baixo/direita de tudo que tem a cor `mat`. */
function shade(p: Px, mat: number, light: number, dark: number, band = 1): void {
  const isOut = (x: number, y: number) => p.get(x, y) === -1;
  const todo: Array<[number, number, number]> = [];
  for (let y = 0; y < p.h; y++)
    for (let x = 0; x < p.w; x++) {
      if (p.get(x, y) !== mat) continue;
      let dk = false;
      let lt = false;
      for (let k = 1; k <= band; k++) {
        if (isOut(x + k, y) || isOut(x, y + k)) dk = true;
        if (isOut(x - k, y) || isOut(x, y - k)) lt = true;
      }
      if (dk) todo.push([x, y, dark]);
      else if (lt) todo.push([x, y, light]);
    }
  for (const [x, y, c] of todo) p.set(x, y, c);
}

function outline2(p: Px): void {
  p.outline(INK);
  p.outline(INK);
}

/** Dígitos 3×5 (1 = pixel aceso). */
const DIGITS: Record<string, string[]> = {
  '1': ['010', '110', '010', '010', '111'],
  '2': ['110', '001', '010', '100', '111'],
};

function glyph(p: Px, ch: string, x0: number, y0: number, s: number, c: number): void {
  DIGITS[ch].forEach((row, j) => {
    for (let i = 0; i < 3; i++) if (row[i] === '1') p.rect(x0 + i * s, y0 + j * s, s, s, c);
  });
}

/** Osso de desenho (duas pontas arredondadas e haste), de (x0,y) a (x1,y). */
function bone(p: Px, x0: number, x1: number, y: number, c: number): void {
  p.rect(x0 + 2, y - 1, x1 - x0 - 4, 3, c);
  p.disc(x0 + 1, y - 2, 2, c);
  p.disc(x0 + 1, y + 2, 2, c);
  p.disc(x1 - 1, y - 2, 2, c);
  p.disc(x1 - 1, y + 2, 2, c);
}

// ------------------------------------------------------------------
// Peças do coop
// ------------------------------------------------------------------

/** Marcador sobre a cabeça: escudinho na cor do jogador com o número em branco e a ponta para baixo. */
function makeMarkers(scene: Phaser.Scene): void {
  for (const n of [1, 2] as const) drawMark(scene, `coop_mark_p${n}`, n, PLAYER_TONES[n - 1]);
}

function drawMark(scene: Phaser.Scene, key: string, n: 1 | 2, tones: Tones): void {
  if (scene.textures.exists(key)) return;
  {
    const [lt, base, dk] = tones;
    const p = new Px(26, 30);
    p.rect(4, 3, 18, 15, base);
    for (const [x, y] of [[4, 3], [21, 3], [4, 17], [21, 17]]) p.set(x, y, -1);
    for (let j = 0; j < 6; j++) p.rect(8 + j, 18 + j, 10 - 2 * j, 1, base);
    shade(p, base, lt, dk, 2);
    glyph(p, String(n), 10, 6, 2, 0xffffff);
    // Sombra do número (1 px para a direita/baixo), para ler em fundo claro.
    for (let y = 6; y < 16; y++) for (let x = 10; x < 17; x++) if (p.get(x, y) === 0xffffff && p.get(x + 1, y + 1) === base) p.set(x + 1, y + 1, dk);
    outline2(p);
    p.toTexture(scene, key, 1);
  }
}

/**
 * Anel dos pés `ring_p1/p2`: `Px(20,6)` em 3× = 60×18 (no lugar da `ellipse(58,16)` lisa do Fighter).
 * Elipse em degraus: aro de 1 px na cor do jogador (luz no arco de cima à esquerda), arco de baixo na
 * sombra, contorno `INK` só por fora e miolo vazio (o chão aparece).
 */
function makeRings(scene: Phaser.Scene): void {
  for (const n of [1, 2] as const) drawRing(scene, `ring_p${n}`, PLAYER_TONES[n - 1]);
}

function drawRing(scene: Phaser.Scene, key: string, tones: Tones): void {
  if (scene.textures.exists(key)) return;
  {
    const [lt, base, dk] = tones;
    const p = new Px(20, 6);
    // Linha a linha: [início, fim, cor] (fim incluso).
    const rows: Array<Array<[number, number, number]>> = [
      [[5, 14, INK]],
      [[2, 4, INK], [5, 9, lt], [10, 14, base], [15, 17, INK]],
      [[0, 1, INK], [2, 2, lt], [3, 4, base], [15, 17, base], [18, 19, INK]],
      [[0, 1, INK], [2, 4, base], [15, 16, base], [17, 17, dk], [18, 19, INK]],
      [[2, 4, INK], [5, 14, dk], [15, 17, INK]],
      [[5, 14, INK]],
    ];
    rows.forEach((spans, y) => {
      for (const [a, b, c] of spans) p.rect(a, y, b - a + 1, 1, c);
    });
    p.toTexture(scene, key, 3);
  }
}

/**
 * Aura atrás do corpo já colorida (`aura_p1/p2`, 110×110, pixel 3×, mesmo desenho da `aura` do Boot):
 * 4 discos sólidos com alpha em degrau por anel (não por pixel), de fora para dentro sombra → base → base
 * → luz. Usar sem `setTint` (a `aura` branca tingida continua existindo para o resto do jogo).
 */
function makeAuras(scene: Phaser.Scene): void {
  for (const n of [1, 2] as const) drawAura(scene, `aura_p${n}`, PLAYER_TONES[n - 1]);
}

function drawAura(scene: Phaser.Scene, key: string, tones: Tones): void {
  if (scene.textures.exists(key)) return;
  {
    const [lt, base, dk] = tones;
    const rings: Array<[number, number, number]> = [[17, 0.18, dk], [14, 0.36, base], [10, 0.62, base], [6, 0.95, lt]];
    const tex = scene.textures.createCanvas(key, 110, 110)!;
    const ctx = tex.getContext();
    for (const [r, a, c] of rings) {
      const p = new Px(36, 36);
      p.disc(18, 18, r, c);
      ctx.globalAlpha = a;
      p.draw(ctx, 1, 1, 3);
    }
    ctx.globalAlpha = 1;
    tex.refresh();
  }
}

/** Largura (grade) da etiqueta padrão `tag_p<n>`. */
const TAG_DEFAULT_W = 40;
/** Altura da placa da etiqueta, em pixels de grade (contorno incluso); o rabicho fica abaixo. */
const TAG_H = 12;
/** Escala do pixel da etiqueta. */
const TAG_S = 2;
/** Origem vertical da etiqueta para o meio da placa cair no ponto da etiqueta (como a pílula antiga). */
export const TAG_ORIGIN_Y = TAG_H / 2 / (TAG_H + 3);

function drawTag(scene: Phaser.Scene, key: string, tones: Tones, w: number): void {
  const [lt, base, dk] = tones;
  const p = new Px(w, TAG_H + 3);
  // Placa com cantos chanfrados (1 px), luz na linha de cima e sombra na de baixo.
  p.rect(1, 1, w - 2, TAG_H - 2, base);
  for (const [x, y] of [[1, 1], [w - 2, 1], [1, TAG_H - 2], [w - 2, TAG_H - 2]]) p.set(x, y, -1);
  p.rect(2, 1, w - 4, 1, lt);
  p.set(2, 2, lt);
  p.rect(2, TAG_H - 2, w - 4, 1, dk);
  p.set(w - 3, TAG_H - 3, dk);
  // Rabicho de 3 px em degraus, centrado (6 → 4 → 2).
  const c = w / 2;
  p.rect(c - 3, TAG_H - 1, 6, 1, dk);
  p.rect(c - 2, TAG_H, 4, 1, dk);
  p.rect(c - 1, TAG_H + 1, 2, 1, dk);
  p.outline(INK);
  p.toTexture(scene, key, TAG_S);
}

/** Tons (luz, base, sombra) de uma cor qualquer de jogador: os da tabela quando é a cor padrão, senão derivados em degrau. */
export function tonesFor(color: number): Tones {
  const known = PLAYER_TONES.find((t) => t[1] === color) ?? EXTRA_TONES.find((t) => t[1] === color);
  if (known) return known;
  const mix = (c: number, to: number, k: number): number => {
    let out = 0;
    for (const sh of [16, 8, 0]) {
      const a = (c >> sh) & 255;
      const b = (to >> sh) & 255;
      out |= Math.round(a + (b - a) * k) << sh;
    }
    return out;
  };
  return [mix(color, 0xffffff, 0.38), color, mix(color, INK, 0.45)];
}

/** Sufixo da chave pela cor: vazio na cor padrão do jogador (mantém `ring_p1` etc.), senão `_<hex>`. */
function colorSuffix(n: 1 | 2, color: number): string {
  return color === PLAYER_TONES[n - 1][1] ? '' : `_${color.toString(16).padStart(6, '0')}`;
}

/**
 * Texturas dos marcadores do jogador `n` na cor REAL dele (ex. P2 laranja com as cores para daltonismo):
 * gera uma vez por cor e devolve as chaves. Na cor padrão as chaves são as de sempre (`ring_p1`, `aura_p1`,
 * `coop_mark_p1`, `tag_p1`); com outra cor, as mesmas com `_<hex>` no fim.
 */
export function markerTextures(scene: Phaser.Scene, n: 1 | 2, color: number): { ring: string; aura: string; mark: string } {
  const sfx = colorSuffix(n, color);
  const tones = tonesFor(color);
  const keys = { ring: `ring_p${n}${sfx}`, aura: `aura_p${n}${sfx}`, mark: `coop_mark_p${n}${sfx}` };
  drawRing(scene, keys.ring, tones);
  drawAura(scene, keys.aura, tones);
  drawMark(scene, keys.mark, n, tones);
  return keys;
}

/**
 * Placa da etiqueta de nome (online / nomes longos) do tamanho do texto, na cor real do jogador:
 * `tag_p<n>[_<hex>]` é a padrão (até ~6 letras em 16 px); mais larga sai com `_w<w>` (uma vez por largura).
 * Origem sugerida `(0.5, TAG_ORIGIN_Y)`: o meio da placa fica no ponto da etiqueta.
 */
export function tagTexture(scene: Phaser.Scene, n: 1 | 2, textWidth: number, color: number = PLAYER_TONES[n - 1][1]): string {
  const w = Math.max(TAG_DEFAULT_W, 2 * Math.ceil((textWidth + 14) / (2 * TAG_S)) + 2);
  const key = `tag_p${n}${colorSuffix(n, color)}${w === TAG_DEFAULT_W ? '' : `_w${w}`}`;
  if (!scene.textures.exists(key)) drawTag(scene, key, tonesFor(color), w);
  return key;
}

/**
 * Marcadores do jogador no coop (idempotente), nas cores padrão: `coop_mark_p*` (escudo "P1/P2"), `ring_p*`
 * (anel dos pés), `aura_p*` (aura colorida) e `tag_p*` (placa para nomes longos). Também roda dentro de
 * `makeCoopArt`. Para a cor real do jogador (daltonismo), use `markerTextures`/`tagTexture` com a cor.
 */
export function makeMarkerArt(scene: Phaser.Scene): void {
  makeMarkers(scene);
  makeRings(scene);
  makeAuras(scene);
  for (const n of [1, 2] as const) if (!scene.textures.exists(`tag_p${n}`)) drawTag(scene, `tag_p${n}`, PLAYER_TONES[n - 1], TAG_DEFAULT_W);
}

/** Osso-balão: caveira inflada (tons do `skull`), laço na cor do jogador e fio. Origem sugerida (0.5, 0.3). */
function makeBalloons(scene: Phaser.Scene): void {
  for (const n of [1, 2] as const) {
    const key = `coop_balloon_p${n}`;
    if (scene.textures.exists(key)) continue;
    const [lt, base, dk] = tones(n);
    const p = new Px(36, 58);
    p.disc(18, 15, 12, BONE);
    p.rect(11, 22, 15, 7, BONE);
    p.rect(12, 29, 13, 2, BONE);
    shade(p, BONE, BONE_L, BONE_D, 2);
    // Brilho de balão (canto de cima à esquerda).
    p.rect(10, 8, 2, 3, 0xffffff);
    p.set(12, 7, 0xffffff);
    // Órbitas, nariz e dentes.
    p.disc(13, 17, 2, SOCKET);
    p.disc(23, 17, 2, SOCKET);
    p.set(12, 16, INK);
    p.set(22, 16, INK);
    p.rect(17, 21, 3, 2, SOCKET);
    for (let x = 14; x <= 22; x += 2) p.set(x, 28, BONE_D);
    // Laço sob o queixo.
    p.rect(15, 31, 7, 3, base);
    p.rect(12, 32, 3, 3, base);
    p.rect(22, 32, 3, 3, base);
    shade(p, base, lt, dk, 1);
    outline2(p);
    // Fio ondulado (1 px, depois do contorno).
    for (let y = 37; y < 58; y++) p.set(18 + Math.round(Math.sin(y * 0.45) * 1.4), y, SOCKET);
    p.toTexture(scene, key, 1);
  }

  // Estouro: 3 quadros (anel de pedaços de osso que se abre e some).
  if (!scene.textures.exists('coop_balloon_pop')) {
    const frames: Px[] = [];
    for (let f = 0; f < 3; f++) {
      const p = new Px(44, 44);
      const r = 8 + f * 6;
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2 + f * 0.3;
        const x = Math.round(22 + Math.cos(a) * r);
        const y = Math.round(22 + Math.sin(a) * r);
        const s = f === 2 ? 1 : 2;
        p.rect(x - 1, y - 1, s + 1, s, k % 2 ? BONE : BONE_D);
        if (f < 2) p.set(x - 1, y - 1, BONE_L);
      }
      if (f === 0) {
        p.disc(22, 22, 4, 0xffffff);
        shade(p, 0xffffff, 0xffffff, BONE_L, 1);
      }
      p.outline(INK);
      frames.push(p);
    }
    sheetTexture(scene, 'coop_balloon_pop', frames, 1);
    if (!scene.anims.exists('coop_balloon_pop'))
      scene.anims.create({ key: 'coop_balloon_pop', frames: scene.anims.generateFrameNumbers('coop_balloon_pop', { start: 0, end: 2 }), frameRate: 14, repeat: 0 });
  }
}

/** O elo de corrente que caiu do céu: ferro velho em 3 tons, com um fio de brilho violeta (2 quadros). */
function makeLink(scene: Phaser.Scene): void {
  if (scene.textures.exists('coop_link')) return;
  const IRON_L = 0xb8c4c8;
  const IRON = 0x7d8a94;
  const IRON_D = 0x4a5560;
  const frames: Px[] = [];
  for (let f = 0; f < 2; f++) {
    // Elo alongado (oval de corrente), haste de ~4 px.
    const p = new Px(26, 40);
    for (let y = 0; y < 40; y++)
      for (let x = 0; x < 26; x++) {
        const dx = (x - 12.5) / 9;
        const dy = (y - 19.5) / 16;
        const r = dx * dx + dy * dy;
        if (r <= 1 && r >= 0.42) p.set(x, y, IRON);
      }
    shade(p, IRON, IRON_L, IRON_D, 2);
    // Marcas de ferrugem/runa: dois riscos violetas (a ligação com os selos, sem explicar).
    p.set(5, 18, 0x9a5ac0);
    p.set(5, 19, 0x9a5ac0);
    p.set(19, 22, 0x6a3a8a);
    // Emenda gasta do lado direito (onde o elo se partiu da corrente).
    p.rect(19, 9, 2, 2, IRON_D);
    if (f === 1) {
      // Brilho que corre: estrela de 4 pontas no alto à esquerda.
      p.rect(7, 6, 1, 5, 0xffffff);
      p.rect(5, 8, 5, 1, 0xffffff);
      p.set(7, 8, 0xe8d0ff);
    }
    outline2(p);
    frames.push(p);
  }
  sheetTexture(scene, 'coop_link', frames, 1);
  if (!scene.anims.exists('coop_link'))
    scene.anims.create({ key: 'coop_link', frames: [{ key: 'coop_link', frame: 0, duration: 1400 }, { key: 'coop_link', frame: 1, duration: 160 }], repeat: -1 });
}

/** Osso de forma em voo (o passe) e rastro de faíscas na cor de quem lançou. */
function makePassArt(scene: Phaser.Scene): void {
  if (!scene.textures.exists('coop_formbone')) {
    const p = new Px(32, 16);
    bone(p, 3, 28, 8, BONE);
    shade(p, BONE, BONE_L, BONE_D, 1);
    outline2(p);
    p.toTexture(scene, 'coop_formbone', 1);
  }
  for (const n of [1, 2] as const) {
    const key = `coop_trail_p${n}`;
    if (scene.textures.exists(key)) continue;
    const [lt, base, dk] = tones(n);
    // 3 quadros: losango grande → médio → ponto (para partícula/rastro que encolhe).
    const frames: Px[] = [];
    for (let f = 0; f < 3; f++) {
      const p = new Px(12, 12);
      const r = 4 - f * 1.5;
      for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) if (Math.abs(x - 5.5) + Math.abs(y - 5.5) <= r) p.set(x, y, base);
      shade(p, base, lt, dk, 1);
      if (f === 0) p.set(5, 4, 0xffffff);
      p.outline(INK);
      frames.push(p);
    }
    sheetTexture(scene, key, frames, 1);
  }
}

/** Indicador de alvo do troll: balão de "!" âmbar com ponta para baixo (fica entre a cabeça e o marcador). */
function makeTarget(scene: Phaser.Scene): void {
  if (scene.textures.exists('coop_target')) return;
  const AMB_L = 0xffe08a;
  const AMB = 0xf2b33d;
  const AMB_D = 0xb06a1e;
  const p = new Px(24, 28);
  p.disc(12, 11, 9, AMB);
  for (let j = 0; j < 5; j++) p.rect(10 + Math.floor(j / 2), 20 + j, 4 - 2 * Math.floor(j / 2), 1, AMB);
  shade(p, AMB, AMB_L, AMB_D, 2);
  p.rect(11, 5, 3, 8, 0x7a2a1a);
  p.rect(11, 15, 3, 3, 0x7a2a1a);
  outline2(p);
  p.toTexture(scene, 'coop_target', 1);
}

/** Vidas da dupla (HUD): dois ossos cruzados, um azul (Pico) e um vermelho (Bolota) amarrados no meio. */
function makeLivesIcon(scene: Phaser.Scene): void {
  if (scene.textures.exists('coop_lives')) return;
  const [l1, b1, d1] = tones(1);
  const [l2, b2, d2] = tones(2);
  const p = new Px(34, 34);
  // Osso 1 (diagonal \): pontas de osso, haste com fita azul.
  const diag = (dir: 1 | -1, band: number): void => {
    for (let t = 4; t <= 29; t++) {
      const x = dir === 1 ? t : 33 - t;
      p.rect(x - 1, t - 1, 3, 3, t > 11 && t < 22 ? band : BONE);
    }
    for (const [x, y] of dir === 1 ? [[3, 6], [6, 3], [27, 30], [30, 27]] : [[30, 6], [27, 3], [6, 30], [3, 27]]) p.disc(x, y, 2, BONE);
  };
  diag(1, b1);
  diag(-1, b2);
  shade(p, BONE, BONE_L, BONE_D, 1);
  shade(p, b1, l1, d1, 1);
  shade(p, b2, l2, d2, 1);
  // Nó no cruzamento (as duas cores juntas).
  p.rect(15, 15, 2, 4, b1);
  p.rect(17, 15, 2, 4, b2);
  outline2(p);
  p.toTexture(scene, 'coop_lives', 1);
}

/**
 * Visão de longe (`coop_3`, cena `'v'`): Hex, encapuzada e de costas, com o cajado, de pé sobre uma
 * nuvenzinha roxa baixa (3 linhas de pixel) — ela não anda, flutua. Embaixo da nuvem, a caveira
 * pequena (Ossian). Peça de horizonte em 2×, como o resto da arte do coop (pixel de 2 px na tela,
 * contorno de 1 px na grade = 2 px na tela), ~48×52 px: o mesmo tamanho da versão anterior.
 */
function makeVision(scene: Phaser.Scene): void {
  if (scene.textures.exists('coop_vision')) return;
  const PUR_L = 0x9a5ac0;
  const PUR = 0x6a3a8a;
  const PUR_D = 0x3e2058;
  const CLOUD_L = 0xc9a2e8;
  const CLOUD = 0x9a6ac8;
  const CLOUD_D = 0x5e3a8a;
  const p = new Px(24, 26);
  // Manto em sino (a barra some dentro da nuvem) + capuz pontudo virado para a direita.
  for (let y = 7; y < 16; y++) {
    const half = Math.round(2 + (y - 7) * 0.4);
    p.rect(10 - half, y, half * 2, 1, PUR);
  }
  p.disc(10, 5, 3, PUR);
  p.rect(11, 1, 1, 2, PUR);
  p.rect(12, 2, 1, 2, PUR);
  shade(p, PUR, PUR_L, PUR_D, 1);
  // Rosto escondido no capuz.
  p.rect(8, 5, 2, 2, PUR_D);
  // Cajado com brilho na ponta.
  p.rect(16, 3, 1, 12, 0x6d5e51);
  p.set(16, 2, 0xc890ff);
  p.set(15, 2, 0xffffff);
  // Nuvem baixa: 3 linhas, com dois "caroços" em cima.
  p.rect(4, 14, 4, 1, CLOUD);
  p.rect(13, 14, 5, 1, CLOUD);
  p.rect(2, 15, 20, 1, CLOUD);
  p.rect(1, 16, 22, 1, CLOUD);
  p.rect(3, 17, 18, 1, CLOUD);
  shade(p, CLOUD, CLOUD_L, CLOUD_D, 1);
  // Caveira pequena embaixo da nuvem, olhando para cima.
  p.disc(11, 22, 2, BONE);
  p.rect(10, 24, 3, 1, BONE);
  shade(p, BONE, BONE_L, BONE_D, 1);
  p.set(10, 22, SOCKET);
  p.set(12, 22, SOCKET);
  p.outline(INK);
  p.toTexture(scene, 'coop_vision', 2);
}

/**
 * Casulos de `coop_3` c2 (o `cocoon` do jogo na mesma escala 2×): vazio (descendo no fio), com Bolota (gorro na
 * cor do P2, bigode aberto) e com Pico (elmo e orelhas do goblin, lenço na cor do P1). Cores de pele, elmo e aba
 * tiradas das folhas `goblin_idle`/`gnome_idle`. Refeitos quando a cor do jogador muda (ver `freshColors`).
 */
function makeCocoons(scene: Phaser.Scene): void {
  const SILK = 0xeef6f8;
  /** Ovo de seda com o pé na última linha; `bare`: linhas do alto sem faixas (onde a cabeça sai). */
  const shell = (h: number, bare: number): Px => {
    const p = new Px(44, h);
    const cy = h - 16.5;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < 44; x++) {
        const dx = (x - 21.5) / 12.5;
        const dy = (y - cy) / 15.5;
        if (dx * dx + dy * dy <= 1) p.set(x, y, SILK);
      }
    shade(p, SILK, 0xffffff, 0xb9c6cc, 2);
    for (let k = -24; k < 60; k += 5)
      for (let x = 0; x < 44; x++) {
        const y = k + Math.round(x * 0.5);
        if (y > bare && p.get(x, y) !== -1) p.set(x, y, 0x9aa8b0);
      }
    return p;
  };
  const done = (p: Px, key: string) => {
    p.outline(INK);
    p.toTexture(scene, key, 2);
  };
  if (!scene.textures.exists('coop_cocoon')) done(shell(34, 3), 'coop_cocoon');
  if (!scene.textures.exists('coop_cocoon_bolota')) {
    const p = shell(46, 25);
    const pal = palette('bolota');
    const [cap, capL, capD] = [pal[0xef6735], pal[0xf7bd90], pal[0x975454]];
    const SKIN = 0xefe1ab;
    // Gorro alto, com a ponta dobrada.
    for (let j = 0; j < 10; j++) {
      const half = 2 + Math.round(j * 0.75);
      p.rect(22 - half, 5 + j, half * 2, 1, cap);
      p.rect(22 - half, 5 + j, Math.max(1, Math.round(half * 0.6)), 1, capD);
      p.set(21 + half, 5 + j, capD);
    }
    p.rect(18, 2, 2, 2, cap);
    p.rect(19, 3, 3, 2, cap);
    p.rect(23, 8, 1, 3, capL);
    p.rect(24, 11, 1, 2, capL);
    // Aba, orelhas e nariz.
    p.rect(11, 15, 22, 2, 0xc8a876);
    p.rect(9, 14, 3, 3, SKIN);
    p.rect(32, 13, 3, 3, SKIN);
    // Bigode aberto, mais largo que o casulo, e a barba entrando na seda.
    for (const [x, y, w] of [[6, 17, 6], [9, 18, 11], [14, 19, 7], [24, 17, 9], [24, 18, 11], [32, 16, 6], [36, 15, 3], [24, 19, 6]] as const) p.rect(x, y, w, 1, 0xffffff);
    p.rect(15, 20, 14, 2, 0x9cbeaa);
    p.rect(16, 22, 12, 1, 0xffffff);
    p.rect(18, 23, 8, 1, 0xffffff);
    p.rect(20, 16, 5, 3, SKIN);
    p.rect(20, 19, 5, 1, INK);
    done(p, 'coop_cocoon_bolota');
  }
  if (!scene.textures.exists('coop_cocoon_pico')) {
    const p = shell(46, 27);
    const [lt, mid, dk] = tones(1);
    const SKIN = 0x43716b;
    const EAR = 0x96d562;
    const IRON = 0x9cbeaa;
    const IRON_D = 0x698f8c;
    // Orelhas compridas, para fora.
    for (const s of [-1, 1]) {
      const at = (d: number) => (s < 0 ? 12 - d : 31 + d);
      for (let d = 0; d < 7; d++) p.rect(at(d), 14 - Math.floor(d / 2), 1, d < 4 ? 3 : 2, d < 2 ? SKIN : EAR);
    }
    // Cara larga.
    p.rect(13, 13, 18, 9, SKIN);
    p.rect(14, 22, 16, 1, SKIN);
    // Elmo redondo, com a crista no meio e rebites.
    for (let j = 0; j < 11; j++) {
      const half = [4, 6, 8, 9, 10, 10, 11, 11, 11, 11, 10][j];
      p.rect(22 - half, 3 + j, half * 2, 1, IRON);
      p.rect(22 - half, 3 + j, j < 2 ? 1 : 3, 1, IRON_D);
      p.rect(20 + half, 3 + j, 2, 1, IRON_D);
    }
    p.rect(21, 3, 2, 11, IRON_D);
    p.rect(21, 3, 1, 9, INK);
    p.rect(16, 6, 3, 2, 0xd3edc3);
    p.rect(25, 6, 2, 1, 0xd3edc3);
    for (const x of [15, 18, 25, 28]) p.set(x, 12, INK);
    // Olhos arregalados e a dentadura.
    for (const x of [15, 25]) {
      p.rect(x, 14, 4, 4, INK);
      p.rect(x + 1, 15, 2, 2, 0xd3edc3);
    }
    p.rect(20, 16, 4, 2, 0x2f5450);
    p.rect(15, 19, 14, 3, INK);
    for (let x = 16; x < 28; x += 3) p.rect(x, 19, 2, 1, 0xd3edc3), p.rect(x + 1, 21, 2, 1, 0xd3edc3);
    // Lenço na cor do Pico.
    p.rect(11, 23, 22, 3, mid);
    shade(p, mid, lt, dk, 1);
    done(p, 'coop_cocoon_pico');
  }
}

// ------------------------------------------------------------------
// Troll do Vau (chefe do coop): meia-lua na cor do alvo e avisos no chão
// ------------------------------------------------------------------

/**
 * Meia-lua da frente do troll já colorida (sem tint/alpha): `guard_arc_p1/p2`, `Px(24,66)` em 3× = 72×198,
 * na altura do `TROLL.hurtH` e na largura do `guard_arc`. Mesmo traço da `makeGuardArc` (BootScene): faixa de
 * 4 pixels (1 luz por fora, 2 base, 1 sombra por dentro), contorno de 1 pixel e brilho nas pontas.
 * Virada para a direita (a cena vira com `flipX`).
 */
function makeTrollArcs(scene: Phaser.Scene): void {
  for (const n of [1, 2] as const) {
    const key = `guard_arc_p${n}`;
    if (scene.textures.exists(key)) continue;
    const [lt, base, dk] = tones(n);
    const p = new Px(24, 66);
    const cx = -19;
    const cy = 33;
    const lim = 0.87;
    for (let y = 0; y < 66; y++)
      for (let x = 0; x < 24; x++) {
        const dx = x + 0.5 - cx;
        const dy = y + 0.5 - cy;
        if (Math.abs(Math.atan2(dy, dx)) > lim) continue;
        const d = Math.hypot(dx, dy);
        if (d >= 39.5 && d < 40.5) p.set(x, y, lt);
        else if (d >= 37.5 && d < 39.5) p.set(x, y, base);
        else if (d >= 36.5 && d < 37.5) p.set(x, y, dk);
      }
    p.outline(INK);
    for (const sy of [1, -1]) {
      const a = sy * (lim - 0.03);
      p.set(cx + Math.cos(a) * 38.5 - 0.5, cy + Math.sin(a) * 38.5 - 0.5, 0xffffff);
    }
    p.toTexture(scene, key, 3);
  }
}

/**
 * Avisos do troll, todos em pixel 3×:
 * - `troll_warn`: faixa de chão ladrilhável `Px(16,6)` (48×18), listras diagonais `0xff4a3a/0x8f2430` com
 *   contorno em cima; 3 quadros (rala, média, cheia) para a pancada que vai chegando.
 * - `troll_arrow`: seta dupla `»` (30×27), 2 quadros (acesa `0xffb03a`/sombra `0xb06a1e`, apagada) para a investida.
 * - `troll_shadow`: sombra da pedra em elipse de degraus, 3 quadros que crescem (84×24; tingir nada, preto puro).
 */
function makeTrollWarn(scene: Phaser.Scene): void {
  if (!scene.textures.exists('troll_warn')) {
    const RED = 0xff4a3a;
    const RED_D = 0x8f2430;
    const frames: Px[] = [];
    for (let f = 0; f < 3; f++) {
      const p = new Px(16, 6);
      p.rect(0, 0, 16, 1, INK);
      for (let y = 1; y < 6; y++)
        for (let x = 0; x < 16; x++) {
          const d = (x + y) % 8;
          if (f === 2) p.set(x, y, d % 4 < 2 ? RED : RED_D);
          else if (d < 2) p.set(x, y, RED);
          else if (f === 1 && d < 4) p.set(x, y, RED_D);
        }
      frames.push(p);
    }
    sheetTexture(scene, 'troll_warn', frames, 3);
  }
  if (!scene.textures.exists('troll_arrow')) {
    const frames: Px[] = [];
    for (const [c, d] of [[0xffb03a, 0xb06a1e], [0xb06a1e, 0x6a3a14]] as const) {
      const p = new Px(10, 9);
      for (let y = 0; y < 7; y++) {
        const x0 = 3 - Math.abs(y - 3);
        p.rect(1 + x0, 1 + y, 2, 1, c);
        p.rect(4 + x0, 1 + y, 2, 1, c);
      }
      // Sombra embaixo de cada traço (luz de cima).
      for (let y = 8; y >= 0; y--) for (let x = 0; x < 10; x++) if (p.get(x, y) === c && p.get(x, y + 1) === -1) p.set(x, y, d);
      p.outline(INK);
      frames.push(p);
    }
    sheetTexture(scene, 'troll_arrow', frames, 3);
  }
  if (!scene.textures.exists('troll_shadow')) {
    const frames: Px[] = [];
    for (const [rx, ry] of [[7, 2], [10, 3], [13, 3.6]] as const) {
      const p = new Px(28, 8);
      for (let y = 0; y < 8; y++)
        for (let x = 0; x < 28; x++) {
          const dx = (x + 0.5 - 14) / rx;
          const dy = (y + 0.5 - 4) / ry;
          if (dx * dx + dy * dy <= 1) p.set(x, y, 0x000000);
        }
      frames.push(p);
    }
    sheetTexture(scene, 'troll_shadow', frames, 3);
  }
}

/** Arte do Troll do Vau (meia-lua por jogador e avisos). Também entra em `makeCoopArt`. */
export function makeTrollArt(scene: Phaser.Scene): void {
  makeTrollArcs(scene);
  makeTrollWarn(scene);
}

/** A cor do P2 mudou desde a última vez (ajuste de daltonismo): as peças que a usam saem para serem refeitas. */
let lastP2: number | undefined;
function freshColors(scene: Phaser.Scene): void {
  const now = PLAYER_TINT[1];
  if (lastP2 !== undefined && lastP2 !== now)
    for (const k of scene.textures.getTextureKeys()) {
      if (!/^bolota_|^(coop_balloon|coop_trail|guard_arc)_p2$|^coop_(lives|bones|bones_p|link|cocoon_bolota|cocoon_pico)$/.test(k)) continue;
      if (scene.anims.exists(k)) scene.anims.remove(k);
      scene.textures.remove(k);
    }
  lastP2 = now;
}

/** Gera toda a arte do coop (uma vez). Chamar ao entrar no coop (GameScene/CoopScene `create`). */
export function makeCoopArt(scene: Phaser.Scene): void {
  freshColors(scene);
  makeTrollArt(scene);
  makeMarkerArt(scene);
  makeBalloons(scene);
  makeLink(scene);
  makePassArt(scene);
  makeTarget(scene);
  makeLivesIcon(scene);
  makeVision(scene);
  makeCocoons(scene);
  makeCoopSkins(scene);
}

/** Chaves de textura que este arquivo cria (para quem precisa liberar/conferir). */
export const COOP_TEXTURES = [
  'coop_mark_p1',
  'coop_mark_p2',
  'ring_p1',
  'ring_p2',
  'aura_p1',
  'aura_p2',
  'tag_p1',
  'tag_p2',
  'coop_balloon_p1',
  'coop_balloon_p2',
  'coop_balloon_pop',
  'coop_link',
  'coop_formbone',
  'coop_trail_p1',
  'coop_trail_p2',
  'coop_target',
  'coop_lives',
  'coop_vision',
  'coop_cocoon',
  'coop_cocoon_pico',
  'coop_cocoon_bolota',
  'pico_idle',
  'pico_run',
  'pico_attack',
  'bolota_idle',
  'bolota_run',
  'bolota_attack',
  'pico_avatar',
  'bolota_avatar',
  'guard_arc_p1',
  'guard_arc_p2',
  'troll_warn',
  'troll_arrow',
  'troll_shadow',
] as const;
