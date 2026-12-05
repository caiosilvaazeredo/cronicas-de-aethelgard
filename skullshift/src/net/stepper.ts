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
