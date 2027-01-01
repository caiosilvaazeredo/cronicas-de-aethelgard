import type { Link } from './peer';
import { listen, type NetMatch, type Off, type Transport } from './session';
import { STEP_MS } from './stepper';
import { cleanName } from '../game/names';
import { COOP_LEVEL_IDS, type CoopLevelId } from '../data/coop';
import type { CoopDifficulty } from '../game/coop';
import { commitOf, isCommit, isNonce, MatchGuard, newNonce, rulesHash, seedFrom, Signer, type GuardMsg } from './anticheat';
import type { MatchEvidence } from './evidence';
import { GAME_BUILD } from './version';

/**
 * O que acontece em volta da partida online, pela conexão direta: os dois se apresentam, quem
 * criou a sala mede a distância (ida e volta) e começa a partida (fase, semente e atraso iguais
 * para os dois), revanche quando os dois pedem, e o aviso de que o amigo saiu.
 *
 * Mensagens de controle têm o campo 't'; os pacotes do jogo (lockstep) não têm, e vão para a sessão.
 */
type Ctrl =
  | { t: 'hello'; name: string; v?: number; coopDone?: string[]; rules?: number }
  | { t: 'key'; k: string }
  | GuardMsg
  | { t: 'ping'; id: number }
  | { t: 'pong'; id: number }
  | ({ t: 'start'; level: number; seed: number; delay: number; sig?: number; c?: string } & StartMode)
  | ({ t: 'room'; level?: number; sig?: number } & StartMode)
  | { t: 'go'; seed: number; n?: string }
  | { t: 'seed'; n: string }
  | { t: 'nope'; why: 'level'; seed?: number; sig?: number; edit?: boolean }
  | { t: 'done'; f: number }
  | { t: 'desync'; f: number; d: string }
  | { t: 'again' }
  | { t: 'away' }
  | { t: 'back' }
  | { t: 'bye'; why?: 'version' };

/**
 * Versão do protocolo de controle (vai no 'hello'). 2: quem entra confirma o 'start' ('go', ou 'nope' se a fase
 * estiver diferente) e quem criou só começa depois da confirmação. Sem o campo (peer antigo), quem criou
 * começa na hora, como antes. 3: coop v1.3. 4: as regras do coop mudaram de novo
 * (as mensagens de controle são as mesmas do 3). 5: golpe, contra e defesa mudaram no Versus e no coop (qualidade R6);
 * semente combinada (AC-09), regras no 'hello' (AC-10), selos e resultado conferido (AC-06).
 */
export const PROTO = 5;

/**
 * Aviso (sala e fim do coop) quando a fase escolhida não é igual nos dois aparelhos (V6). Passa por tr() na tela. Sem
 * "Escolham outra fase" (MP R3 V9): no fim do coop não há fase para escolher; a sala acrescenta o pedido (OnlineScene).
 */
export const LEVEL_MISMATCH = 'A fase está diferente nos dois aparelhos (foi mexida no editor ou o jogo não atualizou).';

/** Modo da partida online. Sem o campo (peer antigo), é Versus. */
export type MatchMode = 'versus' | 'coop';
/** Coop online (docs/coop/ARQUITETURA.md §6): fase pelo id (o índice do slot é só desta carga) e dificuldade. */
export interface CoopStart {
  level: CoopLevelId;
  diff: CoopDifficulty;
}
/** Campos opcionais do 'start' (aditivos: quem não manda nem lê continua no Versus). */
export interface StartMode {
  /** 'unknown': pediu coop com uma fase que este jogo não tem (versões diferentes); nunca começa. */
  mode?: MatchMode | 'unknown';
  coop?: CoopStart;
}
/** O que o onStart recebe: a partida e, no coop, o modo e a fase. */
export type StartedMatch = NetMatch & StartMode;

const DIFFS: readonly CoopDifficulty[] = ['easy', 'normal', 'hard'];

/**
 * Modo de um 'start' recebido: coop só com fase e dificuldade válidas. Pediu coop com uma fase ou dificuldade
 * que este jogo não conhece → `{ mode: 'unknown' }` (versões diferentes: não começa). Sem `mode: 'coop'` é Versus.
 */
export function saneMode(m: { mode?: unknown; coop?: unknown }): StartMode {
  if (m.mode !== 'coop') return {};
  const c = m.coop as { level?: unknown; diff?: unknown } | null | undefined;
  if (!c || typeof c !== 'object') return { mode: 'unknown' };
  if (!COOP_LEVEL_IDS.includes(c.level as CoopLevelId) || !DIFFS.includes(c.diff as CoopDifficulty)) return { mode: 'unknown' };
  return { mode: 'coop', coop: { level: c.level as CoopLevelId, diff: c.diff as CoopDifficulty } };
}

/** Fase do coop depois de `id` (a PRÓXIMA FASE do fim online), ou nada depois do chefe. */
export function nextCoopLevel(id: CoopLevelId): CoopLevelId | undefined {
  const i = COOP_LEVEL_IDS.indexOf(id);
  return i >= 0 ? COOP_LEVEL_IDS[i + 1] : undefined;
}

/**
 * Coop online: o que o diretor recebe em cada assento. Os dois guardam a fase vencida no PRÓPRIO save do coop
 * (V3; a gravação é local, depois do fim, fora do lockstep e do resumo). A dificuldade é a de quem criou a sala.
 */
// `_seat` fica na assinatura de propósito: hoje os dois assentos recebem o mesmo (a mesma fase, dificuldade e semente,
// e os dois salvam). Se um dia o assento mudar algo (papel escolhido, MVP3-10), muda só aqui, e as chamadas já passam o assento.
export function coopSeatArgs(_seat: 0 | 1, coop: CoopStart, seed: number): CoopStart & { seed: number; save: boolean } {
  return { level: coop.level, diff: coop.diff, seed, save: true };
}

/** Coop online: para onde cada assento vai depois de vencer (os dois ganham o "recém-vencida" e, após o chefe, o final). */
export function coopMapData(_seat: 0 | 1, level: CoopLevelId, diff: CoopDifficulty): { stage: 'map'; diff: CoopDifficulty; justDone: CoopLevelId } {
  return { stage: 'map', diff, justDone: level };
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

/** Escolha da sala recebida: coop só válido (saneMode); o resto (até coop desconhecido) é Versus; `level` só inteiro ≥ 0. */
export function saneRoom(m: { mode?: unknown; coop?: unknown; level?: unknown }): RoomChoice {
  const sm = saneMode(m);
  const out: RoomChoice = sm.mode === 'coop' && sm.coop ? { mode: 'coop', coop: sm.coop } : { mode: 'versus' };
  if (typeof m.level === 'number' && Number.isInteger(m.level) && m.level >= 0) out.level = m.level;
  return out;
}

/**
 * Por que o amigo saiu: 'bye' = de propósito (botão SAIR, fechou a sala); 'drop' = a conexão caiu;
 * 'version' = um dos dois pediu uma fase que o outro não tem (versões diferentes do jogo).
 */
export type LeftReason = 'bye' | 'drop' | 'version';

/** Assinatura de uma fase (para conferir que os dois têm a mesma antes de começar). */
export type LevelSig = (s: { level: number } & StartMode) => number | undefined;

/** Maior mensagem aceita (o pacote do lockstep tem poucas centenas de bytes). */
export const MAX_MSG = 4096;
/** Maior detalhe de divergência que vai ao outro (a mensagem inteira fica abaixo de 2 KB). */
export const DESYNC_MSG = 1800;
/** Quantos pings por segundo o outro lado pode pedir (mais que isso é ignorado). */
const PING_PER_SEC = 10;
/** Ping de fundo (V6): a cada 2 s, só para o canto "● 48 ms" e a sala (1 mensagem pequena pelo canal de controle). */
export const PING_EVERY_MS = 2000;
/** Escolhas da sala aceitas por segundo (V9): o resto espera e só a última vale. */
export const ROOM_PER_SEC = 4;
/** Quantas fases do coop vencidas vão no 'hello' (V7). */
const COOP_DONE_MAX = 4;

/** Fases do coop vencidas que chegam no 'hello' (V7): só ids conhecidos, sem repetir, até 4; o resto vira []. */
export function saneCoopDone(v: unknown): CoopLevelId[] {
  if (!Array.isArray(v)) return [];
  const out: CoopLevelId[] = [];
  for (const id of v.slice(0, COOP_LEVEL_IDS.length + 4)) if (COOP_LEVEL_IDS.includes(id as CoopLevelId) && !out.includes(id as CoopLevelId)) out.push(id as CoopLevelId);
  return out.slice(0, COOP_DONE_MAX);
}

/** Faixa do ping (V6): verde até 80 ms, amarelo até 160, vermelho acima. */
export function pingBand(ms: number): 'good' | 'ok' | 'bad' {
  return ms <= 80 ? 'good' : ms <= 160 ? 'ok' : 'bad';
}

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

/** Quadros de atraso de comando para uma ida e volta de 'rttMs': metade dela, em quadros, +1 (3 a 10). */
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
export function saneStart(m: { level?: unknown; seed?: unknown; delay?: unknown; mode?: unknown }): { level: number; seed: number; delay: number } | null {
  const { level, seed, delay } = m;
  // No coop vale o id da fase: o índice pode vir -1 (V6).
  if (typeof level !== 'number' || !Number.isInteger(level) || level < (m.mode === 'coop' ? -1 : 0)) return null;
  if (typeof delay !== 'number' || !Number.isInteger(delay) || delay < MIN_DELAY || delay > MAX_DELAY) return null;
  if (typeof seed !== 'number' || !Number.isFinite(seed)) return null;
  return { level, seed: seed >>> 0, delay };
}

export class OnlineMatch {
  peerName = '';
  /** Oscilação da rede na última medição (pior menos melhor ida e volta), em ms. */
  jitter = 0;
  peerWantsRematch = false;
  /** O amigo trocou de janela, minimizou o jogo ou abriu o menu do online (o navegador pausa a aba dele). */
  peerAway = false;
  /** Ida e volta de agora, em ms (V6): o ping de fundo a cada 2 s, suavizado; 0 antes da primeira medida. */
  rttNow = 0;
  /** Fases do coop que o outro já venceu (do 'hello', V7; peer antigo: []). */
  peerCoopDone: CoopLevelId[] = [];
  /** A fase diferente (V9): 'mine' = a edição é deste aparelho, 'peer' = do amigo, null = ninguém sabe. */
  mismatchEdit: 'mine' | 'peer' | null = null;
  /** Este aparelho tem uma edição local da fase escolhida? (online.ts liga com o editor; sem ela, não diz.) */
  editedOf: ((s: { level: number } & StartMode) => boolean) | null = null;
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
  /** Versão do protocolo do outro lado (do 'hello'; 0 = antigo). */
  private peerProto = 0;
  /** Quem criou: 'start' mandado, esperando o 'go' de quem entrou (protocolo 2). `nonce`: o número secreto da semente (AC-09). */
  private pending: (StartedMatch & { nonce?: string }) | null = null;
  /** Quem entrou: respondeu o 'start' e espera quem criou mostrar o número que prometeu (AC-09). */
  private reveal: { m: StartedMatch; c: string; nonce: string } | null = null;
  /** A vigia da partida de agora (anticheat.ts). Nasce em cada começo; fica até a próxima. */
  guard: MatchGuard | null = null;
  /** Chave descartável desta sala (assina os resumos) e a do outro. A do outro só prova algo se a sala a guardou. */
  readonly signer = new Signer();
  peerKey = '';
  /** Regras do outro (RULES_HASH, do 'hello'). Com as dos dois, a semente tem de ser combinada. */
  private peerRules: number | undefined;
  /** Id da fase, para a prova (online.ts liga com LEVELS). */
  levelIdOf: ((s: { level: number } & StartMode) => string) | null = null;
  /** Assinatura da fase (online.ts liga com LEVELS); sem ela, ninguém confere. */
  sigOf: LevelSig | null = null;
  /** Quem criou: assinatura da última escolha mandada na sala. */
  private roomSig: number | undefined;
  /** A fase escolhida (ou começada) está diferente nos dois aparelhos. */
  mismatch = false;
  private mismatchCbs: Array<(on: boolean) => void> = [];
  /** Fim da fase (coop): quadro em que cada um terminou, nesta partida. */
  myDoneFrame: number | undefined;
  peerDoneFrame: number | undefined;
  private doneCbs: Array<(f: number) => void> = [];
  /** Quem criou: a próxima fase do coop pedida no rematch (V5). */
  private nextLevel: CoopLevelId | undefined;
  private measuring = false;
  /** Divergência: o detalhe do outro chega uma vez por partida. */
  private gotDesync = false;
  private desyncSubs: Array<(f: number, d: string) => void> = [];
  private roomCbs: Array<(c: RoomChoice) => void> = [];
  /** Anfitrião: a última escolha mandada (reenviada quando o convidado se apresenta). Convidado: a última recebida. */
  private room: RoomChoice | null = null;
  /** Saída do amigo: os da sala inteira (bindOnline, OnlineScene) e os das telas, que se desligam sozinhas. */
  private leftCbs: Array<() => void> = [];
  /** Saída do amigo: o da sessão desta partida (uma por vez, como `gameSubs`). */
  private sessionLeftCbs: Array<() => void> = [];
  private helloCbs: Array<() => void> = [];
  private gameSubs: Array<(d: string) => void> = [];
  private pings = new Map<number, { t0: number; done: (ms: number | null) => void }>();
  private pingId = 0;
  private gone = false;
  private rematchCbs: Array<() => void> = [];
  /** Por que este jogo está "fora" (aba escondida, menu aberto): o amigo vê "saiu da tela" enquanto houver um. */
  private awayWhy = new Set<string>();
  private pingTimer: ReturnType<typeof setInterval> | undefined;
  /** Escolhas da sala: janela de 1 s, quantas nela, a que ficou esperando e a última aplicada (V9). */
  private roomWin = 0;
  private roomN = 0;
  private roomLater: ReturnType<typeof setTimeout> | undefined;
  private roomPending: Extract<Ctrl, { t: 'room' }> | null = null;
  private roomKey = '';
  /** Assinatura do último 'nope' mandado na sala (um só por escolha). */
  private nopedSig: number | undefined;

  constructor(
    private readonly link: Link,
    readonly seat: 0 | 1,
    readonly name: string,
    o: { coopDone?: readonly string[]; pingEveryMs?: number } = {},
  ) {
    link.onMessage((d) => this.receive(d));
    link.onClose(() => this.peerGone('drop'));
    link.onUnstable?.((u) => (this.unstable = u));
    const done = saneCoopDone(o.coopDone);
    const rules = rulesHash();
    this.send({ t: 'hello', name, v: PROTO, ...(done.length ? { coopDone: done } : {}), ...(rules !== undefined ? { rules } : {}) });
    void this.signer.pub.then((k) => k && !this.gone && this.send({ t: 'key', k }));
    const every = o.pingEveryMs ?? PING_EVERY_MS;
    if (every > 0) {
      this.pingTimer = setInterval(() => void this.pingOnce(), every);
      (this.pingTimer as { unref?: () => void }).unref?.();
    }
  }

  /** Modo da última partida começada (V2: para onde a saída leva). Antes da primeira, o da sala. */
  get mode(): MatchMode {
    return (this.phase === 'playing' ? this.lastMode.mode : this.room?.mode) === 'coop' ? 'coop' : 'versus';
  }

  /** Um ping de fundo (V6): atualiza `rttNow` (média móvel, 0,5) quando a resposta volta em até 1 s. */
  private async pingOnce(): Promise<void> {
    if (this.gone || !this.gotHello || this.measuring) return;
    const ms = await this.ping();
    if (ms !== null) this.rttNow = this.rttNow ? Math.round(this.rttNow * 0.5 + ms * 0.5) : Math.round(ms);
  }

  private ping(): Promise<number | null> {
    const id = ++this.pingId;
    return new Promise<number | null>((done) => {
      this.pings.set(id, { t0: performance.now(), done });
      this.send({ t: 'ping', id });
      setTimeout(() => this.pings.has(id) && (this.pings.delete(id), done(null)), 1000);
    });
  }

  /** Controle vai pelo canal confiável (se houver): 'start' ou 'again' perdido travaria a sala. */
  private send(m: Ctrl): void {
    const d = JSON.stringify(m);
    if (this.link.sendCtrl) this.link.sendCtrl(d);
    else this.link.send(d);
  }

  private receive(d: string): void {
    // Pacote gigante não é do jogo: nem chega a ser lido.
    if (typeof d !== 'string' || d.length > MAX_MSG) return this.guard?.bad('mensagem grande demais');
    let m: Ctrl | { t?: undefined };
    try {
      m = JSON.parse(d);
    } catch {
      return this.guard?.bad('mensagem ilegível');
    }
    // 'null', números e listas também são JSON válido; não são mensagem de ninguém.
    if (!m || typeof m !== 'object' || Array.isArray(m)) return this.guard?.bad('mensagem ilegível');
    if (!m.t) return this.gameSubs.forEach((s) => s(d));
    switch (m.t) {
      case 'hello':
        // Uma vez só: o nome não muda no meio da partida.
        if (this.gotHello) break;
        this.gotHello = true;
        this.peerName = sanePeerName(m.name);
        this.peerProto = typeof m.v === 'number' && Number.isInteger(m.v) && m.v > 0 ? m.v : 0;
        this.peerCoopDone = saneCoopDone(m.coopDone);
        this.peerRules = typeof m.rules === 'number' ? m.rules >>> 0 : undefined;
        // Regras diferentes (AC-10): avisa antes de começar, em vez de anular no meio.
        if (rulesHash() !== undefined && this.peerRules !== rulesHash()) {
          this.send({ t: 'bye', why: 'version' });
          this.peerGone('version');
          setTimeout(() => this.link.close(), 50);
          break;
        }
        this.helloCbs.slice().forEach((c) => c());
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
        // Já respondeu um: quem criou tem de mostrar o número dele; não começa outro até gostar da semente (AC-09).
        const can = this.seat === 1 && !this.reveal && (this.phase === 'lobby' || (this.wantRematch && this.peerWantsRematch));
        const s = can ? saneStart(m) : null;
        if (!s) break;
        const mode = saneMode(m);
        // Coop com fase que este jogo não tem: versões diferentes. Os dois saem com o aviso de versão.
        if (mode.mode === 'unknown') {
          this.send({ t: 'bye', why: 'version' });
          this.peerGone('version');
          setTimeout(() => this.link.close(), 50);
          break;
        }
        // Fase diferente nos dois (mexida no editor, jogo desatualizado): não começa; a sala continua.
        if (!this.sameSig(m.sig, { level: s.level, ...mode })) {
          const edit = this.editedOf?.({ level: s.level, ...mode }) === true;
          this.send({ t: 'nope', why: 'level', seed: s.seed, sig: m.sig, ...(edit ? { edit } : {}) });
          this.mismatchEdit = edit ? 'mine' : null;
          this.setMismatch(true);
          break;
        }
        const sm: StartedMatch = { seat: this.seat, ...s, loadouts: [[], []], ...mode };
        if (isCommit(m.c)) {
          const nonce = newNonce();
          this.reveal = { m: sm, c: m.c, nonce };
          this.send({ t: 'go', seed: s.seed, n: nonce });
          break;
        }
        // Sem compromisso só começa com um jogo que não conhece as regras (testes de rede): senão, a semente foi escolhida.
        if (rulesHash() !== undefined) break;
        this.send({ t: 'go', seed: s.seed });
        this.begin(sm);
        break;
      }
      case 'seed': {
        const r = this.reveal;
        if (!r) break;
        this.reveal = null;
        if (!isNonce(m.n) || commitOf(m.n) !== r.c) {
          // O número não é o prometido: a semente foi escolhida. Não começa.
          this.leave();
          this.leftReason = 'bye';
          [...this.leftCbs, ...this.sessionLeftCbs].forEach((c) => c());
          break;
        }
        this.begin({ ...r.m, seed: seedFrom(m.n, r.nonce) }, [m.n, r.nonce]);
        break;
      }
      case 'key':
        if (!this.peerKey && typeof m.k === 'string' && m.k.length <= 200) this.peerKey = m.k;
        break;
      case 'seal':
      case 'result':
        this.guard?.receive(m);
        break;
      case 'go':
        if (this.seat === 0 && this.pending && m.seed === this.pending.seed) {
          const { nonce, ...p } = this.pending;
          if (nonce && !isNonce(m.n)) break;
          this.pending = null;
          if (!nonce) return this.begin(p);
          this.send({ t: 'seed', n: nonce });
          this.begin({ ...p, seed: seedFrom(nonce, m.n!) }, [nonce, m.n!]);
        }
        break;
      case 'nope': {
        if (this.seat !== 0 || m.why !== 'level') break;
        const hit = this.pending && m.seed === this.pending.seed;
        if (!hit && (this.pending || this.phase !== 'lobby' || m.sig === undefined || m.sig !== this.roomSig)) break;
        if (hit) this.pending = null;
        // A fase do amigo foi mexida no editor (OR3-06); se a edição é daqui, este aparelho diz.
        const mine = this.room && this.editedOf?.(this.choiceStart(this.room)) === true;
        this.mismatchEdit = m.edit === true ? 'peer' : mine ? 'mine' : null;
        this.setMismatch(true);
        break;
      }
      case 'room':
        // Só o anfitrião escolhe, e só vale na sala (depois do 'start' a partida já está combinada).
        if (this.seat !== 1 || this.phase !== 'lobby') break;
        this.roomLimited(m);
        break;
      case 'done':
        if (typeof m.f !== 'number' || !Number.isInteger(m.f) || m.f < 0 || this.peerDoneFrame !== undefined) break;
        this.peerDoneFrame = m.f;
        this.doneCbs.slice().forEach((c) => c(m.f));
        break;
      case 'desync':
        if (this.gotDesync || typeof m.f !== 'number' || !Number.isInteger(m.f) || m.f < 0 || typeof m.d !== 'string' || m.d.length > DESYNC_MSG) break;
        this.gotDesync = true;
        this.desyncSubs.slice().forEach((c) => c(m.f, m.d));
        break;
      case 'again':
        if (!this.peerWantsRematch) {
          this.peerWantsRematch = true;
          this.rematchCbs.slice().forEach((c) => c());
        }
        this.maybeRematch();
        break;
      case 'away':
        this.peerAway = true;
        break;
      case 'back':
        this.peerAway = false;
        break;
      case 'bye':
        this.peerGone(m.why === 'version' ? 'version' : 'bye');
        break;
      default:
        this.guard?.bad('mensagem desconhecida');
    }
  }

  // Todo on* devolve como desligar (TEC-12): a sala vive várias partidas, e a cena que ouviu tem de sair da lista.

  onHello(cb: () => void): Off {
    // Vale o hello, não o nome: quem usa o nome padrão manda nome vazio (MPV3-01).
    if (!this.gotHello) return listen(this.helloCbs, cb);
    cb();
    return () => {};
  }

  /**
   * Mede a ida e volta, em ms: 'n' respostas (no máximo 8 tentativas), sem contar a primeira
   * (a conexão ainda está esquentando) nem as que não voltaram em 1 s. Usa a mediana.
   */
  async measure(n = 5): Promise<number> {
    const got: number[] = [];
    for (let tries = 0; tries < 8 && got.length < n; tries++) {
      const ms = await this.ping();
      if (tries > 0 && ms !== null) got.push(ms);
    }
    const { rtt, jitter } = rttStats(got);
    this.jitter = jitter;
    if (got.length) this.rttNow = Math.round(rtt);
    return rtt;
  }

  /**
   * Avisa o amigo que este jogo saiu da tela (true) ou voltou (false). `why` separa os motivos (V2): a aba escondida
   * ('tab') e o menu aberto no online ('menu', o padrão); o "voltou" só vai quando não sobra nenhum.
   */
  away(on: boolean, why = 'menu'): void {
    const was = this.awayWhy.size > 0;
    if (on) this.awayWhy.add(why);
    else this.awayWhy.delete(why);
    const now = this.awayWhy.size > 0;
    if (was !== now && !this.gone) this.send({ t: now ? 'away' : 'back' });
  }

  /** O amigo pediu revanche (ou a PRÓXIMA FASE) antes deste jogo (V6: "✔ {nome} quer!"). Se já pediu, `cb` roda na hora. */
  onPeerRematch(cb: () => void): Off {
    const off = listen(this.rematchCbs, cb);
    if (this.peerWantsRematch) cb();
    return off;
  }

  /** A escolha da sala como o 'start' a descreveria (para assinatura e edição local). */
  private choiceStart(c: RoomChoice): { level: number } & StartMode {
    return c.mode === 'coop' && c.coop ? { level: -1, mode: 'coop', coop: c.coop } : { level: c.level ?? -1 };
  }

  /**
   * Convidado: escolha da sala que chegou (V9). Até 4 por segundo; uma rajada guarda só a última e aplica no fim da
   * janela. A mesma escolha repetida não avisa de novo, e o 'nope' só vai uma vez por escolha.
   */
  private roomLimited(m: Extract<Ctrl, { t: 'room' }>): void {
    const now = performance.now();
    if (now - this.roomWin >= 1000) {
      this.roomWin = now;
      this.roomN = 0;
    }
    if (this.roomN >= ROOM_PER_SEC) {
      this.roomPending = m;
      if (!this.roomLater) {
        this.roomLater = setTimeout(() => {
          this.roomLater = undefined;
          const p = this.roomPending;
          this.roomPending = null;
          if (p && !this.gone && this.phase === 'lobby') this.roomLimited(p);
        }, Math.max(1, 1000 - (now - this.roomWin)));
      }
      return;
    }
    this.roomPending = null;
    this.applyRoom(m);
  }

  private applyRoom(m: Extract<Ctrl, { t: 'room' }>): void {
    const c = saneRoom(m);
    const key = JSON.stringify([c, m.sig]);
    if (key === this.roomKey) return;
    this.roomKey = key;
    this.roomN++;
    this.room = c;
    this.roomCbs.slice().forEach((cb) => cb(c));
    if (typeof m.sig === 'number') {
      const same = this.sameSig(m.sig, this.choiceStart(c));
      if (!same && this.nopedSig !== m.sig) {
        this.nopedSig = m.sig;
        const edit = this.editedOf?.(this.choiceStart(c)) === true;
        this.send({ t: 'nope', why: 'level', sig: m.sig, ...(edit ? { edit } : {}) });
        this.mismatchEdit = edit ? 'mine' : null;
      }
      if (same) this.nopedSig = undefined;
      this.setMismatch(!same);
    }
  }

  /** A assinatura que chegou bate com a daqui? Sem assinatura (peer antigo) ou sem `sigOf`, vale. */
  private sameSig(sig: unknown, s: { level: number } & StartMode): boolean {
    if (typeof sig !== 'number' || !this.sigOf) return true;
    return this.sigOf(s) === sig;
  }

  private setMismatch(on: boolean): void {
    if (!on) this.mismatchEdit = null;
    if (this.mismatch === on) return;
    this.mismatch = on;
    this.mismatchCbs.slice().forEach((c) => c(on));
  }

  /** A fase ficou diferente nos dois aparelhos (true) ou voltou a bater (false). */
  onMismatch(cb: (on: boolean) => void): Off {
    return listen(this.mismatchCbs, cb);
  }

  /**
   * Quem criou a sala começa a partida (fase e atraso; `mode` opcional: o coop manda fase e dificuldade e
   * `level: -1`). Com um peer do protocolo 2, só começa aqui quando quem entrou confirmar ('go').
   */
  start(level: number, delay: number, mode: StartMode = {}): void {
    if (this.seat !== 0) throw new Error('só quem criou a sala começa a partida');
    // Um 'start' esperando confirmação: um segundo COMEÇAR não manda outro.
    if (this.pending) return;
    this.lastLevel = level;
    this.lastDelay = delay;
    const sm = saneMode(mode);
    const extra: StartMode = sm.mode === 'coop' ? sm : {};
    const seed = (Math.floor(Math.random() * 4294967296) ^ Date.now()) >>> 0;
    // Um hash por partida (a fase inteira em JSON), só aqui e na escolha da sala.
    const sig = this.sigOf?.({ level, ...extra });
    // AC-09: aqui a semente é só o nome do pedido. A de verdade sai dos números dos dois: o daqui vai escondido (`c`),
    // o do outro volta no 'go', e só então este aparece ('seed').
    const nonce = this.peerProto >= 5 ? newNonce() : undefined;
    this.send({ t: 'start', level, seed, delay, ...extra, ...(sig !== undefined ? { sig } : {}), ...(nonce ? { c: commitOf(nonce) } : {}) });
    const m: StartedMatch = { seat: 0, seed, level, delay, loadouts: [[], []], ...extra };
    this.setMismatch(false);
    if (this.peerProto >= 2) this.pending = { ...m, ...(nonce ? { nonce } : {}) };
    else this.begin(m);
  }

  /**
   * Anfitrião: avisa o convidado do que está escolhido na sala (modo, fase, dificuldade). Pode chamar a cada
   * mudança; é reenviado sozinho quando o convidado se apresenta. Canal de controle (confiável).
   */
  sendRoom(choice: StartMode & { level?: number }): void {
    if (this.seat !== 0) throw new Error('só quem criou a sala escolhe');
    this.room = saneRoom(choice);
    // Escolha nova: o aviso de fase diferente é da escolha anterior (o convidado avisa de novo se precisar).
    this.setMismatch(false);
    if (this.gotHello && !this.gone) this.sendRoomMsg(this.room);
  }

  private sendRoomMsg(c: RoomChoice): void {
    const sig = c.mode === 'coop' && c.coop ? this.sigOf?.({ level: -1, mode: 'coop', coop: c.coop }) : c.level !== undefined ? this.sigOf?.({ level: c.level }) : undefined;
    this.roomSig = sig;
    this.send({ t: 'room', mode: c.mode, ...(c.coop ? { coop: c.coop } : {}), ...(c.level !== undefined ? { level: c.level } : {}), ...(sig !== undefined ? { sig } : {}) });
  }

  /** Convidado: a escolha da sala mudou (já validada). Se uma já chegou, `cb` recebe essa na hora. */
  onRoom(cb: (c: RoomChoice) => void): Off {
    const off = listen(this.roomCbs, cb);
    if (this.seat === 1 && this.room) cb(this.room);
    return off;
  }

  onStart(cb: (m: StartedMatch) => void): Off {
    return listen(this.startCbs, cb);
  }

  /**
   * Pede revanche; começa quando os dois pedirem. No coop, `next` (a fase seguinte à jogada) pede a PRÓXIMA
   * FASE na mesma sala (V5): quem criou a sala manda o 'start' dela, com a mesma dificuldade.
   */
  rematch(next?: CoopLevelId): void {
    if (this.wantRematch) return;
    this.wantRematch = true;
    const cur = this.lastMode.coop;
    this.nextLevel = cur && next && nextCoopLevel(cur.level) === next ? next : undefined;
    this.send({ t: 'again' });
    void this.maybeRematch();
  }

  /** Quem criou: os dois pediram; mede a distância de novo (MR2-05) e começa. */
  private async maybeRematch(): Promise<void> {
    if (!this.wantRematch || !this.peerWantsRematch || this.seat !== 0 || this.measuring) return;
    this.measuring = true;
    const rtt = await this.measure(5);
    this.measuring = false;
    if (this.gone || !this.wantRematch || !this.peerWantsRematch) return;
    const cur = this.lastMode.coop;
    if (cur && this.nextLevel) this.start(-1, delayFor(rtt, this.jitter), { mode: 'coop', coop: { level: this.nextLevel, diff: cur.diff } });
    else this.start(this.lastLevel, delayFor(rtt, this.jitter), this.lastMode);
  }

  /** Fim da fase (coop): avisa o outro, pelo canal de controle, em que quadro terminou aqui. */
  done(frame: number): void {
    if (this.myDoneFrame !== undefined) return;
    this.myDoneFrame = frame;
    if (!this.gone) this.send({ t: 'done', f: frame });
  }

  /** O outro terminou a fase (quadro dele). Se já chegou, `cb` recebe na hora. */
  onPeerDone(cb: (f: number) => void): Off {
    const off = listen(this.doneCbs, cb);
    if (this.peerDoneFrame !== undefined) cb(this.peerDoneFrame);
    return off;
  }

  /** Divergência (V7): manda o próprio detalhe ao outro (uma vez por partida) e recebe o dele. */
  desyncRelay(): { send: (f: number, d: string) => void; onPeer: (cb: (f: number, d: string) => void) => void } {
    return {
      send: (f, d) => !this.gone && this.send({ t: 'desync', f, d: d.slice(0, DESYNC_MSG) }),
      // Uma sessão por vez, como os pacotes do jogo.
      onPeer: (cb) => (this.desyncSubs = [cb]),
    };
  }

  private begin(m: StartedMatch, nonces?: [string, string]): void {
    const coop = m.mode === 'coop' ? m.coop : undefined;
    const where = { level: m.level, ...(coop ? { mode: 'coop' as const, coop } : {}) };
    const sig = this.sigOf?.(where);
    const rules = rulesHash();
    this.guard = new MatchGuard({
      seat: this.seat,
      build: GAME_BUILD,
      proto: PROTO,
      mode: coop ? 'coop' : 'versus',
      level: this.levelIdOf?.(where) ?? coop?.level ?? String(m.level),
      seed: m.seed,
      setup: { delay: m.delay, loadouts: m.loadouts, ...(coop ? { diff: coop.diff } : {}), ...(sig !== undefined ? { sig } : {}), ...(rules !== undefined ? { rules } : {}) },
      ...(nonces ? { nonces } : {}),
      signer: this.signer,
      send: (g) => !this.gone && this.send(g),
      peerKey: () => this.peerKey,
    });
    this.lastMode = m.mode === 'coop' && m.coop ? { mode: 'coop', coop: m.coop } : {};
    this.phase = 'playing';
    this.wantRematch = false;
    this.peerWantsRematch = false;
    this.nextLevel = undefined;
    this.myDoneFrame = undefined;
    this.peerDoneFrame = undefined;
    // Só as listas desta partida: as outras têm ouvintes da sala inteira (bindOnline) e se desligam pelo Off.
    this.doneCbs = [];
    this.desyncSubs = [];
    this.sessionLeftCbs = [];
    this.gotDesync = false;
    this.lastLevel = m.level;
    this.lastDelay = m.delay;
    this.startCbs.slice().forEach((c) => c(m));
  }

  /** Por onde a sessão do jogo manda e recebe os pacotes (só os do jogo). */
  transport(): Transport {
    return {
      send: (d) => this.link.send(d),
      // Uma sessão por vez: a da partida anterior para de ouvir.
      onMessage: (cb) => (this.gameSubs = [cb]),
      onClose: (cb) => void (this.sessionLeftCbs = [cb]),
    };
  }

  onPeerLeft(cb: () => void): Off {
    return listen(this.leftCbs, cb);
  }

  /** Quantos ouvintes cada lista guarda (para os testes de memória, TEC-12). */
  get listeners(): Record<'hello' | 'start' | 'room' | 'mismatch' | 'done' | 'rematch' | 'left' | 'session' | 'desync' | 'game', number> {
    return {
      hello: this.helloCbs.length,
      start: this.startCbs.length,
      room: this.roomCbs.length,
      mismatch: this.mismatchCbs.length,
      done: this.doneCbs.length,
      rematch: this.rematchCbs.length,
      left: this.leftCbs.length,
      session: this.sessionLeftCbs.length,
      desync: this.desyncSubs.length,
      game: this.gameSubs.length,
    };
  }

  /**
   * A prova da partida de agora (ou da última desta sala), para a denúncia: ver evidence.ts. null antes da primeira.
   * Não muda nada na partida; pode chamar quantas vezes quiser.
   */
  evidence(): MatchEvidence | null {
    return this.guard?.evidence() ?? null;
  }

  get peerLeft(): boolean {
    return this.gone;
  }

  leave(): void {
    if (this.gone) return;
    this.send({ t: 'bye' });
    this.gone = true;
    this.stopTimers();
    setTimeout(() => this.link.close(), 50);
  }

  private stopTimers(): void {
    if (this.pingTimer) clearInterval(this.pingTimer);
    if (this.roomLater) clearTimeout(this.roomLater);
    this.pingTimer = this.roomLater = undefined;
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
    this.stopTimers();
    this.leftReason = why;
    // No coop, sair depois de a fase acabar não é sair no meio.
    if (this.phase === 'playing' && why !== 'version' && this.myDoneFrame === undefined && this.peerDoneFrame === undefined) this.guard?.left(why);
    [...this.leftCbs, ...this.sessionLeftCbs].forEach((c) => c());
  }
}
