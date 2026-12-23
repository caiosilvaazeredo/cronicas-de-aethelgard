import type { Editable } from '../editor/model';
import type { LevelGoal } from '../editor/goals';
import { saneEditable } from '../editor/sane';
import { SHARE_REV_MAX, saneDesc, saneTags } from '../editor/goals';
import { saneGhost } from './ghost';

/**
 * Oficina de fases (modo de criar e jogar fases, no espírito dos "makers" de plataforma):
 * cada fase criada (ou baixada por código) fica guardada neste navegador, com o estado da
 * "prova de conclusão" — só dá para compartilhar uma fase que o próprio autor já venceu, e
 * qualquer mudança no editor pede para vencer de novo.
 */
export interface MakerLevel {
  uid: string;
  name: string;
  /** A fase em si (mesmo formato das edições do editor). */
  ed: Editable;
  /** Estilo escolhido ao criar (só para a miniatura e o filtro). */
  style: string;
  /** Feita aqui ou baixada por código. */
  from: 'me' | 'code';
  /** O autor venceu a versão atual? (obrigatório para compartilhar) */
  cleared: boolean;
  bestMs?: number;
  /** Item 13: fantasma do recorde (`ghost.ts`, comprimido). Só existe com `bestMs`; não vai no código. */
  ghost?: string;
  plays: number;
  clears: number;
  /** Mortes do jogador por cenário (índice = cenário). Ausente = nenhuma ainda. */
  deathsBy?: number[];
  /** Baixadas (item 14): favorita neste navegador. */
  fav?: true;
  /** Baixadas (item 14): nota própria, 1 a 3 caveiras. Ausente = sem nota. */
  stars?: 1 | 2 | 3;
  /** Minhas fases (item 15): última versão compartilhada (vai em `props.share.r`). */
  rev?: number;
  /** Minhas fases (item 15): assinatura do que foi compartilhado (muda → a versão sobe). */
  sharedSig?: string;
  created: number;
  updated: number;
}

export const MAKER_KEY = 'skullshift.maker.v1';
/** Limite de fases guardadas (o armazenamento do navegador é pequeno). */
export const MAKER_MAX = 60;

/** Estilos de fase para começar (chão, tema do céu/água e regras). */
export const MAKER_STYLES: Array<{ id: string; name: string; tiles: string; theme: string; swamp?: boolean; ember?: boolean; sky: string; ground: string }> = [
  { id: 'campo', name: 'Campo', tiles: 'tilemap', theme: 'shore', sky: '#8fd0ff', ground: '#7cc456' },
  { id: 'praia', name: 'Praia', tiles: 'tiles_sand', theme: 'shore', sky: '#9fe0ff', ground: '#f0d68a' },
  { id: 'navio', name: 'Navio', tiles: 'tiles_ship', theme: 'shore', sky: '#7fc8f0', ground: '#b07a4a' },
  { id: 'bosque', name: 'Bosque', tiles: 'tiles_forest', theme: 'shore', sky: '#8ad0c0', ground: '#4f9a4a' },
  { id: 'pantano', name: 'Pântano', tiles: 'tiles_swamp', theme: 'shore', swamp: true, sky: '#9ab890', ground: '#7a8a3a' },
  { id: 'mina', name: 'Mina', tiles: 'tiles_mine', theme: 'cave', sky: '#3a3040', ground: '#9a8a7a' },
  { id: 'caverna', name: 'Caverna', tiles: 'tiles_cave', theme: 'cave', sky: '#2c2a40', ground: '#7a8aa0' },
  { id: 'vulcao', name: 'Vulcão', tiles: 'tiles_volcano', theme: 'volcano', ember: true, sky: '#8a3a2a', ground: '#c0503a' },
  { id: 'ceu', name: 'Céu', tiles: 'tiles_sky', theme: 'sky', sky: '#cfe8ff', ground: '#f4f0ff' },
];

const read = (): MakerLevel[] => {
  try {
    const raw = window.localStorage.getItem(MAKER_KEY);
    const v = raw ? JSON.parse(raw) : [];
    return Array.isArray(v) ? v.map(saneMaker).filter((x): x is MakerLevel => !!x) : [];
  } catch {
    return [];
  }
};
const write = (list: MakerLevel[]): boolean => {
  try {
    window.localStorage.setItem(MAKER_KEY, JSON.stringify(list));
    return true;
  } catch {
    return false;
  }
};

/** Teto de cada contador (o armazenamento não cresce sem fim). */
const COUNT_MAX = 999999;

/** Mortes por cenário: inteiros >= 0 com teto, só para cenários que a fase tem. */
function saneDeaths(v: unknown, screens: number): { deathsBy?: number[] } {
  if (!Array.isArray(v)) return {};
  const out = v.slice(0, screens).map((x) => (typeof x === 'number' && Number.isFinite(x) ? Math.min(COUNT_MAX, Math.max(0, Math.round(x))) : 0));
  return out.some((x) => x > 0) ? { deathsBy: out } : {};
}

/** Nota 1–3 (inteiro); qualquer outra coisa = sem nota. */
function saneStars(v: unknown): { stars?: 1 | 2 | 3 } {
  return v === 1 || v === 2 || v === 3 ? { stars: v } : {};
}

/** Confere uma fase guardada (ou vinda de fora): formato certo ou nada. */
export function saneMaker(v: unknown): MakerLevel | null {
  if (!v || typeof v !== 'object') return null;
  const o = v as Record<string, unknown>;
  const ed = saneEditable(o.ed);
  if (!ed || typeof o.uid !== 'string' || !o.uid) return null;
  const num = (x: unknown, d = 0) => (typeof x === 'number' && Number.isFinite(x) ? x : d);
  return {
    uid: o.uid.slice(0, 40),
    name: (typeof o.name === 'string' && o.name.trim() ? o.name : 'Fase sem nome').slice(0, 40),
    ed,
    style: typeof o.style === 'string' ? o.style : 'campo',
    from: o.from === 'code' ? 'code' : 'me',
    cleared: o.cleared === true,
    ...(typeof o.bestMs === 'number' && Number.isFinite(o.bestMs) ? { bestMs: o.bestMs } : {}),
    ...(typeof o.bestMs === 'number' && Number.isFinite(o.bestMs) && saneGhost(o.ghost) ? { ghost: o.ghost as string } : {}),
    plays: num(o.plays),
    clears: num(o.clears),
    ...saneDeaths(o.deathsBy, ed.screens.length),
    ...(o.fav === true ? { fav: true as const } : {}),
    ...saneStars(o.stars),
    ...(typeof o.rev === 'number' && Number.isInteger(o.rev) && o.rev >= 1 ? { rev: Math.min(SHARE_REV_MAX, o.rev) } : {}),
    ...(typeof o.sharedSig === 'string' && /^[0-9a-z]{1,16}$/.test(o.sharedSig) ? { sharedSig: o.sharedSig } : {}),
    created: num(o.created, Date.now()),
    updated: num(o.updated, Date.now()),
  };
}

export function makerLevels(): MakerLevel[] {
  return read().sort((a, b) => b.updated - a.updated);
}

export function getMaker(uid: string): MakerLevel | undefined {
  return read().find((l) => l.uid === uid);
}

/** Grava (nova ou existente). Falso se o armazenamento recusou. */
export function putMaker(lv: MakerLevel): boolean {
  const list = read().filter((l) => l.uid !== lv.uid);
  list.push(lv);
  return write(list);
}

export function removeMaker(uid: string): void {
  write(read().filter((l) => l.uid !== uid));
}

export function newUid(): string {
  return `mk${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
}

/** Fase nova em branco: três cenários de chão reto, começo no primeiro. */
export function blankLevel(styleId: string, name: string): MakerLevel {
  const st = MAKER_STYLES.find((s) => s.id === styleId) ?? MAKER_STYLES[0];
  const flat = () => ({ segments: [[0, 20, 0]] });
  const ed: Editable = {
    screens: [{ ...flat(), sign: [3, 'Minha fase!'] }, flat(), flat()],
    storyStart: [0, 1],
    versusStart: [2, 16],
    props: { name, theme: st.theme, tiles: st.tiles, ...(st.swamp ? { swamp: true } : {}), ...(st.ember ? { ember: true } : {}) },
  };
  const now = Date.now();
  return { uid: newUid(), name, ed, style: st.id, from: 'me', cleared: false, plays: 0, clears: 0, created: now, updated: now };
}

/** A fase sem o que não muda o jogo (nome, descrição, etiquetas, trilha, luz): base da prova de conclusão. */
function gameplayKey(ed: Editable): string {
  const props = { ...(ed.props ?? {}) };
  delete props.name;
  delete props.desc;
  delete props.tags;
  delete props.share;
  delete props.music;
  delete props.light;
  return JSON.stringify({ ...ed, props });
}

/**
 * Hub: muda descrição e/ou etiquetas (vão no código, em `ed.props`) sem pedir nova prova de
 * conclusão. `''`/`[]` apagam. Falso se a fase não existe ou o armazenamento recusou.
 */
export function setMakerInfo(uid: string, info: { desc?: string; tags?: string[] }): boolean {
  const lv = getMaker(uid);
  if (!lv) return false;
  const props = { ...(lv.ed.props ?? {}) };
  if (info.desc !== undefined) {
    const d = saneDesc(info.desc);
    if (d) props.desc = d;
    else delete props.desc;
  }
  if (info.tags !== undefined) {
    const t = saneTags(info.tags);
    if (t) props.tags = t;
    else delete props.tags;
  }
  lv.ed = { ...lv.ed, props };
  return putMaker(lv);
}

/** O editor mudou a fase: guarda e pede nova prova de conclusão (nome, descrição, etiquetas, trilha e luz não contam). */
export function editMaker(uid: string, ed: Editable): MakerLevel | undefined {
  const lv = getMaker(uid);
  if (!lv) return undefined;
  const same = gameplayKey(lv.ed) === gameplayKey(ed);
  lv.ed = ed;
  // Cenário apagado: as mortes dele saem (as dos outros ficam).
  const d = saneDeaths(lv.deathsBy, ed.screens.length).deathsBy;
  if (d) lv.deathsBy = d;
  else delete lv.deathsBy;
  if (ed.props?.name) lv.name = String(ed.props.name).slice(0, 40);
  if (!same) {
    lv.cleared = false;
    lv.updated = Date.now();
    // O fantasma andaria por uma fase que não existe mais (o recorde fica, como antes).
    delete lv.ghost;
  }
  putMaker(lv);
  return lv;
}

/**
 * Venceu a fase: conta, guarda o melhor tempo e libera o compartilhamento. Devolve se é recorde.
 * Com `goalOk` falso (chegou ao fim sem cumprir a condição de vitória, ou começou no meio) não conta
 * nada: nem vitória, nem recorde, nem prova de conclusão, nem fantasma.
 * `ghost` (item 13, de `GhostRec.encode()`): guardado só se for recorde; recorde sem fantasma válido
 * apaga o fantasma antigo (ele não é mais o melhor caminho).
 */
export function clearMaker(uid: string, ms: number, goalOk = true, ghost?: string | null): { first: boolean; record: boolean } {
  const lv = getMaker(uid);
  if (!lv || !goalOk) return { first: false, record: false };
  const first = !lv.cleared;
  const record = lv.bestMs === undefined || ms < lv.bestMs;
  lv.cleared = true;
  lv.clears += 1;
  if (record) {
    lv.bestMs = Math.round(ms);
    const g = saneGhost(ghost);
    if (g) lv.ghost = g;
    else delete lv.ghost;
  }
  // Sem espaço para o fantasma: grava o resto sem ele.
  if (!putMaker(lv) && lv.ghost) {
    delete lv.ghost;
    putMaker(lv);
  }
  return { first, record };
}

export function playedMaker(uid: string): void {
  const lv = getMaker(uid);
  if (!lv) return;
  lv.plays += 1;
  putMaker(lv);
}

/** O jogador morreu no cenário `screen` (conta para o "cenário mais mortal"). */
export function diedMaker(uid: string, screen: number): void {
  const lv = getMaker(uid);
  if (!lv || !Number.isInteger(screen) || screen < 0 || screen >= lv.ed.screens.length) return;
  const d = lv.deathsBy ? [...lv.deathsBy] : [];
  while (d.length <= screen) d.push(0);
  d[screen] = Math.min(COUNT_MAX, d[screen] + 1);
  lv.deathsBy = d;
  putMaker(lv);
}

/** Números do cartão do hub. `rate` vai de 0 a 1 (null sem jogadas); `deadliest` = cenário com mais mortes. */
export function makerStats(lv: MakerLevel): { plays: number; clears: number; rate: number | null; bestMs?: number; deadliest: { screen: number; deaths: number } | null } {
  let deadliest: { screen: number; deaths: number } | null = null;
  (lv.deathsBy ?? []).forEach((n, screen) => {
    if (n > 0 && (!deadliest || n > deadliest.deaths)) deadliest = { screen, deaths: n };
  });
  const rate = lv.plays > 0 ? Math.min(1, lv.clears / lv.plays) : null;
  return { plays: lv.plays, clears: lv.clears, rate, ...(lv.bestMs !== undefined ? { bestMs: lv.bestMs } : {}), deadliest };
}

/** Fantasma do recorde da fase (item 13), ou undefined. */
export function makerGhost(lv: MakerLevel): string | undefined {
  return lv.bestMs !== undefined ? lv.ghost : undefined;
}

/** Condição de vitória da fase (já limpa pelo saneamento), se houver. */
export function makerGoal(lv: MakerLevel): LevelGoal | undefined {
  return lv.ed.props?.goal;
}

/** Descrição da fase (já limpa), ou ''. */
export function makerDesc(lv: MakerLevel): string {
  return lv.ed.props?.desc ?? '';
}

/** Ids das etiquetas da fase (até 2). */
export function makerTags(lv: MakerLevel): string[] {
  return lv.ed.props?.tags ?? [];
}

/** Filtro do hub: só as fases com a etiqueta (null = todas). */
export function filterByTag(list: MakerLevel[], tag: string | null): MakerLevel[] {
  return tag ? list.filter((l) => makerTags(l).includes(tag)) : list;
}

/** Fase vinda de um código: entra na lista como "baixada" (já conta como vencida pelo autor). */
export function importMaker(ed: Editable): MakerLevel | null {
  const sane = saneEditable(ed);
  if (!sane) return null;
  const name = String(sane.props?.name ?? 'Fase compartilhada').slice(0, 40);
  const now = Date.now();
  const st = MAKER_STYLES.find((s) => s.tiles === sane.props?.tiles)?.id ?? 'campo';
  const lv: MakerLevel = { uid: newUid(), name, ed: sane, style: st, from: 'code', cleared: true, plays: 0, clears: 0, created: now, updated: now };
  return putMaker(lv) ? lv : null;
}

// ---------- item 14: favoritar e dar nota às baixadas ----------

/** Marca/desmarca como favorita. Falso se a fase não existe ou o armazenamento recusou. */
export function setMakerFav(uid: string, on: boolean): boolean {
  const lv = getMaker(uid);
  if (!lv) return false;
  if (on) lv.fav = true;
  else delete lv.fav;
  return putMaker(lv);
}

/** Dá nota de 1 a 3 caveiras (0 ou outro valor apaga a nota). */
export function setMakerStars(uid: string, n: number): boolean {
  const lv = getMaker(uid);
  if (!lv) return false;
  const s = saneStars(n).stars;
  if (s) lv.stars = s;
  else delete lv.stars;
  return putMaker(lv);
}

export type MakerSort = 'recent' | 'stars';

/**
 * Ordem da lista do hub. `recent`: mudadas por último primeiro (igual a `makerLevels`).
 * `stars`: nota maior primeiro (sem nota no fim); empate → favorita primeiro → mais recente.
 */
export function sortMakers(list: MakerLevel[], by: MakerSort): MakerLevel[] {
  const out = [...list];
  if (by === 'stars') out.sort((a, b) => (b.stars ?? 0) - (a.stars ?? 0) || Number(!!b.fav) - Number(!!a.fav) || b.updated - a.updated);
  else out.sort((a, b) => b.updated - a.updated);
  return out;
}

/** Filtro "só favoritas" (false = todas). */
export function filterFav(list: MakerLevel[], only: boolean): MakerLevel[] {
  return only ? list.filter((l) => l.fav) : list;
}

// ---------- item 15: atualizar fase compartilhada mantendo a identidade ----------

/** Assinatura curta (FNV-1a 32 bits, base 36) de um texto. */
function sig(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(36);
}

/**
 * O que vai no código ao compartilhar (hub e editor chamam isto antes de `encodeLevel`).
 * Minhas fases: precisa da prova de conclusão; põe o nome e `props.share = { o: uid, r: versão }`;
 * a versão sobe (e é gravada) só quando a fase mudou desde o último compartilhamento (nome,
 * descrição e etiquetas contam). Baixadas: passam adiante como vieram (mesma identidade).
 * Null se a fase não existe ou ainda não tem prova.
 */
export function shareEd(uid: string): Editable | null {
  const lv = getMaker(uid);
  if (!lv) return null;
  if (lv.from === 'code') return { ...lv.ed, props: { ...(lv.ed.props ?? {}), name: lv.name } };
  if (!lv.cleared) return null;
  const props = { ...(lv.ed.props ?? {}), name: lv.name };
  delete props.share;
  const base = { ...lv.ed, props };
  const s = sig(JSON.stringify(base));
  if (s !== lv.sharedSig || !lv.rev) {
    lv.rev = Math.min(SHARE_REV_MAX, (lv.rev ?? 0) + 1);
    lv.sharedSig = s;
    putMaker(lv);
  }
  return { ...base, props: { ...props, share: { o: lv.uid, r: lv.rev } } };
}

/**
 * Antes de guardar um código: já existe "a mesma fase" aqui?
 * `new` = não (ou código antigo, sem identidade); `mine` = é uma das Minhas fases (não importar);
 * `update` = baixada com versão mais velha (oferecer substituir); `same` = mesma versão;
 * `older` = o código é mais velho do que a baixada guardada. Null = código inválido.
 */
export type ImportCheck = { kind: 'new' } | { kind: 'mine' | 'update' | 'same' | 'older'; lv: MakerLevel };
export function importCheck(ed: Editable): ImportCheck | null {
  const sane = saneEditable(ed);
  if (!sane) return null;
  const sh = sane.props?.share;
  if (!sh) return { kind: 'new' };
  const list = read();
  const mine = list.find((l) => l.from === 'me' && l.uid === sh.o);
  if (mine) return { kind: 'mine', lv: mine };
  const old = list.find((l) => l.from === 'code' && l.ed.props?.share?.o === sh.o);
  if (!old) return { kind: 'new' };
  const r = old.ed.props?.share?.r ?? 0;
  return { kind: sh.r > r ? 'update' : sh.r === r ? 'same' : 'older', lv: old };
}

/**
 * Troca a baixada `uid` pela versão nova do código, mantendo o uid local, a favorita, a nota, as
 * jogadas, as vitórias e a data de criação. Recorde e mortes por cenário saem (a fase mudou).
 */
export function replaceMaker(uid: string, ed: Editable): MakerLevel | null {
  const old = getMaker(uid);
  const sane = saneEditable(ed);
  if (!old || old.from !== 'code' || !sane) return null;
  const st = MAKER_STYLES.find((s) => s.tiles === sane.props?.tiles)?.id ?? old.style;
  const lv: MakerLevel = {
    uid: old.uid,
    name: String(sane.props?.name ?? old.name).slice(0, 40),
    ed: sane,
    style: st,
    from: 'code',
    cleared: true,
    plays: old.plays,
    clears: old.clears,
    ...(old.fav ? { fav: true as const } : {}),
    ...(old.stars ? { stars: old.stars } : {}),
    created: old.created,
    updated: Date.now(),
  };
  return putMaker(lv) ? lv : null;
}
