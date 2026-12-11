import type { Link } from './peer';
import type { NetMatch, Transport } from './session';
import { STEP_MS } from './stepper';

/**
 * O que acontece em volta da partida online, pela conexão direta: os dois se apresentam, quem
 * criou a sala mede a distância (ida e volta) e começa a partida (fase, semente e atraso iguais
 * para os dois), revanche quando os dois pedem, e o aviso de que o amigo saiu.
 *
 * Mensagens de controle têm o campo 't'; os pacotes do jogo (lockstep) não têm, e vão para a sessão.
 */
type Ctrl =
  | { t: 'hello'; name: string }
  | { t: 'ping'; id: number }
  | { t: 'pong'; id: number }
  | { t: 'start'; level: number; seed: number; delay: number }
  | { t: 'again' }
  | { t: 'bye' };

/** Quadros de atraso de comando para uma ida e volta de 'rttMs': metade dela, mais 2 de folga (3 a 12). */
export function delayFor(rttMs: number, jitterMs = 0): number {
  // A pior ida e volta medida (melhor + oscilação), só ida, em quadros, mais 1 de folga. O ritmo
  // combinado (Pacer) evita as travadas, então dá para usar pouca folga.
  // Mínimo 3: num aparelho lento (30 quadros de tela por segundo) os comandos saem em rajadas de 2
  // passos; com 2 de atraso a partida travava o dobro (medido no teste de ponta a ponta).
  return Math.max(3, Math.min(10, Math.ceil((rttMs + jitterMs) / 2 / STEP_MS) + 1));
}

/** Atraso aceito vindo do outro lado: o mesmo intervalo que o lockstep aguenta sem travar. */
export const MIN_DELAY = 1;
export const MAX_DELAY = 20;

/** Fase, semente e atraso de um 'start' recebido, ou null se a mensagem vier estragada. */
/** Nome que chega do outro lado: sem quebras de linha nem caracteres invisíveis, no tamanho dos nomes daqui (12). */
export function sanePeerName(v: unknown): string {
  const s = (typeof v === 'string' ? v : '').replace(/\p{C}+/gu, ' ').replace(/\s+/g, ' ').trim();
  // Por letra (emoji inteiro), não por metade de emoji.
  return [...s].slice(0, 12).join('').trim();
}

export function saneStart(m: { level?: unknown; seed?: unknown; delay?: unknown }): { level: number; seed: number; delay: number } | null {
  const { level, seed, delay } = m;
  if (typeof level !== 'number' || !Number.isInteger(level) || level < 0) return null;
  if (typeof delay !== 'number' || !Number.isInteger(delay) || delay < MIN_DELAY || delay > MAX_DELAY) return null;
  if (typeof seed !== 'number' || !Number.isFinite(seed)) return null;
  return { level, seed: seed >>> 0, delay };
}

export class OnlineMatch {
  peerName = '';
  /** Oscilação da rede na última medição (pior menos melhor ida e volta), em ms. */
  jitter = 0;
  peerWantsRematch = false;
  private wantRematch = false;
  private lastLevel = 0;
  private lastDelay = 4;
  private startCbs: Array<(m: NetMatch) => void> = [];
  private leftCbs: Array<() => void> = [];
  private helloCbs: Array<() => void> = [];
  private gameSubs: Array<(d: string) => void> = [];
  private pings = new Map<number, { t0: number; done: (ms: number) => void }>();
  private pingId = 0;
  private gone = false;

  constructor(
    private readonly link: Link,
    readonly seat: 0 | 1,
    readonly name: string,
  ) {
    link.onMessage((d) => this.receive(d));
    link.onClose(() => this.peerGone());
    this.send({ t: 'hello', name });
  }

  private send(m: Ctrl): void {
    this.link.send(JSON.stringify(m));
  }

  private receive(d: string): void {
    let m: Ctrl | { t?: undefined };
    try {
      m = JSON.parse(d);
    } catch {
      return;
    }
    // 'null', números e listas também são JSON válido; não são mensagem de ninguém.
    if (!m || typeof m !== 'object' || Array.isArray(m)) return;
    if (!m.t) return this.gameSubs.forEach((s) => s(d));
    switch (m.t) {
      case 'hello':
        this.peerName = sanePeerName(m.name);
        this.helloCbs.forEach((c) => c());
        break;
      case 'ping':
        this.send({ t: 'pong', id: m.id });
        break;
      case 'pong': {
        const p = this.pings.get(m.id);
        if (p) {
          this.pings.delete(m.id);
          p.done(performance.now() - p.t0);
        }
        break;
      }
      case 'start': {
        // Só quem criou a sala começa; e uma fase ou atraso estragado travaria a partida.
        const s = this.seat === 1 ? saneStart(m) : null;
        if (s) this.begin({ seat: this.seat, ...s, loadouts: [[], []] });
        break;
      }
      case 'again':
        this.peerWantsRematch = true;
        this.maybeRematch();
        break;
      case 'bye':
        this.peerGone();
        break;
    }
  }

  onHello(cb: () => void): void {
    if (this.peerName) cb();
    else this.helloCbs.push(cb);
  }

  /** Mede a ida e volta (a menor de 'n' tentativas), em ms. */
  async measure(n = 5): Promise<number> {
    let best = Infinity;
    let worst = 0;
    for (let i = 0; i < n; i++) {
      const id = ++this.pingId;
      const ms = await new Promise<number>((done) => {
        this.pings.set(id, { t0: performance.now(), done });
        this.send({ t: 'ping', id });
        setTimeout(() => this.pings.has(id) && (this.pings.delete(id), done(1000)), 1000);
      });
      best = Math.min(best, ms);
      worst = Math.max(worst, ms);
    }
    this.jitter = worst - best;
    return best;
  }

  /** Quem criou a sala começa a partida (fase e atraso). */
  start(level: number, delay: number): void {
    if (this.seat !== 0) throw new Error('só quem criou a sala começa a partida');
    this.lastLevel = level;
    this.lastDelay = delay;
    const seed = (Math.floor(Math.random() * 4294967296) ^ Date.now()) >>> 0;
    this.send({ t: 'start', level, seed, delay });
    this.begin({ seat: 0, seed, level, delay, loadouts: [[], []] });
  }

  onStart(cb: (m: NetMatch) => void): void {
    this.startCbs.push(cb);
  }

  /** Pede revanche; começa quando os dois pedirem. */
  rematch(): void {
    if (this.wantRematch) return;
    this.wantRematch = true;
    this.send({ t: 'again' });
    this.maybeRematch();
  }

  private maybeRematch(): void {
    if (!this.wantRematch || !this.peerWantsRematch) return;
    if (this.seat === 0) this.start(this.lastLevel, this.lastDelay);
  }

  private begin(m: NetMatch): void {
    this.wantRematch = false;
    this.peerWantsRematch = false;
    this.lastLevel = m.level;
    this.lastDelay = m.delay;
    this.startCbs.forEach((c) => c(m));
  }

  /** Por onde a sessão do jogo manda e recebe os pacotes (só os do jogo). */
  transport(): Transport {
    return {
      send: (d) => this.link.send(d),
      // Uma sessão por vez: a da partida anterior para de ouvir.
      onMessage: (cb) => (this.gameSubs = [cb]),
      onClose: (cb) => this.leftCbs.push(cb),
    };
  }

  onPeerLeft(cb: () => void): void {
    this.leftCbs.push(cb);
  }

  get peerLeft(): boolean {
    return this.gone;
  }

  leave(): void {
    if (this.gone) return;
    this.send({ t: 'bye' });
    this.gone = true;
    setTimeout(() => this.link.close(), 50);
  }

  private peerGone(): void {
    if (this.gone) return;
    this.gone = true;
    this.leftCbs.forEach((c) => c());
  }
}
