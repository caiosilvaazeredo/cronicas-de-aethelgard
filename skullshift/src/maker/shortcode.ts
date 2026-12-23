/**
 * Código curto da Oficina (item 3): 9 caracteres legíveis (ex.: `KXP-4M2-9QA`) para achar uma fase
 * **guardada neste navegador**. Sem servidor, o código curto é só um apelido local: um índice em
 * `localStorage` (`skullshift.maker.short.v1`) liga o código ao uid da fase. Em outro navegador ou
 * computador ele não existe — para levar a fase, continua valendo o código longo `SKS1-`.
 *
 * O código nasce de um resumo (hash) do código longo da fase; uma fase tem um código curto só
 * (pedir de novo devolve o mesmo, mesmo depois de editar: ele aponta para a fase, não para a
 * versão). Fase apagada → o código deixa de valer (sai do índice na próxima leitura).
 *
 * Alfabeto sem 0/O/1/I (32 símbolos); a leitura aceita minúsculas, espaços e hífens.
 */

export const SHORT_KEY = 'skullshift.maker.short.v1';
export const SHORT_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const SHORT_LEN = 9;
/** Entradas no índice (as mais antigas saem). */
export const SHORT_MAX = 120;

export interface ShortEntry {
  /** Código (9 símbolos, sem hífens). */
  s: string;
  /** Uid da fase (`MakerLevel.uid`). */
  u: string;
  at: number;
}

const RE = new RegExp(`^[${SHORT_ALPHABET}]{${SHORT_LEN}}$`);

function fnv(text: string, seed: number): number {
  let h = seed >>> 0;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

/** 9 símbolos a partir de um texto (45 bits de dois resumos FNV-1a). `salt` muda o resultado (colisão). */
export function shortFrom(text: string, salt = 0): string {
  const a = fnv(`${salt}|${text}`, 0x811c9dc5);
  const b = fnv(`${text}|${salt}`, 0x9747b28c);
  let out = '';
  // 5 símbolos de `a` (25 bits) + 4 de `b` (20 bits).
  for (let i = 0; i < 5; i++) out += SHORT_ALPHABET[(a >>> (i * 5)) & 31];
  for (let i = 0; i < 4; i++) out += SHORT_ALPHABET[(b >>> (i * 5)) & 31];
  return out;
}

/** Para mostrar: `KXP4M29QA` → `KXP-4M2-9QA`. */
export function formatShort(s: string): string {
  return `${s.slice(0, 3)}-${s.slice(3, 6)}-${s.slice(6, 9)}`;
}

/** O que o jogador digitou → código normalizado, ou null se não é um código curto. */
export function parseShort(input: unknown): string | null {
  if (typeof input !== 'string') return null;
  const s = input.toUpperCase().replace(/[\s\-–—.]/g, '');
  return RE.test(s) ? s : null;
}

/** Parece um código curto (e não um longo)? O hub usa para decidir como ler o que foi colado. */
export const looksShort = (input: string): boolean => parseShort(input) !== null;

/** Índice limpo: entradas bem formadas, sem código nem uid repetido, até `SHORT_MAX` (mais novas ficam). */
export function saneShortIndex(v: unknown): ShortEntry[] {
  if (!Array.isArray(v)) return [];
  const seenS = new Set<string>();
  const seenU = new Set<string>();
  const list = v
    .filter((x): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x))
    .map((x) => ({ s: x.s, u: x.u, at: typeof x.at === 'number' && Number.isFinite(x.at) ? x.at : 0 }))
    .filter((x): x is ShortEntry => typeof x.s === 'string' && RE.test(x.s) && typeof x.u === 'string' && x.u.length > 0 && x.u.length <= 40)
    .sort((a, b) => b.at - a.at);
  const out: ShortEntry[] = [];
  for (const e of list) {
    if (seenS.has(e.s) || seenU.has(e.u) || out.length >= SHORT_MAX) continue;
    seenS.add(e.s);
    seenU.add(e.u);
    out.push(e);
  }
  return out;
}

/**
 * Código curto da fase `uid` no índice (puro): devolve o que já existe, ou cria a partir de
 * `longCode` (resumo; com colisão, tenta outro `salt`). Devolve o índice novo e o código.
 */
export function shortAssign(index: ShortEntry[], uid: string, longCode: string, now: number = Date.now()): { index: ShortEntry[]; code: string } {
  const had = index.find((e) => e.u === uid);
  if (had) return { index, code: had.s };
  let salt = 0;
  let code = shortFrom(longCode, salt);
  while (index.some((e) => e.s === code)) code = shortFrom(longCode, ++salt);
  return { index: saneShortIndex([{ s: code, u: uid, at: now }, ...index]), code };
}

/** Uid da fase de um código (puro), só se a fase ainda existe (`exists`). */
export function shortLookup(index: ShortEntry[], input: string, exists: (uid: string) => boolean): string | null {
  const s = parseShort(input);
  if (!s) return null;
  const e = index.find((x) => x.s === s);
  return e && exists(e.u) ? e.u : null;
}

// ---------- armazenamento (o hub chama) ----------

function readIndex(): ShortEntry[] {
  try {
    return saneShortIndex(JSON.parse(window.localStorage.getItem(SHORT_KEY) ?? 'null'));
  } catch {
    return [];
  }
}
function writeIndex(list: ShortEntry[]): boolean {
  try {
    window.localStorage.setItem(SHORT_KEY, JSON.stringify(list));
    return true;
  } catch {
    return false;
  }
}

/** Código curto (sem hífens) da fase; cria e grava se ainda não tinha. Null se o armazenamento recusou. */
export function shortFor(uid: string, longCode: string): string | null {
  const r = shortAssign(readIndex(), uid, longCode);
  return writeIndex(r.index) ? r.code : null;
}

/** O código curto que a fase já tem (sem criar), ou null. */
export function shortOf(uid: string): string | null {
  return readIndex().find((e) => e.u === uid)?.s ?? null;
}

/**
 * Uid da fase de um código digitado, ou null (código inválido, de outro navegador ou de fase
 * apagada). Entradas de fases que não existem mais saem do índice.
 */
export function resolveShort(input: string, exists: (uid: string) => boolean): string | null {
  const list = readIndex();
  const alive = list.filter((e) => exists(e.u));
  if (alive.length !== list.length) writeIndex(alive);
  return shortLookup(alive, input, exists);
}
