/**
 * Desafio sem fim da Oficina (item 5): fases baixadas em sequência, sorteadas sem repetir até
 * acabar a lista, com vidas. Vencer soma uma fase; morrer, perder o desafio da fase ou pular custa
 * uma vida; sem vidas, acaba e o recorde (fases vencidas) fica guardado neste navegador.
 *
 * MOP3-01: pular é de graça antes da 1ª perda na fase ou depois de 3 perdas nela (a fase pode ser troll);
 * no meio custa uma vida. "Tirar do sorteio" guarda o uid em `hide` (até `ENDLESS_HIDE_MAX`), e o sorteio
 * não traz mais aquela fase até o jogador devolver as tiradas.
 *
 * Módulo puro (sem Phaser): a partida em andamento vive só na memória (sobrevive à troca de cena,
 * não a recarregar a página); só o recorde vai para o `localStorage`. O hub começa, o jogo conta.
 */
import type { MakerLevel } from './store';

export const ENDLESS_KEY = 'skullshift.maker.endless.v1';
/** Mínimo de baixadas para começar. */
export const ENDLESS_MIN = 3;
/** Vidas no começo. */
export const ENDLESS_LIVES = 5;
/** Teto de vidas (a vida extra não passa disto). */
export const ENDLESS_LIVES_MAX = 9;
/** Uma vida extra a cada tantas fases vencidas. */
export const ENDLESS_BONUS_EVERY = 5;
/** Teto do recorde guardado. */
const BEST_MAX = 9999;
/** Teto das fases tiradas do sorteio (as mais antigas saem primeiro). */
export const ENDLESS_HIDE_MAX = 60;
/** Perdas na mesma fase a partir das quais pular fica de graça. */
export const ENDLESS_FREE_AFTER = 3;

export interface EndlessRun {
  /** Uids das fases que entram no sorteio. */
  pool: string[];
  /** Ordem sorteada da volta atual; `order[pos]` é a fase em jogo. */
  order: string[];
  pos: number;
  lives: number;
  cleared: number;
  skipped: number;
  /** Vidas perdidas na fase em jogo (zera ao trocar de fase). Ausente = 0. */
  here?: number;
}

export interface EndlessResult {
  cleared: number;
  best: number;
  record: boolean;
}

let run: EndlessRun | null = null;
let last: EndlessResult | null = null;

/**
 * Quem entra no sorteio: só as baixadas (de outros) com prova de conclusão (O5: o autor venceu, ou
 * você mesmo já venceu aqui), na ordem da lista recebida. "Sem prova" fica de fora: pode ser impossível.
 */
export function endlessPool(list: MakerLevel[]): string[] {
  const hide = new Set(endlessHidden());
  return list.filter((l) => l.from === 'code' && l.cleared && !hide.has(l.uid)).map((l) => l.uid);
}

/** O que está guardado na chave do sem fim (recorde e tiradas), já saneado. */
function stored(): { best: number; hide: string[] } {
  try {
    const v = JSON.parse(window.localStorage.getItem(ENDLESS_KEY) ?? 'null');
    const o = v && typeof v === 'object' ? (v as Record<string, unknown>) : {};
    const b = o.best;
    const best = typeof b === 'number' && Number.isFinite(b) ? Math.min(BEST_MAX, Math.max(0, Math.round(b))) : 0;
    return { best, hide: saneHide(o.hide) };
  } catch {
    return { best: 0, hide: [] };
  }
}

/** Lista de uids tiradas: textos de 1 a 40 letras, sem repetir, só as `ENDLESS_HIDE_MAX` mais novas. */
export function saneHide(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  const out: string[] = [];
  for (const x of v) if (typeof x === 'string' && x && x.length <= 40 && !out.includes(x)) out.push(x);
  return out.slice(-ENDLESS_HIDE_MAX);
}

function store(best: number, hide: string[]): boolean {
  try {
    window.localStorage.setItem(ENDLESS_KEY, JSON.stringify(hide.length ? { best, hide } : { best }));
    return true;
  } catch {
    return false;
  }
}

/** Uids tirados do sorteio neste navegador. */
export function endlessHidden(): string[] {
  return stored().hide;
}

/** Devolve ao sorteio todas as fases tiradas. */
export function endlessUnhideAll(): boolean {
  const s = stored();
  return s.hide.length ? store(s.best, []) : true;
}

/**
 * Tira a fase em jogo do sorteio (a pausa chama antes de pular): grava em `hide` e a tira da partida
 * em andamento, para não voltar na próxima volta. Falso fora do desafio.
 */
export function endlessHideCurrent(): boolean {
  const uid = endlessCurrent();
  if (!run || !uid) return false;
  const s = stored();
  store(s.best, saneHide([...s.hide.filter((u) => u !== uid), uid]));
  run.pool = run.pool.filter((u) => u !== uid);
  return true;
}

/** Quanto custa pular a fase em jogo agora: 0 (grátis) ou 1 vida. 0 fora do desafio. */
export function endlessSkipCost(): 0 | 1 {
  if (!run) return 0;
  const h = run.here ?? 0;
  return h === 0 || h >= ENDLESS_FREE_AFTER ? 0 : 1;
}

/** O sorteio explicado (MOJ2-03, MOP2-06): `total` = semProva + filtradas + pool.length. */
export interface EndlessPoolInfo {
  /** Uids que entram no sorteio. */
  pool: string[];
  /** Baixadas guardadas. */
  total: number;
  /** Baixadas sem prova de conclusão (não entram). */
  semProva: number;
  /** Baixadas com prova que o filtro da aba (etiqueta, favoritas) deixou de fora. */
  filtradas: number;
  /** Quantas fases com prova faltam para começar (0 = dá para começar). */
  falta: number;
  /** Baixadas com prova que o jogador tirou do sorteio (MOP3-01 b). */
  tiradas: number;
}

/**
 * `all` = todas as fases guardadas; `shown` = as que os filtros da aba deixam ver (padrão: todas).
 * `total` = semProva + tiradas + filtradas + pool.length.
 */
export function endlessPoolInfo(all: MakerLevel[], shown: MakerLevel[] = all): EndlessPoolInfo {
  const code = all.filter((l) => l.from === 'code');
  const pool = endlessPool(shown);
  const hide = new Set(endlessHidden());
  const proven = code.filter((l) => l.cleared);
  const tiradas = proven.filter((l) => hide.has(l.uid)).length;
  return { pool, total: code.length, semProva: code.length - proven.length, tiradas, filtradas: Math.max(0, proven.length - tiradas - pool.length), falta: Math.max(0, ENDLESS_MIN - pool.length) };
}

function shuffle(pool: string[], rnd: () => number, avoidFirst?: string): string[] {
  const a = [...pool];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.min(0.999999, Math.max(0, rnd())) * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  // Volta nova: não repete na hora a última fase da volta anterior.
  if (avoidFirst && a.length > 1 && a[0] === avoidFirst) [a[0], a[1]] = [a[1], a[0]];
  return a;
}

/** Começa (sem repetir uids). Null se há menos de `ENDLESS_MIN` fases. */
export function endlessBegin(pool: string[], rnd: () => number = Math.random): EndlessRun | null {
  const uniq = [...new Set(pool.filter((u) => typeof u === 'string' && u))];
  if (uniq.length < ENDLESS_MIN) {
    run = null;
    return null;
  }
  last = null;
  run = { pool: uniq, order: shuffle(uniq, rnd), pos: 0, lives: ENDLESS_LIVES, cleared: 0, skipped: 0 };
  return run;
}

/** Partida em andamento (ou null). Não mude o objeto: use as funções. */
export function endlessRun(): Readonly<EndlessRun> | null {
  return run;
}

/** Uid da fase em jogo no desafio (ou null fora dele). */
export function endlessCurrent(): string | null {
  return run ? run.order[run.pos] ?? null : null;
}

function advance(rnd: () => number): string {
  const r = run!;
  const prev = r.order[r.pos];
  r.here = 0;
  r.pos += 1;
  // Fase tirada do sorteio no meio da volta: não aparece de novo nesta volta.
  while (r.pos < r.order.length && !r.pool.includes(r.order[r.pos])) r.pos += 1;
  if (r.pos >= r.order.length) {
    r.order = shuffle(r.pool, rnd, prev);
    r.pos = 0;
  }
  return r.order[r.pos];
}

/** Venceu a fase em jogo: +1 fase, vida extra a cada `ENDLESS_BONUS_EVERY`, sorteia a próxima. */
export function endlessWin(rnd: () => number = Math.random): { bonus: boolean; next: string } | null {
  if (!run) return null;
  run.cleared += 1;
  const bonus = run.cleared % ENDLESS_BONUS_EVERY === 0 && run.lives < ENDLESS_LIVES_MAX;
  if (bonus) run.lives += 1;
  return { bonus, next: advance(rnd) };
}

/** Perdeu uma vida (morte, ou desafio da fase perdido que não veio de uma morte). */
export function endlessLose(): { lives: number; over: boolean } | null {
  if (!run) return null;
  run.lives = Math.max(0, run.lives - 1);
  run.here = (run.here ?? 0) + 1;
  return { lives: run.lives, over: run.lives === 0 };
}

/**
 * Pula a fase em jogo: grátis antes da 1ª perda nela ou depois de `ENDLESS_FREE_AFTER` perdas
 * (`endlessSkipCost`), senão custa uma vida. Sem vidas, ou sem nenhuma fase no sorteio (todas
 * tiradas), `over` e nenhuma próxima.
 */
export function endlessSkip(rnd: () => number = Math.random): { over: boolean; next: string | null } | null {
  if (!run) return null;
  const over = endlessSkipCost() === 1 ? endlessLose()!.over : false;
  run.skipped += 1;
  if (over || !run.pool.length) return { over: true, next: null };
  return { over: false, next: advance(rnd) };
}

/** Recorde guardado (fases vencidas numa partida). */
export function endlessBest(): number {
  return stored().best;
}

/** Acaba a partida (sem vidas ou saindo): grava o recorde e guarda o resultado para o hub. */
export function endlessEnd(): EndlessResult | null {
  if (!run) return null;
  const s = stored();
  const prev = s.best;
  const cleared = Math.min(BEST_MAX, run.cleared);
  const record = cleared > prev;
  // Armazenamento cheio: o recorde só não fica. As tiradas continuam.
  if (record) store(cleared, s.hide);
  run = null;
  last = { cleared, best: Math.max(prev, cleared), record };
  return last;
}

/** O hub pega (uma vez) o resultado da última partida para mostrar o resumo. */
export function endlessTakeResult(): EndlessResult | null {
  const r = last;
  last = null;
  return r;
}
