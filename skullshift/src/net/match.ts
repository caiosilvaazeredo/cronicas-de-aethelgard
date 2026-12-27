import type { Link } from './peer';
import type { NetMatch, Transport } from './session';
import { STEP_MS } from './stepper';
import { cleanName } from '../game/names';
import { COOP_LEVEL_IDS, type CoopLevelId } from '../data/coop';
import type { CoopDifficulty } from '../game/coop';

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
  | ({ t: 'start'; level: number; seed: number; delay: number } & StartMode)
  | ({ t: 'room'; level?: number } & StartMode)
  | { t: 'again' }
  | { t: 'away' }
  | { t: 'back' }
  | { t: 'bye' };

/** Modo da partida online. Sem o campo (peer antigo), é Versus. */
export type MatchMode = 'versus' | 'coop';
/** Coop online (docs/coop/ARQUITETURA.md §6): fase pelo id (o índice do slot é só desta carga) e dificuldade. */
export interface CoopStart {
  level: CoopLevelId;
  diff: CoopDifficulty;
}
/** Campos opcionais do 'start' (aditivos: quem não manda nem lê continua no Versus). */
export interface StartMode {
  mode?: MatchMode;
  coop?: CoopStart;
}
/** O que o onStart recebe: a partida e, no coop, o modo e a fase. */
export type StartedMatch = NetMatch & StartMode;

const DIFFS: readonly CoopDifficulty[] = ['easy', 'normal', 'hard'];

/** Modo de um 'start' recebido: coop só com fase e dificuldade válidas; qualquer outra coisa é Versus. */
export function saneMode(m: { mode?: unknown; coop?: unknown }): StartMode {
  if (m.mode !== 'coop') return {};
  const c = m.coop as { level?: unknown; diff?: unknown } | null | undefined;
  if (!c || typeof c !== 'object') return {};
  if (!COOP_LEVEL_IDS.includes(c.level as CoopLevelId) || !DIFFS.includes(c.diff as CoopDifficulty)) return {};
  return { mode: 'coop', coop: { level: c.level as CoopLevelId, diff: c.diff as CoopDifficulty } };
}

/**
 * Escolha da sala antes do 'start' (o anfitrião mostra ao convidado o que vai jogar): modo, fase do Versus
 * (`level`, índice de versusLevels) e, no coop, fase e dificuldade. Só aviso: quem manda é o 'start'.
 */
export interface RoomChoice {
  mode: MatchMode;
  coop?: CoopStart;
  level?: number;
}

/** Escolha da sala recebida: coop só válido (saneMode); o resto é Versus; `level` só inteiro ≥ 0. */
export function saneRoom(m: { mode?: unknown; coop?: unknown; level?: unknown }): RoomChoice {
  const sm = saneMode(m);
  const out: RoomChoice = sm.mode === 'coop' && sm.coop ? { mode: 'coop', coop: sm.coop } : { mode: 'versus' };
  if (typeof m.level === 'number' && Number.isInteger(m.level) && m.level >= 0) out.level = m.level;
  return out;
}

/** Por que o amigo saiu: 'bye' = de propósito (botão SAIR, fechou a sala); 'drop' = a conexão caiu. */
export type LeftReason = 'bye' | 'drop';

/** Maior mensagem aceita (o pacote do lockstep tem poucas centenas de bytes). */
export const MAX_MSG = 4096;
/** Quantos pings por segundo o outro lado pode pedir (mais que isso é ignorado). */
const PING_PER_SEC = 10;

/**
 * Ida e volta e oscilação de uma série de medidas (ms), sem se deixar levar por um pico: a
 * mediana, e como oscilação o segundo pior menos a mediana (o pior sozinho pode ser um soluço).
 */
export function rttStats(samples: number[]): { rtt: number; jitter: number } {
  if (!samples.length) return { rtt: 1000, jitter: 0 };
  const s = [...samples].sort((a, b) => a - b);
  const mid = s.length >> 1;
  const rtt = s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
  const second = s.length >= 2 ? s[s.length - 2] : s[0];
  return { rtt, jitter: Math.max(0, second - rtt) };
}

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

/** Nome que chega do outro lado: a mesma limpeza dos nomes daqui (ver cleanName). */
export function sanePeerName(v: unknown): string {
  return cleanName(v);
}

/** Fase, semente e atraso de um 'start' recebido, ou null se a mensagem vier estragada. */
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
  /** O amigo trocou de janela ou minimizou o jogo (o navegador pausa a aba dele). */
  peerAway = false;
  /** A conexão oscilou e está tentando voltar. */
  unstable = false;
  /** Por que o amigo saiu (vazio enquanto ele está aqui). */
  leftReason: LeftReason | null = null;
  /** 'lobby' antes da primeira partida; 'playing' depois (só a revanche começa outra). */
  phase: 'lobby' | 'playing' = 'lobby';
  private wantRematch = false;
  private gotHello = false;
  private pingWindow = 0;
  private pingCount = 0;
  private lastLevel = 0;
  private lastDelay = 4;
  private lastMode: StartMode = {};
  private startCbs: Array<(m: StartedMatch) => void> = [];
  private roomCbs: Array<(c: RoomChoice) => void> = [];
  /** Anfitrião: a última escolha mandada (reenviada quando o convidado se apresenta). Convidado: a última recebida. */
  private room: RoomChoice | null = null;
  private leftCbs: Array<() => void> = [];
  private helloCbs: Array<() => void> = [];
  private gameSubs: Array<(d: string) => void> = [];
  private pings = new Map<number, { t0: number; done: (ms: number | null) => void }>();
  private pingId = 0;
  private gone = false;

  constructor(
    private readonly link: Link,
    readonly seat: 0 | 1,
    readonly name: string,
  ) {
    link.onMessage((d) => this.receive(d));
    link.onClose(() => this.peerGone('drop'));
    link.onUnstable?.((u) => (this.unstable = u));
    this.send({ t: 'hello', name });
  }

  /** Controle vai pelo canal confiável (se houver): 'start' ou 'again' perdido travaria a sala. */
  private send(m: Ctrl): void {
    const d = JSON.stringify(m);
    if (this.link.sendCtrl) this.link.sendCtrl(d);
    else this.link.send(d);
  }

  private receive(d: string): void {
    // Pacote gigante não é do jogo: nem chega a ser lido.
    if (typeof d !== 'string' || d.length > MAX_MSG) return;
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
        // Uma vez só: o nome não muda no meio da partida.
        if (this.gotHello) break;
        this.gotHello = true;
        this.peerName = sanePeerName(m.name);
        this.helloCbs.forEach((c) => c());
        // O convidado acabou de entrar: recebe a escolha atual da sala.
        if (this.seat === 0 && this.room && this.phase === 'lobby') this.sendRoomMsg(this.room);
        break;
      case 'ping': {
        const now = performance.now();
        if (now - this.pingWindow >= 1000) {
          this.pingWindow = now;
          this.pingCount = 0;
        }
        if (++this.pingCount > PING_PER_SEC || typeof m.id !== 'number') break;
        this.send({ t: 'pong', id: m.id });
        break;
      }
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
        // No meio da partida, só vale como revanche que os dois pediram.
        const can = this.seat === 1 && (this.phase === 'lobby' || (this.wantRematch && this.peerWantsRematch));
        const s = can ? saneStart(m) : null;
        if (s) this.begin({ seat: this.seat, ...s, loadouts: [[], []], ...saneMode(m) });
        break;
      }
      case 'room':
        // Só o anfitrião escolhe, e só vale na sala (depois do 'start' a partida já está combinada).
        if (this.seat !== 1 || this.phase !== 'lobby') break;
        this.room = saneRoom(m);
        this.roomCbs.forEach((c) => c(this.room!));
        break;
      case 'again':
        this.peerWantsRematch = true;
        this.maybeRematch();
        break;
      case 'away':
        this.peerAway = true;
        break;
      case 'back':
        this.peerAway = false;
        break;
      case 'bye':
        this.peerGone('bye');
        break;
    }
  }

  onHello(cb: () => void): void {
    if (this.peerName) cb();
    else this.helloCbs.push(cb);
  }

  /**
   * Mede a ida e volta, em ms: 'n' respostas (no máximo 8 tentativas), sem contar a primeira
   * (a conexão ainda está esquentando) nem as que não voltaram em 1 s. Usa a mediana.
   */
  async measure(n = 5): Promise<number> {
    const got: number[] = [];
    for (let tries = 0; tries < 8 && got.length < n; tries++) {
      const id = ++this.pingId;
      const ms = await new Promise<number | null>((done) => {
        this.pings.set(id, { t0: performance.now(), done });
        this.send({ t: 'ping', id });
        setTimeout(() => this.pings.has(id) && (this.pings.delete(id), done(null)), 1000);
      });
      if (tries > 0 && ms !== null) got.push(ms);
    }
    const { rtt, jitter } = rttStats(got);
    this.jitter = jitter;
    return rtt;
  }

  /** Avisa o amigo que este jogo saiu da tela (true) ou voltou (false). */
  away(on: boolean): void {
    if (!this.gone) this.send({ t: on ? 'away' : 'back' });
  }

  /** Quem criou a sala começa a partida (fase e atraso; `mode` opcional: o coop manda fase e dificuldade). */
  start(level: number, delay: number, mode: StartMode = {}): void {
    if (this.seat !== 0) throw new Error('só quem criou a sala começa a partida');
    this.lastLevel = level;
    this.lastDelay = delay;
    const extra = saneMode(mode);
    const seed = (Math.floor(Math.random() * 4294967296) ^ Date.now()) >>> 0;
    this.send({ t: 'start', level, seed, delay, ...extra });
    this.begin({ seat: 0, seed, level, delay, loadouts: [[], []], ...extra });
  }

  /**
   * Anfitrião: avisa o convidado do que está escolhido na sala (modo, fase, dificuldade). Pode chamar a cada
   * mudança; é reenviado sozinho quando o convidado se apresenta. Canal de controle (confiável).
   */
  sendRoom(choice: StartMode & { level?: number }): void {
    if (this.seat !== 0) throw new Error('só quem criou a sala escolhe');
    this.room = saneRoom(choice);
    if (this.gotHello && !this.gone) this.sendRoomMsg(this.room);
  }

  private sendRoomMsg(c: RoomChoice): void {
    this.send({ t: 'room', mode: c.mode, ...(c.coop ? { coop: c.coop } : {}), ...(c.level !== undefined ? { level: c.level } : {}) });
  }

  /** Convidado: a escolha da sala mudou (já validada). Se uma já chegou, `cb` recebe essa na hora. */
  onRoom(cb: (c: RoomChoice) => void): void {
    this.roomCbs.push(cb);
    if (this.seat === 1 && this.room) cb(this.room);
  }

  onStart(cb: (m: StartedMatch) => void): void {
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
    if (this.seat === 0) this.start(this.lastLevel, this.lastDelay, this.lastMode);
  }

  private begin(m: StartedMatch): void {
    this.lastMode = m.mode === 'coop' && m.coop ? { mode: 'coop', coop: m.coop } : {};
    this.phase = 'playing';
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

  /** A espera passou do limite: trata como se a conexão tivesse caído. */
  drop(): void {
    if (this.gone) return;
    this.peerGone('drop');
    this.link.close();
  }

  private peerGone(why: LeftReason): void {
    if (this.gone) return;
    this.gone = true;
    this.leftReason = why;
    this.leftCbs.forEach((c) => c());
  }
}
