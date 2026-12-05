import { describe, expect, it } from 'vitest';
import { NetSession, type Transport } from './session';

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
});
