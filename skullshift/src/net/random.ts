import { SeededRng } from './rng';

/**
 * Sorteios que mudam a partida (eventos do Versus, itens caindo, decisões dos ajudantes). Fora do
 * online é o Math.random de sempre; no online vira o sorteio com semente da sala, igual nos dois
 * computadores. Sorteios só visuais (faíscas, poeira, som) continuam no Math.random: não mexem no
 * jogo e não gastam números da sequência compartilhada.
 */
let seeded: SeededRng | null = null;

export function useSeed(seed: number | null): void {
  seeded = seed === null ? null : new SeededRng(seed);
}

/** Estado do sorteio (entra no resumo que os dois comparam). */
export const randState = (): number => seeded?.state ?? 0;

export const rand = (): number => (seeded ? seeded.next() : Math.random());
export const between = (min: number, max: number): number => min + Math.floor(rand() * (max - min + 1));
export const fbetween = (min: number, max: number): number => min + rand() * (max - min);
export const pickOne = <T>(a: readonly T[]): T => a[Math.floor(rand() * a.length)];
export const chance = (p: number): boolean => rand() < p;
