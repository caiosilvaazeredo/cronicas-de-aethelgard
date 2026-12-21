/**
 * Rastro do último teste no editor (item 4): por onde o herói passou e onde morreu no último
 * "Testar" do editor. O editor arma (`trailArm`) antes de testar e desarma ao voltar; o jogo grava
 * (`trailBegin` em cada partida / `trailSample` / `trailDeath` / `trailEnd`); o editor desenha (`lastTrail`).
 *
 * Fica na memória e numa cópia em `sessionStorage` (sobrevive a recarregar a aba, some ao fechar).
 * Nada vai para o código da fase nem para o `localStorage`. Módulo puro (sem Phaser).
 *
 * Unidades: posições do mundo do jogo em pixels (x a partir do começo da fase, y para baixo),
 * arredondadas. `trailGrid` converte para a grade do editor (g = tile desde o início, h = altura).
 */
import { FLOOR_Y, TILE } from '../config';

export const TRAIL_KEY = 'skullshift.trail.v1';
/** Intervalo mínimo entre dois pontos. */
export const TRAIL_STEP_MS = 100;
/** Distância mínima (px) entre dois pontos (parado não grava). */
export const TRAIL_MIN_PX = 12;
/** Teto de pontos somando os traços: ao encher, o traço mais longo fica com um ponto sim um não. */
export const TRAIL_MAX_PTS = 1500;
/** Teto de traços (ficam os mais recentes). */
export const TRAIL_MAX_RUNS = 12;
/** Teto de mortes marcadas. */
export const TRAIL_MAX_DEATHS = 60;
/** Teto de coordenada (40 cenários × 1280 px, com folga). */
const COORD_MAX = 60000;

export type TrailEnd = 'win' | 'fail' | 'quit';

/**
 * Rastro de um teste (do "Testar" até voltar ao editor). Cada reinício da fase e cada morte
 * (o herói reaparece no ponto de controle) começam um traço novo, para a linha não "pular".
 */
export interface TestTrail {
  /** Fase testada: `trailKey(id, uid)`. */
  key: string;
  /** Traços em ordem (o último é a tentativa mais recente); cada um é [x0, y0, x1, y1, ...]. */
  runs: number[][];
  /** Mortes: [x0, y0, x1, y1, ...]. */
  deaths: number[];
  /** Como acabou a última tentativa (null = em andamento, ou a aba fechou no meio). */
  end: TrailEnd | null;
}

let armed: string | null = null;
let cur: TestTrail | null = null;
let lastMs = -Infinity;

/** Chave da fase: id da fase; na Oficina, `maker:<uid>`. */
export function trailKey(levelId: string, makerUid?: string | null): string {
  return makerUid ? `maker:${makerUid}` : levelId;
}

function save(): void {
  try {
    if (cur) window.sessionStorage.setItem(TRAIL_KEY, JSON.stringify(cur));
  } catch {
    /* sem sessionStorage: fica só na memória */
  }
}

/** Editor (antes de testar): rastro novo; o jogo desta fase grava até o editor desarmar. */
export function trailArm(key: string): void {
  armed = key;
  cur = { key, runs: [], deaths: [], end: null };
  lastMs = -Infinity;
  save();
}
/** Editor (ao voltar): para de gravar (o rastro fica para desenhar). */
export function trailDisarm(): void {
  armed = null;
}
/** Jogo: a chave armada (ou null = não gravar). */
export function trailArmed(): string | null {
  return armed;
}

function newRun(): void {
  if (!cur) return;
  const last = cur.runs[cur.runs.length - 1];
  if (!last || last.length) cur.runs.push([]);
  if (cur.runs.length > TRAIL_MAX_RUNS) cur.runs.splice(0, cur.runs.length - TRAIL_MAX_RUNS);
  lastMs = -Infinity;
}

/** Jogo (no começo de cada partida armada, inclusive reinício): traço novo. Chave errada = nada. */
export function trailBegin(key: string): void {
  if (armed !== key) return;
  if (!cur || cur.key !== key) cur = { key, runs: [], deaths: [], end: null };
  cur.end = null;
  newRun();
  save();
}

const clampC = (v: number) => Math.max(-COORD_MAX, Math.min(COORD_MAX, Math.round(v)));
const total = (t: TestTrail) => t.runs.reduce((n, r) => n + r.length / 2, 0);

/** Um ponto sim um não (o último fica). */
function halve(p: number[]): number[] {
  const keep: number[] = [];
  for (let i = 0; i < p.length; i += 4) keep.push(p[i], p[i + 1]);
  const n = p.length;
  if (n >= 2 && (keep[keep.length - 2] !== p[n - 2] || keep[keep.length - 1] !== p[n - 1])) keep.push(p[n - 2], p[n - 1]);
  return keep;
}

/** Jogo (a cada quadro): grava a posição do herói se passou o intervalo e ele andou. */
export function trailSample(x: number, y: number, ms: number): void {
  if (!armed || !cur || cur.key !== armed || cur.end || !Number.isFinite(x) || !Number.isFinite(y)) return;
  if (!cur.runs.length) cur.runs.push([]);
  if (ms - lastMs < TRAIL_STEP_MS) return;
  const p = cur.runs[cur.runs.length - 1];
  const n = p.length;
  if (n >= 2 && Math.hypot(x - p[n - 2], y - p[n - 1]) < TRAIL_MIN_PX) return;
  lastMs = ms;
  p.push(clampC(x), clampC(y));
  while (total(cur) > TRAIL_MAX_PTS) {
    let big = 0;
    cur.runs.forEach((r, i) => r.length > cur!.runs[big].length && (big = i));
    if (cur.runs[big].length <= 4) cur.runs.splice(big, 1);
    else cur.runs[big] = halve(cur.runs[big]);
  }
}

/** Jogo: o herói morreu aqui (grava na hora; o próximo ponto começa um traço novo). */
export function trailDeath(x: number, y: number): void {
  if (!armed || !cur || cur.key !== armed || cur.end || !Number.isFinite(x) || !Number.isFinite(y)) return;
  trailSample(x, y, Infinity);
  if (cur.deaths.length / 2 < TRAIL_MAX_DEATHS) cur.deaths.push(clampC(x), clampC(y));
  newRun();
  save();
}

/** Jogo: a tentativa acabou (vitória, desafio perdido, ou saiu/voltou ao editor). */
export function trailEnd(end: TrailEnd): void {
  if (!armed || !cur || cur.key !== armed || cur.end) return;
  cur.end = end;
  save();
}

/** Lista plana de pares numéricos com teto (o resto é descartado). */
function pairs(v: unknown, max: number): number[] {
  if (!Array.isArray(v)) return [];
  const out: number[] = [];
  for (let i = 0; i + 1 < v.length && out.length / 2 < max; i += 2) {
    const x = v[i];
    const y = v[i + 1];
    if (typeof x === 'number' && typeof y === 'number' && Number.isFinite(x) && Number.isFinite(y)) out.push(clampC(x), clampC(y));
  }
  return out;
}

/** Confere um rastro lido do `sessionStorage`: formato certo ou null. */
export function saneTrail(v: unknown): TestTrail | null {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
  const o = v as Record<string, unknown>;
  if (typeof o.key !== 'string' || !o.key || o.key.length > 80) return null;
  const end = o.end === 'win' || o.end === 'fail' || o.end === 'quit' ? o.end : null;
  const runs: number[][] = [];
  let left = TRAIL_MAX_PTS;
  const src = Array.isArray(o.runs) ? o.runs.slice(-TRAIL_MAX_RUNS) : [];
  for (const r of src) {
    const p = pairs(r, left);
    if (p.length) {
      runs.push(p);
      left -= p.length / 2;
    }
  }
  return { key: o.key, runs, deaths: pairs(o.deaths, TRAIL_MAX_DEATHS), end };
}

/** Editor: o último rastro desta fase (ou null se o último teste foi de outra fase / não houve). */
export function lastTrail(key: string): TestTrail | null {
  let t = cur;
  if (!t) {
    try {
      t = saneTrail(JSON.parse(window.sessionStorage.getItem(TRAIL_KEY) ?? 'null'));
    } catch {
      t = null;
    }
    cur = t;
  }
  if (!t || t.key !== key) return null;
  const runs = t.runs.filter((r) => r.length >= 2).map((r) => [...r]);
  return runs.length || t.deaths.length ? { key: t.key, runs, deaths: [...t.deaths], end: t.end } : null;
}

/** Esquece o rastro (memória e aba); ex.: o editor inseriu/apagou/trocou cenários. */
export function clearTrail(): void {
  cur = null;
  armed = null;
  try {
    window.sessionStorage.removeItem(TRAIL_KEY);
  } catch {
    /* nada */
  }
}

/** Posição do mundo → grade do editor: `g` em tiles desde o início da fase, `h` em tiles acima do chão. */
export function trailGrid(x: number, y: number): { g: number; h: number } {
  return { g: x / TILE, h: (FLOOR_Y - y) / TILE };
}
