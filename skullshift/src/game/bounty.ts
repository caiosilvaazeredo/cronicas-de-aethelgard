import publicKey from '../data/bountykey.json';
import baked from '../data/premios.json';
import { DEFAULT_TARGET, rawUrl, type RepoTarget } from '../editor/github';
import { storageFailed } from './health';
import { setSkin } from './ossianskin';

/**
 * Caça às falhas: a pessoa conta uma falha, o dev reconhece e corrige, e só então sai o prêmio
 * (conquistas e a roupa do Ossian). O jogo não tem servidor e o código é público; por isso o prêmio é
 * um texto ASSINADO pelo dev (ECDSA P-256), ligado ao código do jogador e ao número da falha. Aqui
 * só existe a chave pública: dá para conferir, não para criar.
 *
 * O save guarda o prêmio assinado, nunca um "liberado: sim", e confere tudo de novo ao abrir.
 * O limite: quem altera o próprio código do jogo consegue ver a roupa no próprio aparelho.
 *
 * Formatos (os mesmos de scripts/bounty/comum.cjs, e um teste liga os dois):
 *   prêmio  SKB1.<base64url {f,g,p}>.<base64url assinatura>
 *   lista   SKL1.<base64url {n,premios,revogados}>.<base64url assinatura>
 */

// ---------- código do jogador ----------

const enc = new TextEncoder();
const subtle = (): SubtleCrypto | undefined => globalThis.crypto?.subtle;
/** Este navegador sabe conferir assinaturas? (fora de https o navegador não oferece) */
export const canVerify = (): boolean => !!subtle();

const toB64u = (b: Uint8Array): string => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
function fromB64u(s: string): Uint8Array<ArrayBuffer> | null {
  if (!/^[\w-]+$/.test(s)) return null;
  try {
    const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
    const out = new Uint8Array(new ArrayBuffer(bin.length));
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  } catch {
    return null;
  }
}
const sha = async (s: string): Promise<Uint8Array> => new Uint8Array(await subtle()!.digest('SHA-256', enc.encode(s)));

/** Letras sem I, L, O e U: ninguém confunde ao ler em voz alta. */
const ABC = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
function base32(b: Uint8Array, n: number): string {
  let out = '';
  let acc = 0;
  let bits = 0;
  for (const v of b) {
    acc = (acc << 8) | v;
    bits += 8;
    while (bits >= 5 && out.length < n) {
      bits -= 5;
      out += ABC[(acc >> bits) & 31];
    }
    acc &= (1 << bits) - 1;
  }
  return out;
}

/**
 * O código que vai no relato sai de um segredo que fica no aparelho. Como o relato é público, só o
 * código não basta para ninguém ficar com o prêmio de outra pessoa: o jogo refaz a conta a partir
 * do segredo guardado.
 */
export async function codeOf(secret: string): Promise<string> {
  const c = base32(await sha(`skullshift-jogador|${secret}`), 16);
  return `SK-${c.replace(/(.{4})(?=.)/g, '$1-')}`;
}
/** O jogador deste prêmio, sem dizer quem é: depende também do número da falha. */
export const seatOf = async (code: string, bug: string): Promise<string> => toB64u(await sha(`skullshift-premio|${code}|${bug}`)).slice(0, 22);

// ---------- prêmio e lista assinados ----------

export type Severity = 'baixa' | 'media' | 'alta' | 'critica';
const SEVERITIES: Severity[] = ['baixa', 'media', 'alta', 'critica'];
export interface Prize {
  /** Número da falha (F-0001). */
  f: string;
  /** Gravidade. */
  g: Severity;
  /** De quem é (seatOf). */
  p: string;
}
export interface PrizeList {
  /** Sobe a cada publicação: uma lista mais velha nunca substitui a mais nova. */
  n: number;
  premios: string[];
  /** "F-0001:<p>" dos prêmios desfeitos. */
  revogados: string[];
}
export const prizeId = (z: Prize): string => `${z.f}:${z.p}`;

let keyJwk = publicKey as JsonWebKey | null;
let keyP: Promise<CryptoKey | null> | undefined;
/** A chave do dev já existe? Sem ela o prêmio aparece como "em breve". */
export const bountyOpen = (): boolean => !!keyJwk;
/** Só para testes: troca a chave pública. */
export function setKeyForTest(k: JsonWebKey | null): void {
  keyJwk = k;
  keyP = undefined;
}
function key(): Promise<CryptoKey | null> {
  return (keyP ??= (async () => {
    const s = subtle();
    if (!keyJwk || !s) return null;
    try {
      const { kty, crv, x, y } = keyJwk;
      return await s.importKey('jwk', { kty, crv, x, y }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
    } catch {
      return null;
    }
  })());
}

/** Confere a assinatura de um texto `<tipo>.<corpo>.<assinatura>` e devolve o corpo. */
async function open(text: string, kind: 'SKB1' | 'SKL1'): Promise<unknown> {
  const m = /^(SK[BL]1)\.([\w-]+)\.([\w-]+)$/.exec(text);
  const k = await key();
  if (!m || m[1] !== kind || !k) return null;
  const sig = fromB64u(m[3]);
  const body = fromB64u(m[2]);
  if (!sig || sig.length !== 64 || !body) return null;
  try {
    if (!(await subtle()!.verify({ name: 'ECDSA', hash: 'SHA-256' }, k, sig, enc.encode(`${kind}.${m[2]}`)))) return null;
    return JSON.parse(new TextDecoder().decode(body));
  } catch {
    return null;
  }
}

export async function openPrize(text: string): Promise<Prize | null> {
  const z = (await open(text, 'SKB1')) as Prize | null;
  return z && /^F-\d{4,}$/.test(z.f) && SEVERITIES.includes(z.g) && typeof z.p === 'string' && z.p.length === 22 ? z : null;
}
export async function openList(text: unknown): Promise<PrizeList | null> {
  const l = typeof text === 'string' ? ((await open(text, 'SKL1')) as PrizeList | null) : null;
  return l && Number.isInteger(l.n) && Array.isArray(l.premios) && Array.isArray(l.revogados) ? l : null;
}

// ---------- o que fica guardado ----------

interface Saved {
  v: 1;
  secret: string;
  /** Prêmios assinados, como vieram. */
  prizes: string[];
  /** Última lista assinada vista. */
  list: string | null;
  /** Quer vestir a roupa? */
  wear: boolean;
}
const KEY = 'skullshift.bounty.v1';
const BAK = 'skullshift.bounty.bak.v1';

const isSecret = (s: unknown): s is string => typeof s === 'string' && /^[\w-]{22}$/.test(s);
function parse(raw: string | null | undefined): Saved | null {
  try {
    const d = JSON.parse(raw ?? '') as Partial<Saved> | null;
    if (!d || !isSecret(d.secret)) return null;
    return { v: 1, secret: d.secret, prizes: Array.isArray(d.prizes) ? d.prizes.filter((x): x is string => typeof x === 'string').slice(0, 500) : [], list: typeof d.list === 'string' ? d.list : null, wear: d.wear !== false };
  } catch {
    return null;
  }
}

/** Segunda cópia num lugar diferente do navegador (IndexedDB): o localStorage pode ser apagado ou estragar sozinho. */
function idb(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest): Promise<unknown> {
  return new Promise((ok) => {
    try {
      const o = indexedDB.open('skullshift-bounty', 1);
      o.onupgradeneeded = () => o.result.createObjectStore('kv');
      o.onerror = o.onblocked = () => ok(undefined);
      o.onsuccess = () => {
        const r = run(o.result.transaction('kv', mode).objectStore('kv'));
        r.onsuccess = () => (ok(r.result), o.result.close());
        r.onerror = () => (ok(undefined), o.result.close());
      };
    } catch {
      ok(undefined);
    }
  });
}

let saved: Saved | null = null;
let code = '';
function store(): void {
  if (!saved) return;
  const t = JSON.stringify(saved);
  try {
    window.localStorage.setItem(KEY, t);
    window.localStorage.setItem(BAK, t);
  } catch (e) {
    storageFailed(e);
  }
  void idb('readwrite', (s) => s.put(t, KEY));
}
async function load(): Promise<void> {
  let raw: string | null = null;
  let bak: string | null = null;
  try {
    raw = window.localStorage.getItem(KEY);
    bak = window.localStorage.getItem(BAK);
  } catch {
    /* sem armazenamento */
  }
  const main = parse(raw);
  saved = main ?? parse(bak) ?? parse((await idb('readonly', (s) => s.get(KEY))) as string | undefined);
  // A principal sumiu ou estragou: refaz a partir da cópia.
  if (saved && !main) store();
  code = saved && canVerify() ? await codeOf(saved.secret) : '';
}

/** O código deste jogador (criado agora, se pedirem e ainda não houver). */
export async function playerCode(make = false): Promise<string> {
  if (!saved && make && canVerify()) {
    saved = { v: 1, secret: toB64u(crypto.getRandomValues(new Uint8Array(16))), prizes: [], list: null, wear: true };
    store();
    code = await codeOf(saved.secret);
  }
  return code;
}
/** Chave de recuperação: leva os prêmios para outro aparelho. Não é para mostrar a ninguém. */
export const recoveryKey = (): string => (saved ? `SKR1.${saved.secret}` : '');
/** Troca este jogador pelo da chave (os prêmios já colados ficam e são conferidos de novo). */
export async function restore(text: string): Promise<boolean> {
  const m = /^\s*SKR1\.([\w-]{22})\s*$/.exec(text);
  if (!m || !canVerify()) return false;
  saved = { v: 1, secret: m[1], prizes: saved?.prizes ?? [], list: saved?.list ?? null, wear: true };
  store();
  code = await codeOf(saved.secret);
  await recheck();
  return true;
}

// ---------- prêmios que valem agora ----------

let valid: Prize[] = [];
export const prizes = (): readonly Prize[] => valid;
export const hasBigPrize = (): boolean => valid.some((z) => z.g === 'alta' || z.g === 'critica');
export const skinWorn = (): boolean => !!saved?.wear;
export function wearSkin(on: boolean): void {
  if (!saved || !valid.length) return;
  saved.wear = on;
  store();
  setSkin(on);
}

/** A lista mais nova entre a guardada e a que veio com o jogo. */
async function bestList(): Promise<PrizeList | null> {
  const a = await openList(saved?.list);
  const b = await openList((baked as { lista: unknown }).lista);
  return a && (!b || a.n >= b.n) ? a : b;
}

/** Confere tudo de novo, do zero, a partir dos textos assinados. */
async function recheck(): Promise<void> {
  const out = new Map<string, Prize>();
  if (saved && code) {
    const list = await bestList();
    for (const t of new Set([...saved.prizes, ...(list?.premios ?? [])])) {
      const z = await openPrize(t);
      if (!z || out.has(z.f) || list?.revogados.includes(prizeId(z))) continue;
      if (z.p === (await seatOf(code, z.f))) out.set(z.f, z);
    }
  }
  valid = [...out.values()].sort((a, b) => a.f.localeCompare(b.f));
  setSkin(valid.length > 0 && !!saved?.wear);
}

export type ClaimResult = 'ok' | 'closed' | 'unsupported' | 'bad' | 'other' | 'repeat' | 'revoked';
/** A pessoa colou um prêmio. */
export async function claim(text: string): Promise<ClaimResult> {
  if (!keyJwk) return 'closed';
  if (!canVerify()) return 'unsupported';
  const t = text.replace(/\s+/g, '');
  const z = await openPrize(t);
  if (!z) return 'bad';
  if (!saved || z.p !== (await seatOf(code, z.f))) return 'other';
  if ((await bestList())?.revogados.includes(prizeId(z))) return 'revoked';
  if (valid.some((v) => v.f === z.f)) return 'repeat';
  saved.prizes = [...saved.prizes, t];
  store();
  await recheck();
  return valid.some((v) => v.f === z.f) ? 'ok' : 'bad';
}

/** Onde a lista publicada mora: ao lado das fases editadas, no mesmo repositório e ramo desta versão. */
export const prizesTarget = (t: RepoTarget = DEFAULT_TARGET): RepoTarget => ({ ...t, path: t.path.replace(/[^/]+$/, 'premios.json') });

/**
 * Busca a lista assinada no repositório. Só para quem já tem código (quem nunca relatou nada não faz
 * esta consulta). A lista inteira vem e a conta é feita aqui: o GitHub não fica sabendo de quem é.
 */
export async function refreshPrizes(timeoutMs = 4000): Promise<boolean> {
  if (!saved || !keyJwk || !canVerify()) return false;
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const r = await fetch(rawUrl(prizesTarget()), { cache: 'no-cache', signal: ctl.signal });
    if (!r.ok) return false;
    const text = ((await r.json()) as { lista?: unknown }).lista;
    const got = await openList(text);
    const now = await bestList();
    if (!got || (now && got.n <= now.n)) return false;
    saved.list = text as string;
    store();
    await recheck();
    return true;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

let started: Promise<void> | undefined;
/** Ao abrir o jogo: confere o que está guardado e, sem segurar nada, busca a lista. */
export function initBounty(): Promise<void> {
  return (started ??= load()
    .then(recheck)
    .then(() => void refreshPrizes())
    .catch(() => undefined));
}
/** Só para testes: como se o jogo abrisse de novo. */
export function reopenForTest(): Promise<void> {
  started = undefined;
  saved = null;
  code = '';
  valid = [];
  return initBounty();
}
