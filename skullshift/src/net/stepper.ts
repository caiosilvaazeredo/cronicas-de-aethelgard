/** Um passo da simulação: 1/60 s, igual nos dois computadores. */
export const STEP_MS = 1000 / 60;
/** No máximo tantos passos por quadro de tela (aba que ficou parada não despeja tudo de uma vez). */
const MAX_STEPS = 8;

/**
 * Converte o tempo real da tela em passos fixos de simulação. 'tryStep' faz um passo e devolve
 * falso se não deu (comandos do outro ainda não chegaram): aí o relógio espera em vez de acumular.
 */
export class FixedStepper {
  private acc = 0;

  advance(realMs: number, tryStep: () => boolean): number {
    this.acc = Math.min(this.acc + Math.max(0, realMs), STEP_MS * MAX_STEPS);
    let n = 0;
    while (this.acc >= STEP_MS && n < MAX_STEPS) {
      if (!tryStep()) {
        this.acc = Math.min(this.acc, STEP_MS);
        break;
      }
      this.acc -= STEP_MS;
      n++;
    }
    return n;
  }
}

/**
 * Ritmo combinado: quem está adiantado (desvio de 1 quadro ou mais) espera um passo de vez em
 * quando, em vez de correr até o limite e travar esperando os comandos do outro. A diferença some
 * aos poucos e o jogo não dá trancos.
 */
export class Pacer {
  private since = 0;
  private avg = 0;
  /** `alpha` < 1 suaviza o desvio (média móvel, V5): um desvio que vai e volta (−2/+2) não pausa; um fixo pausa. */
  constructor(
    private readonly every = 6,
    private readonly alpha = 1,
  ) {}

  shouldWait(drift: number): boolean {
    this.since++;
    this.avg += this.alpha * (drift - this.avg);
    if (this.avg < 1 || this.since < this.every) return false;
    this.since = 0;
    return true;
  }
}
