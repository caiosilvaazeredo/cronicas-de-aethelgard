/**
 * Fantasma do melhor tempo da Oficina (item 13): o caminho do herói na vitória que bateu o recorde
 * (do início, com a condição de vitória cumprida), refeito translúcido nas partidas seguintes da
 * mesma fase. Fica em `MakerLevel.ghost` (texto comprimido), nunca no código SKS1.
 *
 * Amostra: posição do sprite do jogador 0 a cada `GHOST_STEP_MS` (alinhada ao tempo da partida, para
 * o fantasma andar no mesmo relógio). O rastro do teste (`editor/trail.ts`) não serve: ele pula
 * pontos parados e não guarda o tempo.
 *
 * Formato (`encodeGhost`): `G1` + 1 letra do passo (`1`–`8` = 100–800 ms) + números em "varint" de
 * 64 letras (A–Z a–z 0–9 - _; 5 bits por letra, o 6º diz "continua"), em zigue-zague: o primeiro par
 * é absoluto, os outros são diferenças. Posições em múltiplos de `GHOST_Q` px. Parado ou correndo
 * gasta ~2 letras por amostra. Se passar de `GHOST_MAX_CHARS`, fica um ponto sim um não (passo
 * dobra) até caber; passou de 800 ms, não guarda.
 *
 * Módulo puro (sem Phaser, sem armazenamento).
 */

export const GHOST_STEP_MS = 100;
/** Quantização das posições (px). */
export const GHOST_Q = 4;
/** Teto do texto guardado por fase (60 fases × 8 KB no pior caso). */
export const GHOST_MAX_CHARS = 8000;
/** Teto de amostras gravadas (10 min a 100 ms); depois disso a gravação para. */
export const GHOST_MAX_SAMPLES = 6000;
/** Teto de coordenada (40 cenários × 1280 px, com folga). */
const COORD_MAX = 60000;
const STEP_MAX = 8;

const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const VAL: Record<string, number> = {};
for (let i = 0; i < ABC.length; i++) VAL[ABC[i]] = i;

/** Caminho decodificado: passo (ms) e posições planas [x0, y0, x1, y1, ...] em px. */
export interface Ghost {
  step: number;
  pts: number[];
}

const zig = (n: number) => (n >= 0 ? n * 2 : -n * 2 - 1);
const unzig = (n: number) => (n % 2 ? -(n + 1) / 2 : n / 2);

function put(out: string[], n: number): void {
  let v = zig(n);
  for (;;) {
    const d = v % 32;
    v = Math.floor(v / 32);
    out.push(ABC[d + (v > 0 ? 32 : 0)]);
    if (v === 0) return;
  }
}

function pack(pts: readonly number[], every: number): string {
  const out: string[] = [];
  let px = 0;
  let py = 0;
  for (let i = 0; i + 1 < pts.length; i += 2 * every) {
    const x = Math.round(pts[i] / GHOST_Q);
    const y = Math.round(pts[i + 1] / GHOST_Q);
    put(out, x - px);
    put(out, y - py);
    px = x;
    py = y;
  }
  return out.join('');
}

/** Comprime o caminho (passo de 100 ms). Null se vazio, malformado ou grande demais. */
export function encodeGhost(pts: readonly number[]): string | null {
  if (pts.length < 2 || pts.length % 2 || !pts.every((v) => Number.isFinite(v) && Math.abs(v) <= COORD_MAX)) return null;
  const n = pts.length / 2;
  if (n > GHOST_MAX_SAMPLES) return null;
  for (let every = 1; every <= STEP_MAX; every *= 2) {
    const s = `G1${every}${pack(pts, every)}`;
    if (s.length <= GHOST_MAX_CHARS) return s;
  }
  return null;
}

/** Lê um fantasma guardado (ou null se não for um fantasma válido). */
export function decodeGhost(s: unknown): Ghost | null {
  if (typeof s !== 'string' || s.length < 5 || s.length > GHOST_MAX_CHARS || !s.startsWith('G1')) return null;
  const every = Number(s[2]);
  if (![1, 2, 4, 8].includes(every)) return null;
  const nums: number[] = [];
  let v = 0;
  let mul = 1;
  for (let i = 3; i < s.length; i++) {
    const d = VAL[s[i]];
    if (d === undefined) return null;
    v += (d % 32) * mul;
    if (d >= 32) {
      mul *= 32;
      if (mul > 2 ** 30) return null;
    } else {
      nums.push(unzig(v));
      v = 0;
      mul = 1;
    }
  }
  if (mul !== 1 || nums.length < 2 || nums.length % 2) return null;
  const pts: number[] = [];
  let x = 0;
  let y = 0;
  for (let i = 0; i < nums.length; i += 2) {
    x += nums[i];
    y += nums[i + 1];
    if (Math.abs(x * GHOST_Q) > COORD_MAX || Math.abs(y * GHOST_Q) > COORD_MAX) return null;
    pts.push(x * GHOST_Q, y * GHOST_Q);
  }
  return { step: GHOST_STEP_MS * every, pts };
}

/** Texto do fantasma, se for válido (para o saneamento do `MakerLevel`). */
export function saneGhost(s: unknown): string | undefined {
  return decodeGhost(s) ? (s as string) : undefined;
}

/**
 * Onde está o fantasma no tempo `ms` da partida (interpola). `dir` = lado para onde anda (1/−1;
 * parado mantém 1). `done` = já acabou o caminho (o fantasma fica no último ponto).
 */
export function ghostPos(g: Ghost, ms: number): { x: number; y: number; dir: 1 | -1; done: boolean } | null {
  const n = g.pts.length / 2;
  if (!n) return null;
  const t = Math.max(0, ms) / g.step;
  const i = Math.floor(t);
  if (i >= n - 1) {
    const dx = n > 1 ? g.pts[2 * (n - 1)] - g.pts[2 * (n - 2)] : 0;
    return { x: g.pts[2 * (n - 1)], y: g.pts[2 * (n - 1) + 1], dir: dx < 0 ? -1 : 1, done: t > n - 1 };
  }
  const k = t - i;
  const ax = g.pts[2 * i];
  const ay = g.pts[2 * i + 1];
  const bx = g.pts[2 * i + 2];
  const by = g.pts[2 * i + 3];
  return { x: ax + (bx - ax) * k, y: ay + (by - ay) * k, dir: bx - ax < 0 ? -1 : 1, done: false };
}

/**
 * Gravador da partida (o jogo cria um por partida): `tick(x, y, runMs)` a cada quadro grava uma
 * amostra por passo de 100 ms (repete a última se o quadro pulou), até `GHOST_MAX_SAMPLES`.
 */
export class GhostRec {
  readonly pts: number[] = [];
  tick(x: number, y: number, runMs: number): void {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    while (this.pts.length / 2 < GHOST_MAX_SAMPLES && (this.pts.length / 2) * GHOST_STEP_MS <= runMs) this.pts.push(Math.round(x), Math.round(y));
  }
  /** Texto comprimido para `clearMaker` (null = não guardar). */
  encode(): string | null {
    return encodeGhost(this.pts);
  }
}
