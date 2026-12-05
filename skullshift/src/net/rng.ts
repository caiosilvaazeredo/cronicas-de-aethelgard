/**
 * Sorteio com semente (xorshift32). No online os dois jogadores usam a mesma semente e sorteiam
 * na mesma ordem, então a partida dá o mesmo resultado nos dois computadores.
 */
export class SeededRng {
  private s: number;

  constructor(seed: number) {
    this.s = (Math.imul(seed >>> 0, 2654435761) >>> 0) || 0x9e3779b9;
  }

  /** Estado interno (salvar/restaurar; entra no resumo que os jogadores comparam). */
  get state(): number {
    return this.s;
  }
  set state(v: number) {
    this.s = v >>> 0 || 0x9e3779b9;
  }

  /** Número em [0, 1). */
  next(): number {
    let s = this.s;
    s ^= s << 13;
    s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5;
    this.s = s >>> 0;
    return this.s / 4294967296;
  }

  /** Inteiro entre min e max (inclusive). */
  between(min: number, max: number): number {
    return min + Math.floor(this.next() * (max - min + 1));
  }

  pick<T>(a: readonly T[]): T {
    return a[Math.floor(this.next() * a.length)];
  }
}
