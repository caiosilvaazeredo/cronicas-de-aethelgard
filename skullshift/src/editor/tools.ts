/**
 * Ferramentas do editor (sem Phaser e sem DOM), inspiradas nos editores de referência:
 * - seleção de vários elementos, mover/apagar em grupo, copiar e colar (Super Mario Maker 2:
 *   "multigrab" e cópia);
 * - pincel e borracha de chão por coluna (Tiled, LDtk: pintar o terreno em vez de montar blocos);
 * - cenários: inserir, duplicar, apagar e trocar de lugar (Lönn/Celeste: salas);
 * - código de compartilhamento de uma fase (Mario Maker: código do nível).
 */
import { SCREEN_TILES, groundAtEl, hasHeight, moveElement, screenCount, type El, type Editable } from './model';
import { sig } from '../maker/store';

/* eslint-disable @typescript-eslint/no-explicit-any */
type AnyDef = Record<string, any>;

const clone = <T>(x: T): T => (x === undefined ? x : JSON.parse(JSON.stringify(x)));
const nextId = (els: El[]) => els.reduce((m, e) => Math.max(m, e.id), -1) + 1;
/** Tile global do começo do elemento. */
export const gOf = (e: { screen: number; tile: number }) => e.screen * SCREEN_TILES + e.tile;
const pinned = (e: El) => e.kind === 'start' || e.kind === 'vstart';

/** Altura em que o elemento aparece (os sem altura própria ficam em cima do chão). */
export function shownH(els: El[], e: El): number {
  // Item de história/versus sem altura própria fica em cima do chão (como no jogo).
  const free = (e.kind === 'story' || e.kind === 'versus') && Array.isArray(e.data) && (e.data as unknown[])[2] == null;
  if (!free && (hasHeight(e.kind) || e.kind === 'seg' || e.kind === 'float')) return e.h;
  return groundAtEl(els, e.screen, e.tile) ?? 0;
}

/** Elementos dentro do retângulo (tiles globais g0..g1, alturas h0..h1), pelo canto de baixo. */
export function inRect(els: El[], g0: number, g1: number, h0: number, h1: number): number[] {
  const [a, b] = [Math.min(g0, g1), Math.max(g0, g1)];
  const [lo, hi] = [Math.min(h0, h1), Math.max(h0, h1)];
  return els
    .filter((e) => {
      const x0 = gOf(e);
      const x1 = x0 + (e.len ?? 1);
      const h = shownH(els, e);
      // Chão: conta a altura do topo; trecho precisa estar todo dentro na horizontal.
      return x0 >= Math.floor(a) && x1 <= Math.ceil(b) + 0.001 && h >= Math.floor(lo) && h <= Math.ceil(hi);
    })
    .map((e) => e.id);
}

/** Move um grupo de dg tiles e dh de altura (cada um fica dentro da fase/cenário). */
export function moveMany(def: AnyDef, els: El[], ids: number[], dg: number, dh: number): El[] {
  let out = els;
  for (const id of ids) {
    const e = out.find((x) => x.id === id);
    if (!e) continue;
    out = moveElement(def, out, id, gOf(e) + dg, e.h + dh);
  }
  return out;
}

/** Apaga um grupo (os inícios da fase ficam). */
export function removeMany(els: El[], ids: number[]): El[] {
  const set = new Set(ids);
  return els.filter((e) => !set.has(e.id) || pinned(e));
}

/** Cópia de elementos, com posição relativa ao canto de baixo à esquerda do grupo. */
export interface Clip {
  items: Array<{ kind: El['kind']; dg: number; h: number; len?: number; data: unknown }>;
}

export function copyEls(els: El[], ids: number[]): Clip {
  const pick = els.filter((e) => ids.includes(e.id) && !pinned(e));
  const g0 = Math.min(...pick.map(gOf));
  return { items: pick.map((e) => ({ kind: e.kind, dg: gOf(e) - g0, h: e.h, len: e.len, data: clone(e.data) })) };
}

/**
 * Cola no tile global g (a altura dos que têm altura sobe/desce dh). Placa repetida no mesmo
 * cenário e um segundo item secreto ficam de fora. Devolve a lista nova e os ids colados.
 */
export function pasteEls(def: AnyDef, els: El[], clip: Clip, g: number, dh = 0): { els: El[]; ids: number[] } {
  let out = [...els];
  const ids: number[] = [];
  for (const it of clip.items) {
    if (it.kind === 'secret' && out.some((e) => e.kind === 'secret')) continue;
    const id = nextId(out);
    const data = clone(it.data);
    if (it.kind === 'hdoor') (data as any).id = `${(data as any).id}_${id}`;
    out.push({ id, kind: it.kind, screen: 0, tile: 0, h: it.h, len: it.len, data });
    const before = out;
    out = moveElement(def, out, id, g + it.dg, it.h + dh);
    if (out === before) {
      out = out.filter((e) => e.id !== id);
      continue;
    }
    ids.push(id);
  }
  return { els: out, ids };
}

// ------------------------------------------------------------------
// Pincel de chão
// ------------------------------------------------------------------

/** Alturas do chão de um cenário, coluna por coluna (null = buraco). */
export function columns(els: El[], screen: number): Array<number | null> {
  return Array.from({ length: SCREEN_TILES }, (_, t) => groundAtEl(els, screen, t));
}

/**
 * Pinta (h = número) ou abre buraco (h = null) nas colunas t0..t1 de um cenário. O chão do cenário
 * é refeito em trechos contínuos de mesma altura (chão na altura 0 fica sem altura, como nas fases).
 */
export function paintGround(els: El[], screen: number, t0: number, t1: number, h: number | null): El[] {
  const cols = columns(els, screen);
  const [a, b] = [Math.max(0, Math.min(t0, t1)), Math.min(SCREEN_TILES - 1, Math.max(t0, t1))];
  let changed = false;
  for (let t = a; t <= b; t++) {
    if (cols[t] !== h) changed = true;
    cols[t] = h;
  }
  if (!changed) return els;
  const rest = els.filter((e) => !(e.kind === 'seg' && e.screen === screen));
  let id = nextId(els);
  const segs: El[] = [];
  for (let t = 0; t < SCREEN_TILES; ) {
    const v = cols[t];
    let n = 1;
    while (t + n < SCREEN_TILES && cols[t + n] === v) n++;
    if (v !== null) segs.push({ id: id++, kind: 'seg', screen, tile: t, h: v, len: n, data: v === 0 ? [t, n] : [t, n, v] });
    t += n;
  }
  // O chão vem antes do resto (ordem das listas).
  return [...segs, ...rest];
}

// ------------------------------------------------------------------
// Cenários
// ------------------------------------------------------------------

/** Cenários de verdade (sem a arena do chefe). */
const realScreens = (def: AnyDef) => def.screens.length as number;
export const MIN_SCREENS = 3;

function withScreens(def: AnyDef, n: number): AnyDef {
  return { ...def, screens: Array.from({ length: n }, () => ({ segments: [] })) };
}

/** Insere um cenário em `at` (vazio, com chão; ou cópia do cenário `copyOf`). */
export function insertScreen(def: AnyDef, els: El[], at: number, copyOf?: number): { def: AnyDef; els: El[] } {
  const n = realScreens(def);
  const nd = withScreens(def, n + 1);
  const shifted = els.map((e) => (e.screen >= at && e.kind !== 'vstart' ? { ...e, screen: e.screen + 1 } : e));
  let id = nextId(els);
  const add: El[] = [];
  if (copyOf !== undefined) {
    for (const e of els) if (e.screen === copyOf && !pinned(e) && e.kind !== 'secret') add.push({ ...clone(e), id: id++, screen: at });
  } else add.push({ id: id++, kind: 'seg', screen: at, tile: 0, h: 0, len: SCREEN_TILES, data: [0, SCREEN_TILES] });
  return { def: nd, els: [...shifted, ...add] };
}

/** Apaga o cenário s (o início da história, se estava nele, vai para o começo da fase). */
export function deleteScreen(def: AnyDef, els: El[], s: number): { def: AnyDef; els: El[] } | null {
  const n = realScreens(def);
  if (n <= MIN_SCREENS || s >= n) return null;
  const nd = withScreens(def, n - 1);
  const out: El[] = [];
  for (const e of els) {
    if (e.kind === 'vstart') out.push(e);
    else if (e.kind === 'start' && e.screen === s) out.push({ ...e, screen: 0, tile: 2 });
    else if (e.screen === s) continue;
    else out.push(e.screen > s ? { ...e, screen: e.screen - 1 } : e);
  }
  return { def: nd, els: out };
}

/** Troca o cenário s com o vizinho (dir = -1 ou 1). */
export function swapScreens(def: AnyDef, els: El[], s: number, dir: -1 | 1): El[] | null {
  const o = s + dir;
  const n = realScreens(def);
  if (s >= n || o < 0 || o >= n) return null;
  return els.map((e) => (e.kind === 'vstart' ? e : e.screen === s ? { ...e, screen: o } : e.screen === o ? { ...e, screen: s } : e));
}

/** Esvazia um cenário (fica só o chão inteiro). */
export function clearScreen(els: El[], s: number): El[] {
  const id = nextId(els);
  return [{ id, kind: 'seg', screen: s, tile: 0, h: 0, len: SCREEN_TILES, data: [0, SCREEN_TILES] }, ...els.filter((e) => e.screen !== s || pinned(e))];
}

export { screenCount };

// ------------------------------------------------------------------
// Código de compartilhamento
// ------------------------------------------------------------------

const PREFIX = 'SKS1-';

function toB64(bytes: Uint8Array): string {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function fromB64(s: string): Uint8Array {
  const b = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(b, (c) => c.charCodeAt(0));
}
/** Maior fase que um código pode trazer, já descomprimida (as fases do jogo têm menos de 30 KB). */
export const MAX_CODE_BYTES = 1 << 20;

async function pipe(bytes: Uint8Array, t: CompressionStream | DecompressionStream, max = Infinity): Promise<Uint8Array> {
  const reader = new Blob([bytes as BlobPart]).stream().pipeThrough(t).getReader();
  const parts: Uint8Array[] = [];
  let n = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    n += value.length;
    // Código colado que descomprime em algo enorme (bomba de compressão): para antes de travar a aba.
    if (n > max) {
      await reader.cancel();
      throw new Error('código grande demais');
    }
    parts.push(value);
  }
  const out = new Uint8Array(n);
  let o = 0;
  for (const p of parts) (out.set(p, o), (o += p.length));
  return out;
}

/**
 * Código curto (texto) com uma fase editada: "SKS1-<corpo>.<selo>" (corpo comprimido; selo =
 * FNV-1a 32 do corpo em base 36, OR2-01). O `deflate-raw` não tem soma de verificação: sem o selo,
 * 1 em 12 trocas de uma letra abria outra fase calada. O jogo antigo lê o corpo e para no ".".
 */
export async function encodeLevel(id: string, ed: Editable): Promise<string> {
  const raw = new TextEncoder().encode(JSON.stringify({ id, ed }));
  const body = toB64(await pipe(raw, new CompressionStream('deflate-raw')));
  return `${PREFIX}${body}.${sig(body)}`;
}

/** Por que um texto colado não abriu como fase (o hub mostra uma mensagem para cada caso). `typo`: o selo não bate (uma letra mudou). */
export type DecodeWhy = 'prefix' | 'cut' | 'newer' | 'big' | 'format' | 'typo';
/** `sealed`: o código trazia selo e ele bate (sem selo, código de versão antiga: aceito como antes). */
export type Decoded = { ok: true; id: string; ed: Editable; sealed: boolean } | { ok: false; why: DecodeWhy };

/**
 * Confere o selo depois do corpo (`after` = o texto logo depois dele). `none`: sem selo (código
 * antigo); `ok`: bate (ou foi cortado no meio do selo, que ainda confere); `bad`: uma letra mudou.
 */
function sealCheck(body: string, after: string): 'none' | 'ok' | 'bad' {
  const m = /^\.([0-9a-z\s\u00a0\u200b-\u200d\u2060\ufeff]*)/.exec(after);
  if (!m) return 'none';
  const got = m[1].replace(GAPS, '');
  const want = sig(body);
  return got.startsWith(want) || want.startsWith(got) ? 'ok' : 'bad';
}

/** Espaços, quebras e invisíveis que mensageiros inserem no meio do código (NBSP, largura zero, BOM). */
const GAPS = /[\s\u00a0\u200b-\u200d\u2060\ufeff]+/g;

/** Quantos "SKS1-" de um mesmo texto são tentados (a frase de compartilhar pode ter o prefixo no nome da fase). */
const PREFIX_TRIES = 8;

/**
 * Lê um código de fase achado em qualquer ponto do texto ("Joga minha fase! SKS1-…"), sem os
 * espaços que o mensageiro pôs no meio, e diz o motivo quando não dá. Com mais de um "SKS1-" no
 * texto, vale o primeiro que abre; se nenhum abre, o motivo do último (o código vem no fim da frase).
 */
export async function decodeLevelWhy(text: string): Promise<Decoded> {
  const t = String(text ?? '');
  let at = t.indexOf(PREFIX);
  if (at < 0) {
    // "SKS2-…": código de uma versão mais nova do jogo.
    const v = /SKS(\d+)-/.exec(t);
    return { ok: false, why: v && Number(v[1]) > 1 ? 'newer' : 'prefix' };
  }
  let last: Decoded = { ok: false, why: 'cut' };
  for (let i = 0; at >= 0 && i < PREFIX_TRIES; i++, at = t.indexOf(PREFIX, at + PREFIX.length)) {
    last = await decodeTail(t.slice(at + PREFIX.length));
    if (last.ok) return last;
  }
  return last;
}

/** O texto logo depois de um "SKS1-". */
async function decodeTail(tail: string): Promise<Decoded> {
  // Primeiro só até o primeiro espaço (texto depois do código); se não abrir, juntando os pedaços
  // que o mensageiro quebrou em linhas.
  const strict = /^[A-Za-z0-9_-]*/.exec(tail)![0];
  const looseRaw = /^[A-Za-z0-9_\-\s\u00a0\u200b-\u200d\u2060\ufeff]*/.exec(tail)![0];
  const loose = looseRaw.replace(GAPS, '');
  const first = await sealed(strict, tail.slice(strict.length));
  return first.ok || loose === strict ? first : sealed(loose, tail.slice(looseRaw.length));
}

/** Corpo com o selo conferido: selo que não bate é `typo`, mesmo se o corpo abrisse (abriria outra fase). */
async function sealed(body: string, after: string): Promise<Decoded> {
  const seal = sealCheck(body, after);
  if (seal === 'bad') return { ok: false, why: 'typo' };
  const r = await decodeBody(body);
  return r.ok ? { ...r, sealed: seal === 'ok' } : r;
}

async function decodeBody(body: string): Promise<Decoded> {
  if (!body) return { ok: false, why: 'cut' };
  let raw: Uint8Array;
  try {
    raw = await pipe(fromB64(body), new DecompressionStream('deflate-raw'), MAX_CODE_BYTES);
  } catch (e) {
    return { ok: false, why: (e as Error)?.message === 'código grande demais' ? 'big' : 'cut' };
  }
  let v: { id?: unknown; ed?: { screens?: unknown } };
  try {
    v = JSON.parse(new TextDecoder().decode(raw));
  } catch {
    // Texto que descomprime pela metade: faltou o fim do código.
    return { ok: false, why: 'cut' };
  }
  return typeof v?.id === 'string' && Array.isArray(v?.ed?.screens) ? { ok: true, id: v.id, ed: v.ed as Editable, sealed: false } : { ok: false, why: 'format' };
}

/** Lê um código de fase (ou null se não for um código válido). */
export async function decodeLevel(code: string): Promise<{ id: string; ed: Editable } | null> {
  const r = await decodeLevelWhy(code);
  return r.ok ? { id: r.id, ed: r.ed } : null;
}

// ------------------------------------------------------------------
// Paleta: favoritas e recentes (preferência do editor, fica no navegador)
// ------------------------------------------------------------------

/** Peças fixadas e usadas por último; chave = `kind` ou `kind:variante`. */
export interface PaletteState {
  fav: string[];
  recent: string[];
}
/** Máximo de favoritas, de recentes e de peças na faixa do topo (Shift+1…9). */
export const PALETTE_MAX = 9;

/** Chave de uma peça da paleta. */
export const paletteKey = (kind: string, variant?: string): string => (variant ? `${kind}:${variant}` : kind);

const cleanList = (v: unknown): string[] => {
  if (!Array.isArray(v)) return [];
  const out: string[] = [];
  for (const s of v) if (typeof s === 'string' && s && s.length <= 64 && !out.includes(s) && out.length < PALETTE_MAX) out.push(s);
  return out;
};

/** Estado limpo a partir do que estava guardado (lixo vira vazio). */
export function sanePalette(v: unknown): PaletteState {
  const o = typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
  return { fav: cleanList(o.fav), recent: cleanList(o.recent) };
}

/** Usou uma peça: vai para o topo das recentes (sem repetir, até 9). */
export function paletteUse(st: PaletteState, key: string): PaletteState {
  return { fav: st.fav, recent: [key, ...st.recent.filter((k) => k !== key)].slice(0, PALETTE_MAX) };
}

/** Fixa a peça (no fim das favoritas; com 9, a mais antiga sai) ou desafixa se já estava. */
export function paletteToggleFav(st: PaletteState, key: string): PaletteState {
  if (st.fav.includes(key)) return { fav: st.fav.filter((k) => k !== key), recent: st.recent };
  return { fav: [...st.fav, key].slice(-PALETTE_MAX), recent: st.recent };
}

/** Faixa do topo: favoritas, depois recentes que não são favoritas, até 9 (só as que `ok` aceita). */
export function paletteTop(st: PaletteState, ok: (key: string) => boolean = () => true): string[] {
  const out: string[] = [];
  for (const k of [...st.fav, ...st.recent]) if (!out.includes(k) && ok(k) && out.length < PALETTE_MAX) out.push(k);
  return out;
}
