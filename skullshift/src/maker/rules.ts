/**
 * Regras da partida da Oficina (módulo puro, sem Phaser): condição de vitória, cenário de uma
 * posição e se o teste começou do início. A cena só chama; os textos são do jogo (PT-BR) e passam
 * por `tr`/`trf` em quem mostra.
 */
import { GOALS, type LevelGoal } from '../editor/goals';

export type GoalEvent = 'death' | 'jump' | 'kill' | 'coin';

/** Estado da condição numa partida. */
export interface GoalState {
  goal?: LevelGoal;
  startMs: number;
  nowMs: number;
  deaths: number;
  jumps: number;
  kills: number;
  coins: number;
}

/** Começa a contar (sem condição: tudo vale, só chegar ao fim). */
export function goalStart(goal: LevelGoal | undefined, nowMs: number): GoalState {
  return { goal: goal && goal.k in GOALS ? goal : undefined, startMs: nowMs, nowMs, deaths: 0, jumps: 0, kills: 0, coins: 0 };
}

/** Conta um acontecimento (morte, pulo, inimigo derrotado, moedas). */
export function goalEvent(st: GoalState, ev: GoalEvent, n = 1): void {
  const k = Math.max(0, Math.round(Number.isFinite(n) ? n : 0));
  if (ev === 'death') st.deaths += k;
  else if (ev === 'jump') st.jumps += k;
  else if (ev === 'kill') st.kills += k;
  else st.coins += k;
}

/** Avança o relógio (para o tempo limite). */
export function goalTick(st: GoalState, nowMs: number): void {
  if (nowMs > st.nowMs) st.nowMs = nowMs;
}

/** Valor da condição (o `n` limpo, ou o inicial da tabela). */
function need(g: LevelGoal): number {
  return g.n ?? GOALS[g.k].def ?? 0;
}

/** Segundos que faltam no tempo limite (null se a condição não é de tempo). */
export function goalLeft(st: GoalState, nowMs = st.nowMs): number | null {
  if (st.goal?.k !== 'time') return null;
  return Math.max(0, Math.ceil(need(st.goal) - (Math.max(nowMs, st.nowMs) - st.startMs) / 1000));
}

/**
 * Motivo da falha já durante a partida (morreu, pulou, o tempo acabou), ou null. As que contam
 * (inimigos, moedas) só falham na chegada: veja `goalMissing`.
 */
export function goalFailed(st: GoalState): string | null {
  const g = st.goal;
  if (!g) return null;
  if (g.k === 'nodeath' && st.deaths > 0) return 'Você morreu.';
  if (g.k === 'nojump' && st.jumps > 0) return 'Você pulou.';
  if (g.k === 'time' && (st.nowMs - st.startMs) / 1000 > need(g)) return 'O tempo acabou.';
  return null;
}

/** Na chegada: o que faltou (texto com `{0}` e o número), ou null se cumpriu. */
export function goalMissing(st: GoalState): { text: string; n: number } | null {
  const g = st.goal;
  if (!g) return null;
  if (g.k === 'kills' && st.kills < need(g)) {
    const n = need(g) - st.kills;
    return { text: n === 1 ? 'Faltou 1 inimigo.' : 'Faltaram {0} inimigos.', n };
  }
  if (g.k === 'coins' && st.coins < need(g)) {
    const n = need(g) - st.coins;
    return { text: n === 1 ? 'Faltou 1 moeda.' : 'Faltaram {0} moedas.', n };
  }
  return null;
}

/** Chamar na chegada: a condição foi cumprida (sem condição, sempre). */
export function goalOk(st: GoalState): boolean {
  return goalFailed(st) === null && goalMissing(st) === null;
}

/** Progresso das que contam ({have, need}; have não passa de need), ou null. */
export function goalProgress(st: GoalState): { have: number; need: number } | null {
  const g = st.goal;
  if (!g || (g.k !== 'kills' && g.k !== 'coins')) return null;
  const n = need(g);
  return { have: Math.min(n, g.k === 'kills' ? st.kills : st.coins), need: n };
}

/** Cenário (a partir de 0) de uma posição x, preso entre 0 e `screens - 1`. */
export function screenOfX(x: number, screenW: number, screens = Infinity): number {
  if (!Number.isFinite(x) || !(screenW > 0)) return 0;
  return Math.max(0, Math.min(screens - 1, Math.floor(x / screenW)));
}

/**
 * O teste começou do início da fase? ("Testar daqui" troca o início na fase montada: se ele não é
 * o início guardado, a vitória não vale como prova de conclusão.)
 */
export function startedAtStart(current: readonly number[] | undefined, saved: readonly number[] | undefined): boolean {
  if (!current || !saved) return !current && !saved;
  return current.length === saved.length && current.every((v, i) => v === saved[i]);
}

/** O que fez o jogador perder no desafio sem fim. */
export type EndlessLoss = 'death' | 'fail' | 'skip';

/**
 * Vidas que uma perda custa no desafio sem fim: morrer, perder o desafio da fase ou pular custam
 * uma; a falha do desafio que veio de uma morte ("sem morrer") não cobra de novo (a morte já pagou).
 */
export function endlessCost(loss: EndlessLoss, fromDeath = false): 0 | 1 {
  return loss === 'fail' && fromDeath ? 0 : 1;
}
