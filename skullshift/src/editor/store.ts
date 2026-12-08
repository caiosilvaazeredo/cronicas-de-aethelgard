import { applyEdits, applyEditable, pristineOf, type Editable } from './model';
import { DEFAULT_TARGET, fetchPublished, layerEdits, type Drafts, type EditsFile } from './github';
import { GAME_BUILD } from '../net/version';
import baked from '../data/leveledits.json';

/**
 * Edições de fase em três camadas (a de cima vence):
 * 1. as que vieram com esta versão do jogo (src/data/leveledits.json);
 * 2. as publicadas no GitHub depois desta versão (lidas ao abrir o jogo, guardadas para jogar sem internet);
 * 3. os rascunhos deste navegador (o que foi editado aqui e ainda não foi enviado).
 * Rascunho null = "esta fase volta ao original".
 */
const KEY = 'skullshift.leveledits.v1';
const PUB_KEY = 'skullshift.leveledits.published.v1';

const read = <T>(k: string, fb: T): T => {
  try {
    const raw = window.localStorage.getItem(k);
    return raw ? (JSON.parse(raw) as T) : fb;
  } catch {
    return fb;
  }
};
const write = (k: string, v: unknown): boolean => {
  try {
    window.localStorage.setItem(k, JSON.stringify(v));
    return true;
  } catch {
    return false;
  }
};

/** Rascunhos deste navegador. */
export function loadEdits(): Drafts {
  return read<Drafts>(KEY, {});
}
export function saveEdits(e: Drafts): boolean {
  return write(KEY, e);
}

interface Published {
  /** quando foi lido do GitHub (ms) */
  at: number;
  file: EditsFile;
}
const buildTime = (): number => {
  const t = Date.parse(GAME_BUILD + 'Z');
  return Number.isFinite(t) ? t : 0;
};
const loadPublished = (): Published | null => {
  const p = read<Published | null>(PUB_KEY, null);
  return p && typeof p.at === 'number' && p.file && typeof p.file === 'object' ? p : null;
};

/**
 * O que já vale no jogo para todo mundo, sem os rascunhos. O arquivo do GitHub é uma versão
 * mais nova do mesmo arquivo que veio com o jogo: vale ele, se foi lido depois desta versão.
 */
export function sharedEdits(): EditsFile {
  const p = loadPublished();
  return layerEdits(p && p.at >= buildTime() ? p.file : (baked as Drafts));
}
export function savePublished(f: EditsFile): void {
  write(PUB_KEY, { at: Date.now(), file: f } satisfies Published);
}

/** Fases que já mudaram alguma vez (para voltar ao original quando a edição some). */
const touched = new Set<string>();

/** Aplica nas fases: versão + GitHub + rascunhos. Fases que perderam a edição voltam ao original. */
export function applyStoredEdits(levels: Array<Record<string, unknown>>): void {
  const all = layerEdits(sharedEdits(), loadEdits());
  for (const def of levels) {
    const id = def.id as string;
    if (touched.has(id) && !all[id]) {
      const p = pristineOf(id);
      if (p) applyEditable(def as never, p);
    }
  }
  applyEdits(levels as never, all as Record<string, Editable>);
  for (const id of Object.keys(all)) touched.add(id);
}

/**
 * Ao abrir o jogo: busca no GitHub as fases publicadas depois desta versão (até `timeoutMs`).
 * Se mudou, guarda e reaplica. Sem internet, fica com a última cópia guardada.
 */
export async function refreshPublished(levels: Array<Record<string, unknown>>, timeoutMs = 2500): Promise<boolean> {
  const f = await fetchPublished(DEFAULT_TARGET, timeoutMs);
  if (!f) return false;
  const before = JSON.stringify(sharedEdits());
  savePublished(f);
  if (JSON.stringify(sharedEdits()) === before) return false;
  applyStoredEdits(levels);
  return true;
}
