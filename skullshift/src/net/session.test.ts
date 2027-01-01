import { describe, expect, it } from 'vitest';
import { DESYNC_KEY, listen, NetSession, waitStage, type DesyncRelay, type Transport } from './session';
import { SUM_KEEP } from './lockstep';
import { STEP_MS } from './stepper';

function fakeTransport() {
  const subs: Array<(d: string) => void> = [];
  const sent: string[] = [];
  const t: Transport = { send: (d) => sent.push(d), onMessage: (cb) => subs.push(cb) };
  return { t, sent, deliver: (d: string) => subs.forEach((s) => s(d)) };
}

const match = (seed: number) => ({ seat: 0 as const, seed, level: 1, loadouts: [[], []], delay: 2 });

describe('sessão online', () => {
  it('pacotes levam a marca da partida', () => {
    const f = fakeTransport();
    const s = new NetSession(match(111), f.t);
    s.lock.pushLocal(5);
    s.lock.flush();
    expect(JSON.parse(f.sent[0]).m).toBe(111);
  });

  it('ignora pacote atrasado de outra partida (revanche no mesmo canal)', () => {
    const f = fakeTransport();
    const s = new NetSession(match(222), f.t);
    while (s.lock.canAdvance()) s.lock.advance();
    s.lock.pushLocal(1);
    f.deliver(JSON.stringify({ m: 111, start: 2, inputs: [9], ack: 1, sums: [] }));
    expect(s.lock.canAdvance()).toBe(false);
    f.deliver(JSON.stringify({ m: 222, start: 2, inputs: [9], ack: 1, sums: [] }));
    expect(s.lock.canAdvance()).toBe(true);
  });

  it('espera longa: aviso aos 0,4 s, pergunta aos 8 s, desiste aos 30 s', () => {
    expect(waitStage(0)).toBe('ok');
    expect(waitStage(1000)).toBe('slow');
    expect(waitStage(9000)).toBe('ask');
    expect(waitStage(30000)).toBe('drop');
  });

  it('ESPERAR recomeça o prazo (a pergunta some)', () => {
    const f = fakeTransport();
    const s = new NetSession(match(1), f.t);
    const now = performance.now();
    (s as unknown as { lastStepAt: number }).lastStepAt = now - 9000;
    s.lock.peerFrame = 10; // o amigo já começou (carregando, não pergunta; V3)
    expect(s.waitStage).toBe('ask');
    s.keepWaiting();
    expect(s.waitStage).toBe('slow');
  });
});

/** Dois aparelhos ligados em memória (entrega na rodada seguinte), cada um com uma cena falsa. */
function linked(hashOf: (seat: 0 | 1, f: number) => number) {
  const q: string[][] = [[], []];
  const subs: Array<Array<(d: string) => void>> = [[], []];
  const tr = (me: 0 | 1): Transport => ({ send: (d) => q[1 - me].push(d), onMessage: (cb) => subs[me].push(cb) });
  const mk = (seat: 0 | 1) => {
    const ses = new NetSession({ seat, seed: 7, level: 3, loadouts: [[], []], delay: 3 }, tr(seat));
    let f = 0;
    const scene = { sys: { step: () => void f++ }, time: { now: 0 }, tweens: { getDelta: () => 0 }, events: { once: () => undefined } };
    ses.attach(scene as never, () => ({ move: 0, jump: false, jumpHeld: false, guard: false, attack: false, attackHeld: false, pick: false, crouch: false, sprint: false, reserve: false }), () => ({ hash: hashOf(seat, f), detail: { seat, f } }));
    return { ses, step: () => (scene.sys.step as (t: number, d: number) => void)(0, STEP_MS) };
  };
  const a = mk(0);
  const b = mk(1);
  const pump = () => {
    for (const me of [0, 1] as const) q[me].splice(0).forEach((d) => subs[me].forEach((s) => s(d)));
  };
  return { a, b, pump };
}

function kv() {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
}

describe('rastro da divergência (V7)', () => {
  it('depois de um desync forçado, skullshift.desync tem o detalhe dos dois lados, nos dois aparelhos', () => {
    // A partir do quadro 60 o aparelho 1 calcula outro resumo.
    const { a, b, pump } = linked((seat, f) => (seat === 1 && f >= 60 ? 999 : f));
    const kvA = kv();
    const kvB = kv();
    // O canal de controle (OnlineMatch.desyncRelay) ligando os dois.
    const peerCb: Array<(f: number, d: string) => void> = [];
    const relay = (me: 0 | 1): DesyncRelay => ({ send: (f, d) => peerCb[1 - me]?.(f, d), onPeer: (cb) => (peerCb[me] = cb) });
    const meta = { build: 'teste', mode: 'versus', level: 3 };
    a.ses.traceDesyncs(meta, relay(0), kvA);
    b.ses.traceDesyncs(meta, relay(1), kvB);
    for (let i = 0; i < 200; i++) {
      a.step();
      b.step();
      pump();
    }
    expect(a.ses.desyncs.length).toBeGreaterThan(0);
    for (const store of [kvA, kvB]) {
      const r = JSON.parse(store.getItem(DESYNC_KEY)!);
      expect(r).toMatchObject({ build: 'teste', mode: 'versus', level: 3, seed: 7, frame: a.ses.desyncs[0] });
      expect(JSON.parse(r.detail.mine).seat).toBe(store === kvA ? 0 : 1);
      expect(JSON.parse(r.detail.peer).seat).toBe(store === kvA ? 1 : 0);
      expect(r.detail.mine.length).toBeLessThan(2000);
    }
  });

  it('lockstep enxuto: numa sessão de 36 000 quadros os resumos guardados ficam em ≤ 21', () => {
    const { a, b, pump } = linked((_s, f) => f);
    for (let i = 0; i < 36000; i++) {
      a.step();
      b.step();
      pump();
    }
    expect(a.ses.lock.frame).toBeGreaterThan(35000);
    for (const x of [a, b]) {
      const z = x.ses.lock.sumSizes;
      expect(z.reported).toBeLessThanOrEqual(21);
      expect(z.mine + z.peer).toBeLessThanOrEqual(8);
    }
    expect(a.ses.desyncs).toEqual([]);
  });
});

describe('ausência e carga (V3)', () => {
  it('coop com o amigo fora da tela: não cai aos 30 s, cai aos 120 s; sem "fora", como antes', () => {
    expect(waitStage(30000, { away: true, coop: true })).toBe('ask');
    expect(waitStage(119000, { away: true, coop: true })).toBe('ask');
    expect(waitStage(120000, { away: true, coop: true })).toBe('drop');
    expect(waitStage(30000, { away: true })).toBe('drop'); // Versus continua em 30 s
    expect(waitStage(30000, { coop: true })).toBe('drop');
    expect(waitStage(9000, {})).toBe('ask');
  });
  it('o amigo ainda carrega a fase: não passa de "slow" antes dos 30 s', () => {
    expect(waitStage(9000, { loading: true })).toBe('slow');
    expect(waitStage(29000, { loading: true })).toBe('slow');
    expect(waitStage(100, { loading: true })).toBe('ok');
    expect(waitStage(30000, { loading: true })).toBe('drop');
  });
  it('a sessão lê o "fora" do amigo e o modo da partida', () => {
    const f = fakeTransport();
    const s = new NetSession({ ...match(1), mode: 'coop' }, f.t);
    s.lock.peerFrame = 5;
    (s as unknown as { lastStepAt: number }).lastStepAt = performance.now() - 40000;
    expect(s.waitStage).toBe('drop');
    s.peerAway = () => true;
    expect(s.waitStage).toBe('ask');
    s.lock.peerFrame = -1;
    expect(s.peerLoading).toBe(true);
  });
});

describe('borda repetida e pacotes (V5, V9)', () => {
  it('golpe ligado em quadros seguidos vale 1 vez; soltar e apertar de novo vale de novo', () => {
    const q: string[][] = [[], []];
    const subs: Array<Array<(d: string) => void>> = [[], []];
    const tr = (me: 0 | 1): Transport => ({ send: (d) => q[1 - me].push(d), onMessage: (cb) => subs[me].push(cb) });
    const seen: boolean[] = [];
    const mk = (seat: 0 | 1, atk: (f: number) => boolean) => {
      const ses = new NetSession({ seat, seed: 9, level: 3, loadouts: [[], []], delay: 2 }, tr(seat));
      let f = 0;
      const scene = { sys: { step: () => void (seat === 1 && seen.push(ses.inputs[0].attack), f++) }, time: { now: 0 }, tweens: { getDelta: () => 0 }, events: { once: () => undefined } };
      ses.attach(scene as never, () => ({ move: 0, jump: false, jumpHeld: false, guard: false, attack: atk(f), pick: false, crouch: false, sprint: false }), () => ({ hash: 1 }));
      return () => (scene.sys.step as (t: number, d: number) => void)(0, STEP_MS);
    };
    // O assento 0 manda o golpe nos quadros 3, 4, 5 e 6 (seguidos), e de novo no 9.
    const a = mk(0, (f) => (f >= 1 && f <= 4) || f === 7);
    const b = mk(1, () => false);
    for (let i = 0; i < 30; i++) {
      a();
      b();
      for (const me of [0, 1] as const) q[me].splice(0).forEach((d) => subs[me].forEach((s) => s(d)));
    }
    expect(seen.filter(Boolean).length).toBe(2);
  });

  it('a 120 Hz, no máximo ~61 pacotes por segundo', () => {
    const f = fakeTransport();
    const s = new NetSession(match(3), f.t);
    const scene = { sys: { step: () => undefined }, time: { now: 0 }, tweens: { getDelta: () => 0 }, events: { once: () => undefined } };
    s.attach(scene as never, () => ({ move: 0, jump: false, jumpHeld: false, guard: false, attack: false, pick: false, crouch: false, sprint: false }), () => ({ hash: 1 }));
    // O outro lado responde sempre (comandos de sobra), para a partida andar.
    let t = 0;
    const real = performance.now;
    performance.now = () => t;
    try {
      for (let i = 0; i < 120; i++) {
        t += 1000 / 120;
        f.deliver(JSON.stringify({ m: 3, start: 0, inputs: Array.from({ length: 64 }, () => 0), ack: -1, sums: [], f: s.lock.frame, adv: 0 }));
        (scene.sys.step as unknown as (t: number, d: number) => void)(0, 1000 / 120);
      }
    } finally {
      performance.now = real;
    }
    expect(s.flushes).toBeLessThanOrEqual(61);
    expect(s.flushes).toBeGreaterThanOrEqual(55);
  });
});

describe('memória da sessão (TEC-12, TEC-13)', () => {
  it('listen: o Off tira só o próprio ouvinte, e uma vez só', () => {
    const list: Array<() => void> = [];
    const cb = () => undefined;
    const off = listen(list, cb);
    listen(list, cb);
    off();
    off();
    expect(list).toEqual([cb]);
  });

  it('10 recomeços de 900 quadros na mesma sessão: sums, detail e ouvintes não crescem', () => {
    const { a, b, pump } = linked((_s, f) => f);
    const max = SUM_KEEP / 30;
    for (let k = 1; k <= 10; k++) {
      // Cada carga da cena ouve e, no 'shutdown', desliga (como a GameScene.startNet).
      const offs = [a, b].flatMap((x) => [x.ses.onClose(() => undefined), x.ses.onDesync(() => undefined)]);
      while (a.ses.lock.frame < 900 * k) (a.step(), b.step(), pump());
      for (const x of [a, b]) {
        const z = x.ses.sizes;
        expect(z).toMatchObject({ close: 1, desync: 1, applied: 0 });
        expect(z.sums).toBeGreaterThan(max - 2);
        expect(z.sums).toBeLessThanOrEqual(max);
        expect(z.detail).toBe(z.sums);
      }
      offs.forEach((off) => off());
    }
    expect(a.ses.sizes).toMatchObject({ close: 0, desync: 0 });
    expect(a.ses.desyncs).toEqual([]);
    // Os que ficam são os últimos.
    expect(Math.min(...Object.keys(a.ses.sums).map(Number))).toBeGreaterThan(a.ses.lock.frame - SUM_KEEP - 30);
  });

  it('depuração: com keepAll (ou debugEvery) guarda tudo', () => {
    const { a, b, pump } = linked((_s, f) => f);
    expect(a.ses.keepAll).toBe(false);
    a.ses.keepAll = true;
    while (a.ses.lock.frame < 3000) (a.step(), b.step(), pump());
    expect(a.ses.sizes.sums).toBe(100);
    expect(a.ses.sizes.detail).toBe(100);
    expect(b.ses.sizes.sums).toBeLessThanOrEqual(SUM_KEEP / 30);
    expect(new NetSession({ ...match(1), debugEvery: 1 }, fakeTransport().t).keepAll).toBe(true);
  });

  it('o "amigo saiu" da sessão chega uma vez a quem ouve, e quem desligou não recebe', () => {
    let gone = () => {};
    const s = new NetSession(match(5), { ...fakeTransport().t, onClose: (cb) => void (gone = cb) });
    const seen: string[] = [];
    const off = s.onClose(() => seen.push('velha'));
    // Desligar no meio do aviso não pula o próximo.
    const offB = s.onClose(() => (seen.push('nova'), offB()));
    s.onClose(() => seen.push('outra'));
    off();
    gone();
    expect(s.closed).toBe(true);
    expect(seen).toEqual(['nova', 'outra']);
  });
});
