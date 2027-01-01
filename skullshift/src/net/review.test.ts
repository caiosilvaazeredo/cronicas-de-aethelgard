import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import '../test/setup-node';
vi.mock('phaser', async () => await import('../test/phaser-stub'));
import { Signer } from './anticheat';
import type { MatchEvidence } from './evidence';
import { review, type Replay } from './review';
import { play, type Cheat, type Outcome } from '../test/anticheat-lab';

/**
 * O veredito de uma prova, com a luta de brinquedo. A partida refeita é a do lado honesto (a simulação é
 * determinística: refazer com os mesmos comandos dá a dele). O refazer de verdade é com rever-prova.cjs.
 */
vi.setConfig({ testTimeout: 60000 });
beforeAll(() => void vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'performance'] }));
afterAll(() => void vi.useRealTimers());

const here = { build: 'dev', rules: undefined, sig: undefined };
const replayOf = (e: MatchEvidence): Replay => ({ sums: Object.fromEntries(e.sums.map(([f, a]) => [f, a])), frames: e.frames, ...(e.result && e.result.w >= 0 ? { result: { f: e.result.f, w: e.result.w } } : {}) });
const life: Cheat = { sim: (s, b) => (s.hp[1] < b.hp[1] ? ((s.hp[1] = b.hp[1]), true) : false) };
const run = async (cheat?: Cheat) => {
  const o: Outcome = await play({ seed: 4, secs: 150, net: { lag: 40, loss: 0.02 }, cheat });
  const [a, b] = o.guards.map((g) => g!.evidence());
  return { a, b, keys: a.keys! };
};

describe('rever uma prova', () => {
  it('honesta: não confirmado, com os comandos assinados pelo outro', async () => {
    const { a, keys } = await run();
    const r = await review({ ev: a, replay: replayOf(a), here, registered: keys });
    expect(r.verdict).toBe('nao-confirmado');
    expect(r.signedTo).toBeGreaterThan(100);
  });

  it('vida infinita: confirmado só com a chave da sala ou a prova do outro; sem isso, inconclusivo', async () => {
    const { a, b, keys } = await run(life);
    const replay = replayOf(a);
    expect((await review({ ev: a, replay, here, registered: keys })).verdict).toBe('confirmado');
    expect((await review({ ev: a, replay, here })).verdict).toBe('inconclusivo');
    expect((await review({ ev: a, replay, here, other: b })).verdict).toBe('confirmado');
    // O próprio trapaceiro denuncia o honesto: quem ficou diferente foi ele.
    expect((await review({ ev: b, replay, here, registered: keys })).verdict).toBe('nao-confirmado');
  });

  it('prova forjada por quem denuncia nunca dá confirmado', async () => {
    const { a, b, keys } = await run();
    const replay = replayOf(a);
    const forge = (f: (e: MatchEvidence) => void) => {
      const e = structuredClone(a);
      f(e);
      return e;
    };
    const mid = a.sums.length >> 1;
    const lie = forge((e) => (e.sums[mid][2] = (e.sums[mid][2] + 1) >>> 0));
    expect((await review({ ev: lie, replay, here, registered: keys })).verdict).toBe('inconclusivo');
    expect((await review({ ev: lie, replay, here, registered: keys, other: b })).verdict).toBe('nao-confirmado');
    // Inventa também o selo, com uma chave dele: a chave de dentro da prova não vale.
    const own = new Signer();
    const s = { f: lie.sums[mid][0], h: lie.sums[mid][2], c: a.seals!.ok!.c };
    lie.seals = { ...lie.seals, bad: { ...s, s: await own.sign(`sks1|1|${s.f}|${s.h}|${s.c}|-`) } };
    lie.keys = [keys[0], await own.pub];
    expect((await review({ ev: lie, replay, here, registered: keys })).verdict).toBe('inconclusivo');
    expect((await review({ ev: lie, replay, here })).verdict).toBe('inconclusivo');
    expect((await review({ ev: forge((e) => (e.seed ^= 1)), replay, here, registered: keys })).verdict).toBe('nao-confirmado');
    expect((await review({ ev: forge((e) => (e.result!.peer!.w = 1 - e.result!.w)), replay, here, registered: keys })).verdict).toBe('inconclusivo');
    // Comandos do outro trocados: a corrente assinada deixa de bater.
    expect((await review({ ev: forge((e) => (e.inputs[1][0] ^= 16)), replay, here, registered: keys })).signedTo).toBe(-1);
  });

  it('outra versão das regras ou da fase: inconclusivo, nunca culpa', async () => {
    const { a, keys } = await run(life);
    expect((await review({ ev: a, replay: replayOf(a), here: { ...here, rules: 9 }, registered: keys })).verdict).toBe('inconclusivo');
  });
});
