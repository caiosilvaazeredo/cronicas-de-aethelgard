/**
 * Ajudas motoras da história (aba AJUDA, desligadas por padrão): cada uma vale uma vez por ponto de
 * volta e recarrega no próximo, ou quando a caveira renasce.
 * - rede: cair na água, na lava ou do céu devolve à última borda firme em vez de derrubar;
 * - osso: o primeiro golpe não derruba.
 * Partida jogada com ajuda ligada não grava tempo, medalha nem fantasma.
 */
export type AssistKind = 'net' | 'bone';

export class Assists {
  private spent = new Set<AssistKind>();
  private mark = NaN;
  /** Alguma ajuda esteve ligada nesta partida: o tempo não vale como recorde. */
  used = false;
  /** Última borda firme em que o jogador pisou. */
  safe?: { x: number; feet: number };

  /** Começo da partida. */
  reset(): void {
    this.spent.clear();
    this.mark = NaN;
    this.used = false;
    this.safe = undefined;
  }

  /** Gasta a ajuda, se ligada e cheia. */
  take(kind: AssistKind, on: boolean): boolean {
    if (!on || this.spent.has(kind)) return false;
    this.spent.add(kind);
    return true;
  }

  /** Renasceu: tudo cheio de novo. */
  refill(): void {
    this.spent.clear();
  }

  /** O ponto de volta está em `x`. Mudou de lugar: recarrega; devolve se o escudo voltou agora. */
  checkpoint(x: number): boolean {
    if (x === this.mark) return false;
    this.mark = x;
    const back = this.spent.has('bone');
    this.spent.clear();
    return back;
  }
}
