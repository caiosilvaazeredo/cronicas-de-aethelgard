import { LEVELS } from './level';
import { getPact, hasPact, isDone, isDungeonDone, isFreePlay, onLevelDone, savedTiers, saveTiers } from './progress';

/**
 * O mundo é dividido em áreas em volta de uma ilha central (o Santuário do Xamã).
 * Cada área tem as suas fases e um rei no fim. O Xamã diz que cada rei guarda um fragmento da
 * Coroa dos Ossos; na verdade cada rei é um selo da prisão dele (só revelado no final).
 *
 * Liberação: Ilhas da Maré e depois Pradaria dos Ossos (fixas, ensinam o básico); vencida a
 * Pradaria, as outras áreas abrem em qualquer ordem. O reino das abelhas ou dos morcegos só
 * aparece depois do acordo com os Príncipes. A ilha central abre quando todas as áreas caem.
 */
export interface AreaDef {
  id: string;
  name: string;
  /** Frase curta da área (contada pelo Xamã, com a versão "oficial" da história). */
  blurb: string;
  king: string;
  /** Sprite (animação) do rei, mostrado no mapa do mundo. */
  kingAnim: string;
  /** Cor da área (bandeira, contorno e trilha). */
  color: number;
  /** Fases, em ordem (ids de LEVELS). A última é a do rei. */
  levels: string[];
  /** Posição no mapa do mundo (1280×720). */
  pos: [number, number];
  unlock: 'start' | 'after-prologo' | 'after-mare' | 'after-pradaria' | 'pact' | 'all';
  /** Região do mapa-múndi: 'fire' = Terras de Fogo (mapa à parte, como no Super Mario World). */
  region?: 'fire';
}

/** Meta de fases por área (as que faltam aparecem como "em construção" no mapa da área). */
export const AREA_GOAL = 10;

export const AREAS: AreaDef[] = [
  {
    id: 'mare',
    name: 'Ilhas da Maré',
    blurb: 'Primeiro reino de verdade. O Tubarão-Arpão guarda o primeiro fragmento.',
    king: 'Rei Tubarão-Arpão',
    kingAnim: 'shark_idle',
    color: 0x2f86e0,
    levels: ['shore', 'crabs', 'hightide', 'wreck', 'deck', 'undersea', 'floodgates', 'masts', 'reef', 'sharkking'],
    pos: [210, 490],
    unlock: 'after-prologo',
  },
  {
    id: 'pradaria',
    name: 'Pradaria dos Ossos',
    blurb: 'Campos de capim e ossos antigos. Os Gnolls caçam em bando.',
    king: 'Rei Gnoll',
    kingAnim: 'gnoll_idle',
    color: 0xd8a530,
    levels: ['road', 'key1', 'stampede', 'gun1', 'boneyard', 'farm', 'tallgrass', 'caravan', 'windmill', 'gnollking'],
    pos: [170, 300],
    unlock: 'after-mare',
  },
  {
    id: 'lagoa',
    name: 'Lagoa dos Lagartos',
    blurb: 'Um pântano morno de água verde. Lá no meio, o Rei Lagarto nunca dorme.',
    king: 'Rei Lagarto',
    kingAnim: 'lizard_idle',
    color: 0x58b947,
    levels: ['swampedge', 'lilypads', 'swamptide', 'poisonmarsh', 'fisherman', 'deeplagoon', 'swampgun', 'mangrove', 'lizardvillage', 'lizardking'],
    pos: [430, 205],
    unlock: 'after-pradaria',
  },
  {
    id: 'teias',
    name: 'Caverna das Teias',
    blurb: 'Túneis cobertos de teia. No fundo, a Aranha-Rainha e o ninho dos Príncipes.',
    king: 'Aranha-Rainha',
    kingAnim: 'spider_idle',
    color: 0x8a6ad0,
    levels: ['cave', 'nest', 'webbridge', 'key2', 'darkcave', 'cocoons', 'webgun', 'princes', 'eggs', 'queen'],
    pos: [470, 505],
    unlock: 'after-pradaria',
  },
  {
    id: 'forja',
    name: 'Forja Vulcânica',
    blurb: 'A montanha de fogo onde o Minotauro Rubro martela a lava.',
    king: 'Minotauro Rubro',
    kingAnim: 'minotaur_idle',
    color: 0xe0542e,
    levels: ['forgegate', 'chase', 'key3', 'lavatide', 'geysers', 'forgegun', 'obsidian', 'anvil', 'magma', 'volcano'],
    // Terras de Fogo (mapa à parte): a ilha do vulcão.
    pos: [600, 470],
    region: 'fire',
    unlock: 'after-pradaria',
  },
  {
    id: 'bosque',
    name: 'Bosque dos Gnomos',
    blurb: 'Árvores velhas, cogumelos e portões que só abrem com peso. O Rei Gnomo não gosta de visitas.',
    king: 'Rei Gnomo',
    kingAnim: 'sgnome_idle',
    color: 0x3f9a5a,
    levels: ['woods', 'key4', 'mushrooms', 'treetops', 'key5', 'logriver', 'acorngun', 'moss', 'gnomevillage', 'gnomeking'],
    pos: [1085, 455],
    unlock: 'after-pradaria',
  },
  {
    id: 'minas',
    name: 'Minas dos Goblins',
    blurb: 'Túneis de ouro iluminados por tochas. O Rei Goblin conta cada pepita.',
    king: 'Rei Goblin da Tocha',
    kingAnim: 'torchgob_idle',
    color: 0xc8823a,
    levels: ['mineentry', 'gun2', 'cavein', 'darkmine', 'goldvein', 'dynamite', 'flooded', 'bluefire', 'treasury', 'goblinking'],
    pos: [1100, 255],
    unlock: 'after-pradaria',
  },
  {
    id: 'ceu',
    name: 'Céu de Brasa',
    blurb: 'Ilhas de nuvem e ventos fortes. O Diabrete Gigante quer o céu só para ele.',
    king: 'Diabrete Gigante',
    kingAnim: 'imp_idle',
    color: 0xd84a3a,
    levels: ['sky', 'emberclouds', 'winds', 'meteor', 'embergun', 'firewinds', 'cloudcastle', 'emberbees', 'skykey', 'plane'],
    // Terras de Fogo: flutua logo acima do vulcão da Forja.
    pos: [630, 222],
    region: 'fire',
    unlock: 'after-pradaria',
  },
  {
    id: 'reino',
    name: 'Reino das Asas',
    blurb: 'O reino inimigo do teu aliado. Só se abre depois do acordo com os Príncipes.',
    king: 'Rei das Asas',
    kingAnim: 'bat_idle',
    color: 0x2f4fb8,
    levels: ['wingsgate', 'skyroute', 'wingcastle', 'stormflight', 'wingkey', 'wingwinds', 'duskflight', 'winggun', 'wingguard', 'flight'],
    pos: [640, 118],
    unlock: 'pact',
  },
];

/** A ilha central: o Santuário do Xamã. É o caminho para o final. */
export const CENTER: AreaDef = {
  id: 'centro',
  name: 'Santuário do Xamã',
  blurb: 'A ilha de Hex, no meio de tudo. O Portão da Maré espera a coroa inteira.',
  king: 'Xamã Hex',
  kingAnim: 'shaman_idle',
  color: 0x9b6bf0,
  levels: ['stairs', 'mausoleum', 'doors', 'library', 'dark', 'finale'],
  // No meio de um mar interno, isolado de todas as áreas por água.
  pos: [640, 335],
  unlock: 'all',
};

/**
 * Prólogo: a Vila dos Ossos, onde Ossian desperta entre outros esqueletos. Em "sonhos guiados",
 * o Xamã mostra um pedaço de cada mundo, vira a criatura de lá e ensina a jogar com ela.
 * Fica fora de AREAS (não tem rei nem fragmento), como o Santuário.
 */
export const PROLOGUE: AreaDef = {
  id: 'prologo',
  name: 'Vila dos Ossos',
  blurb: 'Onde Ossian desperta entre os seus. Em sonhos guiados, Hex mostra o caminho de cada reino.',
  king: 'Prólogo',
  kingAnim: 'shaman_idle',
  color: 0xc9b8a0,
  levels: ['p_vila', 'p_mare', 'p_pradaria', 'p_lagoa', 'p_teias', 'p_forja', 'p_bosque', 'p_minas', 'p_fogo', 'p_asas'],
  pos: [360, 392],
  unlock: 'start',
};

export const ALL_AREAS: AreaDef[] = [PROLOGUE, ...AREAS, CENTER];

/** Nome e rei do reino das asas mudam conforme o acordo. */
export function areaTitle(a: AreaDef): { name: string; king: string; kingAnim: string; color: number } {
  if (a.id !== 'reino' || !hasPact()) return a;
  // Com o morcego aliado, a caveira vai atrás do Rei das Abelhas (e vice-versa).
  return getPact() === 'bat'
    ? { name: 'Colmeia Real', king: 'Rei das Abelhas', kingAnim: 'king_bee_idle', color: 0xb0306a }
    : { name: 'Reino da Noite', king: 'Rei dos Morcegos', kingAnim: 'king_bat_idle', color: 0xa01e30 };
}

export const areaById = (id: string): AreaDef | undefined => ALL_AREAS.find((a) => a.id === id);

/** Área de uma fase (pelo índice em LEVELS). */
export function areaOfLevel(index: number): AreaDef | undefined {
  const l = LEVELS[index];
  // Áreas bônus pertencem à área onde aparecem no mapa.
  if (l?.bonus) return ALL_AREAS.find((a) => a.id === l.bonus!.area);
  return ALL_AREAS.find((a) => a.levels.includes(l?.id));
}

export const levelIndex = (id: string): number => LEVELS.findIndex((l) => l.id === id);

/** Todas as fases da área concluídas (o selo do rei foi quebrado). */
export function areaCleared(a: AreaDef): boolean {
  return a.levels.length > 0 && a.levels.every((id) => isDone(id));
}

export function areaUnlocked(a: AreaDef): boolean {
  if (isFreePlay()) return true;
  const mare = areaById('mare')!;
  const pradaria = areaById('pradaria')!;
  switch (a.unlock) {
    case 'start':
      return true;
    case 'after-prologo':
      // Saves de antes do prólogo (já com fases da Maré vencidas) continuam abertos.
      return areaCleared(PROLOGUE) || mare.levels.some((id) => isDone(id));
    case 'after-mare':
      return areaCleared(mare);
    case 'after-pradaria':
      return areaCleared(pradaria);
    case 'pact':
      // Save em que os Príncipes caíram sem acordo gravado (jogo fechado no meio, save antigo):
      // vale o acordo padrão (morcego), senão a ilha central nunca abriria.
      return (hasPact() || isDone('princes')) && areaCleared(pradaria);
    case 'all':
      return AREAS.filter((x) => x.levels.length > 0).every(areaCleared);
  }
}

/** Fase liberada: a área está aberta e a anterior da área foi concluída. */
export function levelUnlocked(a: AreaDef, i: number): boolean {
  if (!areaUnlocked(a)) return false;
  if (isFreePlay() || i === 0) return true;
  if (kingSealed(a, i)) return false;
  return isDone(a.levels[i - 1]);
}

/**
 * Selo de área: a fase do rei (a última) só abre depois de limpar a dungeon da área.
 * Saves em que o rei já caiu continuam livres.
 */
export function kingSealed(a: AreaDef, i: number): boolean {
  if (isFreePlay() || a === CENTER || a === PROLOGUE || i !== a.levels.length - 1) return false;
  return !isDungeonDone(a.id) && !isDone(a.levels[i]);
}

/** Ordem da área na lista (0 = Ilhas da Maré), sem olhar o save (desafio do dia, modo livre). */
export function listTier(a: AreaDef | undefined): number {
  if (!a || a === PROLOGUE) return 0;
  const i = AREAS.indexOf(a);
  return i < 0 ? AREAS.length : i;
}

/** Primeiro tier das áreas de ordem livre (depois da Maré e da Pradaria). */
const FREE_TIER0 = 2;
const isFreeOrder = (a: AreaDef): boolean => a.unlock === 'after-pradaria';

/**
 * Tiers gravados no save. Save de antes do R2-11 (sem o campo): cada área livre que já tem
 * fase vencida ou dungeon feita recebe o índice da lista, uma vez só (nada muda para quem já jogou).
 */
function tiers(): Record<string, number> {
  const t = savedTiers();
  if (t) return t;
  const old: Record<string, number> = {};
  for (const a of AREAS) if (isFreeOrder(a) && (a.levels.some((id) => isDone(id)) || isDungeonDone(a.id))) old[a.id] = listTier(a);
  // Só grava se havia algo a migrar (ler o mapa não cria save).
  if (Object.keys(old).length) saveTiers(old);
  return old;
}

/** Próximo tier livre: o menor a partir de 2 que nenhuma área gravou ainda. */
function nextTier(t: Record<string, number>): number {
  const used = new Set(Object.values(t));
  let n = FREE_TIER0;
  while (used.has(n)) n++;
  return n;
}

/**
 * Ordem da área (0 = Ilhas da Maré): base da dificuldade das dungeons e do XP.
 * Áreas de ordem livre (R2-11): seguem a ordem em que o jogador entra nelas. Área ainda não
 * começada mostra o próximo tier livre; ele fica gravado na 1ª fase vencida ou na 1ª dungeon.
 */
export function areaTier(a: AreaDef | undefined): number {
  if (!a || !isFreeOrder(a) || isFreePlay()) return listTier(a);
  const t = tiers();
  return t[a.id] ?? nextTier(t);
}

/** Grava o tier da área livre, se ainda não tem (1ª fase vencida ou 1ª dungeon começada). */
export function claimTier(a: AreaDef | undefined): void {
  if (!a || !isFreeOrder(a) || isFreePlay()) return;
  const t = tiers();
  if (t[a.id] === undefined) saveTiers({ [a.id]: nextTier(t) });
}

// Fase vencida (progress.completeLevel) grava o tier da área dela.
onLevelDone((id) => claimTier(areaOfLevel(levelIndex(id))));

/** Nível sugerido para a dungeon da área. */
export function recommendedLevel(a: AreaDef): number {
  return 1 + areaTier(a) * 2;
}

/** Quantos selos (reis) já caíram. */
export function sealsBroken(): number {
  return AREAS.filter(areaCleared).length;
}

/**
 * A memória que ainda falta ver: cada selo quebrado traz uma, na ordem. Devolve a primeira já
 * ganha e não vista (0 = nenhuma). Se o jogo fechou antes da memória aparecer, ela não se perde:
 * vem na próxima vez (antes, o selo seguinte pulava para a memória seguinte e essa sumia).
 */
export function memoryDue(total: number, seen: (n: number) => boolean): number {
  const upTo = Math.min(sealsBroken(), total);
  for (let n = 1; n <= upTo; n++) if (!seen(n)) return n;
  return 0;
}
