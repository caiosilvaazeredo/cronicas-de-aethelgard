import type { Editable } from '../editor/model';
import { saneEditable } from '../editor/sane';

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

/** O editor mudou a fase: guarda e pede nova prova de conclusão. */
export function editMaker(uid: string, ed: Editable): MakerLevel | undefined {
  const lv = getMaker(uid);
  if (!lv) return undefined;
  const same = JSON.stringify(lv.ed) === JSON.stringify(ed);
  lv.ed = ed;
  if (ed.props?.name) lv.name = String(ed.props.name).slice(0, 40);
  if (!same) {
    lv.cleared = false;
    lv.updated = Date.now();
  }
  putMaker(lv);
  return lv;
}

/** Venceu a fase: conta, guarda o melhor tempo e libera o compartilhamento. Devolve se é recorde. */
export function clearMaker(uid: string, ms: number): { first: boolean; record: boolean } {
  const lv = getMaker(uid);
  if (!lv) return { first: false, record: false };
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
