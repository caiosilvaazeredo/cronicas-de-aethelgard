import { LEVELS, type LevelDef } from './level';
import { COOP_BOSS, COOP_LEVELS } from './coopLevels';
import { COOP_LEVEL_IDS, type CoopLevelId } from '../data/coop';

/**
 * Fases do coop dentro de LEVELS (docs/coop/ARQUITETURA.md §4), como DUNGEON_SLOT e MAKER_SLOT: entram no
 * fim da lista com `secret: true` (fora do mapa, do versus, de TOTAL_LEVELS e do completeLevel da história),
 * e os ~50 usos de `LEVELS[this.levelIndex]` da GameScene funcionam sem mudança.
 *
 * O índice é estável numa mesma carga e NÃO vai para o save (o save usa o id). Online: os dois aparelhos
 * rodam o mesmo build (GAME_BUILD conferido), então o índice bate.
 *
 * Aceita `COOP_LEVELS` como lista (na ordem de COOP_LEVEL_IDS) ou como Record<CoopLevelId, LevelDef>.
 */

type Source = readonly LevelDef[] | Partial<Record<string, LevelDef>>;

export function coopDef(id: CoopLevelId, src: Source = COOP_LEVELS as Source): LevelDef {
  const d = Array.isArray(src) ? (src as readonly LevelDef[]).find((l) => l.id === id) : (src as Partial<Record<string, LevelDef>>)[id];
  if (!d) throw new Error(`coopslot: fase ${id} não existe em COOP_LEVELS`);
  return d;
}

/**
 * Elenco que a LevelDef não cita (Pico/Bolota e o troll do chefe): o preload da GameScene
 * (`queueBeasts(charsIn(def))`) e o `levelArt` do create leem os ids de dentro da def, então a lista vai
 * junto dela (gnome/troll são BEASTS: sem isso a folha não é baixada e o corpo nasce dentro do chão).
 */
export function coopCast(id: CoopLevelId): string[] {
  const out: string[] = ['goblin', 'gnome']; // COOP_BASE_CHAR (coopart/coopscene puxam Phaser)
  if (id === COOP_BOSS.level) out.push(COOP_BOSS.char);
  return out;
}

function withCast(d: LevelDef, id: CoopLevelId): LevelDef {
  return { ...d, id, secret: true, coopCast: coopCast(id) } as LevelDef;
}

/** Primeiro índice do coop em LEVELS (as fases ficam na ordem de COOP_LEVEL_IDS). */
export const COOP_START = (() => {
  const at = LEVELS.findIndex((l) => l.id === COOP_LEVEL_IDS[0]);
  if (at >= 0) return at; // módulo recarregado (HMR): não empilha de novo
  const start = LEVELS.length;
  for (const id of COOP_LEVEL_IDS) LEVELS.push(withCast(coopDef(id), id));
  return start;
})();

export const coopIndex = (id: CoopLevelId): number => COOP_START + COOP_LEVEL_IDS.indexOf(id);
export const isCoopIndex = (i: number): boolean => i >= COOP_START && i < COOP_START + COOP_LEVEL_IDS.length;
/** Id da fase do coop no índice (ou undefined fora do coop). */
export const coopIdAt = (i: number): CoopLevelId | undefined => (isCoopIndex(i) ? COOP_LEVEL_IDS[i - COOP_START] : undefined);
