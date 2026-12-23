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

/** Tupla com os `n` primeiros números e o resto valores simples. */
const tup = (v: unknown, n: number): v is any[] => Array.isArray(v) && v.length >= n && v.slice(0, n).every(num) && v.every(prim);
/** Tupla [número, texto, altura?] (inimigo, enfeite, item, placa). */
const named = (v: unknown): v is any[] => Array.isArray(v) && v.length >= 2 && num(v[0]) && typeof v[1] === 'string' && (v[2] === undefined || v[2] === null || num(v[2])) && v.every(prim);
/** Objeto com cenário e tile numéricos (portas, alavancas, velas...). */
const at = (v: unknown): v is Record<string, any> =>
  isObj(v) && num(v.screen) && num(v.tile) && ['h', 'n', 'ms'].every((k) => v[k] === undefined || num(v[k])) && Object.values(v).every((x) => prim(x) || (Array.isArray(x) && x.every(prim)));

function list(v: unknown, ok: (x: unknown) => boolean): unknown[] | undefined {
  return Array.isArray(v) ? v.filter(ok) : undefined;
}

/** Trecho de chão ou plataforma: [tile, comprimento, altura?]. */
const seg = (x: unknown): boolean => tup(x, 2) && (x as any[]).length <= 3 && ((x as any[])[2] === undefined || num((x as any[])[2]));

/** Listas do quebra-cabeça e da casa assombrada (o que não é lista nelas é descartado). */
const PUZZLE_LISTS = new Set(['ladders', 'springs', 'switches', 'blocks', 'stones', 'trees', 'sheep', 'plates', 'gates', 'crabs']);
const HAUNT_LISTS = new Set(['doors', 'levers', 'ghostFloors', 'crumbles', 'candles']);

function screen(v: unknown): Record<string, unknown> | null {
  if (!isObj(v)) return null;
  const out: Record<string, unknown> = { segments: list(v.segments, seg) ?? [] };
  const floats = list(v.floats, seg);
  if (floats) out.floats = floats;
  for (const k of ['deco', 'enemies', 'storyItems', 'versusItems'] as const) {
    const l = list(v[k], named);
    // Inimigos (item 12): asas e item carregado limpos; combinação sem sentido sai (o inimigo fica).
    if (l) out[k] = k === 'enemies' ? l.map((t) => saneFoe(t as unknown[])) : l;
  }
  const hangers = list(v.hangers, num);
  if (hangers) out.hangers = hangers;
  if (named(v.sign)) out.sign = [v.sign[0], v.sign[1]];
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
function puzzle(v: unknown): Record<string, unknown> | null {
  if (!isObj(v)) return null;
  const out: Record<string, unknown> = {};
  for (const [k, x] of Object.entries(v)) {
    if (k === 'key' || k === 'door') {
      if (!tup(x, 3)) return null;
      out[k] = x;
    } else if (k === 'gifts') {
      if (!Array.isArray(x) || x.length !== 3 || !x.every((g) => tup(g, 3))) return null;
      out[k] = x;
    } else if (PUZZLE_LISTS.has(k)) {
      if (Array.isArray(x)) out[k] = x.filter((t) => tup(t, 3));
    } else if (prim(x)) out[k] = x;
  }
  return out;
}

/** Casa assombrada: listas de objetos com posição; chave é tupla. */
function haunt(v: unknown): Record<string, unknown> | null {
  if (!isObj(v)) return null;
  const out: Record<string, unknown> = {};
  for (const [k, x] of Object.entries(v)) {
    if (k === 'key') {
      if (tup(x, 3)) out.key = x;
    } else if (k === 'doors') {
      if (Array.isArray(x)) out.doors = x.filter((d) => at(d) && typeof d.id === 'string');
    } else if (HAUNT_LISTS.has(k)) {
      if (Array.isArray(x)) out[k] = x.filter(at);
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
    // Começo num cenário que a fase não tem: vai para o começo da fase.
    out.storyStart = s >= 0 && s < n ? [s, t] : [0, 2];
  }
  if (ed.versusStart !== undefined) {
    if (!tup(ed.versusStart, 2)) return null;
    out.versusStart = ed.versusStart.slice(0, 2);
  }
  const winds = list(ed.winds, (x) => tup(x, 3));
  if (winds) out.winds = winds;
  if (ed.secretItem !== undefined) {
    const s = ed.secretItem;
    if (isObj(s) && typeof s.id === 'string' && tup(s.at, 3)) out.secretItem = { id: s.id, at: s.at.slice(0, 3) };
  }
  if (ed.puzzle !== undefined) {
    const p = puzzle(ed.puzzle);
    if (!p) return null;
    out.puzzle = p;
  }
  if (ed.haunt !== undefined) {
    const h = haunt(ed.haunt);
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
  return out as unknown as Editable;
}
