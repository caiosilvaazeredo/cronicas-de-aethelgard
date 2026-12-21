import Phaser from 'phaser';
import { LEVELS } from '../game/level';
import { applyEditable, type Editable } from '../editor/model';

/**
 * Lugar fixo no fim de LEVELS onde a fase da Oficina que está sendo editada ou jogada é escrita
 * (como a sala da dungeon). Fica fora da história e do mapa (`secret`).
 */
export const MAKER_SLOT = LEVELS.length;
LEVELS.push({
  id: 'maker',
  name: 'Oficina',
  theme: 'shore',
  tiles: 'tilemap',
  secret: true,
  screens: [{ segments: [[0, 20, 0]] }, { segments: [[0, 20, 0]] }, { segments: [[0, 20, 0]] }],
  storyStart: [0, 1],
  versusStart: [2, 16],
});

let active: string | null = null;
let back: (() => void) | null = null;

/** Escreve a fase da Oficina no lugar fixo e devolve o índice para o jogo/editor. */
export function mountMaker(uid: string, ed: Editable, name: string): number {
  const def = LEVELS[MAKER_SLOT] as unknown as Record<string, unknown>;
  // Começa limpa (sem sobras da fase anterior) e recebe a nova.
  for (const k of ['theme', 'tiles', 'swamp', 'ember', 'intro', 'winText', 'clearToAdvance']) delete def[k];
  def.theme = 'shore';
  def.tiles = 'tilemap';
  applyEditable(def, ed);
  def.name = name;
  active = uid;
  return MAKER_SLOT;
}

/** Fase da Oficina em jogo/edição (ou null). */
export function activeMaker(): string | null {
  return active;
}

export function isMakerSlot(i: number): boolean {
  return i === MAKER_SLOT;
}

/** Para onde voltar no fim da fase: o editor (teste) ou a Oficina. */
export function setMakerReturn(fn: (() => void) | null): void {
  back = fn;
}

export function makerReturn(scene: Phaser.Scene): void {
  if (back) {
    const f = back;
    back = null;
    f();
  } else scene.scene.start('maker');
}
