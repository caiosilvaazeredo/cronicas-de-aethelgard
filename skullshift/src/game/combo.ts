/**
 * Combinações da Oficina (item 12) no jogo: contas do inimigo com asas e do baú, fora do Phaser
 * (a cena só chama). Os dados vêm de `src/editor/combos.ts` (`foeCombo`, `levelChests`).
 *
 * Módulo puro (sem imports).
 */

const TILE = 64;
/** Altura do voo: 1,5 tile acima do chão onde nasceu. */
export const WING_HOVER = TILE * 1.5;
/** Balanço do voo: ½ tile de ponta a ponta, em 2 s. */
export const WING_BOB = TILE / 2;
export const WING_BOB_MS = 2000;
/** Perto do herói (na horizontal), o voador dá um rasante até meio tile do chão (dá para acertar e ser acertado). */
export const WING_SWOOP_DX = 150;
export const WING_SWOOP = TILE / 2;

/**
 * Pés que o voador quer ter agora. `base` = chão onde nasceu; `under` = chão logo abaixo (null =
 * buraco), que só puxa o voo para cima (morro); `phase` desencontra o balanço de vários voadores.
 */
export function hoverFeet(base: number, under: number | null, ms: number, phase = 0, swoop = false): number {
  const floor = under !== null && under < base ? under : base;
  const bob = Math.sin(((ms / WING_BOB_MS) * 2 + phase) * Math.PI) * (WING_BOB / 2);
  return floor - (swoop ? WING_SWOOP : WING_HOVER) + bob;
}

/** Velocidade vertical para chegar aos pés desejados (mola, com teto para não dar tranco). */
export function hoverVy(feet: number, target: number, max = 260): number {
  const v = (target - feet) * 5;
  return Math.max(-max, Math.min(max, v));
}

/** Baú: os pés do herói a ≤ 48 px na horizontal e ≤ 64 px na vertical dos pés do baú abrem. */
export const CHEST_DX = 48;
export const CHEST_DY = 64;
export function chestNear(px: number, pfeet: number, cx: number, cfeet: number): boolean {
  return Math.abs(px - cx) <= CHEST_DX && Math.abs(pfeet - cfeet) <= CHEST_DY;
}

/** Onde cai o item carregado: um pouco atrás do inimigo, para não ficar em cima do item que ele já solta. */
export function carryDropX(x: number, facing: number, hasDrop: boolean): number {
  return hasDrop ? x - (facing < 0 ? -1 : 1) * 40 : x;
}
