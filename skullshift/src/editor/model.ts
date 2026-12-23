/**
 * Núcleo do editor de fases (sem Phaser e sem DOM): transforma uma fase numa lista plana de
 * elementos com posição (cenário, tile, altura, comprimento), deixa mover/redimensionar/criar/apagar
 * e escreve de volta no formato das fases. Também guarda e aplica as edições (por id de fase).
 *
 * A posição é sempre em tiles: `screen` (0..n-1; o cenário `n` é a arena do chefe, quando há),
 * `tile` (0..19 dentro do cenário) e `h` (altura em tiles acima do chão base).
 */

import { saneEditable } from './sane';
import type { LevelGoal, ShareId } from './goals';
import type { LightKind } from './mood';
import { newTrigger, type TriggerAct, type TriggerDef } from './triggers';
import { newChest, type ChestDef } from './combos';
export type { GoalKind, LevelGoal } from './goals';
export type { LightKind } from './mood';
export type { TriggerAct, TriggerDef } from './triggers';
export type { ChestDef } from './combos';

export const SCREEN_TILES = 20;

export type Kind =
  | 'seg' | 'float' | 'deco' | 'enemy' | 'story' | 'versus' | 'hanger' | 'sign'
  | 'start' | 'vstart' | 'secret' | 'wind'
  | 'key' | 'door' | 'gift' | 'ladder' | 'spring' | 'switch' | 'block' | 'stone' | 'tree' | 'sheep' | 'crab'
  | 'hdoor' | 'hkey' | 'lever' | 'ghost' | 'crumble' | 'candle'
  | 'trigger' | 'chest';

export interface Pos {
  screen: number;
  tile: number;
  h: number;
  len?: number;
}

export interface El extends Pos {
  /** Identificador dentro da lista (estável enquanto a lista existe). */
  id: number;
  kind: Kind;
  /** O dado original (tupla ou objeto); campos extras (tipo de inimigo, texto...) ficam aqui. */
  data: unknown;
}

/** Só o que o editor mexe numa fase (é isto que é salvo). */
export interface Editable {
  screens: AnyScreen[];
  storyStart?: [number, number];
  versusStart?: [number, number];
  winds?: Array<[number, number, number]>;
  secretItem?: { id: string; at: [number, number, number] };
  puzzle?: Record<string, unknown>;
  haunt?: Record<string, unknown>;
  arena?: AnyScreen;
  /** Fundo da fase (nuvens, colinas, árvores...) posicionado à mão no editor. */
  backdrop?: Array<{ k: string; x: number; y: number; f: number; s?: number; v?: number }>;
  /** Oficina (item 10): gatilhos de área, com o alvo de cada um (ver `triggers.ts`). */
  triggers?: TriggerDef[];
  /** Oficina (item 12): baús que soltam um inimigo ao abrir (ver `combos.ts`). */
  chests?: ChestDef[];
  /** Propriedades da fase (nome, frase de abertura, tema, tiles, vitória, regras). */
  props?: LevelProps;
}

/** Propriedades da fase que o editor muda. */
export interface LevelProps {
  name?: string;
  intro?: string;
  winText?: string;
  theme?: string;
  tiles?: string;
  clearToAdvance?: boolean;
  swamp?: boolean;
  ember?: boolean;
  /** Oficina: condição de vitória (ver `goals.ts`). Sem ela, vale só chegar ao fim. */
  goal?: LevelGoal;
  /** Oficina: descrição curta (até 140 letras). */
  desc?: string;
  /** Oficina: até 2 ids de `MAKER_TAGS`. */
  tags?: string[];
  /** Oficina: identidade da fase compartilhada (uid do autor + versão). Só existe no código e nas baixadas. */
  share?: ShareId;
  /** Trilha de uma área (id de `MAKER_MUSIC` em `mood.ts`). Sem ela, a trilha de sempre. */
  music?: string;
  /** Filtro de luz (`dusk` | `night`; sem ele, dia). */
  light?: LightKind;
}
export const PROP_KEYS = ['name', 'intro', 'winText', 'theme', 'tiles', 'clearToAdvance', 'swamp', 'ember', 'goal', 'desc', 'tags', 'share', 'music', 'light'] as const;

/* eslint-disable @typescript-eslint/no-explicit-any */
type AnyScreen = Record<string, any>;
type AnyDef = Record<string, any>;

interface Adapter {
  kind: Kind;
  /** Elementos por cenário (dentro de screens[s][field]) ou da fase toda (com o cenário dentro). */
  scope: 'screen' | 'level';
  /** Onde fica a lista: para 'screen', o campo do cenário; para 'level', caminho na fase. */
  path: string[];
  /** Tem altura própria? (sem altura, fica no chão). */
  hasH: boolean;
  /** Tem comprimento (trechos)? */
  hasLen: boolean;
  read(item: any): Pos;
  write(p: Pos, data: any): any;
}

/** Tupla [ ...] com posição em índices. `si` só para listas da fase toda. */
function tuple(kind: Kind, scope: 'screen' | 'level', path: string[], ix: { si?: number; ti: number; hi?: number; li?: number }): Adapter {
  return {
    kind,
    scope,
    path,
    hasH: ix.hi !== undefined,
    hasLen: ix.li !== undefined,
    read: (a: any[]) => ({ screen: ix.si !== undefined ? a[ix.si] : 0, tile: a[ix.ti], h: ix.hi !== undefined ? (a[ix.hi] ?? 0) : 0, len: ix.li !== undefined ? a[ix.li] : undefined }),
    write: (p, data: any[]) => {
      const a = [...data];
      if (ix.si !== undefined) a[ix.si] = p.screen;
      a[ix.ti] = p.tile;
      // Altura opcional (ex.: chão sem altura = 0): só escreve se já existia ou não é 0.
      if (ix.hi !== undefined && ((ix.hi < data.length && data[ix.hi] != null) || p.h !== 0)) {
        while (a.length < ix.hi) a.push(0);
        a[ix.hi] = p.h;
      }
      if (ix.li !== undefined && p.len !== undefined) a[ix.li] = p.len;
      return a;
    },
  };
}

/** Objeto { screen, tile, h, n? }. */
function obj(kind: Kind, path: string[], lenKey?: string): Adapter {
  return {
    kind,
    scope: 'level',
    path,
    hasH: true,
    hasLen: !!lenKey,
    read: (o: any) => ({ screen: o.screen, tile: o.tile, h: o.h ?? 0, len: lenKey ? o[lenKey] : undefined }),
    write: (p, o: any) => {
      const r: any = { ...o, screen: p.screen, tile: p.tile };
      if ('h' in o || p.h !== 0) r.h = p.h;
      if (lenKey && p.len !== undefined) r[lenKey] = p.len;
      return r;
    },
  };
}

const ADAPTERS: Adapter[] = [
  tuple('seg', 'screen', ['segments'], { ti: 0, li: 1, hi: 2 }),
  tuple('float', 'screen', ['floats'], { ti: 0, li: 1, hi: 2 }),
  tuple('deco', 'screen', ['deco'], { ti: 0 }),
  tuple('enemy', 'screen', ['enemies'], { ti: 0 }),
  tuple('story', 'screen', ['storyItems'], { ti: 0, hi: 2 }),
  tuple('versus', 'screen', ['versusItems'], { ti: 0, hi: 2 }),
  {
    kind: 'hanger',
    scope: 'screen',
    path: ['hangers'],
    hasH: false,
    hasLen: false,
    read: (t: number) => ({ screen: 0, tile: t, h: 0 }),
    write: (p) => p.tile,
  },
  tuple('wind', 'level', ['winds'], { si: 0, ti: 1, li: 2 }),
  tuple('key', 'level', ['puzzle', 'key'], { si: 0, ti: 1, hi: 2 }),
  tuple('door', 'level', ['puzzle', 'door'], { si: 0, ti: 1, hi: 2 }),
  tuple('gift', 'level', ['puzzle', 'gifts'], { si: 0, ti: 1, hi: 2 }),
  tuple('ladder', 'level', ['puzzle', 'ladders'], { si: 0, ti: 1, hi: 2 }),
  tuple('spring', 'level', ['puzzle', 'springs'], { si: 0, ti: 1, hi: 2 }),
  tuple('switch', 'level', ['puzzle', 'switches'], { si: 0, ti: 1, hi: 2 }),
  tuple('block', 'level', ['puzzle', 'blocks'], { si: 0, ti: 1, hi: 2 }),
  tuple('stone', 'level', ['puzzle', 'stones'], { si: 0, ti: 1, hi: 2 }),
  tuple('tree', 'level', ['puzzle', 'trees'], { si: 0, ti: 1, hi: 2 }),
  tuple('sheep', 'level', ['puzzle', 'sheep'], { si: 0, ti: 1, hi: 2 }),
  tuple('crab', 'level', ['puzzle', 'crabs'], { si: 0, ti: 1, hi: 2 }),
  obj('hdoor', ['haunt', 'doors']),
  tuple('hkey', 'level', ['haunt', 'key'], { si: 0, ti: 1, hi: 2 }),
  obj('lever', ['haunt', 'levers']),
  obj('ghost', ['haunt', 'ghostFloors'], 'n'),
  obj('crumble', ['haunt', 'crumbles'], 'n'),
  obj('candle', ['haunt', 'candles']),
  obj('trigger', ['triggers'], 'n'),
  obj('chest', ['chests']),
];
/** Elementos que existem uma vez só (não são lista). */
const SINGLE = new Set<Kind>(['key', 'door', 'hkey']);

export const adapterOf = (k: Kind): Adapter | undefined => ADAPTERS.find((a) => a.kind === k);
/** O elemento tem altura própria (senão fica no chão)? */
export const hasHeight = (k: Kind): boolean => k === 'secret' || !!adapterOf(k)?.hasH;
/** O elemento é um trecho (tem comprimento)? */
export const hasLength = (k: Kind): boolean => !!adapterOf(k)?.hasLen;

const clone = <T>(x: T): T => (x === undefined ? x : JSON.parse(JSON.stringify(x)));

/** Número de cenários editáveis (os da fase + a arena do chefe, se houver). */
export function screenCount(def: AnyDef): number {
  return def.screens.length + (def.boss?.arena ? 1 : 0);
}
/** O cenário s (o último além da lista é a arena do chefe). */
export function screenAt(def: AnyDef, s: number): AnyScreen | undefined {
  return s < def.screens.length ? def.screens[s] : s === def.screens.length ? def.boss?.arena : undefined;
}

function getPath(def: AnyDef, path: string[]): any {
  let o = def;
  for (const k of path) o = o?.[k];
  return o;
}
function setPath(def: AnyDef, path: string[], v: unknown): void {
  let o = def;
  for (const k of path.slice(0, -1)) o = o[k] ??= {};
  o[path[path.length - 1]] = v;
}

/** Todos os elementos da fase, em ordem (chão primeiro, depois o resto). */
export function listElements(def: AnyDef): El[] {
  const out: El[] = [];
  let id = 0;
  for (const a of ADAPTERS) {
    if (a.scope === 'screen') {
      for (let s = 0; s < screenCount(def); s++) {
        const list = screenAt(def, s)?.[a.path[0]];
        if (!Array.isArray(list)) continue;
        for (const item of list) out.push({ ...a.read(item), screen: s, id: id++, kind: a.kind, data: clone(item) });
      }
    } else {
      const v = getPath(def, a.path);
      if (v === undefined) continue;
      const items = SINGLE.has(a.kind) ? [v] : v;
      for (const item of items) out.push({ ...a.read(item), id: id++, kind: a.kind, data: clone(item) });
    }
  }
  for (let s = 0; s < screenCount(def); s++) {
    const sign = screenAt(def, s)?.sign;
    if (sign) out.push({ id: id++, kind: 'sign', screen: s, tile: sign[0], h: 0, data: clone(sign) });
  }
  if (def.storyStart) out.push({ id: id++, kind: 'start', screen: def.storyStart[0], tile: def.storyStart[1], h: 0, data: null });
  if (def.versusStart) def.versusStart.forEach((t: number, i: number) => out.push({ id: id++, kind: 'vstart', screen: 2, tile: t, h: 0, data: i }));
  if (def.secretItem) out.push({ id: id++, kind: 'secret', screen: def.secretItem.at[0], tile: def.secretItem.at[1], h: def.secretItem.at[2], data: clone(def.secretItem) });
  return out;
}

/**
 * Escreve os elementos de volta numa cópia da fase. Listas que a fase já tinha continuam existindo
 * (mesmo vazias); listas novas só aparecem se tiverem algo.
 */
export function writeElements(def: AnyDef, els: El[]): AnyDef {
  const out: AnyDef = { ...def, screens: clone(def.screens) };
  if (def.boss) out.boss = { ...def.boss, arena: clone(def.boss.arena) };
  if (def.puzzle) out.puzzle = clone(def.puzzle);
  if (def.haunt) out.haunt = clone(def.haunt);
  const n = screenCount(out);
  for (const a of ADAPTERS) {
    const mine = els.filter((e) => e.kind === a.kind);
    if (a.scope === 'screen') {
      for (let s = 0; s < n; s++) {
        const sc = screenAt(out, s)!;
        const list = mine.filter((e) => e.screen === s).map((e) => a.write(e, e.data));
        if (list.length || Array.isArray(sc[a.path[0]])) sc[a.path[0]] = list;
      }
    } else {
      const had = getPath(out, a.path) !== undefined;
      const parentOk = a.path.length === 1 || getPath(out, a.path.slice(0, -1)) !== undefined;
      if (!parentOk) continue;
      const list = mine.map((e) => a.write(e, e.data));
      if (SINGLE.has(a.kind)) {
        if (list[0] !== undefined) setPath(out, a.path, list[0]);
      } else if (list.length || had) setPath(out, a.path, list);
    }
  }
  for (let s = 0; s < n; s++) {
    const sc = screenAt(out, s)!;
    const sign = els.find((e) => e.kind === 'sign' && e.screen === s);
    if (sign) sc.sign = [sign.tile, (sign.data as [number, string])[1]];
    else delete sc.sign;
  }
  const start = els.find((e) => e.kind === 'start');
  if (start) out.storyStart = [start.screen, start.tile];
  const vs = els.filter((e) => e.kind === 'vstart');
  if (vs.length === 2 && def.versusStart) {
    const v: [number, number] = [...def.versusStart] as [number, number];
    for (const e of vs) v[e.data as number] = e.tile;
    out.versusStart = v;
  }
  const sec = els.find((e) => e.kind === 'secret');
  if (sec) out.secretItem = { ...(sec.data as object), at: [sec.screen, sec.tile, sec.h] };
  else delete out.secretItem;
  return out;
}

/** Altura do chão (o trecho de chão mais alto) num tile de um cenário, ou null num buraco. */
export function groundAtEl(els: El[], screen: number, tile: number): number | null {
  let h: number | null = null;
  for (const e of els) if (e.kind === 'seg' && e.screen === screen && tile >= e.tile && tile < e.tile + (e.len ?? 1)) h = Math.max(h ?? -99, e.h);
  return h;
}

/** Tile global (desde o começo da fase) -> cenário e tile. */
export function fromGlobal(g: number): { screen: number; tile: number } {
  return { screen: Math.floor(g / SCREEN_TILES), tile: ((g % SCREEN_TILES) + SCREEN_TILES) % SCREEN_TILES };
}

/** Uma placa por cenário: pode pôr a placa `el` no cenário s? */
function signFree(els: El[], s: number, except?: number): boolean {
  return !els.some((e) => e.kind === 'sign' && e.screen === s && e.id !== except);
}

/**
 * Move um elemento para o tile global `g` (e altura `h`, quando tem). Fica dentro da fase; trechos
 * ficam dentro de um cenário só. Devolve a lista nova (ou a mesma, se não dá para pôr ali).
 */
export function moveElement(def: AnyDef, els: El[], id: number, g: number, h: number): El[] {
  const e = els.find((x) => x.id === id);
  if (!e) return els;
  const n = screenCount(def);
  let { screen, tile } = fromGlobal(Math.round(g));
  screen = Math.max(0, Math.min(n - 1, screen));
  // Início do versus: só no cenário do meio.
  if (e.kind === 'vstart') screen = 2;
  if (g < 0) tile = 0;
  if (e.len !== undefined) tile = Math.max(0, Math.min(SCREEN_TILES - e.len, tile));
  if (e.kind === 'sign' && !signFree(els, screen, id)) return els;
  const nh = hasHeight(e.kind) || e.kind === 'seg' || e.kind === 'float' ? Math.max(-2, Math.min(9, Math.round(h))) : e.h;
  return els.map((x) => (x.id === id ? { ...x, screen, tile, h: nh } : x));
}

/** Muda o começo e o comprimento de um trecho (chão, plataforma, vento, piso...), dentro do cenário. */
export function resizeElement(els: El[], id: number, tile: number, len: number): El[] {
  return els.map((x) => {
    if (x.id !== id || x.len === undefined) return x;
    const t = Math.max(0, Math.min(SCREEN_TILES - 1, Math.round(tile)));
    const l = Math.max(1, Math.min(SCREEN_TILES - t, Math.round(len)));
    return { ...x, tile: t, len: l };
  });
}

export function removeElement(els: El[], id: number): El[] {
  const e = els.find((x) => x.id === id);
  // A posição de início da história e do versus não somem (a fase precisa delas).
  if (!e || e.kind === 'start' || e.kind === 'vstart') return els;
  return els.filter((x) => x.id !== id);
}

/** Dado novo de um elemento (variant = tipo de inimigo, item, enfeite...). */
function newData(kind: Kind, variant?: string): unknown {
  switch (kind) {
    case 'seg':
    case 'float':
      return [0, 3, 0];
    case 'deco':
      return [0, variant ?? 'bush'];
    case 'enemy':
      return [0, variant ?? 'goblin'];
    case 'story':
    case 'versus':
      return [0, variant ?? 'bone', 0];
    case 'hanger':
      return 0;
    case 'sign':
      return [0, variant ?? 'Placa'];
    case 'wind':
      return [0, 0, 3];
    case 'ladder':
      return [0, 0, 0, 3];
    case 'block':
      return [0, 0, 0, variant ?? 'red'];
    case 'tree':
      return [0, 0, 0, 3];
    case 'crab':
      return [0, 0, 0, 3];
    case 'hdoor':
      return { id: `d${Date.now() % 100000}`, screen: 0, tile: 0, h: 0 };
    case 'lever':
      return { screen: 0, tile: 0, h: 0, group: 'a', ms: 4000 };
    case 'ghost':
      return { screen: 0, tile: 0, n: 3, h: 1, group: 'a' };
    case 'crumble':
      return { screen: 0, tile: 0, n: 3, h: 1 };
    case 'candle':
      return { screen: 0, tile: 0, h: 0 };
    case 'secret':
      return { id: variant ?? 'retro', at: [0, 0, 0] };
    case 'trigger':
      return newTrigger((variant as TriggerAct | undefined) ?? 'gate');
    case 'chest':
      return newChest(variant);
    default:
      return [0, 0, 0];
  }
}

/** Tipos que dá para criar arrastando da paleta nesta fase. */
export function creatable(def: AnyDef): Kind[] {
  const k: Kind[] = ['seg', 'float', 'deco', 'enemy', 'story', 'versus', 'hanger', 'sign', 'wind'];
  if (!def.secretItem) k.push('secret');
  if (def.puzzle) k.push('gift', 'ladder', 'spring', 'switch', 'block', 'stone', 'tree', 'sheep', 'crab');
  if (def.haunt) k.push('hdoor', 'lever', 'ghost', 'crumble', 'candle');
  // Gatilho de área: só na Oficina (o jogo respeita em qualquer fase, mas a campanha não usa).
  // Baú com inimigo (item 12): também só na Oficina.
  if (def.id === 'maker') k.push('trigger', 'chest');
  return k;
}

/** Cria um elemento no tile global `g`, altura `h`. Devolve a lista nova e o id criado (ou -1). */
export function addElement(def: AnyDef, els: El[], kind: Kind, g: number, h: number, variant?: string): { els: El[]; id: number } {
  const data = newData(kind, variant);
  const id = els.reduce((m, e) => Math.max(m, e.id), -1) + 1;
  const a = adapterOf(kind);
  const base = a ? a.read(data) : { screen: 0, tile: 0, h: 0, len: undefined };
  const { screen } = fromGlobal(Math.round(g));
  if (kind === 'sign' && !signFree(els, Math.max(0, Math.min(screenCount(def) - 1, screen)))) return { els, id: -1 };
  if (kind === 'secret' && els.some((e) => e.kind === 'secret')) return { els, id: -1 };
  const e: El = { id, kind, data, screen: 0, tile: 0, h: hasHeight(kind) || kind === 'seg' || kind === 'float' ? h : 0, len: base.len };
  return { els: moveElement(def, [...els, e], id, g, h), id };
}

/** Troca um campo extra do dado (tipo de inimigo, texto da placa, altura de cima da escada...). */
export function setField(els: El[], id: number, key: number | string, value: unknown): El[] {
  return els.map((x) => {
    if (x.id !== id) return x;
    const d = Array.isArray(x.data) ? [...x.data] : typeof x.data === 'object' && x.data ? { ...(x.data as object) } : x.data;
    (d as any)[key] = value;
    return { ...x, data: d };
  });
}

// ------------------------------------------------------------------
// Guardar e aplicar
// ------------------------------------------------------------------

/** A parte editável de uma fase (cópia). */
export function editableOf(def: AnyDef): Editable {
  const e: Editable = { screens: clone(def.screens) };
  if (def.storyStart) e.storyStart = clone(def.storyStart);
  if (def.versusStart) e.versusStart = clone(def.versusStart);
  if (def.winds) e.winds = clone(def.winds);
  if (def.secretItem) e.secretItem = clone(def.secretItem);
  if (def.puzzle) e.puzzle = clone(def.puzzle);
  if (def.haunt) e.haunt = clone(def.haunt);
  if (def.triggers) e.triggers = clone(def.triggers);
  if (def.chests) e.chests = clone(def.chests);
  if (def.boss?.arena) e.arena = clone(def.boss.arena);
  if (def.backdrop) e.backdrop = clone(def.backdrop);
  const props: LevelProps = {};
  for (const k of PROP_KEYS) if (def[k] !== undefined) (props as any)[k] = clone(def[k]);
  e.props = props;
  return e;
}

/** Põe a parte editável dentro da fase (muda o próprio objeto: todo o jogo passa a ver a fase nova). */
export function applyEditable(def: AnyDef, e: Editable): void {
  def.screens = clone(e.screens);
  for (const k of ['storyStart', 'versusStart', 'winds', 'secretItem', 'puzzle', 'haunt', 'triggers', 'chests'] as const) {
    if (e[k] !== undefined) def[k] = clone(e[k]);
    else delete def[k];
  }
  if (def.boss && e.arena) def.boss = { ...def.boss, arena: clone(e.arena) };
  if (e.backdrop) def.backdrop = clone(e.backdrop);
  else delete def.backdrop;
  // Propriedades: só as que vieram (edições antigas, sem `props`, não mexem nelas).
  if (e.props) {
    for (const k of PROP_KEYS) {
      const v = (e.props as any)[k];
      if (v !== undefined && v !== '' && v !== false) def[k] = typeof v === 'object' ? clone(v) : v;
      else if (k !== 'name' && k !== 'theme' && k !== 'tiles') delete def[k];
    }
  }
}

/** Cópias originais (antes de qualquer edição), para "restaurar fase". */
const pristine = new Map<string, Editable>();

/**
 * Aplica as edições guardadas (por id) nas fases. Guarda o original de cada fase na primeira vez,
 * para poder restaurar. Ids que não existem são ignorados.
 */
export function applyEdits(levels: AnyDef[], edits: Record<string, Editable>): number {
  let n = 0;
  for (const def of levels) {
    if (!pristine.has(def.id)) pristine.set(def.id, editableOf(def));
    // Edição com formato errado (código colado, arquivo antigo ou estragado) não entra no jogo.
    const e = saneEditable(edits[def.id]);
    if (e) {
      applyEditable(def, e);
      n++;
    }
  }
  return n;
}

/** O original da fase (antes das edições), se conhecido. */
export function pristineOf(id: string): Editable | undefined {
  const p = pristine.get(id);
  return p && clone(p);
}
