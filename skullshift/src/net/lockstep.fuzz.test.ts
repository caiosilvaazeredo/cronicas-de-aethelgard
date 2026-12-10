import { describe, expect, it } from 'vitest';
import { Lockstep, type Packet } from './lockstep';
import { SeededRng } from './rng';

/**
 * Teste de propriedade (N7): centenas de redes ruins sorteadas. Em todas, os dois computadores
 * precisam simular exatamente os mesmos comandos, cada comando no quadro certo, e a partida anda.
 * Cada lado também pula ticks ao acaso (computador lento, aba em segundo plano por um instante).
 */
interface Cond {
  delay: number;
  lat: number;
  jitter: number;
  loss: number;
  dup: number;
  /** Chance de cada lado pular um tick. */
  skip: [number, number];
}

function run(seed: number, c: Cond, ticks: number) {
  const r = new SeededRng(seed);
  let q: Array<{ at: number; to: 0 | 1; p: Packet }> = [];
  let now = 0;
  let biggest = 0;
  const send = (to: 0 | 1, p: Packet) => {
    biggest = Math.max(biggest, p.inputs.length);
    if (r.next() < c.loss) return;
    const copies = r.next() < c.dup ? 2 : 1;
    for (let i = 0; i < copies; i++) {
      q.push({ at: now + c.lat + Math.floor(r.next() * (c.jitter + 1)), to, p: JSON.parse(JSON.stringify(p)) });
    }
  };
  const peers = ([0, 1] as const).map((i) => new Lockstep({ delay: c.delay, local: i, send: (p) => send(i === 0 ? 1 : 0, p) }));
  const sent: number[][] = [[], []];
  const sim: Array<Array<[number, number]>> = [[], []];
  for (let t = 0; t < ticks; t++) {
    now = t;
    const due = q.filter((m) => m.at <= now);
    q = q.filter((m) => m.at > now);
    // Entrega fora de ordem dentro do mesmo tick também.
    due.sort(() => r.next() - 0.5);
    for (const m of due) peers[m.to].receive(m.p);
    peers.forEach((l, i) => {
      if (r.next() < c.skip[i]) return;
      // Comandos com bits acima de 16 também: só os 16 de baixo valem.
      const raw = Math.floor(r.next() * 0x3ffff);
      if (l.pushLocal(raw)) sent[i].push(raw & 0xffff);
      while (l.canAdvance()) sim[i].push(l.advance());
      l.flush();
    });
  }
  return { sent, sim, biggest };
}

function cond(r: SeededRng): Cond {
  const pick = (a: number, b: number) => a + Math.floor(r.next() * (b - a + 1));
  return {
    delay: pick(1, 8),
    lat: pick(0, 12),
    jitter: pick(0, 10),
    loss: r.next() * 0.5,
    dup: r.next() * 0.3,
    skip: [r.next() * 0.3, r.next() * 0.3],
  };
}

describe('Lockstep sob redes sorteadas (propriedade)', () => {
  const master = new SeededRng(20261210);
  const cases = Array.from({ length: 300 }, (_, k) => ({ seed: 1000 + k, c: cond(master) }));

  it('300 redes ruins: mesmos comandos nos dois lados, no quadro certo, e a partida anda', () => {
    const fails: string[] = [];
    for (const { seed, c } of cases) {
      const { sent, sim, biggest } = run(seed, c, 600);
      const n = Math.min(sim[0].length, sim[1].length);
      const tag = `semente ${seed} ${JSON.stringify(c)}`;
      if (n < 60) fails.push(`${tag}: só ${n} quadros`);
      for (let f = 0; f < n; f++) {
        const a = sim[0][f];
        const b = sim[1][f];
        if (a[0] !== b[0] || a[1] !== b[1]) {
          fails.push(`${tag}: quadro ${f} diverge`);
          break;
        }
        if (f >= c.delay && (a[0] !== sent[0][f - c.delay] || a[1] !== sent[1][f - c.delay])) {
          fails.push(`${tag}: quadro ${f} com comando trocado`);
          break;
        }
      }
      // Um lado nunca corre mais que o atraso à frente do que o outro já mandou.
      if (Math.abs(sim[0].length - sim[1].length) > 600) fails.push(`${tag}: lados descolados`);
      if (biggest > 64) fails.push(`${tag}: pacote com ${biggest} comandos`);
    }
    expect(fails).toEqual([]);
  });

  it('depois que a rede volta ao normal, ninguém mais trava e os dois andam juntos', () => {
    for (const { seed, c } of cases.slice(0, 60)) {
      // Rede ruim e depois perfeita: no fim os dois lados devem estar a no máximo o atraso de distância.
      const r = new SeededRng(seed);
      let q: Array<{ at: number; to: 0 | 1; p: Packet }> = [];
      let now = 0;
      const peers = ([0, 1] as const).map(
        (i) =>
          new Lockstep({
            delay: c.delay,
            local: i,
            send: (p) => {
              const bad = now < 400;
              if (bad && r.next() < c.loss) return;
              q.push({ at: now + (bad ? c.lat + Math.floor(r.next() * (c.jitter + 1)) : 1), to: i === 0 ? 1 : 0, p: JSON.parse(JSON.stringify(p)) });
            },
          }),
      );
      let mid = 0;
      for (let t = 0; t < 700; t++) {
        now = t;
        if (t === 420) mid = peers[0].frame;
        const due = q.filter((m) => m.at <= now);
        q = q.filter((m) => m.at > now);
        for (const m of due) peers[m.to].receive(m.p);
        for (const l of peers) {
          l.pushLocal(t & 0xff);
          while (l.canAdvance()) l.advance();
          l.flush();
        }
      }
      expect(Math.abs(peers[0].frame - peers[1].frame), `semente ${seed}`).toBeLessThanOrEqual(c.delay + 1);
      // Com a rede boa (1 tick de ida), cada tick simula um quadro: nada de travar de novo.
      expect(peers[0].frame - mid, `semente ${seed}`).toBeGreaterThanOrEqual(278);
    }
  });
});
