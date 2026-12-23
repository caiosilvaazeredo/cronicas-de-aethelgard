/**
 * Combinações da Oficina (item 12): peças que levam outra peça junto.
 *
 * - **Inimigo com asas**: o inimigo voa (paira acima do chão onde nasce). Fica na própria tupla do
 *   inimigo: `screens[s].enemies[i] = [tile, id, asas?, carrega?]` → `asas` = 1 (0/ausente = sem).
 * - **Inimigo carregando item**: `carrega` = um `ItemId`; o item cai onde o inimigo for derrotado
 *   (além do item que ele já solta normalmente). Sem asas: `[tile, id, 0, item]`.
 * - **Baú com inimigo**: peça nova `chest` (lista da fase toda, `Editable.chests`, como `triggers`):
 *   `{ screen, tile, h, e, w? }`; ao abrir (o herói encosta), sai o inimigo `e` (com asas se `w` = 1).
 *
 * Combinações sem sentido são recusadas aqui (o campo sai, a peça fica): asas em quem já voa, em
 * bicho de água, em quem cava (some no chão) e nos grandes/elites (3+ de vida, trolls, montados).
 * Viaja no código SKS1 (está no `Editable`). O jogo respeita em qualquer fase; só a Oficina cria.
 *
 * Módulo puro (só importa a lista de itens de `characters.ts`, que não tem imports).
 */
import { ITEM_TEXTURE, type ItemId } from '../game/characters';

/** Itens que um inimigo pode carregar (os mesmos da paleta "Item (história)"). */
export const CARRY_ITEMS = Object.keys(ITEM_TEXTURE) as ItemId[];

/** Máximo de baús por fase. */
export const CHEST_MAX = 12;

/** Ids de inimigo que não podem ter asas, com o motivo (texto do editor). */
const NO_WINGS: Record<string, string> = {};
const deny = (why: string, ids: string[]) => ids.forEach((id) => (NO_WINGS[id] = why));
deny('Já voa', ['bat', 'bee', 'wing', 'wing_fast', 'wing_elite', 'bat_vampire', 'bee_ember']);
deny('Bicho de água', ['shark', 'shark_hammer', 'shark_coral', 'pshark', 'pshark_pirate', 'bombfish', 'bombfish_puffer']);
deny('Cava no chão', ['lizard_sand', 'sgnome_moss', 'gnoll_stalker', 'snake_sand']);
deny('Grande demais', [
  'shark_elite', 'goblin_captain', 'spider_widow', 'minotaur_obsidian', 'sgnome_elder', 'torchgob_chief', 'lizard_croc',
  'bee_storm', 'bear_polar', 'panda_master', 'turtle_armored', 'gnoll_brute', 'troll', 'troll_swamp', 'troll_cave', 'troll_lava', 'pigrider',
]);

const ID_RE = /^[a-z][a-z0-9_]{1,23}$/;

/** Este inimigo pode ter asas? (id malformado: não). */
export function wingsOk(id: unknown): boolean {
  return typeof id === 'string' && ID_RE.test(id) && !(id in NO_WINGS);
}
/** Por que não pode ter asas ('' = pode). Para a dica do editor. */
export function wingsWhy(id: string): string {
  return wingsOk(id) ? '' : (NO_WINGS[id] ?? 'Inimigo desconhecido');
}

const isItem = (v: unknown): v is ItemId => typeof v === 'string' && v in ITEM_TEXTURE;

/** A combinação de uma tupla de inimigo (já limpa ou não). */
export function foeCombo(t: readonly unknown[]): { wings: boolean; carry?: ItemId } {
  const wings = t[2] === 1 && wingsOk(t[1]);
  return isItem(t[3]) ? { wings, carry: t[3] } : { wings };
}

/**
 * Tupla de inimigo limpa: `[tile, id]`, `[tile, id, 1]`, `[tile, id, 0, item]` ou `[tile, id, 1, item]`.
 * Asas recusadas (ver `wingsOk`) e item desconhecido saem; nada além do 4º campo fica.
 */
export function saneFoe(t: readonly unknown[]): unknown[] {
  const { wings, carry } = foeCombo(t);
  const out: unknown[] = [t[0], t[1]];
  if (wings || carry) out.push(wings ? 1 : 0);
  if (carry) out.push(carry);
  return out;
}

/** Baú que solta um inimigo ao abrir. */
export interface ChestDef {
  screen: number;
  /** 0–19. */
  tile: number;
  /** Altura do pé do baú (tiles acima do chão base), −2 a 9. */
  h: number;
  /** Id do inimigo que sai (o jogo troca id desconhecido por goblin). */
  e: string;
  /** O inimigo sai com asas (só se `wingsOk(e)`). */
  w?: 1;
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const int = (v: unknown, lo: number, hi: number, def: number): number => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : def);

/** Baú limpo ou null (cenário fora da fase, tile não numérico ou inimigo malformado recusam). */
export function saneChest(v: unknown, screens = 40): ChestDef | null {
  if (!isObj(v)) return null;
  const { screen, tile, e } = v;
  if (typeof screen !== 'number' || !Number.isInteger(screen) || screen < 0 || screen >= screens) return null;
  if (typeof tile !== 'number' || !Number.isFinite(tile)) return null;
  if (typeof e !== 'string' || !ID_RE.test(e)) return null;
  const out: ChestDef = { screen, tile: int(tile, 0, 19, 0), h: int(v.h, -2, 9, 0), e };
  if (v.w === 1 && wingsOk(e)) out.w = 1;
  return out;
}

/** Lista limpa (só os bons, até `CHEST_MAX`) ou undefined se não era lista. */
export function saneChests(v: unknown, screens = 40): ChestDef[] | undefined {
  if (!Array.isArray(v)) return undefined;
  const out: ChestDef[] = [];
  for (const x of v) {
    const c = saneChest(x, screens);
    if (c && out.length < CHEST_MAX) out.push(c);
  }
  return out;
}

/** Baú novo (o editor usa ao criar). */
export function newChest(e = 'goblin'): ChestDef {
  return saneChest({ screen: 0, tile: 0, h: 0, e: ID_RE.test(e) ? e : 'goblin' })!;
}

/** Baús de uma fase já aplicada em `LEVELS` (limpos de novo: o jogo nunca confia). */
export function levelChests(def: Record<string, unknown>): ChestDef[] {
  const n = Array.isArray(def.screens) ? def.screens.length : 0;
  return saneChests(def.chests, Math.max(1, n)) ?? [];
}
