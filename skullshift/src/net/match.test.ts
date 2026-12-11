import { describe, expect, it } from 'vitest';
import { delayFor, MAX_DELAY, OnlineMatch, saneStart, sanePeerName } from './match';
import type { Link } from './peer';

/** Duas pontas ligadas em memória (entrega assíncrona, como a rede). */
function linkPair(latencyMs = 0): [Link, Link] {
  const subs: Array<Array<(d: string) => void>> = [[], []];
  const closers: Array<Array<() => void>> = [[], []];
  let open = true;
  const mk = (me: 0 | 1): Link => ({
    send: (d) => {
      if (open) setTimeout(() => subs[1 - me].forEach((s) => s(d)), latencyMs);
    },
    onMessage: (cb) => subs[me].push(cb),
    onClose: (cb) => closers[me].push(cb),
    close: () => {
      if (!open) return;
      open = false;
      closers.forEach((cs) => cs.forEach((c) => c()));
    },
  });
  return [mk(0), mk(1)];
}

const wait = (ms = 5) => new Promise((r) => setTimeout(r, ms));

describe('atraso de comando pela distância', () => {
  it('nunca menos que 3 quadros (aparelho lento manda comandos em rajadas) nem mais que 10', () => {
    expect(delayFor(0)).toBe(3);
    expect(delayFor(5000)).toBe(10);
  });
  it('metade da ida e volta, em quadros, mais 1 de folga', () => {
    expect(delayFor(60)).toBe(3); // 30 ms = 2 quadros + 1
    expect(delayFor(200)).toBe(7); // 100 ms = 6 quadros + 1
  });
  it('rede que oscila: conta a pior ida e volta medida', () => {
    expect(delayFor(60, 40)).toBe(4); // (60 + 40) / 2 = 50 ms = 3 quadros + 1
  });
});

describe('partida online', () => {
  it('os dois se apresentam (nome) e quem criou mede a distância', async () => {
    const [a, b] = linkPair(10);
    const host = new OnlineMatch(a, 0, 'Ana');
    const guest = new OnlineMatch(b, 1, 'Bia');
    await wait(40);
    expect(host.peerName).toBe('Bia');
    expect(guest.peerName).toBe('Ana');
    const rtt = await host.measure(3);
    expect(rtt).toBeGreaterThanOrEqual(15);
    expect(rtt).toBeLessThan(200);
    // A oscilação (pior menos melhor) fica guardada para o cálculo do atraso.
    expect(host.jitter).toBeGreaterThanOrEqual(0);
    expect(host.jitter).toBeLessThan(200);
  });

  it('quem criou começa: os dois recebem a mesma fase, semente e atraso; cada um no seu lugar', async () => {
    const [a, b] = linkPair();
    const host = new OnlineMatch(a, 0, 'Ana');
    const guest = new OnlineMatch(b, 1, 'Bia');
    const got: unknown[] = [];
    host.onStart((m) => got.push(['host', m]));
    guest.onStart((m) => got.push(['guest', m]));
    host.start(7, 4);
    await wait();
    const h = (got.find((g) => (g as unknown[])[0] === 'host') as unknown[])[1] as { seat: number; seed: number; level: number; delay: number };
    const g = (got.find((g) => (g as unknown[])[0] === 'guest') as unknown[])[1] as { seat: number; seed: number; level: number; delay: number };
    expect(h.seat).toBe(0);
    expect(g.seat).toBe(1);
    expect(g.seed).toBe(h.seed);
    expect(g.level).toBe(7);
    expect(g.delay).toBe(4);
  });

  it('quem entrou não pode começar', () => {
    const [, b] = linkPair();
    const guest = new OnlineMatch(b, 1, 'Bia');
    expect(() => guest.start(1, 4)).toThrow();
  });

  it('revanche só começa quando os dois pedem, com outra semente', async () => {
    const [a, b] = linkPair();
    const host = new OnlineMatch(a, 0, 'Ana');
    const guest = new OnlineMatch(b, 1, 'Bia');
    const seeds: number[] = [];
    host.onStart((m) => seeds.push(m.seed));
    host.start(2, 4);
    await wait();
    host.rematch();
    await wait();
    expect(seeds.length).toBe(1);
    expect(guest.peerWantsRematch).toBe(true);
    guest.rematch();
    await wait();
    expect(seeds.length).toBe(2);
    expect(seeds[1]).not.toBe(seeds[0]);
  });

  it('os pacotes do jogo vão para a sessão; as mensagens de controle não', async () => {
    const [a, b] = linkPair();
    const host = new OnlineMatch(a, 0, 'Ana');
    new OnlineMatch(b, 1, 'Bia');
    const t = host.transport();
    const seen: string[] = [];
    t.onMessage((d) => seen.push(d));
    b.send(JSON.stringify({ start: 5, inputs: [1], ack: 4, sums: [] }));
    await wait();
    expect(seen.length).toBe(1);
  });

  it('avisa quando o amigo sai (de propósito ou caindo a conexão)', async () => {
    const [a, b] = linkPair();
    const host = new OnlineMatch(a, 0, 'Ana');
    const guest = new OnlineMatch(b, 1, 'Bia');
    let left = 0;
    host.onPeerLeft(() => left++);
    guest.leave();
    await wait();
    expect(left).toBe(1);
  });
});

describe('mensagens estragadas do outro lado', () => {
  it('saneStart aceita só fase inteira, atraso no intervalo e semente numérica', () => {
    expect(saneStart({ level: 3, seed: 99, delay: 4 })).toEqual({ level: 3, seed: 99, delay: 4 });
    expect(saneStart({ level: 3, seed: -1, delay: 4 })?.seed).toBe(4294967295);
    for (const bad of [
      { level: -1, seed: 1, delay: 4 },
      { level: 1.5, seed: 1, delay: 4 },
      { level: '2', seed: 1, delay: 4 },
      { level: 2, seed: 1, delay: 0 },
      { level: 2, seed: 1, delay: MAX_DELAY + 1 },
      { level: 2, seed: 1, delay: 2.5 },
      { level: 2, seed: 'x', delay: 4 },
      { level: 2, seed: NaN, delay: 4 },
      { level: 2, delay: 4 },
    ]) expect(saneStart(bad)).toBeNull();
  });

  it('quem entrou ignora um start estragado', async () => {
    const [a, b] = linkPair();
    new OnlineMatch(a, 0, 'Ana');
    const guest = new OnlineMatch(b, 1, 'Bia');
    let n = 0;
    guest.onStart(() => n++);
    a.send(JSON.stringify({ t: 'start', level: 2, seed: 1, delay: 0 }));
    a.send(JSON.stringify({ t: 'start', level: 'x', seed: 1, delay: 4 }));
    await wait();
    expect(n).toBe(0);
  });

  it('quem criou a sala nunca recebe start do outro', async () => {
    const [a, b] = linkPair();
    const host = new OnlineMatch(a, 0, 'Ana');
    new OnlineMatch(b, 1, 'Bia');
    let n = 0;
    host.onStart(() => n++);
    b.send(JSON.stringify({ t: 'start', level: 2, seed: 1, delay: 4 }));
    await wait();
    expect(n).toBe(0);
  });

  it('JSON que não é objeto (null, número, lista) não derruba nada', async () => {
    const [a, b] = linkPair();
    const host = new OnlineMatch(a, 0, 'Ana');
    new OnlineMatch(b, 1, 'Bia');
    const seen: string[] = [];
    host.transport().onMessage((d) => seen.push(d));
    const errors: unknown[] = [];
    const onErr = (e: unknown) => errors.push(e);
    process.on('uncaughtException', onErr);
    for (const d of ['null', '7', '[1,2]', '"oi"', 'true']) b.send(d);
    await wait();
    process.off('uncaughtException', onErr);
    expect(errors).toEqual([]);
    expect(seen).toEqual([]);
  });
});

describe('nome que chega do outro lado', () => {
  it('sem quebra de linha, tabulação ou caractere invisível, e com no máximo 12 letras como os daqui', () => {
    expect(sanePeerName('Bia')).toBe('Bia');
    expect(sanePeerName('  Ana\nMaria\t ')).toBe('Ana Maria');
    expect(sanePeerName('a\u200b\u0000b')).toBe('a b');
    expect(sanePeerName('X'.repeat(40))).toHaveLength(12);
    expect(sanePeerName(undefined)).toBe('');
    expect(sanePeerName({})).toBe('');
    expect(sanePeerName(42)).toBe('');
    expect(sanePeerName('😀'.repeat(13))).toBe('😀'.repeat(12));
  });
});
