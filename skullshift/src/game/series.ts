/**
 * Versus em série: melhor de 1, 3 ou 5 rodadas. Guarda o placar e as estatísticas de cada
 * jogador (derrubadas, contra-golpes, transformações e itens pegos) somadas ao longo da série,
 * para a tela de resultado do fim.
 */
export type StatKey = 'kos' | 'counters' | 'shifts' | 'items';
export type Stats = Record<StatKey, number>;

export interface Series {
  bestOf: number;
  wins: number[];
  /** Rodada atual (começa em 1). */
  round: number;
  stats: Stats[];
}

const blank = (): Stats => ({ kos: 0, counters: 0, shifts: 0, items: 0 });

export function newSeries(bestOf: number, players = 2): Series {
  return { bestOf, wins: Array(players).fill(0), round: 1, stats: Array.from({ length: players }, blank) };
}

/** Vitórias para levar a série. */
export function needed(s: Series): number {
  return Math.floor(s.bestOf / 2) + 1;
}

/** Fim de uma rodada: uma série nova (a anterior fica como estava). */
export function recordWin(s: Series, pi: number): Series {
  const wins = s.wins.slice();
  wins[pi]++;
  return { bestOf: s.bestOf, wins, round: s.round + 1, stats: s.stats.map((x) => ({ ...x })) };
}

/** Quem levou a série, ou -1 se ainda não acabou. */
export function champion(s: Series): number {
  return s.wins.findIndex((w) => w >= needed(s));
}

export function addStat(s: Series, pi: number, key: StatKey): void {
  if (s.stats[pi]) s.stats[pi][key]++;
}

export const STAT_LABEL: Record<StatKey | 'wins', string> = {
  wins: 'Rodadas vencidas',
  kos: 'Derrubadas',
  counters: 'Contra-golpes',
  shifts: 'Transformações',
  items: 'Itens pegos',
};

export interface StatRow {
  key: StatKey | 'wins';
  label: string;
  values: number[];
  /** Quem foi melhor nesta linha (-1 = empate). */
  best: number;
}

export function statRows(s: Series): StatRow[] {
  const keys: (StatKey | 'wins')[] = ['wins', 'kos', 'counters', 'shifts', 'items'];
  return keys.map((key) => {
    const values = key === 'wins' ? s.wins.slice() : s.stats.map((x) => x[key]);
    const top = Math.max(...values);
    const best = values.filter((v) => v === top).length === 1 ? values.indexOf(top) : -1;
    return { key, label: STAT_LABEL[key], values, best };
  });
}

const CHOICES = [1, 3, 5];
export function nextBestOf(b: number): number {
  const i = CHOICES.indexOf(b);
  return i < 0 ? 3 : CHOICES[(i + 1) % CHOICES.length];
}
