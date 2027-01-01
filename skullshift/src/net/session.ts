import type Phaser from 'phaser';
import { debounceEdges, emptyIntentPure, packIntent, unpackIntent, type NetIntent } from './input';
import { Lockstep, SUM_KEEP, type Packet } from './lockstep';
import { useSeed } from './random';
import type { MatchGuard } from './anticheat';
import { FixedStepper, Pacer, STEP_MS } from './stepper';

/** Desliga um ouvinte (o que todo `on*` do online devolve, TEC-12): a cena chama no 'shutdown'. Chamar de novo não faz nada. */
export type Off = () => void;
/** Põe `cb` na lista e devolve como tirar. Quem avisa percorre uma cópia: dá para desligar no meio do aviso. */
export function listen<T>(list: T[], cb: T): Off {
  list.push(cb);
  let on = true;
  return () => {
    const i = on ? list.indexOf(cb) : -1;
    on = false;
    if (i >= 0) list.splice(i, 1);
  };
}

/** Por onde os pacotes vão: a conexão direta (WebRTC) ou, nos testes, um BroadcastChannel. */
export interface Transport {
  send(data: string): void;
  onMessage(cb: (data: string) => void): void;
  onClose?(cb: () => void): void;
  close?(): void;
}

export interface NetMatch {
  seat: 0 | 1;
  seed: number;
  /** Fase do Versus (escolhida por quem criou a sala). */
  level: number;
  /** Habilidades de cada jogador [jogador 1, jogador 2]. */
  loadouts: string[][];
  /** Quadros de atraso de comando (iguais para os dois). */
  delay: number;
  /** Depuração: guarda o resumo a cada N quadros (padrão 30) e os comandos aplicados. */
  debugEvery?: number;
  /** Modo da partida (o coop espera mais quando o amigo só saiu da tela, V3). Sem o campo, Versus. */
  mode?: string;
}

/** Esperas (ms reais sem o comando do amigo): aviso leve, pergunta se espera, e desiste. */
export const WAIT_SHOW_MS = 400;
export const WAIT_ASK_MS = 8000;
export const WAIT_DROP_MS = 30000;
/** Coop com o amigo fora da tela (menu, outra janela): a dupla espera até 2 min antes de desistir (V3). */
export const WAIT_AWAY_COOP_MS = 120000;
export type WaitStage = 'ok' | 'slow' | 'ask' | 'drop';

/**
 * Em que ponto da espera está: só compara números (roda a cada quadro da interface). V3: `away` (o amigo avisou que
 * saiu da tela) no coop só desiste aos 2 min; `loading` (nenhuma notícia do amigo ainda: ele carrega a fase) não
 * pergunta antes dos 30 s.
 */
export function waitStage(ms: number, o: { away?: boolean; coop?: boolean; loading?: boolean } = {}): WaitStage {
  const drop = o.away && o.coop ? WAIT_AWAY_COOP_MS : WAIT_DROP_MS;
  if (ms >= drop) return 'drop';
  if (o.loading) return ms > WAIT_SHOW_MS ? 'slow' : 'ok';
  return ms >= WAIT_ASK_MS ? 'ask' : ms > WAIT_SHOW_MS ? 'slow' : 'ok';
}

/** Desvio suavizado (V5): média móvel com este peso antes do ritmo combinado (um pacote atrasado não pausa). */
export const DRIFT_ALPHA = 0.1;
/** Sem passo novo, o pacote ainda sai a cada tanto (ms reais): reenvia o que falta, sem mandar 120 por segundo. */
export const FLUSH_IDLE_MS = 16;

/** A cada quantos quadros os dois comparam o resumo do estado. */
const SUM_EVERY = 30;

/** Onde fica o rastro da última divergência (V7): `{ build, mode, level, seed, frame, detail: { mine, peer } }`. */
export const DESYNC_KEY = 'skullshift.desync';
/** Maior detalhe guardado/mandado (o resumo legível do estado, em JSON). */
export const DESYNC_DETAIL_MAX = 1800;

/** De que partida é a divergência. */
export interface DesyncMeta {
  build: string;
  mode: string;
  level: number | string;
}
/** Por onde o detalhe vai ao outro e chega dele (o canal de controle da OnlineMatch). */
export interface DesyncRelay {
  send(f: number, d: string): void;
  onPeer(cb: (f: number, d: string) => void): void;
}
type KV = Pick<Storage, 'getItem' | 'setItem'>;

function localKV(): KV | undefined {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Coop online, o amigo saiu (V4): 'map' = esta cena já venceu (salvou; segue para o mapa); 'finish' = o outro
 * terminou no quadro `peerDone` e os comandos dele até lá já chegaram (a fase termina aqui sozinha e salva);
 * 'left' = saiu no meio da fase (aviso "O AMIGO SAIU").
 */
export function coopPeerGone(won: boolean, peerDone: number | undefined, remoteThrough: number): 'map' | 'finish' | 'left' {
  if (won) return 'map';
  return peerDone !== undefined && remoteThrough >= peerDone - 1 ? 'finish' : 'left';
}

/**
 * Uma partida online em andamento. A cena do jogo não roda mais no ritmo da tela: cada passo de
 * 1/60 s só acontece quando os comandos dos dois jogadores daquele quadro chegaram, e a cena recebe
 * sempre o mesmo tempo (passo fixo). Assim os dois computadores simulam exatamente a mesma partida.
 */
export class NetSession {
  readonly lock: Lockstep;
  /** Comandos do quadro sendo simulado, de cada jogador. */
  inputs: NetIntent[] = [emptyIntentPure(), emptyIntentPure()];
  readonly desyncs: number[] = [];
  /**
   * Resumos locais (rastro da divergência e depuração). Só os dos últimos SUM_KEEP quadros, como no lockstep
   * (TEC-13); tudo só com `keepAll`.
   */
  readonly sums: Record<number, number> = {};
  readonly detail: Record<number, unknown> = {};
  /** Comandos aplicados por quadro (só na depuração). */
  readonly applied: Record<number, [number, number]> = {};
  /** Depuração: guarda todos os resumos da sessão (`debugEvery` liga; devtools.ts e o e2e do coop também). */
  keepAll: boolean;
  closed = false;
  /** Contadores para medir a fluidez: passos travados esperando o outro e passos de ritmo. */
  readonly stats = { stalls: 0, paced: 0 };
  /** Desliga o ritmo combinado (só para comparar nos testes). */
  pacing = true;
  /** O amigo avisou que saiu da tela (online.ts liga com OnlineMatch.peerAway; V3). */
  peerAway: () => boolean = () => false;
  /** A vigia da partida (anticheat.ts): online.ts liga antes do `attach`; sem ela, nada muda. */
  guard?: MatchGuard;
  /** Ida e volta de agora, em ms (online.ts liga com OnlineMatch.rttNow). */
  rtt: () => number = () => 0;
  /** Pacotes mandados (V5: a 120 Hz, no máximo ~60 por segundo). */
  flushes = 0;
  private closeCbs: Array<() => void> = [];
  private desyncCbs: Array<(frame: number) => void> = [];
  /** Instante (relógio real) do último quadro simulado: para mostrar "esperando o amigo". */
  private lastStepAt = 0;
  /** Quando o jogador apertou ESPERAR (a paciência conta de novo a partir daí). */
  private waitedAt = -Infinity;

  constructor(
    readonly match: NetMatch,
    private readonly t: Transport,
  ) {
    this.keepAll = !!match.debugEvery;
    this.lock = new Lockstep({
      delay: match.delay,
      local: match.seat,
      // 'm' marca a partida: na revanche, pacote atrasado da partida anterior é ignorado.
      send: (p) => t.send(JSON.stringify({ m: match.seed, ...p })),
      onDesync: (f) => {
        this.desyncs.push(f);
        this.desyncCbs.slice().forEach((c) => c(f));
      },
      onSum: (f, a, b) => this.guard?.compared(f, a, b),
      onRewrite: (f) => this.guard?.rewritten(f),
      onBad: () => this.guard?.bad('pacote'),
    });
    t.onMessage((d) => {
      try {
        const p = JSON.parse(d) as Packet & { m?: number };
        if (p.m !== match.seed) return;
        this.lock.receive(p);
        if (this.guard && Array.isArray(p.inputs) && p.inputs.length) this.guard.pace.packet(p.start + p.inputs.length - 1, p.ack);
      } catch {
        /* pacote estranho: ignora */
      }
    });
    t.onClose?.(() => {
      this.closed = true;
      this.closeCbs.slice().forEach((c) => c());
    });
  }

  get seat(): 0 | 1 {
    return this.match.seat;
  }

  onClose(cb: () => void): Off {
    return listen(this.closeCbs, cb);
  }

  /** Quantos ouvintes e resumos estão guardados (para os testes de memória, TEC-12 e TEC-13). */
  get sizes(): { close: number; desync: number; sums: number; detail: number; applied: number } {
    const n = (o: object) => Object.keys(o).length;
    return { close: this.closeCbs.length, desync: this.desyncCbs.length, sums: n(this.sums), detail: n(this.detail), applied: n(this.applied) };
  }

  /** Último quadro do outro já recebido (ver Lockstep.remoteThrough). */
  get remoteThrough(): number {
    return this.lock.remoteThrough;
  }

  /**
   * Rastro da divergência (V7): na primeira, guarda `{build, mode, level, seed, frame, detail}` em
   * `localStorage['skullshift.desync']` e manda o próprio detalhe ao outro uma vez; o do outro entra no mesmo
   * registro. Nada por quadro: só roda quando diverge.
   */
  traceDesyncs(meta: DesyncMeta, relay?: DesyncRelay, kv: KV | undefined = localKV()): void {
    // O coop recomeça a fase com a mesma sessão (a cena chama de novo): um rastro por sessão.
    if (this.traced) return;
    this.traced = true;
    const seed = this.match.seed;
    const put = (frame: number, side: 'mine' | 'peer', d: string) => {
      if (!kv) return;
      try {
        const old = JSON.parse(kv.getItem(DESYNC_KEY) ?? 'null') as { seed?: number; frame?: number; detail?: Record<string, string> } | null;
        const same = !!old && old.seed === seed && old.frame === frame && !!old.detail;
        const rec = same ? old! : { ...meta, seed, frame, detail: {} as Record<string, string> };
        rec.detail![side] = d;
        kv.setItem(DESYNC_KEY, JSON.stringify(rec));
      } catch {
        /* sem espaço ou sem acesso: o rastro é só para depurar */
      }
    };
    let mine = false;
    this.onDesync((f) => {
      if (mine) return;
      mine = true;
      const d = (JSON.stringify(this.detail[f] ?? null) ?? 'null').slice(0, DESYNC_DETAIL_MAX);
      put(f, 'mine', d);
      relay?.send(f, d);
    });
    relay?.onPeer((f, d) => put(f, 'peer', d.slice(0, DESYNC_DETAIL_MAX)));
  }

  private traced = false;

  /** Os dois computadores chegaram a estados diferentes (não deveria acontecer). */
  onDesync(cb: (frame: number) => void): Off {
    return listen(this.desyncCbs, cb);
  }

  /** Há quanto tempo (ms reais) a partida está parada esperando os comandos do outro. */
  get waitingMs(): number {
    return this.lastStepAt ? performance.now() - this.lastStepAt : 0;
  }

  /** Ponto da espera, contando a paciência a partir do último ESPERAR. */
  get waitStage(): WaitStage {
    if (!this.lastStepAt) return 'ok';
    const ms = this.waitingMs;
    const patience = performance.now() - Math.max(this.lastStepAt, this.waitedAt);
    const st = waitStage(patience, { away: this.peerAway(), coop: this.match.mode === 'coop', loading: this.peerLoading });
    return st === 'ok' && ms > WAIT_SHOW_MS ? 'slow' : st;
  }

  /** O amigo ainda não mandou nada desta partida (está carregando a fase; V3). */
  get peerLoading(): boolean {
    return this.lock.peerFrame < 0;
  }

  /**
   * Para de simular quadros até o próximo `attach` (aditivo, coop online): a cena pediu para recomeçar
   * no meio da partida (a dupla caiu). Sem isso, o laço do passo fixo ainda rodaria 0, 1 ou 2 quadros
   * na cena velha antes de o Phaser trocá-la, e a cena nova começaria em quadros diferentes nos dois.
   * Como os dois pedem no mesmo quadro (regra determinística), a cena nova começa no mesmo quadro.
   */
  hold(): void {
    this.held = true;
  }
  private held = false;

  /** O jogador quis esperar mais: some a pergunta e o prazo recomeça. */
  keepWaiting(): void {
    this.waitedAt = performance.now();
  }

  /**
   * Assume o relógio da cena. 'readLocal' lê o controle deste jogador; 'state' devolve o resumo do
   * jogo (e, opcional, um detalhe legível para achar a diferença quando divergir).
   */
  attach(scene: Phaser.Scene, readLocal: () => NetIntent, state: () => { hash: number; detail?: unknown }): void {
    useSeed(this.match.seed);
    const sys = scene.sys;
    const orig = sys.step.bind(sys);
    const stepper = new FixedStepper();
    const pacer = new Pacer(6, DRIFT_ALPHA);
    let simT = 0;
    let lastFlush = -Infinity;
    // Última borda (pulo, golpe, pegar) de cada assento: repetida no quadro seguinte vale uma vez (V9).
    let prev: [number, number] = [0, 0];
    scene.time.now = 0;
    this.held = false;
    this.lastStepAt = performance.now();
    // As animações por tempo (tweens) do Phaser medem o próprio tempo com Date.now(), não com o passo
    // da cena: no online elas também andam exatamente 1/60 s por passo.
    const tw = scene.tweens as unknown as { getDelta: (tick?: boolean) => number };
    const origDelta = tw.getDelta;
    tw.getDelta = () => STEP_MS;
    sys.step = (_time: number, delta: number) => {
      let pushed = false;
      const stalls = this.stats.stalls;
      const n = stepper.advance(delta, () => {
        // Adiantado em relação ao amigo: espera um passo (de leve) em vez de travar depois.
        if (this.held) return false;
        if (this.pacing && pacer.shouldWait(this.lock.drift)) return (this.stats.paced++, false);
        if (this.lock.canPush()) (this.lock.pushLocal(packIntent(readLocal())), (pushed = true));
        if (!this.lock.canAdvance()) return (this.stats.stalls++, false);
        const f = this.lock.frame;
        const [a, b] = this.lock.advance();
        this.lastStepAt = performance.now();
        // Os dois aplicam a mesma regra aos mesmos comandos: não muda o determinismo.
        const ea = debounceEdges(prev[0], a);
        const eb = debounceEdges(prev[1], b);
        prev = [a, b];
        this.inputs = [unpackIntent(ea), unpackIntent(eb)];
        simT += STEP_MS;
        this.guard?.step(f, a, b);
        orig(simT, STEP_MS);
        const every = this.match.debugEvery;
        if (every) this.applied[f] = [a, b];
        if (f % SUM_EVERY === 0 || (every && f % every === 0)) {
          const s = state();
          this.sums[f] = s.hash;
          if (s.detail !== undefined) this.detail[f] = s.detail;
          if (!this.keepAll) {
            delete this.sums[f - SUM_KEEP];
            delete this.detail[f - SUM_KEEP];
          }
          if (f % SUM_EVERY === 0) {
            this.lock.checksum(f, s.hash);
            this.guard?.sum(f, s.hash);
          }
        }
        return true;
      });
      // V5: o pacote sai quando houve passo ou comando novo, ou a cada 16 ms (reenvio): a 120 Hz, metade dos pacotes.
      const now = performance.now();
      this.guard?.pace.tick(now, n, this.stats.stalls > stalls, this.peerAway(), this.rtt());
      if (n > 0 || pushed || now - lastFlush >= FLUSH_IDLE_MS) {
        lastFlush = now;
        this.flushes++;
        this.lock.flush();
      }
    };
    scene.events.once('shutdown', () => {
      sys.step = orig;
      tw.getDelta = origDelta;
      useSeed(null);
    });
  }

  close(): void {
    this.closed = true;
    this.t.close?.();
  }
}
