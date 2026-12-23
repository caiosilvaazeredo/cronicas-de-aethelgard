/**
 * Bolsa de trechos (item 9 da Oficina): guardar um trecho selecionado no editor, com nome, e
 * colar em qualquer fase depois (até em outro dia). Fica só neste navegador, em `localStorage`
 * (`skullshift.editor.bag.v1`); não vai no código da fase.
 *
 * Cada trecho é um `Clip` (o mesmo formato do copiar/colar de `tools.ts`): colar usa `pasteEls`,
 * que já põe cada peça dentro da fase e descarta placa repetida e segundo item secreto. Peças que
 * a fase de destino não aceita (quebra-cabeça/casa assombrada sem esses sistemas) somem ao gravar
 * (`writeElements`), e tudo passa por `saneEditable` quando a fase é guardada.
 *
 * Funções puras sobre `BagItem[]` + `loadBag`/`saveBag` (o editor chama). Lixo guardado vira vazio.
 */
import type { Clip } from './tools';
import type { Kind } from './model';

export const BAG_KEY = 'skullshift.editor.bag.v1';
/** Trechos guardados. */
export const BAG_MAX = 12;
/** Peças por trecho. */
export const BAG_ITEMS_MAX = 200;
/** Nome do trecho (letras). */
export const BAG_NAME_MAX = 24;
/** Tamanho da bolsa inteira em JSON (o armazenamento do navegador é pequeno). */
export const BAG_BYTES_MAX = 120_000;
/** Largura máxima de um trecho (tiles = 40 cenários). */
const DG_MAX = 799;

export interface BagItem {
  /** Identificador (letras minúsculas e números, até 16). */
  id: string;
  name: string;
  /** Quando foi guardado (ms). */
  at: number;
  clip: Clip;
}

/** Peças que entram na bolsa (os inícios da fase nunca: cada fase tem os seus). */
const KINDS = new Set<Kind>([
  'seg', 'float', 'deco', 'enemy', 'story', 'versus', 'hanger', 'sign', 'secret', 'wind',
  'gift', 'ladder', 'spring', 'switch', 'block', 'stone', 'tree', 'sheep', 'crab',
  'hdoor', 'lever', 'ghost', 'crumble', 'candle', 'trigger', 'chest',
]);

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const prim = (v: unknown) => v === null || (['string', 'number', 'boolean'].includes(typeof v) && (typeof v !== 'number' || Number.isFinite(v)));
/** Dado de peça: número (gancho), tupla de valores simples, ou objeto raso (valores simples ou listas deles). */
const dataOk = (v: unknown): boolean =>
  (typeof v === 'number' && Number.isFinite(v)) ||
  (Array.isArray(v) && v.length <= 8 && v.every(prim)) ||
  (isObj(v) && Object.keys(v).length <= 16 && Object.values(v).every((x) => prim(x) || (Array.isArray(x) && x.length <= 8 && x.every(prim))));

/** Nome limpo (sem quebras, até 24 letras); vazio → "Trecho". */
export function bagName(v: unknown): string {
  const s = typeof v === 'string' ? Array.from(v.replace(/\s+/g, ' ').trim()).slice(0, BAG_NAME_MAX).join('').trim() : '';
  return s || 'Trecho';
}

/** Trecho limpo (só peças conhecidas com dado simples; posição inteira e nos limites) ou null se vazio. */
export function saneClip(v: unknown): Clip | null {
  if (!isObj(v) || !Array.isArray(v.items)) return null;
  const items: Clip['items'] = [];
  for (const it of v.items) {
    if (items.length >= BAG_ITEMS_MAX) break;
    if (!isObj(it) || typeof it.kind !== 'string' || !KINDS.has(it.kind as Kind) || !dataOk(it.data)) continue;
    if (typeof it.dg !== 'number' || !Number.isFinite(it.dg) || typeof it.h !== 'number' || !Number.isFinite(it.h)) continue;
    const len = typeof it.len === 'number' && Number.isFinite(it.len) ? Math.min(20, Math.max(1, Math.round(it.len))) : undefined;
    items.push({ kind: it.kind as Kind, dg: Math.min(DG_MAX, Math.max(0, Math.round(it.dg))), h: Math.min(9, Math.max(-2, Math.round(it.h))), ...(len !== undefined ? { len } : {}), data: JSON.parse(JSON.stringify(it.data)) });
  }
  return items.length ? { items } : null;
}

/** Bolsa limpa: itens bons, ids sem repetir, até 12, cabendo no tamanho máximo (os mais novos ficam). */
export function saneBag(v: unknown): BagItem[] {
  if (!Array.isArray(v)) return [];
  const out: BagItem[] = [];
  const ids = new Set<string>();
  for (const x of v) {
    if (out.length >= BAG_MAX) break;
    if (!isObj(x) || typeof x.id !== 'string' || !/^[a-z0-9]{1,16}$/.test(x.id) || ids.has(x.id)) continue;
    const clip = saneClip(x.clip);
    if (!clip) continue;
    ids.add(x.id);
    out.push({ id: x.id, name: bagName(x.name), at: typeof x.at === 'number' && Number.isFinite(x.at) ? x.at : 0, clip });
  }
  out.sort((a, b) => b.at - a.at);
  while (out.length && JSON.stringify(out).length > BAG_BYTES_MAX) out.pop();
  return out;
}

export type BagAddResult = { ok: true; bag: BagItem[]; item: BagItem } | { ok: false; reason: 'empty' | 'full' | 'big' };

/**
 * Guarda um trecho (no topo). `full` = já há 12 (o editor pede para apagar um); `big` = não cabe no
 * tamanho máximo (ou tem peças demais); `empty` = nada que dê para guardar.
 */
export function bagAdd(bag: BagItem[], name: string, clip: Clip, now: number = Date.now()): BagAddResult {
  if (Array.isArray(clip?.items) && clip.items.length > BAG_ITEMS_MAX) return { ok: false, reason: 'big' };
  const c = saneClip(clip);
  if (!c) return { ok: false, reason: 'empty' };
  if (bag.length >= BAG_MAX) return { ok: false, reason: 'full' };
  let id = now.toString(36).slice(-10);
  while (bag.some((b) => b.id === id)) id = (parseInt(id, 36) + 1).toString(36).slice(-10);
  const item: BagItem = { id, name: bagName(name), at: now, clip: c };
  const next = [item, ...bag];
  if (JSON.stringify(next).length > BAG_BYTES_MAX) return { ok: false, reason: 'big' };
  return { ok: true, bag: next, item };
}

export function bagRemove(bag: BagItem[], id: string): BagItem[] {
  return bag.filter((b) => b.id !== id);
}

export function bagRename(bag: BagItem[], id: string, name: string): BagItem[] {
  return bag.map((b) => (b.id === id ? { ...b, name: bagName(name) } : b));
}

/** Largura do trecho em tiles (para a miniatura e para colar ao lado). */
export function clipWidth(clip: Clip): number {
  return clip.items.reduce((w, i) => Math.max(w, i.dg + (i.len ?? 1)), 0);
}

export function loadBag(): BagItem[] {
  try {
    return saneBag(JSON.parse(window.localStorage.getItem(BAG_KEY) ?? 'null'));
  } catch {
    return [];
  }
}

/** Falso se o armazenamento recusou. */
export function saveBag(bag: BagItem[]): boolean {
  try {
    window.localStorage.setItem(BAG_KEY, JSON.stringify(bag));
    return true;
  } catch {
    return false;
  }
}
