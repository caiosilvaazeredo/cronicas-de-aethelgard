import { describe, expect, it, vi } from 'vitest';
// game/names.ts traduz o nome padrão (i18n puxa o Phaser): no Node, o Phaser de mentira.
vi.mock('phaser', async () => await import('../test/phaser-stub'));
import { DEATH_Y, FLOOR_Y, W } from '../config';
import type { CharId } from '../game/characters';
import type { Intent } from '../game/controls';
import type { HitBox } from '../game/Fighter';
import { CoopDirector, type CoopFighter, type CoopHost } from '../game/coopscene';
import type { CoopDifficulty } from '../game/coop';
import type { CoopLevelId } from '../data/coop';
import { coopMapData, coopSeatArgs, saneMode } from './match';
import { coopPeerGone, NetSession, type Transport } from './session';
import { STEP_MS } from './stepper';

vi.mock('../game/health', () => ({ storageFailed: () => undefined }));
/** Cada aparelho tem o seu save: a gravação do coop é registrada com o nome do aparelho que está simulando. */
const rec = vi.hoisted(() => ({ who: '', saved: [] as Array<[string, string]> }));
vi.mock('../game/coopsave', async (orig) => ({ ...(await orig<object>()), markCoopDone: (id: string) => void rec.saved.push([rec.who, id]) }));

/**
 * Coop online (docs/coop/ARQUITETURA.md §6): dois aparelhos simulados, cada um com a sua NetSession (assento
 * 0 e 1, ligadas por uma rede falsa com atraso) e o seu CoopDirector. Cada um só conhece o próprio controle;
 * o lockstep entrega os dois comandos de cada quadro. Os dois têm que dar o mesmo resumo em todo quadro.
 */

class FakeF implements CoopFighter {
  onGround = true;
  invulnerable = false;
  alive = true;
  facing: 1 | -1 = 1;
  attackId = 0;
  hit: HitBox | null = null;
  def: { id: CharId; head: number };
  sprite = { y: 0, setVisible: () => undefined };
  body: CoopFighter['body'];
  constructor(
    readonly baseChar: CharId,
    public x: number,
    public feet: number,
  ) {
    this.def = { id: baseChar, head: 60 };
    const self = this;
    this.body = {
      width: 30,
      height: 50,
      velocity: { x: 0, y: 0 },
      setVelocityY(v: number) {
        self.body.velocity.y = v;
      },
      reset(x: number) {
        self.x = x;
      },
    };
  }
  protect(): void {}
  respawn(x: number, feet: number): void {
    this.alive = true;
    this.x = x;
    this.feet = feet;
    this.def = { id: this.baseChar, head: 60 };
  }
  activeHitBox(): HitBox | null {
    return this.hit;
  }
  setShown(): void {}
}

/** Um aparelho: o diretor do coop com um "corpo" simples que anda com o comando (a física fica de fora). */
function device(level: CoopLevelId, diff: CoopDifficulty, seed: number, o: { save?: boolean; name?: string; onWin?: () => void } = {}) {
  const ps: FakeF[] = [];
  let screen = 0;
  let checkpoint = 100;
  let restarts = 0;
  let dir!: CoopDirector;
  const host: CoopHost = {
    players: () => ps,
    screen: () => screen,
    screenCount: () => 5,
    transitioning: () => false,
    goScreen: (n) => (screen = n),
    checkpointX: () => checkpoint,
    setCheckpointX: (x) => (checkpoint = x),
    groundY: () => FLOOR_Y,
    nearestGround: (x, _d, min = 48, max = 5 * W - 48) => Math.max(min, Math.min(max, x)),
    solidAt: (_x, y) => y >= FLOOR_Y,
    deathY: () => DEATH_Y,
    tileX: (s, t) => s * W + t * 64 + 32,
    spawnPlayer: (_pi, char, x, feet) => {
      const f = new FakeF(char, x, feet);
      ps.push(f);
      return f;
    },
    transform: (pi, char) => (ps[pi].def = { id: char, head: 60 }),
    spawnItem: () => undefined,
    hitPlayer: (pi) => {
      ps[pi].alive = false;
      dir.died(pi, 'hit');
    },
    popText: () => undefined,
    banner: () => undefined,
    speak: () => undefined,
    restart: () => restarts++,
    win: () => o.onWin?.(),
  };
  dir = new CoopDirector(host, { level, diff, seed, save: o.save ?? false });
  dir.spawnPlayers();
  /** Um quadro da "cena": os dois comandos do lockstep → corpos e regra da dupla. */
  const frame = (inputs: Intent[]) => {
    rec.who = o.name ?? '';
    inputs.forEach((it, i) => {
      dir.noteInput(i, it);
      const p = ps[i];
      if (p.alive) p.x = Math.max(0, p.x + it.move * 4);
      p.body.velocity.x = it.move * 240;
    });
    dir.tick(STEP_MS);
  };
  return { dir, ps, frame, hash: () => dir.hash(), restarts: () => restarts, toScreen: (n: number) => (screen = n) };
}

/** Rede falsa: o que um lado manda chega ao outro 'lag' rodadas depois. */
function wire(lag: number) {
  const q: Array<Array<{ at: number; d: string }>> = [[], []];
  const subs: Array<Array<(d: string) => void>> = [[], []];
  const closers: Array<Array<() => void>> = [[], []];
  let now = 0;
  const side = (me: 0 | 1): Transport => ({ send: (d) => q[1 - me].push({ at: now + lag, d }), onMessage: (cb) => subs[me].push(cb), onClose: (cb) => closers[me].push(cb) });
  /** O lado `me` saiu: o outro recebe o aviso de conexão fechada (o que já estava a caminho ainda chega). */
  const close = (me: 0 | 1) => closers[1 - me].forEach((c) => c());
  const pump = () => {
    now++;
    for (const me of [0, 1] as const) {
      const due = q[me].filter((m) => m.at <= now);
      q[me] = q[me].filter((m) => m.at > now);
      due.forEach((m) => subs[me].forEach((s) => s(m.d)));
    }
  };
  return { side, pump, close };
}

/** Cena falsa só com o que `NetSession.attach` usa (passo do sistema, relógio, tweens e o 'shutdown'). */
function fakeScene(update: () => void) {
  const off: Array<() => void> = [];
  const scene = {
    sys: { step: (_t: number, _d: number) => update() },
    time: { now: 0 },
    tweens: { getDelta: () => 0 },
    events: { once: (_ev: string, cb: () => void) => off.push(cb) },
  };
  return { scene: scene as unknown as Parameters<NetSession['attach']>[0], step: (ms: number) => scene.sys.step(0, ms), shutdown: () => off.splice(0).forEach((c) => c()) };
}

/** Comando de cada assento no quadro f (fita fixa: anda, pula, passa a forma, segura ATAQUE). */
const tape = (seat: 0 | 1, f: number) => ({
  move: seat === 0 ? (f % 90 < 50 ? 1 : -0.5) : f % 70 < 30 ? 1 : 0,
  jump: f % (seat ? 41 : 37) === 0,
  jumpHeld: f % (seat ? 41 : 37) < 6,
  guard: false,
  attack: f % (seat ? 23 : 29) === 0,
  attackHeld: seat === 1 && f % 120 > 100,
  pick: false,
  crouch: false,
  sprint: false,
  reserve: f % 150 === 10 + seat * 40,
});

const START = { level: 'coop_1' as CoopLevelId, diff: 'normal' as CoopDifficulty };

/** `o.prep`: posições postas à mão antes do quadro, iguais nos dois (a física fica de fora). */
function pair(seed: number, lag: number, delay = 3, restartAt = -1, o: { level?: CoopLevelId; prep?: (d: ReturnType<typeof device>, f: number) => void } = {}) {
  const net = wire(lag);
  const mk = (seat: 0 | 1) => {
    const ses = new NetSession({ seat, seed, level: 0, loadouts: [[], []], delay }, net.side(seat));
    let dev = device(o.level ?? START.level, START.diff, seed);
    const hashes: Record<number, number> = {};
    let frames = 0;
    let pending = false;
    const update = () => {
      o.prep?.(dev, frames);
      dev.frame(ses.inputs as Intent[]);
      hashes[frames++] = dev.hash();
      // A regra pede o recomeço dentro do quadro (como o fim do "A dupla caiu" na GameScene.restartMatch).
      if (frames === restartAt) (ses.hold(), (pending = true));
    };
    let sc = fakeScene(update);
    let f = 0;
    const attach = () => ses.attach(sc.scene, () => tape(seat, f++), () => ({ hash: dev.hash() }));
    attach();
    /** O Phaser troca a cena no começo do quadro seguinte: shutdown, cena nova, attach de novo. */
    const step = (ms: number) => {
      sc.step(ms);
      if (!pending) return;
      pending = false;
      sc.shutdown();
      dev = device(START.level, START.diff, seed);
      sc = fakeScene(update);
      attach();
    };
    return { ses, hashes, step, frames: () => frames };
  };
  return { a: mk(0), b: mk(1), pump: net.pump };
}

describe('coop online: determinismo pelo lockstep', () => {
  it('saneMode: o start do coop passa; fase desconhecida é "unknown" (versões diferentes), não Versus', () => {
    expect(saneMode({ mode: 'coop', coop: START })).toEqual({ mode: 'coop', coop: START });
    expect(saneMode({ mode: 'coop', coop: { level: 'coop_99', diff: 'normal' } })).toEqual({ mode: 'unknown' });
  });

  it('dois aparelhos, mesmas fitas, ritmos de tela diferentes → mesmo resumo em todos os 600 quadros', () => {
    const { a, b, pump } = pair(0xc0ffee, 2);
    // Telas em ritmos diferentes (60 e ~45 quadros por segundo): o passo fixo junta as diferenças.
    for (let i = 0; a.frames() < 600 || b.frames() < 600; i++) {
      a.step(STEP_MS);
      b.step(i % 3 === 0 ? 0 : STEP_MS * 1.5);
      pump();
      if (i > 5000) throw new Error('travou');
    }
    for (let f = 0; f < 600; f++) expect(b.hashes[f], `quadro ${f}`).toBe(a.hashes[f]);
    expect(a.ses.desyncs).toEqual([]);
    expect(b.ses.desyncs).toEqual([]);
    // O estado andou de verdade (não são dois diretores parados).
    expect(new Set(Object.values(a.hashes)).size).toBeGreaterThan(100);
  });

  it('casulo de coop_3: cai, prende e abre no mesmo quadro nos dois aparelhos', () => {
    const fases: string[][] = [[], []];
    const devs: unknown[] = [];
    const { a, b, pump } = pair(0xca5010, 2, 3, -1, {
      level: 'coop_3',
      prep: (d, f) => {
        if (!devs.includes(d)) devs.push(d);
        d.toScreen(2);
        // Pico em cima do paredão; Bolota anda no fundo (o comando dela não vale enquanto presa).
        d.ps[0].x = 2 * W + 15 * 64;
        d.ps[0].feet = FLOOR_Y - 224;
        if (!d.dir.held(1)) d.ps[1].x = 2 * W + 200 + (f % 60);
        fases[devs.indexOf(d)][f] = d.dir.state.cocoon.phase;
      },
    });
    for (let i = 0; a.frames() < 1100 || b.frames() < 1100; i++) {
      a.step(STEP_MS);
      b.step(i % 3 === 0 ? 0 : STEP_MS * 1.5);
      pump();
      if (i > 5000) throw new Error('travou');
    }
    for (let f = 0; f < 1100; f++) {
      expect(b.hashes[f], `quadro ${f}`).toBe(a.hashes[f]);
      expect(fases[1][f]).toBe(fases[0][f]);
    }
    expect([...new Set(fases[0])]).toEqual(['idle', 'warn', 'held', 'done']);
    expect(a.ses.desyncs).toEqual([]);
  });

  it('semente diferente da sala → resumo diferente (a semente entra no hash)', () => {
    const x = device(START.level, START.diff, 1);
    const y = device(START.level, START.diff, 2);
    expect(x.hash()).not.toBe(y.hash());
  });

  it('recomeço da fase (a dupla caiu) no mesmo quadro nos dois: hold + nova cena seguem iguais', () => {
    const at = 200;
    const { a, b, pump } = pair(77, 1, 3, at);
    for (let i = 0; a.frames() < 500 || b.frames() < 500; i++) {
      // Rajadas de vários passos por chamada: sem 'hold', a cena velha correria quadros a mais num dos dois.
      a.step(STEP_MS * 3);
      b.step(STEP_MS * (i % 2 ? 1 : 4));
      pump();
      if (i > 5000) throw new Error('travou');
    }
    expect(a.ses.desyncs).toEqual([]);
    expect(b.ses.desyncs).toEqual([]);
    for (let f = 0; f < 500; f++) expect(b.hashes[f], `quadro ${f}`).toBe(a.hashes[f]);
  });
});

describe('coop online: fim de fase dos dois (V3/V4)', () => {
  /** Os dois aparelhos com os argumentos do online (coopSeatArgs), a fase vence no mesmo quadro nos dois. */
  function finishPair(winAt: number) {
    const seed = 4242;
    const net = wire(1);
    const mk = (seat: 0 | 1) => {
      const ses = new NetSession({ seat, seed, level: 0, loadouts: [[], []], delay: 3 }, net.side(seat));
      const args = coopSeatArgs(seat, START, seed);
      const me = { ses, won: false, doneFrame: undefined as number | undefined, peerDone: undefined as number | undefined, verdict: '' as string, frames: 0 };
      const dev = device(args.level, args.diff, args.seed, { save: args.save, name: `assento ${seat}`, onWin: () => ((me.won = true), (me.doneFrame = ses.lock.frame)) });
      const sc = fakeScene(() => {
        dev.frame(ses.inputs as Intent[]);
        if (++me.frames === winAt) dev.dir.win();
      });
      let f = 0;
      ses.attach(sc.scene, () => tape(seat, f++), () => ({ hash: dev.hash() }));
      // Como a GameScene.startNet: o amigo saiu → decide pelo coopPeerGone.
      ses.onClose(() => (me.verdict = coopPeerGone(me.won, me.peerDone, ses.remoteThrough)));
      return { me, step: (ms: number) => sc.step(ms) };
    };
    return { a: mk(0), b: mk(1), net };
  }

  it('os dois aparelhos guardam a fase no próprio save, e os dois ganham o "recém-vencida"', () => {
    rec.saved.length = 0;
    const { a, b, net } = finishPair(240);
    for (let i = 0; !(a.me.won && b.me.won); i++) {
      a.step(STEP_MS);
      b.step(STEP_MS);
      net.pump();
      if (i > 5000) throw new Error('travou');
    }
    expect(rec.saved).toEqual(expect.arrayContaining([['assento 0', 'coop_1'], ['assento 1', 'coop_1']]));
    expect(rec.saved).toHaveLength(2);
    // Os dois terminam no mesmo quadro (regra determinística).
    expect(a.me.doneFrame).toBe(b.me.doneFrame);
    for (const seat of [0, 1] as const) expect(coopMapData(seat, 'coop_1', 'normal')).toEqual({ stage: 'map', diff: 'normal', justDone: 'coop_1' });
    expect(coopSeatArgs(1, START, 9)).toEqual({ ...START, seed: 9, save: true });
  });

  it('um lado 3 s atrasado: o outro venceu e saiu, e este ainda termina a fase e salva (sem "O AMIGO SAIU")', () => {
    rec.saved.length = 0;
    const { a, b, net } = finishPair(240);
    // b fica 3 s (180 passos) para trás: a tela dele parou (aba de fundo, celular lento).
    for (let i = 0; !a.me.won; i++) {
      a.step(STEP_MS);
      if (i > 180) b.step(STEP_MS);
      net.pump();
      if (i > 5000) throw new Error('travou');
    }
    expect(b.me.won).toBe(false);
    // O 'done' de a chega a b pelo canal de controle; a sai (depois dos 15 s, ou apertou MAPA).
    b.me.peerDone = a.me.doneFrame;
    for (let k = 0; k < 4; k++) net.pump();
    net.close(0);
    expect(b.me.verdict).toBe('finish');
    // Sem mais nada de a, b simula o que falta com os comandos que já chegaram e vence sozinho.
    for (let i = 0; !b.me.won; i++) {
      b.step(STEP_MS);
      if (i > 2000) throw new Error('b não terminou');
    }
    expect(b.me.doneFrame).toBe(a.me.doneFrame);
    expect(rec.saved).toEqual(expect.arrayContaining([['assento 0', 'coop_1'], ['assento 1', 'coop_1']]));
  });

  it('saiu no meio da fase (sem o done do outro): é "O AMIGO SAIU"; depois de vencer, é só o mapa', () => {
    expect(coopPeerGone(false, undefined, 500)).toBe('left');
    expect(coopPeerGone(false, 900, 500)).toBe('left');
    expect(coopPeerGone(false, 900, 899)).toBe('finish');
    expect(coopPeerGone(true, undefined, 0)).toBe('map');
  });
});
