import { expandRuns, runFrames, type MatchEvidence, type MatchSetup, type Seal, type Suspicion, type SuspicionKind } from './evidence';
import { sha256, sha256Bytes } from './sha256';

/**
 * Anti-trapaça da partida online (docs/online/ANTICHEAT.md). Não há servidor: os dois aparelhos simulam a partida
 * inteira, então o que dá para fazer é (1) notar depressa que o outro jogo deixou de ser o mesmo, (2) guardar o
 * bastante para refazer a partida depois e (3) anular sem acusar ninguém. Só olha as mensagens da partida: nada
 * do aparelho, de outros programas nem de arquivos. Jogo de uma pessoa só não passa por aqui.
 */

// ---------- sorteio combinado (AC-09) ----------

const HEX32 = /^[0-9a-f]{32}$/;
export const isNonce = (v: unknown): v is string => typeof v === 'string' && HEX32.test(v);
export const isCommit = (v: unknown): v is string => typeof v === 'string' && /^[0-9a-f]{64}$/.test(v);

/** Número secreto de 128 bits que cada um sorteia para a semente. */
export function newNonce(): string {
  const b = new Uint8Array(16);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) crypto.getRandomValues(b);
  else for (let i = 0; i < 16; i++) b[i] = Math.floor(Math.random() * 256);
  return Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
}
/** O que quem criou a sala manda antes de saber o número do outro: não dá para trocar o número depois. */
export const commitOf = (nonce: string): string => sha256(`sks-semente|${nonce}`);
/** A semente da partida: depende dos dois números, e nenhum dos dois a escolhe. */
export const seedFrom = (host: string, guest: string): number => parseInt(sha256(`sks-partida|${host}|${guest}`).slice(0, 8), 16);

// ---------- regras iguais (AC-10) ----------

let rulesFn: (() => number) | null = null;
let rulesVal: number | undefined;
/** online.ts liga com as fichas dos personagens e as constantes do coop (aqui não dá para importar o jogo). */
export function setRules(fn: (() => number) | null): void {
  rulesFn = fn;
  rulesVal = undefined;
}
/** RULES_HASH deste jogo: calculado uma vez, na primeira sala. undefined: ninguém ligou (testes de rede). */
export const rulesHash = (): number | undefined => (rulesFn ? (rulesVal ??= rulesFn()) : undefined);

// ---------- assinatura ----------

const ALG = { name: 'ECDSA', namedCurve: 'P-256' } as const;
const SIG = { name: 'ECDSA', hash: 'SHA-256' } as const;
const b64 = (b: ArrayBuffer): string => btoa(String.fromCharCode(...new Uint8Array(b)));
const unb64 = (s: string): Uint8Array<ArrayBuffer> => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const subtle = (): SubtleCrypto | undefined => (typeof crypto !== 'undefined' ? crypto.subtle : undefined);

/** Chave descartável da sala: nasce com a sala, só na memória, e não diz quem é a pessoa. */
export class Signer {
  /** Chave pública (base64), ou '' onde o navegador não assina (página sem https). */
  readonly pub: Promise<string>;
  private readonly key: Promise<CryptoKeyPair | null>;
  constructor() {
    const s = subtle();
    this.key = s ? s.generateKey(ALG, false, ['sign', 'verify']).catch(() => null) : Promise.resolve(null);
    this.pub = this.key.then(async (k) => (k ? b64(await s!.exportKey('raw', k.publicKey)) : '')).catch(() => '');
  }
  async sign(text: string): Promise<string> {
    const k = await this.key;
    return k ? b64(await subtle()!.sign(SIG, k.privateKey, new TextEncoder().encode(text))) : '';
  }
}

export async function verifySig(pub: string, text: string, sig: string): Promise<boolean> {
  const s = subtle();
  if (!s) return false;
  try {
    const k = await s.importKey('raw', unb64(pub), ALG, false, ['verify']);
    return await s.verify(SIG, k, unb64(sig), new TextEncoder().encode(text));
  } catch {
    return false;
  }
}

/** O texto que cada selo assina. A corrente `c` já traz a partida inteira (sorteios, fase, regras, comandos). */
export const sealText = (seat: 0 | 1, x: { f: number; h: number; c: string; w?: number }): string => `sks1|${seat}|${x.f}|${x.h}|${x.c}|${x.w ?? '-'}`;

/** Começo da corrente: amarra os selos a ESTA partida (um selo de outra não serve). */
export const chainStart = (m: { mode: string; level: string; seed: number; setup: MatchSetup; nonces?: [string, string] }): string =>
  sha256(JSON.stringify(['sks1', m.mode, m.level, m.seed, m.setup.delay, m.setup.loadouts, m.setup.diff ?? '', m.setup.sig ?? 0, m.setup.rules ?? 0, ...(m.nonces ?? [])]));

/** Mais um trecho da corrente: os comandos [jogador 0, jogador 1] de cada quadro. */
export function chainNext(prev: string, pairs: readonly number[]): string {
  const head = new TextEncoder().encode(prev);
  const b = new Uint8Array(head.length + pairs.length * 2);
  b.set(head);
  pairs.forEach((v, i) => {
    b[head.length + i * 2] = v & 0xff;
    b[head.length + i * 2 + 1] = (v >>> 8) & 0xff;
  });
  return sha256Bytes(b);
}

/** A corrente em cada quadro pedido (múltiplos de SEAL_EVERY e o do fim), refeita a partir dos comandos de uma prova. */
export function chainAt(ev: Pick<MatchEvidence, 'mode' | 'level' | 'seed' | 'setup' | 'nonces' | 'inputs'>, frames: readonly number[], end?: number): Map<number, string> {
  const [a, b] = ev.inputs.map(expandRuns);
  const want = new Set(frames);
  const out = new Map<number, string>();
  let c = chainStart(ev);
  let block: number[] = [];
  for (let f = 0; f < a.length; f++) {
    block.push(a[f], b[f]);
    // `end` é o quadro do resultado: o próximo a simular quando a partida acabou.
    if (end !== undefined && f === end - 1) out.set(-1, chainNext(c, block));
    if (f % SEAL_EVERY) continue;
    c = chainNext(c, block);
    block = [];
    if (want.has(f)) out.set(f, c);
  }
  return out;
}

// ---------- ritmo (AC-07) ----------

/** Janelas de 1 s olhadas, e quantas precisam estar ruins para virar sinal. */
export const PACE_WINDOWS = 15;
export const PACE_BAD = 12;
/** Abaixo disto (quadros de jogo por segundo real) a partida está lenta. */
export const PACE_SLOW = 48;

/**
 * Câmera lenta e "responder sempre depois" (AC-07). Visto daqui, um aparelho lento e um cliente que anda devagar de
 * propósito são IGUAIS: por isso isto é sempre sinal, nunca prova, e o que aparece na tela é só um aviso de ritmo.
 */
export class PaceWatch {
  /** O jogo do outro está segurando a partida agora (para o aviso no canto). */
  slow = false;
  private t0 = -1;
  private frames = 0;
  private stalls = 0;
  private ticks = 0;
  private late = 0;
  private packets = 0;
  private slowW: boolean[] = [];
  private lateW: boolean[] = [];
  constructor(private readonly flag: (note: string) => void) {}

  /** Um quadro de tela daqui: quantos passos andaram e se parou esperando o outro. */
  tick(now: number, steps: number, stalled: boolean, away: boolean, rtt: number): void {
    if (this.t0 < 0) this.t0 = now;
    this.ticks++;
    this.frames += steps;
    if (stalled) this.stalls++;
    const ms = now - this.t0;
    if (ms < 1000) return;
    // Só conta a janela em que ESTE aparelho estava bem (≥ 30 quadros de tela por segundo) e o outro na tela. Uma
    // janela sem nenhum passo é espera de conexão, que já tem o próprio aviso.
    const fair = ms < 1500 && this.ticks >= 30 && !away && this.frames > 0;
    if (fair) {
      this.push(this.slowW, (this.frames * 1000) / ms < PACE_SLOW && this.stalls > this.ticks * 0.1);
      // Com menos de 2 quadros de distância (só ida) não dá para separar quem respondeu depois.
      this.push(this.lateW, rtt >= 66 && this.packets >= 20 && this.late >= this.packets * 0.95);
      const bad = (w: boolean[]) => w.length >= PACE_WINDOWS && w.filter(Boolean).length >= PACE_BAD;
      this.slow = bad(this.slowW);
      if (this.slow) this.flag('lento');
      if (bad(this.lateW)) this.flag('responde depois');
    } else if (away) this.slow = false;
    this.t0 = now;
    this.frames = this.stalls = this.ticks = this.late = this.packets = 0;
  }
  private push(w: boolean[], v: boolean): void {
    w.push(v);
    if (w.length > PACE_WINDOWS) w.shift();
  }

  /** Um pacote do outro: o último comando dele já tinha visto o meu do mesmo quadro? */
  packet(last: number, ack: number): void {
    this.packets++;
    if (last <= ack) this.late++;
  }
}

// ---------- a partida vigiada ----------

/** De quantos em quantos quadros os dois trocam resumo e selo (o SUM_EVERY da sessão). */
export const SEAL_EVERY = 30;
/** Depois do fim só confere mais isto: o REPLAY de um dos dois muda a cena dele, e isso não é trapaça. */
export const AFTER_END = 30;
/** Comandos guardados (números na lista): passa disso, a prova é cortada ali. */
const RUNS_MAX = 60_000;
const PENDING_MAX = 64;
const SUSPICIONS_MAX = 20;
/** Quadros (10 s) sem selo do outro, com a partida andando, para anotar o sinal. */
const SEAL_GAP = 600;

/**
 * `m`: a semente da partida, como nos pacotes do jogo. A sala vive várias partidas (revanche, PRÓXIMA FASE), e um selo
 * atrasado da anterior, lido como se fosse desta, anulava uma partida honesta (achado no e2e do coop).
 */
export type GuardMsg = { m: number; f: number; h: number; c: string; s?: string } & ({ t: 'seal' } | { t: 'result'; w: number });

export interface GuardInit {
  seat: 0 | 1;
  build: string;
  proto: number;
  mode: 'versus' | 'coop';
  level: string;
  seed: number;
  setup: MatchSetup;
  nonces?: [string, string];
  signer?: Signer;
  /** Manda ao outro pelo canal de controle. */
  send?: (m: GuardMsg) => void;
  /** Chave pública do outro (chega por mensagem; '' enquanto não chegou). */
  peerKey?: () => string;
}

const int = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 4294967295;

export class MatchGuard {
  readonly pace = new PaceWatch((note) => this.suspect('pace', false, note));
  readonly suspicions: Suspicion[] = [];
  /** A primeira prova forte (a partida não vale mais), ou null. */
  voided: Suspicion | null = null;
  /** 'ok': os dois anunciaram o mesmo resultado. */
  confirmed: 'pending' | 'ok' | 'no' = 'pending';
  private voidCbs: Array<(s: Suspicion) => void> = [];
  private runs: [number[], number[]] = [[], []];
  private frames = 0;
  private cut = false;
  private sums: Array<[number, number, number]> = [];
  private chain: string;
  private block: number[] = [];
  private mine = new Map<number, { h: number; c: string }>();
  private theirs = new Map<number, Extract<GuardMsg, { t: 'seal' }>>();
  private seals: NonNullable<MatchEvidence['seals']> = {};
  private myResult?: { f: number; w: number; h: number; c: string };
  private peerResult?: { f: number; w: number; h: number; c: string; s?: string };
  private myKey = '';
  private lastFrame = -1;
  /** Último quadro selado pelo outro. */
  private peerSeal = 0;

  constructor(readonly o: GuardInit) {
    this.chain = chainStart(o);
    void o.signer?.pub.then((k) => (this.myKey = k));
  }

  onVoid(cb: (s: Suspicion) => void): () => void {
    this.voidCbs.push(cb);
    return () => void (this.voidCbs = this.voidCbs.filter((c) => c !== cb));
  }

  /** Anota uma suspeita. As fortes anulam a partida (uma vez só); as fracas só ficam anotadas. */
  suspect(kind: SuspicionKind, hard: boolean, note?: string, frame = Math.max(0, this.lastFrame)): void {
    const old = this.suspicions.find((s) => s.kind === kind && s.note === note && s.hard === hard);
    if (old) old.n = (old.n ?? 1) + 1;
    else if (this.suspicions.length < SUSPICIONS_MAX || (hard && !this.voided)) this.suspicions.push({ kind, frame, hard, ...(note ? { note } : {}) });
    if (!hard || this.voided) return;
    this.voided = { kind, frame, hard, ...(note ? { note } : {}) };
    this.voidCbs.slice().forEach((c) => c(this.voided!));
  }

  /** Passou do fim (e da folga): nada mais é gravado nem conferido. */
  private after(f: number): boolean {
    return !!this.myResult && f > this.myResult.f + AFTER_END;
  }

  /** Um quadro simulado, com os comandos dos dois (antes da regra da borda, que o replay refaz). Roda a cada passo. */
  step(f: number, a: number, b: number): void {
    if (this.after(f)) return;
    this.lastFrame = f;
    this.block.push(a, b);
    if (this.cut) return;
    for (let i = 0; i < 2; i++) {
      const r = this.runs[i];
      const v = i ? b : a;
      if (r.length && r[r.length - 2] === v) r[r.length - 1]++;
      else r.push(v, 1);
    }
    this.frames++;
    if (this.runs[0].length + this.runs[1].length > RUNS_MAX) this.cut = true;
  }

  private chainNow(): string {
    if (this.block.length) {
      this.chain = chainNext(this.chain, this.block);
      this.block = [];
    }
    return this.chain;
  }

  /** O resumo daqui depois do quadro `f` (a cada SEAL_EVERY): fecha o trecho da corrente e manda o selo. */
  sum(f: number, h: number): void {
    if (this.after(f)) return;
    const c = this.chainNow();
    this.mine.set(f, { h, c });
    this.mine.delete(f - SEAL_EVERY * PENDING_MAX);
    void this.seal({ t: 'seal', m: this.o.seed, f, h, c });
    this.matchSeal(f);
    if (f - this.peerSeal > SEAL_GAP && !this.suspicions.some((s) => s.note === 'sem selos')) this.suspect('protocol', false, 'sem selos');
    // O outro anunciou um fim que aqui já passou e não aconteceu.
    if (this.peerResult && !this.myResult && f >= this.peerResult.f) this.suspect('result', true, 'fim que não aconteceu aqui', this.peerResult.f);
  }

  private async seal(m: GuardMsg): Promise<void> {
    if (!this.o.send) return;
    const s = this.o.signer ? await this.o.signer.sign(sealText(this.o.seat, m)).catch(() => '') : '';
    this.o.send(s ? { ...m, s } : m);
  }

  /** Os dois resumos do quadro `f` (iguais ou não), como o lockstep comparou. */
  compared(f: number, a: number, b: number): void {
    if (this.after(f)) return;
    if (!this.cut) this.sums.push([f, a, b]);
    if (a !== b) this.suspect('desync', true, undefined, f);
  }

  /** O outro mandou, para um quadro já mandado, um comando diferente. O jogo usa o primeiro; isto só acontece com cliente mexido. */
  rewritten(f: number): void {
    this.suspect('rewrite', true, 'comando trocado depois de mandado', f);
  }

  /** Mensagem fora do formato (já foi descartada: não estraga nada). */
  bad(what: string): void {
    this.suspect('protocol', false, what);
  }

  /** Selo ou resultado que chegou do outro. */
  receive(m: GuardMsg): void {
    if (int(m.m) && m.m !== this.o.seed) return;
    const txt = (v: unknown, n: number) => typeof v === 'string' && v.length <= n;
    if (!int(m.m) || !int(m.f) || !int(m.h) || !txt(m.c, 64) || (m.s !== undefined && !txt(m.s, 120))) return this.bad('selo');
    if (m.t === 'seal') {
      if (m.f % SEAL_EVERY || this.theirs.has(m.f) || m.f < this.lastFrame - SEAL_EVERY * PENDING_MAX || this.theirs.size >= PENDING_MAX) return;
      this.peerSeal = Math.max(this.peerSeal, m.f);
      this.theirs.set(m.f, { t: 'seal', m: m.m, f: m.f, h: m.h, c: m.c, ...(m.s ? { s: m.s } : {}) });
      return this.matchSeal(m.f);
    }
    if (this.peerResult) return;
    if (m.w !== 0 && m.w !== 1) return this.bad('resultado');
    this.peerResult = { f: m.f, w: m.w, h: m.h, c: m.c, ...(m.s ? { s: m.s } : {}) };
    void this.keep('end', { ...this.peerResult });
    this.matchResult();
  }

  private matchSeal(f: number): void {
    const a = this.mine.get(f);
    const b = this.theirs.get(f);
    if (!a || !b) return;
    this.mine.delete(f);
    this.theirs.delete(f);
    if (this.after(f)) return;
    const same = a.c === b.c && a.h === b.h;
    if (same) return void this.keep('ok', b);
    if (!this.seals.bad) void this.keep('bad', b);
    // Os comandos que ele diz ter usado não são os que mandou; ou os comandos batem e o jogo dele deu outra coisa.
    if (a.c !== b.c) this.suspect('rewrite', true, 'comandos diferentes nos dois jogos', f);
    else this.suspect('desync', true, undefined, f);
  }

  /** Guarda um selo do outro só se a assinatura confere com a chave dele. */
  private async keep(k: 'ok' | 'bad' | 'end', m: { f: number; h: number; c: string; s?: string; w?: number }): Promise<void> {
    const key = this.o.peerKey?.() ?? '';
    if (!m.s || !key) return;
    const x = { f: m.f, h: m.h, c: m.c, ...(m.w !== undefined ? { w: m.w } : {}) };
    if (!(await verifySig(key, sealText((1 - this.o.seat) as 0 | 1, x), m.s))) return this.bad('assinatura');
    const old = this.seals[k];
    if (!old || (k === 'ok' && old.f < m.f)) this.seals[k] = { ...x, s: m.s };
  }

  /** A partida acabou aqui (Versus): avisa o outro e confere com o que ele anunciar (AC-06). */
  result(f: number, w: number, h: number): void {
    if (this.myResult) return;
    // Só espia a corrente (não fecha o trecho): os trechos têm de terminar nos mesmos quadros nos dois jogos.
    const c = this.block.length ? chainNext(this.chain, this.block) : this.chain;
    this.myResult = { f, w, h, c };
    void this.seal({ t: 'result', m: this.o.seed, f, w, h, c });
    this.matchResult();
  }

  private matchResult(): void {
    const a = this.myResult;
    const b = this.peerResult;
    if (!a || !b || this.confirmed !== 'pending') return;
    const ok = a.f === b.f && a.w === b.w && a.h === b.h && a.c === b.c;
    this.confirmed = ok ? 'ok' : 'no';
    if (!ok) this.suspect('result', true, a.w !== b.w ? 'vencedor diferente' : a.f !== b.f ? 'fim em outro momento' : 'fim com outro estado', a.f);
  }

  /** O outro saiu. Só sinal: cair da rede, fechar a aba e fugir da derrota são iguais daqui. */
  left(why: string): void {
    if (this.myResult || this.peerResult || this.voided || this.lastFrame < 0) return;
    this.suspect('quit', false, why === 'bye' ? 'saiu' : 'caiu');
  }

  evidence(): MatchEvidence {
    const o = this.o;
    const key = this.o.peerKey?.() ?? '';
    const r = this.myResult ?? this.peerResult;
    return {
      v: 1,
      build: o.build,
      proto: o.proto,
      mode: o.mode,
      level: o.level,
      seed: o.seed,
      me: o.seat,
      setup: { ...o.setup, loadouts: o.setup.loadouts.map((l) => [...l]) },
      frames: runFrames(this.runs[0]),
      inputs: [this.runs[0].slice(), this.runs[1].slice()],
      sums: this.sums.map((s) => [...s]),
      suspicions: this.suspicions.map((s) => ({ ...s })),
      ...(o.nonces ? { nonces: [...o.nonces] as [string, string] } : {}),
      ...(key && this.myKey ? { keys: (o.seat === 0 ? [this.myKey, key] : [key, this.myKey]) as [string, string] } : {}),
      ...(Object.keys(this.seals).length ? { seals: { ...this.seals } } : {}),
      // Sem resultado daqui, `w: -1`: só o outro anunciou.
      ...(r ? { result: { f: this.myResult?.f ?? this.frames, w: this.myResult?.w ?? -1, ...(this.peerResult ? { peer: { f: this.peerResult.f, w: this.peerResult.w } } : {}) } } : {}),
      ...(this.cut ? { cut: this.frames } : {}),
    };
  }
}
