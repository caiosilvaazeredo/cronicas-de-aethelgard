import { describe, expect, it } from 'vitest';
import { Lockstep, type Packet } from './lockstep';
import { SeededRng } from './rng';

/** Rede falsa: entrega cada pacote depois de 'lat' ticks; pode perder, duplicar e embaralhar. */
class FakeNet {
  private q: Array<{ at: number; to: 0 | 1; p: Packet }> = [];
  now = 0;
  private r: SeededRng;
  constructor(
    private lat: number,
    private opts: { loss?: number; dup?: number; jitter?: number; seed?: number } = {},
  ) {
    this.r = new SeededRng(opts.seed ?? 1);
  }
  send(to: 0 | 1, p: Packet): void {
    if (this.r.next() < (this.opts.loss ?? 0)) return;
    const copies = this.r.next() < (this.opts.dup ?? 0) ? 2 : 1;
    for (let i = 0; i < copies; i++) {
      const j = Math.floor(this.r.next() * ((this.opts.jitter ?? 0) + 1));
      this.q.push({ at: this.now + this.lat + j, to, p: JSON.parse(JSON.stringify(p)) });
    }
  }
  deliver(peers: Lockstep[]): void {
    const due = this.q.filter((m) => m.at <= this.now);
    this.q = this.q.filter((m) => m.at > this.now);
    for (const m of due) peers[m.to].receive(m.p);
  }
}

/** Joga 'ticks' quadros com os dois motores; o jogador i aperta script(i, n) no n-ésimo comando que manda. */
function play(net: FakeNet, ticks: number, delay = 3, script = (i: number, n: number) => (i + 1) * 1000 + n) {
  const sent: number[][] = [[], []];
  const sim: Array<Array<[number, number]>> = [[], []];
  const peers: Lockstep[] = [];
  for (const i of [0, 1] as const) peers.push(new Lockstep({ delay, local: i, send: (p) => net.send(i === 0 ? 1 : 0, p) }));
  for (let t = 0; t < ticks; t++) {
    net.now = t;
    net.deliver(peers);
    peers.forEach((l, i) => {
      const bits = script(i, sent[i].length) & 0xffff;
      if (l.pushLocal(bits)) sent[i].push(bits);
      while (l.canAdvance()) sim[i].push(l.advance());
      l.flush();
    });
  }
  return { sent, sim, peers };
}

describe('Lockstep', () => {
  it('os primeiros quadros (o atraso) começam vazios para os dois', () => {
    const { sim } = play(new FakeNet(1), 3, 3);
    expect(sim[0].slice(0, 3)).toEqual([[0, 0], [0, 0], [0, 0]]);
  });

  it('os dois computadores simulam exatamente os mesmos comandos, quadro a quadro', () => {
    const { sim } = play(new FakeNet(2), 200, 4);
    const n = Math.min(sim[0].length, sim[1].length);
    expect(n).toBeGreaterThan(150);
    expect(sim[0].slice(0, n)).toEqual(sim[1].slice(0, n));
  });

  it('o comando de cada jogador entra no quadro certo (n-ésimo comando no quadro atraso+n)', () => {
    const delay = 3;
    const { sim, sent } = play(new FakeNet(1), 100, delay);
    for (let f = delay; f < sim[0].length; f++) {
      expect(sim[0][f][0]).toBe(sent[0][f - delay]);
      expect(sim[0][f][1]).toBe(sent[1][f - delay]);
    }
  });

  it('com atraso de rede menor que o atraso de comando, ninguém espera', () => {
    const { sim } = play(new FakeNet(1), 120, 4);
    expect(sim[0].length).toBeGreaterThanOrEqual(118);
  });

  it('espera (não inventa) quando o comando do outro não chegou', () => {
    const net = new FakeNet(1000); // nada chega
    const { sim } = play(net, 50, 3);
    expect(sim[0].length).toBe(3); // só os quadros vazios do início
  });

  it('não fica adiantado mais que o atraso: para de aceitar comandos locais', () => {
    // Parado no quadro 3 (o primeiro com comandos): aceita o do quadro 3 e os dos 3 seguintes (atraso + 1).
    const { peers, sent } = play(new FakeNet(1000), 50, 3);
    expect(peers[0].frame).toBe(3);
    expect(sent[0].length).toBe(3 + 1);
    expect(peers[0].pushLocal(1)).toBe(false);
  });

  it('aguenta perda, duplicação e troca de ordem dos pacotes (cada pacote repete os comandos não confirmados)', () => {
    const { sim } = play(new FakeNet(2, { loss: 0.3, dup: 0.2, jitter: 3, seed: 9 }), 600, 5);
    const n = Math.min(sim[0].length, sim[1].length);
    expect(n).toBeGreaterThan(300);
    expect(sim[0].slice(0, n)).toEqual(sim[1].slice(0, n));
  });

  it('o pacote não cresce sem limite: os comandos confirmados saem dele', () => {
    const net = new FakeNet(1);
    const sizes: number[] = [];
    const a = new Lockstep({ delay: 3, local: 0, send: (p) => (sizes.push(p.inputs.length), net.send(1, p)) });
    const b = new Lockstep({ delay: 3, local: 1, send: (p) => net.send(0, p) });
    for (let t = 0; t < 300; t++) {
      net.now = t;
      net.deliver([a, b]);
      for (const l of [a, b]) {
        l.pushLocal(5);
        while (l.canAdvance()) l.advance();
        l.flush();
      }
    }
    expect(Math.max(...sizes.slice(50))).toBeLessThanOrEqual(8);
  });

  it('avisa divergência quando o resumo do mesmo quadro é diferente nos dois', () => {
    const net = new FakeNet(1);
    const bad: number[] = [];
    const a = new Lockstep({ delay: 2, local: 0, send: (p) => net.send(1, p), onDesync: (f) => bad.push(f) });
    const b = new Lockstep({ delay: 2, local: 1, send: (p) => net.send(0, p) });
    for (let t = 0; t < 60; t++) {
      net.now = t;
      net.deliver([a, b]);
      for (const l of [a, b]) {
        l.pushLocal(0);
        while (l.canAdvance()) {
          const f = l.frame;
          l.advance();
          if (f % 10 === 0) l.checksum(f, l === a && f === 20 ? 111 : 222);
        }
        l.flush();
      }
    }
    expect(bad).toEqual([20]);
  });

  it('resumos iguais não disparam aviso', () => {
    const net = new FakeNet(2, { loss: 0.2, seed: 3 });
    const bad: number[] = [];
    const peers = ([0, 1] as const).map((i) => new Lockstep({ delay: 3, local: i, send: (p) => net.send(i ? 0 : 1, p), onDesync: (f) => bad.push(f) }));
    for (let t = 0; t < 300; t++) {
      net.now = t;
      net.deliver(peers);
      for (const l of peers) {
        l.pushLocal(t & 3);
        while (l.canAdvance()) {
          const f = l.frame;
          const [x, y] = l.advance();
          if (f % 15 === 0) l.checksum(f, f * 31 + x + y);
        }
        l.flush();
      }
    }
    expect(bad).toEqual([]);
  });
});

describe('Lockstep.canPush', () => {
  it('diz se dá para mandar comando agora (para não ler o controle e perder o aperto)', () => {
    const l = new Lockstep({ delay: 2, local: 0, send: () => {} });
    expect(l.canPush()).toBe(true);
    l.pushLocal(1);
    while (l.canAdvance()) l.advance();
    l.pushLocal(1);
    l.pushLocal(1);
    expect(l.canPush()).toBe(false);
    expect(l.pushLocal(1)).toBe(false);
  });
});

describe('ritmo combinado (quem está à frente desacelera)', () => {
  const pair = () => {
    const box: Packet[][] = [[], []];
    const a = new Lockstep({ delay: 2, local: 0, send: (p) => box[1].push(p) });
    const b = new Lockstep({ delay: 2, local: 1, send: (p) => box[0].push(p) });
    const deliver = () => {
      box[0].splice(0).forEach((p) => a.receive(p));
      box[1].splice(0).forEach((p) => b.receive(p));
    };
    return { a, b, deliver };
  };
  const step = (l: Lockstep) => {
    if (l.canPush()) l.pushLocal(0);
    if (l.canAdvance()) l.advance();
  };

  it('o pacote leva o quadro atual e a vantagem de quem mandou', () => {
    const { a, b, deliver } = pair();
    for (let i = 0; i < 2; i++) step(a);
    a.flush();
    b.flush();
    deliver();
    expect(b.peerFrame).toBe(2);
    expect(a.peerFrame).toBe(0);
    expect(a.advantage).toBe(2); // estou 2 quadros à frente do que o outro contou
  });

  it('desvio: metade da diferença entre as duas vantagens (a latência some na conta)', () => {
    const { a, b, deliver } = pair();
    for (let i = 0; i < 2; i++) step(a);
    a.flush();
    b.flush();
    deliver();
    a.flush();
    b.flush();
    deliver();
    // a vê a sua vantagem 2; b vê -2: a está 2 quadros adiantado.
    expect(a.drift).toBeCloseTo(2);
    expect(b.drift).toBeCloseTo(-2);
  });

  it('sem notícia do outro ainda: desvio zero', () => {
    const { a } = pair();
    expect(a.drift).toBe(0);
  });
});

describe('pacotes estragados do outro lado', () => {
  const pair = () => {
    const out: Packet[][] = [[], []];
    const a = new Lockstep({ delay: 3, local: 0, send: (p) => out[1].push(p) });
    const b = new Lockstep({ delay: 3, local: 1, send: (p) => out[0].push(p) });
    return { a, b, out };
  };

  it('confirmação absurda não trava o jogo nem faz parar de mandar comandos', () => {
    const { a, out } = pair();
    const t0 = Date.now();
    a.receive({ start: 3, inputs: [], ack: 1e12, sums: [] });
    expect(Date.now() - t0).toBeLessThan(200);
    a.pushLocal(7);
    a.flush();
    expect(out[1].at(-1)!.inputs).toEqual([7]);
  });

  it('comandos muito à frente ou fora do formato são ignorados', () => {
    const { a } = pair();
    const bad: unknown[] = [
      null,
      { start: 1e9, inputs: [1], ack: 0, sums: [] },
      { start: 3, inputs: new Array(10000).fill(1), ack: 0, sums: [] },
      { start: 3, inputs: ['x'], ack: 0, sums: [] },
      { start: -5, inputs: [1], ack: 0, sums: [] },
      { start: 3, inputs: [1], ack: 0, sums: 'x' },
      { start: 3.5, inputs: [1], ack: 0, sums: [] },
      { start: 3, inputs: [1], ack: NaN, sums: [] },
    ];
    for (const p of bad) expect(() => a.receive(p as Packet)).not.toThrow();
    // Nada disso virou comando do outro: o quadro 3 continua esperando.
    for (let i = 0; i < 3; i++) a.advance();
    a.pushLocal(1);
    expect(a.canAdvance()).toBe(false);
  });

  it('quadro e resumos absurdos não estragam o ritmo nem a comparação', () => {
    const { a } = pair();
    a.receive({ start: 3, inputs: [], ack: 2, sums: [[1e15, 5], ['x', 1] as unknown as [number, number]], f: 1e15, adv: 1e15 });
    expect(a.peerFrame).toBe(-1);
    expect(a.drift).toBe(0);
  });

  it('depois do lixo, um pacote bom ainda funciona', () => {
    const { a, b, out } = pair();
    a.receive({ start: 1e9, inputs: [1], ack: 1e12, sums: [] } as Packet);
    for (let i = 0; i < 3; i++) (a.advance(), b.advance());
    b.pushLocal(42);
    b.flush();
    for (const p of out[0]) a.receive(p);
    a.pushLocal(1);
    expect(a.advance()).toEqual([1, 42]);
  });

  it('bits a mais num comando de fora não chegam ao jogo (só os 16 bits do controle)', () => {
    const { a, b, out } = pair();
    for (let i = 0; i < 3; i++) (a.advance(), b.advance());
    b.pushLocal(42);
    b.flush();
    for (const p of out[0]) a.receive({ ...p, inputs: p.inputs.map((x) => x | 0x7fff0000) });
    a.pushLocal(1);
    expect(a.advance()).toEqual([1, 42]);
  });
});

describe('vantagem que chega do outro (V9)', () => {
  it('|adv| acima de 2·atraso + 4 é ignorado (não faz este lado pausar)', () => {
    const l = new Lockstep({ delay: 3, local: 0, send: () => {} });
    for (let i = 0; i < 6; i++) l.pushLocal(0);
    l.receive({ start: 0, inputs: [0, 0, 0, 0, 0, 0], ack: -1, sums: [], f: 0, adv: -40 });
    expect(l.drift).toBe(0);
    l.receive({ start: 0, inputs: [], ack: -1, sums: [], f: 0, adv: -10 });
    expect(l.drift).toBe(5);
  });
});
