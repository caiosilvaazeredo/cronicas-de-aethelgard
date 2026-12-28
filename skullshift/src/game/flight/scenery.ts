import type { FlightWorld } from './world';

/** O acontecimento de cenário de cada voo (só acréscimos; o céu do jogo fica como está). */
export class FlightScenery {
  constructor(private w: FlightWorld) {}

  update(_time: number, _dt: number): void {
    void this.w;
  }
}
