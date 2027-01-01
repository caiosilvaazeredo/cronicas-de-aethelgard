import Phaser from 'phaser';
import { say } from './buttons';
import { lang, noTr } from '../i18n';
import { worldPx } from '../ui/fit';
import { inputMode } from '../ui/hotkey';
import { HOUSE_SPECS, drawHouse, houseWidth, type HouseDoor } from './houses';
import { BODY_FONT, DEATH_Y, DEPTH, FLOOR_Y, GRASS_Y, H, TILE, W, WATER_Y } from '../config';
import type { CharId, EnemyId, ItemId } from './characters';
import type { PuzzleDef } from './puzzle';
import type { SeaDef } from './sea';
import type { FieldDef } from './field';
import { bldOfColor, bldKeysIn } from './bld';
import { bakeGfx } from './bake';
import { HORIZON, backdropOf, type BackdropItem } from './backdrop';
import { makeFloatPlank, makeMineBrace, makeEmberIsle, makeSanctuary, makeWindmillBlades } from './backdropart';

/** Altura do desenho do tablado flutuante (textura fplank_*). */
const FPLANK_H = 24;
import { makeShipArt } from './seaart';
import { makeProps } from './propart';

const INK_C = 0x1d1a2b;
import { cullArea } from './cull';
import { frameBottom, seat } from './foot';
import { widenLadderFloats } from './secrets';
import { Px, makeFloatBrace } from '../ui/pixelart';
import { textPx } from './settings';

/** Tons do chão de nuvem jogável (luz, corpo, sombra, base). */
type CloudPal = { light: number; base: number; shade: number; deep: number };

/**
 * Chão de nuvem em pixel art (S=2), em peças de 1 tile como os `fplank_*`: para cada coluna
 * (0 ponta esquerda, 1 meio repetível, 2 ponta direita, 3 peça única) há o topo com pufes
 * (`_t`), o miolo que se repete na vertical (`_m`) e a base recortada em pufes (`_b`).
 * Topo: 64×32 a partir de `top - 20`; base: 64×32 a partir de `bottom - 18`.
 */
function makeCloudFloor(scene: Phaser.Scene, name: string, pal: CloudPal): void {
  if (scene.textures.exists(`ecloud_${name}_b3`)) return;
  const draw = (tiles: number, part: 't' | 'm' | 'b'): Px => {
    const W = tiles * 32;
    const H = part === 'm' ? 8 : 16;
    const p = new Px(W, H);
    const xL = 2;
    const xR = W - 3;
    const inBody = (x: number) => x >= xL && x <= xR;
    if (part === 't') {
      // Corpo com cantos de cima arredondados em degrau.
      for (let y = 7; y < H; y++) {
        const cut = y < 9 ? 2 : y < 10 ? 1 : 0;
        p.rect(xL + cut, y, xR - xL + 1 - cut * 2, 1, pal.base);
      }
      // Pufes do topo, raios alternados (5 e 7) e alturas um pouco diferentes.
      const puffs: Array<[number, number, number]> = [];
      for (let k = 0; k < tiles; k++) puffs.push([32 * k + 8, 9, 5], [32 * k + 22, 8, 7]);
      for (const [cx, cy, r] of puffs) p.disc(cx, cy, r, pal.base);
      // Luz no quarto de cima à esquerda de cada pufe e na linha de cima do corpo.
      for (const [cx, cy, r] of puffs)
        for (let y = cy - r; y <= cy; y++)
          for (let x = cx - r; x <= cx; x++) {
            const dx = x - cx, dy = y - cy;
            if (dx * dx + dy * dy <= (r - 1) * (r - 1) && dx + dy <= -Math.ceil(r * 0.6)) p.paintIf(x, y, pal.light);
          }
      for (let x = 0; x < W; x++) if (p.get(x, 7) === pal.base && p.get(x, 6) === -1) p.set(x, 7, pal.light);
      // Arco de sombra sob cada pufe (no lugar das bolinhas).
      for (const [cx, cy, r] of puffs) {
        const yb = Math.min(H - 1, cy + r);
        for (const dx of [-1, 0, 1]) p.paintIf(cx + dx, yb, pal.shade);
        p.paintIf(cx - 2, yb - 1, pal.shade);
        p.paintIf(cx + 2, yb - 1, pal.shade);
      }
      p.outline(INK_C);
    } else if (part === 'm') {
      p.rect(xL, 0, xR - xL + 1, H, pal.base);
      p.rect(xL, 0, 1, H, pal.light);
      p.rect(xR, 0, 1, H, pal.shade);
      p.rect(xL - 1, 0, 1, H, INK_C);
      p.rect(xR + 1, 0, 1, H, INK_C);
    } else {
      // Corpo que escurece para baixo e termina em pufes irregulares.
      for (let y = 0; y < 8; y++) {
        const cut = y > 6 ? 2 : y > 5 ? 1 : 0;
        p.rect(xL + cut, y, xR - xL + 1 - cut * 2, 1, pal.base);
      }
      const puffs: Array<[number, number, number]> = [];
      for (let k = 0; k < tiles; k++) puffs.push([32 * k + 6, 8, 5], [32 * k + 17, 9, 6], [32 * k + 27, 8, 4]);
      for (const [cx, cy, r] of puffs)
        for (let y = cy; y <= cy + r; y++)
          for (let x = cx - r; x <= cx + r; x++) {
            const dx = x - cx, dy = y - cy;
            if (inBody(x) && dx * dx + dy * dy <= r * r + r * 0.6) p.set(x, y, pal.base);
          }
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) {
          if (p.get(x, y) === -1) continue;
          if (p.get(x, y + 1) === -1) p.set(x, y, pal.deep);
          else if (y >= 2 + ((x >> 2) & 1)) p.set(x, y, pal.shade);
          else if (x === xL) p.set(x, y, pal.light);
        }
      p.outline(INK_C);
      // A fileira de cima emenda no miolo: o contorno das laterais sobe reto até ali.
      p.set(xL - 1, 0, INK_C);
      p.set(xR + 1, 0, INK_C);
    }
    return p;
  };
  const cut = (src: Px, from: number): Px => {
    const q = new Px(32, src.h);
    for (let y = 0; y < src.h; y++) for (let x = 0; x < 32; x++) q.data[y * 32 + x] = src.get(from + x, y);
    return q;
  };
  for (const part of ['t', 'm', 'b'] as const) {
    const row = draw(3, part);
    for (let c = 0; c < 3; c++) cut(row, c * 32).toTexture(scene, `ecloud_${name}_${part}${c}`, 2);
    draw(1, part).toTexture(scene, `ecloud_${name}_${part}3`, 2);
  }
}

/** Altura das pontas claras dos pilares de rocha (topo de cada tile de rocha) e do miolo liso. */
/** Pedra na água com espuma (1 a 4); a 1 é a 'water_rocks' original. */
export function waterRock(n: number): string {
  return n <= 1 ? 'water_rocks' : `water_rocks${n}`;
}

/**
 * Cada mundo tem a sua árvore (e o toco dela): Bosque = pinheiro claro, Pradaria = árvore
 * redonda, Lagoa = árvore de outono; Maré e o resto, o pinheiro escuro ('tree').
 */
const AREA_TREE: Record<string, number> = { bosque: 2, pradaria: 3, lagoa: 4 };
let decoTree = 1;
/** Mundo da fase que vai ser montada (o GameScene avisa antes de criar a Level). */
export function setDecoArea(area: string | undefined): void {
  decoTree = (area && AREA_TREE[area]) || 1;
}
const treeKey = (n = decoTree): string => (n === 1 ? 'tree' : `tree${n}`);
/** Árvore de um mundo (para o mapa do mundo e o mapa da área). */
export const areaTree = (area: string): string => treeKey(AREA_TREE[area] || 1);
const stumpKey = (n = decoTree): string => (n === 1 ? 'stump' : `stump${n}`);

const CLIFF_CAP = 6;
const CLIFF_BODY = 44;
/**
 * Pedaços do tile de rocha (fileiras 4 e 5 do tileset) para montar um paredão contínuo:
 * `cap` = pontas de cima, `body` = miolo (repete sem emenda), `base` = tile da última fileira
 * sem as pontas (termina na espuma). Cada coluna de tile (borda esquerda, meio, direita, única).
 */
function cliffFrames(s: Phaser.Scene, key: string, col: number): { cap: string; body: string; base: string } {
  const tex = s.textures.get(key);
  const names = { cap: `cliff_cap_${col}`, body: `cliff_body_${col}`, base: `cliff_base_${col}` };
  if (!tex.has(names.cap)) {
    const T = 64;
    const x = col * T;
    tex.add(names.cap, 0, x, 4 * T, T, CLIFF_CAP);
    tex.add(names.body, 0, x, 4 * T + CLIFF_CAP, T, CLIFF_BODY);
    tex.add(names.base, 0, x, 5 * T + CLIFF_CAP, T, T - CLIFF_CAP);
  }
  return names;
}


/**
 * Plataforma: início e comprimento em tiles de 64px (locais à tela, 0..19) e altura h
 * (em tiles acima do chão base). Plataformas altas são blocos maciços: dá para subir
 * pulando e elas bloqueiam pelos lados.
 */
export type Segment = [start: number, length: number, h?: number];

/** Cor das construções por tileset (o reino de cada área). */
const BUILDING_COLOR: Record<string, string> = {
  tilemap: 'blue',
  tiles_sand: 'blue',
  tiles_ship: 'blue',
  tiles_prairie: 'yellow',
  tiles_forest: 'purple',
  tiles_swamp: 'black',
  tiles_mine: 'yellow',
  tiles_volcano: 'red',
  tiles_sky: 'red',
  tiles_cave: 'black',
};
/** Construções que uma fase pode desenhar (a cor do reino da área, mais as fixas de alguns cenários). */
export function bldKeysForLevel(def: LevelDef): string[] {
  const color = BUILDING_COLOR[def.tiles ?? 'tilemap'] ?? 'blue';
  return [...bldOfColor(color), 'bld_black_tower', 'bld_red_tower', 'bld_yellow_house1', 'bld_yellow_house2', 'bld_yellow_house3', ...bldKeysIn(def)];
}
/** Onde fica a base de cada construção dentro do desenho (fração da altura). */
const BUILDING_FOOT: Record<string, number> = { castle: 249 / 256, tower: 230 / 256, house1: 173 / 192, house2: 178 / 192, house3: 172 / 192, monastery: 310 / 320, barracks: 245 / 256, archery: 240 / 256 };
/** Altura da camada de fundo (estilo LittleBigPlanet) acima do chão da frente. */
const BACK_DY = 52;
/** Tamanho das construções na camada de fundo (em relação ao tamanho com a porta do Ossian). */
const BACK_SCALE = 0.62;
/** Base do prédio: bem na frente da camada de fundo (quase na borda do chão da frente), ocupando ela toda. */
const backFoot = (ground: number) => ground - BACK_DY + 2;

/** Prédios a mais no fundo de algumas fases: [cenário, tipo]. */
const EXTRA_BUILDINGS: Record<string, Array<[number, DecoKind]>> = {
  crabs: [[2, 'house']],
  floodgates: [[2, 'barracks']],
  reef: [[0, 'house']],
  sharkking: [[0, 'castle']],
  farm: [[2, 'barracks']],
  caravan: [[1, 'archery']],
  windmill: [[3, 'monastery']],
  gnollking: [[0, 'castle']],
  swampedge: [[4, 'monastery']],
  fisherman: [[1, 'archery']],
  lizardking: [[0, 'castle']],
  woods: [[2, 'archery']],
  gnomevillage: [[2, 'monastery']],
  gnomeking: [[0, 'castle']],
  mineentry: [[0, 'barracks'], [2, 'house']],
  forgegate: [[0, 'barracks'], [3, 'tower']],
  anvil: [[1, 'archery']],
  sky: [[2, 'tower']],
  cloudcastle: [[1, 'castle'], [3, 'monastery']],
  wingsgate: [[1, 'castle']],
  wingcastle: [[0, 'barracks'], [2, 'castle']],
  wingguard: [[1, 'monastery']],
  stairs: [[0, 'monastery']],
};

export type DecoKind = 'fish_hut' | 'pirate_tower' | 'goblin_hut' | 'gnome_hut' | 'gnome_tower' | 'cave_mouth' | 'tree' | 'dead_tree' | 'rock1' | 'rock2' | 'stump' | 'bones' | 'skull_spike' | 'crystal' | 'gold' | 'bush' | 'stone' | 'house' | 'hut' | 'tower' | 'castle' | 'monastery' | 'barracks' | 'archery' | 'windmill' | 'barrel' | 'gold_heap' | 'throne' | 'old_tree' | 'rails';
export type Theme = 'shore' | 'cave' | 'volcano' | 'sky' | 'haunted';

/** A fase como é jogada no modo escolhido (na história, o último cenário pode virar arena de chefe). */
export function levelFor(def: LevelDef, story: boolean): LevelDef {
  if (!story || !def.boss) return def;
  return { ...def, screens: [...def.screens.slice(0, -1), def.boss.arena] };
}

/** Um cenário = uma tela de 1280px (20 tiles). */
export interface ScreenDef {
  segments: Segment[];
  /** Plataformas flutuantes: dá para atravessar por baixo e subir em cima. */
  floats?: Segment[];
  deco?: Array<[tile: number, kind: DecoKind]>;
  /** Modo história. */
  enemies?: Array<[tile: number, char: EnemyId]>;
  storyItems?: Array<[tile: number, item: ItemId, h?: number]>;
  /** Modo versus (os itens reaparecem depois de um tempo). */
  versusItems?: Array<[tile: number, item: ItemId, h?: number]>;
  /** Aranhas penduradas em teias no teto (saltam em quem passa por baixo). */
  hangers?: number[];
  /** Placa de madeira com uma dica (tile, texto). */
  sign?: [tile: number, text: string];
}

/** Símbolo na plaquinha de uma porta. */
export type DoorSymbol = 'moon' | 'redmoon' | 'sun' | 'star' | 'skull';

/** Porta de casa assombrada: leva até outra porta (to), é a saída, ou é só a entrada. */
export interface DoorDef {
  id: string;
  screen: number;
  tile: number;
  h?: number;
  to?: string;
  symbol?: DoorSymbol;
  /** Porta errada: devolve ao começo com uma risada. */
  trick?: boolean;
  exit?: boolean;
}

/** Mecânicas de quebra-cabeça das casas assombradas (só no modo história). */
export interface HauntDef {
  doors?: DoorDef[];
  /** Chave que abre a porta de saída. */
  key?: [screen: number, tile: number, h: number];
  /** Alavancas: um golpe liga a ponte-fantasma do grupo por ms milissegundos. */
  levers?: Array<{ screen: number; tile: number; h?: number; group: string; ms: number }>;
  ghostFloors?: Array<{ screen: number; tile: number; n: number; h?: number; group: string }>;
  /** Pisos falsos: cada tile desaba um instante depois de pisado e volta depois. */
  crumbles?: Array<{ screen: number; tile: number; n: number; h?: number }>;
  /** Velas: encostar acende. As grandes abrem a porta de saída. */
  candles?: Array<{ screen: number; tile: number; h?: number; big?: boolean }>;
  /** Fase no escuro: só se enxerga perto de luz. */
  dark?: boolean;
  /** O escuro só começa neste cenário (padrão: a fase inteira). */
  darkFrom?: number;
  /** Tochas no lugar das velas (caverna escura). */
  torches?: boolean;
}

export interface LevelDef {
  /** Identificador estável (capítulo da história, saves de presentes, mapa). */
  id: string;
  /** Fundo editado no editor (nuvens e silhuetas de parallax). Sem ele, vale o padrão da fase. */
  backdrop?: BackdropItem[];
  name: string;
  /** Frase de abertura (a narrativa da fase). */
  intro?: string;
  theme: Theme;
  /** Spritesheet do tileset (variação de cor). */
  tiles: string;
  /** 5 cenários, da esquerda para a direita. O do meio (índice 2) é o central. */
  screens: ScreenDef[];
  /** Modo história: cenário e tile de início (o fim é a ponta oposta). */
  storyStart: [screen: number, tile: number];
  /** Perseguição: uma onda de lava avança da esquerda; parar é morrer. */
  chase?: { speed: number; delay: number; zips?: Array<[screen: number, fromTile: number, fromH: number, toTile: number, toH: number]> };
  /** Correntes de vento (cenário, tile, largura em tiles): levantam quem entra; segurar pulo plana. */
  winds?: Array<[screen: number, tile: number, width: number]>;
  /** Fase de voo com tiro (rolagem automática, montado no morcego). */
  shmup?: boolean;
  /** Voo com chefe no fim (montado no Abelhão). */
  /** Chefe no fim do voo: o Diabrete Gigante ou o rei do reino inimigo (depende do acordo). */
  shmupBoss?: 'imp' | 'king';
  /** Modo história: cada cenário só libera depois de derrotar todos os inimigos dele. */
  clearToAdvance?: boolean;
  /** Modo história: o último cenário vira a arena do chefe. */
  boss?: { kind: 'minotaur' | 'spider' | 'princes' | 'sharkking' | 'shaman' | 'gnollking' | 'gnomeking' | 'goblinking' | 'lizardking' | 'merchant'; arena: ScreenDef; /** Personagens que o chefe usa (para baixar as folhas antes). */ cast?: string[] };
  /** Luta final: a caveira, de volta ao corpo, joga como o aldeão. */
  finale?: boolean;
  /** Fase secreta (fica no fim de LEVELS; aparece no mapa quando o segredo é achado). */
  secret?: boolean;
  /** Área bônus no mapa de uma área (aparece depois de 'after'); 'landmark' é o desenho no mapa. */
  bonus?: { area: string; after: string; landmark: string; scale: number };
  /** Fase de chave e porta (quebra-cabeça). */
  puzzle?: PuzzleDef;
  /** Pradaria: estouro de manada e rochas rolando. */
  field?: FieldDef;
  /** Elementos do mar (maré, canhões, caixotes, águas-vivas...). */
  sea?: SeaDef;
  /** Fase debaixo d'água: a caveira vira Tubarão (ou `underseaAs`) e nada livre. */
  undersea?: boolean;
  underseaAs?: 'shark' | 'lizard';
  /** Água do pântano (verde-escura) em vez do mar azul. */
  swamp?: boolean;
  /** Céu de Brasa: céu e nuvens em tons de vermelho, com brasas subindo. */
  ember?: boolean;
  /** Voo: semente e densidade das ondas (1 = normal) e voo de dia (sem a noite). */
  shmupDay?: boolean;
  /** Corrida e tiro: segurar ATACAR atira ossos; inimigos chegam em ondas. */
  gun?: { spawns: EnemyId[]; every: number; /** Intervalo no 1º cenário (o que ensina). */ first?: number };
  /** Desafio do mausoléu: proteger a urna das assombrações. */
  mausoleum?: { waves: number };
  /** Filtro de desenho antigo (anos 1930): preto e branco, grão e vinheta. */
  retro?: boolean;
  /** Item secreto escondido nesta fase (rolo de filme). */
  secretItem?: { id: string; at: [screen: number, tile: number, h: number] };
  /** Frase da tela de vitória (modo história). */
  winText?: string;
  /** Casa assombrada (quebra-cabeça): sai pela porta de saída, não pela ponta do mapa. */
  haunt?: HauntDef;
  /** Modo versus: tiles de início no cenário central. */
  versusStart: [p1Tile: number, p2Tile: number];
  /** Sala de luta de uma dungeon (gerada): armadura extra dos inimigos, corações por golpe, força da caveira e XP. */
  dungeon?: { kind: string; armor: number; dmg: number; power: number; xp: number };
  /**
   * Prólogo (Vila dos Ossos): um "sonho guiado" do Xamã com a cara de um mundo. No começo ele
   * desce na nuvem, vira a criatura do mundo (`char`), transforma o Ossian nela e ensina a jogar.
   * `world` escolhe a música.
   */
  prologue?: { world: string; char: CharId };
  /** Prova de domínio (Vila dos Ossos): a fase inteira numa forma, com meta de tempo para a medalha. */
  trial?: { world: string; char: CharId; par: number };
  /** Jogo da vila (arena do Mestre Rufo ou corrida do Goblin): sem vidas; volta para a vila no fim. */
  village?: { kind: 'arena' | 'race' };
}

export const SCREEN_TILES = W / TILE; // 20
/** Pés abaixo disto, numa fase do céu, = caiu no vazio. */
export const SKY_FALL_Y = 640;

const topOf = (h = 0) => FLOOR_Y - h * TILE;

/** Espelha um cenário (para o lado esquerdo ser justo com o P2 no versus). */
function mirror(s: ScreenDef): ScreenDef {
  const m = (t: number) => SCREEN_TILES - 1 - t;
  const ms = (list?: Segment[]) =>
    list?.map(([a, n, h]) => [SCREEN_TILES - a - n, n, h ?? 0] as Segment).sort((x, y) => x[0] - y[0]);
  return {
    segments: ms(s.segments)!,
    floats: ms(s.floats),
    deco: s.deco?.map(([t, k]) => [m(t), k]),
    versusItems: s.versusItems?.map(([t, k, h]) => [m(t), k, h]),
  };
}

// ---------- Fase 1: Ilhas da Maré ----------

const SHORE_R1: ScreenDef = {
  segments: [[0, 4], [6, 4], [12, 2], [15, 5]],
  deco: [[1, 'tree'], [8, 'rock1'], [13, 'stump'], [18, 'tree']],
  versusItems: [[7, 'spear'], [17, 'crest']],
};
const SHORE_R2: ScreenDef = {
  segments: [[0, 8], [11, 2], [14, 6]],
  deco: [[3, 'dead_tree'], [12, 'rock2'], [15, 'rock1'], [18, 'skull_spike'], [19, 'skull_spike']],
  versusItems: [[5, 'harpoon']],
};

/** Fase 1 — o cenário central reproduz o mockup. Vão de água = buraco: cair nele mata. */
export const LEVEL_1: LevelDef = {
  id: 'shore',
  name: 'Ilhas da Maré',
  theme: 'shore',
  tiles: 'tilemap',
  screens: [
    // Praia limpa (sem casas nem a árvore oca: ela vira a área bônus no mapa, mais adiante).
    // R2-09: um só vão de 2 tiles (10–11) e o gnoll longe da borda, para ele só acordar depois do pouso.
    { segments: [[0, 10, 0], [12, 8, 0]], deco: [[6, 'rock2'], [17, 'tree']], sign: [2, 'PEGAR no item:\nvire a criatura.'], enemies: [[18, 'gnoll']], storyItems: [[4, 'crest']] },
    { ...mirror(SHORE_R1), deco: [[2, 'tree'], [12, 'rock1']], enemies: [[11, 'lizard'], [17, 'goblin']], storyItems: [[2, 'bone']] },
    {
      segments: [[0, 13], [15, 3], [18, 2]],
      deco: [[6, 'rock1'], [11, 'rock2']],
      enemies: [[16, 'lizard'], [9, 'gnoll']],
      storyItems: [[4, 'spear']],
      versusItems: [[9, 'bone']],
    },
    { ...SHORE_R1, deco: [[3, 'rock2'], [16, 'tree']], enemies: [[8, 'shark'], [17, 'goblin']], storyItems: [[2, 'harpoon']] },
    { ...SHORE_R2, deco: [[2, 'tree'], [9, 'rock1']], enemies: [[5, 'lizard'], [12, 'shark'], [16, 'goblin']], storyItems: [] },
  ],
  storyStart: [0, 2],
  versusStart: [3, 16],
};

// ---------- Fase 2: Caverna Úmida (sobe e desce, estilo plataforma clássico) ----------

const CAVE_R1: ScreenDef = {
  // Degraus subindo até um bloco alto, poço de água e ponte flutuante por cima.
  segments: [[0, 4, 0], [4, 3, 1], [7, 3, 2], [12, 3, 1], [15, 5, 0]],
  floats: [[10, 2, 3]],
  deco: [[1, 'rock2'], [17, 'stump']],
  versusItems: [[8, 'web', 2]],
};
const CAVE_R2: ScreenDef = {
  segments: [[0, 3, 0], [3, 2, 1], [7, 4, 0], [11, 3, 2], [14, 6, 1]],
  floats: [[5, 2, 2], [8, 3, 4]],
  deco: [[9, 'rock1'], [18, 'skull_spike'], [19, 'skull_spike']],
  versusItems: [[9, 'wing', 4]],
};
export const LEVEL_2: LevelDef = {
  id: 'cave',
  name: 'Caverna Úmida',
  // Segredo: um rolo de filme no alto de uma plataforma abre a fase em preto e branco.
  secretItem: { id: 'retro', at: [3, 10, 3] },
  intro: 'Olhe para cima: aranhas esperam nas teias do teto.',
  theme: 'cave',
  tiles: 'tiles_cave',
  screens: [
    { ...mirror(CAVE_R2), enemies: [[11, 'bat']], storyItems: [[4, 'web']], hangers: [18], sign: [7, 'Aranha no teto:\nnão pare embaixo!'] }, // LD5-11: depois do vão, longe do início, e com placa
    { ...mirror(CAVE_R1), enemies: [[6, 'spider'], [17, 'torchgob']], storyItems: [[11, 'wing', 2]], hangers: [9] },
    {
      // Central: chão com dois degraus e uma plataforma flutuante no meio.
      segments: [[0, 5, 0], [5, 3, 1], [8, 4, 0], [12, 3, 1], [15, 5, 0]],
      floats: [[8, 4, 3]],
      deco: [[2, 'rock1'], [17, 'rock2']],
      enemies: [[9, 'spider'], [13, 'bat']],
      storyItems: [[2, 'torch']],
      versusItems: [[9, 'torch', 3]],
      hangers: [6, 14],
    },
    { ...CAVE_R1, enemies: [[3, 'torchgob'], [13, 'spider']], storyItems: [[8, 'web', 2]], hangers: [10] },
    { ...CAVE_R2, enemies: [[8, 'bat'], [12, 'torchgob'], [17, 'spider']], storyItems: [], hangers: [6] },
  ],
  storyStart: [0, 2],
  versusStart: [3, 16],
};

// ---------- Fase 3: Reino das Nuvens (ilhas no céu; cair no vazio mata) ----------

const SKY_R1: ScreenDef = {
  segments: [[0, 4, 0], [7, 3, 1], [13, 2, 2], [15, 5, 0]],
  floats: [[4, 3, 1], [10, 3, 2]],
  deco: [[1, 'crystal'], [17, 'crystal']],
  versusItems: [[11, 'honey', 2]],
};
const SKY_R2: ScreenDef = {
  segments: [[0, 5, 0], [8, 3, 1], [14, 6, 0]],
  floats: [[5, 3, 0], [11, 3, 2], [9, 2, 4]],
  deco: [[2, 'crystal'], [18, 'skull_spike'], [19, 'skull_spike']],
  versusItems: [[9, 'acorn', 4]],
};
export const LEVEL_3: LevelDef = {
  id: 'sky',
  name: 'Santuário das Nuvens',
  intro: 'Só as nuvens encantadas pelo Xamã, as que brilham, aguentam o seu peso.',
  theme: 'sky',
  ember: true,
  tiles: 'tiles_volcano',
  screens: [
    { ...mirror(SKY_R2), enemies: [[16, 'sgnome']], storyItems: [[3, 'acorn']] },
    { ...mirror(SKY_R1), enemies: [[11, 'bee'], [17, 'sgnome']], storyItems: [[2, 'honey']] },
    {
      // Central: duas ilhas ligadas por uma ponte de nuvem e uma nuvem alta no meio.
      segments: [[0, 6, 0], [8, 4, 1], [14, 6, 0]],
      floats: [[6, 2, 0], [12, 2, 0], [9, 2, 3]],
      deco: [[3, 'crystal'], [17, 'crystal']],
      enemies: [[9, 'sgnome'], [16, 'bee']],
      storyItems: [[4, 'honey']],
      versusItems: [[10, 'honey', 1]],
    },
    { ...SKY_R1, enemies: [[2, 'bee'], [8, 'sgnome']], storyItems: [[16, 'acorn']] },
    { ...SKY_R2, enemies: [[3, 'sgnome'], [9, 'bee'], [16, 'bee']], storyItems: [] },
  ],
  storyStart: [0, 2],
  versusStart: [3, 16],
};

// ---------- Fase 3: Forja Vulcânica (a casa do Diabrete) ----------

const VOL_R1: ScreenDef = {
  // Pedras flutuantes sobre poços de lava, subindo e descendo.
  segments: [[0, 5, 0], [7, 2, 1], [11, 2, 2], [15, 5, 0]],
  floats: [[5, 2, 1], [9, 2, 2], [13, 2, 1]],
  deco: [[2, 'rock2'], [17, 'dead_tree']],
  versusItems: [[16, 'horn']],
};
const VOL_R2: ScreenDef = {
  segments: [[0, 4, 0], [4, 3, 1], [9, 3, 0], [14, 6, 1]],
  floats: [[7, 2, 2], [12, 2, 2]],
  deco: [[1, 'bones'], [10, 'rock1'], [18, 'skull_spike'], [19, 'skull_spike']],
  versusItems: [[10, 'torch']],
};
export const LEVEL_VOLCANO: LevelDef = {
  id: 'volcano',
  name: 'Bigorna do Minotauro',
  intro: 'A forja do Minotauro Rubro. Derrote todos para abrir cada portão.',
  theme: 'volcano',
  tiles: 'tiles_volcano',
  clearToAdvance: true,
  winText: 'O Minotauro Rubro caiu! Fragmento recuperado!',
  boss: {
    kind: 'minotaur',
    // Arena: chão inteiro de pedra com duas saliências para escapar das investidas.
    arena: { segments: [[0, 20, 0]], floats: [[3, 3, 3], [14, 3, 3]], deco: [[1, 'skull_spike'], [18, 'skull_spike']] },
  },
  screens: [
    { ...mirror(VOL_R2), enemies: [[9, 'imp']], storyItems: [[3, 'ember']] },
    { ...mirror(VOL_R1), enemies: [[11, 'imp'], [16, 'minotaur']], storyItems: [[8, 'horn', 2]] },
    {
      segments: [[0, 5, 0], [5, 2, 1], [9, 2, 2], [13, 2, 1], [15, 5, 0]],
      floats: [[7, 2, 2], [11, 2, 2]],
      deco: [[2, 'dead_tree'], [17, 'rock2']],
      enemies: [[10, 'imp'], [16, 'lizard_magma']],
      storyItems: [[2, 'torch']],
      versusItems: [[10, 'ember', 2]],
    },
    { ...VOL_R1, enemies: [[2, 'minotaur'], [8, 'imp']], storyItems: [[12, 'horn', 2]] },
    { ...VOL_R2, enemies: [[5, 'lizard_magma'], [10, 'minotaur'], [16, 'imp']], storyItems: [] },
  ],
  storyStart: [0, 2],
  versusStart: [3, 16],
};

/** Ordem das fases: praia, caverna, vulcão e, no fim, o santuário do Xamã no céu. */
// ---------- Fase 5: Escadaria da Maré (combinações de ações) ----------

/** Bloco de 2 tiles: só se sobe com pulo duplo. */
const STAIR_JUMP: ScreenDef = {
  segments: [[0, 9], [9, 3, 2], [12, 8]],
  deco: [[1, 'rock2'], [15, 'rock1'], [18, 'stump']],
  versusItems: [[16, 'spear']],
};
/** Vão de 7 tiles: o pulo duplo andando não alcança; só correndo + pulo duplo. */
const STAIR_DASH: ScreenDef = {
  segments: [[0, 7], [14, 6]],
  deco: [[1, 'dead_tree'], [16, 'rock1'], [19, 'skull_spike']],
  versusItems: [[17, 'harpoon']],
};
/** Placas com outra frase no toque (a tecla citada na placa não existe lá). */
export const TOUCH_SIGN: Record<string, string> = {
  'Derrotou? Vire ele.\nPasse a forma: tecla\nsob o retrato.': 'Derrotou? Vire ele.\nPASSA joga a forma\nao parceiro.',
};
const SIGN_JUMP = 'PULAR 2×:\npulo duplo.';
const SIGN_DASH = 'CORRER: segure.\nNo vão, PULAR 2×.';

/**
 * Fase 5 — o caminho até o Portão da Maré. Cada cenário pede uma combinação:
 * pulo duplo para subir, pique + pulo duplo para os vãos largos, e um centro que mistura tudo.
 */
export const LEVEL_STAIRS: LevelDef = {
  id: 'stairs',
  name: 'Escadaria da Maré',
  winText: 'O Portão da Maré está diante de você!',
  intro: 'Até o Portão da Maré, só passa quem combina corrida, pulo duplo e coragem.',
  theme: 'shore',
  tiles: 'tilemap',
  screens: [
    { ...STAIR_JUMP, sign: [5, SIGN_JUMP], enemies: [[16, 'gnoll']], storyItems: [[3, 'spear']] },
    { ...STAIR_DASH, sign: [4, SIGN_DASH], enemies: [[17, 'lizard']], storyItems: [] },
    {
      // Central: degraus subindo, um poço entre dois blocos altos (pique + pulo) e a ponte por cima.
      segments: [[0, 4, 0], [4, 2, 1], [6, 2, 2], [11, 3, 2], [14, 2, 1], [16, 4, 0]],
      floats: [[8, 3, 4]],
      deco: [[1, 'tree'], [18, 'tree']],
      enemies: [[12, 'goblin'], [17, 'shark']],
      storyItems: [[2, 'harpoon']],
      versusItems: [[9, 'bone', 4]],
    },
    { ...mirror(STAIR_DASH), sign: [15, SIGN_DASH], enemies: [[16, 'minotaur']], storyItems: [[2, 'horn']] },
    { ...mirror(STAIR_JUMP), sign: [14, SIGN_JUMP], enemies: [[15, 'goblin'], [4, 'imp']], storyItems: [] },
  ],
  storyStart: [0, 2],
  versusStart: [3, 16],
};

// ---------- Fases 6-8: casas assombradas (quebra-cabeças, só no modo história) ----------

/** Parede alta entre os cômodos (não dá para pular): só se passa pelas portas. */
const WALL = 6;

/**
 * Casa das Portas: cada cômodo é fechado por paredes. Portas com a LUA levam adiante; as
 * outras (sol, estrela, caveira e a lua VERMELHA, a ilusão) devolvem ao começo.
 */
export const LEVEL_DOORS: LevelDef = {
  id: 'doors',
  name: 'Casa das Portas',
  intro: 'A casa engana. Siga a lua, e desconfie dela também.',
  theme: 'haunted',
  tiles: 'tilemap',
  winText: 'Você achou a saída do labirinto de portas!',
  screens: [
    { segments: [[0, 19, 0], [19, 1, WALL]], sign: [4, 'A CASA ENGANA.\nSiga a LUA.\nPEGAR: entrar.'] },
    { segments: [[0, 1, WALL], [1, 10, 0], [11, 3, 2], [14, 5, 0], [19, 1, WALL]], enemies: [[8, 'skull']] },
    { segments: [[0, 1, WALL], [1, 6, 0], [11, 8, 0], [19, 1, WALL]], floats: [[8, 2, 2]], sign: [5, 'Nem toda lua\ndiz a verdade.'], enemies: [[4, 'bat'], [15, 'skull']] },
    { segments: [[0, 1, WALL], [1, 4, 3], [5, 3, 1], [8, 11, 0], [19, 1, WALL]], enemies: [[11, 'skull'], [15, 'skull']] },
    { segments: [[0, 1, WALL], [1, 19, 0]], sign: [6, 'A SAÍDA!'], enemies: [[11, 'skull']] },
  ],
  haunt: {
    doors: [
      { id: 'start', screen: 0, tile: 1 },
      { id: 'a0', screen: 0, tile: 9, symbol: 'moon', to: 'b1' },
      { id: 't0', screen: 0, tile: 14, symbol: 'sun', to: 'start', trick: true },
      { id: 'b1', screen: 1, tile: 3, to: 'a0' },
      { id: 't1a', screen: 1, tile: 7, symbol: 'star', to: 'start', trick: true },
      { id: 'a1', screen: 1, tile: 12, h: 2, symbol: 'moon', to: 'b2' },
      { id: 't1b', screen: 1, tile: 16, symbol: 'skull', to: 'start', trick: true },
      { id: 'b2', screen: 2, tile: 3, to: 'a1' },
      { id: 't2', screen: 2, tile: 13, symbol: 'redmoon', to: 'start', trick: true },
      { id: 'a2', screen: 2, tile: 17, symbol: 'moon', to: 'b3' },
      { id: 'b3', screen: 3, tile: 17, to: 'a2' },
      { id: 't3a', screen: 3, tile: 10, symbol: 'star', to: 'start', trick: true },
      { id: 't3b', screen: 3, tile: 13, symbol: 'redmoon', to: 'start', trick: true },
      { id: 'a3', screen: 3, tile: 2, h: 3, symbol: 'moon', to: 'b4' },
      { id: 'b4', screen: 4, tile: 2, to: 'a3' },
      { id: 'exit', screen: 4, tile: 17, symbol: 'moon', exit: true },
    ],
  },
  storyStart: [0, 3],
  versusStart: [3, 16],
};

/**
 * Biblioteca Assombrada: a saída está trancada. Alavancas acendem pontes-fantasma por pouco
 * tempo; uma parede só se cruza por portas; a chave fica no alto das prateleiras.
 */
export const LEVEL_LIBRARY: LevelDef = {
  id: 'library',
  name: 'Biblioteca Assombrada',
  intro: 'A saída está trancada. Em algum lugar entre as estantes, uma chave espera.',
  theme: 'haunted',
  tiles: 'tilemap',
  winText: 'A chave girou na fechadura!',
  screens: [
    { segments: [[0, 20, 0]], sign: [5, 'PORTA TRANCADA.\nAche a CHAVE.'], enemies: [[15, 'skull']] },
    { segments: [[0, 6, 0], [14, 6, 0]], sign: [2, 'Golpeie a ALAVANCA:\na ponte dura pouco!'] },
    { segments: [[0, 9, 0], [9, 2, WALL], [11, 9, 0]], enemies: [[3, 'skull'], [17, 'skull']] },
    { segments: [[0, 20, 0]], floats: [[4, 3, 2], [9, 3, 4], [14, 3, 2]], enemies: [[7, 'skull'], [17, 'skull']] },
    { segments: [[0, 4, 0], [12, 8, 0]] },
  ],
  haunt: {
    levers: [
      { screen: 1, tile: 4, group: 'g1', ms: 6000 },
      { screen: 1, tile: 16, group: 'g1', ms: 6000 },
      { screen: 4, tile: 2, group: 'g2', ms: 4500 },
      { screen: 4, tile: 13, group: 'g2', ms: 4500 },
    ],
    ghostFloors: [
      { screen: 1, tile: 6, n: 8, group: 'g1' },
      { screen: 4, tile: 4, n: 8, group: 'g2' },
    ],
    doors: [
      { id: 'w1', screen: 2, tile: 6, symbol: 'star', to: 'w2' },
      { id: 'w2', screen: 2, tile: 13, symbol: 'star', to: 'w1' },
      { id: 'exit', screen: 4, tile: 17, exit: true },
    ],
    key: [3, 10, 4],
  },
  storyStart: [0, 2],
  versusStart: [3, 16],
};

/**
 * Casa Sem Luz: escuridão quase total. Encostar nas velas acende a luz; pisos rachados desabam
 * logo depois de pisados (não pare em cima deles!). A saída só abre com as 3 velas grandes acesas.
 */
export const LEVEL_DARK: LevelDef = {
  id: 'dark',
  name: 'Casa Sem Luz',
  intro: 'Não dá para ver nada. Acenda as velas, e não pare em pisos rachados.',
  theme: 'haunted',
  tiles: 'tilemap',
  winText: 'As velas acesas mostraram o caminho!',
  screens: [
    { segments: [[0, 20, 0]], sign: [3, 'ESTÁ ESCURO...\nEncoste nas velas\npara acendê-las.'] },
    { segments: [[0, 5, 0], [9, 3, 0], [15, 5, 0]] },
    { segments: [[0, 6, 0], [14, 6, 0]], floats: [[7, 2, 2], [11, 2, 2]], enemies: [[17, 'skull']] },
    { segments: [[0, 7, 0], [16, 4, 0]], floats: [[9, 2, 3], [12, 2, 3]], enemies: [[3, 'skull']] },
    { segments: [[0, 20, 0]], sign: [10, 'Acenda as 3 VELAS\nGRANDES e a porta\nabre.'], enemies: [[6, 'skull']] },
  ],
  haunt: {
    dark: true,
    crumbles: [
      { screen: 1, tile: 5, n: 4 },
      { screen: 1, tile: 12, n: 3 },
      { screen: 3, tile: 7, n: 9 },
    ],
    candles: [
      { screen: 0, tile: 7 },
      { screen: 0, tile: 15, big: true },
      { screen: 1, tile: 2 },
      { screen: 1, tile: 10 },
      { screen: 1, tile: 17, big: true },
      { screen: 2, tile: 3 },
      { screen: 2, tile: 16 },
      { screen: 3, tile: 2 },
      { screen: 3, tile: 18, big: true },
      { screen: 4, tile: 5 },
    ],
    doors: [{ id: 'exit', screen: 4, tile: 17, exit: true }],
  },
  storyStart: [0, 1],
  versusStart: [3, 16],
};

// ---------- Fases de aranhas (antes da lava) ----------

/** Ninho das Teias: o teto é cheio de aranhas penduradas; dá para passar sem derrotar todas. */
export const LEVEL_NEST: LevelDef = {
  id: 'nest',
  name: 'Ninho das Teias',
  intro: 'O teto está cheio de aranhas. Olhe para cima, e não pare de andar.',
  theme: 'cave',
  tiles: 'tiles_cave',
  screens: [
    { segments: [[0, 7, 0], [9, 4, 1], [15, 5, 0]], floats: [[7, 2, 2]], deco: [[1, 'rock2']], hangers: [4, 11, 16], enemies: [[17, 'spider']], storyItems: [[2, 'web']], versusItems: [[2, 'web']] },
    { segments: [[0, 3, 0], [3, 3, 2], [8, 3, 1], [13, 7, 0]], floats: [[6, 2, 3], [11, 2, 3]], hangers: [5, 9, 15], enemies: [[9, 'bat'], [16, 'spider']], versusItems: [[16, 'wing']] },
    { segments: [[0, 5, 0], [7, 6, 0], [15, 5, 0]], floats: [[5, 2, 2], [13, 2, 2]], deco: [[17, 'stump']], hangers: [3, 10, 17], enemies: [[10, 'spider'], [17, 'torchgob']], storyItems: [[8, 'wing']], versusItems: [[9, 'torch']] },
    { segments: [[0, 4, 1], [6, 3, 0], [11, 2, 2], [15, 5, 0]], floats: [[4, 2, 3], [9, 2, 3], [13, 2, 4]], hangers: [7, 12, 18], enemies: [[6, 'bat'], [16, 'spider']], versusItems: [[7, 'web']] },
    { segments: [[0, 6, 0], [8, 12, 0]], deco: [[18, 'rock1']], hangers: [4, 10, 14, 17], enemies: [[12, 'spider'], [16, 'spider']], versusItems: [[2, 'web']] },
  ],
  storyStart: [0, 2],
  versusStart: [3, 16],
};

/** Covil da Rainha: aranhas pelo caminho e, no fundo, a Aranha-Rainha (chefe). */
export const LEVEL_QUEEN: LevelDef = {
  id: 'queen',
  name: 'Covil da Rainha',
  intro: 'No fundo do covil, a Rainha guarda o fragmento entre os ovos.',
  theme: 'cave',
  tiles: 'tiles_cave',
  winText: 'A Aranha-Rainha caiu! Fragmento recuperado!',
  screens: [
    { segments: [[0, 20, 0]], deco: [[2, 'rock2'], [18, 'rock1']], hangers: [6, 12, 17], enemies: [[15, 'spider']], storyItems: [[3, 'web']], versusItems: [[3, 'web']] },
    { segments: [[0, 4, 0], [4, 3, 1], [9, 2, 2], [13, 7, 0]], floats: [[7, 2, 3], [11, 2, 3]], hangers: [5, 14], enemies: [[14, 'spider'], [18, 'bat']], versusItems: [[15, 'wing']] },
    { segments: [[0, 6, 0], [9, 5, 1], [16, 4, 0]], floats: [[6, 3, 2], [14, 2, 2]], hangers: [3, 11, 17], enemies: [[11, 'spider']], storyItems: [[2, 'torch']], versusItems: [[10, 'torch', 1]] },
    { segments: [[0, 3, 0], [5, 3, 0], [10, 3, 1], [15, 5, 0]], floats: [[3, 2, 2], [8, 2, 2], [13, 2, 2]], hangers: [6, 12], enemies: [[17, 'spider']], versusItems: [[16, 'web']] },
    { segments: [[0, 20, 0]], hangers: [5, 10, 15], enemies: [[10, 'spider']], versusItems: [[17, 'wing']] },
  ],
  boss: {
    kind: 'spider',
    arena: { segments: [[0, 20, 0]], floats: [[4, 3, 3], [13, 3, 3]], deco: [[1, 'rock2'], [18, 'rock2']] },
  },
  storyStart: [0, 2],
  versusStart: [3, 16],
};

// ---------- Fases de outros tipos ----------

/** Fuga da Forja: a montanha desperta e a lava vem atrás. Correr (de verdade) é obrigatório. */
export const LEVEL_CHASE: LevelDef = {
  id: 'chase',
  name: 'Fuga da Forja',
  intro: 'Uma onda de lava vem atrás! Corra, pule e use a tirolesa.',
  theme: 'volcano',
  tiles: 'tiles_volcano',
  winText: 'Você escapou da onda de lava!',
  chase: {
    speed: 230,
    delay: 4500, // LD5-07: dá tempo de ler a placa antes de correr
    // Tirolesas sobre os lagos de lava (cenários 2 e 4).
    zips: [
      [2, 3, 1, 16, 0],
      [4, 4, 2, 14, 0],
    ],
  },
  screens: [
    // LD5-07: placa e 1º vão de 1 tile (era aí que se morria antes de x 640: no vão, não na onda).
    { segments: [[0, 9, 0], [10, 3, 0], [15, 5, 1]], sign: [6, 'A lava vem!\nSegure CORRER.'] },
    { segments: [[0, 3, 1], [5, 4, 0], [11, 2, 1], [15, 5, 0]], floats: [[9, 2, 2]], enemies: [[17, 'torchgob']] },
    // Lago de lava: só a tirolesa atravessa.
    { segments: [[0, 5, 1], [16, 4, 0]], sign: [1, 'Pule na corda\nda tirolesa!'] },
    { segments: [[0, 4, 0], [6, 3, 1], [11, 3, 2], [16, 4, 0]], enemies: [[12, 'imp'], [17, 'torchgob']] },
    { segments: [[0, 6, 2], [14, 6, 0]] },
  ],
  storyStart: [0, 3],
  versusStart: [3, 16],
};

/** Correntes do Céu: vãos enormes entre nuvens, cruzados nas correntes de vento e planando. */
export const LEVEL_WINDS: LevelDef = {
  id: 'winds',
  name: 'Correntes do Céu',
  intro: 'Entre nas correntes de vento para subir. Segure PULAR no ar para planar.',
  theme: 'sky',
  ember: true,
  tiles: 'tiles_volcano',
  winText: 'O vento te levou até o outro lado!',
  winds: [
    [0, 8, 3],
    [1, 5, 3],
    [1, 13, 2],
    [2, 6, 3],
    [3, 5, 2],
    [3, 12, 2],
    [4, 7, 3],
  ],
  screens: [
    { segments: [[0, 7, 0], [12, 8, 3]], deco: [[2, 'crystal']], sign: [3, 'Entre no VENTO: sobe.\nSegure PULAR: plana.'] },
    { segments: [[0, 4, 3], [9, 3, 1], [16, 4, 4]], enemies: [[17, 'bee']] },
    { segments: [[0, 5, 4], [10, 3, 2], [16, 4, 0]], floats: [[13, 2, 3]] },
    { segments: [[0, 4, 0], [8, 3, 3], [15, 5, 1]], enemies: [[9, 'sgnome']] },
    { segments: [[0, 6, 1], [11, 9, 0]], deco: [[17, 'crystal']], enemies: [[15, 'bee']] },
  ],
  storyStart: [0, 2],
  versusStart: [3, 16],
};

/** Voo Noturno: montado num morcego gigante, a tela rola sozinha e os ossos saem atirando. */
export const LEVEL_FLIGHT: LevelDef = {
  id: 'flight',
  name: 'Voo Noturno',
  intro: 'Montado no príncipe aliado, pela noite, até o rei do reino inimigo.',
  theme: 'sky',
  tiles: 'tiles_sky',
  winText: 'O rei caiu do céu da noite!',
  shmup: true,
  shmupBoss: 'king',
  screens: [{ segments: [] }, { segments: [] }, { segments: [] }, { segments: [] }, { segments: [] }, { segments: [] }],
  storyStart: [0, 3],
  versusStart: [3, 16],
};

// ---------- Fases de chave e porta (quebra-cabeças) ----------

export const LEVEL_KEY1: LevelDef = {
  id: 'key1',
  name: 'Oficina da Chave',
  intro: 'Leve a chave dourada até a porta. Há 3 presentes escondidos.',
  theme: 'shore',
  tiles: 'tiles_prairie',
  winText: 'A chave abriu a porta!',
  screens: [
    { segments: [[0, 20, 0]], floats: [[7, 4, 3]], sign: [3, 'PEGAR na chave.\nLeve à PORTA.\n▲ sobe a escada.'] },
    { segments: [[0, 5, 0], [9, 11, 0]], floats: [[12, 2, 3]], sign: [2, 'Com a chave não há\npulo duplo: pise na\nMOITA ROSA.'] },
  ],
  puzzle: {
    key: [0, 9, 3],
    door: [1, 17, 0],
    gifts: [[0, 2, 0], [0, 15, 5], [1, 12, 3]],
    ladders: [[0, 7, 0, 3]],
    springs: [[0, 15, 0], [1, 4, 0]],
  },
  storyStart: [0, 1],
  versusStart: [3, 16],
};

export const LEVEL_KEY2: LevelDef = {
  id: 'key2',
  name: 'Blocos Trocados',
  intro: 'Golpeie a alavanca para trocar os blocos: só a cor ativa é sólida.',
  theme: 'cave',
  tiles: 'tiles_cave',
  winText: 'Blocos no lugar, porta aberta!',
  screens: [
    { segments: [[0, 20, 0]], floats: [[3, 2, 3], [16, 3, 3]], sign: [7, 'Agachado + PULAR:\nsalto bem mais alto.'] },
    { segments: [[0, 20, 0]], floats: [[14, 2, 4]] },
  ],
  puzzle: {
    key: [0, 17, 3],
    door: [1, 17, 0],
    gifts: [[0, 3, 3], [0, 1, 0], [1, 14, 4]],
    switches: [[0, 5, 0], [1, 3, 0], [1, 9, 0]],
    blocks: [
      [0, 10, 0, 'red'],
      [0, 10, 1, 'red'],
      [0, 10, 2, 'red'],
      [0, 10, 3, 'red'],
      [0, 13, 0, 'blue'],
      [0, 14, 0, 'blue'],
      [0, 14, 1, 'blue'],
      [1, 6, 0, 'red'],
      [1, 6, 1, 'red'],
      [1, 6, 2, 'red'],
      [1, 12, 0, 'blue'],
      [1, 12, 1, 'blue'],
      [1, 12, 2, 'blue'],
    ],
  },
  storyStart: [0, 1],
  versusStart: [3, 16],
};

export const LEVEL_KEY3: LevelDef = {
  id: 'key3',
  name: 'Mina Rachada',
  intro: 'Pedras de ouro bloqueiam a passagem. Martelo: no ar, segure ▼ e aperte ATACAR.',
  theme: 'volcano',
  tiles: 'tiles_volcano',
  winText: 'Pedras quebradas, porta aberta!',
  screens: [
    { segments: [[0, 20, 0]], floats: [[2, 3, 3]], sign: [6, 'MARTELO: no ar,\n▼ + ATACAR\nquebra as pedras.'] },
    { segments: [[0, 7, 0], [11, 9, 0]], floats: [[12, 2, 4]] },
  ],
  puzzle: {
    key: [0, 16, 0],
    door: [1, 18, 0],
    gifts: [[0, 3, 3], [1, 12, 4], [1, 15, 0]],
    stones: [
      [0, 11, 0],
      [0, 11, 1],
      [0, 11, 2],
      [1, 13, 0],
      [1, 13, 1],
    ],
    springs: [[1, 6, 0]],
  },
  storyStart: [0, 1],
  versusStart: [3, 16],
};

export const LEVEL_KEY4: LevelDef = {
  id: 'key4',
  name: 'Bosque do Lenhador',
  intro: 'Derrube a árvore para fazer uma ponte e leve a chave até a porta.',
  theme: 'shore',
  tiles: 'tiles_forest',
  winText: 'O bosque abriu caminho!',
  screens: [
    { segments: [[0, 7, 0], [12, 8, 0]], floats: [[1, 2, 3]], sign: [3, 'ATACAR na árvore:\nela cai e vira ponte.'] },
    { segments: [[0, 20, 0]], floats: [[8, 2, 3]], sign: [9, 'As ovelhas pastam\nlivres por aqui.'] },
  ],
  puzzle: {
    key: [0, 16, 0],
    door: [1, 17, 0],
    gifts: [[0, 1, 3], [1, 8, 3], [1, 19, 0]],
    trees: [[0, 6, 0, 6]],
    sheep: [[1, 3, 0]],
  },
  storyStart: [0, 1],
  versusStart: [3, 16],
};

export const LEVEL_KEY5: LevelDef = {
  id: 'key5',
  name: 'Torre do Escalador',
  intro: 'A chave está no alto da torre. Picareta: encoste na parede e suba 2 blocos por vez.',
  theme: 'cave',
  tiles: 'tiles_forest',
  winText: 'Do alto da torre até a porta!',
  screens: [
    // R5-02: a torre sobe em degraus de 2 (a picareta vence 2 blocos por vez, R5-01).
    { segments: [[0, 5, 0], [5, 2, 2], [7, 3, 4], [10, 10, 0]], floats: [[13, 2, 3]], sign: [2, 'PICARETA: pule na\nparede e suba\n2 blocos.'] },
    { segments: [[0, 4, 0], [4, 4, 3], [8, 3, 0], [11, 1, 2], [12, 8, 0]], floats: [[0, 3, 3]] },
  ],
  puzzle: {
    key: [0, 8, 4],
    door: [1, 17, 0],
    gifts: [[0, 6, 3], [0, 13, 3], [1, 11, 2]],
    ladders: [[1, 1, 0, 3]],
  },
  storyStart: [0, 1],
  versusStart: [3, 16],
};

// ---------- Fases estilo desenho de corrida e tiro, avião, mausoléu e o desenho perdido ----------

export const LEVEL_GUN1: LevelDef = {
  id: 'gun1',
  name: 'Pradaria dos Ossos',
  intro: 'Corrida e tiro! Segure ATACAR para disparar ossos sem parar.',
  theme: 'shore',
  tiles: 'tiles_prairie',
  winText: 'Você atravessou a pradaria atirando!',
  gun: { spawns: ['gnoll', 'goblin', 'lizard'], every: 2100, first: 3000 },
  screens: [
    { segments: [[0, 9, 0], [11, 9, 0]], floats: [[14, 3, 3]], deco: [[2, 'tree']], enemies: [[16, 'gnoll']], sign: [2, 'Segure ATACAR:\ntiro sem parar!'] },
    { segments: [[0, 5, 0], [5, 4, 1], [11, 9, 0]], floats: [[9, 2, 2]], enemies: [[6, 'goblin'], [15, 'lizard']] },
    { segments: [[0, 7, 0], [9, 3, 1], [14, 6, 0]], floats: [[12, 2, 3]], enemies: [[10, 'gnoll'], [17, 'goblin']] },
    { segments: [[0, 4, 0], [6, 8, 0], [16, 4, 1]], floats: [[3, 3, 3]], enemies: [[8, 'lizard'], [12, 'gnoll'], [17, 'goblin']] },
    { segments: [[0, 20, 0]], deco: [[17, 'tree']], enemies: [[6, 'goblin'], [10, 'gnoll'], [14, 'lizard']] },
  ],
  storyStart: [0, 2],
  versusStart: [3, 16],
};

export const LEVEL_GUN2: LevelDef = {
  id: 'gun2',
  name: 'Mina de Ouro',
  intro: 'Corrida e tiro na mina! Segure ATACAR: tochas, aranhas e morcegos vêm em ondas.',
  theme: 'cave',
  tiles: 'tiles_mine',
  winText: 'A mina foi limpa a tiros!',
  gun: { spawns: ['torchgob', 'spider', 'bat'], every: 1800 },
  screens: [
    { segments: [[0, 20, 0]], floats: [[6, 3, 3]], deco: [[3, 'gold'], [15, 'gold']], enemies: [[14, 'torchgob']], hangers: [11], sign: [2, 'Segure ATACAR:\ntiro sem parar!'] },
    { segments: [[0, 6, 0], [8, 4, 1], [14, 6, 0]], floats: [[6, 2, 3]], deco: [[17, 'gold']], enemies: [[9, 'spider'], [16, 'bat']] },
    { segments: [[0, 4, 1], [6, 8, 0], [16, 4, 0]], floats: [[14, 2, 2]], deco: [[8, 'gold']], enemies: [[10, 'torchgob'], [17, 'spider']], hangers: [12] },
    { segments: [[0, 7, 0], [9, 3, 2], [14, 6, 0]], deco: [[2, 'gold']], enemies: [[5, 'bat'], [15, 'torchgob']] },
    { segments: [[0, 20, 0]], deco: [[4, 'gold'], [16, 'gold']], enemies: [[8, 'spider'], [12, 'torchgob'], [16, 'bat']], hangers: [10] },
  ],
  storyStart: [0, 2],
  versusStart: [3, 16],
};

/** Ninho dos Príncipes: o Príncipe dos Morcegos (e, na metade da luta, o das Abelhas). */
export const LEVEL_PRINCES: LevelDef = {
  id: 'princes',
  name: 'Ninho dos Príncipes',
  intro: 'Uma caverna cheia de asas. No fundo, alguém com coroa espera por você.',
  theme: 'cave',
  tiles: 'tiles_cave',
  winText: 'A luta dos Príncipes acabou!',
  screens: [
    { segments: [[0, 20, 0]], deco: [[2, 'rock2'], [17, 'rock1']], hangers: [8, 14], enemies: [[12, 'bat']], storyItems: [[3, 'wing']], versusItems: [[3, 'wing']] },
    { segments: [[0, 5, 0], [7, 4, 1], [13, 7, 0]], floats: [[5, 2, 3], [11, 2, 3]], hangers: [4, 16], enemies: [[9, 'bee'], [16, 'bat']], versusItems: [[15, 'web']] },
    { segments: [[0, 4, 0], [6, 3, 2], [11, 3, 1], [16, 4, 0]], floats: [[4, 2, 3], [9, 2, 4], [14, 2, 3]], hangers: [10], enemies: [[12, 'bat'], [17, 'bee']], storyItems: [[1, 'torch']], versusItems: [[10, 'torch', 1]] },
    { segments: [[0, 20, 0]], hangers: [5, 10, 15], enemies: [[8, 'bee'], [14, 'bat']], versusItems: [[17, 'wing']] },
  ],
  boss: {
    kind: 'princes',
    arena: { segments: [[0, 20, 0]], floats: [[3, 3, 3], [14, 3, 3]], deco: [[1, 'rock2'], [18, 'rock2']] },
  },
  storyStart: [0, 2],
  versusStart: [3, 16],
};

export const LEVEL_PLANE: LevelDef = {
  id: 'plane',
  name: 'Duelo no Céu',
  intro: 'Montado no príncipe: ondas de inimigos e, no fim, o Diabrete Gigante!',
  theme: 'sky',
  ember: true,
  tiles: 'tiles_sky',
  winText: 'O Diabrete Gigante caiu do céu!',
  shmup: true,
  shmupBoss: 'imp',
  screens: [{ segments: [] }, { segments: [] }, { segments: [] }, { segments: [] }, { segments: [] }],
  storyStart: [0, 3],
  versusStart: [3, 16],
};

export const LEVEL_MAUSOLEUM: LevelDef = {
  id: 'mausoleum',
  name: 'Mausoléu do Xamã',
  intro: 'Proteja a urna dos dois lados! Três toques nela e recomeça.',
  theme: 'haunted',
  tiles: 'tilemap',
  winText: 'A urna está a salvo!',
  mausoleum: { waves: 6 },
  screens: [{ segments: [[0, 20, 0]], floats: [[3, 3, 3], [14, 3, 3]] }],
  storyStart: [0, 9],
  versusStart: [3, 16],
};

/**
 * Área bônus das Ilhas da Maré: a Árvore Oca. Aparece no mapa da Maré depois da Maré Alta.
 * Fase curta de chave e porta dentro do tronco, com 3 presentes (ouro para o Empório).
 */
export const LEVEL_HOLLOW: LevelDef = {
  id: 'hollowtree',
  name: 'Árvore Oca',
  intro: 'Uma árvore oca. Leve a chave até a porta, lá no alto.',
  theme: 'shore',
  tiles: 'tiles_forest',
  secret: true,
  bonus: { area: 'mare', after: 'hightide', landmark: 'stump', scale: 0.55 },
  winText: 'A árvore guardava um tesouro!',
  screens: [
    { segments: [[0, 20, 0]], floats: [[5, 3, 2], [11, 3, 4]], deco: [[1, 'tree'], [18, 'bush']], sign: [2, 'Área bônus!\nPresentes valem ouro.'] },
    { segments: [[0, 8, 0], [10, 10, 1]], floats: [[3, 2, 3], [14, 3, 4]], deco: [[17, 'tree']] },
  ],
  puzzle: {
    key: [0, 12, 4],
    door: [1, 17, 1],
    gifts: [[0, 6, 2], [1, 3, 3], [1, 15, 4]],
    ladders: [[0, 12, 0, 4]],
    springs: [[1, 8, 0]],
  },
  storyStart: [0, 1],
  versusStart: [3, 16],
};

/** Três plantas de área bônus (chave, porta, 3 presentes), reaproveitadas com o chão de cada mundo. */
const BONUS_PLANS: Array<Pick<LevelDef, 'screens' | 'puzzle'>> = [
  {
    screens: [
      { segments: [[0, 20, 0]], floats: [[5, 3, 2], [11, 3, 4]], sign: [2, 'Área bônus!\nPresentes valem ouro.'] },
      { segments: [[0, 8, 0], [10, 10, 1]], floats: [[3, 2, 3], [14, 3, 4]] },
    ],
    puzzle: { key: [0, 12, 4], door: [1, 17, 1], gifts: [[0, 6, 2], [1, 3, 3], [1, 15, 4]], ladders: [[0, 12, 0, 4]], springs: [[1, 8, 0]] },
  },
  {
    screens: [
      { segments: [[0, 10, 0], [12, 8, 1]], floats: [[4, 3, 3], [15, 3, 4]], sign: [2, 'Área bônus!\nA chave está no fim.'] },
      { segments: [[0, 20, 0]], floats: [[6, 3, 2], [12, 3, 4]] },
    ],
    puzzle: { key: [1, 13, 4], door: [0, 3, 0], gifts: [[0, 5, 3], [0, 16, 4], [1, 7, 2]], ladders: [[1, 13, 0, 4]], springs: [[0, 13, 1]] },
  },
  {
    screens: [
      { segments: [[0, 6, 0], [8, 12, 0]], floats: [[6, 2, 2], [11, 3, 3], [15, 3, 5]], sign: [2, 'Área bônus!\nSuba até a chave.'] },
      { segments: [[0, 20, 0]], floats: [[3, 3, 3], [9, 3, 5]] },
    ],
    puzzle: { key: [0, 16, 5], door: [1, 17, 0], gifts: [[0, 12, 3], [1, 4, 3], [1, 10, 5]], ladders: [[0, 12, 0, 3], [1, 10, 0, 5]], springs: [[1, 15, 0]] },
  },
];

function bonusLevel(id: string, name: string, intro: string, winText: string, tiles: string, theme: Theme, plan: number, bonus: NonNullable<LevelDef['bonus']>, deco: Array<[number, DecoKind]> = []): LevelDef {
  const p = BONUS_PLANS[plan];
  return {
    id,
    name,
    intro,
    theme,
    tiles,
    secret: true,
    bonus,
    winText,
    screens: p.screens.map((sc, i) => ({ ...sc, deco: i === 0 ? deco : [] })),
    puzzle: p.puzzle,
    storyStart: [0, 1],
    versusStart: [3, 16],
  };
}

/** Áreas bônus dos outros mundos (uma por mundo, como a Árvore Oca). */
export const BONUS_LEVELS: LevelDef[] = [
  bonusLevel('sheeppen', 'Curral Esquecido', 'Um curral vazio no capim. Alguém deixou presentes para ovelhas que nunca voltaram.', 'O curral guardava ouro!', 'tiles_prairie', 'shore', 1, { area: 'pradaria', after: 'farm', landmark: 'bld_yellow_barracks', scale: 0.4 }, [[17, 'bush']]),
  bonusLevel('sunkenhut', 'Cabana Afundada', 'Uma cabana de lagarto meio afundada no pântano. Lá dentro, ainda seco, um baú.', 'A cabana guardava ouro!', 'tiles_swamp', 'shore', 2, { area: 'lagoa', after: 'fisherman', landmark: 'bld_black_house1', scale: 0.45 }, [[18, 'dead_tree']]),
  bonusLevel('cocoonhall', 'Salão dos Casulos', 'Casulos pendurados até o teto. Nem todos guardam aranhas: alguns guardam tesouros.', 'Os casulos guardavam ouro!', 'tiles_cave', 'cave', 0, { area: 'teias', after: 'darkcave', landmark: 'cocoon', scale: 1.4 }, [[17, 'rock2']]),
  bonusLevel('obsidianvault', 'Cofre de Obsidiana', 'Um cofre no vidro negro do vulcão. O Minotauro guardava o que não queria ver.', 'O cofre guardava ouro!', 'tiles_volcano', 'volcano', 1, { area: 'forja', after: 'geysers', landmark: 'map_volcano', scale: 0.175 }, [[17, 'rock1']]),
  bonusLevel('mushroomring', 'Roda de Cogumelos', 'Uma roda de cogumelos que os gnomos juram ser encantada. Pule nos grandes.', 'A roda guardava ouro!', 'tiles_forest', 'shore', 2, { area: 'bosque', after: 'treetops', landmark: 'mushroom', scale: 1.6 }, [[17, 'tree']]),
  bonusLevel('goldpocket', 'Bolsão de Ouro', 'Um bolsão de ouro que nenhum goblin achou. Ainda.', 'O bolsão era seu!', 'tiles_mine', 'cave', 0, { area: 'minas', after: 'goldvein', landmark: 'gold_stone_big', scale: 0.6 }, [[17, 'gold']]),
  bonusLevel('cloudnest', 'Ninho nas Nuvens', 'Um ninho enorme no meio da brasa. Quem o deixou ali voou para longe.', 'O ninho guardava ouro!', 'tiles_sky', 'sky', 1, { area: 'ceu', after: 'firewinds', landmark: 'bld_red_tower', scale: 0.4 }),
  bonusLevel('featherspire', 'Torre das Penas', 'Uma torre esquecida do reino das asas, cheia de penas e de moedas.', 'A torre guardava ouro!', 'tiles_sky', 'sky', 2, { area: 'reino', after: 'wingcastle', landmark: 'bld_purple_monastery', scale: 0.35 }),
];

/** Fase secreta: um desenho perdido dos anos 1930 (preto e branco, grão de película). */
export const LEVEL_RETRO: LevelDef = {
  id: 'retro',
  name: 'Desenho Perdido (1930)',
  intro: 'A caveira entrou num desenho de 1930! Segure ATACAR para atirar.',
  theme: 'shore',
  tiles: 'tilemap',
  winText: 'FIM. (O desenho perdido foi salvo.)',
  secret: true,
  retro: true,
  gun: { spawns: ['gnoll', 'goblin', 'skull'], every: 2300 },
  screens: [
    { segments: [[0, 8, 0], [10, 10, 0]], floats: [[12, 3, 3]], deco: [[2, 'tree']], enemies: [[15, 'skull']] },
    { segments: [[0, 6, 0], [6, 3, 1], [11, 9, 0]], floats: [[9, 2, 3]], enemies: [[7, 'gnoll'], [16, 'skull']] },
    { segments: [[0, 5, 0], [7, 3, 2], [12, 8, 0]], floats: [[10, 2, 3]], enemies: [[13, 'goblin'], [17, 'skull']] },
    { segments: [[0, 20, 0]], deco: [[16, 'tree']], enemies: [[6, 'skull'], [10, 'gnoll'], [14, 'goblin']] },
  ],
  storyStart: [0, 2],
  versusStart: [3, 16],
};


// ---------- Área 1: Ilhas da Maré ----------

/** Praia dos Caranguejos: um caranguejo leva a chave nas costas. Um golpe o vira e ela cai. */
export const LEVEL_CRABS: LevelDef = {
  id: 'crabs',
  name: 'Praia dos Caranguejos',
  intro: 'Um caranguejo fugiu com a chave! Bata nele e leve-a até a porta.',
  theme: 'shore',
  tiles: 'tiles_sand',
  winText: 'A porta da praia abriu!',
  puzzle: {
    key: [1, 10, 0],
    keyOnCrab: true,
    crabs: [
      [1, 10, 0, 8],
      [0, 15, 0, 5],
      [2, 8, 1, 3],
    ],
    door: [2, 18, 2],
    gifts: [
      [0, 6, 2],
      [1, 15, 3],
      [2, 14, 3],
    ],
    springs: [[1, 12, 0]],
  },
  screens: [
    { segments: [[0, 8, 0], [10, 10, 0]], floats: [[5, 3, 2]], deco: [[1, 'tree'], [18, 'rock1']] },
    { segments: [[0, 20, 0]], floats: [[3, 3, 2], [14, 3, 3]], deco: [[1, 'rock2'], [19, 'tree']], sign: [2, 'Bata no caranguejo:\na chave cai!'] },
    { segments: [[0, 6, 0], [6, 4, 1], [10, 4, 2], [16, 4, 2]], floats: [[14, 2, 3]], deco: [[2, 'skull_spike']] },
  ],
  storyStart: [0, 2],
  versusStart: [3, 16],
};

/** Maré Alta: a maré sobe e desce sozinha; o chão baixo fica debaixo d'água. */
export const LEVEL_HIGHTIDE: LevelDef = {
  id: 'hightide',
  name: 'Maré Alta',
  intro: 'A maré sobe e desce sozinha. Quando ela vier, fique no alto!',
  theme: 'shore',
  tiles: 'tiles_sand',
  winText: 'Você venceu a maré!',
  sea: {
    tide: { high: 80, hold: 4500, move: 2200 },
    crates: [
      [1, 9, 2],
      [3, 4, 2],
      [3, 9, 2],
      [3, 14, 2],
    ],
  },
  screens: [
    {
      segments: [[0, 7, 0], [7, 3, 1], [10, 5, 0], [15, 2, 2], [17, 3, 0]],
      floats: [[12, 2, 2]],
      deco: [[1, 'tree'], [16, 'rock1']],
      enemies: [[18, 'lizard_sand']],
      sign: [3, 'A maré vai subir:\nfique no alto!'],
    },
    { segments: [[0, 3, 1], [3, 6, 0], [11, 4, 0], [15, 5, 1]], floats: [[6, 2, 2]], deco: [[17, 'tree']], enemies: [[5, 'lizard_tide'], [13, 'gnoll_wreck']] },
    {
      segments: [[0, 5, 0], [5, 2, 2], [7, 6, 0], [13, 2, 2], [15, 5, 0]],
      floats: [[9, 3, 3]],
      deco: [[3, 'rock2']],
      enemies: [[10, 'lizard_sand'], [17, 'goblin_pirate']],
      storyItems: [[10, 'harpoon', 3]],
    },
    { segments: [[0, 4, 0], [6, 3, 1], [11, 3, 1], [16, 4, 0]], enemies: [[7, 'lizard_tide'], [12, 'goblin_pirate']] },
    { segments: [[0, 6, 0], [6, 3, 2], [9, 6, 0], [15, 5, 1]], floats: [[11, 3, 3]], deco: [[18, 'tree']], enemies: [[11, 'gnoll_wreck'], [17, 'lizard_sand'], [13, 'goblin_pirate']] },
  ],
  storyStart: [0, 2],
  versusStart: [3, 16],
};

/** Destroços do Naufrágio: tábuas soltas que afundam ao pisar e restos de um navio. */
export const LEVEL_WRECK: LevelDef = {
  id: 'wreck',
  name: 'Destroços do Naufrágio',
  intro: 'Tábuas soltas afundam logo depois de pisadas. Não pare em cima delas!',
  theme: 'shore',
  tiles: 'tiles_ship',
  winText: 'Você atravessou o naufrágio!',
  sea: {
    planks: [
      [0, 6, 3, 0],
      [1, 3, 2, 0],
      [1, 5, 2, 0],
      [1, 10, 2, 1],
      [1, 12, 2, 1],
      [2, 4, 2, 1],
      [2, 6, 2, 1],
      [2, 12, 2, 1],
      [2, 14, 2, 0],
      [3, 5, 2, 1],
      [3, 7, 2, 1],
      [3, 11, 3, 0],
      [4, 4, 3, 0],
      [4, 11, 3, 1],
    ],
    hulls: [
      [1, 7, 3, 1],
      [2, 8, 4, 2],
      [4, 7, 4, 1],
    ],
    masts: [[2, 10, 2, 3]],
  },
  screens: [
    // R2-09: o 2º vão do c0 tem 2 tiles (o de 3 fica para o fim da fase) e o gnoll sai da borda de pouso.
    { segments: [[0, 6, 0], [9, 3, 1], [14, 6, 0]], deco: [[2, 'dead_tree'], [17, 'bones']], enemies: [[19, 'gnoll_wreck']] },
    { segments: [[0, 3, 0], [7, 3, 1], [14, 6, 0]], enemies: [[8, 'shark_coral'], [17, 'gnoll_wreck']] },
    { segments: [[0, 4, 0], [8, 4, 2], [16, 4, 0]], enemies: [[10, 'gnoll_wreck'], [18, 'shark']], storyItems: [[2, 'harpoon']] },
    { segments: [[0, 5, 1], [9, 2, 0], [14, 6, 0]], enemies: [[10, 'shark_coral'], [16, 'goblin_pirate']] },
    { segments: [[0, 4, 0], [7, 4, 1], [14, 6, 0]], deco: [[18, 'skull_spike']], enemies: [[9, 'gnoll_wreck'], [17, 'shark_hammer']] },
  ],
  storyStart: [0, 2],
  versusStart: [3, 16],
};

/** Navio Pirata: Convés. Canhões, goblins marujos e bombardeiros; o capitão no tombadilho. */
export const LEVEL_DECK: LevelDef = {
  id: 'deck',
  name: 'Navio Pirata: Convés',
  intro: 'Suba a bordo! Canhões disparam pelo convés: pule as balas ou defenda.',
  theme: 'shore',
  tiles: 'tiles_ship',
  winText: 'O convés é seu!',
  sea: {
    hulls: [
      [0, 8, 12, 1],
      [1, 0, 20, 1],
      [2, 0, 8, 1],
      [2, 8, 4, 2],
      [2, 12, 8, 1],
      [3, 0, 6, 1],
      [3, 9, 11, 1],
      [4, 0, 5, 1],
      [4, 5, 3, 2],
      [4, 8, 12, 3],
    ],
    masts: [
      [0, 14, 1, 6],
      [1, 6, 1, 6],
      [1, 13, 1, 6],
      [2, 4, 1, 6],
      [3, 14, 1, 6],
    ],
    cannons: [
      [0, 18, 1, -1, 2600],
      [1, 10, 1, -1, 2400],
      [1, 19, 1, -1, 2400, 1200],
      [2, 11, 2, -1, 2200],
      [3, 18, 1, -1, 2000],
      [4, 19, 3, -1, 2600],
    ],
  },
  screens: [
    { segments: [[0, 6, 0], [8, 12, 1]], floats: [[6, 2, 1]], deco: [[1, 'barrel']], enemies: [[18, 'goblin_pirate']], sign: [3, 'Bala de canhão:\npule ou defenda!'] },
    { segments: [[0, 20, 1]], floats: [[5, 3, 3], [12, 3, 3]], enemies: [[8, 'goblin_bomber'], [15, 'goblin_pirate']] },
    { segments: [[0, 8, 1], [8, 4, 2], [12, 8, 1]], floats: [[16, 3, 3]], enemies: [[5, 'goblin_pirate'], [10, 'goblin_bomber'], [17, 'goblin_pirate']] },
    { segments: [[0, 6, 1], [9, 11, 1]], floats: [[7, 1, 2]], enemies: [[12, 'goblin_bomber'], [16, 'goblin_pirate']] },
    { segments: [[0, 5, 1], [5, 3, 2], [8, 12, 3]], enemies: [[13, 'goblin_captain'], [17, 'goblin_bomber']] },
  ],
  storyStart: [0, 2],
  versusStart: [3, 16],
};

/** Caverna Submarina: tudo debaixo d'água. A caveira vira Tubarão e nada livre. */
export const LEVEL_UNDERSEA: LevelDef = {
  id: 'undersea',
  name: 'Caverna Submarina',
  intro: 'Na água você vira Tubarão! PULAR sobe, ▼ desce.',
  theme: 'cave',
  tiles: 'tiles_cave',
  winText: 'Você atravessou a caverna submarina!',
  undersea: true,
  sea: {
    jellies: [
      [0, 12, 4, 1],
      [1, 9, 4, 1],
      [1, 11, 3, 0],
      [2, 8, 3, 0],
      [2, 10, 4, 2],
      [2, 16, 4, 1],
      [3, 9, 4, 1],
      [3, 11, 3, 0],
      [3, 18, 4, 2],
      [4, 5, 4, 1],
      [4, 13, 4, 0],
      [4, 15, 4, 1],
    ],
    corals: [
      [0, 10, 0],
      [0, 14, 0],
      [1, 8, 0],
      [1, 12, 0],
      [2, 7, 0],
      [2, 15, 0],
      [2, 18, 0],
      [3, 2, 0],
      [3, 15, 2],
      [4, 12, 0],
      [4, 17, 0],
    ],
  },
  screens: [
    { segments: [[0, 6, 0], [6, 2, 3], [8, 12, 0]], deco: [[2, 'rock2']], enemies: [[16, 'shark_coral']], sign: [2, 'PULAR: sobe.\n▼: desce.'] },
    { segments: [[0, 4, 0], [4, 2, 4], [6, 8, 0], [14, 2, 3], [16, 4, 0]], enemies: [[18, 'shark_hammer']] },
    { segments: [[0, 3, 0], [3, 3, 3], [6, 6, 0], [12, 2, 4], [14, 6, 0]], enemies: [[9, 'shark_coral'], [17, 'lizard_tide']] },
    { segments: [[0, 5, 0], [5, 2, 4], [7, 6, 0], [13, 3, 2], [16, 4, 0]], enemies: [[10, 'shark_hammer'], [17, 'shark_coral']] },
    { segments: [[0, 8, 0], [8, 2, 4], [10, 10, 0]], deco: [[18, 'rock1']], enemies: [[14, 'shark_elite']] },
  ],
  storyStart: [0, 2],
  versusStart: [3, 16],
};

/** Comportas do Farol: alavancas abrem e fecham as comportas (maré alta ou baixa). */
export const LEVEL_FLOODGATES: LevelDef = {
  id: 'floodgates',
  name: 'Comportas do Farol',
  intro: 'Alavancas mudam a maré: a alta ergue caixotes, a baixa abre caminhos.',
  theme: 'shore',
  tiles: 'tiles_sand',
  winText: 'O farol iluminou o caminho!',
  sea: {
    tide: { high: 200, hold: 0, move: 2500 },
    levers: [
      // c0 (LD5-05): no alto, a salvo da maré. No chão, um golpe à toa afogava quem ainda ia aprender.
      [0, 4, 3],
      [1, 2, 1],
      [2, 2, 4],
      [3, 1, 2],
    ],
    crates: [
      [0, 8, 2],
      [0, 10, 2],
      [1, 3, 2],
      [1, 5, 2],
      [3, 4, 3],
    ],
    lighthouse: [0, 16, 0],
  },
  screens: [
    // Maré alta: os caixotes viram ponte até o arpão (o tubarão nada). Maré baixa: o caminho por baixo.
    { segments: [[0, 6, 0], [6, 2, 1], [12, 8, 0]], floats: [[4, 2, 3], [13, 2, 4]], deco: [[1, 'tree']], storyItems: [[14, 'harpoon', 4]], sign: [2, 'A ALAVANCA sobe\ne baixa a maré.'] },
    { segments: [[0, 3, 0], [7, 13, 4]], floats: [[1, 2, 1]], enemies: [[14, 'goblin_pirate']] },
    { segments: [[0, 4, 4], [4, 10, 0], [14, 6, 2]], floats: [[7, 2, 2]], enemies: [[10, 'lizard_tide']] },
    { segments: [[0, 4, 2], [7, 13, 4]], deco: [[18, 'tree']], enemies: [[15, 'gnoll_wreck']] },
  ],
  storyStart: [0, 2],
  versusStart: [3, 16],
};

/** Navio Pirata: Mastros. O convés está quebrado: o caminho é pelas vergas e cestos de gávea. */
export const LEVEL_MASTS: LevelDef = {
  id: 'masts',
  name: 'Navio Pirata: Mastros',
  intro: 'O convés afundou no meio. Atravesse pelo alto dos mastros!',
  theme: 'shore',
  tiles: 'tiles_ship',
  winText: 'Você dominou os mastros!',
  sea: {
    hulls: [
      [0, 0, 20, 1],
      [1, 0, 4, 1],
      [1, 16, 4, 1],
      [2, 0, 7, 1],
      [2, 11, 9, 1],
      [3, 0, 3, 1],
      [3, 17, 3, 1],
      [4, 0, 6, 1],
      [4, 6, 14, 2],
    ],
    masts: [
      [0, 7, 1, 6],
      [0, 16, 1, 6],
      [1, 9, 1, 6],
      [2, 13, 1, 6],
      [3, 9, 1, 6],
      [4, 10, 2, 5],
    ],
    cannons: [
      [0, 19, 1, -1, 2200],
      [2, 18, 1, -1, 1800],
      [4, 19, 2, -1, 2000],
    ],
  },
  screens: [
    { segments: [[0, 20, 1]], floats: [[6, 3, 3], [11, 3, 4], [15, 3, 5]], enemies: [[9, 'goblin_pirate'], [14, 'goblin_bomber']] },
    { segments: [[0, 4, 1], [16, 4, 1]], floats: [[3, 3, 3], [7, 3, 4], [11, 3, 4], [14, 3, 3]], enemies: [[18, 'goblin_bomber']] },
    { segments: [[0, 7, 1], [11, 9, 1]], floats: [[6, 2, 3], [9, 2, 4], [12, 3, 5], [16, 3, 3]], enemies: [[3, 'goblin_pirate'], [15, 'goblin_bomber']] },
    { segments: [[0, 3, 1], [17, 3, 1]], floats: [[2, 3, 3], [5, 2, 4], [8, 3, 5], [12, 2, 4], [14, 3, 3]], enemies: [[18, 'goblin_pirate']] },
    { segments: [[0, 6, 1], [6, 14, 2]], enemies: [[9, 'goblin_captain'], [14, 'goblin_bomber'], [17, 'goblin_pirate']] },
  ],
  storyStart: [0, 2],
  versusStart: [3, 16],
};

/** Recife de Coral: corais de fogo, águas-vivas, maré e tubarões de todo tipo. */
export const LEVEL_REEF: LevelDef = {
  id: 'reef',
  name: 'Recife de Coral',
  intro: 'Corais que queimam e a maré que não para. Depois daqui, o Rei.',
  theme: 'shore',
  tiles: 'tiles_sand',
  winText: 'O recife ficou para trás. O Rei espera!',
  sea: {
    tide: { high: 70, hold: 5000, move: 2000 },
    crates: [
      [0, 8, 2],
      [0, 14, 2],
      [1, 15, 2],
      [3, 5, 2],
      [3, 9, 2],
      [3, 13, 2],
    ],
    corals: [
      // c0: um coral só, no pouso (ensina). O 2º coral tirava o pouso e pedia pique na 1ª tela (DIF3-01).
      // O pouso fica no h1 (ver o c0 abaixo), então o coral também.
      [0, 11, 1],
      // c1 (R4-04): só o coral do tile 9. O do 7 somava coral, maré sobre o chão e vão de 2 na mesma tela.
      [1, 9, 0],
      [2, 6, 0],
      [2, 17, 0],
      [3, 2, 0],
      [3, 17, 1],
      [4, 8, 0],
      [4, 10, 0],
    ],
    jellies: [
      [1, 15, 3, 1],
      [2, 10, 4, 2],
      [2, 14, 4, 1],
      [3, 10, 3, 1],
      [4, 13, 3, 1],
    ],
  },
  screens: [
    // c0 (R3-09): tudo no h1, acima da maré cheia (água em 438, h1 em 408). No h0, o começo e o pouso ficavam
    // 34 px debaixo d'água metade do tempo (quem renascia no começo com a maré cheia se afogava): maré, coral e
    // salto juntos na 1ª tela. A maré fica nos vãos e volta a cobrir o chão do c1 em diante. O pouso começa um
    // tile antes (1º vão de 1 tile, ~130 px antes do coral). DIF5-03: sem tubarão aqui (ele andava até o pouso do
    // 2º vão, de 4 tiles): a tela ensina só o coral, e o tubarão de coral espera no c2.
    { segments: [[0, 8, 1], [9, 5, 1], [16, 4, 1]], deco: [[1, 'tree']] },
    // c1 (R4-04): a maré sobre o chão é a regra nova da tela. O 1º vão tem 1 tile (o h1 vai até o 4); o chão
    // baixo (h0, coberto na maré cheia) fica só nos tiles 6–9, e um degrau h1 (10–11) leva ao h2 sem vão:
    // na volta 1 o explorador ainda se afogava no vão do 4–5 e na maré sobre o h0 comprido (x ≈ 1640 e 1760).
    { segments: [[0, 5, 1], [6, 4, 0], [10, 2, 1], [12, 3, 2], [17, 3, 1]], enemies: [[8, 'lizard_tide'], [18, 'shark_hammer']] },
    { segments: [[0, 3, 1], [5, 4, 0], [11, 3, 2], [16, 4, 0]], floats: [[8, 3, 3]], enemies: [[12, 'shark_coral'], [18, 'lizard_sand']] },
    { segments: [[0, 5, 0], [7, 2, 1], [11, 2, 2], [15, 5, 1]], enemies: [[3, 'lizard_tide'], [18, 'shark_elite']] },
    { segments: [[0, 4, 1], [6, 6, 0], [14, 6, 1]], floats: [[8, 3, 2]], deco: [[18, 'skull_spike']], enemies: [[11, 'shark_hammer'], [17, 'goblin_captain']] },
  ],
  storyStart: [0, 2],
  versusStart: [3, 16],
};

/** Arena do Rei Tubarão: o chefe manda na maré. */
export const LEVEL_SHARKKING: LevelDef = {
  id: 'sharkking',
  name: 'Arena do Rei Tubarão',
  intro: 'O Rei Tubarão-Arpão manda na maré. Na maré baixa ele encalha: é a sua chance!',
  theme: 'shore',
  tiles: 'tiles_sand',
  winText: 'O Rei Tubarão-Arpão caiu! Fragmento da coroa recuperado!',
  sea: {
    tide: { high: 92, hold: 0, move: 1400, manual: true },
    crates: [[0, 8, 2]],
    corals: [[1, 10, 1]],
  },
  screens: [
    { segments: [[0, 8, 0], [10, 10, 0]], deco: [[2, 'tree']], enemies: [[17, 'goblin_pirate']] },
    { segments: [[0, 5, 0], [6, 7, 1], [15, 5, 0]], enemies: [[9, 'gnoll_wreck'], [17, 'shark_hammer']] },
    // R5-04: um inimigo por vez no c0, o mais fraco (volta 2). O forte foi para o c2, que na história vira a arena (levelFor): lá ele não entra.
    { segments: [[0, 20, 0]], enemies: [[10, 'shark_coral']] },
  ],
  boss: {
    kind: 'sharkking',
    arena: { segments: [[0, 4, 2], [4, 12, 0], [16, 4, 2]], floats: [[8, 4, 4]], deco: [[1, 'skull_spike'], [18, 'skull_spike']] },
  },
  storyStart: [0, 2],
  versusStart: [3, 16],
};

/** Trono do Xamã: a revelação, a escolha e, se o jogador escolher lutar, o Xamã. */
export const LEVEL_FINALE: LevelDef = {
  id: 'finale',
  name: 'Trono do Xamã',
  intro: 'A coroa devolveu o seu corpo. Agora, o Xamã.',
  theme: 'haunted',
  tiles: 'tilemap',
  winText: 'O Xamã caiu. Os selos voltaram.',
  finale: true,
  screens: [
    { segments: [[0, 20, 0]], floats: [[6, 3, 2], [12, 3, 3]], deco: [[3, 'skull_spike'], [16, 'skull_spike']] },
    { segments: [[0, 20, 0]] },
  ],
  boss: {
    kind: 'shaman',
    arena: { segments: [[0, 20, 0]], floats: [[3, 3, 3], [14, 3, 3]], deco: [[1, 'skull_spike'], [18, 'skull_spike']] },
  },
  storyStart: [0, 2],
  versusStart: [3, 16],
};


// ---------- Área 2: Pradaria dos Ossos ----------

/** Estrada dos Ossos: a entrada da pradaria, terra dos Gnolls. */
export const LEVEL_ROAD: LevelDef = {
  id: 'road',
  name: 'Estrada dos Ossos',
  intro: 'A pradaria dos Gnolls. Os caçadores jogam ossos que voltam como bumerangue!',
  theme: 'shore',
  tiles: 'tiles_prairie',
  winText: 'Você chegou à pradaria!',
  field: { boulders: [[2, 15, 1, -1, 4200]] },
  screens: [
    // R2-09: gnoll no tile 18, fora do alcance de quem está na borda do vão.
    { segments: [[0, 9, 0], [11, 9, 0]], deco: [[1, 'house'], [6, 'bush'], [17, 'tree']], enemies: [[18, 'gnoll']], sign: [3, 'Pradaria dos Ossos:\nterra dos Gnolls.'] },
    { segments: [[0, 6, 0], [6, 3, 1], [11, 9, 0]], deco: [[13, 'bush'], [18, 'stone']], enemies: [[8, 'gnoll_hunter'], [16, 'goblin']], storyItems: [[2, 'bone']] },
    { segments: [[0, 8, 0], [10, 4, 1], [16, 4, 0]], floats: [[8, 2, 2]], deco: [[3, 'bones'], [18, 'bush']], enemies: [[12, 'gnoll']] },
    { segments: [[0, 5, 0], [7, 6, 0], [15, 5, 0]], floats: [[5, 2, 2], [13, 2, 2]], deco: [[9, 'stone']], enemies: [[9, 'gnoll_hunter'], [17, 'gnoll']] },
    { segments: [[0, 20, 0]], deco: [[3, 'house'], [12, 'bush'], [18, 'tree']], enemies: [[10, 'gnoll_brute']] },
  ],
  storyStart: [0, 2],
  versusStart: [3, 16],
};

/** Estouro da Manada: bois em disparada pelo chão baixo; quem está no alto escapa. */
export const LEVEL_STAMPEDE: LevelDef = {
  id: 'stampede',
  name: 'Estouro da Manada',
  intro: 'A manada vem em disparada pelo chão! Quando ouvir o aviso, suba no alto.',
  theme: 'shore',
  tiles: 'tiles_prairie',
  winText: 'A manada passou, e você também!',
  field: { stampede: { every: 7500, count: 6, from: 'left' } },
  screens: [
    { segments: [[0, 6, 0], [6, 2, 2], [8, 6, 0], [14, 2, 1], [16, 4, 0]], floats: [[11, 2, 2]], deco: [[2, 'bush']], enemies: [[18, 'gnoll']], sign: [3, 'Estouro da manada:\nsuba no alto!'] },
    { segments: [[0, 4, 0], [4, 2, 2], [6, 6, 0], [12, 3, 1], [15, 5, 0]], floats: [[8, 2, 2], [17, 2, 2]], enemies: [[10, 'gnoll_hunter']] },
    { segments: [[0, 5, 0], [5, 2, 1], [7, 5, 0], [12, 2, 2], [14, 6, 0]], floats: [[9, 2, 2], [16, 3, 2]], deco: [[18, 'bones']], enemies: [[9, 'pig_wild'], [18, 'gnoll']] },
    { segments: [[0, 6, 0], [8, 3, 1], [11, 5, 0], [16, 4, 0]], floats: [[4, 2, 2], [13, 2, 2]], enemies: [[12, 'gnoll_hunter']] },
    { segments: [[0, 5, 0], [5, 2, 2], [7, 8, 0], [15, 5, 1]], floats: [[10, 2, 2]], deco: [[18, 'house']], enemies: [[9, 'gnoll_brute']] },
  ],
  storyStart: [0, 2],
  versusStart: [3, 16],
};

/** Cemitério de Ossos: ladeiras e rochas rolando. */
export const LEVEL_BONEYARD: LevelDef = {
  id: 'boneyard',
  name: 'Cemitério de Ossos',
  intro: 'Rochas rolam ladeira abaixo. Pule por cima ou quebre com um golpe!',
  theme: 'shore',
  tiles: 'tiles_prairie',
  winText: 'Você atravessou o cemitério!',
  field: {
    boulders: [
      // c0 (R4-05): rocha mais espaçada (6000 ms), sozinha na tela, para ensinar. LD5-06: ela rola só no alto e
      // cai no vão do 10–11, antes dos degraus: dá para ver a rocha passar do degrau, a salvo, e depois pular.
      [0, 18, 3, -1, 6000],
      [1, 3, 3, 1, 3200],
      [2, 18, 3, -1, 3000],
      [3, 18, 1, -1, 2800],
      [4, 19, 0, -1, 3000],
    ],
  },
  screens: [
    // R4-05: o c0 só tem a rocha (e a placa). O caçador vai para o c1, ao lado do bruto.
    { segments: [[0, 5, 0], [5, 2, 1], [7, 3, 2], [12, 8, 3]], deco: [[2, 'bones'], [4, 'skull_spike']], sign: [3, 'Rocha rolando:\npule ou golpeie!'] },
    { segments: [[0, 6, 3], [6, 2, 2], [8, 2, 1], [10, 10, 0]], deco: [[13, 'skull_spike'], [17, 'bones']], enemies: [[14, 'gnoll_brute'], [16, 'gnoll_hunter']] },
    { segments: [[0, 5, 0], [5, 3, 1], [8, 3, 2], [11, 3, 3], [14, 6, 3]], deco: [[2, 'dead_tree']], enemies: [[16, 'gnoll']] },
    { segments: [[0, 4, 3], [6, 4, 2], [12, 8, 1]], deco: [[15, 'bones']], enemies: [[8, 'gnoll_hunter']] },
    { segments: [[0, 20, 0]], deco: [[4, 'skull_spike'], [9, 'bones'], [17, 'skull_spike']], enemies: [[8, 'gnoll_brute'], [14, 'gnoll_hunter']] },
  ],
  storyStart: [0, 2],
  versusStart: [3, 16],
};

/** Fazenda dos Gnolls: as ovelhas pastam soltas; a chave está no alto do bloco. */
export const LEVEL_FARM: LevelDef = {
  id: 'farm',
  name: 'Fazenda dos Gnolls',
  intro: 'As ovelhas pastam soltas pela fazenda. Suba até a chave e leve-a até a porta.',
  theme: 'shore',
  tiles: 'tiles_prairie',
  winText: 'A porta da fazenda abriu!',
  puzzle: {
    key: [1, 8, 2],
    door: [2, 17, 0],
    gifts: [
      [0, 14, 3],
      [1, 18, 0],
      [2, 6, 4],
    ],
    ladders: [[1, 3, 0, 2]],
    springs: [[2, 6, 0]],
    sheep: [
      [0, 4, 0],
      [1, 11, 0],
    ],
  },
  screens: [
    { segments: [[0, 20, 0]], floats: [[13, 3, 3]], deco: [[1, 'house'], [18, 'bush']], sign: [2, 'Ovelhas soltas:\npasse com calma.'] },
    { segments: [[0, 6, 0], [6, 4, 2], [10, 10, 0]], floats: [[2, 3, 2]], deco: [[14, 'house']] },
    { segments: [[0, 20, 0]], floats: [[5, 3, 4]], deco: [[12, 'house'], [2, 'bush']] },
  ],
  storyStart: [0, 2],
  versusStart: [3, 16],
};

/** Capim Alto: Gnolls Espreitadores escondidos no capim. */
export const LEVEL_TALLGRASS: LevelDef = {
  id: 'tallgrass',
  name: 'Capim Alto',
  intro: 'Moitas que tremem não são vento: são Gnolls esperando você chegar perto.',
  theme: 'shore',
  tiles: 'tiles_prairie',
  winText: 'Nenhum Gnoll te pegou de surpresa!',
  screens: [
    { segments: [[0, 20, 0]], floats: [[9, 3, 2]], deco: [[3, 'bush'], [11, 'bush'], [17, 'bush']], enemies: [[11, 'gnoll_stalker']], sign: [2, 'No capim alto,\nalgo se mexe...'] }, // R5-05: um só, na moita do 11 (mais longe da placa)
    { segments: [[0, 7, 0], [9, 4, 1], [15, 5, 0]], deco: [[2, 'bush'], [16, 'bush']], enemies: [[5, 'gnoll_stalker'], [11, 'gnoll_hunter'], [17, 'gnoll_stalker']] },
    { segments: [[0, 5, 0], [5, 3, 2], [8, 12, 0]], floats: [[14, 2, 3]], deco: [[12, 'bush']], enemies: [[10, 'gnoll_stalker'], [13, 'gnoll_stalker'], [17, 'gnoll']] },
    { segments: [[0, 6, 0], [8, 6, 0], [16, 4, 1]], deco: [[1, 'bush'], [9, 'stone']], enemies: [[3, 'gnoll_stalker'], [10, 'gnoll_brute'], [12, 'gnoll_stalker']] },
    { segments: [[0, 20, 0]], deco: [[2, 'house'], [8, 'bush'], [15, 'bush']], enemies: [[6, 'gnoll_stalker'], [9, 'gnoll_stalker'], [12, 'gnoll_hunter'], [16, 'gnoll_stalker']] },
  ],
  storyStart: [0, 2],
  versusStart: [3, 16],
};

/** Caravana dos Gnolls: corrida e tiro contra a caravana. */
export const LEVEL_CARAVAN: LevelDef = {
  id: 'caravan',
  name: 'Caravana dos Gnolls',
  intro: 'Corrida e tiro! A caravana dos Gnolls não para de mandar caçadores.',
  theme: 'shore',
  tiles: 'tiles_prairie',
  winText: 'A caravana debandou!',
  gun: { spawns: ['gnoll_hunter', 'gnoll', 'goblin'] as CharId[], every: 1900 },
  field: { boulders: [[2, 19, 0, -1, 3500]] },
  screens: [
    { segments: [[0, 10, 0], [12, 8, 0]], floats: [[10, 2, 2]], deco: [[3, 'house']], enemies: [[16, 'gnoll']], sign: [2, 'Segure ATACAR:\ntiro sem parar!'] },
    { segments: [[0, 5, 0], [5, 4, 1], [11, 9, 0]], deco: [[14, 'bush']], enemies: [[7, 'gnoll_hunter'], [15, 'gnoll']] },
    { segments: [[0, 20, 0]], floats: [[6, 3, 3], [13, 3, 3]], deco: [[2, 'stone']], enemies: [[10, 'gnoll_brute']] },
    { segments: [[0, 6, 0], [8, 4, 1], [14, 6, 0]], deco: [[17, 'house']], enemies: [[9, 'gnoll_hunter'], [17, 'goblin']] },
    { segments: [[0, 20, 0]], deco: [[4, 'bones'], [18, 'tower']], enemies: [[8, 'gnoll'], [12, 'gnoll_hunter'], [16, 'gnoll_brute']] },
  ],
  storyStart: [0, 2],
  versusStart: [3, 16],
};

/** Moinhos do Vento: vãos largos cruzados nas correntes de vento, planando. */
export const LEVEL_WINDMILL: LevelDef = {
  id: 'windmill',
  name: 'Moinhos do Vento',
  intro: 'O vento da pradaria levanta quem entra nele. Segure PULAR no ar para planar.',
  theme: 'shore',
  tiles: 'tiles_prairie',
  winText: 'O vento te levou até o fim da pradaria!',
  winds: [
    [0, 8, 3],
    [1, 5, 3],
    [2, 6, 2],
    [2, 13, 2],
    [3, 5, 3],
    [3, 10, 2],
  ],
  screens: [
    { segments: [[0, 7, 0], [13, 7, 1]], floats: [[10, 2, 4]], deco: [[2, 'windmill']], enemies: [[19, 'gnoll']], sign: [3, 'Entre no VENTO: sobe.\nSegure PULAR: plana.'] },
    { segments: [[0, 4, 1], [12, 8, 0]], floats: [[8, 3, 4]], deco: [[17, 'windmill']], enemies: [[15, 'gnoll']], sign: [13, 'Moinho de ossos.\nNão pergunte.'] },
    { segments: [[0, 5, 0], [9, 3, 2], [16, 4, 0]], enemies: [[10, 'gnoll_hunter'], [18, 'gnoll_stalker']] },
    { segments: [[0, 4, 0], [14, 6, 1]], floats: [[8, 2, 5]], enemies: [[17, 'gnoll_brute']] },
    { segments: [[0, 20, 0]], deco: [[4, 'house'], [12, 'windmill']], enemies: [[9, 'gnoll'], [13, 'gnoll_hunter']] },
  ],
  storyStart: [0, 2],
  versusStart: [3, 16],
};

/** Covil do Rei Gnoll. */
export const LEVEL_GNOLLKING: LevelDef = {
  id: 'gnollking',
  name: 'Covil do Rei Gnoll',
  intro: 'O Rei Gnoll guarda o segundo fragmento. Ele salta, uiva e joga ossos!',
  theme: 'shore',
  tiles: 'tiles_prairie',
  winText: 'O Rei Gnoll caiu! Fragmento da coroa recuperado!',
  screens: [
    { segments: [[0, 8, 0], [10, 10, 0]], deco: [[2, 'bones'], [16, 'skull_spike']], enemies: [[17, 'gnoll']] },
    { segments: [[0, 6, 0], [7, 7, 1], [16, 4, 0]], deco: [[3, 'bush']], enemies: [[10, 'gnoll_brute']] },
    // R5-04: um inimigo por vez no c0, o mais fraco (volta 2). O forte foi para o c2, que na história vira a arena (levelFor): lá ele não entra.
    { segments: [[0, 20, 0]], enemies: [[10, 'gnoll_hunter']] },
  ],
  boss: {
    kind: 'gnollking',
    arena: { segments: [[0, 20, 0]], floats: [[2, 3, 2], [8, 4, 4], [15, 3, 2]], deco: [[1, 'skull_spike'], [9, 'bones'], [18, 'skull_spike']] },
  },
  storyStart: [0, 2],
  versusStart: [3, 16],
};


// ---------- Área 4: Caverna das Teias (fases novas) ----------

/** Pontes de Teia: fios esticados que se rompem logo depois de pisados. */
export const LEVEL_WEBBRIDGE: LevelDef = {
  id: 'webbridge',
  name: 'Pontes de Teia',
  intro: 'As pontes são fios de teia: elas se rompem logo depois de pisadas. Não pare!',
  theme: 'cave',
  tiles: 'tiles_cave',
  winText: 'Você atravessou as pontes de teia!',
  sea: {
    plankTex: 'web_plank',
    planks: [
      [0, 6, 2, 0],
      [0, 8, 3, 1],
      [1, 4, 3, 1],
      [1, 7, 2, 2],
      [1, 9, 3, 1],
      [1, 12, 2, 0],
      [2, 5, 2, 1],
      [2, 7, 2, 1],
      [2, 12, 2, 1],
      [2, 14, 2, 0],
      [3, 3, 3, 0],
      [3, 6, 2, 1],
      [3, 8, 3, 2],
      [3, 11, 3, 1],
      [3, 14, 3, 0],
    ],
  },
  screens: [
    { segments: [[0, 6, 0], [11, 9, 0]], hangers: [3, 14], deco: [[1, 'rock2']], enemies: [[19, 'spider_jumper']], sign: [2, 'Pontes de teia:\nnão pare em cima!'] },
    { segments: [[0, 4, 1], [14, 6, 0]], hangers: [8], enemies: [[17, 'spider_web']] },
    { segments: [[0, 5, 0], [9, 3, 2], [16, 4, 0]], hangers: [3], enemies: [[10, 'bat_vampire'], [18, 'spider']] },
    { segments: [[0, 3, 0], [17, 3, 0]], floats: [[9, 2, 4]], hangers: [10], enemies: [[18, 'spider_jumper']] },
    { segments: [[0, 20, 0]], hangers: [3, 17], enemies: [[7, 'spider_web'], [13, 'spider_widow']] },
  ],
  storyStart: [0, 2],
  versusStart: [3, 16],
};

/** Caverna Escura: só se enxerga perto das tochas. */
export const LEVEL_DARKCAVE: LevelDef = {
  id: 'darkcave',
  name: 'Caverna Escura',
  intro: 'Breu total. Encoste nas tochas para acendê-las; as 3 grandes abrem a saída.',
  theme: 'cave',
  tiles: 'tiles_cave',
  winText: 'As tochas mostraram a saída!',
  screens: [
    { segments: [[0, 20, 0]], floats: [[8, 3, 2]], enemies: [[14, 'spider']], sign: [2, 'ESTÁ ESCURO...\nEncoste nas tochas\npara acendê-las.'] },
    { segments: [[0, 6, 0], [7, 5, 1], [14, 6, 0]], enemies: [[17, 'spider_jumper'], [16, 'bat']] }, // DIF5-11: no escuro, 1º vão de 1 tile, e a saltadora fora do pouso do h1
    { segments: [[0, 5, 0], [7, 3, 2], [12, 8, 0]], floats: [[10, 2, 3]], enemies: [[15, 'spider_web']] },
    { segments: [[0, 7, 0], [9, 2, 1], [13, 7, 0]], enemies: [[4, 'bat_vampire'], [16, 'spider_jumper']] },
    { segments: [[0, 20, 0]], enemies: [[8, 'spider_widow']], sign: [12, 'Acenda as 3 TOCHAS\nGRANDES e a saída\nabre.'] },
  ],
  haunt: {
    dark: true,
    torches: true,
    candles: [
      { screen: 0, tile: 5 },
      { screen: 0, tile: 15, big: true },
      { screen: 1, tile: 3 },
      { screen: 1, tile: 10, h: 1 },
      { screen: 1, tile: 17, big: true },
      { screen: 2, tile: 2 },
      { screen: 2, tile: 14 },
      { screen: 3, tile: 3 },
      { screen: 3, tile: 18, big: true },
      { screen: 4, tile: 5 },
    ],
    doors: [{ id: 'exit', screen: 4, tile: 17, exit: true }],
  },
  storyStart: [0, 2],
  versusStart: [3, 16],
};

/** Salão dos Casulos: casulos pendurados balançam no caminho (encostar derruba). */
export const LEVEL_COCOONS: LevelDef = {
  id: 'cocoons',
  name: 'Salão dos Casulos',
  intro: 'Casulos pendurados sobem e descem nos fios. Encostar neles é virar comida!',
  theme: 'cave',
  tiles: 'tiles_cave',
  winText: 'Você passou pelo salão dos casulos!',
  sea: {
    jellyTex: 'cocoon',
    jellies: [
      [0, 8, 4, 1],
      [0, 13, 5, 2],
      [1, 6, 4, 2],
      [1, 14, 4, 1],
      [2, 9, 5, 1],
      [2, 16, 4, 1],
      [3, 5, 4, 1],
      [3, 10, 4, 1],
      [3, 15, 5, 2],
      [4, 6, 4, 1],
      [4, 10, 5, 1],
      [4, 14, 4, 1],
    ],
  },
  screens: [
    { segments: [[0, 20, 0]], hangers: [4, 16], enemies: [[17, 'spider']], sign: [2, 'Casulos balançando:\nnão encoste!'] },
    { segments: [[0, 5, 0], [7, 6, 1], [15, 5, 0]], hangers: [10], enemies: [[11, 'spider_web'], [17, 'spider_jumper']] },
    { segments: [[0, 20, 0]], floats: [[5, 3, 3], [12, 3, 3]], hangers: [3], enemies: [[14, 'spider_widow']] },
    { segments: [[0, 4, 0], [6, 3, 2], [11, 9, 0]], enemies: [[16, 'bat_vampire']] },
    { segments: [[0, 20, 0]], hangers: [8, 12], enemies: [[17, 'spider_widow']] },
  ],
  storyStart: [0, 2],
  versusStart: [3, 16],
};

/** Tiro na Teia: corrida e tiro pela caverna. */
export const LEVEL_WEBGUN: LevelDef = {
  id: 'webgun',
  name: 'Tiro na Teia',
  intro: 'Corrida e tiro! Aranhas saltadoras e morcegos vampiros vêm em ondas.',
  theme: 'cave',
  tiles: 'tiles_cave',
  winText: 'A caverna foi limpa a tiros!',
  gun: { spawns: ['spider_jumper', 'bat_vampire', 'spider'] as CharId[], every: 1800 },
  screens: [
    { segments: [[0, 20, 0]], floats: [[7, 3, 3]], hangers: [11], enemies: [[14, 'spider']], sign: [2, 'Segure ATACAR:\ntiro sem parar!'] },
    { segments: [[0, 6, 0], [8, 4, 1], [14, 6, 0]], enemies: [[9, 'spider_web'], [16, 'bat']] },
    { segments: [[0, 4, 1], [6, 8, 0], [16, 4, 0]], floats: [[14, 2, 2]], hangers: [12], enemies: [[10, 'spider_jumper']] },
    { segments: [[0, 7, 0], [9, 3, 2], [14, 6, 0]], enemies: [[5, 'bat_vampire'], [15, 'spider_widow']] },
    { segments: [[0, 20, 0]], hangers: [10], enemies: [[8, 'spider_web'], [12, 'spider'], [16, 'spider_jumper']] },
  ],
  storyStart: [0, 2],
  versusStart: [3, 16],
};

/** Câmara dos Ovos: a chave está no ninho; uma parede de blocos de cor no caminho. */
export const LEVEL_EGGS: LevelDef = {
  id: 'eggs',
  name: 'Câmara dos Ovos',
  intro: 'A chave está no alto do ninho. Para passar a parede, troque a cor dos blocos.',
  theme: 'cave',
  tiles: 'tiles_cave',
  winText: 'A câmara dos ovos se abriu!',
  puzzle: {
    key: [1, 8, 3],
    door: [2, 17, 0],
    gifts: [
      [0, 15, 3],
      [1, 2, 0],
      [2, 13, 3],
    ],
    ladders: [[1, 3, 0, 3]],
    springs: [[0, 12, 0]],
    switches: [[2, 6, 0]],
    blocks: [
      [2, 10, 0, 'red'],
      [2, 10, 1, 'red'],
      [2, 10, 2, 'red'],
      [2, 10, 3, 'red'],
    ],
  },
  screens: [
    { segments: [[0, 20, 0]], floats: [[14, 3, 3]], sign: [2, 'A chave está no\nninho, lá em cima.'] },
    { segments: [[0, 6, 0], [6, 4, 3], [10, 10, 0]], floats: [[2, 3, 3]] },
    { segments: [[0, 20, 0]], floats: [[12, 3, 3]], sign: [3, 'PEGAR: solte a chave.\nBata na alavanca e\npegue de novo.'] },
  ],
  storyStart: [0, 2],
  versusStart: [3, 16],
};


// ---------- Área 5: Forja Vulcânica (fases novas) ----------

const VOLC = { theme: 'volcano' as const, tiles: 'tiles_volcano', storyStart: [0, 2] as [number, number], versusStart: [3, 16] as [number, number] };

/** Portões da Forja: a entrada da montanha, com os primeiros gêiseres. */
export const LEVEL_FORGEGATE: LevelDef = {
  ...VOLC,
  id: 'forgegate',
  name: 'Portões da Forja',
  intro: 'A montanha de fogo. Gêiser borbulhando? Espere o fogo passar!',
  winText: 'Você passou pelos portões da forja!',
  field: {
    geysers: [
      [0, 12, 1, 3200],
      [1, 14, 0, 3000],
      [1, 17, 0, 3000, 1500],
      [3, 8, 0, 2800],
      [3, 10, 0, 2800, 1400],
      [4, 6, 0, 3000],
      [4, 12, 0, 3000, 1000],
    ],
  },
  screens: [
    // R2-09: 1ª tela da Forja ensina só o gêiser: vão de 2 tiles, sem flutuante nem diabrete.
    { segments: [[0, 7, 0], [9, 5, 1], [16, 4, 0]], deco: [[2, 'rock2']], enemies: [], sign: [3, 'Gêiser borbulhando:\nespere o fogo passar!'] },
    { segments: [[0, 5, 0], [7, 3, 1], [12, 8, 0]], enemies: [[9, 'lizard_magma'], [15, 'imp']] },
    { segments: [[0, 6, 0], [8, 2, 2], [12, 8, 0]], floats: [[10, 2, 3]], deco: [[17, 'dead_tree']], enemies: [[14, 'minotaur_lava']] },
    { segments: [[0, 4, 1], [6, 6, 0], [14, 6, 1]], enemies: [[16, 'lizard_magma']] },
    { segments: [[0, 20, 0]], deco: [[18, 'skull_spike']], enemies: [[9, 'imp'], [15, 'minotaur_lava']] },
  ],
};

/** Maré de Lava: a lava sobe e desce; blocos de basalto boiam nela. */
export const LEVEL_LAVATIDE: LevelDef = {
  ...VOLC,
  id: 'lavatide',
  name: 'Maré de Lava',
  intro: 'A lava sobe como maré. Fique no alto ou em cima do basalto!',
  winText: 'Você venceu a maré de lava!',
  sea: {
    tide: { high: 80, hold: 4500, move: 2400, warn: 'A LAVA VAI SUBIR!' },
    crateTex: 'basalt',
    // Diferente da Maré Alta: aqui os vãos de lava são largos e só as balsas de basalto
    // atravessam (sobem e descem com a lava).
    crates: [
      [0, 7, 3],
      [0, 14, 3],
      [1, 4, 4],
      [1, 12, 4],
      [2, 3, 4],
      [2, 12, 4],
      [3, 4, 2],
      [3, 9, 2],
      [3, 14, 2],
    ],
  },
  screens: [
    { segments: [[0, 7, 0], [10, 4, 1], [17, 3, 0]], enemies: [[18, 'imp']], sign: [3, 'A lava sobe e desce.\nFique no alto!'] },
    { segments: [[0, 4, 1], [9, 3, 2], [16, 4, 0]], floats: [[10, 2, 5]], enemies: [[10, 'lizard_magma'], [18, 'imp']] },
    { segments: [[0, 3, 0], [8, 4, 2], [16, 4, 0]], enemies: [[17, 'minotaur_lava']] },
    { segments: [[0, 4, 0], [6, 3, 1], [11, 3, 1], [16, 4, 0]], enemies: [[12, 'imp']] },
    { segments: [[0, 6, 0], [6, 3, 2], [9, 6, 0], [15, 5, 1]], floats: [[11, 3, 3]], enemies: [[11, 'lizard_magma'], [17, 'minotaur_obsidian']] },
  ],
};

/** Gêiseres de Fogo: campos inteiros de gêiseres em ritmo. */
export const LEVEL_GEYSERS: LevelDef = {
  ...VOLC,
  id: 'geysers',
  name: 'Gêiseres de Fogo',
  intro: 'Os gêiseres disparam em sequência. Pegue o ritmo e passe.',
  winText: 'Nem um chamuscado!',
  field: {
    geysers: [
      [0, 6, 0, 2400],
      [0, 9, 0, 2400, 800],
      [0, 12, 0, 2400, 1600],
      [1, 3, 0, 2600],
      [1, 10, 1, 2200],
      [1, 16, 0, 2600, 1300],
      [2, 8, 0, 2000],
      [2, 10, 0, 2000, 700],
      [2, 12, 0, 2000, 1400],
      [3, 4, 0, 1800],
      [3, 8, 0, 1800, 600],
      [3, 11, 0, 1800, 1200],
      [3, 15, 0, 1800],
      [4, 5, 0, 2200],
      [4, 10, 0, 2200, 1100],
      [4, 15, 0, 2200],
    ],
  },
  screens: [
    { segments: [[0, 20, 0]], floats: [[14, 3, 2]], enemies: [[17, 'imp']] },
    { segments: [[0, 6, 0], [8, 4, 1], [14, 6, 0]], enemies: [[18, 'lizard_magma']] },
    { segments: [[0, 4, 0], [6, 8, 0], [16, 4, 0]], floats: [[4, 2, 2], [14, 2, 2]], enemies: [[17, 'minotaur_lava']] },
    { segments: [[0, 20, 0]], floats: [[5, 3, 3], [12, 3, 3]], enemies: [[18, 'imp']] },
    { segments: [[0, 20, 0]], enemies: [[8, 'minotaur_obsidian']] },
  ],
};

/** Tiro na Forja: corrida e tiro entre diabretes e minotauros de lava. */
export const LEVEL_FORGEGUN: LevelDef = {
  ...VOLC,
  id: 'forgegun',
  name: 'Tiro na Forja',
  intro: 'Corrida e tiro! Diabretes, minotauros e lagartos de fogo.',
  winText: 'A forja foi limpa a tiros!',
  gun: { spawns: ['imp', 'minotaur_lava', 'lizard_magma'] as CharId[], every: 2000 },
  field: { geysers: [[2, 10, 0, 2600]] },
  screens: [
    { segments: [[0, 20, 0]], floats: [[7, 3, 3]], enemies: [[14, 'imp']], sign: [2, 'Segure ATACAR:\ntiro sem parar!'] },
    { segments: [[0, 6, 0], [8, 4, 1], [14, 6, 0]], enemies: [[9, 'lizard_magma'], [16, 'imp']] },
    { segments: [[0, 4, 1], [6, 8, 0], [16, 4, 0]], floats: [[14, 2, 2]], enemies: [[11, 'minotaur_lava']] },
    { segments: [[0, 7, 0], [9, 3, 2], [14, 6, 0]], enemies: [[5, 'imp'], [16, 'minotaur_obsidian']] },
    { segments: [[0, 20, 0]], enemies: [[8, 'lizard_magma'], [12, 'imp'], [16, 'minotaur_lava']] },
  ],
};

/** Ponte de Obsidiana: lajes que afundam na lava e canhões da forja. */
export const LEVEL_OBSIDIAN: LevelDef = {
  ...VOLC,
  id: 'obsidian',
  name: 'Ponte de Obsidiana',
  intro: 'As lajes afundam na lava depois de pisadas. Cuidado com os canhões.',
  winText: 'Você atravessou a ponte de obsidiana!',
  sea: {
    plankTex: 'obsidian_plank',
    planks: [
      [0, 6, 2, 0],
      [0, 8, 3, 1],
      [1, 4, 3, 1],
      [1, 7, 2, 2],
      [1, 9, 3, 1],
      [1, 12, 2, 0],
      [2, 5, 2, 1],
      [2, 7, 2, 1],
      [2, 12, 2, 1],
      [2, 14, 2, 0],
      [3, 3, 3, 0],
      [3, 6, 2, 1],
      [3, 8, 3, 2],
      [3, 11, 3, 1],
      [3, 14, 3, 0],
    ],
    cannons: [
      [0, 18, 0, -1, 2600],
      [2, 19, 0, -1, 2400],
      [4, 19, 0, -1, 2200],
    ],
  },
  screens: [
    { segments: [[0, 6, 0], [11, 9, 0]], enemies: [[16, 'imp']] },
    { segments: [[0, 4, 1], [14, 6, 0]], enemies: [[17, 'lizard_magma']] },
    { segments: [[0, 5, 0], [9, 3, 2], [16, 4, 0]], enemies: [[10, 'imp']] },
    { segments: [[0, 3, 0], [17, 3, 0]], floats: [[9, 2, 4]], enemies: [[18, 'minotaur_lava']] },
    { segments: [[0, 20, 0]], enemies: [[8, 'lizard_magma'], [14, 'minotaur_obsidian']] },
  ],
};

/** Bigorna do Ferreiro: chave e porta com pedras de ouro (martelo). */
export const LEVEL_ANVIL: LevelDef = {
  ...VOLC,
  id: 'anvil',
  name: 'Bigorna do Ferreiro',
  intro: 'Quebre as pedras de ouro: no ar, ▼ + ATACAR. Depois, chave e porta.',
  winText: 'A porta da oficina abriu!',
  puzzle: {
    key: [1, 8, 3],
    door: [2, 17, 0],
    gifts: [
      [0, 14, 3],
      [1, 2, 0],
      [2, 5, 4],
    ],
    ladders: [[1, 3, 0, 3]],
    springs: [[2, 5, 0]],
    stones: [
      [0, 9, 0],
      [1, 14, 0],
      [1, 14, 1],
    ],
  },
  screens: [
    { segments: [[0, 20, 0]], floats: [[13, 3, 3]], sign: [3, 'No ar: ▼ + ATACAR\nquebra as pedras.'] },
    { segments: [[0, 6, 0], [6, 4, 3], [10, 10, 0]], floats: [[2, 3, 3]] },
    { segments: [[0, 20, 0]], floats: [[4, 3, 4]] },
  ],
};

/** Coração de Magma: cada área só abre quando todos os inimigos dela caírem. */
export const LEVEL_MAGMA: LevelDef = {
  ...VOLC,
  id: 'magma',
  name: 'Coração de Magma',
  intro: 'O coração da montanha. Derrote todos para abrir cada portão.',
  winText: 'O caminho até o Minotauro está aberto!',
  clearToAdvance: true,
  field: {
    geysers: [
      [0, 7, 0, 3000],
      [2, 6, 0, 2600],
      [2, 14, 0, 2600, 1300],
    ],
  },
  screens: [
    { segments: [[0, 20, 0]], floats: [[5, 3, 3], [12, 3, 3]], enemies: [[9, 'imp'], [15, 'lizard_magma']] },
    { segments: [[0, 6, 0], [8, 4, 1], [14, 6, 0]], enemies: [[10, 'minotaur_lava'], [16, 'imp']] },
    { segments: [[0, 20, 0]], enemies: [[10, 'minotaur_obsidian']] },
    { segments: [[0, 5, 0], [7, 6, 1], [15, 5, 0]], enemies: [[9, 'lizard_magma'], [12, 'imp'], [17, 'minotaur_lava']] },
    { segments: [[0, 20, 0]], enemies: [[8, 'minotaur_obsidian'], [13, 'imp'], [16, 'lizard_magma']] },
  ],
};


// ---------- Área 6: Bosque dos Gnomos ----------

const WOOD = { theme: 'shore' as const, tiles: 'tiles_forest', storyStart: [0, 2] as [number, number], versusStart: [3, 16] as [number, number] };

export const LEVEL_WOODS: LevelDef = {
  ...WOOD,
  id: 'woods',
  name: 'Entrada do Bosque',
  intro: 'O bosque dos gnomos. Eles atiram bolotas e rolam toras.',
  winText: 'Você entrou no bosque!',
  field: { boulderTex: 'log_roll', boulders: [[2, 15, 1, -1, 4200]] },
  screens: [
    // R2-09 (R4-03): gnomo no tile 18, fora do alcance de quem está na borda do vão (cópia da correção da road).
    { segments: [[0, 9, 0], [11, 9, 0]], deco: [[1, 'tree'], [6, 'bush'], [17, 'tree']], enemies: [[18, 'sgnome']], sign: [3, 'Bosque dos Gnomos.\nCuidado: bolotas!'] },
    { segments: [[0, 6, 0], [6, 3, 1], [11, 9, 0]], deco: [[14, 'tree']], enemies: [[8, 'sgnome_red'], [16, 'goblin']] },
    { segments: [[0, 8, 0], [10, 4, 1], [16, 4, 0]], floats: [[8, 2, 2]], deco: [[3, 'tree']], enemies: [[12, 'sgnome']] },
    { segments: [[0, 5, 0], [7, 6, 0], [15, 5, 0]], floats: [[5, 2, 2], [13, 2, 2]], deco: [[9, 'bush']], enemies: [[9, 'sgnome_red'], [17, 'sgnome']] },
    { segments: [[0, 20, 0]], deco: [[3, 'house'], [12, 'tree'], [18, 'tree']], enemies: [[10, 'sgnome_elder']] },
  ],
};

export const LEVEL_MUSHROOMS: LevelDef = {
  ...WOOD,
  id: 'mushrooms',
  name: 'Cogumelos Saltitantes',
  intro: 'Parede alta demais? Caia num cogumelo: ele te lança lá no alto!',
  winText: 'Que pulos!',
  field: {
    mushrooms: [
      [0, 6, 0],
      [1, 7, 0],
      [2, 8, 0],
      [3, 4, 0],
      [4, 6, 0],
      [4, 12, 0],
    ],
  },
  screens: [
    { segments: [[0, 8, 0], [8, 4, 3], [12, 8, 0]], deco: [[1, 'tree']], enemies: [[16, 'sgnome']], sign: [3, 'Caia no cogumelo:\nele te lança no alto!'] },
    { segments: [[0, 9, 0], [9, 4, 4], [13, 7, 0]], enemies: [[17, 'sgnome_red']] },
    { segments: [[0, 4, 0], [7, 3, 0], [13, 7, 0]], floats: [[10, 2, 5]], enemies: [[16, 'sgnome_moss']] },
    { segments: [[0, 6, 0], [6, 3, 5], [9, 11, 0]], deco: [[15, 'bush']], enemies: [[14, 'sgnome_elder']] },
    { segments: [[0, 20, 0]], floats: [[8, 3, 5]], deco: [[2, 'tree'], [18, 'tree']], enemies: [[16, 'sgnome_red']] },
  ],
};

export const LEVEL_TREETOPS: LevelDef = {
  ...WOOD,
  id: 'treetops',
  name: 'Copas das Árvores',
  intro: 'O chão some no rio. O caminho é por cima, de copa em copa.',
  winText: 'Você atravessou pelas copas!',
  field: { mushrooms: [[1, 1, 0]] },
  screens: [
    // R5-06: placa e 1º pulo menor (tocos de 1 e 2 blocos, depois a copa). Volta 2: os dois primeiros viram tocos
    // sólidos, porque a tábua deixa passar por baixo e quem corria entrava debaixo dela e caía na água.
    { segments: [[0, 6, 0], [6, 3, 1], [9, 3, 2], [16, 4, 0]], floats: [[13, 3, 2]], deco: [[2, 'tree']], enemies: [[18, 'sgnome']], sign: [2, 'De copa em copa:\nsem correr!'] },
    { segments: [[0, 3, 0], [17, 3, 0]], floats: [[2, 3, 2], [6, 2, 3], [9, 3, 4], [13, 3, 3]], enemies: [[18, 'sgnome_red']] },
    { segments: [[0, 4, 0], [15, 5, 0]], floats: [[3, 3, 3], [7, 3, 4], [11, 3, 3]], enemies: [[17, 'sgnome_red']] },
    { segments: [[0, 3, 0], [16, 4, 0]], floats: [[2, 2, 2], [5, 3, 3], [9, 2, 4], [12, 3, 3]], enemies: [[18, 'sgnome_elder']] },
    { segments: [[0, 20, 0]], deco: [[4, 'tree'], [12, 'tree']], enemies: [[8, 'sgnome'], [14, 'sgnome_red']] },
  ],
};

export const LEVEL_LOGRIVER: LevelDef = {
  ...WOOD,
  id: 'logriver',
  name: 'Rio de Toras',
  intro: 'Toras boiam no rio: dá para pisar nelas. As tábuas soltas afundam.',
  winText: 'Você atravessou o rio de toras!',
  sea: {
    crateTex: 'log_float',
    crates: [
      [0, 6, 2],
      [0, 9, 2],
      [1, 3, 2],
      [1, 6, 2],
      [1, 12, 2],
      [1, 14, 2],
      [2, 4, 2],
      [2, 7, 2],
      [2, 10, 2],
      [3, 5, 2],
      [3, 8, 2],
      [3, 13, 2],
      [3, 15, 2],
    ],
    planks: [[2, 12, 2, 0]],
  },
  screens: [
    { segments: [[0, 6, 0], [12, 8, 0]], deco: [[2, 'tree']], enemies: [[16, 'sgnome']], sign: [4, 'Toras boiam.\nTábua rachada afunda!'] },
    { segments: [[0, 3, 0], [9, 3, 1], [16, 4, 0]], enemies: [[10, 'sgnome_red']] },
    { segments: [[0, 4, 0], [14, 6, 0]], enemies: [[17, 'sgnome_moss']] },
    { segments: [[0, 5, 0], [11, 2, 1], [17, 3, 0]], enemies: [[18, 'sgnome']] },
    { segments: [[0, 20, 0]], deco: [[5, 'house'], [16, 'tree']], enemies: [[9, 'sgnome_elder'], [15, 'sgnome_red']] },
  ],
};

export const LEVEL_ACORNGUN: LevelDef = {
  ...WOOD,
  id: 'acorngun',
  name: 'Tiro no Bosque',
  intro: 'Corrida e tiro! Gnomos de estilingue por toda parte.',
  winText: 'O bosque foi limpo a tiros!',
  gun: { spawns: ['sgnome', 'sgnome_red', 'goblin'] as CharId[], every: 1900 },
  screens: [
    { segments: [[0, 20, 0]], floats: [[7, 3, 3]], deco: [[2, 'tree']], enemies: [[14, 'sgnome']], sign: [2, 'Segure ATACAR:\ntiro sem parar!'] },
    { segments: [[0, 6, 0], [8, 4, 1], [14, 6, 0]], enemies: [[9, 'sgnome_red'], [16, 'goblin']] },
    { segments: [[0, 4, 1], [6, 8, 0], [16, 4, 0]], floats: [[14, 2, 2]], enemies: [[11, 'sgnome_elder']] },
    { segments: [[0, 7, 0], [9, 3, 2], [14, 6, 0]], deco: [[17, 'tree']], enemies: [[5, 'sgnome'], [16, 'sgnome_red']] },
    { segments: [[0, 20, 0]], deco: [[10, 'house']], enemies: [[8, 'sgnome_red'], [12, 'goblin'], [16, 'sgnome_elder']] },
  ],
};

export const LEVEL_MOSS: LevelDef = {
  ...WOOD,
  id: 'moss',
  name: 'Musgo Traiçoeiro',
  intro: 'Montinhos de musgo tremendo escondem gnomos. E as toras não param de rolar.',
  winText: 'Nenhum gnomo te pegou!',
  field: {
    boulderTex: 'log_roll',
    boulders: [
      [1, 18, 1, -1, 3600],
      [3, 18, 0, -1, 3200],
    ],
  },
  screens: [
    { segments: [[0, 20, 0]], deco: [[3, 'bush'], [12, 'bush']], enemies: [[7, 'sgnome_moss'], [14, 'sgnome_moss']], sign: [2, 'Musgo que treme\nnão é musgo...'] },
    { segments: [[0, 7, 0], [9, 4, 1], [15, 5, 1]], enemies: [[5, 'sgnome_moss'], [11, 'sgnome_red']] },
    { segments: [[0, 5, 0], [5, 3, 2], [8, 12, 0]], floats: [[14, 2, 3]], enemies: [[10, 'sgnome_moss'], [13, 'sgnome_moss'], [17, 'sgnome']] },
    { segments: [[0, 6, 0], [8, 12, 0]], deco: [[2, 'tree']], enemies: [[3, 'sgnome_moss'], [11, 'sgnome_elder']] },
    // Misturando poderes: canal largo (lagarto nada) e paredão (aranha escala). A caixa de
    // reserva guarda a forma anterior; cada objeto aparece logo antes do seu desafio.
    { segments: [[0, 5, 0], [16, 4, 0]], storyItems: [[2, 'crest']], deco: [[18, 'bush']], enemies: [[18, 'sgnome_moss']], sign: [3, 'Água funda demais:\nvire lagarto e nade!'] },
    { segments: [[0, 9, 0], [9, 11, 5]], storyItems: [[4, 'web']], enemies: [[15, 'sgnome_red']], sign: [6, 'Vire aranha e suba.\nO lagarto fica na\ncaixa RESERVA.'] },
    { segments: [[0, 20, 0]], deco: [[8, 'bush'], [15, 'tree']], enemies: [[6, 'sgnome_moss'], [10, 'sgnome_moss'], [14, 'sgnome_red']] },
  ],
};

export const LEVEL_GNOMEVILLAGE: LevelDef = {
  ...WOOD,
  id: 'gnomevillage',
  name: 'Vila dos Gnomos',
  intro: 'A vila dos gnomos. Cada portão só abre quando todos os moradores caírem.',
  winText: 'A vila se rendeu!',
  clearToAdvance: true,
  screens: [
    { segments: [[0, 20, 0]], floats: [[8, 3, 3]], deco: [[5, 'house'], [15, 'house']], enemies: [[18, 'sgnome']], sign: [4, 'Derrote todos:\no portão abre.'] }, // R5-07: um inimigo, junto do portão (o gnomo do estilingue foge; ali ele fica à frente), e a regra na placa
    { segments: [[0, 6, 0], [8, 4, 1], [14, 6, 0]], deco: [[3, 'house']], enemies: [[10, 'sgnome_moss'], [16, 'sgnome']] },
    { segments: [[0, 20, 0]], deco: [[6, 'tower'], [15, 'house']], enemies: [[11, 'sgnome_elder']] },
    { segments: [[0, 5, 0], [7, 6, 1], [15, 5, 0]], deco: [[2, 'house']], enemies: [[9, 'sgnome_red'], [12, 'sgnome'], [17, 'sgnome_moss']] },
    { segments: [[0, 20, 0]], deco: [[4, 'house'], [16, 'tower']], enemies: [[7, 'sgnome_elder'], [12, 'sgnome_red'], [18, 'sgnome']] },
  ],
};

export const LEVEL_GNOMEKING: LevelDef = {
  ...WOOD,
  id: 'gnomeking',
  name: 'Árvore do Rei Gnomo',
  intro: 'O Rei Gnomo guarda o fragmento no pé da árvore mais velha do bosque.',
  winText: 'O Rei Gnomo caiu! Fragmento da coroa recuperado!',
  screens: [
    { segments: [[0, 8, 0], [10, 10, 0]], deco: [[2, 'tree'], [15, 'old_tree']], enemies: [[17, 'sgnome']] },
    { segments: [[0, 6, 0], [7, 7, 1], [16, 4, 0]], deco: [[3, 'bush']], enemies: [[10, 'sgnome_elder']] },
    // R5-04: um inimigo por vez no c0, o mais fraco (volta 2). O forte foi para o c2, que na história vira a arena (levelFor): lá ele não entra.
    { segments: [[0, 20, 0]], enemies: [[10, 'sgnome_red']] },
  ],
  boss: {
    kind: 'gnomeking',
    arena: { segments: [[0, 20, 0]], floats: [[5, 2, 3], [9, 2, 5], [13, 2, 3]], deco: [[1, 'tree'], [17, 'old_tree']] },
  },
};


// ---------- Área 7: Minas dos Goblins ----------

const MINE = { theme: 'cave' as const, tiles: 'tiles_mine', storyStart: [0, 2] as [number, number], versusStart: [3, 16] as [number, number] };

export const LEVEL_MINEENTRY: LevelDef = {
  ...MINE,
  id: 'mineentry',
  name: 'Boca da Mina',
  intro: 'As minas dos goblins. Poeira caindo do teto avisa: lá vem pedra!',
  winText: 'Você entrou nas minas!',
  field: {
    rockfall: [
      [2, 10, 3600],
      [4, 8, 3200],
      [4, 13, 3200, 1600],
    ],
  },
  screens: [
    // R2-09 (R4-03): goblin da tocha no tile 18, fora do alcance de quem está na borda do vão (cópia da correção da road).
    { segments: [[0, 9, 0], [11, 9, 0]], deco: [[3, 'gold'], [16, 'gold']], enemies: [[18, 'torchgob']], sign: [3, 'Poeira no teto:\nlá vem pedra!'] },
    { segments: [[0, 6, 0], [6, 3, 1], [11, 9, 0]], deco: [[14, 'gold']], hangers: [9], enemies: [[16, 'torchgob_blue']] },
    { segments: [[0, 8, 0], [10, 4, 1], [16, 4, 0]], floats: [[8, 2, 2]], enemies: [[12, 'torchgob']] },
    { segments: [[0, 5, 0], [7, 6, 0], [15, 5, 0]], floats: [[5, 2, 2], [13, 2, 2]], enemies: [[9, 'torchgob_miner'], [17, 'bat']] },
    { segments: [[0, 20, 0]], deco: [[4, 'gold'], [17, 'gold']], enemies: [[10, 'torchgob_chief']] },
  ],
};

export const LEVEL_CAVEIN: LevelDef = {
  ...MINE,
  id: 'cavein',
  name: 'Desabamento',
  intro: 'O teto da galeria está desabando! A poeira avisa onde a pedra vai cair.',
  winText: 'Você escapou do desabamento!',
  field: {
    rockfall: [
      [0, 6, 2400],
      [0, 10, 2400, 800],
      [0, 14, 2400, 1600],
      [1, 4, 2200],
      [1, 9, 2200, 700],
      [1, 15, 2200, 1400],
      [2, 7, 2000],
      [2, 11, 2000, 600],
      [2, 15, 2000, 1200],
      [3, 5, 1800],
      [3, 9, 1800, 600],
      [3, 13, 1800, 1200],
      [4, 6, 2000],
      [4, 12, 2000, 1000],
    ],
  },
  screens: [
    { segments: [[0, 20, 0]], deco: [[2, 'gold']], enemies: [[17, 'torchgob']], sign: [5, 'Caiu poeira? A pedra\nvem logo atrás!'] },
    { segments: [[0, 6, 0], [8, 4, 1], [14, 6, 0]], enemies: [[18, 'torchgob_miner']] },
    { segments: [[0, 4, 0], [6, 8, 0], [16, 4, 0]], floats: [[4, 2, 2], [14, 2, 2]], enemies: [[17, 'torchgob_blue']] },
    { segments: [[0, 20, 0]], floats: [[6, 3, 3], [12, 3, 3]], enemies: [[18, 'torchgob']] },
    { segments: [[0, 20, 0]], deco: [[16, 'gold']], enemies: [[8, 'torchgob_chief']] },
  ],
};

export const LEVEL_DARKMINE: LevelDef = {
  ...MINE,
  id: 'darkmine',
  name: 'Galeria Escura',
  intro: 'As tochas da galeria se apagaram. Acenda-as; as 3 grandes abrem a saída.',
  winText: 'A galeria se iluminou!',
  screens: [
    { segments: [[0, 9, 0], [9, 4, 1], [13, 7, 0]], enemies: [[17, 'torchgob']], sign: [6, 'Acenda as tochas.\nAs 3 GRANDES\nabrem a saída.'] },
    { segments: [[0, 4, 0], [6, 2, 1], [9, 3, 2], [14, 6, 0]], enemies: [[10, 'torchgob_blue'], [17, 'torchgob_miner']] },
    { segments: [[0, 5, 0], [7, 3, 2], [12, 8, 0]], floats: [[10, 2, 3]], enemies: [[15, 'torchgob_miner']] },
    { segments: [[0, 7, 0], [9, 2, 1], [13, 7, 0]], enemies: [[4, 'troll_cave'], [16, 'torchgob']] },
    { segments: [[0, 20, 0]], enemies: [[8, 'torchgob_chief']], sign: [12, 'Acenda as 3 TOCHAS\nGRANDES e a saída\nabre.'] },
  ],
  haunt: {
    dark: true,
    torches: true,
    candles: [
      { screen: 0, tile: 4 },
      { screen: 0, tile: 16, big: true },
      { screen: 1, tile: 2 },
      { screen: 1, tile: 10, h: 2 },
      { screen: 1, tile: 18, big: true },
      { screen: 2, tile: 3 },
      { screen: 2, tile: 15 },
      { screen: 3, tile: 2 },
      { screen: 3, tile: 17, big: true },
      { screen: 4, tile: 4 },
    ],
    doors: [{ id: 'exit', screen: 4, tile: 17, exit: true }],
  },
};

export const LEVEL_GOLDVEIN: LevelDef = {
  ...MINE,
  id: 'goldvein',
  name: 'Veio de Ouro',
  intro: 'Pedras de ouro fecham as galerias. Martelo nelas e leve a chave até a porta.',
  winText: 'O veio de ouro se abriu!',
  puzzle: {
    key: [1, 8, 3],
    door: [2, 17, 0],
    gifts: [
      [0, 15, 3],
      [1, 2, 0],
      [2, 6, 4],
    ],
    ladders: [[1, 3, 0, 3]],
    springs: [
      [0, 12, 0],
      [2, 6, 0],
    ],
    stones: [
      [0, 8, 0],
      [0, 8, 1],
      [1, 14, 0],
      [2, 11, 0],
      [2, 11, 1],
    ],
  },
  screens: [
    { segments: [[0, 20, 0]], floats: [[14, 3, 3]], deco: [[2, 'gold']] },
    { segments: [[0, 6, 0], [6, 4, 3], [10, 10, 0]], floats: [[2, 3, 3]], deco: [[17, 'gold']] },
    { segments: [[0, 20, 0]], floats: [[5, 3, 4]] },
  ],
};

export const LEVEL_DYNAMITE: LevelDef = {
  ...MINE,
  id: 'dynamite',
  name: 'Dinamite',
  intro: 'Goblins mineiros jogam bombas em arco. E as pedras rolam pelos trilhos.',
  winText: 'Nenhuma explosão te pegou!',
  field: {
    boulders: [
      [1, 18, 1, -1, 3400],
      [3, 18, 0, -1, 3000],
    ],
  },
  screens: [
    { segments: [[0, 20, 0]], floats: [[8, 3, 2]], enemies: [[18, 'torchgob_miner']], sign: [5, 'Bomba em arco:\nsaia da sombra!'] },
    { segments: [[0, 7, 0], [9, 4, 1], [15, 5, 1]], deco: [[3, 'barrel'], [11, 'rails'], [17, 'rails']], enemies: [[11, 'torchgob_miner']] },
    { segments: [[0, 5, 0], [5, 3, 2], [8, 12, 0]], floats: [[14, 2, 3]], enemies: [[10, 'torchgob_miner'], [17, 'torchgob_blue']] },
    { segments: [[0, 6, 0], [8, 12, 0]], deco: [[2, 'barrel'], [14, 'rails']], enemies: [[11, 'torchgob_miner'], [16, 'torchgob_miner']] },
    { segments: [[0, 20, 0]], deco: [[3, 'gold']], enemies: [[8, 'torchgob_chief'], [14, 'torchgob_miner']] },
  ],
};

export const LEVEL_FLOODED: LevelDef = {
  ...MINE,
  id: 'flooded',
  name: 'Mina Alagada',
  intro: 'A água da mina sobe e desce. Fique no alto, ou em cima dos caixotes.',
  winText: 'Você atravessou a mina alagada!',
  sea: {
    tide: { high: 80, hold: 4500, move: 2400 },
    crates: [
      [1, 9, 2],
      [3, 4, 2],
      [3, 9, 2],
      [3, 14, 2],
    ],
  },
  screens: [
    { segments: [[0, 7, 0], [7, 3, 1], [10, 5, 0], [15, 2, 2], [17, 3, 0]], floats: [[12, 2, 2]], enemies: [[18, 'torchgob']] },
    { segments: [[0, 3, 1], [3, 6, 0], [11, 4, 0], [15, 5, 1]], floats: [[6, 2, 2]], enemies: [[13, 'torchgob_blue']] },
    { segments: [[0, 5, 0], [5, 2, 2], [7, 6, 0], [13, 2, 2], [15, 5, 0]], floats: [[9, 3, 3]], enemies: [[10, 'torchgob_miner']] },
    { segments: [[0, 4, 0], [6, 3, 1], [11, 3, 1], [16, 4, 0]], enemies: [[12, 'torchgob']] },
    { segments: [[0, 6, 0], [6, 3, 2], [9, 6, 0], [15, 5, 1]], floats: [[11, 3, 3]], enemies: [[17, 'torchgob_chief']] },
  ],
};

export const LEVEL_BLUEFIRE: LevelDef = {
  ...MINE,
  id: 'bluefire',
  name: 'Fogo Azul',
  intro: 'O fogo aqui embaixo é azul e corre atrás de você. E os gêiseres não param.',
  winText: 'Você atravessou o fogo azul!',
  field: {
    geysers: [
      [0, 9, 0, 2600],
      [1, 6, 0, 2400],
      [1, 15, 0, 2400, 1200],
      [3, 8, 0, 2200],
      [3, 12, 0, 2200, 1100],
    ],
  },
  screens: [
    { segments: [[0, 20, 0]], floats: [[12, 3, 3]], enemies: [[15, 'torchgob_blue']] },
    { segments: [[0, 6, 0], [8, 4, 1], [14, 6, 0]], enemies: [[10, 'torchgob_blue'], [17, 'bat']] },
    { segments: [[0, 4, 1], [6, 8, 0], [16, 4, 0]], floats: [[14, 2, 2]], enemies: [[11, 'torchgob_blue']] },
    { segments: [[0, 20, 0]], floats: [[5, 3, 3]], enemies: [[15, 'torchgob_blue'], [18, 'torchgob_miner']] },
    { segments: [[0, 20, 0]], enemies: [[8, 'torchgob_blue'], [14, 'torchgob_chief']] },
  ],
};

export const LEVEL_TREASURY: LevelDef = {
  ...MINE,
  id: 'treasury',
  name: 'Tesouro dos Goblins',
  intro: 'O tesouro do Rei. Cada portão só abre quando todos os guardas caírem.',
  winText: 'O Mercador fugiu de mãos vazias! O caminho até o Rei Goblin está aberto!',
  clearToAdvance: true,
  screens: [
    { segments: [[0, 20, 0]], floats: [[6, 3, 3]], deco: [[2, 'gold'], [15, 'gold']], enemies: [[9, 'torchgob']], sign: [4, 'Derrote todos:\no portão abre.'] }, // R5-07: um inimigo e a regra na placa
    { segments: [[0, 6, 0], [8, 4, 1], [14, 6, 0]], deco: [[3, 'gold_heap'], [18, 'throne']], enemies: [[10, 'torchgob_miner'], [16, 'torchgob']] },
    { segments: [[0, 20, 0]], deco: [[6, 'gold'], [14, 'gold']], enemies: [[11, 'torchgob_chief']] },
    { segments: [[0, 5, 0], [7, 6, 1], [15, 5, 0]], deco: [[2, 'gold']], enemies: [[9, 'torchgob_blue'], [12, 'torchgob_miner'], [17, 'torchgob']] },
    { segments: [[0, 20, 0]], deco: [[4, 'gold_heap'], [16, 'gold_heap']], enemies: [[8, 'torchgob_chief'], [13, 'torchgob_blue'], [16, 'torchgob_miner']] },
  ],
  // No modo história, no fundo do tesouro está quem andava roubando o ouro: o Mercador do Empório.
  boss: {
    kind: 'merchant',
    cast: ['thief', 'thief_shadow'],
    arena: { segments: [[0, 20, 0]], floats: [[4, 3, 2], [13, 3, 4]], deco: [[2, 'gold_heap'], [17, 'throne']], enemies: [] },
  },
};

export const LEVEL_GOBLINKING: LevelDef = {
  ...MINE,
  id: 'goblinking',
  name: 'Trono do Rei Goblin',
  intro: 'O Rei Goblin da Tocha conta cada pepita. E guarda o fragmento no meio do ouro.',
  winText: 'O Rei Goblin caiu! Fragmento da coroa recuperado!',
  screens: [
    { segments: [[0, 8, 0], [10, 10, 0]], deco: [[3, 'gold_heap'], [16, 'gold']], enemies: [[17, 'torchgob']] },
    { segments: [[0, 6, 0], [7, 7, 1], [16, 4, 0]], enemies: [[10, 'torchgob_chief']] },
    // R5-04: um inimigo por vez no c0, o mais fraco (volta 2). O forte foi para o c2, que na história vira a arena (levelFor): lá ele não entra.
    { segments: [[0, 20, 0]], enemies: [[10, 'torchgob_miner']] },
  ],
  boss: {
    kind: 'goblinking',
    arena: { segments: [[0, 20, 0]], floats: [[3, 2, 4], [8, 4, 2], [15, 2, 4]], deco: [[2, 'gold_heap'], [17, 'throne']] },
  },
};


// ---------- Área 3: Lagoa dos Lagartos ----------

const SWAMP = { theme: 'shore' as const, tiles: 'tiles_swamp', swamp: true, storyStart: [0, 2] as [number, number], versusStart: [3, 16] as [number, number] };

export const LEVEL_SWAMPEDGE: LevelDef = {
  ...SWAMP,
  id: 'swampedge',
  name: 'Margem do Pântano',
  intro: 'A lagoa dos lagartos. Água parada, musgo e lagartos que cospem veneno.',
  winText: 'Você chegou à lagoa!',
  sea: { plankTex: 'lily', planks: [[2, 8, 2, 0], [3, 6, 2, 0]] },
  screens: [
    // R2-09 (R4-03): lagarto no tile 18, fora do alcance de quem está na borda do vão (cópia da correção da road).
    { segments: [[0, 9, 0], [11, 9, 0]], deco: [[2, 'dead_tree'], [15, 'bush']], enemies: [[18, 'lizard']], sign: [3, 'Lagoa dos Lagartos.\nCuidado com o veneno!'] },
    { segments: [[0, 6, 0], [6, 3, 1], [11, 9, 0]], deco: [[14, 'bush']], enemies: [[8, 'lizard_poison'], [16, 'lizard']] },
    { segments: [[0, 8, 0], [10, 10, 0]], floats: [[13, 2, 2]], enemies: [[14, 'lizard_tide']] },
    { segments: [[0, 6, 0], [8, 12, 0]], deco: [[12, 'stone']], enemies: [[12, 'lizard_poison'], [17, 'gnoll_wreck']] },
    { segments: [[0, 20, 0]], deco: [[3, 'dead_tree'], [16, 'bush']], enemies: [[10, 'lizard_croc']] },
  ],
};

export const LEVEL_LILYPADS: LevelDef = {
  ...SWAMP,
  id: 'lilypads',
  name: 'Vitórias-Régias',
  intro: 'Folhas gigantes boiam na lagoa. Elas afundam logo depois de pisadas!',
  winText: 'Você atravessou as vitórias-régias!',
  sea: {
    plankTex: 'lily',
    planks: [
      [0, 6, 2, 0],
      [0, 9, 2, 0],
      [1, 4, 2, 0],
      [1, 7, 2, 0],
      [1, 10, 2, 0],
      [1, 13, 2, 0],
      [2, 5, 2, 0],
      [2, 8, 2, 0],
      [2, 12, 2, 0],
      [3, 3, 2, 0],
      [3, 6, 2, 0],
      [3, 9, 2, 0],
      [3, 12, 2, 0],
      [3, 15, 2, 0],
    ],
  },
  screens: [
    { segments: [[0, 6, 0], [12, 8, 0]], deco: [[2, 'bush']], enemies: [[16, 'lizard']], sign: [3, 'Folhas afundam:\nnão pare em cima!'] },
    { segments: [[0, 3, 0], [16, 4, 0]], enemies: [[18, 'lizard_poison']] },
    { segments: [[0, 4, 0], [15, 5, 0]], enemies: [[17, 'lizard_tide']] },
    { segments: [[0, 2, 0], [18, 2, 0]] },
    { segments: [[0, 20, 0]], deco: [[6, 'dead_tree']], enemies: [[9, 'lizard_poison'], [15, 'lizard_croc']] },
  ],
};

export const LEVEL_SWAMPTIDE: LevelDef = {
  ...SWAMP,
  id: 'swamptide',
  name: 'Cheia do Pântano',
  intro: 'A água do pântano sobe e desce. Fique no alto ou em cima das toras.',
  winText: 'A cheia passou!',
  sea: {
    tide: { high: 80, hold: 4500, move: 2400 },
    crateTex: 'log_float',
    crates: [
      [1, 9, 2],
      [3, 4, 2],
      [3, 9, 2],
      [3, 14, 2],
    ],
  },
  screens: [
    { segments: [[0, 7, 0], [7, 3, 1], [10, 5, 0], [15, 2, 2], [17, 3, 0]], floats: [[12, 2, 2]], enemies: [[18, 'lizard']] },
    { segments: [[0, 3, 1], [3, 6, 0], [11, 4, 0], [15, 5, 1]], floats: [[6, 2, 2]], enemies: [[13, 'lizard_poison']] },
    { segments: [[0, 5, 0], [5, 2, 2], [7, 6, 0], [13, 2, 2], [15, 5, 0]], floats: [[9, 3, 3]], enemies: [[10, 'lizard_tide']] },
    { segments: [[0, 4, 0], [6, 3, 1], [11, 3, 1], [16, 4, 0]], enemies: [[12, 'lizard_poison']] },
    { segments: [[0, 6, 0], [6, 3, 2], [9, 6, 0], [15, 5, 1]], floats: [[11, 3, 3]], enemies: [[17, 'lizard_croc']] },
  ],
};

export const LEVEL_POISONMARSH: LevelDef = {
  ...SWAMP,
  id: 'poisonmarsh',
  name: 'Brejo Venenoso',
  intro: 'Espinhos venenosos no chão e lagartos roxos cuspindo veneno de todo lado.',
  winText: 'Você saiu do brejo inteiro!',
  sea: {
    corals: [
      [0, 8, 0],
      [0, 12, 0],
      [1, 4, 0],
      [1, 13, 0],
      [2, 9, 0],
      [3, 3, 0],
      [3, 15, 0],
      [4, 7, 0],
      [4, 12, 0],
    ],
  },
  screens: [
    { segments: [[0, 20, 0]], floats: [[9, 3, 2]], deco: [[2, 'dead_tree']], enemies: [[16, 'lizard_poison']] },
    { segments: [[0, 6, 0], [8, 4, 1], [12, 8, 0]], enemies: [[10, 'lizard_poison'], [17, 'lizard_poison']] },
    { segments: [[0, 5, 0], [7, 6, 0], [15, 5, 0]], floats: [[5, 2, 2]], enemies: [[12, 'lizard_croc']] },
    { segments: [[0, 20, 0]], floats: [[6, 3, 3], [12, 3, 3]], enemies: [[9, 'lizard_poison'], [18, 'lizard_tide']] },
    { segments: [[0, 20, 0]], deco: [[16, 'dead_tree']], enemies: [[9, 'lizard_poison'], [14, 'lizard_croc']] },
  ],
};

export const LEVEL_FISHERMAN: LevelDef = {
  ...SWAMP,
  id: 'fisherman',
  name: 'Casa do Pescador',
  intro: 'Um caranguejo do brejo levou a chave da casa. Bata nele!',
  winText: 'A porta do pescador abriu!',
  puzzle: {
    key: [1, 10, 0],
    keyOnCrab: true,
    crabs: [
      [1, 10, 0, 8],
      [0, 14, 0, 4],
    ],
    door: [2, 17, 0],
    gifts: [
      [0, 6, 3],
      [1, 15, 3],
      [2, 9, 4],
    ],
    springs: [
      [0, 3, 0],
      [2, 7, 0],
    ],
    ladders: [[2, 9, 0, 4]],
  },
  screens: [
    { segments: [[0, 20, 0]], floats: [[5, 3, 3]], deco: [[1, 'hut'], [18, 'bush']] },
    { segments: [[0, 20, 0]], floats: [[14, 3, 3]], sign: [3, 'O caranguejo do brejo\nlevou a chave!'] },
    { segments: [[0, 12, 0], [12, 8, 2]], floats: [[8, 3, 4]], deco: [[2, 'hut']] },
  ],
};

export const LEVEL_DEEPLAGOON: LevelDef = {
  ...SWAMP,
  id: 'deeplagoon',
  name: 'Fundo da Lagoa',
  intro: 'Na lagoa você vira Lagarto e nada. PULAR sobe, ▼ desce.',
  winText: 'Você atravessou o fundo da lagoa!',
  undersea: true,
  underseaAs: 'lizard',
  sea: {
    corals: [
      [0, 10, 0],
      [1, 8, 0],
      [1, 12, 0],
      [2, 7, 0],
      [2, 15, 0],
      [3, 2, 0],
      [4, 12, 0],
    ],
    jellies: [
      [0, 13, 4, 1],
      [1, 10, 4, 1],
      [2, 9, 3, 0],
      [2, 16, 4, 1],
      [3, 10, 4, 1],
      [4, 6, 4, 1],
      [4, 15, 4, 1],
    ],
  },
  screens: [
    { segments: [[0, 6, 0], [6, 2, 3], [8, 12, 0]], enemies: [[16, 'lizard_tide']], sign: [2, 'PULAR: sobe.\n▼: desce.'] },
    { segments: [[0, 4, 0], [4, 2, 4], [6, 8, 0], [14, 2, 3], [16, 4, 0]], enemies: [[18, 'lizard_poison']] },
    { segments: [[0, 3, 0], [3, 3, 3], [6, 6, 0], [12, 2, 4], [14, 6, 0]], enemies: [[9, 'lizard_tide']] },
    { segments: [[0, 5, 0], [5, 2, 4], [7, 6, 0], [13, 3, 2], [16, 4, 0]], enemies: [[17, 'lizard_poison']] },
    { segments: [[0, 8, 0], [8, 2, 4], [10, 10, 0]], enemies: [[14, 'lizard_croc']] },
  ],
};

export const LEVEL_SWAMPGUN: LevelDef = {
  ...SWAMP,
  id: 'swampgun',
  name: 'Tiro no Brejo',
  intro: 'Corrida e tiro! Lagartos e náufragos saem do brejo sem parar.',
  winText: 'O brejo foi limpo a tiros!',
  gun: { spawns: ['lizard', 'lizard_poison', 'gnoll_wreck'] as CharId[], every: 1900 },
  screens: [
    { segments: [[0, 20, 0]], floats: [[7, 3, 3]], enemies: [[14, 'lizard']], sign: [2, 'Segure ATACAR:\ntiro sem parar!'] },
    { segments: [[0, 6, 0], [8, 4, 1], [14, 6, 0]], enemies: [[9, 'lizard_poison'], [16, 'gnoll_wreck']] },
    { segments: [[0, 4, 1], [6, 8, 0], [16, 4, 0]], floats: [[14, 2, 2]], enemies: [[11, 'lizard_croc']] },
    { segments: [[0, 7, 0], [9, 3, 2], [14, 6, 0]], enemies: [[5, 'lizard_tide'], [16, 'lizard_poison']] },
    { segments: [[0, 20, 0]], enemies: [[8, 'lizard_poison'], [12, 'gnoll_wreck'], [16, 'lizard_croc']] },
  ],
};

export const LEVEL_MANGROVE: LevelDef = {
  ...SWAMP,
  id: 'mangrove',
  name: 'Mangue',
  intro: 'Raízes e galhos sobre a água. Toras rolam pelos troncos caídos.',
  winText: 'Você atravessou o mangue!',
  field: {
    boulderTex: 'log_roll',
    boulders: [
      [1, 18, 2, -1, 3600],
      [3, 18, 1, -1, 3200],
    ],
    mushrooms: [[2, 3, 0]],
  },
  screens: [
    { segments: [[0, 5, 0], [8, 3, 1], [14, 6, 0]], floats: [[5, 3, 2], [11, 3, 2]], deco: [[2, 'dead_tree']], enemies: [[17, 'lizard_croc']] },
    { segments: [[0, 4, 0], [7, 3, 2], [13, 7, 2]], floats: [[4, 3, 1]], enemies: [[16, 'lizard_poison']] },
    { segments: [[0, 6, 0], [11, 3, 2], [16, 4, 0]], floats: [[7, 3, 4]], enemies: [[17, 'lizard_tide']] },
    { segments: [[0, 3, 0], [6, 4, 1], [13, 7, 1]], floats: [[3, 3, 2], [10, 3, 3]], enemies: [[16, 'lizard_croc']] },
    { segments: [[0, 20, 0]], deco: [[4, 'dead_tree'], [15, 'dead_tree']], enemies: [[9, 'lizard_poison'], [14, 'lizard_croc']] },
  ],
};

export const LEVEL_LIZARDVILLAGE: LevelDef = {
  ...SWAMP,
  id: 'lizardvillage',
  name: 'Aldeia dos Lagartos',
  intro: 'A aldeia dos lagartos. Cada portão só abre quando todos os moradores caírem.',
  winText: 'O caminho até o Rei Lagarto está aberto!',
  clearToAdvance: true,
  screens: [
    { segments: [[0, 20, 0]], floats: [[6, 3, 3]], deco: [[2, 'hut'], [15, 'hut']], enemies: [[9, 'lizard']], sign: [4, 'Derrote todos:\no portão abre.'] }, // R5-07: um inimigo e a regra na placa
    { segments: [[0, 6, 0], [8, 4, 1], [14, 6, 0]], deco: [[3, 'hut']], enemies: [[10, 'lizard_tide'], [16, 'lizard']] },
    { segments: [[0, 20, 0]], deco: [[6, 'hut'], [15, 'hut']], enemies: [[11, 'lizard_croc']] },
    { segments: [[0, 5, 0], [7, 6, 1], [15, 5, 0]], deco: [[2, 'hut']], enemies: [[9, 'lizard_poison'], [12, 'lizard'], [17, 'lizard_tide']] },
    { segments: [[0, 20, 0]], deco: [[4, 'hut'], [16, 'hut']], enemies: [[8, 'lizard_croc'], [13, 'lizard_poison'], [16, 'lizard']] },
  ],
};

export const LEVEL_LIZARDKING: LevelDef = {
  ...SWAMP,
  id: 'lizardking',
  name: 'Trono do Rei Lagarto',
  intro: 'O Rei Lagarto nunca dorme. Cuidado com o veneno e a língua.',
  winText: 'O Rei Lagarto caiu! Fragmento da coroa recuperado!',
  screens: [
    { segments: [[0, 8, 0], [10, 10, 0]], deco: [[2, 'dead_tree']], enemies: [[17, 'lizard']] },
    { segments: [[0, 6, 0], [7, 7, 1], [16, 4, 0]], enemies: [[10, 'lizard_croc']] },
    // R5-04: um inimigo por vez no c0, o mais fraco (volta 2). O forte foi para o c2, que na história vira a arena (levelFor): lá ele não entra.
    { segments: [[0, 20, 0]], enemies: [[10, 'lizard_poison']] },
  ],
  boss: {
    kind: 'lizardking',
    arena: { segments: [[0, 20, 0]], floats: [[2, 2, 2], [6, 3, 4], [12, 3, 4], [16, 2, 2]], deco: [[1, 'dead_tree'], [18, 'dead_tree']] },
  },
};


// ---------- Área 8: Céu de Brasa ----------

const EMBER = { theme: 'sky' as const, tiles: 'tiles_volcano', ember: true, storyStart: [0, 2] as [number, number], versusStart: [3, 16] as [number, number] };

export const LEVEL_EMBERCLOUDS: LevelDef = {
  ...EMBER,
  id: 'emberclouds',
  name: 'Nuvens de Brasa',
  intro: 'As nuvens em brasa somem depois de pisadas. Não caia no vazio.',
  winText: 'Você atravessou as nuvens de brasa!',
  sea: {
    plankTex: 'cloud_plank',
    planks: [
      [0, 6, 2, 0],
      [0, 8, 3, 1],
      [1, 4, 3, 1],
      [1, 7, 2, 2],
      [1, 9, 3, 1],
      [1, 12, 2, 0],
      [2, 5, 2, 1],
      [2, 7, 2, 1],
      [2, 12, 2, 1],
      [2, 14, 2, 0],
      [3, 3, 3, 0],
      [3, 6, 2, 1],
      [3, 8, 3, 2],
      [3, 11, 3, 1],
      [3, 14, 3, 0],
    ],
  },
  screens: [
    { segments: [[0, 6, 0], [11, 9, 0]], enemies: [[16, 'imp']], sign: [2, 'Nuvens de brasa\nse desfazem: corra!'] },
    { segments: [[0, 4, 1], [14, 6, 0]], enemies: [[17, 'bee_ember']] },
    { segments: [[0, 5, 0], [9, 3, 2], [16, 4, 0]], enemies: [[10, 'imp']] },
    { segments: [[0, 3, 0], [17, 3, 0]], floats: [[9, 2, 4]], enemies: [[18, 'bee_ember']] },
    { segments: [[0, 20, 0]], enemies: [[8, 'imp'], [14, 'bee_storm']] },
  ],
};

export const LEVEL_METEOR: LevelDef = {
  ...EMBER,
  id: 'meteor',
  name: 'Chuva de Meteoros',
  intro: 'Meteoros em brasa caem do céu. Fagulhas avisam onde eles vão cair.',
  winText: 'Nenhum meteoro te acertou!',
  field: {
    fallTex: 'meteor',
    rockfall: [
      [0, 7, 2600],
      [0, 13, 2600, 1300],
      [1, 5, 2400],
      [1, 10, 2400, 800],
      [1, 15, 2400, 1600],
      [2, 8, 2200],
      [2, 12, 2200, 1100],
      [3, 4, 2000],
      [3, 9, 2000, 700],
      [3, 14, 2000, 1400],
      [4, 6, 2200],
      [4, 11, 2200, 1100],
    ],
  },
  screens: [
    { segments: [[0, 20, 0]], floats: [[9, 3, 3]], enemies: [[16, 'imp']] },
    { segments: [[0, 6, 0], [8, 4, 1], [14, 6, 0]], enemies: [[17, 'bee_ember']] },
    { segments: [[0, 4, 0], [6, 8, 0], [16, 4, 0]], floats: [[4, 2, 2], [14, 2, 2]], enemies: [[11, 'imp']] },
    { segments: [[0, 20, 0]], floats: [[6, 3, 3], [12, 3, 3]], enemies: [[17, 'bee_storm']] },
    { segments: [[0, 20, 0]], enemies: [[9, 'imp'], [15, 'bee_ember']] },
  ],
};

export const LEVEL_EMBERGUN: LevelDef = {
  ...EMBER,
  id: 'embergun',
  name: 'Tiro no Céu de Brasa',
  intro: 'Corrida e tiro nas ilhas do céu! Diabretes e abelhas de brasa sem parar.',
  winText: 'O céu foi limpo a tiros!',
  gun: { spawns: ['imp', 'bee_ember', 'bee'] as CharId[], every: 1900 },
  screens: [
    { segments: [[0, 20, 0]], floats: [[7, 3, 3]], enemies: [[14, 'imp']], sign: [2, 'Segure ATACAR:\ntiro sem parar!'] },
    { segments: [[0, 6, 0], [8, 4, 1], [14, 6, 0]], enemies: [[9, 'bee_ember'], [16, 'imp']] },
    { segments: [[0, 4, 1], [6, 8, 0], [16, 4, 0]], floats: [[14, 2, 2]], enemies: [[11, 'bee_storm']] },
    { segments: [[0, 7, 0], [9, 3, 2], [14, 6, 0]], enemies: [[5, 'imp'], [16, 'bee_ember']] },
    { segments: [[0, 20, 0]], enemies: [[8, 'bee_ember'], [12, 'imp'], [16, 'bee_storm']] },
  ],
};

export const LEVEL_FIREWINDS: LevelDef = {
  ...EMBER,
  id: 'firewinds',
  name: 'Ventos de Fogo',
  intro: 'Correntes de vento quente entre as ilhas, e jatos de fogo saindo das pedras.',
  winText: 'O vento quente te levou até o fim!',
  winds: [
    [0, 8, 3],
    [1, 5, 3],
    [2, 6, 2],
    [2, 13, 2],
    [3, 5, 3],
    [3, 10, 2],
  ],
  field: {
    geysers: [
      [0, 17, 1, 2800],
      [2, 10, 2, 2600],
      [4, 8, 0, 2400],
      [4, 13, 0, 2400, 1200],
    ],
  },
  screens: [
    { segments: [[0, 7, 0], [13, 7, 1]], floats: [[10, 2, 4]], enemies: [[19, 'imp']], sign: [3, 'Entre no VENTO: sobe.\nSegure PULAR: plana.'] },
    { segments: [[0, 4, 1], [12, 8, 0]], floats: [[8, 3, 4]], enemies: [[16, 'bee_ember']] },
    { segments: [[0, 5, 0], [9, 3, 2], [16, 4, 0]], enemies: [[18, 'imp']] },
    { segments: [[0, 4, 0], [14, 6, 1]], floats: [[8, 2, 5]], enemies: [[17, 'bee_storm']] },
    { segments: [[0, 20, 0]], enemies: [[10, 'imp'], [16, 'bee_ember']] },
  ],
};

export const LEVEL_CLOUDCASTLE: LevelDef = {
  ...EMBER,
  id: 'cloudcastle',
  name: 'Castelo nas Nuvens',
  intro: 'O castelo dos diabretes. Cada portão só abre quando todos os guardas caírem.',
  winText: 'O castelo nas nuvens caiu!',
  clearToAdvance: true,
  screens: [
    { segments: [[0, 20, 0]], floats: [[6, 3, 3]], deco: [[2, 'tower'], [15, 'tower']], enemies: [[9, 'imp']], sign: [4, 'Derrote todos:\no portão abre.'] }, // R5-07: um inimigo e a regra na placa
    { segments: [[0, 6, 0], [8, 4, 1], [14, 6, 0]], deco: [[3, 'tower']], enemies: [[10, 'imp'], [16, 'imp']] },
    { segments: [[0, 20, 0]], deco: [[6, 'tower'], [15, 'tower']], enemies: [[11, 'bee_storm']] },
    { segments: [[0, 5, 0], [7, 6, 1], [15, 5, 0]], deco: [[2, 'tower']], enemies: [[9, 'imp'], [12, 'bee_ember'], [17, 'imp']] },
    // Misturando poderes: abismo largo (morcego voa) e muralha (aranha escala).
    { segments: [[0, 6, 0], [17, 3, 0]], storyItems: [[4, 'wing']], enemies: [[18, 'imp']], sign: [1, 'Abismo largo:\nvoe com as asas!'] },
    { segments: [[0, 8, 0], [8, 12, 4]], storyItems: [[5, 'web']], enemies: [[13, 'imp']], sign: [1, 'Muralha: escale\ncom a aranha!'] },
    { segments: [[0, 20, 0]], deco: [[4, 'tower'], [16, 'tower']], enemies: [[8, 'bee_storm'], [13, 'imp'], [16, 'bee_ember']] },
  ],
};

export const LEVEL_EMBERBEES: LevelDef = {
  ...EMBER,
  id: 'emberbees',
  name: 'Enxame de Brasa',
  intro: 'Um enxame de abelhas de brasa, e canhões do castelo varrendo as ilhas.',
  winText: 'Você atravessou o enxame!',
  sea: {
    cannons: [
      [0, 19, 0, -1, 2600],
      [2, 19, 0, -1, 2400],
      [4, 19, 0, -1, 2200],
    ],
  },
  screens: [
    { segments: [[0, 20, 0]], floats: [[8, 3, 3]], enemies: [[10, 'bee_ember'], [15, 'bee_ember']] },
    { segments: [[0, 6, 0], [8, 4, 1], [14, 6, 0]], enemies: [[9, 'bee_ember'], [16, 'bee_storm']] },
    { segments: [[0, 4, 0], [6, 8, 0], [16, 4, 0]], floats: [[4, 2, 2], [14, 2, 2]], enemies: [[10, 'bee_ember'], [17, 'bee']] },
    { segments: [[0, 20, 0]], floats: [[5, 3, 3], [12, 3, 3]], enemies: [[9, 'bee_storm'], [16, 'bee_ember']] },
    { segments: [[0, 20, 0]], enemies: [[8, 'bee_ember'], [12, 'bee_storm'], [16, 'bee_ember']] },
  ],
};

export const LEVEL_SKYKEY: LevelDef = {
  ...EMBER,
  id: 'skykey',
  name: 'Cofre das Nuvens',
  intro: 'O cofre dos diabretes. Use as moitas rosa e a alavanca de cor.',
  winText: 'O cofre das nuvens abriu!',
  puzzle: {
    key: [1, 8, 3],
    door: [2, 17, 0],
    gifts: [
      [0, 15, 3],
      [1, 2, 0],
      [2, 13, 3],
    ],
    ladders: [[1, 3, 0, 3]],
    springs: [
      [0, 12, 0],
      [2, 4, 0],
    ],
    switches: [[2, 6, 0]],
    blocks: [
      [2, 10, 0, 'red'],
      [2, 10, 1, 'red'],
      [2, 10, 2, 'red'],
      [2, 10, 3, 'red'],
    ],
  },
  screens: [
    { segments: [[0, 20, 0]], floats: [[14, 3, 3]] },
    { segments: [[0, 6, 0], [6, 4, 3], [10, 10, 0]], floats: [[2, 3, 3]] },
    { segments: [[0, 20, 0]], floats: [[12, 3, 3]] },
  ],
};


// ---------- Área 9: Reino das Asas (o reino inimigo do aliado do acordo) ----------

const WINGS = { theme: 'sky' as const, tiles: 'tiles_sky', storyStart: [0, 2] as [number, number], versusStart: [3, 16] as [number, number] };
const FLY = [{ segments: [] }, { segments: [] }, { segments: [] }, { segments: [] }, { segments: [] }] as ScreenDef[];

export const LEVEL_WINGSGATE: LevelDef = {
  ...WINGS,
  id: 'wingsgate',
  name: 'Portal das Asas',
  intro: 'A entrada do reino inimigo do seu aliado. Os guardas voam e mergulham.',
  winText: 'Você passou pelo portal das asas!',
  screens: [
    { segments: [[0, 9, 0], [11, 9, 0]], floats: [[9, 2, 2]], enemies: [[15, 'wing']], sign: [3, 'O reino inimigo\ndo seu aliado.'] },
    { segments: [[0, 6, 0], [8, 4, 1], [14, 6, 0]], enemies: [[10, 'wing'], [16, 'wing_fast']] },
    { segments: [[0, 5, 0], [7, 6, 0], [15, 5, 0]], floats: [[5, 2, 2], [13, 2, 2]], enemies: [[12, 'wing']] },
    { segments: [[0, 4, 1], [6, 8, 0], [16, 4, 0]], floats: [[14, 2, 2]], enemies: [[10, 'wing_fast'], [17, 'wing']] },
    { segments: [[0, 20, 0]], deco: [[4, 'tower'], [16, 'tower']], enemies: [[10, 'wing_elite']] },
  ],
};

export const LEVEL_SKYROUTE: LevelDef = {
  ...WINGS,
  id: 'skyroute',
  name: 'Rota do Vento',
  intro: 'Voo de dia, montado no seu aliado, cruzando o céu do reino inimigo.',
  winText: 'A rota do vento ficou para trás!',
  shmup: true,
  shmupDay: true,
  screens: FLY,
};

export const LEVEL_WINGCASTLE: LevelDef = {
  ...WINGS,
  id: 'wingcastle',
  name: 'Castelo das Asas',
  intro: 'O castelo do reino. Cada portão só abre quando todos os guardas caírem.',
  winText: 'O castelo das asas caiu!',
  clearToAdvance: true,
  screens: [
    { segments: [[0, 20, 0]], floats: [[6, 3, 3]], deco: [[2, 'tower'], [15, 'tower']], enemies: [[9, 'wing']], sign: [4, 'Derrote todos:\no portão abre.'] }, // R5-07: um inimigo e a regra na placa
    { segments: [[0, 6, 0], [8, 4, 1], [14, 6, 0]], deco: [[3, 'tower']], enemies: [[10, 'wing_fast'], [16, 'wing']] },
    { segments: [[0, 20, 0]], deco: [[6, 'tower'], [15, 'tower']], enemies: [[11, 'wing_elite']] },
    { segments: [[0, 5, 0], [7, 6, 1], [15, 5, 0]], deco: [[2, 'tower']], enemies: [[9, 'wing'], [12, 'wing_fast'], [17, 'wing']] },
    { segments: [[0, 20, 0]], deco: [[4, 'tower'], [16, 'tower']], enemies: [[8, 'wing_elite'], [13, 'wing_fast'], [16, 'wing']] },
  ],
};

export const LEVEL_STORMFLIGHT: LevelDef = {
  ...WINGS,
  id: 'stormflight',
  name: 'Voo na Tempestade',
  intro: 'Voo noturno na tempestade. O raio cai onde você está: saia da faixa clara.',
  winText: 'Você atravessou a tempestade!',
  shmup: true,
  screens: FLY,
};

export const LEVEL_WINGKEY: LevelDef = {
  ...WINGS,
  id: 'wingkey',
  name: 'Câmara Real',
  intro: 'A câmara real. Leve a chave pelas moitas rosa e escadas até a porta.',
  winText: 'A câmara real se abriu!',
  puzzle: {
    key: [1, 8, 3],
    door: [2, 17, 0],
    gifts: [
      [0, 15, 3],
      [1, 2, 0],
      [2, 6, 4],
    ],
    ladders: [[1, 3, 0, 3]],
    springs: [
      [0, 12, 0],
      [2, 6, 0],
    ],
  },
  screens: [
    { segments: [[0, 20, 0]], floats: [[14, 3, 3]], deco: [[2, 'tower']] },
    { segments: [[0, 6, 0], [6, 4, 3], [10, 10, 0]], floats: [[2, 3, 3]] },
    { segments: [[0, 20, 0]], floats: [[5, 3, 4]], deco: [[12, 'tower']] },
  ],
};

export const LEVEL_WINGWINDS: LevelDef = {
  ...WINGS,
  id: 'wingwinds',
  name: 'Correntes Reais',
  intro: 'Correntes de vento entre as torres do reino, e guardas mergulhando.',
  winText: 'O vento te levou até as torres!',
  winds: [
    [0, 8, 3],
    [1, 5, 3],
    [2, 6, 2],
    [2, 13, 2],
    [3, 5, 3],
    [3, 10, 2],
  ],
  screens: [
    { segments: [[0, 7, 0], [13, 7, 1]], floats: [[10, 2, 4]], enemies: [[17, 'wing']] },
    { segments: [[0, 4, 1], [12, 8, 0]], floats: [[8, 3, 4]], enemies: [[16, 'wing_fast']] },
    { segments: [[0, 5, 0], [9, 3, 2], [16, 4, 0]], enemies: [[18, 'wing']] },
    { segments: [[0, 4, 0], [14, 6, 1]], floats: [[8, 2, 5]], enemies: [[17, 'wing_elite']] },
    { segments: [[0, 20, 0]], deco: [[6, 'tower'], [14, 'tower']], enemies: [[10, 'wing'], [16, 'wing_fast']] },
  ],
};

export const LEVEL_DUSKFLIGHT: LevelDef = {
  ...WINGS,
  id: 'duskflight',
  name: 'Voo ao Entardecer',
  intro: 'O último voo de dia antes da noite do rei. Muitos inimigos, e mais fortes.',
  winText: 'O sol se pôs atrás de você!',
  shmup: true,
  shmupDay: true,
  screens: FLY,
};

export const LEVEL_WINGGUN: LevelDef = {
  ...WINGS,
  id: 'winggun',
  name: 'Tiro Real',
  intro: 'Corrida e tiro nas muralhas do reino! Os guardas não param de chegar.',
  winText: 'As muralhas foram limpas a tiros!',
  gun: { spawns: ['wing', 'wing_fast', 'wing'], every: 1800 },
  screens: [
    { segments: [[0, 20, 0]], floats: [[7, 3, 3]], deco: [[2, 'tower']], enemies: [[14, 'wing']], sign: [2, 'Segure ATACAR:\ntiro sem parar!'] },
    { segments: [[0, 6, 0], [8, 4, 1], [14, 6, 0]], enemies: [[9, 'wing_fast'], [16, 'wing']] },
    { segments: [[0, 4, 1], [6, 8, 0], [16, 4, 0]], floats: [[14, 2, 2]], enemies: [[11, 'wing_elite']] },
    { segments: [[0, 7, 0], [9, 3, 2], [14, 6, 0]], enemies: [[5, 'wing'], [16, 'wing_fast']] },
    { segments: [[0, 20, 0]], deco: [[16, 'tower']], enemies: [[8, 'wing_fast'], [12, 'wing'], [16, 'wing_elite']] },
  ],
};

export const LEVEL_WINGGUARD: LevelDef = {
  ...WINGS,
  id: 'wingguard',
  name: 'Guarda Real',
  intro: 'A guarda real defende a última ponte antes do voo até o rei.',
  winText: 'A guarda real caiu. O rei espera no céu da noite!',
  clearToAdvance: true,
  screens: [
    { segments: [[0, 20, 0]], deco: [[3, 'tower'], [16, 'tower']], enemies: [[10, 'wing_elite'], [15, 'wing']] },
    { segments: [[0, 6, 0], [8, 4, 1], [14, 6, 0]], enemies: [[10, 'wing_fast'], [16, 'wing_elite']] },
    { segments: [[0, 20, 0]], floats: [[6, 3, 3], [12, 3, 3]], enemies: [[9, 'wing_elite'], [15, 'wing_fast']] },
    { segments: [[0, 5, 0], [7, 6, 1], [15, 5, 0]], enemies: [[9, 'wing'], [12, 'wing_elite'], [17, 'wing_fast']] },
    // Voar, escalar e voar de novo: a aranha sobe a torre e, lá em cima, as asas de novo
    // (ou as da caixa de reserva) cruzam o último abismo.
    { segments: [[0, 6, 0], [17, 3, 0]], storyItems: [[3, 'wing']], enemies: [[18, 'wing']], sign: [4, 'Voe, escale, voe:\na caixa guarda\na forma anterior!'] },
    { segments: [[0, 20, 0]], storyItems: [[12, 'web']], enemies: [[8, 'wing_fast']] },
    { segments: [[0, 4, 0], [4, 3, 5], [16, 4, 6]], storyItems: [[5, 'wing', 5]], enemies: [[18, 'wing_elite']] },
    { segments: [[0, 20, 0]], deco: [[4, 'tower'], [16, 'tower']], enemies: [[8, 'wing_elite'], [12, 'wing_elite'], [16, 'wing_fast']] },
  ],
};


// ---------- Prólogo: Vila dos Ossos (sonhos guiados do Xamã, um por mundo) ----------

/**
 * Cada sonho tem 6 cenários: chão firme para a conversa com o Xamã (cenário 0), quatro
 * desafios do poder ensinado e a chegada. Nos poderes de movimento o desafio é obrigatório
 * (canais só a nado, paredes só escalando, abismos só voando, galeria escura com a tocha); nos
 * de combate, a barreira de fogo só abre limpando a área, com inimigos no alto (tiros em arco
 * ou de longe) ou com armadura (golpe forte). O objeto da criatura aparece no caminho.
 */
function dream(
  id: string,
  name: string,
  intro: string,
  look: Pick<LevelDef, 'theme' | 'tiles'> & Partial<LevelDef>,
  char: CharId,
  world: string,
  item: ItemId | undefined,
  screens: ScreenDef[],
  extra: Partial<LevelDef> & { first?: ScreenDef } = {},
): LevelDef {
  const open = look.theme === 'shore';
  const { first = { segments: [[0, 20, 0]], deco: [[1, open ? 'tree' : 'rock2'], [17, open ? 'rock1' : look.theme === 'sky' ? 'crystal' : 'skull_spike']] }, ...rest } = extra;
  const list = screens.map((sc, i) => (item && i === 1 ? { ...sc, storyItems: [...(sc.storyItems ?? []), [2, item] as [number, ItemId]] } : sc));
  return {
    id,
    name,
    intro,
    winText: 'O sonho se desfaz...',
    ...look,
    prologue: { world, char },
    screens: [first, ...list],
    storyStart: [0, 3],
    versusStart: [1, 16],
    ...rest,
  };
}

const P_SHORE = { theme: 'shore' as const, tiles: 'tilemap' };
export const PROLOGUE_LEVELS: LevelDef[] = [
  // O básico como caveira: pulos, degraus, defesa contra osso, contra-ataque e vãos largos.
  dream('p_vila', 'O Despertar', 'A Vila dos Ossos. Um sino toca, e alguém chama pelo teu nome.', P_SHORE, 'skull', 'pradaria', undefined, [
    { segments: [[0, 6, 0], [8, 4, 1], [14, 6, 0]], deco: [[2, 'bush'], [17, 'tree']], enemies: [[16, 'goblin']], sign: [3, 'ATACAR golpeia.\nDEFENDER bloqueia.'] },
    { segments: [[0, 20, 0]], deco: [[3, 'bones'], [18, 'house']], enemies: [[11, 'gnoll'], [16, 'goblin']], sign: [5, 'Solte a defesa.\nATACAR na hora\ndo golpe: CONTRA!'] },
    { segments: [[0, 4, 0], [4, 2, 1], [6, 2, 2], [8, 2, 3], [12, 8, 0]], floats: [[10, 2, 2]], deco: [[16, 'tree']], enemies: [[15, 'goblin']] },
    { segments: [[0, 6, 0], [9, 4, 0], [16, 4, 0]], deco: [[2, 'rock2']], enemies: [[11, 'gnoll']] },
    { segments: [[0, 20, 0]], deco: [[3, 'house'], [12, 'bones'], [18, 'tree']], enemies: [[10, 'goblin'], [14, 'gnoll']] },
  ], { first: { segments: [[0, 20, 0]], deco: [[1, 'house'], [17, 'tree']], sign: [17, 'PULAR: salta vãos.\nPULAR 2×: mais alto.'] } }),
  // Tubarão: inimigos em plataformas altas e tubarões arpoando de volta.
  dream('p_mare', 'Sonho da Maré', 'Hex sopra fumaça roxa. Quando ela some, há areia sob os teus pés.', P_SHORE, 'shark', 'mare', 'harpoon', [
    { segments: [[0, 8, 0], [10, 10, 3]], floats: [[8, 2, 1]], deco: [[3, 'rock2']], enemies: [[13, 'goblin'], [17, 'gnoll']], sign: [4, 'Tubarão: ATACAR\natira o arpão.'] },
    { segments: [[0, 4, 3], [4, 4, 0], [10, 10, 0]], floats: [[8, 2, 1]], deco: [[16, 'tree']], enemies: [[14, 'shark'], [18, 'shark']] },
    { segments: [[0, 6, 0], [6, 2, 2], [8, 6, 0], [14, 2, 2], [16, 4, 0]], enemies: [[7, 'gnoll'], [15, 'gnoll']] },
    { segments: [[0, 5, 0], [7, 6, 2], [15, 5, 0]], floats: [[5, 2, 1]], deco: [[18, 'stump']], enemies: [[9, 'gnoll'], [12, 'goblin'], [18, 'shark']] },
    { segments: [[0, 20, 0]], deco: [[4, 'tree'], [16, 'rock1']], enemies: [[12, 'shark_hammer']] },
  ], { clearToAdvance: true }),
  // Gnoll: muros e morros com inimigos atrás (o osso em arco passa por cima).
  dream('p_pradaria', 'Sonho da Pradaria', 'Capim alto e ossos velhos. O vento traz o cheiro de caça.', { theme: 'shore', tiles: 'tiles_prairie' }, 'gnoll', 'pradaria', 'bone', [
    { segments: [[0, 9, 0], [9, 1, 2], [10, 10, 0]], deco: [[3, 'bush']], enemies: [[13, 'goblin'], [16, 'gnoll']], sign: [4, 'Gnoll: o osso voa\nlonge, depois cai.'] },
    { segments: [[0, 6, 0], [6, 8, 2], [14, 6, 0]], deco: [[17, 'bones']], enemies: [[9, 'gnoll'], [12, 'gnoll_hunter']] },
    { segments: [[0, 5, 0], [5, 1, 2], [6, 5, 0], [11, 1, 2], [12, 8, 0]], enemies: [[8, 'goblin'], [15, 'gnoll']] },
    { segments: [[0, 7, 0], [9, 4, 1], [15, 5, 0]], deco: [[18, 'tree']], enemies: [[11, 'gnoll'], [17, 'gnoll_hunter']] },
    { segments: [[0, 20, 0]], deco: [[3, 'house'], [16, 'bush']], enemies: [[11, 'gnoll_brute']] },
  ], { clearToAdvance: true }),
  // Lagarto: canais largos demais para pular (só a nado) e arrancadas.
  dream('p_lagoa', 'Sonho da Lagoa', 'Água parada e musgo. Algo nada por baixo das folhas.', { ...SWAMP }, 'lizard', 'lagoa', 'crest', [
    { segments: [[0, 7, 0], [14, 6, 0]], deco: [[2, 'dead_tree']], enemies: [[17, 'lizard']], sign: [3, 'Lagarto: nada!\n▼ mergulha.'] },
    { segments: [[0, 5, 0], [12, 8, 0]], deco: [[15, 'bush']], enemies: [[16, 'lizard_poison']] },
    { segments: [[0, 4, 0], [11, 3, 1], [18, 2, 0]], enemies: [[12, 'lizard']] },
    { segments: [[0, 3, 0], [11, 9, 0]], deco: [[16, 'stone']], enemies: [[14, 'lizard'], [18, 'lizard_poison']] },
    { segments: [[0, 20, 0]], deco: [[3, 'dead_tree'], [16, 'bush']], enemies: [[10, 'lizard']] },
  ]),
  // Aranha: paredes altas demais para pular (só escalando) e aranhas penduradas.
  dream('p_teias', 'Sonho das Teias', 'Escuro, úmido, e o teto se mexe. São teias. Muitas.', { theme: 'cave', tiles: 'tiles_cave' }, 'spider', 'teias', 'web', [
    { segments: [[0, 10, 0], [10, 10, 4]], deco: [[3, 'rock2']], enemies: [[15, 'spider']], sign: [5, 'Aranha: gruda\nnas paredes.'] },
    { segments: [[0, 8, 4], [8, 4, 1], [12, 8, 5]], hangers: [10], enemies: [[16, 'torchgob']] },
    { segments: [[0, 6, 5], [6, 6, 0], [12, 3, 4], [15, 5, 0]], deco: [[8, 'skull_spike']], enemies: [[8, 'spider'], [17, 'bat']] },
    { segments: [[0, 5, 0], [5, 3, 3], [8, 3, 6], [11, 9, 2]], hangers: [15], enemies: [[16, 'torchgob']] },
    { segments: [[0, 20, 2]], deco: [[3, 'rock1'], [17, 'skull_spike']], enemies: [[10, 'spider']] },
  ]),
  // Minotauro: inimigos com armadura e o Minotauro de verdade (golpe lento e forte).
  dream('p_forja', 'Sonho da Forja', 'O chão é quente. Ao longe, martelos batem no ritmo de um coração.', { ...VOLC }, 'minotaur', 'forja', 'horn', [
    { segments: [[0, 8, 0], [10, 10, 0]], deco: [[3, 'rock2']], enemies: [[14, 'imp'], [17, 'gnoll_brute']], sign: [4, 'Minotauro: golpe\nlento e forte.'] },
    { segments: [[0, 6, 0], [6, 8, 1], [16, 4, 0]], enemies: [[9, 'minotaur'], [13, 'imp']] },
    { segments: [[0, 5, 0], [7, 6, 0], [15, 5, 0]], floats: [[5, 2, 1], [13, 2, 1]], enemies: [[10, 'gnoll_brute'], [17, 'torchgob']] },
    { segments: [[0, 20, 0]], deco: [[2, 'skull_spike']], enemies: [[8, 'torchgob_chief'], [14, 'imp']] },
    { segments: [[0, 20, 0]], deco: [[3, 'rock1'], [17, 'skull_spike']], enemies: [[12, 'minotaur']] },
  ], { clearToAdvance: true }),
  // Gnomo: inimigos em morros e pirâmides (a bolota em arco alto acerta lá em cima).
  dream('p_bosque', 'Sonho do Bosque', 'Árvores altas como torres. Risadinhas entre as folhas.', { ...WOOD }, 'sgnome', 'bosque', 'acorn', [
    { segments: [[0, 8, 0], [8, 4, 2], [12, 8, 0]], deco: [[3, 'tree']], enemies: [[10, 'sgnome'], [16, 'goblin']], sign: [4, 'Gnomo: a bolota voa\nlonge, depois cai.'] },
    { segments: [[0, 5, 0], [5, 3, 1], [8, 3, 3], [11, 3, 1], [14, 6, 0]], deco: [[17, 'tree']], enemies: [[9, 'sgnome_red'], [17, 'sgnome']] },
    { segments: [[0, 7, 0], [9, 3, 3], [14, 6, 0]], floats: [[7, 2, 1], [12, 2, 1]], enemies: [[10, 'sgnome'], [16, 'goblin']] },
    { segments: [[0, 6, 0], [6, 4, 2], [10, 10, 0]], floats: [[13, 3, 3]], deco: [[18, 'bush']], enemies: [[8, 'sgnome_red'], [16, 'sgnome']] },
    { segments: [[0, 20, 0]], deco: [[3, 'house'], [12, 'tree'], [18, 'tree']], enemies: [[12, 'sgnome_elder']] },
  ], { clearToAdvance: true }),
  // Goblin da Tocha: galeria escura; a tocha dele ilumina longe. Duas tochas grandes abrem a saída.
  dream('p_minas', 'Sonho das Minas', 'Trilhos, ouro e o eco de picaretas no fundo da terra.', { ...MINE }, 'torchgob', 'minas', 'torch', [
    { segments: [[0, 9, 0], [11, 9, 0]], deco: [[3, 'gold']], enemies: [[15, 'torchgob']], sign: [5, 'Goblin da Tocha:\no fogo ilumina.'] },
    { segments: [[0, 6, 0], [6, 3, 1], [11, 9, 0]], floats: [[9, 2, 2]], hangers: [13], enemies: [[17, 'bat']] },
    { segments: [[0, 5, 0], [7, 3, 2], [12, 8, 0]], floats: [[10, 2, 3]], deco: [[16, 'gold']], enemies: [[15, 'torchgob_miner']] },
    { segments: [[0, 7, 0], [9, 2, 1], [13, 7, 0]], enemies: [[4, 'spider'], [16, 'torchgob']] },
    { segments: [[0, 20, 0]], deco: [[4, 'gold'], [13, 'gold']], enemies: [[8, 'torchgob_blue']] },
  ], {
    haunt: {
      dark: true,
      torches: true,
      candles: [
        { screen: 0, tile: 1 },
        { screen: 1, tile: 4 },
        { screen: 1, tile: 16, big: true },
        { screen: 2, tile: 2 },
        { screen: 3, tile: 3 },
        { screen: 3, tile: 14 },
        { screen: 4, tile: 2 },
        { screen: 4, tile: 17, big: true },
        { screen: 5, tile: 4 },
      ],
      doors: [{ id: 'saida', screen: 5, tile: 17, exit: true }],
    },
  }),
  // Diabrete: ilhas no céu (cair é cair até o fim) e abelhas voando; o golpe dele alcança longe.
  dream('p_fogo', 'Sonho das Terras de Fogo', 'Nuvens vermelhas, brasas subindo. O céu inteiro arde.', { theme: 'sky', tiles: 'tiles_volcano', ember: true }, 'imp', 'ceu', 'ember', [
    { segments: [[0, 7, 0], [9, 4, 1], [15, 5, 0]], deco: [[3, 'crystal']], enemies: [[11, 'bee'], [17, 'imp']], sign: [4, 'Diabrete: golpe\nem chamas.'] },
    { segments: [[0, 4, 0], [7, 3, 1], [13, 2, 2], [15, 5, 0]], floats: [[4, 3, 1], [10, 3, 2]], enemies: [[8, 'imp'], [16, 'bee']] },
    { segments: [[0, 5, 0], [8, 3, 1], [14, 6, 0]], floats: [[5, 3, 0], [11, 3, 2], [9, 2, 4]], enemies: [[9, 'sgnome'], [16, 'imp']] },
    { segments: [[0, 6, 0], [8, 4, 1], [14, 6, 0]], floats: [[6, 2, 0]], deco: [[17, 'crystal']], enemies: [[10, 'bee'], [16, 'bee_ember']] },
    { segments: [[0, 20, 0]], deco: [[3, 'crystal'], [17, 'crystal']], enemies: [[10, 'imp']] },
  ], { clearToAdvance: true }),
  // Morcego: abismos largos demais para pular (só voando).
  dream('p_asas', 'Sonho das Asas', 'Um castelo nas nuvens. Asas batem lá no alto.', { ...WINGS }, 'bat', 'reino', 'wing', [
    { segments: [[0, 7, 0], [13, 7, 0]], deco: [[3, 'crystal']], enemies: [[16, 'bee']], sign: [4, 'Morcego: segure\nPULAR para voar.'] },
    { segments: [[0, 4, 0], [11, 3, 2], [18, 2, 1]], enemies: [[12, 'bat']] },
    { segments: [[0, 3, 1], [10, 4, 3], [18, 2, 0]], enemies: [[12, 'bee']] },
    { segments: [[0, 4, 0], [12, 8, 0]], floats: [[7, 2, 3]], deco: [[17, 'crystal']], enemies: [[15, 'bee'], [18, 'bat']] },
    { segments: [[0, 20, 0]], deco: [[3, 'crystal'], [17, 'skull_spike']], enemies: [[10, 'bee']] },
  ]),
];

// ---------- Bichos novos nos mundos de sempre ----------

/**
 * Os outros animais do Enemy Pack (e suas variações) entram nas fases que já existem, cada um no
 * mundo em que faz sentido: tubarão do remo, peixe-bomba e tartarugas na Maré; porcos, javalis,
 * goblins montados e ursos na Pradaria; cobras, tartarugas e o troll do pântano na Lagoa; trolls
 * e ursos negros na Caverna; trolls de lava e gnomos de brasa na Forja; pandas e ursos no Bosque;
 * ladrões e trolls nas Minas; ladrões das sombras e gnomos no Céu de Brasa; gnomos de gelo e o
 * urso polar no Reino das Asas. [cenário, quem]; o lugar é escolhido no chão do cenário.
 */
const NEW_BEASTS: Record<string, Array<[screen: number, who: EnemyId]>> = {
  // Ilhas da Maré
  crabs: [[2, 'pshark']],
  wreck: [[1, 'pshark'], [3, 'pshark_pirate']],
  deck: [[2, 'bombfish']],
  masts: [[2, 'bombfish_puffer']],
  floodgates: [[3, 'turtle_sea']],
  reef: [[2, 'turtle_sea'], [3, 'bombfish']],
  // Pradaria dos Ossos
  road: [[2, 'pig']],
  stampede: [[1, 'pig_wild'], [3, 'pig']],
  farm: [[1, 'pig'], [3, 'pigrider']],
  tallgrass: [[3, 'bear']],
  caravan: [[2, 'pigrider'], [4, 'pig_wild']],
  windmill: [[3, 'bear_black']],
  boneyard: [[3, 'pigrider']],
  // Lagoa dos Lagartos
  swampedge: [[2, 'snake']],
  lilypads: [[3, 'turtle']],
  poisonmarsh: [[2, 'snake_coral']],
  fisherman: [[3, 'turtle']],
  deeplagoon: [[3, 'snake_sand']],
  mangrove: [[4, 'troll_swamp']],
  lizardvillage: [[2, 'snake_coral'], [4, 'turtle_armored']],
  // Caverna das Teias
  cave: [[3, 'troll_cave']],
  nest: [[2, 'bear_black']],
  cocoons: [[3, 'snake']],
  darkcave: [[3, 'thief']],
  // Forja Vulcânica
  forgegate: [[2, 'gnome']],
  geysers: [[3, 'troll_lava']],
  obsidian: [[2, 'gnome'], [4, 'troll_lava']],
  anvil: [[3, 'gnome']],
  // Bosque dos Gnomos
  woods: [[2, 'panda']],
  mushrooms: [[2, 'gnome']],
  treetops: [[3, 'panda_red']],
  logriver: [[2, 'bear']],
  moss: [[3, 'panda_red']],
  gnomevillage: [[2, 'panda'], [4, 'panda_master']],
  // Minas dos Goblins
  mineentry: [[2, 'thief']],
  cavein: [[3, 'troll_cave']],
  darkmine: [[3, 'thief_shadow']],
  goldvein: [[2, 'thief']],
  treasury: [[1, 'thief'], [2, 'thief_shadow'], [4, 'troll_cave']],
  // Céu de Brasa
  sky: [[2, 'thief_shadow']],
  meteor: [[2, 'imp']],
  firewinds: [[3, 'troll_lava']],
  // Reino das Asas
  wingsgate: [[2, 'gnome_frost']],
  wingcastle: [[3, 'bear_polar']],
  wingwinds: [[2, 'gnome_frost']],
  wingguard: [[2, 'bear_polar']],
};

/**
 * Mais presença para tartaruga, cobra, urso, peixe-bomba e ladrão: em vez de um por mundo, eles
 * viram fauna fixa de cada região (somam-se aos de NEW_BEASTS).
 */
const MORE_BEASTS: Record<string, Array<[screen: number, who: EnemyId]>> = {
  // Maré: peixes-bomba e tartarugas marinhas pela costa toda.
  shore: [[3, 'turtle_sea']],
  crabs: [[3, 'bombfish']],
  hightide: [[2, 'bombfish'], [4, 'turtle_sea']],
  wreck: [[4, 'bombfish_puffer']],
  deck: [[3, 'bombfish_puffer']],
  floodgates: [[1, 'bombfish']],
  masts: [[4, 'turtle_sea']],
  // Pradaria: ursos na beira dos campos.
  road: [[3, 'bear']],
  boneyard: [[1, 'bear']],
  farm: [[4, 'bear']],
  caravan: [[3, 'bear_black']],
  // Lagoa: cobras e tartarugas são a fauna do pântano.
  swampedge: [[4, 'turtle']],
  lilypads: [[1, 'snake']],
  swamptide: [[2, 'turtle'], [4, 'snake']],
  poisonmarsh: [[4, 'turtle']],
  fisherman: [[1, 'snake']],
  deeplagoon: [[1, 'turtle']],
  mangrove: [[2, 'snake']],
  // Caverna: cobras nas frestas, ladrões rondando os ovos.
  cave: [[2, 'snake']],
  webbridge: [[2, 'bat_vampire']],
  darkcave: [[2, 'bear_black']],
  eggs: [[2, 'snake']],
  // Bosque: ursos.
  woods: [[3, 'bear']],
  treetops: [[2, 'bear']],
  moss: [[2, 'bear_black']],
  // Minas: o bando de ladrões do Mercador.
  mineentry: [[4, 'thief_shadow']],
  cavein: [[1, 'thief']],
  darkmine: [[1, 'thief']],
  dynamite: [[2, 'thief']],
  flooded: [[2, 'turtle'], [3, 'bombfish']],
  bluefire: [[2, 'thief_shadow']],
  // Céu de Brasa e Asas.
  winds: [[2, 'thief_shadow']],
  wingkey: [[2, 'bear_polar']],
};

/** Construções do Enemy Pack como decoração, cada uma no seu mundo: [cenário, tipo]. */
const NEW_DECO: Record<string, Array<[screen: number, kind: DecoKind]>> = {
  // Maré: cabanas de pescador e torres de vigia dos tubarões piratas.
  crabs: [[1, 'fish_hut']],
  wreck: [[2, 'pirate_tower']],
  deck: [[1, 'pirate_tower']],
  reef: [[1, 'fish_hut']],
  // Pradaria: o acampamento dos goblins montados.
  farm: [[2, 'goblin_hut']],
  caravan: [[1, 'goblin_hut']],
  // Lagoa: palafitas de pescador.
  swampedge: [[1, 'fish_hut']],
  fisherman: [[1, 'fish_hut'], [3, 'fish_hut']],
  lizardvillage: [[1, 'fish_hut']],
  // Caverna e Minas: entradas de caverna e cabanas goblin.
  cave: [[1, 'cave_mouth']],
  darkcave: [[1, 'cave_mouth']],
  mineentry: [[1, 'goblin_hut'], [3, 'cave_mouth']],
  goldvein: [[1, 'goblin_hut']],
  // Bosque: casas e torres dos gnomos.
  woods: [[1, 'gnome_hut']],
  mushrooms: [[3, 'gnome_tower']],
  gnomevillage: [[1, 'gnome_hut'], [2, 'gnome_tower'], [3, 'gnome_hut']],
};

function placeDeco(levels: LevelDef[]): void {
  for (const [id, list] of Object.entries(NEW_DECO)) {
    const l = levels.find((x) => x.id === id);
    if (!l || l.shmup || l.chase || l.undersea) continue;
    for (const [si, kind] of list) {
      const sc = l.screens[si];
      if (!sc) continue;
      const near = [...(sc.deco ?? []).map(([t]) => t), ...(sc.sign ? [sc.sign[0]] : [])];
      let best = -1;
      let bestScore = -1;
      for (const [a, n] of sc.segments) {
        if (n < 3) continue;
        for (let t = a + 1; t <= a + n - 2; t++) {
          if (near.some((u) => Math.abs(u - t) < 3)) continue;
          const score = n * 10 - Math.abs(t - (a + n / 2));
          if (score > bestScore) {
            best = t;
            bestScore = score;
          }
        }
      }
      if (best >= 0) sc.deco = [...(sc.deco ?? []), [best, kind]];
    }
  }
}

/** Põe o bicho no meio de um chão do cenário (o mais largo livre), longe de outros inimigos. */
function placeBeasts(levels: LevelDef[]): void {
  const all: Record<string, Array<[number, EnemyId]>> = {};
  for (const t of [NEW_BEASTS, MORE_BEASTS]) for (const [id, list] of Object.entries(t)) all[id] = [...(all[id] ?? []), ...list];
  for (const [id, list] of Object.entries(all)) {
    const l = levels.find((x) => x.id === id);
    if (!l || l.shmup || l.chase || l.undersea || l.finale || l.mausoleum) continue;
    for (const [si, who] of list) {
      const sc = l.screens[si];
      if (!sc) continue;
      const taken = (sc.enemies ?? []).map(([t]) => t);
      const free = (t: number) => taken.every((u) => Math.abs(u - t) >= 3) && !(sc.storyItems ?? []).some(([u]) => Math.abs(u - t) < 2);
      let best = -1;
      let bestScore = -1;
      for (const [a, n] of sc.segments) {
        if (n < 2) continue;
        // Chão de 2 tiles (ilhotas da lagoa) só serve se não houver coisa melhor.
        for (let t = n === 2 ? a : a + 1; t <= (n === 2 ? a + 1 : a + n - 2); t++) {
          if (!free(t)) continue;
          // Prefere o meio de chãos largos.
          const score = n * 10 - Math.abs(t - (a + n / 2));
          if (score > bestScore) {
            best = t;
            bestScore = score;
          }
        }
      }
      if (best < 0) continue;
      sc.enemies = [...(sc.enemies ?? []), [best, who]];
    }
  }
}

// ---------- Provas de domínio (Pedra das Provas, na Vila dos Ossos) ----------

/** Nome de cada prova (frase inteira, para traduzir bem). */
export const TRIAL_TITLES: Record<string, string> = {
  skull: 'Prova da Caveira',
  shark: 'Prova do Tubarão',
  gnoll: 'Prova do Gnoll',
  lizard: 'Prova do Lagarto',
  spider: 'Prova da Aranha',
  minotaur: 'Prova do Minotauro',
  sgnome: 'Prova do Gnomo',
  torchgob: 'Prova do Goblin da Tocha',
  imp: 'Prova do Diabrete',
  bat: 'Prova do Morcego',
};

/** Espelha um cenário (a volta do percurso): o que estava à direita vai para a esquerda. */
function mirrorScreen(sc: ScreenDef): ScreenDef {
  const seg = (l?: Segment[]) => l?.map(([a, n, h]) => [20 - a - n, n, h] as Segment);
  return {
    segments: seg(sc.segments)!,
    floats: seg(sc.floats),
    deco: sc.deco?.map(([t, k]) => [19 - t, k] as [number, DecoKind]),
    enemies: sc.enemies?.map(([t, e]) => [19 - t, e] as [number, EnemyId]),
    hangers: sc.hangers?.map((t) => 19 - t),
  };
}

/**
 * Cada prova sai do sonho da mesma forma, mais longa e mais difícil: os quatro desafios na ida
 * e de novo, espelhados, na volta (10 cenários), sem placas, sem o Xamã e sem o objeto (você já
 * começa transformado). Morrer renasce na mesma forma. Terminar abaixo da meta dá a medalha.
 */
function trialOf(d: LevelDef): LevelDef {
  const char = d.prologue!.char;
  const plain = (sc: ScreenDef): ScreenDef => ({ ...sc, sign: undefined, storyItems: undefined });
  const [first, ...rest] = d.screens;
  const arrival = rest[rest.length - 1];
  const mid = rest.slice(0, -1).map(plain);
  const screens = [plain(first), ...mid, ...[...mid].reverse().map(mirrorScreen), plain(arrival)];
  const last = screens.length - 1;
  // Casa escura (Minas): velas e tochas grandes também na volta; a porta de saída no último cenário.
  let haunt = d.haunt;
  if (haunt) {
    const back = (sc: number) => last - sc; // cenário 1 → 9 - 1 = 8 ...
    haunt = {
      ...haunt,
      candles: (haunt.candles ?? []).flatMap((c) =>
        c.screen === 0 ? [c] : c.screen >= mid.length + 1 ? [{ ...c, screen: last }] : [c, { ...c, screen: back(c.screen), tile: 19 - c.tile }],
      ),
      doors: haunt.doors?.map((dr) => (dr.exit ? { ...dr, screen: last } : dr)),
    };
  }
  const par = Math.round(screens.length * (d.clearToAdvance ? 13 : 8));
  return {
    ...d,
    id: `t_${char}`,
    name: TRIAL_TITLES[char] ?? char,
    intro: `Prova de domínio: a fase toda numa forma só. Medalha: termine em menos de ${par}s.`,
    winText: 'Prova vencida!',
    secret: true,
    prologue: undefined,
    trial: { world: d.prologue!.world, char, par },
    screens,
    haunt,
  };
}

export const TRIAL_LEVELS: LevelDef[] = PROLOGUE_LEVELS.map(trialOf);

export const LEVELS: LevelDef[] = [
  LEVEL_1,
  LEVEL_2,
  LEVEL_KEY1,
  LEVEL_NEST,
  LEVEL_QUEEN,
  LEVEL_GUN1,
  LEVEL_KEY2,
  LEVEL_VOLCANO,
  LEVEL_CHASE,
  LEVEL_KEY3,
  LEVEL_PRINCES,
  LEVEL_PLANE,
  LEVEL_3,
  LEVEL_WINDS,
  LEVEL_KEY4,
  LEVEL_FLIGHT,
  LEVEL_GUN2,
  LEVEL_STAIRS,
  LEVEL_KEY5,
  LEVEL_MAUSOLEUM,
  LEVEL_DOORS,
  LEVEL_LIBRARY,
  LEVEL_DARK,
  LEVEL_FINALE,
  // Área 1 (Ilhas da Maré).
  LEVEL_CRABS,
  LEVEL_HIGHTIDE,
  LEVEL_WRECK,
  LEVEL_DECK,
  LEVEL_UNDERSEA,
  LEVEL_FLOODGATES,
  LEVEL_MASTS,
  LEVEL_REEF,
  LEVEL_SHARKKING,
  // Área 2 (Pradaria dos Ossos).
  LEVEL_ROAD,
  LEVEL_STAMPEDE,
  LEVEL_BONEYARD,
  LEVEL_FARM,
  LEVEL_TALLGRASS,
  LEVEL_CARAVAN,
  LEVEL_WINDMILL,
  LEVEL_GNOLLKING,
  // Área 4 (Caverna das Teias), fases novas.
  LEVEL_WEBBRIDGE,
  LEVEL_DARKCAVE,
  LEVEL_COCOONS,
  LEVEL_WEBGUN,
  LEVEL_EGGS,
  // Área 5 (Forja Vulcânica), fases novas.
  LEVEL_FORGEGATE,
  LEVEL_LAVATIDE,
  LEVEL_GEYSERS,
  LEVEL_FORGEGUN,
  LEVEL_OBSIDIAN,
  LEVEL_ANVIL,
  LEVEL_MAGMA,
  // Área 6 (Bosque dos Gnomos).
  LEVEL_WOODS,
  LEVEL_MUSHROOMS,
  LEVEL_TREETOPS,
  LEVEL_LOGRIVER,
  LEVEL_ACORNGUN,
  LEVEL_MOSS,
  LEVEL_GNOMEVILLAGE,
  LEVEL_GNOMEKING,
  // Área 7 (Minas dos Goblins).
  LEVEL_MINEENTRY,
  LEVEL_CAVEIN,
  LEVEL_DARKMINE,
  LEVEL_GOLDVEIN,
  LEVEL_DYNAMITE,
  LEVEL_FLOODED,
  LEVEL_BLUEFIRE,
  LEVEL_TREASURY,
  LEVEL_GOBLINKING,
  // Área 3 (Lagoa dos Lagartos).
  LEVEL_SWAMPEDGE,
  LEVEL_LILYPADS,
  LEVEL_SWAMPTIDE,
  LEVEL_POISONMARSH,
  LEVEL_FISHERMAN,
  LEVEL_DEEPLAGOON,
  LEVEL_SWAMPGUN,
  LEVEL_MANGROVE,
  LEVEL_LIZARDVILLAGE,
  LEVEL_LIZARDKING,
  // Área 8 (Céu de Brasa).
  LEVEL_EMBERCLOUDS,
  LEVEL_METEOR,
  LEVEL_EMBERGUN,
  LEVEL_FIREWINDS,
  LEVEL_CLOUDCASTLE,
  LEVEL_EMBERBEES,
  LEVEL_SKYKEY,
  // Área 9 (Reino das Asas).
  LEVEL_WINGSGATE,
  LEVEL_SKYROUTE,
  LEVEL_WINGCASTLE,
  LEVEL_STORMFLIGHT,
  LEVEL_WINGKEY,
  LEVEL_WINGWINDS,
  LEVEL_DUSKFLIGHT,
  LEVEL_WINGGUN,
  LEVEL_WINGGUARD,
  // Secretas (sempre no fim).
  LEVEL_RETRO,
  LEVEL_HOLLOW,
  ...BONUS_LEVELS,
  // Prólogo (no fim para não mudar o índice das fases de saves antigos).
  ...PROLOGUE_LEVELS,
  ...TRIAL_LEVELS,
];
placeBeasts(LEVELS);
placeDeco(LEVELS);

export class Level {
  readonly def: LevelDef;
  readonly width: number;
  readonly ground: Phaser.Physics.Arcade.StaticGroup;
  /** Plataformas maciças e flutuantes em tiles globais. */
  readonly segments: Segment[];
  readonly floats: Segment[];
  private clouds: Array<{ img: Phaser.GameObjects.Image; speed: number }> = [];
  private waves: Phaser.GameObjects.TileSprite[] = [];
  /** Opacidade base de cada camada de ondas (a cintilação varia em cima disso). */
  private waveAlpha: [number, number] = [0.55, 0.3];
  private crest?: Phaser.GameObjects.TileSprite;
  /** Linhas d'água onduladas (atrás e na frente dos personagens). */
  private waterTops: Phaser.GameObjects.TileSprite[] = [];
  private lavaBody?: Phaser.GameObjects.TileSprite;
  private lavaTop: Phaser.GameObjects.TileSprite[] = [];
  private cloudSpan = 0;
  /** Fases de fuga: o chão desaba coluna por coluna (guardamos as peças de cada coluna). */
  private readonly collapsible: boolean;
  private colObjs = new Map<number, Array<Phaser.GameObjects.Image | Phaser.GameObjects.Sprite | Phaser.GameObjects.TileSprite>>();
  private home = new Map<Phaser.GameObjects.Image | Phaser.GameObjects.Sprite | Phaser.GameObjects.TileSprite, [number, number]>();
  private solidZones: Phaser.GameObjects.Zone[] = [];
  private origSegments: Segment[] = [];
  private origFloats: Segment[] = [];
  /** Colunas (tiles globais) à esquerda disto já caíram; até shakingBefore estão tremendo. */
  collapsedBefore = 0;
  shakingBefore = 0;
  /** Maré: quanto a água subiu (px). Tudo o que é água acompanha. */
  tide = 0;
  /** Camadas de água e a altura de cada uma com a maré em zero. */
  private waterLayers: Array<{ o: Phaser.GameObjects.Components.Transform; y: number }> = [];

  /** Superfície da água agora (com a maré). */
  get waterY(): number {
    return WATER_Y - this.tide;
  }
  /** Pés abaixo disto = caiu na água. */
  get deathY(): number {
    return DEATH_Y - this.tide;
  }

  constructor(private scene: Phaser.Scene, def: LevelDef) {
    this.def = def;
    this.width = def.screens.length * W;
    this.ground = scene.physics.add.staticGroup();
    const glob = (list: Segment[] | undefined, i: number) =>
      (list ?? []).map(([a, n, h]) => [a + i * SCREEN_TILES, n, h ?? 0] as Segment);
    this.segments = def.screens.flatMap((s, i) => glob(s.segments, i));
    this.floats = def.screens.flatMap((s, i) => glob(s.floats, i));
    // A plataforma onde a escada chega fica mais larga (dá onde pisar ao sair dela).
    const lads = def.puzzle?.ladders;
    if (lads?.length) {
      const wide = widenLadderFloats(this.floats.map(([a, n, h]) => [a, n, h ?? 0]), this.segments, lads.map(([sc, t, , toH]) => [sc * SCREEN_TILES + t, toH]), def.screens.length * SCREEN_TILES);
      this.floats.splice(0, this.floats.length, ...wide);
    }
    this.collapsible = !!def.chase;
    this.origSegments = this.segments.map((x) => [...x] as Segment);
    this.origFloats = this.floats.map((x) => [...x] as Segment);
    this.buildBackground();
    this.buildTerrain();
  }

  /** Trechos ocupados por prédios e placas (px), onde não se esconde segredo. */
  get busyRanges(): Array<[number, number]> {
    return [...this.blds.map(([a, b]) => [a - 120, b + 120] as [number, number]), ...this.signXs.map((x) => [x - 90, x + 90] as [number, number])];
  }
  private readonly signXs: number[] = [];
  /** Centro de cada placa (a galeria escura acende uma luz em cima delas). */
  readonly signSpots: Array<{ x: number; y: number }> = [];

  /** Conjunto de tiles do terreno (dá a cor das escadas). */
  get tilesKey(): string {
    return this.def.tiles;
  }

  /** Parte de baixo do desenho da plataforma (ou do bloco) cujo topo é `top`, em `x`. */
  undersideAt(x: number, top: number): number {
    if (this.theme === 'sky') return top + 30;
    if (this.theme === 'haunted') return top - 2 + frameBottom(this.scene.textures.getFrame('hplank')) + 1;
    const fl = this.floats.find(([a, n, h]) => topOf(h ?? 0) === top && x >= a * TILE && x < (a + n) * TILE);
    if (!fl) return top;
    return top + FPLANK_H - 2;
  }

  /**
   * Tablado de madeira de uma plataforma flutuante, com esteios descendo até o chão (ou até
   * sumirem na água/no abismo), atrás do terreno. Devolve as peças do desenho.
   */
  /**
   * Verga do navio presa a alguma coisa: cabos até o mastro mais próximo (enxárcia) ou, sem mastro
   * perto, um esteio de madeira até o convés ou a água. Nada de tábua solta no céu.
   */
  private shipRigging(start: number, n: number, top: number): void {
    const s = this.scene;
    const xa = start * TILE + 6;
    const xb = (start + n) * TILE - 6;
    const cx = (xa + xb) / 2;
    const masts = (this.def.sea?.masts ?? []).map(([sc, t, h, height]) => {
      const x = this.tileX(sc, t);
      const base = topOf(h);
      return { x, top: Math.max(140, base - height * TILE) };
    });
    const near = masts.filter((m) => Math.abs(m.x - cx) < 760).sort((p, q) => Math.abs(p.x - cx) - Math.abs(q.x - cx))[0];
    const g = s.add.graphics().setDepth(DEPTH.terrain - 0.3);
    const rope = (ax: number, ay: number, bx: number, by: number) => {
      g.lineStyle(4, INK_C, 1).lineBetween(ax, ay, bx, by);
      g.lineStyle(2, 0xc8a46a, 1).lineBetween(ax, ay, bx, by);
    };
    if (near && near.top + 20 < top) {
      // Duas enxárcias das pontas da verga até o mastro, logo abaixo do cesto de gávea.
      const my = near.top + 34;
      const side = near.x < cx ? 10 : -10;
      rope(xa, top - 6, near.x + side, my);
      rope(xb, top - 6, near.x + side, my);
      return;
    }
    // Esteio: um ou dois postes até o convés (ou até sumir na água), com cabo cruzado.
    const xs = n <= 2 ? [cx] : [xa + 10, xb - 10];
    const feet: Array<[number, number]> = [];
    for (const x of xs) {
      const gy = this.groundY(x);
      if (gy != null && gy < top + 30) continue;
      const y1 = gy ?? WATER_Y + 40;
      feet.push([x, y1]);
      g.fillStyle(INK_C, 1).fillRect(x - 7, top + 6, 14, y1 - top);
      g.fillStyle(0x8a5a2a, 1).fillRect(x - 5, top + 6, 10, y1 - top);
      g.fillStyle(0xb07c44, 1).fillRect(x - 5, top + 6, 3, y1 - top);
      for (let y = top + 40; y < y1; y += 70) g.fillStyle(INK_C, 1).fillRect(x - 7, y, 14, 3);
    }
    if (feet.length === 2) {
      const yb = Math.min(feet[0][1], feet[1][1], top + 180) - 8;
      rope(feet[0][0], top + 14, feet[1][0], yb);
      rope(feet[1][0], top + 14, feet[0][0], yb);
    }
    // Sem chão embaixo, o esteio entra na água por trás dela.
    if (feet.some(([x]) => this.groundY(x) == null)) g.setDepth(DEPTH.water - 0.05);
  }

  private woodFloat(start: number, n: number, top: number): Phaser.GameObjects.Image[] {
    const s = this.scene;
    makeFloatPlank(s);
    const tint = this.rockTint;
    const out: Phaser.GameObjects.Image[] = [];
    for (let i = 0; i < n; i++) {
      const col = n === 1 ? 3 : i === 0 ? 0 : i === n - 1 ? 2 : 1;
      out.push(s.add.image((start + i) * TILE, top - 2, `fplank_${col}`).setOrigin(0).setDepth(DEPTH.terrain).setTint(tint));
    }
    // Esteios: nas pontas (e no meio se for comprido), só onde há chão abaixo ou vão aberto.
    const xs = n === 1 ? [start * TILE + TILE / 2] : [start * TILE + 14, (start + n) * TILE - 14];
    if (n >= 4) xs.push((start + n / 2) * TILE);
    const y0 = top + FPLANK_H - 4;
    const feet: Array<[number, number]> = [];
    for (const x of xs) {
      const g = this.groundY(x);
      if (g != null && g < y0 + 24) continue; // chão alto demais logo embaixo: não precisa de esteio
      const y1 = g ?? WATER_Y + 40;
      feet.push([x, y1]);
      // Sem chão embaixo, o esteio afunda atrás da água (fica sob ela).
      const dep = g == null ? DEPTH.water - 0.05 : DEPTH.terrain - 0.5;
      out.push(s.add.tileSprite(x, y0, 12, y1 - y0 + 6, 'fplank_post').setOrigin(0.5, 0).setDepth(dep).setTint(tint) as unknown as Phaser.GameObjects.Image);
    }
    // Mão-francesa em X entre dois esteios próximos, para parecer andaime de verdade.
    if (feet.length >= 2 && n <= 3) {
      const [[xa, ya], [xb, yb]] = feet;
      const yb0 = y0 + 10;
      const yb1 = Math.min(ya, yb, y0 + 150) - 6;
      if (yb1 - yb0 > 30) {
        // X de madeira em pixel: a mesma diagonal duas vezes, uma espelhada, em escala 1.
        const left = Math.min(xa, xb);
        const key = makeFloatBrace(s, Math.abs(xb - xa) / 2, (yb1 - yb0) / 2);
        for (const flip of [false, true])
          out.push(s.add.image(Math.round(left), Math.round(yb0), key).setOrigin(0).setFlipX(flip).setDepth(DEPTH.water - 0.1));
      }
    }
    return out;
  }

  /**
   * Plataforma escondida que aparece no meio da fase (segredo): mesmo desenho e mesma física das
   * outras flutuantes. Devolve as peças do desenho (para surgir com efeito).
   */
  addSecretFloat(start: number, n: number, h: number): Phaser.GameObjects.Image[] {
    const s = this.scene;
    const top = topOf(h);
    const out: Phaser.GameObjects.Image[] = [];
    if (this.theme === 'sky') this.enchantedCloud(start, n, top, top + 30);
    else if (this.theme === 'haunted') {
      for (let i = 0; i < n; i++) out.push(s.add.image((start + i) * TILE, top - 2, 'hplank').setOrigin(0).setDepth(DEPTH.terrain));
    } else out.push(...this.woodFloat(start, n, top));
    this.floats.push([start, n, h]);
    this.addFloatZone(start, n, h);
    return out;
  }

  /**
   * Monte de terreno falso: parece um bloco de `k` tiles de altura sobre o chão `g`, mas dá para
   * entrar pelos lados (só o topo segura). Desenhado na frente dos lutadores, que somem lá dentro.
   */
  drawFakeMound(start: number, n: number, g: number, k: number, depth: number): Phaser.GameObjects.GameObject[] {
    const s = this.scene;
    const key = this.def.tiles;
    const out: Phaser.GameObjects.GameObject[] = [];
    const gy = GRASS_Y - (g + k) * TILE;
    for (let i = 0; i < n; i++) {
      const col = n === 1 ? 8 : i === 0 ? 5 : i === n - 1 ? 7 : 6;
      const x = (start + i) * TILE;
      const f = cliffFrames(s, key, col);
      out.push(s.add.image(x, gy, key, 3 * 9 + col).setOrigin(0).setDepth(depth).setTint(this.rockTint));
      out.push(s.add.image(x, gy + TILE, key, f.cap).setOrigin(0).setDepth(depth).setTint(this.rockTint));
      // rocha até encostar no chão de verdade (sem a base com espuma)
      out.push(s.add.tileSprite(x, gy + TILE + CLIFF_CAP, TILE, (k - 1) * TILE + 10, key, f.body).setOrigin(0).setDepth(depth).setTint(this.rockTint));
    }
    this.addFloatZone(start, n, g + k);
    return out;
  }

  get theme(): Theme {
    return this.def.theme;
  }
  get hasWater(): boolean {
    return this.def.theme !== 'sky' && this.def.theme !== 'haunted';
  }
  get screenCount(): number {
    return this.def.screens.length;
  }

  /** x central de um tile local de um cenário. */
  tileX(screen: number, tile: number): number {
    return screen * W + tile * TILE + TILE / 2;
  }

  screenOf(x: number): number {
    return Phaser.Math.Clamp(Math.floor(x / W), 0, this.screenCount - 1);
  }

  /** Altura dos pés no chão maciço sob x (null = buraco). */
  groundY(x: number): number | null {
    const seg = this.segments.find(([s, n]) => x >= s * TILE + 6 && x <= (s + n) * TILE - 6);
    return seg ? topOf(seg[2]) : null;
  }

  isGround(x: number): boolean {
    return this.groundY(x) !== null;
  }

  /** Superfície (chão ou flutuante) que algo caindo de prevY até y atravessou em x. */
  landingY(x: number, prevY: number, y: number): number | null {
    let best: number | null = null;
    for (const [s, n, h] of [...this.segments, ...this.floats]) {
      if (x < s * TILE || x > (s + n) * TILE) continue;
      const t = topOf(h);
      if (t >= prevY - 2 && t <= y && (best === null || t < best)) best = t;
    }
    return best;
  }

  /** Ponto de chão maciço mais próximo de x, de preferência na direção dir e dentro de [min,max]. */
  nearestGround(x: number, dir: number, min = 48, max = this.width - 48): number {
    const cx0 = Phaser.Math.Clamp(x, min, max);
    if (this.isGround(cx0)) return cx0;
    let best = cx0;
    let bestDist = Infinity;
    for (const [s, n] of this.segments) {
      const a = Math.max(s * TILE + 36, min);
      const b = Math.min((s + n) * TILE - 36, max);
      if (a > b) continue;
      const cx = Phaser.Math.Clamp(cx0, a, b);
      const d = Math.abs(cx - cx0) + (Math.sign(cx - cx0) === -dir ? 300 : 0);
      if (d < bestDist) {
        bestDist = d;
        best = cx;
      }
    }
    return best;
  }

  /** Movimento contínuo do cenário: nuvens com o vento e ondas na água. */
  update(time: number, delta: number): void {
    const dt = delta / 1000;
    const t = Math.round(this.tide);
    for (const l of this.waterLayers) l.o.y = l.y - t;
    for (const c of this.clouds) {
      c.img.x += c.speed * dt;
      if (c.img.x > this.cloudSpan) c.img.x = -600;
    }
    if (this.waves.length) {
      const camX = this.scene.cameras.main.scrollX;
      const [a, b] = this.waves;
      // Ondas presas ao mar (acompanham a câmera), só balançando e cintilando: as duas camadas
      // trocam de força em contratempo, então as cristas aparecem e somem como água de verdade,
      // em vez de deslizar todas juntas para o lado.
      // As duas camadas de reflexos correm devagar em sentidos opostos (a água se mexe),
      // sobem e descem um pouco e trocam de brilho em contratempo (cintilam).
      a.tilePositionX = Math.round((camX + time * 0.018) / 2) * 2;
      a.tilePositionY = Math.round(Math.sin(time / 1300) * 1.5) * 2;
      b.tilePositionX = Math.round(((camX * 0.8 - time * 0.012) / 1.6) / 2) * 2;
      b.tilePositionY = Math.round(Math.cos(time / 1700) * 1.5) * 2;
      const pulse = 0.5 + 0.5 * Math.sin(time / 1400);
      a.setAlpha(this.waveAlpha[0] * (0.55 + 0.45 * pulse));
      b.setAlpha(this.waveAlpha[1] * (0.55 + 0.45 * (1 - pulse)));
      if (this.crest) this.crest.tilePositionX = Math.round((camX * 1.1 + time * 0.025) / 2) * 2;
      // Espuma: duas linhas correndo em sentidos opostos e balançando (em passos de pixel).
      const [ta, tb] = this.waterTops;
      if (ta && tb) {
        ta.tilePositionX = Math.round((camX + time * 0.03) / 2) * 2;
        ta.tilePositionY = Math.round(Math.sin(time / 900) * 1.5) * 2;
        tb.tilePositionX = Math.round((camX * 1.05 - time * 0.022) / 2) * 2;
        tb.tilePositionY = Math.round(Math.cos(time / 1100) * 1.5) * 2;
      }
    }
    if (this.lavaBody) {
      const camX = this.scene.cameras.main.scrollX;
      // Veios fluindo devagar e ondas de calor na crista (em passos de pixel).
      this.lavaBody.tilePositionX = Math.round((camX + time * 0.012) / 2) * 2;
      this.lavaBody.tilePositionY = Math.round(Math.sin(time / 1400) * 4 + time * 0.004);
      const [a, b] = this.lavaTop;
      a.tilePositionX = Math.round((camX * 0.9 - time * 0.03) / 2) * 2;
      a.y = this.waterY - 10 + Math.round(Math.sin(time / 520) * 2) * 2;
      b.tilePositionX = Math.round((camX + time * 0.045) / 2) * 2;
      b.y = this.waterY - 6 + Math.round(Math.cos(time / 610)) * 2;
      const c = this.lavaTop[2];
      if (c) {
        c.tilePositionX = Math.round((camX - time * 0.02) / 2) * 2;
        c.y = this.waterY - 14 + Math.round(Math.sin(time / 480) * 2) * 2;
      }
    }
  }

  // ---------- fundo ----------

  /** Pedra chamuscada no vulcão. */
  private get rockTint(): number {
    return this.isLava ? 0xd28e78 : 0xffffff;
  }

  get isLava(): boolean {
    return this.def.theme === 'volcano';
  }

  private buildBackground(): void {
    const t = this.def.theme;
    if (t === 'cave') this.caveBackground();
    else if (t === 'volcano') this.volcanoBackground();
    else if (t === 'haunted') this.hauntedBackground();
    else this.skyBackground(t === 'sky');
    this.areaBackdrop();
    if (this.hasWater) this.water(t);
    else if (t === 'haunted') this.hauntedVoid();
    else this.cloudSea();
  }

  /**
   * Fundo próprio de cada área (silhuetas em parallax, feitas com sprites do jogo tingidos):
   * colinas e casas na Pradaria, fileiras de árvores no Bosque, árvores mortas e névoa na Lagoa,
   * velas de navio na Maré, escoras de madeira e lampiões nas Minas, teias gigantes nas Teias.
   * As peças vêm de `backdropOf` (padrão da fase ou o que o editor gravou em `def.backdrop`).
   */
  private areaBackdrop(): void {
    const s = this.scene;
    const items = backdropOf(this.def, this.width, W);
    const D = DEPTH.clouds + 0.3;
    let cloudEnd = W;
    const layers = new Map<string, BackdropItem[]>();
    for (const it of items) {
      const key = `${it.k}@${it.f}`;
      if (!layers.has(key)) layers.set(key, []);
      layers.get(key)!.push(it);
    }
    for (const [key, list] of layers) {
      const k = list[0].k;
      const f = list[0].f;
      const xs = list.map((i) => i.x);
      const x0 = Math.min(...xs) - 400;
      const x1 = Math.max(...xs) + 400;
      if (k === 'cloud') {
        for (const it of list) {
          const img = s.add.image(it.x, it.y, `cloud_0${it.v ?? 1}`).setOrigin(0, 0).setScrollFactor(f, 1).setDepth(DEPTH.clouds).setScale(it.s ?? 1);
          if (this.def.ember) img.setTint(0xffb090);
          // Vento: cada nuvem anda num ritmo (a posição gravada é a de saída).
          this.clouds.push({ img, speed: 8 + (Math.abs(Math.round(it.x * 7 + it.y * 13)) % 15) });
          cloudEnd = Math.max(cloudEnd, it.x + 400);
        }
      } else if (k === 'hill') {
        const g = s.add.graphics().setScrollFactor(f, 1).setDepth(D);
        for (const it of list) g.fillStyle(0xd8e0a0, 0.3).fillEllipse(it.x, it.y - 20, it.s ?? 400, it.v ?? 180);
        bakeGfx(g, x0 - 300, 360, x1 - x0 + 600, 240);
      } else if (k === 'house') {
        // Casinhas distantes: opacas, tingidas pela névoa e assentadas num morrinho (nada de casa no ar).
        const g = s.add.graphics().setScrollFactor(f, 1).setDepth(D + 0.09);
        for (const it of list) {
          g.fillStyle(0xc9cf9c, 1).fillEllipse(it.x, it.y + 14, 190, 46);
          s.add.image(it.x, it.y + 6, `bld_yellow_house${it.v ?? 1}`).setOrigin(0.5, 1).setScale(it.s ?? 0.45).setTint(0xb8c4c8).setScrollFactor(f, 1).setDepth(D + 0.1);
        }
        bakeGfx(g, x0 - 100, 400, x1 - x0 + 200, 120);
      } else if (k === 'tree' || k === 'dead_tree') {
        // Silhuetas opacas (nada de nuvem aparecendo através) e plantadas numa margem distante,
        // na linha do horizonte: antes ficavam semitransparentes e com o pé no ar.
        const far = f < 0.3;
        const tint = k === 'dead_tree' ? 0xa8c0b0 : far ? 0xb8d0c4 : 0x9cc0a0;
        const bank = k === 'dead_tree' ? 0x8aa898 : far ? 0x9cb8aa : 0x86aa8c;
        const g = s.add.graphics().setScrollFactor(f, 1).setDepth(D + f - 0.01);
        g.fillStyle(bank, 1).fillRect(x0, HORIZON - 10, x1 - x0, 40);
        for (let x = x0; x < x1; x += 46) g.fillEllipse(x + ((x * 7) % 23), HORIZON - 10, 90, 26);
        bakeGfx(g, x0 - 50, HORIZON - 30, x1 - x0 + 100, 64);
        for (const it of list) {
          if (k === 'tree') s.add.sprite(it.x, it.y, treeKey()).setOrigin(0.5, 1).setScale(it.s ?? 0.8).setTint(tint).setScrollFactor(f, 1).setDepth(D + f).play({ key: treeKey(), startFrame: it.v ?? 0 });
          else s.add.image(it.x, it.y, 'dead_tree').setOrigin(0.5, 1).setScale(it.s ?? 0.65).setTint(tint).setScrollFactor(f, 1).setDepth(D + f);
        }
        if (k === 'dead_tree') {
          // Névoa da lagoa: faixas em degradê suave (antes eram retângulos duros, viravam listras).
          for (let i = 0; i < 2; i++) {
            const mist = s.add.graphics().setScrollFactor(0, 1).setDepth(D + 0.4);
            const y = 400 + i * 50;
            mist.fillGradientStyle(0xd8f0e0, 0xd8f0e0, 0xd8f0e0, 0xd8f0e0, 0, 0, 0.16, 0.16).fillRect(0, y, W, 24);
            mist.fillGradientStyle(0xd8f0e0, 0xd8f0e0, 0xd8f0e0, 0xd8f0e0, 0.16, 0.16, 0, 0).fillRect(0, y + 24, W, 24);
            s.tweens.add({ targets: mist, alpha: 0.45, duration: 2600 + i * 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
          }
        }
      } else if (k === 'sail') {
        // Navios distantes no horizonte: mesma arte do navio jogável, pequena e tingida pela névoa
        // (opaca, para não parecer recorte de papel), com o casco assentado na linha d'água.
        makeShipArt(s);
        const HAZE = 0x9cbfd2;
        for (const it of list) {
          const h = it.v ?? 60;
          const base = HORIZON + 4;
          const hw = Math.round(h * 1.25);
          const parts: Phaser.GameObjects.GameObject[] = [];
          const hull = s.add.tileSprite(it.x, base, hw, 12, 'ship_hull').setOrigin(0.5, 1).setTint(HAZE);
          const keel = s.add.rectangle(it.x, base, hw + 2, 3, 0x7f9fb4).setOrigin(0.5, 1);
          parts.push(hull, keel);
          for (const [dx, k2] of [[-0.22, 0.8], [0.18, 1]] as const) {
            const mx = it.x + dx * hw;
            const mh = h * k2;
            parts.push(s.add.rectangle(mx, base - 10, 2, mh, 0x7f9fb4).setOrigin(0.5, 1));
            parts.push(s.add.image(mx, base - 10 - mh + 4, 'ship_sail').setOrigin(0.5, 0).setDisplaySize(mh * 0.62, mh * 0.7).setTint(0xd4e4ec));
          }
          for (const o of parts) (o as Phaser.GameObjects.Image).setScrollFactor(f, 1).setDepth(D);
        }
      } else if (k === 'brace') {
        makeMineBrace(s);
        for (const it of list) {
          // Escora de mina (pixel art, mesma tinta do resto) e um lampião pendurado na viga.
          s.add.image(it.x, it.y, 'mine_brace').setOrigin(0.5, 1).setScrollFactor(f, 1).setDepth(D).setTint(0x9a8a7c);
          // Sapatas de pedra nos pés dos esteios (não terminam soltos na água).
          for (const dx of [-80, 80]) s.add.ellipse(it.x + dx, it.y, 46, 18, 0x4a3a30).setStrokeStyle(3, 0x1d1a2b).setScrollFactor(f, 1).setDepth(D + 0.01);
          const ly = it.y - 372 + 30;
          s.add.image(it.x, ly, 'mine_lamp').setOrigin(0.5, 0).setScrollFactor(f, 1).setDepth(D + 0.06);
          const glow = s.add.image(it.x, ly + 40, 'aura').setTint(0xffb040).setScale(0.7).setAlpha(0.4).setScrollFactor(f, 1).setDepth(D + 0.05).setBlendMode(Phaser.BlendModes.ADD);
          s.tweens.add({ targets: glow, alpha: 0.22, duration: 900 + (Math.round(it.x) % 400), yoyo: true, repeat: -1 });
        }
      } else if (k === 'web') {
        for (const it of list) s.add.image(it.x, it.y, 'web_px').setScale(it.s ?? 2).setTint(0x9fc6cc).setAlpha(0.12).setScrollFactor(f, 1).setDepth(D);
      }
      void key;
    }
    this.cloudSpan = cloudEnd;
  }

  /** Casarão por dentro: parede, janelas com lua, relâmpagos de vez em quando e poeira no ar. */
  private hauntedBackground(): void {
    const s = this.scene;
    s.add.rectangle(0, -500, W, 500, 0x150c1e).setOrigin(0).setScrollFactor(0, 1).setDepth(DEPTH.sky);
    s.add.image(0, 0, 'haunt_bg').setOrigin(0).setScrollFactor(0, 1).setDepth(DEPTH.sky);
    // Relâmpago lá fora: as janelas clareiam por um instante.
    const flash = s.add.rectangle(0, 0, W, 420, 0xcfd8ff, 0).setOrigin(0).setScrollFactor(0, 1).setDepth(DEPTH.sky + 0.2);
    s.time.addEvent({
      delay: 7000,
      loop: true,
      callback: () => {
        if (Math.random() < 0.6) s.tweens.add({ targets: flash, fillAlpha: { from: 0.18, to: 0 }, duration: 380, yoyo: false, repeat: 1 });
      },
    });
    s.add
      .particles(0, 0, 'spark', {
        x: { min: 0, max: W },
        y: { min: 60, max: 460 },
        speedX: { min: -8, max: 8 },
        speedY: { min: -6, max: 6 },
        lifespan: 5000,
        scale: { start: 0.12, end: 0 },
        alpha: { start: 0.5, end: 0 },
        tint: [0xb9a6ff, 0xfff1a8],
        frequency: 260,
      })
      .setScrollFactor(0, 1)
      .setDepth(DEPTH.clouds);
  }

  /** Breu sob o casarão, com névoa lilás subindo (cair aqui = cair no vazio). */
  private hauntedVoid(): void {
    const s = this.scene;
    s.add.rectangle(0, 540, W, 600, 0x07040c).setOrigin(0).setScrollFactor(0, 1).setDepth(DEPTH.water);
    s.add
      .particles(0, 0, 'vsmoke_0', {
        x: { min: -40, max: W },
        y: { min: 560, max: 640 },
        speedX: { min: 4, max: 14 },
        speedY: { min: -10, max: -4 },
        lifespan: 6000,
        scale: { start: 0.8, end: 1.6 },
        alpha: { start: 0.35, end: 0 },
        tint: 0x8a6ad0,
        frequency: 380,
      })
      .setScrollFactor(0, 1)
      .setDepth(DEPTH.waterRocks);
  }

  /** Vulcão: céu vermelho, vulcões ao fundo, brasas subindo e cinzas caindo. */
  private volcanoBackground(): void {
    const s = this.scene;
    s.add.rectangle(0, -500, W, 500, 0x1a0b14).setOrigin(0).setScrollFactor(0, 1).setDepth(DEPTH.sky);
    s.add.image(0, 0, 'volcano_bg').setOrigin(0).setScrollFactor(0, 1).setDepth(DEPTH.sky);
    // Fumaça em pixel art saindo das crateras, levada pelo vento.
    const craters = (s.registry.get('volcanoCraters') as Array<[number, number]>) ?? [];
    craters.forEach(([cx, cy], i) => {
      for (const [key, freq, scale] of [['vsmoke_0', 1500, 1], ['vsmoke_1', 900, 1], ['vsmoke_2', 700, 1]] as const) {
        s.add
          .particles(cx, cy - (i ? 26 : 16), key, {
            speedY: { min: -26, max: -14 },
            speedX: { min: 4, max: 14 },
            accelerationX: 3,
            lifespan: i ? 9000 : 6000,
            scale: { start: scale * (i ? 1 : 0.67), end: scale * (i ? 2 : 1.33) },
            alpha: { start: 0.9, end: 0 },
            frequency: freq * (i ? 1.3 : 1.8),
            x: { min: -8, max: 8 },
          })
          .setScrollFactor(0, 1)
          .setDepth(DEPTH.sky + 0.5);
      }
    });
    s.add
      .particles(0, 0, 'spark', {
        x: { min: 0, max: W },
        y: 520,
        speedY: { min: -120, max: -60 },
        speedX: { min: -20, max: 30 },
        lifespan: 4500,
        scale: { start: 0.3, end: 0 },
        tint: [0xffb347, 0xff6a1a, 0xffe066],
        frequency: 90,
      })
      .setScrollFactor(0, 1)
      .setDepth(DEPTH.clouds);
    s.add
      .particles(0, 0, 'ash_px', {
        x: { min: -100, max: W },
        y: -10,
        speedY: { min: 30, max: 60 },
        speedX: { min: 20, max: 60 },
        rotate: { start: 0, end: 360 },
        lifespan: 9000,
        tint: [0x5a4a48, 0x7a6a66, 0x3a2e2e],
        alpha: 0.8,
        frequency: 260,
      })
      .setScrollFactor(0, 1)
      .setDepth(DEPTH.clouds);
  }

  private skyBackground(high: boolean): void {
    const s = this.scene;
    const ember = !!this.def.ember;
    s.add.rectangle(0, -500, W, 500, ember ? 0xc8503a : high ? 0x7fd3ff : 0x59e3b5).setOrigin(0).setScrollFactor(0, 1).setDepth(DEPTH.sky);
    const bg = s.add.image(0, 0, high ? 'sky_high' : 'sky').setOrigin(0).setDisplaySize(W, H).setScrollFactor(0, 1).setDepth(DEPTH.sky);
    if (ember) {
      // Céu de Brasa: o céu inteiro em brasa, com fagulhas subindo.
      bg.setTint(0xff9a7a, 0xff9a7a, 0xffc08a, 0xffc08a);
      // Degradê de brasa por cima do céu: vermelho no alto, laranja perto das nuvens.
      s.add.graphics().setScrollFactor(0, 1).setDepth(DEPTH.sky + 0.1).fillGradientStyle(0xb8281a, 0xb8281a, 0xff8a3a, 0xff8a3a, 0.62, 0.62, 0.45, 0.45).fillRect(0, -500, W, 1300);
      s.add
        .particles(0, 0, 'spark', {
          x: { min: 0, max: W },
          y: { min: 500, max: 720 },
          speedY: { min: -80, max: -40 },
          speedX: { min: -10, max: 20 },
          lifespan: 5000,
          scale: { start: 0.3, end: 0 },
          tint: [0xffe066, 0xff7a1a, 0xff4a2a],
          alpha: { start: 0.9, end: 0 },
          frequency: 140,
        })
        .setScrollFactor(0, 1)
        .setDepth(DEPTH.clouds + 0.2);
    }

    if (!ember && !high) {
      // Horizonte claro (antes o céu escurecia perto do chão e as silhuetas ficavam quase pretas)
      // e a cor de cada mundo: dourado na Pradaria, verde no Bosque, oliva na Lagoa, azul na Maré.
      const tiles = this.def.tiles ?? 'tilemap';
      const look =
        tiles === 'tiles_prairie' ? { top: 0xfff0c8, haze: 0xffe7a8 }
        : tiles === 'tiles_forest' ? { top: 0xd8f4d0, haze: 0xd4f0b8 }
        : tiles === 'tiles_swamp' ? { top: 0xd8e4c0, haze: 0xd8e0b0 }
        : { top: 0xffffff, haze: 0xcff4f4 };
      void look.top;
      s.add
        .graphics()
        .setScrollFactor(0, 1)
        .setDepth(DEPTH.sky + 0.2)
        .fillGradientStyle(look.haze, look.haze, look.haze, look.haze, 0, 0, 0.85, 0.85)
        .fillRect(0, 170, W, FLOOR_Y - 140)
        .fillStyle(look.haze, 0.85)
        .fillRect(0, FLOOR_Y + 30, W, H);
    }

    // Nuvens: vêm do fundo da fase (areaBackdrop), para o editor poder mexer nelas.

    if (high) this.sanctuary();

    // Vento: rajadas finas (e folhas, perto do mar).
    s.add
      .particles(0, 0, 'streak', {
        x: { min: -120, max: W - 200 },
        y: { min: 40, max: 400 },
        speedX: { min: 650, max: 950 },
        lifespan: 900,
        alpha: { start: 0.55, end: 0 },
        scaleX: { min: 0.6, max: 1.4 },
        frequency: high ? 160 : 240,
        quantity: 1,
      })
      .setScrollFactor(0, 1)
      .setDepth(DEPTH.clouds);
    if (!high) {
      s.add
        .particles(0, 0, 'leaf', {
          x: { min: -60, max: W / 2 },
          y: { min: 200, max: 470 },
          speedX: { min: 140, max: 260 },
          speedY: { min: -40, max: 30 },
          rotate: { start: 0, end: 540 },
          lifespan: 6500,
          gravityY: 8,
          frequency: 700,
          quantity: 1,
        })
        .setScrollFactor(0, 1)
        .setDepth(DEPTH.deco);
    }
  }

  /** Ao longe: o santuário flutuante do Xamã (ilhas em pixel art, tingidas pela distância, em parallax). */
  private sanctuary(): void {
    const s = this.scene;
    // No Céu de Brasa, ilhas de rocha em brasa; o palácio lilás fica só no Reino das Asas.
    const ember = !!this.def.ember;
    if (ember) makeEmberIsle(s);
    else makeSanctuary(s);
    const rng = new Phaser.Math.RandomDataGenerator(['sanctuary']);
    for (let x = 80; x < W + this.width * 0.15; x += rng.between(380, 560)) {
      const y = rng.between(150, 250);
      const sc = rng.realInRange(0.55, 0.85);
      const img = s.add.image(x, y, ember ? 'ember_isle' : 'sanctuary_isle').setScale(sc).setScrollFactor(0.15, 1).setDepth(DEPTH.sky + 0.5);
      // Mais longe = mais claro (névoa), mas opaco: sem recorte translúcido.
      img.setTint(ember ? (sc < 0.7 ? 0xe8a890 : 0xffc0a8) : sc < 0.7 ? 0xd8cff2 : 0xece6ff).setFlipX(rng.frac() < 0.5);
      s.tweens.add({ targets: img, y: y - 6, duration: rng.between(2600, 3600), yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
  }

  /** Caverna: fundo escuro com estalactites, brilhos piscando e gotas caindo. */
  private caveBackground(): void {
    const s = this.scene;
    // Minas em ocre (rocha de minério, veios dourados); a gruta das teias fica no azul úmido.
    const mine = this.def.tiles === 'tiles_mine';
    s.add.rectangle(0, -500, W, 500, mine ? 0x24170e : 0x0b1d24).setOrigin(0).setScrollFactor(0, 1).setDepth(DEPTH.sky);
    const bg = s.add.image(0, 0, 'cave_bg').setOrigin(0).setScrollFactor(0, 1).setDepth(DEPTH.sky);
    if (mine) {
      bg.setTint(0xe0a070, 0xe0a070, 0xb07850, 0xb07850);
      // Véu ocre por cima da gruta: a mina é de terra e minério, não de pedra molhada.
      s.add.graphics().setScrollFactor(0, 1).setDepth(DEPTH.sky + 0.1).fillGradientStyle(0x5a3a1c, 0x5a3a1c, 0x3a2614, 0x3a2614, 0.7, 0.7, 0.8, 0.8).fillRect(0, -500, W, 1300);
    }
    // Pilares distantes em parallax, com largura e espaçamento variados.
    const rng = new Phaser.Math.RandomDataGenerator([mine ? `skullshift-mine-${this.def.id}` : 'skullshift-cave']);
    for (let x = 0; x < W + (this.width - W) * 0.4; x += rng.between(mine ? 160 : 240, mine ? 460 : 380)) {
      const w = rng.between(mine ? 50 : 70, mine ? 170 : 130);
      const g = s.add.graphics().setScrollFactor(0.4, 1).setDepth(DEPTH.clouds);
      const h = rng.between(260, 380);
      g.fillStyle(mine ? 0x4a2f1c : 0x16343d, 1).fillRoundedRect(x, -40, w, h, 30);
      g.fillStyle(mine ? 0x5c3b22 : 0x1b3e48, 1).fillRoundedRect(x + 10, -40, w - 30, rng.between(200, 300), 24);
      if (mine) {
        // Veios de ouro: traços finos, foscos (não brilham como moeda).
        g.lineStyle(3, 0xb88a3a, 0.7);
        for (let v = 0; v < 2; v++) {
          const vy = rng.between(40, h - 80);
          const vx = x + rng.between(8, Math.max(10, w - 30));
          g.lineBetween(vx, vy, vx + rng.between(10, 22), vy + rng.between(14, 30));
        }
      }
    }
    // Brilhos (como cristais/vagalumes) piscando.
    s.add
      .particles(0, 0, 'spark', {
        x: { min: 0, max: W },
        y: { min: 20, max: 420 },
        scale: { start: 0.25, end: 0 },
        alpha: { start: 1, end: 0 },
        lifespan: 1600,
        frequency: 140,
        tint: [0xdffcff, 0xbfe9ff, 0xfff7dc],
      })
      .setScrollFactor(0, 1)
      .setDepth(DEPTH.clouds);
    // Gotas pingando do teto.
    s.add
      .particles(0, 0, 'drop', {
        x: { min: 0, max: W },
        y: 0,
        speedY: { min: 300, max: 420 },
        gravityY: 600,
        lifespan: 1100,
        alpha: { start: 0.8, end: 0.4 },
        frequency: 260,
      })
      .setScrollFactor(0, 1)
      .setDepth(DEPTH.clouds);
  }

  private water(theme: Theme): void {
    const s = this.scene;
    const dark = theme === 'cave';
    const lava = theme === 'volcano';
    const swamp = !!this.def.swamp;
    // Cada mundo com a sua água: rio esverdeado no Bosque, rio de margem na Pradaria, abismo
    // escuro nas Minas (os vãos não viram lago), e o mar azul só na Maré.
    const tiles = this.def.tiles ?? 'tilemap';
    const abyss = dark && tiles === 'tiles_mine';
    const forest = !dark && !lava && !swamp && tiles === 'tiles_forest';
    const prairie = !dark && !lava && !swamp && tiles === 'tiles_prairie';
    const body = lava ? 0xe8501f : swamp ? 0x3a6a4a : abyss ? 0x15131c : dark ? 0x1d5d6b : forest ? 0x2f8f86 : prairie ? 0x3c8fd0 : 0x39b5fd;
    // Tudo o que é criado aqui com rolagem só no Y é "água" e sobe/desce com a maré.
    const before = new Set(s.children.list);
    const edge = lava ? 0xffd36b : swamp ? 0x8ac89a : abyss ? 0x3a3448 : dark ? 0x5fa9b5 : forest ? 0x9ae0c0 : prairie ? 0xb8e0ff : 0x8fd9ff;
    s.add.rectangle(0, WATER_Y, W, H - WATER_Y + 200, body).setOrigin(0).setScrollFactor(0, 1).setDepth(DEPTH.water);
    if (lava) s.add.rectangle(0, WATER_Y + 40, W, H, 0xb8321a).setOrigin(0).setScrollFactor(0, 1).setDepth(DEPTH.water).setAlpha(0.9);
    s.add.rectangle(0, WATER_Y, W, 4, edge).setOrigin(0).setScrollFactor(0, 1).setDepth(DEPTH.water);
    // Camada translúcida NA FRENTE dos personagens: o que está abaixo da linha parece submerso.
    s.add
      .rectangle(0, WATER_Y + 14, W, H, body)
      .setOrigin(0)
      .setScrollFactor(0, 1)
      .setDepth(DEPTH.fighters + 0.5)
      .setAlpha(lava ? 0 : 0.38);
    s.add.rectangle(0, WATER_Y + 12, W, 3, edge).setOrigin(0).setScrollFactor(0, 1).setDepth(DEPTH.fighters + 0.5).setAlpha(0.7);
    this.waves = [
      s.add.tileSprite(0, WATER_Y + 8, W, 260, 'waves').setOrigin(0).setScrollFactor(0, 1).setDepth(DEPTH.water).setAlpha(dark ? 0.3 : 0.55),
      s.add.tileSprite(0, WATER_Y + 30, W, 240, 'waves').setOrigin(0).setScrollFactor(0, 1).setDepth(DEPTH.water).setAlpha(dark ? 0.18 : 0.3).setTileScale(1.6, 1.3),
    ];
    this.waveAlpha = dark ? [0.3, 0.18] : [0.6, 0.38];
    if (!lava) {
      // Profundidade em degradê, espuma ondulada na superfície e brilhos de sol piscando.
      s.add.image(0, WATER_Y, 'water_grad').setOrigin(0).setDisplaySize(W, 300).setScrollFactor(0, 1).setDepth(DEPTH.water).setAlpha(abyss ? 0.15 : dark ? 0.6 : 1).setTint(forest ? 0x9ae0c0 : 0xffffff);
      this.waterTops = [
        s.add.tileSprite(0, WATER_Y - 12, W, 28, 'water_top').setOrigin(0).setScrollFactor(0, 1).setDepth(DEPTH.water).setTint(edge).setAlpha(0.9),
        s.add.tileSprite(0, WATER_Y + 2, W, 28, 'water_top').setOrigin(0).setScrollFactor(0, 1).setDepth(DEPTH.fighters + 0.52).setAlpha(dark || swamp ? 0.5 : 0.85).setTint(dark || swamp ? edge : 0xffffff),
      ];
      const glints = abyss ? 0 : dark ? 8 : 16;
      for (let i = 0; i < glints; i++) {
        const gl = s.add
          .rectangle(Phaser.Math.Between(0, W), WATER_Y + Phaser.Math.Between(26, 170), Phaser.Math.Between(8, 22), 3, 0xffffff)
          .setScrollFactor(0, 1)
          .setDepth(DEPTH.water)
          .setAlpha(0);
        s.tweens.add({
          targets: gl,
          alpha: dark || swamp ? 0.35 : 0.75,
          scaleX: 1.6,
          duration: Phaser.Math.Between(500, 900),
          delay: Phaser.Math.Between(0, 3000),
          yoyo: true,
          repeat: -1,
          repeatDelay: Phaser.Math.Between(600, 2600),
          onRepeat: () => (gl.x = Phaser.Math.Between(0, W)),
        });
      }
    }
    if (lava) {
      this.waves.forEach((w) => w.destroy());
      // Lava viva: corpo com veios de casca escura que correm devagar e uma crista clara
      // ondulando na superfície; bolhas crescem e estouram em pixel art.
      // O corpo da lava fica NA FRENTE do que afunda: opaco, nada de terra aparecendo por baixo.
      this.lavaBody = s.add.tileSprite(0, WATER_Y + 12, W, H - WATER_Y + 200, 'lava_body').setOrigin(0).setScrollFactor(0, 1).setDepth(DEPTH.fighters + 0.5);
      this.lavaTop = [
        s.add.tileSprite(0, WATER_Y - 10, W, 32, 'lava_top').setOrigin(0).setScrollFactor(0, 1).setDepth(DEPTH.water).setTint(0xffb08a),
        s.add.tileSprite(0, WATER_Y - 6, W, 32, 'lava_top').setOrigin(0).setScrollFactor(0, 1).setDepth(DEPTH.water),
      ];
      this.waves = [];
      // Maré de lava: crista de lava na frente do cenário (a lava subindo fica bem visível).
      if (this.def.sea?.tide) {
        this.lavaTop.push(s.add.tileSprite(0, WATER_Y - 14, W, 32, 'lava_top').setOrigin(0).setScrollFactor(0, 1).setDepth(DEPTH.fighters + 0.55));
      }
      this.trackWater(before);
      s.time.addEvent({
        delay: 140,
        loop: true,
        callback: () => {
          const b = s.add
            .sprite(Phaser.Math.Between(0, W), this.waterY + Phaser.Math.Between(0, 60), 'lava_bubble', 0)
            .setOrigin(0.5, 1)
            .setScrollFactor(0, 1)
            .setDepth(DEPTH.water);
          b.play('lava_bubble');
          b.once('animationcomplete', () => b.destroy());
        },
      });
      return;
    }
    // Fases com maré: crista de ondas na frente do cenário (a água subindo fica bem visível).
    if (this.def.sea?.tide) {
      const crest = lava
        ? s.add.tileSprite(0, WATER_Y - 14, W, 32, 'lava_top').setOrigin(0).setScrollFactor(0, 1).setDepth(DEPTH.fighters + 0.55)
        : s.add.tileSprite(0, WATER_Y - 6, W, 22, 'waves').setOrigin(0).setScrollFactor(0, 1).setDepth(DEPTH.fighters + 0.55).setAlpha(0.75);
      if (!lava) s.add.rectangle(0, WATER_Y - 2, W, 4, 0xe8f8ff).setOrigin(0).setScrollFactor(0, 1).setDepth(DEPTH.fighters + 0.56).setAlpha(0.85);
      s.add.rectangle(0, WATER_Y + 2, W, H, body).setOrigin(0).setScrollFactor(0, 1).setDepth(DEPTH.fighters + 0.54).setAlpha(0.32);
      this.crest = crest;
    }
    this.trackWater(before);
    const rr = new Phaser.Math.RandomDataGenerator(['skullshift-rocks']);
    for (let x = 300; x < this.width; x += rr.between(300, 560)) {
      const k = waterRock(rr.between(1, 4));
      s.add
        .sprite(x, rr.between(WATER_Y + 60, H - 30), k)
        .setDepth(DEPTH.waterRocks)
        .setScale(rr.realInRange(1.1, 1.5))
        .setTint(dark ? 0x8fb4bd : 0xffffff)
        .play({ key: k, startFrame: rr.between(0, 15) });
    }
  }

  /** Guarda as camadas de água criadas desde `before` (para a maré mover). */
  private trackWater(before: Set<Phaser.GameObjects.GameObject>): void {
    for (const o of this.scene.children.list) {
      if (before.has(o) || !o.active) continue;
      const t = o as unknown as Phaser.GameObjects.Components.Transform;
      if (typeof t.y === 'number' && !this.waterLayers.some((l) => l.o === t)) this.waterLayers.push({ o: t, y: t.y });
    }
  }

  /** Céu: mar de nuvens embaixo (cair nele = cair no vazio). */
  private cloudSea(): void {
    const s = this.scene;
    for (const [sf, y, alpha, depth] of [
      [0.5, 560, 0.55, DEPTH.water],
      [1, 610, 0.7, DEPTH.waterRocks],
    ] as const) {
      for (let x = -300, i = 0; x < (sf === 1 ? this.width : W + this.width * 0.5) + 300; x += 260, i++) {
        const img = s.add
          .image(x, y + (i % 3) * 14, `cloud_0${(i % 8) + 1}`)
          .setOrigin(0, 0.5)
          .setScale(sf === 1 ? 0.9 : 0.7)
          .setAlpha(alpha)
          .setScrollFactor(sf, 1)
          .setDepth(depth);
        if (this.def.ember) img.setTint(0xff9a6a);
        this.clouds.push({ img, speed: sf === 1 ? 0 : 6 });
      }
    }
  }

  // ---------- terreno ----------

  private buildTerrain(): void {
    const s = this.scene;
    const COLS = 9;
    const key = this.def.tiles;
    // Junta plataformas contíguas de mesma altura para desenhar.
    const merged: Segment[] = [];
    for (const seg of this.segments) {
      const last = merged[merged.length - 1];
      if (last && last[0] + last[1] === seg[0] && (last[2] ?? 0) === (seg[2] ?? 0)) last[1] += seg[1];
      else merged.push([seg[0], seg[1], seg[2] ?? 0]);
    }
    for (const [start, n, hh] of merged) {
      const h = hh ?? 0;
      const gy = GRASS_Y - h * TILE;
      if (this.theme === 'sky') {
        this.enchantedCloud(start, n, topOf(h), 548);
        this.addSolid(start, n, h);
        continue;
      }
      if (this.theme === 'haunted') {
        // Casarão: tábuas por cima e tijolos até a base, com contorno escuro nas pontas.
        for (let i = 0; i < n; i++) {
          const x = (start + i) * TILE;
          s.add.image(x, gy + 40, 'hfloor_top').setOrigin(0).setDepth(DEPTH.terrain);
          for (let r = 1; r <= h + 1; r++) s.add.image(x, gy + 40 + r * TILE, 'hfloor_body').setOrigin(0).setDepth(DEPTH.terrain);
        }
        const g = s.add.graphics().setDepth(DEPTH.terrain);
        g.fillStyle(0x1d1a2b).fillRect(start * TILE - 4, gy + 36, 4, (h + 2) * TILE + 8);
        g.fillStyle(0x1d1a2b).fillRect((start + n) * TILE, gy + 36, 4, (h + 2) * TILE + 8);
        g.fillStyle(0x1d1a2b).fillRect(start * TILE - 4, gy + 36, n * TILE + 8, 4);
        this.addSolid(start, n, h);
        continue;
      }
      if (this.hasWater && !this.collapsible) {
        for (let i = 0; i < n; i++) {
          const foam = s.add
            .sprite((start + i) * TILE + TILE / 2, GRASS_Y + TILE + 28, 'water_foam')
            .setDepth(DEPTH.waterRocks)
            .setTint(this.theme === 'cave' ? 0x9fc6cc : this.isLava ? 0xff8c3a : 0xffffff)
            .play({ key: 'water_foam', startFrame: (start + i) % 16 });
          this.reg(start + i, foam);
        }
      }
      if (key === 'tiles_ship') {
        // Navio: convés de tábuas e costado em fiadas (antes era o tileset de grama recolorido,
        // com tufos de capim, e parecia um barranco).
        this.shipSegment(start, n, h);
        this.addSolid(start, n, h);
        continue;
      }
      for (let i = 0; i < n; i++) {
        const col = n === 1 ? 8 : i === 0 ? 5 : i === n - 1 ? 7 : 6;
        const x = (start + i) * TILE;
        this.reg(start + i, s.add.image(x, gy, key, 3 * COLS + col).setOrigin(0).setDepth(DEPTH.terrain).setTint(this.rockTint));
        // Rocha até a base (a última fileira tem a borda com espuma).
        if (h === 0) {
          this.reg(start + i, s.add.image(x, gy + TILE, key, 5 * COLS + col).setOrigin(0).setDepth(DEPTH.terrain).setTint(this.rockTint));
          continue;
        }
        // Bloco alto: um paredão só, sem a emenda (borda de baixo + topo claro) que aparecia
        // entre um tile de rocha e outro. Pontas dos pilares logo abaixo da grama, miolo de rocha
        // repetido e, por fim, a base com espuma (a mesma do tile da última fileira).
        const f = cliffFrames(s, key, col);
        const y0 = gy + TILE;
        const t = this.rockTint;
        this.reg(start + i, s.add.image(x, y0, key, f.cap).setOrigin(0).setDepth(DEPTH.terrain).setTint(t));
        this.reg(start + i, s.add.tileSprite(x, y0 + CLIFF_CAP, TILE, h * TILE, key, f.body).setOrigin(0).setDepth(DEPTH.terrain).setTint(t));
        this.reg(start + i, s.add.image(x, y0 + CLIFF_CAP + h * TILE, key, f.base).setOrigin(0).setDepth(DEPTH.terrain).setTint(t));
      }
      if (this.theme === 'shore') {
        for (let t = start + 0.9; t < start + n - 0.4; t += 2.45) {
          s.add
            .sprite(t * TILE, gy + 44, 'bush')
            .setScale(0.42)
            .setDepth(DEPTH.deco)
            .play({ key: 'bush', startFrame: Math.floor(t) % 8 });
        }
      }
      this.addSolid(start, n, h);
    }

    // Plataformas flutuantes (só seguram por cima).
    for (const [start, n, hh] of this.floats) {
      const h = hh ?? 0;
      const top = topOf(h);
      if (this.theme === 'sky') this.enchantedCloud(start, n, top, top + 30);
      else if (this.theme === 'haunted') {
        for (let i = 0; i < n; i++) s.add.image((start + i) * TILE, top - 2, 'hplank').setOrigin(0).setDepth(DEPTH.terrain);
      } else if (key === 'tiles_ship') {
        // Verga / tábua do navio (antes um torrão de terra com grama no ar).
        makeShipArt(s);
        s.add.tileSprite(start * TILE, top - 8, n * TILE, 16, 'ship_beam').setOrigin(0).setDepth(DEPTH.terrain);
        s.add.graphics().setDepth(DEPTH.terrain).fillStyle(INK_C, 1).fillRect(start * TILE - 2, top - 10, n * TILE + 4, 2).fillRect(start * TILE - 2, top + 8, n * TILE + 4, 2).fillRect(start * TILE - 2, top - 10, 2, 20).fillRect((start + n) * TILE, top - 10, 2, 20);
        this.shipRigging(start, n, top);
      } else {
        // Tablado de madeira com esteios até o chão (nada de torrão de terra flutuando).
        for (const o of this.woodFloat(start, n, top)) this.reg(Math.min(start + n - 1, Math.max(start, Math.floor(o.x / TILE))), o);
      }
      this.addFloatZone(start, n, h);
    }

    // Porta das fases de chave: a própria casa de saída é desenhada pelo puzzle.
    const pz = this.def.puzzle?.door;
    const signs: Array<[number, string]> = [];
    // A casa de saída das fases de chave é desenhada depois (pelo puzzle), mas já ocupa o lugar.
    if (pz) {
      const dx = this.tileX(pz[0], pz[1]);
      this.blds.push([dx - 140, dx + 140]);
    }
    this.def.screens.forEach((sc, i) => {
      for (const [tile, kind] of sc.deco ?? []) {
        if (pz && (kind === 'house' || kind === 'hut') && pz[0] === i && Math.abs(pz[1] - tile) < 5) continue;
        const x = this.tileX(i, tile);
        this.addDeco(x, kind, tile, this.groundY(x) ?? FLOOR_Y);
      }
      // Prédios extras do reino (quartel, arquearia, mosteiro, castelo...) em algumas fases:
      // vão no trecho de chão mais largo do cenário, se couberem.
      for (const [scr, kind] of EXTRA_BUILDINGS[this.def.id] ?? []) {
        if (scr !== i) continue;
        const need = ({ castle: 6, barracks: 6, house: 5, hut: 5, archery: 4, monastery: 4, tower: 3 } as Record<string, number>)[kind] ?? 4;
        const spot = this.segments
          .filter(([a, n]) => Math.floor(a / 20) === i && n >= need)
          .sort((p, q) => q[1] - p[1])[0];
        if (!spot) continue;
        const [a, n, h] = spot;
        const taken = new Set((sc.deco ?? []).map(([t]) => t));
        // Longe da placa e das outras decorações: ponta direita ou esquerda do trecho.
        const right = a - i * 20 + n - need / 2 - 0.5;
        const left = a - i * 20 + need / 2 - 0.5;
        const tile = [...taken].some((t) => Math.abs(t - right) < 3) || (sc.sign && Math.abs(sc.sign[0] - right) < 3) ? left : right;
        this.addDeco(this.tileX(i, tile), kind, tile | 0, FLOOR_Y - (h ?? 0) * TILE);
      }
      if (sc.sign) signs.push([this.tileX(i, sc.sign[0]), sc.sign[1]]);
    });
    // Placas por último, já sabendo onde ficam os prédios (para não tampar portas).
    for (const [x, text] of signs) this.addSign(x, this.groundY(x) ?? FLOOR_Y, text);

    // Fase comum com uma casa no fim: ela é a saída (entra-se nela em vez de ir até a nuvem).
    const d = this.def;
    const plain = !d.puzzle && !d.boss && !d.haunt && !d.shmup && !d.chase && !d.village && !d.dungeon && !d.finale && !d.mausoleum && !d.sea && !d.undersea;
    const last = this.houses[this.houses.length - 1];
    if (plain && last && last.x > this.width - W * 0.6) last.exit = true;

    // Marcos de chegada nas duas pontas.
    for (const x of [TILE / 2 + 8, this.width - TILE / 2 - 8]) {
      const y = this.groundY(x) ?? FLOOR_Y;
      this.addDeco(x - 22, 'skull_spike', 0, y);
      this.addDeco(x + 22, 'skull_spike', 0, y);
    }
  }

  /** Bloco maciço: o topo é o chão e os lados são paredes. */
  private addSolid(start: number, n: number, h: number): void {
    const top = topOf(h);
    const w = n * TILE;
    const zh = 600 - top;
    const zone = this.scene.add.zone(start * TILE + w / 2, top + zh / 2, w, zh);
    this.scene.physics.add.existing(zone, true);
    this.ground.add(zone);
    this.solidZones.push(zone);
  }

  private addFloatZone(start: number, n: number, h: number): void {
    const top = topOf(h);
    const w = n * TILE;
    const zone = this.scene.add.zone(start * TILE + w / 2, top + 7, w, 14);
    this.scene.physics.add.existing(zone, true);
    const body = zone.body as Phaser.Physics.Arcade.StaticBody;
    body.checkCollision.down = false;
    body.checkCollision.left = false;
    body.checkCollision.right = false;
    this.ground.add(zone);
    this.solidZones.push(zone);
  }

  /** Guarda uma peça do desenho na sua coluna (para desabar junto). */
  private reg(col: number, o: Phaser.GameObjects.Image | Phaser.GameObjects.Sprite | Phaser.GameObjects.TileSprite): void {
    if (!this.collapsible) return;
    const list = this.colObjs.get(col) ?? [];
    list.push(o);
    this.colObjs.set(col, list);
    this.home.set(o, [o.x, o.y]);
  }

  /** As colunas até `col` (exclusive) começam a tremer: aviso de que vão cair. */
  shakeTo(col: number): void {
    for (let c = this.shakingBefore; c < col; c++) {
      for (const o of this.colObjs.get(c) ?? []) {
        const [hx] = this.home.get(o)!;
        this.scene.tweens.add({ targets: o, x: { from: hx - 2, to: hx + 2 }, duration: 55, yoyo: true, repeat: -1 });
      }
    }
    this.shakingBefore = Math.max(this.shakingBefore, col);
  }

  /**
   * As colunas até `col` (exclusive) desabam: as peças caem girando na lava e a colisão some.
   * Devolve o x central das colunas que caíram agora (para poeira e pedrinhas).
   */
  collapseTo(col: number): number[] {
    const fallen: number[] = [];
    for (let c = this.collapsedBefore; c < col; c++) {
      const objs = this.colObjs.get(c) ?? [];
      if (objs.length) fallen.push(c * TILE + TILE / 2);
      objs.forEach((o, k) => {
        this.scene.tweens.killTweensOf(o);
        this.scene.tweens.add({
          targets: o,
          y: o.y + 420,
          angle: Phaser.Math.Between(-35, 35),
          alpha: 0,
          duration: 900 + k * 40,
          ease: 'Quad.easeIn',
          onComplete: () => o.setVisible(false),
        });
      });
    }
    if (col > this.collapsedBefore) {
      this.collapsedBefore = col;
      this.shakingBefore = Math.max(this.shakingBefore, col);
      this.rebuildSolids();
    }
    return fallen;
  }

  /** Renascimento: tudo a partir da coluna `col` volta ao lugar (o resto continua caído). */
  restoreFrom(col: number): void {
    for (const [c, objs] of this.colObjs) {
      if (c < col) continue;
      for (const o of objs) {
        this.scene.tweens.killTweensOf(o);
        const [hx, hy] = this.home.get(o)!;
        o.setPosition(hx, hy).setAngle(0).setAlpha(1).setVisible(true);
      }
    }
    this.collapsedBefore = Math.min(this.collapsedBefore, col);
    this.shakingBefore = this.collapsedBefore;
    this.rebuildSolids();
  }

  /** Recria a colisão do chão só nas colunas que ainda estão de pé. */
  private rebuildSolids(): void {
    for (const z of this.solidZones) z.destroy();
    this.solidZones = [];
    const clip = (list: Segment[]) =>
      list
        .map(([a, n, h]) => {
          const a2 = Math.max(a, this.collapsedBefore);
          return [a2, a + n - a2, h ?? 0] as Segment;
        })
        .filter(([, n]) => n > 0);
    // Junta pedaços vizinhos de mesma altura (evita "degraus" invisíveis entre colisões).
    const merge = (list: Segment[]) =>
      list.reduce<Segment[]>((acc, seg) => {
        const last = acc[acc.length - 1];
        if (last && last[0] + last[1] === seg[0] && (last[2] ?? 0) === (seg[2] ?? 0)) last[1] += seg[1];
        else acc.push([...seg] as Segment);
        return acc;
      }, []);
    const segs = merge(clip(this.origSegments));
    const fls = clip(this.origFloats);
    this.segments.splice(0, this.segments.length, ...segs);
    this.floats.splice(0, this.floats.length, ...fls);
    for (const [a, n, h] of segs) this.addSolid(a, n, h ?? 0);
    for (const [a, n, h] of fls) this.addFloatZone(a, n, h ?? 0);
  }

  /**
   * Nuvem encantada pelo Xamã (fase do céu): a única que aguenta peso. Lilás, com borda de
   * magia, runas que pulsam e faíscas subindo, bem diferente das nuvens brancas de enfeite.
   */
  private enchantedCloud(start: number, n: number, top: number, bottom: number): void {
    const s = this.scene;
    // Nuvem jogável no estilo do pacote: contorno escuro, pufes por cima, sombra em faixas por
    // baixo. No Céu de Brasa, em tons de salmão e brasa; no Reino das Asas, lilás.
    const pal = this.def.ember
      ? { light: 0xfff0e4, base: 0xffc8a8, shade: 0xf0906a, deep: 0xc0503a, spark: [0xffd0a0, 0xff8a4a, 0xfff7dc] }
      : { light: 0xffffff, base: 0xece2ff, shade: 0xc4b2f2, deep: 0x8f78d8, spark: [0xd9b3ff, 0xfff7dc, 0xb27cff] };
    const name = this.def.ember ? 'ember' : 'lilac';
    makeCloudFloor(s, name, pal);
    const x0 = start * TILE;
    const w = n * TILE;
    const hgt = bottom - top;
    // Peças de pixel (topo com pufes, miolo repetido, base recortada) por coluna; o meio repete.
    const mid = Math.max(0, hgt - 30);
    const cols: Array<[number, number, number]> = n === 1 ? [[3, x0, TILE]] : [[0, x0, TILE], [1, x0 + TILE, (n - 2) * TILE], [2, x0 + w - TILE, TILE]];
    for (const [c, x, cw] of cols) {
      if (cw <= 0) continue;
      s.add.tileSprite(x, top - 20, cw, 32, `ecloud_${name}_t${c}`).setOrigin(0).setDepth(DEPTH.terrain);
      if (mid > 0) s.add.tileSprite(x, top + 12, cw, mid, `ecloud_${name}_m${c}`).setOrigin(0).setDepth(DEPTH.terrain);
      s.add.tileSprite(x, top + 12 + mid, cw, 32, `ecloud_${name}_b${c}`).setOrigin(0).setDepth(DEPTH.terrain);
    }
    // Faíscas mágicas subindo do topo (pausam fora da tela).
    const sparks = s.add
      .particles(0, 0, 'spark', {
        x: { min: x0 + 8, max: x0 + w - 8 },
        y: top - 4,
        speedY: { min: -40, max: -20 },
        lifespan: 1200,
        scale: { start: 0.2, end: 0 },
        alpha: { start: 0.8, end: 0 },
        tint: pal.spark,
        frequency: Math.max(160, 1200 / n),
      })
      .setDepth(DEPTH.deco);
    cullArea(sparks, x0, top - 60, w, 70);
  }

  /** Cristal mágico flutuando (decoração do céu, no lugar de árvores). */
  private crystal(x: number, ground: number): void {
    const s = this.scene;
    const g = s.add.graphics().setDepth(DEPTH.deco);
    g.fillStyle(0xb27cff, 0.25).fillCircle(0, 0, 26);
    g.fillStyle(0x1d1a2b, 1).fillPoints([{ x: 0, y: -34 }, { x: 14, y: 0 }, { x: 0, y: 30 }, { x: -14, y: 0 }], true);
    g.fillStyle(0xc58cff, 1).fillPoints([{ x: 0, y: -30 }, { x: 11, y: 0 }, { x: 0, y: 26 }, { x: -11, y: 0 }], true);
    g.fillStyle(0xf2dcff, 1).fillPoints([{ x: 0, y: -30 }, { x: 5, y: -2 }, { x: 0, y: 8 }, { x: -6, y: -2 }], true);
    g.setPosition(x, ground - 70);
    const img = bakeGfx(g, -30, -40, 60, 80);
    s.tweens.add({ targets: img, y: img.y - 12, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    s.add.ellipse(x, ground - 4, 34, 8, 0x9b6bf0, 0.35).setDepth(DEPTH.deco);
  }

  /** Placa de madeira em pixel art (poste, tábuas com veio e pregos) com a dica escrita. */
  private addSign(x: number, ground: number, text: string): void {
    const s = this.scene;
    // A ação vira o botão do controle em uso ("segure [ESPAÇO]...").
    // R4-09: "Tamanho do texto" (Ajustes) chega à placa: 14 px a 100%, 21 px a 150%. A tábua cresce junto.
    const label = noTr(s.add.text(0, 0, '', { fontFamily: BODY_FONT, color: '#fff7dc', align: 'center', lineSpacing: 2, stroke: '#3a2416', strokeThickness: 3 })).setOrigin(0.5);
    // Os segredos fogem das placas (busyRanges): essa conta usa a tábua no tamanho de base, para o segredo
    // ficar no mesmo lugar em qualquer aparelho.
    const base = this.signLabel(label, text, parseFloat(textPx(14)));
    this.signXs.push(this.signPlace(x, ground, base.w, false)[0]);
    const { w, h } = this.signLabel(label, text);
    // Versus no toque: a tábua é maior e, na ponta do cenário, saía cortada e por trás do jogador 1.
    // Vai para o vão entre os dois (só a imagem: signXs, dos segredos, fica como está).
    const left = Math.floor(x / W) * W;
    const vs = (this.scene as { mode?: string }).mode === 'versus' && inputMode() === 'touch' && x - left < w / 2 + 8;
    if (vs && this.groundY(left + 480) === ground) x = left + 480;
    else [x, ground] = this.signPlace(x, ground, w, true);
    const g = s.add.graphics();
    this.signBoard(g, label, w, h);
    s.add.container(x, ground, [g, label]).setDepth(DEPTH.deco);
    this.signs.push({ g, label, text });
    this.signSpots.push({ x, y: ground - 46 - h / 2 });
  }

  /** Onde a placa cabe, a partir de `x`: longe de onde o herói nasce, dos prédios e (`ladders`) das escadas. */
  private signPlace(x: number, ground: number, w: number, ladders: boolean): [number, number] {
    // O corpo e a etiqueta P1 tapavam o texto da placa logo na chegada. A placa anda para a direita (ou,
    // sem chão lá, para a esquerda).
    const [ss, st] = this.def.storyStart;
    const spawnX = this.tileX(ss, st);
    const clear = 110 + w / 2;
    if (Math.abs(x - spawnX) < clear) {
      const opts = [spawnX + clear, spawnX - clear].filter((nx) => nx > w / 2 + 8 && nx < this.width - w / 2 && this.groundY(nx) !== null);
      const nx = opts.find((v) => this.groundY(v) === ground) ?? opts[0];
      if (nx !== undefined) {
        x = nx;
        ground = this.groundY(x) ?? ground;
      }
    }
    // Não tampa prédio (nem a porta): vai para o lado mais perto, no mesmo chão. A escada é desenhada por
    // cima da placa e tapava o texto.
    const busy = [...this.blds];
    if (ladders) for (const [sc, t] of this.def.puzzle?.ladders ?? []) busy.push([this.tileX(sc, t) - 32, this.tileX(sc, t) + 32]);
    const pz = this.def.puzzle?.door;
    if (ladders && pz) busy.push([this.tileX(pz[0], pz[1]) - 80, this.tileX(pz[0], pz[1]) + 80]);
    if (ladders) for (const d of this.def.haunt?.doors ?? []) busy.push([this.tileX(d.screen, d.tile) - 46, this.tileX(d.screen, d.tile) + 46]);
    const fits = (nx: number) => nx > w / 2 && nx < this.width - w / 2;
    for (let tries = 0; tries < 4; tries++) {
      const hit = busy.find(([a, b]) => x + w / 2 + 10 > a && x - w / 2 - 10 < b);
      if (!hit) break;
      const opts = [hit[0] - w / 2 - 18, hit[1] + w / 2 + 18].sort((p, q) => Math.abs(p - x) - Math.abs(q - x));
      const away = (nx: number) => !ladders || Math.abs(nx - spawnX) >= clear - 1;
      const ok = opts.find((nx) => fits(nx) && this.groundY(nx) === ground && away(nx)) ?? opts.find((nx) => fits(nx) && this.groundY(nx) === ground) ?? opts.find((nx) => fits(nx) && this.groundY(nx) !== null);
      if (ok === undefined) break;
      x = ok;
      ground = this.groundY(x) ?? ground;
    }
    return [x, ground];
  }

  private signs: Array<{ g: Phaser.GameObjects.Graphics; label: Phaser.GameObjects.Text; text: string }> = [];

  /** Girou ou mudou o zoom: letra e tábua no tamanho novo, no mesmo lugar (signXs e signSpots não mudam). */
  redrawSigns(): void {
    for (const { g, label, text } of this.signs) {
      if (!label.scene) continue;
      const { w, h } = this.signLabel(label, text);
      this.signBoard(g.clear(), label, w, h);
    }
  }

  /** Escreve a placa com pelo menos 12 px na tela (escala e zoom contados); devolve o tamanho da tábua. */
  private signLabel(label: Phaser.GameObjects.Text, text: string, base?: number): { w: number; h: number } {
    const size = base ?? Math.min(31, Math.max(parseFloat(textPx(14)), worldPx(14, this.scene.cameras.main.zoom)));
    const out = say((inputMode() === 'touch' && TOUCH_SIGN[text]) || text);
    label.setWordWrapWidth(null).setFontSize(size).setText(out);
    // Segurança: uma tradução comprida, ou o nome da tecla no lugar da ação, quebra a linha de novo por inteiro.
    const max = Math.max(300, size * 12.5);
    if (label.width > max) {
      const cjk = lang() === 'ja' || lang() === 'zh-CN';
      label.setWordWrapWidth(max).setText(out.replace(/\n/g, cjk ? '' : ' '));
    }
    return { w: Math.ceil((label.width + 24) / 4) * 4, h: Math.ceil((label.height + 16) / 4) * 4 };
  }

  private signBoard(g: Phaser.GameObjects.Graphics, label: Phaser.GameObjects.Text, w: number, h: number): void {
    const INK = 0x1d1a2b;
    // Poste.
    g.fillStyle(INK).fillRect(-6, -46 - 4, 12, 50);
    g.fillStyle(0x8a5a35).fillRect(-4, -46, 8, 46);
    g.fillStyle(0xb07a48).fillRect(-4, -46, 2, 46);
    // Tábuas.
    g.fillStyle(INK).fillRect(-w / 2 - 4, -46 - h - 4, w + 8, h + 8);
    g.fillStyle(0x9a6438).fillRect(-w / 2, -46 - h, w, h);
    for (let y = -46 - h + 12; y < -46; y += 12) g.fillStyle(0x7a4a2a).fillRect(-w / 2, y, w, 2);
    g.fillStyle(0xc08a52).fillRect(-w / 2, -46 - h, w, 3);
    g.fillStyle(0x5e3a22).fillRect(-w / 2, -50, w, 4);
    for (const px of [-w / 2 + 6, w / 2 - 10]) g.fillStyle(0xd8d0c0).fillRect(px, -46 - h + 6, 4, 4);
    label.setPosition(0, -46 - h / 2 + 1);
  }

  /**
   * Camada de fundo (estilo LittleBigPlanet): um patamar mais alto e mais escuro atrás do chão
   * jogável, só onde há construção (um pouco mais largo que ela) e nunca além das pontas do
   * trecho de chão (não fica pendurado sobre buracos). O chão da frente cobre a parte de baixo.
   */
  /** Trecho de chão do navio: convés, costado com faixa e escotilhas, até logo abaixo da água. */
  private shipSegment(start: number, n: number, h: number): void {
    const s = this.scene;
    makeShipArt(s);
    const x0 = start * TILE;
    const w = n * TILE;
    const top = topOf(h);
    const bottom = WATER_Y + 56;
    s.add.tileSprite(x0, top + 10, w, bottom - top - 10, 'ship_hull').setOrigin(0).setDepth(DEPTH.terrain);
    const g = s.add.graphics().setDepth(DEPTH.terrain + 0.01);
    // Quilha escurecendo dentro d'água.
    g.fillStyle(0x2a160a, 0.45).fillRect(x0, bottom - 22, w, 22);
    if (bottom - top > 80) {
      g.fillStyle(0xb02a2a, 1).fillRect(x0, top + 22, w, 8);
      g.fillStyle(0xd8a530, 1).fillRect(x0, top + 30, w, 3);
    }
    g.fillStyle(INK_C, 1).fillRect(x0 - 3, top - 6, 3, bottom - top + 6).fillRect(x0 + w, top - 6, 3, bottom - top + 6).fillRect(x0 - 3, top + 10, w + 6, 2);
    s.add.tileSprite(x0, top - 6, w, 16, 'ship_deck').setOrigin(0).setDepth(DEPTH.terrain + 0.02);
    g.fillRect(x0 - 3, top - 8, w + 6, 2);
    for (let x = x0 + 56; x < x0 + w - 28; x += 160) {
      if (top + 62 < WATER_Y - 8) s.add.image(x, top + 56, 'ship_port').setDepth(DEPTH.terrain + 0.02);
    }
  }

  /** A fase desenha o patamar de fundo atrás dos prédios? (céu e casarão não têm.) */
  private hasBackLayer(): boolean {
    const key = this.def.tiles;
    return !!key && this.def.theme !== 'sky' && this.def.theme !== 'haunted' && this.scene.textures.exists(key);
  }

  private backLayer(span: [number, number] | null, x: number, w: number, ground: number, floor = ground): void {
    const s = this.scene;
    const key = this.def.tiles;
    if (!key || !this.hasBackLayer()) return;
    let x0 = x - w / 2 - 36;
    let x1 = x + w / 2 + 36;
    if (span) {
      x0 = Math.max(x0, span[0] + 14);
      x1 = Math.min(x1, span[1] - 14);
    }
    const COLS = 9;
    const width = x1 - x0;
    const n = Math.max(1, Math.round(width / TILE));
    const tw = width / n;
    const top = ground - BACK_DY - 40;
    // Só desce até ficar atrás do chão da frente (que o cobre): antes ia até o fundo e aparecia
    // um pedaço escuro do patamar dentro da água, embaixo do chão.
    const rows = Math.max(1, Math.ceil((floor + 24 - top) / TILE) - 1);
    // Tingida pela distância (azulada e clara, pouco contraste): é fundo, não chão onde se pisa.
    const C = Phaser.Display.Color;
    const mix = C.Interpolate.ColorWithColor(C.ValueToColor(this.rockTint), C.ValueToColor(this.theme === 'cave' ? 0x6a7890 : 0xb4c8dc), 100, 55);
    const tint = C.GetColor(mix.r, mix.g, mix.b);
    for (let i = 0; i < n; i++) {
      const col = n === 1 ? 8 : i === 0 ? 5 : i === n - 1 ? 7 : 6;
      const px = x0 + i * tw;
      s.add.image(px, top, key, 3 * COLS + col).setOrigin(0).setDisplaySize(tw + 0.5, TILE).setDepth(DEPTH.terrain - 0.5).setTint(tint);
      for (let r = 1; r <= rows; r++) s.add.image(px, top + r * TILE, key, 4 * COLS + col).setOrigin(0).setDisplaySize(tw + 0.5, TILE).setDepth(DEPTH.terrain - 0.5).setTint(tint);
    }
  }

  /** Casa de saída das fases de chave: a porta fica exatamente no x pedido. */
  drawExitHouse(doorX: number, ground: number): HouseDoor {
    const color = BUILDING_COLOR[this.def.tiles ?? 'tilemap'] ?? 'blue';
    const key = `bld_${color}_house1`;
    const tint = this.theme === 'cave' ? 0x9fb7bd : 0xffffff;
    const sp = HOUSE_SPECS.house1;
    const texW = (this.scene.textures.get(key).getSourceImage() as HTMLImageElement).width;
    const sc = sp.scale * BACK_SCALE;
    const w = houseWidth('house1', texW, sc);
    const cx = doorX - ((sp.door[0] + sp.door[2]) / 2 - texW / 2) * sc;
    // Em cima da camada de fundo; bate e entra pelo chão da frente.
    this.backLayer(this.groundSpan(doorX, ground), cx, w, ground);
    const d = drawHouse(this.scene, key, 'house1', cx, this.hasBackLayer() ? backFoot(ground) : ground + 6, { doorAt: doorX, tint, scale: sc, depth: DEPTH.terrain - 0.2 });
    d.ground = ground;
    return d;
  }

  /** Onde há prédio no cenário ([x0, x1]): as placas desviam deles. */
  private readonly blds: Array<[number, number]> = [];

  /** Casas com porta (para bater ou entrar), na ordem em que aparecem. */
  readonly houses: HouseDoor[] = [];

  /** Trecho de chão contínuo (mesma altura) que contém x: [início, fim] em px. */
  private groundSpan(x: number, ground: number): [number, number] | null {
    const t = Math.floor(x / TILE);
    const level = (h?: number) => FLOOR_Y - (h ?? 0) * TILE;
    const segs = this.segments.filter(([, , h]) => Math.abs(level(h) - ground) < 4).sort((a, b) => a[0] - b[0]);
    const i = segs.findIndex(([a, n]) => t >= a && t < a + n);
    if (i < 0) return null;
    // Junta trechos vizinhos colados na mesma altura.
    let a0 = segs[i][0];
    let a1 = segs[i][0] + segs[i][1];
    for (let k = i - 1; k >= 0 && segs[k][0] + segs[k][1] === a0; k--) a0 = segs[k][0];
    for (let k = i + 1; k < segs.length && segs[k][0] === a1; k++) a1 = segs[k][0] + segs[k][1];
    return [a0 * TILE, a1 * TILE];
  }

  private addDeco(x: number, kind: DecoKind, seed: number, ground: number): void {
    const s = this.scene;
    // Enfeite pequeno em cima de buraco ficaria no ar: anda até o chão mais perto ou não aparece.
    if (SMALL_DECO.has(kind) && this.groundY(x) === null) {
      const near = [16, -16, 32, -32, 48, -48, 64, -64, 96, -96].map((d) => x + d).find((nx) => this.groundY(nx) !== null);
      if (near === undefined) return;
      x = near;
      ground = this.groundY(x)!;
    }
    const base = ground - 6; // um pouco atrás da linha dos pés
    const tint = this.theme === 'cave' ? 0x9fb7bd : 0xffffff;
    switch (kind) {
      case 'tree':
        seat(s.add.sprite(x, base + 18, treeKey()).setOrigin(0.5, 1).setScale(0.8).setDepth(DEPTH.deco).play({ key: treeKey(), startFrame: seed % 8 }), ground, 10);
        break;
      case 'stump':
        seat(s.add.image(x, base + 8, stumpKey()).setOrigin(0.5, 1).setDepth(DEPTH.deco).setTint(tint), ground);
        break;
      case 'dead_tree':
        // A casa-árvore do pântano só no fundo; no chão, um tronco morto do lugar:
        // queimado (com brasa) no vulcão, com musgo na lagoa.
        if (this.theme === 'volcano' || this.def.swamp) {
          makeProps(s);
          seat(s.add.image(x, base + 8, this.theme === 'volcano' ? 'prop_snag_burnt' : 'prop_snag_swamp').setOrigin(0.5, 1).setDepth(DEPTH.deco), ground);
        } else s.add.image(x, base + 30, 'dead_tree').setOrigin(0.5, 1).setScale(0.62).setDepth(DEPTH.deco);
        break;
      case 'barrel':
        // Barril de convés; na mina é o barril de dinamite, com pavio.
        makeProps(s);
        seat(s.add.image(x, base + 8, this.def.tiles === 'tiles_mine' ? 'prop_barrel_tnt' : 'prop_barrel').setOrigin(0.5, 1).setDepth(DEPTH.deco), ground);
        break;
      case 'throne':
        makeProps(s);
        s.add.ellipse(x, ground + 2, 90, 14, 0x10223a, 0.25).setDepth(DEPTH.terrain - 0.25);
        seat(s.add.image(x, base + 8, 'prop_throne').setOrigin(0.5, 1).setDepth(DEPTH.terrain - 0.2), ground);
        break;
      case 'gold_heap': {
        // Montanha de ouro ao fundo (atrás do chão, um pouco apagada: é cenário, não coleta).
        makeProps(s);
        const d = DEPTH.terrain - 0.3;
        const dim = 0xc8b088;
        for (const [dx, dy, sc] of [[-110, 0, 1.0], [0, 0, 1.2], [110, 0, 1.0], [-55, -62, 1.0], [55, -62, 1.0], [0, -120, 0.95]] as const) {
          s.add.image(x + dx, ground + 26 + dy, 'gold_stone_big').setOrigin(0.5, 1).setScale(sc).setTint(dim).setDepth(d);
        }
        s.add.image(x - 150, ground + 2, 'prop_chest').setOrigin(0.5, 1).setTint(dim).setDepth(d + 0.01);
        s.add.image(x + 140, ground + 2, 'prop_chest').setOrigin(0.5, 1).setScale(0.85).setFlipX(true).setTint(dim).setDepth(d + 0.01);
        break;
      }
      case 'old_tree':
        // Árvore velha e enorme (a do Rei Gnomo), atrás do chão, com a copa desbotada pelo tempo.
        seat(s.add.sprite(x, base + 40, 'res_tree').setOrigin(0.5, 1).setScale(1.7).setTint(0xd8c89a).setDepth(DEPTH.terrain - 0.3).play({ key: 'res_tree', startFrame: seed % 8 }), ground, 24);
        break;
      case 'rails': {
        // Trilhos de mina ao longo do trecho de chão: por onde a pedra rola.
        const span = this.groundSpan(x, ground);
        if (!span) break;
        const g = s.add.graphics().setDepth(DEPTH.deco - 0.1);
        const y = ground - 4;
        for (let xx = span[0] + 8; xx < span[1] - 8; xx += 22) g.fillStyle(INK_COLOR, 1).fillRect(xx - 1, y - 1, 12, 8).fillStyle(0x6e4422, 1).fillRect(xx, y, 10, 6);
        g.fillStyle(INK_COLOR, 1).fillRect(span[0] + 4, y - 5, span[1] - span[0] - 8, 5);
        g.fillStyle(0x9a9aa8, 1).fillRect(span[0] + 4, y - 4, span[1] - span[0] - 8, 2);
        bakeGfx(g, span[0], y - 6, span[1] - span[0], 16);
        break;
      }
      // Construções do Enemy Pack (a base do desenho na linha do chão; algumas animadas).
      case 'fish_hut':
        s.add.sprite(x, base + 8, 'x_fish_hut').setOrigin(0.5, 179 / 192).setDepth(DEPTH.deco).play({ key: 'x_fish_hut', startFrame: seed % 8 });
        break;
      case 'pirate_tower':
        s.add.image(x, base + 8, 'x_pirate_tower').setOrigin(0.5, 179 / 192).setScale(1.1).setDepth(DEPTH.deco);
        break;
      case 'goblin_hut':
        s.add.sprite(x, base + 8, 'x_goblin_hut').setOrigin(0.5, 241 / 256).setScale(0.55).setDepth(DEPTH.deco).setTint(tint).play({ key: 'x_goblin_hut', startFrame: seed % 4 });
        break;
      case 'gnome_hut':
        s.add.image(x, base + 8, 'x_gnome_hut').setOrigin(0.5, 148 / 192).setDepth(DEPTH.deco);
        break;
      case 'gnome_tower':
        s.add.image(x, base + 8, 'x_gnome_tower').setOrigin(0.5, 230 / 256).setDepth(DEPTH.deco);
        break;
      case 'cave_mouth':
        s.add.sprite(x, base + 8, 'x_cave_mouth').setOrigin(0.5, 173 / 192).setScale(1.1).setDepth(DEPTH.deco).setTint(tint).play({ key: 'x_cave_mouth', startFrame: seed % 8 });
        break;
      case 'skull_spike':
        seat(s.add.image(x, base + 10, 'skull_spike').setOrigin(0.5, 1).setDepth(DEPTH.deco), ground, 6);
        break;
      case 'crystal':
        this.crystal(x, ground);
        break;
      case 'gold':
        // Pedra de ouro (recursos do Tiny Swords): decoração da mina.
        // Fosca e atrás do chão: é veio de enfeite, não moeda (antes brilhava como coletável).
        s.add.image(x, base + 30, 'gold_stone_big').setOrigin(0.5, 1).setScale(0.7).setTint(0xc8b088).setDepth(DEPTH.terrain - 0.3);
        break;
      case 'bush':
        // Arbustos animados do Free Pack.
        s.add.sprite(x, base + 44, `bush${1 + (seed % 4)}`).setOrigin(0.5, 1).setScale(0.75).setDepth(DEPTH.deco).setTint(tint).play({ key: `bush${1 + (seed % 4)}`, startFrame: seed % 8 });
        break;
      case 'stone':
        seat(s.add.image(x, base + 14, `stone${1 + (seed % 4)}`).setOrigin(0.5, 1).setScale(0.9).setDepth(DEPTH.deco).setTint(tint), ground);
        break;
      case 'house':
      case 'hut':
      case 'tower':
      case 'castle':
      case 'monastery':
      case 'barracks':
      case 'archery':
      case 'windmill': {
        // Construções do Free Pack ao fundo, na cor do reino da área, assentadas no chão
        // (a base do desenho fica na linha da grama, com uma sombra embaixo).
        const color = BUILDING_COLOR[this.def.tiles ?? 'tilemap'] ?? 'blue';
        // Só a casa de frente: a house2 é desenhada na diagonal (parecia torta) e a house3 é de
        // palafita (parecia flutuar).
        // A arquearia é vista de cima (o pátio parecia pendurado no ar): vira uma casa comum.
        // O moinho é a torre do reino com pás de lona girando no alto.
        const name = kind === 'house' || kind === 'hut' || kind === 'archery' ? 'house1' : kind === 'windmill' ? 'tower' : kind;
        const key = `bld_${name === 'tower' && color === 'blue' ? 'black' : color}_${name}`;
        const texW = (s.textures.get(key).getSourceImage() as HTMLImageElement).width;
        // Casas, quartel e arquearia: porta do tamanho do Ossian (dá para bater ou entrar).
        const spec = HOUSE_SPECS[name];
        let sc = (spec ? spec.scale : kind === 'castle' ? 0.95 : 0.85) * BACK_SCALE;
        let w = spec ? houseWidth(name, texW, sc) : texW * sc * 0.92;
        // Inteiro em cima do chão: encaixa no trecho onde está (antes metade podia ficar no ar);
        // se o trecho for estreito demais, o prédio encolhe para caber.
        const span = this.groundSpan(x, ground);
        // Sem chão embaixo (em cima de um buraco): não desenha, senão ficaria no ar.
        if (!span) break;
        {
          const room = span[1] - span[0] - 12;
          if (w > room) {
            sc *= room / w;
            w = room;
          }
          x = Phaser.Math.Clamp(x, span[0] + 6 + w / 2, span[1] - 6 - w / 2);
        }
        // Com maré: o patamar de fundo sobe acima da água mais alta, e o prédio fica em cima dele.
        const high = this.def.sea?.tide?.high ?? 0;
        const limit = DEATH_Y - high - 24;
        const lift = high && ground > limit ? Math.ceil((ground - limit) / TILE) * TILE : 0;
        ground -= lift;
        // Estilo LittleBigPlanet: o prédio fica em cima da camada de fundo (só embaixo dele).
        this.backLayer(span, x, w, ground, ground + lift);
        this.blds.push([x - w / 2, x + w / 2]);
        // Sem camada de fundo (céu, casarão): o prédio assenta no próprio chão, senão flutuava
        // BACK_DY acima da nuvem.
        // No céu, a base pousa na borda de cima da nuvem (antes afundava e só a coroa aparecia).
        const top = this.hasBackLayer() ? backFoot(ground) : this.def.theme === 'sky' ? ground - 18 : ground + 6;
        if (spec) {
          const door = drawHouse(s, key, name, x, top, { scale: sc, tint, depth: DEPTH.terrain - 0.2 });
          // Bate e entra pelo chão da frente. Encolhida demais (trecho estreito) ou suspensa pela
          // maré: só enfeite.
          door.ground = ground;
          if (!lift && sc >= spec.scale * BACK_SCALE * 0.85) this.houses.push(door);
          break;
        }
        const img = s.add.image(x, 0, key);
        const foot = BUILDING_FOOT[name] ?? 0.9;
        s.add.ellipse(x, top + 2, w * 0.8, 14, 0x10223a, 0.22).setDepth(DEPTH.terrain - 0.25);
        img.setOrigin(0.5, foot).setPosition(x, top + 6).setScale(sc).setDepth(DEPTH.terrain - 0.2).setTint(tint);
        if (kind === 'windmill') {
          makeWindmillBlades(s);
          const hubY = top + 6 - img.displayHeight * foot + img.displayHeight * 0.3;
          const blades = s.add.image(x, hubY, 'windmill_blades').setScale(sc * 1.25).setDepth(DEPTH.terrain - 0.19).setTint(tint).setAngle(20);
          s.tweens.add({ targets: blades, angle: 380, duration: 6000, repeat: -1 });
        }
        break;
      }
      default:
        seat(s.add.image(x, base + 8, kind).setOrigin(0.5, 1).setDepth(DEPTH.deco).setTint(tint), ground);
    }
  }
}

/** Tinta de contorno (a mesma do pacote). */
const INK_COLOR = 0x1d1a2b;

/** Enfeites de chão pequenos (os que não podem ficar em cima de buraco). */
const SMALL_DECO = new Set<DecoKind>(['rock1', 'rock2', 'stump', 'bones', 'skull_spike', 'stone', 'tree', 'dead_tree', 'gold', 'bush', 'barrel', 'throne', 'old_tree']);

/** Fases que entram no Versus (as casas assombradas, voo, perseguição etc. são do modo história). */
export function versusLevels(): number[] {
  return LEVELS.map((_, i) => i).filter((i) => {
    const l = LEVELS[i];
    return !l.haunt && !l.shmup && !l.chase && !l.puzzle && !l.mausoleum && !l.secret && !l.gun && !l.sea && !l.undersea;
  });
}
