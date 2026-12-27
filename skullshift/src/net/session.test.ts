import { describe, expect, it } from 'vitest';
import { DESYNC_KEY, NetSession, waitStage, type DesyncRelay, type Transport } from './session';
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
