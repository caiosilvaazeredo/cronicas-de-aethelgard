/**
 * Desafio do dia: uma dungeon com a semente do dia — o mesmo mapa, os mesmos eventos e as
 * mesmas salas para todo mundo naquele dia. Guarda tentativas, a melhor campanha (salas
 * vencidas) e a sequência de dias vencidos seguidos.
 */
export function dailyKey(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Semente a partir da data (FNV-1a). */
export function dailySeed(key: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** A área do dia, entre as liberadas (a lista deve vir sempre na mesma ordem). */
export function dailyArea<T>(key: string, areas: readonly T[]): T | undefined {
  if (!areas.length) return undefined;
  return areas[dailySeed(key + '#area') % areas.length];
}

export interface DailyState {
  key: string;
  tries: number;
  bestRooms: number;
  won: boolean;
  /** Dias seguidos vencidos (até o último dia vencido). */
  streak: number;
  lastWon?: string;
}

const prevDay = (key: string): string => {
  const [y, m, d] = key.split('-').map(Number);
  return dailyKey(new Date(y, m - 1, d - 1));
};

const int = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);

/** Estado guardado com tipo errado (navegador, versão antiga): corrige campo a campo. */
function sane(v: unknown): DailyState | undefined {
  if (!v || typeof v !== 'object' || typeof (v as DailyState).key !== 'string') return undefined;
  const s = v as DailyState;
  return { key: s.key, tries: int(s.tries), bestRooms: int(s.bestRooms), won: s.won === true, streak: int(s.streak), lastWon: typeof s.lastWon === 'string' ? s.lastWon : undefined };
}

/** O estado de hoje (zera tentativas num dia novo; a sequência quebra se pulou um dia). */
export function today(raw: DailyState | undefined, key: string): DailyState {
  const state = sane(raw);
  if (state && state.key === key) return state;
  const alive = state?.lastWon === prevDay(key) || state?.lastWon === key;
  return { key, tries: 0, bestRooms: 0, won: false, streak: alive ? (state?.streak ?? 0) : 0, lastWon: state?.lastWon };
}

export function startTry(s: DailyState): DailyState {
  return { ...s, tries: s.tries + 1 };
}

/** Fim de uma tentativa: quantas salas venceu e se derrubou o guardião. Diz se é a 1ª vitória do dia. */
export function finishTry(s: DailyState, rooms: number, won: boolean): { state: DailyState; firstWin: boolean } {
  const firstWin = won && !s.won;
  return {
    firstWin,
    state: {
      ...s,
      bestRooms: Math.max(s.bestRooms, rooms),
      won: s.won || won,
      streak: firstWin ? s.streak + 1 : s.streak,
      lastWon: won ? s.key : s.lastWon,
    },
  };
}
