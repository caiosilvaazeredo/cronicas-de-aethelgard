/**
 * Desafio sem fim da Oficina (item 5): fases baixadas em sequência, sorteadas sem repetir até
 * acabar a lista, com vidas. Vencer soma uma fase; morrer, perder o desafio da fase ou pular custa
 * uma vida; sem vidas, acaba e o recorde (fases vencidas) fica guardado neste navegador.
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

export interface EndlessRun {
  /** Uids das fases que entram no sorteio. */
  pool: string[];
  /** Ordem sorteada da volta atual; `order[pos]` é a fase em jogo. */
  order: string[];
  pos: number;
  lives: number;
  cleared: number;
  skipped: number;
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
  return list.filter((l) => l.from === 'code' && l.cleared).map((l) => l.uid);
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
}

/** `all` = todas as fases guardadas; `shown` = as que os filtros da aba deixam ver (padrão: todas). */
export function endlessPoolInfo(all: MakerLevel[], shown: MakerLevel[] = all): EndlessPoolInfo {
  const code = all.filter((l) => l.from === 'code');
  const pool = endlessPool(shown);
  const proven = code.filter((l) => l.cleared).length;
  return { pool, total: code.length, semProva: code.length - proven, filtradas: Math.max(0, proven - pool.length), falta: Math.max(0, ENDLESS_MIN - pool.length) };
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
  r.pos += 1;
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
  return { lives: run.lives, over: run.lives === 0 };
}

/** Pula a fase em jogo: custa uma vida. Sem vidas, `over` e nenhuma próxima. */
export function endlessSkip(rnd: () => number = Math.random): { over: boolean; next: string | null } | null {
  const l = endlessLose();
  if (!l) return null;
  run!.skipped += 1;
  return l.over ? { over: true, next: null } : { over: false, next: advance(rnd) };
}

/** Recorde guardado (fases vencidas numa partida). */
export function endlessBest(): number {
  try {
    const v = JSON.parse(window.localStorage.getItem(ENDLESS_KEY) ?? 'null');
    const b = v && typeof v === 'object' ? (v as Record<string, unknown>).best : undefined;
    return typeof b === 'number' && Number.isFinite(b) ? Math.min(BEST_MAX, Math.max(0, Math.round(b))) : 0;
  } catch {
    return 0;
  }
}

/** Acaba a partida (sem vidas ou saindo): grava o recorde e guarda o resultado para o hub. */
export function endlessEnd(): EndlessResult | null {
  if (!run) return null;
  const prev = endlessBest();
  const cleared = Math.min(BEST_MAX, run.cleared);
  const record = cleared > prev;
  if (record) {
    try {
      window.localStorage.setItem(ENDLESS_KEY, JSON.stringify({ best: cleared }));
    } catch {
      /* armazenamento cheio: o recorde só não fica */
    }
  }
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
