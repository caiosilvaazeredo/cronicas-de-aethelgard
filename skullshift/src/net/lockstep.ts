/**
 * Jogada sincronizada com atraso igual para os dois (lockstep com atraso de comando).
 *
 * Cada jogador só manda os próprios comandos (16 bits por quadro). O comando apertado agora vale
 * 'delay' quadros à frente, nos DOIS computadores; o quadro só é simulado quando os comandos dos
 * dois chegaram. Ninguém é servidor: os dois rodam a mesma simulação com os mesmos comandos.
 *
 * Rede ruim: cada pacote repete todos os comandos que o outro ainda não confirmou, então perda,
 * duplicação e troca de ordem não atrapalham. De tempos em tempos os dois trocam um resumo do
 * estado do jogo ('checksum'); se o mesmo quadro der resumos diferentes, 'onDesync' avisa.
 */
export interface Packet {
  /** Primeiro quadro em 'inputs'. */
  start: number;
  inputs: number[];
  /** Até que quadro (inclusive) já recebi tudo do outro, sem buracos. */
  ack: number;
  /** Resumos recentes: [quadro, resumo]. */
  sums: Array<[number, number]>;
  /** Quadro em que quem mandou está agora (para o ritmo combinado). */
  f?: number;
  /** Vantagem de quem mandou: o quadro dele menos o último quadro que ele soube de mim. */
  adv?: number;
}

export interface LockstepOptions {
  delay: number;
  local: 0 | 1;
  send: (p: Packet) => void;
  onDesync?: (frame: number) => void;
  /** Os dois resumos de um quadro, iguais ou não (o anticheat guarda na prova). */
  onSum?: (frame: number, mine: number, theirs: number) => void;
  /** O outro mandou de novo um quadro com OUTRO comando (vale o primeiro). */
  onRewrite?: (frame: number) => void;
  /** Pacote fora do formato ou impossível (descartado). */
  onBad?: () => void;
}

/** No máximo esta quantidade de comandos por pacote (o resto vai no seguinte). */
const MAX_INPUTS = 64;
/** Resumos mais velhos que isto (em quadros) saem da memória: numa partida longa os mapas não crescem. */
export const SUM_KEEP = 600;

/** Quadros já simulados em que um comando reescrito ainda é notado. */
const PAST = 256;

export class Lockstep {
  /** Próximo quadro a simular. */
  frame = 0;
  readonly delay: number;
  private readonly localIdx: 0 | 1;
  private readonly sendFn: (p: Packet) => void;
  private readonly onDesync?: (frame: number) => void;
  private readonly o: LockstepOptions;
  /** Comandos do outro dos últimos quadros, para notar um reescrito (o pacote repete os não confirmados). */
  private readonly past = new Int32Array(PAST).fill(-1);
  private local = new Map<number, number>();
  private remote = new Map<number, number>();
  private localNext: number;
  /** Último quadro meu que o outro confirmou. */
  private peerAck: number;
  /** Último quadro do outro recebido sem buracos. */
  private myAck: number;
  private mySums = new Map<number, number>();
  private peerSums = new Map<number, number>();
  private recentSums: Array<[number, number]> = [];
  private reported = new Set<number>();
  /** Resumos de quadros abaixo disto já saíram da memória (e os que chegarem atrasados são ignorados). */
  private sumFloor = 0;
  /** Último quadro do outro de que tenho notícia (-1: nenhuma ainda). */
  peerFrame = -1;
  private peerAdv = 0;

  constructor(o: LockstepOptions) {
    this.delay = o.delay;
    this.localIdx = o.local;
    this.sendFn = o.send;
    this.onDesync = o.onDesync;
    this.o = o;
    this.localNext = o.delay;
    this.peerAck = o.delay - 1;
    this.myAck = o.delay - 1;
  }

  /** Dá para mandar o comando local agora? (Senão estou 'delay' quadros à frente, esperando o outro.) */
  canPush(): boolean {
    return this.localNext <= this.frame + this.delay;
  }

  /** Comando local do próximo quadro. Falso se já estou 'delay' quadros à frente (esperando o outro). */
  pushLocal(bits: number): boolean {
    if (!this.canPush()) return false;
    this.local.set(this.localNext++, bits & 0xffff);
    return true;
  }

  canAdvance(): boolean {
    return this.frame < this.delay || (this.local.has(this.frame) && this.remote.has(this.frame));
  }

  /** Simula o próximo quadro: devolve [comando do jogador 0, comando do jogador 1]. */
  advance(): [number, number] {
    if (!this.canAdvance()) throw new Error('lockstep: comandos do quadro ainda não chegaram');
    const f = this.frame++;
    if (f < this.delay) return [0, 0];
    const mine = this.local.get(f)!;
    const theirs = this.remote.get(f)!;
    this.remote.delete(f);
    this.past[f % PAST] = theirs;
    if (f <= this.peerAck) this.local.delete(f);
    return this.localIdx === 0 ? [mine, theirs] : [theirs, mine];
  }

  /** Resumo do estado depois de simular 'frame' (os dois devem dar o mesmo). */
  checksum(frame: number, hash: number): void {
    this.mySums.set(frame, hash >>> 0);
    this.recentSums.push([frame, hash >>> 0]);
    if (this.recentSums.length > 4) this.recentSums.shift();
    this.compare(frame);
  }

  /** Último quadro do outro recebido sem buracos (dá para simular até ele mesmo que o outro já tenha saído). */
  get remoteThrough(): number {
    return this.myAck;
  }

  /** Quantos quadros estou à frente do último quadro que o outro me contou. */
  get advantage(): number {
    return this.peerFrame < 0 ? 0 : this.frame - this.peerFrame;
  }

  /**
   * Quanto estou adiantado de verdade, em quadros. Cada lado mede a própria vantagem com a notícia
   * atrasada do outro; a latência entra igual nas duas medidas e some na diferença (como no GGPO).
   */
  get drift(): number {
    return this.peerFrame < 0 ? 0 : (this.advantage - this.peerAdv) / 2;
  }

  /** Manda o pacote deste tick (chame uma vez por tick). */
  flush(): void {
    const start = Math.max(this.peerAck + 1, this.delay);
    const inputs: number[] = [];
    for (let f = start; f < this.localNext && inputs.length < MAX_INPUTS; f++) inputs.push(this.local.get(f)!);
    this.sendFn({ start, inputs, ack: this.myAck, sums: this.recentSums.slice(), f: this.frame, adv: this.advantage });
  }

  /**
   * O quadro mais adiantado de que o outro pode legitimamente falar: ele não passa do meu último
   * comando mandado, e manda os dele até 'delay' quadros à frente. Com folga; o que passar disso é
   * pacote estragado (outra versão, defeito) e travaria ou encheria a memória.
   */
  private get horizon(): number {
    return this.localNext + 2 * this.delay + MAX_INPUTS;
  }

  receive(raw: Packet): void {
    const p = this.sane(raw);
    if (!p) return void this.o.onBad?.();
    if (typeof p.f === 'number' && p.f >= this.peerFrame) {
      this.peerFrame = p.f;
      this.peerAdv = typeof p.adv === 'number' ? p.adv : 0;
    }
    p.inputs.forEach((bits, k) => {
      const f = p.start + k;
      const old = f >= this.frame ? this.remote.get(f) : f >= this.delay && f > this.frame - PAST ? this.past[f % PAST] : undefined;
      if (old !== undefined) old !== bits && old >= 0 && this.o.onRewrite?.(f);
      else if (f >= this.frame) this.remote.set(f, bits);
    });
    while (this.remote.has(this.myAck + 1) || this.myAck + 1 < this.frame) this.myAck++;
    if (p.ack > this.peerAck) {
      for (let f = this.peerAck + 1; f <= Math.min(p.ack, this.frame - 1); f++) this.local.delete(f);
      this.peerAck = p.ack;
    }
    for (const [f, h] of p.sums) {
      if (f < this.sumFloor || this.reported.has(f)) continue;
      this.peerSums.set(f, h >>> 0);
      this.compare(f);
    }
  }

  /** O pacote com números que fazem sentido, ou null. Não muda nada num pacote bom. */
  private sane(p: Packet): Packet | null {
    const int = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v);
    if (!p || typeof p !== 'object') return null;
    if (!int(p.start) || p.start < 0 || !Array.isArray(p.inputs) || p.inputs.length > MAX_INPUTS) return null;
    if (p.start + p.inputs.length > this.horizon || !p.inputs.every(int)) return null;
    // Ninguém confirma um comando meu que ainda não mandei.
    if (!int(p.ack) || p.ack >= this.localNext) return null;
    if (!Array.isArray(p.sums) || p.sums.length > 16) return null;
    const sums = p.sums.filter((e): e is [number, number] => Array.isArray(e) && int(e[0]) && e[0] >= 0 && e[0] <= this.horizon && int(e[1]));
    const f = int(p.f) && p.f >= 0 && p.f <= this.horizon ? p.f : undefined;
    // A vantagem de verdade não passa de 2 atrasos (+ folga): um número maior só serviria para fazer o outro pausar (V9).
    const adv = int(p.adv) && Math.abs(p.adv) <= 2 * this.delay + 4 ? p.adv : undefined;
    return { start: p.start, inputs: p.inputs.map((b) => b & 0xffff), ack: p.ack, sums, f, adv };
  }

  private compare(f: number): void {
    const a = this.mySums.get(f);
    const b = this.peerSums.get(f);
    if (a === undefined || b === undefined) return;
    this.mySums.delete(f);
    this.peerSums.delete(f);
    this.reported.add(f);
    this.o.onSum?.(f, a, b);
    if (a !== b) this.onDesync?.(f);
    this.prune(f - SUM_KEEP);
  }

  /** Esquece o que estiver abaixo de `floor` (roda a cada resumo comparado, ~21 entradas). */
  private prune(floor: number): void {
    if (floor <= this.sumFloor) return;
    this.sumFloor = floor;
    for (const k of this.reported) if (k < floor) this.reported.delete(k);
    for (const k of this.mySums.keys()) if (k < floor) this.mySums.delete(k);
    for (const k of this.peerSums.keys()) if (k < floor) this.peerSums.delete(k);
  }

  /** Quantos resumos estão guardados (para o teste de memória). */
  get sumSizes(): { reported: number; mine: number; peer: number } {
    return { reported: this.reported.size, mine: this.mySums.size, peer: this.peerSums.size };
  }
}
