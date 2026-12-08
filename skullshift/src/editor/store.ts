import { applyEdits, type Editable } from './model';
import baked from '../data/leveledits.json';

/** Edições feitas no editor, guardadas neste navegador (por id de fase). */
const KEY = 'skullshift.leveledits.v1';

export function loadEdits(): Record<string, Editable> {
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Record<string, Editable>) : {};
  } catch {
    return {};
  }
}

export function saveEdits(e: Record<string, Editable>): boolean {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(e));
    return true;
  } catch {
    return false;
  }
}

/**
 * Na abertura do jogo: aplica nas fases as edições que vieram junto com o jogo
 * (src/data/leveledits.json, exportadas do editor) e depois as deste navegador.
 */
export function applyStoredEdits(levels: Array<Record<string, unknown>>): void {
  applyEdits(levels as never, { ...(baked as Record<string, Editable>), ...loadEdits() });
}
