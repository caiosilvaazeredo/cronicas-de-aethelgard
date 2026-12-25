/**
 * Confere uma edição de fase que veio de fora (código SKS1 colado, arquivo importado, rascunho
 * guardado no navegador, arquivo publicado no GitHub) antes de ela entrar no jogo. Uma edição com
 * formato errado derrubaria a fase toda vez que o jogo abre (o rascunho fica guardado).
 *
 * Regra: o que tem formato errado em uma lista sai (só aquele item); o que a fase não funciona sem
 * (cenários, chave, porta e presentes do quebra-cabeça) com formato errado recusa a edição inteira.
 */
import type { Editable, LevelProps } from './model';
import { saneDesc, saneGoal, saneShare, saneTags } from './goals';
import { saneLight, saneMusic } from './mood';
import { saneTriggers } from './triggers';
import { saneChests, saneFoe } from './combos';

/* eslint-disable @typescript-eslint/no-explicit-any */
const isObj = (v: unknown): v is Record<string, any> => typeof v === 'object' && v !== null && !Array.isArray(v);
const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const prim = (v: unknown) => v === null || v === undefined || ['string', 'number', 'boolean'].includes(typeof v);

/** Inteiro entre `lo` e `hi` (limites dos cenários: 20 tiles de largura, alturas de -2 a 9). */
const int = (v: unknown, lo: number, hi: number): boolean => Number.isInteger(v) && (v as number) >= lo && (v as number) <= hi;
const TILE_MAX = 19;
const H_MIN = -2;
const H_MAX = 9;
/** Ids de inimigo, enfeite e item (mesma regra de `combos.ts`). */
const ID_RE = /^[a-z][a-z0-9_]{1,23}$/;
/** Texto cortado por letra (não corta emoji ao meio). */
const cut = (s: string, n: number): string => {
  const a = Array.from(s);
  return a.length > n ? a.slice(0, n).join('') : s;
};

/** Tetos de texto (MPOA-03): nome, abertura, vitória e placa. */
export const TEXT_MAX = { name: 40, intro: 120, winText: 80, sign: 80 } as const;
/** Tetos de peças por cenário (MPOA-02), acima do maior cenário do jogo. */
export const SCREEN_CAPS = { segments: 30, floats: 30, deco: 40, enemies: 24, storyItems: 24, versusItems: 24, hangers: 12 } as const;
/** Tamanho máximo de uma edição já limpa (as fases do jogo têm poucos KB). */
export const EDIT_MAX_CHARS = 96 * 1024;

/** Tupla com os `n` primeiros números e o resto valores simples. */
const tup = (v: unknown, n: number): v is any[] => Array.isArray(v) && v.length >= n && v.slice(0, n).every(num) && v.every(prim);
/** Tupla [número, texto, altura?] (inimigo, enfeite, item, placa). */
const named = (v: unknown): v is any[] => Array.isArray(v) && v.length >= 2 && num(v[0]) && typeof v[1] === 'string' && (v[2] === undefined || v[2] === null || num(v[2])) && v.every(prim);
/** Peça de cenário: tile inteiro de 0 a 19, id válido e altura (se houver) de -2 a 9. */
const piece = (v: unknown): v is any[] => named(v) && int(v[0], 0, TILE_MAX) && ID_RE.test(v[1]) && (v[2] === undefined || v[2] === null || int(v[2], H_MIN, H_MAX));
/** Lugar [cenário, tile, altura, ...] dentro de uma fase de `n` cenários. */
const spot = (v: unknown, n: number): v is any[] => tup(v, 3) && int(v[0], 0, n - 1) && int(v[1], 0, TILE_MAX) && int(v[2], H_MIN, H_MAX);
/** Objeto com cenário e tile numéricos (portas, alavancas, velas...) dentro da fase. */
const at = (v: unknown, n: number): v is Record<string, any> =>
  isObj(v) &&
  int(v.screen, 0, n - 1) &&
  int(v.tile, 0, TILE_MAX) &&
  (v.h === undefined || int(v.h, H_MIN, H_MAX)) &&
  (v.n === undefined || int(v.n, 1, 40)) &&
  (v.ms === undefined || num(v.ms)) &&
  Object.values(v).every((x) => prim(x) || (Array.isArray(x) && x.every(prim)));

function list(v: unknown, ok: (x: unknown) => boolean, max = Infinity): unknown[] | undefined {
  return Array.isArray(v) ? v.filter(ok).slice(0, max) : undefined;
}

/** Trecho de chão ou plataforma: [tile, comprimento, altura?], inteiros (0–19, 1–40, -2–9). */
const seg = (x: unknown): boolean => {
  if (!tup(x, 2) || (x as any[]).length > 3) return false;
  const [t, n, h] = x as any[];
  return int(t, 0, TILE_MAX) && int(n, 1, 40) && (h === undefined || int(h, H_MIN, H_MAX));
};

/** Listas do quebra-cabeça e da casa assombrada (o que não é lista nelas é descartado). */
const PUZZLE_LISTS = new Set(['ladders', 'springs', 'switches', 'blocks', 'stones', 'trees', 'sheep', 'plates', 'gates', 'crabs']);
const HAUNT_LISTS = new Set(['doors', 'levers', 'ghostFloors', 'crumbles', 'candles']);

function screen(v: unknown): Record<string, unknown> | null {
  if (!isObj(v)) return null;
  const out: Record<string, unknown> = { segments: list(v.segments, seg, SCREEN_CAPS.segments) ?? [] };
  const floats = list(v.floats, seg, SCREEN_CAPS.floats);
  if (floats) out.floats = floats;
  for (const k of ['deco', 'enemies', 'storyItems', 'versusItems'] as const) {
    const l = list(v[k], piece, SCREEN_CAPS[k]);
    // Inimigos (item 12): asas e item carregado limpos; combinação sem sentido sai (o inimigo fica).
    if (l) out[k] = k === 'enemies' ? l.map((t) => saneFoe(t as unknown[])) : l;
  }
  const hangers = list(v.hangers, (x) => int(x, 0, TILE_MAX), SCREEN_CAPS.hangers);
  if (hangers) out.hangers = hangers;
  if (named(v.sign) && int(v.sign[0], 0, TILE_MAX)) out.sign = [v.sign[0], cut(v.sign[1], TEXT_MAX.sign)];
  return out;
}

/** Propriedades simples (texto ou sim/não); `goal`, `desc`, `tags`, `share`, `music` e `light` têm limpeza própria. */
const PROP_TYPES: Record<Exclude<keyof LevelProps, 'goal' | 'desc' | 'tags' | 'share' | 'music' | 'light'>, 'string' | 'boolean'> = {
  name: 'string',
  intro: 'string',
  winText: 'string',
  theme: 'string',
  tiles: 'string',
  clearToAdvance: 'boolean',
  swamp: 'boolean',
  ember: 'boolean',
};

/** Partes do quebra-cabeça: tuplas com cenário, tile e altura; chave, porta e presentes obrigatórios. */
function puzzle(v: unknown, n: number): Record<string, unknown> | null {
  if (!isObj(v)) return null;
  const out: Record<string, unknown> = {};
  for (const [k, x] of Object.entries(v)) {
    if (k === 'key' || k === 'door') {
      if (!spot(x, n)) return null;
      out[k] = x;
    } else if (k === 'gifts') {
      if (!Array.isArray(x) || x.length !== 3 || !x.every((g) => spot(g, n))) return null;
      out[k] = x;
    } else if (PUZZLE_LISTS.has(k)) {
      if (Array.isArray(x)) out[k] = x.filter((t) => spot(t, n)).slice(0, 60);
    } else if (prim(x)) out[k] = x;
  }
  return out;
}

/** Casa assombrada: listas de objetos com posição; chave é tupla. */
function haunt(v: unknown, n: number): Record<string, unknown> | null {
  if (!isObj(v)) return null;
  const out: Record<string, unknown> = {};
  for (const [k, x] of Object.entries(v)) {
    if (k === 'key') {
      if (spot(x, n)) out.key = x;
    } else if (k === 'doors') {
      if (Array.isArray(x)) out.doors = x.filter((d) => at(d, n) && typeof d.id === 'string' && d.id.length <= 24).slice(0, 60);
    } else if (HAUNT_LISTS.has(k)) {
      if (Array.isArray(x)) out[k] = x.filter((o) => at(o, n)).slice(0, 60);
    } else if (prim(x)) out[k] = x;
  }
  return out;
}

/** A edição limpa, ou null se não dá para usar. */
export function saneEditable(ed: unknown): Editable | null {
  if (!isObj(ed) || !Array.isArray(ed.screens) || ed.screens.length < 1 || ed.screens.length > 40) return null;
  const screens = ed.screens.map(screen);
  if (screens.some((s) => s === null)) return null;
  const out: Record<string, unknown> = { screens };
  const n = screens.length;
  if (ed.storyStart !== undefined) {
    if (!tup(ed.storyStart, 2)) return null;
    const [s, t] = ed.storyStart as number[];
    // Começo num cenário que a fase não tem (ou fora do cenário): vai para o começo da fase.
    out.storyStart = int(s, 0, n - 1) && int(t, 0, TILE_MAX) ? [s, t] : [0, 2];
  }
  if (ed.versusStart !== undefined) {
    if (!tup(ed.versusStart, 2)) return null;
    // Dois tiles do cenário do versus; fora do cenário volta ao padrão das pontas.
    const [a, b] = ed.versusStart as number[];
    out.versusStart = int(a, 0, TILE_MAX) && int(b, 0, TILE_MAX) ? [a, b] : [2, 16];
  }
  // Vento: [cenário, tile, largura].
  const winds = list(ed.winds, (x) => tup(x, 3) && int((x as any[])[0], 0, n - 1) && int((x as any[])[1], 0, TILE_MAX) && int((x as any[])[2], 1, 20), 4 * n);
  if (winds) out.winds = winds;
  if (ed.secretItem !== undefined) {
    const s = ed.secretItem;
    if (isObj(s) && typeof s.id === 'string' && ID_RE.test(s.id) && spot(s.at, n)) out.secretItem = { id: s.id, at: s.at.slice(0, 3) };
  }
  if (ed.puzzle !== undefined) {
    const p = puzzle(ed.puzzle, n);
    if (!p) return null;
    out.puzzle = p;
  }
  if (ed.haunt !== undefined) {
    const h = haunt(ed.haunt, n);
    if (!h) return null;
    out.haunt = h;
  }
  // Oficina: gatilhos de área (o que está malformado sai; lista vazia fica vazia).
  const triggers = saneTriggers(ed.triggers, n);
  if (triggers) out.triggers = triggers;
  // Oficina: baús com inimigo (item 12).
  const chests = saneChests(ed.chests, n);
  if (chests) out.chests = chests;
  if (ed.arena !== undefined) {
    const a = screen(ed.arena);
    if (a) out.arena = a;
  }
  if (Array.isArray(ed.backdrop) && ed.backdrop.length <= 400) {
    // Fundo: só tipos conhecidos e números finitos (fator de parallax entre 0,05 e 1).
    const KINDS = ['cloud', 'hill', 'house', 'tree', 'dead_tree', 'sail', 'brace', 'web'];
    const num = (v: unknown) => typeof v === 'number' && Number.isFinite(v);
    const bd = ed.backdrop
      .filter((it): it is Record<string, unknown> => isObj(it) && KINDS.includes(it.k as string) && num(it.x) && num(it.y) && num(it.f) && (it.f as number) >= 0.05 && (it.f as number) <= 1)
      .map((it) => ({ k: it.k, x: it.x, y: it.y, f: it.f, ...(num(it.s) ? { s: it.s } : {}), ...(num(it.v) ? { v: it.v } : {}) }));
    out.backdrop = bd;
  }
  if (isObj(ed.props)) {
    const props: Record<string, unknown> = {};
    for (const [k, t] of Object.entries(PROP_TYPES)) if (typeof ed.props[k] === t) props[k] = ed.props[k];
    // Textos com teto (um banner de 100 mil letras passa do limite de textura) e ids de cenário curtos.
    for (const k of ['name', 'intro', 'winText'] as const) if (typeof props[k] === 'string') props[k] = cut(props[k] as string, TEXT_MAX[k]);
    for (const k of ['theme', 'tiles'] as const) if (typeof props[k] === 'string' && !ID_RE.test(props[k] as string)) delete props[k];
    // Oficina: condição de vitória, descrição e etiquetas (malformado vira ausente).
    const goal = saneGoal(ed.props.goal);
    if (goal) props.goal = goal;
    const desc = saneDesc(ed.props.desc);
    if (desc) props.desc = desc;
    const tags = saneTags(ed.props.tags);
    if (tags) props.tags = tags;
    const share = saneShare(ed.props.share);
    if (share) props.share = share;
    // Oficina: trilha e luz (id desconhecido vira ausente; "dia" é o padrão e não é guardado).
    const music = saneMusic(ed.props.music);
    if (music) props.music = music;
    const light = saneLight(ed.props.light);
    if (light) props.light = light;
    out.props = props;
  }
  // Fase grande demais para o que um cenário comporta: recusada inteira.
  if (JSON.stringify(out).length > EDIT_MAX_CHARS) return null;
  return out as unknown as Editable;
}
