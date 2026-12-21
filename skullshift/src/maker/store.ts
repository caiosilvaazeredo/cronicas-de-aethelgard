import type { Editable } from '../editor/model';
import type { LevelGoal } from '../editor/goals';
import { saneEditable } from '../editor/sane';
import { saneDesc, saneTags } from '../editor/goals';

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
  plays: number;
  clears: number;
  /** Mortes do jogador por cenário (índice = cenário). Ausente = nenhuma ainda. */
  deathsBy?: number[];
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
    plays: num(o.plays),
    clears: num(o.clears),
    ...saneDeaths(o.deathsBy, ed.screens.length),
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

/** A fase sem o que não muda o jogo (nome, descrição, etiquetas): base da prova de conclusão. */
function gameplayKey(ed: Editable): string {
  const props = { ...(ed.props ?? {}) };
  delete props.name;
  delete props.desc;
  delete props.tags;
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

/** O editor mudou a fase: guarda e pede nova prova de conclusão (nome, descrição e etiquetas não contam). */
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
  }
  putMaker(lv);
  return lv;
}

/**
 * Venceu a fase: conta, guarda o melhor tempo e libera o compartilhamento. Devolve se é recorde.
 * Com `goalOk` falso (chegou ao fim sem cumprir a condição de vitória) não conta nada: nem vitória,
 * nem recorde, nem prova de conclusão.
 */
export function clearMaker(uid: string, ms: number, goalOk = true): { first: boolean; record: boolean } {
  const lv = getMaker(uid);
  if (!lv || !goalOk) return { first: false, record: false };
  const first = !lv.cleared;
  const record = lv.bestMs === undefined || ms < lv.bestMs;
  lv.cleared = true;
  lv.clears += 1;
  if (record) lv.bestMs = Math.round(ms);
  putMaker(lv);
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
