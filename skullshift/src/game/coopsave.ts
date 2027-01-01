import { storageFailed } from './health';
import { COOP_LEVEL_IDS, type CoopLevelId } from '../data/coop';
import type { CoopDifficulty } from './coop';

/**
 * Save do modo coop "O Elo Partido" (docs/coop/ARQUITETURA.md §5). Chave própria, FORA dos 3 slots da
 * história: `progress.ts` não muda e o coop nunca mexe no save da caveira.
 *
 * - Leitura tolerante: JSON ruim, campo de tipo errado ou id desconhecido → valor padrão (nunca lança).
 * - Sem `localStorage` (ou gravação recusada: sem espaço, navegador bloqueando) vale a reserva em memória
 *   enquanto a página estiver aberta, como em progress.ts (reescrito aqui para não depender das funções
 *   privadas de lá). O aviso de save falho é o mesmo (`storageFailed`).
 * - Liberação: `coop_1` sempre; cada fase libera a seguinte; `coop_3` libera `coop_4` e também o `coop_boss` (quem já
 *   tinha o troll aberto antes de a fase 4 existir não o perde).
 * - Online: os dois aparelhos chamam markCoopDone, cada um no próprio save (a cena decide); este arquivo não sabe de rede.
 */

export interface CoopSave {
  v: 1;
  done: CoopLevelId[];
  diff: CoopDifficulty;
  seenIntro: boolean;
  /** Melhor tempo (s) por fase. */
  best?: Partial<Record<CoopLevelId, number>>;
  /** Presentes já achados por fase (índices). */
  gifts?: Partial<Record<CoopLevelId, number[]>>;
}

/** Presentes por fase. */
export const COOP_GIFTS = 3;

export const COOP_SAVE_KEY = 'skullshift.coop.v1';

const DIFFS: readonly CoopDifficulty[] = ['easy', 'normal', 'hard'];
const isId = (x: unknown): x is CoopLevelId => typeof x === 'string' && (COOP_LEVEL_IDS as string[]).includes(x);

export const defaultCoopSave = (): CoopSave => ({ v: 1, done: [], diff: 'normal', seenIntro: false });

const memory = new Map<string, string>();
let failed = false;

function store(): Storage | undefined {
  try {
    return typeof window !== 'undefined' ? window.localStorage : undefined;
  } catch {
    return undefined;
  }
}

function readRaw(): string | null {
  if (failed) return memory.get(COOP_SAVE_KEY) ?? null;
  try {
    const v = store()?.getItem(COOP_SAVE_KEY);
    if (v !== undefined && v !== null) return v;
  } catch {
    /* sem acesso: usa a memória */
  }
  return memory.get(COOP_SAVE_KEY) ?? null;
}

function writeRaw(v: string): void {
  memory.set(COOP_SAVE_KEY, v);
  const s = store();
  if (!s) return;
  try {
    s.setItem(COOP_SAVE_KEY, v);
    failed = false;
  } catch (e) {
    failed = true;
    storageFailed(e);
  }
}

/** Limpa e corrige qualquer coisa lida do disco. */
export function sanitizeCoop(raw: unknown): CoopSave {
  const d = defaultCoopSave();
  if (!raw || typeof raw !== 'object') return d;
  const o = raw as Record<string, unknown>;
  const done = Array.isArray(o.done) ? o.done.filter(isId) : [];
  d.done = COOP_LEVEL_IDS.filter((id) => done.includes(id));
  if (DIFFS.includes(o.diff as CoopDifficulty)) d.diff = o.diff as CoopDifficulty;
  d.seenIntro = o.seenIntro === true;
  if (o.best && typeof o.best === 'object') {
    const best: Partial<Record<CoopLevelId, number>> = {};
    for (const [k, v] of Object.entries(o.best as Record<string, unknown>))
      if (isId(k) && typeof v === 'number' && Number.isFinite(v) && v > 0) best[k] = v;
    if (Object.keys(best).length) d.best = best;
  }
  if (o.gifts && typeof o.gifts === 'object') {
    const gifts: Partial<Record<CoopLevelId, number[]>> = {};
    for (const [k, v] of Object.entries(o.gifts as Record<string, unknown>)) {
      if (!isId(k) || !Array.isArray(v)) continue;
      const got = [...new Set(v.filter((n): n is number => Number.isInteger(n) && n >= 0 && n < COOP_GIFTS))].sort();
      if (got.length) gifts[k] = got;
    }
    if (Object.keys(gifts).length) d.gifts = gifts;
  }
  return d;
}

export function loadCoop(): CoopSave {
  const raw = readRaw();
  if (!raw) return defaultCoopSave();
  try {
    return sanitizeCoop(JSON.parse(raw));
  } catch {
    return defaultCoopSave();
  }
}

export function saveCoop(s: CoopSave): void {
  writeRaw(JSON.stringify(sanitizeCoop(s)));
}

/** Fase vencida (e o tempo, se melhor). */
export function markCoopDone(id: CoopLevelId, timeS?: number): CoopSave {
  const s = loadCoop();
  if (!s.done.includes(id)) s.done = COOP_LEVEL_IDS.filter((x) => x === id || s.done.includes(x));
  if (timeS !== undefined && Number.isFinite(timeS) && timeS > 0) {
    const best = s.best ?? {};
    if (!(best[id]! > 0) || timeS < best[id]!) best[id] = Math.round(timeS * 10) / 10;
    s.best = best;
  }
  saveCoop(s);
  return s;
}

/** Presente `i` da fase achado (vale mesmo que a dupla caia depois). */
export function markCoopGift(id: CoopLevelId, i: number): void {
  const s = loadCoop();
  saveCoop({ ...s, gifts: { ...s.gifts, [id]: [...(s.gifts?.[id] ?? []), i] } });
}

/** coop_1 sempre aberta; as outras quando a anterior (na ordem de COOP_LEVEL_IDS) foi vencida; o troll, já depois de coop_3. */
export function coopUnlocked(id: CoopLevelId, s: CoopSave = loadCoop()): boolean {
  const i = COOP_LEVEL_IDS.indexOf(id);
  if (i < 0) return false;
  if (id === 'coop_boss' && s.done.includes('coop_3')) return true;
  return i === 0 || s.done.includes(COOP_LEVEL_IDS[i - 1]) || s.done.includes(id);
}

export function setCoopDiff(diff: CoopDifficulty): void {
  const s = loadCoop();
  s.diff = diff;
  saveCoop(s);
}

export function markCoopIntroSeen(): void {
  const s = loadCoop();
  s.seenIntro = true;
  saveCoop(s);
}

/** Campanha da v1 vencida (o chefe). */
export const coopFinished = (s: CoopSave = loadCoop()): boolean => s.done.includes('coop_boss');
