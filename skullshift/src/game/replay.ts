/**
 * Replay do Versus: guarda os últimos segundos de cada jogador (posição, quadro da animação,
 * lado, transparência...) e da câmera, para reproduzir na tela de vitória. É só imagem (não
 * roda o jogo de novo), então não depende de a partida ser determinística.
 */
export interface FighterSnap {
  x: number;
  y: number;
  tex: string;
  frame: string | number;
  flip: boolean;
  alpha: number;
  angle: number;
  sx: number;
  sy: number;
  ox: number;
  oy: number;
}

export interface Snap {
  t: number;
  camX: number;
  camY: number;
  p: FighterSnap[];
}

export class ReplayBuffer {
  private snaps: Snap[] = [];
  /** Momento do golpe decisivo (o último que derrubou alguém), ou -1. */
  lastKo = -1;

  constructor(private keepMs = 6000) {}

  push(s: Snap): void {
    this.snaps.push(s);
    const cut = s.t - this.keepMs;
    let i = 0;
    while (i < this.snaps.length && this.snaps[i].t < cut) i++;
    if (i) this.snaps.splice(0, i);
  }

  get frames(): readonly Snap[] {
    return this.snaps;
  }

  /** O momento lento: o golpe decisivo, se está no trecho guardado; senão, a chegada (fim). */
  slowAt(): number {
    if (!this.snaps.length) return -1;
    const t0 = this.snaps[0].t;
    const t1 = this.snaps[this.snaps.length - 1].t;
    return this.lastKo >= t0 && this.lastKo <= t1 ? this.lastKo : t1 - 500;
  }

  /** Velocidade do replay no instante t: normal, e 1/4 perto do momento lento. */
  speedAt(t: number): number {
    const s = this.slowAt();
    if (s < 0) return 1;
    const d = t - s;
    return d > -450 && d < 700 ? 0.25 : 1;
  }

  /** O quadro guardado mais perto de t (sem passar dele). */
  at(t: number): Snap | undefined {
    let lo = 0;
    let hi = this.snaps.length - 1;
    if (hi < 0) return undefined;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (this.snaps[mid].t <= t) lo = mid;
      else hi = mid - 1;
    }
    return this.snaps[lo];
  }
}
