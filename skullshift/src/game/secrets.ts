/**
 * Escadas e segredos do cenário, em funções puras (sem Phaser): alargar a plataforma onde a
 * escada chega, a cor da escada em cada mundo e onde esconder um pé de feijão ou uma passagem
 * por dentro do terreno.
 */

export type Seg = [start: number, n: number, h: number];

const TILE = 64;

/** Altura do chão no tile (global), ou null num buraco. */
export function groundAt(segs: ReadonlyArray<readonly [number, number, number?]>, t: number): number | null {
  for (const [a, n, h] of segs) if (t >= a && t < a + n) return h ?? 0;
  return null;
}

/** O tile (global) está dentro de alguma plataforma flutuante (de qualquer altura)? */
function floatAt(floats: ReadonlyArray<readonly [number, number, number?]>, t: number, skip?: readonly [number, number, number?]): boolean {
  return floats.some((f) => f !== skip && t >= f[0] && t < f[0] + f[1]);
}

/**
 * A plataforma onde cada escada chega fica 1 tile mais larga de cada lado (dá onde pisar ao sair
 * da escada). Não entra num paredão da mesma altura ou mais alto, não encosta em outra plataforma
 * e não sai da fase.
 */
export function widenLadderFloats(floats: Seg[], segments: ReadonlyArray<readonly [number, number, number?]>, ladders: Array<[tile: number, toH: number]>, tiles: number): Seg[] {
  const out = floats.map((f) => [...f] as Seg);
  for (const [t, toH] of ladders) {
    const f = out.find((x) => x[2] === toH && t >= x[0] && t < x[0] + x[1]);
    if (!f) continue;
    const free = (c: number) => c >= 0 && c < tiles && (groundAt(segments, c) ?? -1) < toH && !floatAt(out, c, f) && !floatAt(out, c - 1, f) && !floatAt(out, c + 1, f);
    if (free(f[0] - 1)) {
      f[0] -= 1;
      f[1] += 1;
    }
    if (free(f[0] + f[1])) f[1] += 1;
  }
  return out;
}

export interface LadderPalette {
  id: string;
  /** Madeira: luz, meio, sombra, fundo. */
  wood: [number, number, number, number];
  /** Amarração: luz, sombra. */
  rope: [number, number];
  /** Cipó: luz, meio, sombra. */
  vine: [number, number, number];
  /** Florzinhas no cipó (opcional). */
  flower?: number;
}

const PALETTES: Record<string, LadderPalette> = {
  grass: { id: 'grass', wood: [0xe8b26c, 0xc07d45, 0x8f5532, 0x6a3a22], rope: [0xeed9a4, 0xb39463], vine: [0x8fd45e, 0x5ea640, 0x34702f] },
  forest: { id: 'forest', wood: [0xb98a5a, 0x8c5f3a, 0x5f3d26, 0x40281a], rope: [0xd9c48e, 0x9c8758], vine: [0x6fbf4a, 0x3f8a32, 0x22561f], flower: 0xf2e46a },
  cave: { id: 'cave', wood: [0xa8b4c4, 0x7c889c, 0x566173, 0x3a4152], rope: [0xcfd6dc, 0x8f9aa6], vine: [0x6fd6c0, 0x3ba08f, 0x1f6660] },
  prairie: { id: 'prairie', wood: [0xf2d08a, 0xd4a55a, 0xa57839, 0x7a5426], rope: [0xfff0bf, 0xc9b27a], vine: [0xb8e070, 0x86b847, 0x55802c], flower: 0xffffff },
  // Mina: a madeira das vigas (`mine_brace`) e sem cipó; o enrolado usa a cor da corda.
  mine: { id: 'mine', wood: [0xa8743f, 0x8a5a35, 0x5a3a22, 0x3a2416], rope: [0xd9c48e, 0x9c8758], vine: [0xd9c48e, 0xbba673, 0x9c8758] },
  sand: { id: 'sand', wood: [0xf0e2c4, 0xcdb896, 0x9e8a6a, 0x6e5f49], rope: [0xfff4d8, 0xc8b48a], vine: [0x7fd0a0, 0x3f9c74, 0x23664c] },
  ship: { id: 'ship', wood: [0xc08458, 0x8e5636, 0x633620, 0x452212], rope: [0xf2e2b0, 0xb79f6c], vine: [0x88c070, 0x557f45, 0x34522b] },
  sky: { id: 'sky', wood: [0xfbf6ec, 0xe2d6c2, 0xb8a990, 0x8a7a64], rope: [0xffe3a8, 0xc9a46a], vine: [0xa6e88a, 0x6cc25e, 0x3f8a42], flower: 0xff9fd0 },
  swamp: { id: 'swamp', wood: [0x9e9a62, 0x75703f, 0x4f4b2a, 0x35321c], rope: [0xc9c28c, 0x8c8657], vine: [0xa9c44e, 0x738f2e, 0x45591c], flower: 0xd6a2ff },
  volcano: { id: 'volcano', wood: [0x8a6a5e, 0x5e4540, 0x3e2c2a, 0x271a1a], rope: [0xffb15c, 0xc0602a], vine: [0xff9c4a, 0xd0562a, 0x8a2a1c] },
};

const BY_TILES: Record<string, string> = {
  tilemap: 'grass',
  tiles_forest: 'forest',
  tiles_cave: 'cave',
  tiles_mine: 'mine',
  tiles_prairie: 'prairie',
  tiles_sand: 'sand',
  tiles_ship: 'ship',
  tiles_sky: 'sky',
  tiles_swamp: 'swamp',
  tiles_volcano: 'volcano',
};

/** Cores da escada para o conjunto de tiles da fase (grama quando não conhece). */
export function ladderPalette(tiles: string): LadderPalette {
  return PALETTES[BY_TILES[tiles] ?? 'grass'];
}

export type SecretKind = 'vine' | 'hollow';

export interface SecretSpot {
  kind: SecretKind;
  /** Tile (global) do pé de feijão / começo da passagem. */
  tile: number;
  /** Altura do chão ali. */
  ground: number;
  /** Altura da plataforma escondida (pé de feijão) ou do topo do monte (passagem). */
  toH: number;
}

/**
 * Onde esconder um segredo: chão plano e livre (nada por cima), longe do 1º e do último cenário e
 * de prédios/placas (`avoid`, em px). A semente escolhe entre os lugares bons, sempre o mesmo.
 */
export function findSecretSpot(o: {
  segments: ReadonlyArray<readonly [number, number, number?]>;
  floats: ReadonlyArray<readonly [number, number, number?]>;
  tiles: number;
  kind: SecretKind;
  seed: number;
  avoid?: Array<[number, number]>;
}): SecretSpot | null {
  const { segments, floats, tiles, kind } = o;
  const avoid = o.avoid ?? [];
  // Pé de feijão: 3 tiles planos e a plataforma (4 tiles) livre por cima. Passagem: monte de 3
  // tiles com 1 de folga de cada lado, tudo plano. Tudo dentro de um cenário só (a câmera trava).
  const [left, right] = kind === 'vine' ? [3, 3] : [1, 3];
  const ok: SecretSpot[] = [];
  for (let t = 20; t < tiles - 20; t++) {
    const scr = Math.floor(t / 20) * 20;
    if (t - left < scr + 1 || t + right > scr + 18) continue;
    const g = groundAt(segments, t);
    if (g === null) continue;
    const toH = kind === 'vine' ? Math.min(g + 4, 5) : g + 2;
    if (kind === 'vine' && toH - g < 3) continue;
    const flat = kind === 'vine' ? [t - 1, t + 1] : [t - 1, t + 3];
    let good = true;
    for (let c = flat[0]; c <= flat[1] && good; c++) if (groundAt(segments, c) !== g) good = false;
    for (let c = t - left; c <= t + right && good; c++) {
      if ((groundAt(segments, c) ?? -1) >= toH - 1) good = false;
      else if (floats.some(([a, n, h]) => c >= a && c < a + n && (h ?? 0) <= toH + 2)) good = false;
    }
    if (!good) continue;
    const x0 = (t - left) * TILE;
    const x1 = (t + right + 1) * TILE;
    if (avoid.some(([a, b]) => x1 > a && x0 < b)) continue;
    ok.push({ kind, tile: t, ground: g, toH });
  }
  if (!ok.length) return null;
  // Prefere o meio dos trechos (sorteio estável pela semente).
  const i = Math.abs(Math.imul(o.seed + 1, 2654435761) >>> 0) % ok.length;
  return ok[i];
}
