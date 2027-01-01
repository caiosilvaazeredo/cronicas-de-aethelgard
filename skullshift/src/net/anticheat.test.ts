import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import '../test/setup-node';
vi.mock('phaser', async () => await import('../test/phaser-stub'));
import { createHash } from 'node:crypto';
import { commitOf, MatchGuard, seedFrom, setRules, Signer, verifySig, sealText } from './anticheat';
import { EVIDENCE_MAX, fitEvidence, packEvidence, unpackEvidence } from './evidence';
import { sha256 } from './sha256';
import { play, type Cheat, type Lab, type Outcome } from '../test/anticheat-lab';

/** LAB_N=300 npx vitest run src/net/anticheat.test.ts: mais partidas honestas (o documento usa 300). */
const env = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {};
const N = Number(env.LAB_N ?? 6);
vi.setConfig({ testTimeout: 600000 });

beforeAll(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'performance'] });
  setRules(() => 4242);
});
afterAll(() => {
  setRules(null);
  vi.useRealTimers();
});
const kinds = (o: Outcome, seat: 0 | 1) => (o.guards[seat]?.suspicions ?? []).map((s) => `${s.hard ? '!' : ''}${s.kind}`);
const hard = (o: Outcome, seat: 0 | 1) => (o.guards[seat]?.suspicions ?? []).filter((s) => s.hard);

describe('peças', () => {
  it('sha256 igual ao do Node, em vários tamanhos', () => {
    for (const n of [0, 1, 55, 56, 63, 64, 65, 200, 1000]) {
      const t = 'ç'.repeat(n);
      expect(sha256(t)).toBe(createHash('sha256').update(t).digest('hex'));
    }
  });
  it('assinatura: confere a certa; recusa texto, assento ou chave trocados', async () => {
    const a = new Signer();
    const b = new Signer();
    const x = { f: 30, h: 5, c: 'aa' };
    const s = await a.sign(sealText(0, x));
    expect(await verifySig(await a.pub, sealText(0, x), s)).toBe(true);
    expect(await verifySig(await a.pub, sealText(1, x), s)).toBe(false);
    expect(await verifySig(await a.pub, sealText(0, { ...x, h: 6 }), s)).toBe(false);
    expect(await verifySig(await b.pub, sealText(0, x), s)).toBe(false);
    expect(await verifySig('lixo', sealText(0, x), s)).toBe(false);
  });
});

const honest: Record<string, Lab> = {
  'rede boa': {},
  'atraso 150 ms ± 40, perda 5%': { net: { lag: 150, jit: 40, loss: 0.05 } },
  'perda 20%': { net: { lag: 60, jit: 30, loss: 0.2 } },
  'aparelho lento (20 quadros por segundo)': { devs: [{}, { tick: 50 }], net: { lag: 50 } },
  'aparelho muito lento (5 quadros por segundo)': { devs: [{}, { tick: 200 }], net: { lag: 50 } },
  'aba em segundo plano 6 s, duas vezes': { devs: [{}, { hidden: [[4000, 6000], [14000, 6000]] }], net: { lag: 40, loss: 0.02 } },
  'giro de tela e engasgos': { devs: [{ hitch: [[3000, 700], [9000, 400]] }, { tick: 1000 / 120, hitch: [[5000, 1200]] }], net: { lag: 60, jit: 30, loss: 0.02 } },
  'tudo junto': { devs: [{ tick: 33, hitch: [[6000, 800]] }, { tick: 25, hidden: [[8000, 3000]] }], net: { lag: 120, jit: 60, loss: 0.08 } },
};

describe('partidas honestas: nenhuma prova forte', () => {
  const rows: string[] = [];
  for (const [name, lab] of Object.entries(honest))
    it(name, async () => {
      let bad = 0;
      let soft = 0;
      let ok = 0;
      let frames = 0;
      const softKinds = new Set<string>();
      for (let i = 0; i < N; i++) {
        const o = await play({ ...lab, seed: i + 1, secs: lab.devs?.some((d) => (d.tick ?? 0) >= 200) ? 300 : 90, replayAfterEnd: i % 2 === 0 });
        expect(o.started).toEqual([true, true]);
        frames += o.frames;
        for (const s of [0, 1] as const) {
          if (hard(o, s).length) bad++;
          const w = o.guards[s]!.suspicions.filter((x) => !x.hard);
          if (w.length) soft++;
          w.forEach((x) => softKinds.add(`${x.kind}:${x.note ?? ''}`));
        }
        if (o.guards.every((g) => g!.confirmed === 'ok')) ok++;
        expect(o.guards.some((g) => g!.confirmed === 'no')).toBe(false);
      }
      rows.push(`${name} | ${N} partidas | ${frames} quadros | provas falsas ${bad} | sinais ${soft}/${2 * N} ${[...softKinds].join(', ')} | resultado confirmado ${ok}`);
      expect(bad).toBe(0);
      expect(ok).toBeGreaterThanOrEqual(N * 0.9);
    });
  afterAll(() => console.log(rows.join('\n')));
});

const swap = (f: (m: Record<string, unknown>) => unknown) => (d: string) => {
  const r = f(JSON.parse(d));
  return r === null ? null : r === undefined ? d : typeof r === 'string' ? r : JSON.stringify(r);
};
const attacks: Record<string, { cheat: Cheat; want: 'hard' | 'soft' | 'refused' | 'none'; kind?: string; needs?: boolean }> = {
  'vida infinita': { needs: true, want: 'hard', kind: 'desync', cheat: { sim: (s, b) => (s.hp[1] < b.hp[1] ? ((s.hp[1] = b.hp[1]), (s.won = b.won), true) : false) } },
  'dano alterado': { needs: true, want: 'hard', kind: 'desync', cheat: { sim: (s, b) => (s.hp[0] < b.hp[0] && s.hp[0] > 1 ? ((s.hp[0] = 1), true) : false) } },
  'sem recarga (estado escondido)': { want: 'hard', kind: 'desync', cheat: { sim: (s) => (s.cool[1] > 0 ? ((s.cool[1] = 0), true) : false) } },
  velocidade: { want: 'hard', kind: 'desync', cheat: { sim: (s, b) => (s.f > 200 && s.x[1] !== b.x[1] ? ((s.x[1] += (s.x[1] - b.x[1]) * 0.5), true) : false) } },
  'comando trocado no reenvio': {
    want: 'hard',
    kind: 'rewrite',
    cheat: {
      wire: (d, l) => {
        const m = JSON.parse(d) as { t?: string; inputs?: number[] };
        if (m.t || !m.inputs || m.inputs.length < 3 || l.frame < 200 || l.frame % 7) return d;
        l.note();
        m.inputs[0] ^= 1 << 5;
        return JSON.stringify(m);
      },
    },
  },
  'aplica um comando e manda outro': {
    want: 'hard',
    kind: 'rewrite',
    cheat: {
      session: (net, note) => {
        const adv = net.lock.advance.bind(net.lock);
        net.lock.advance = () => {
          const r = adv();
          if (net.lock.frame > 200) (r[1] = 0), note();
          return r;
        };
      },
    },
  },
  'resultado forjado (diz que venceu no fim)': { want: 'hard', kind: 'result', cheat: { wire: swap((m) => (m.t === 'result' ? { ...m, w: 1 - (m.w as number) } : undefined)) } },
  'resultado forjado (anuncia um fim no meio)': {
    want: 'hard',
    kind: 'result',
    cheat: {
      tick: (m, net, _s, note) => {
        if (net.lock.frame < 300 || (m as unknown as { forged?: boolean }).forged) return;
        (m as unknown as { forged: boolean }).forged = true;
        note();
        (m as unknown as { send(x: unknown): void }).send({ t: 'result', m: net.match.seed, f: net.lock.frame, w: 1, h: 1, c: 'x' });
      },
    },
  },
  'semente escolhida (mostra outro número)': { want: 'refused', cheat: { seat: 0, wire: swap((m) => (m.t === 'seed' ? { ...m, n: '0'.repeat(32) } : undefined)) } },
  'semente escolhida (sem compromisso)': { want: 'refused', cheat: { seat: 0, wire: swap((m) => (m.t === 'start' ? { ...m, c: undefined } : undefined)) } },
  'semente escolhida (não gostou, tenta de novo)': {
    want: 'refused',
    cheat: {
      seat: 0,
      wire: swap((m) => (m.t === 'seed' ? { t: 'start', level: 1, seed: 9, delay: 5, c: commitOf('1'.repeat(32)) } : undefined)),
    },
  },
  'regras diferentes': { want: 'refused', cheat: { wire: swap((m) => (m.t === 'hello' ? { ...m, rules: 1 } : undefined)) } },
  'diz ser um jogo antigo (sem regras)': { want: 'refused', cheat: { seat: 0, wire: swap((m) => (m.t === 'hello' ? { t: 'hello', name: 'x', v: 4 } : undefined)) } },
  'câmera lenta (metade da velocidade)': { want: 'soft', kind: 'pace', cheat: { clock: 0.5 } },
  'espera ver o comando do outro': {
    want: 'soft',
    kind: 'pace',
    cheat: {
      session: (net) => {
        const l = net.lock as unknown as { localNext: number; remote: Map<number, number>; canPush(): boolean };
        const can = l.canPush.bind(l);
        l.canPush = () => can() && l.remote.has(l.localNext);
      },
    },
  },
  'mensagens malformadas': {
    want: 'soft',
    kind: 'protocol',
    cheat: {
      tick: (m, net) => {
        const raw = (d: string) => (m as unknown as { link: { send(d: string): void } }).link.send(d);
        const k = net.lock.frame % 6;
        raw(k === 0 ? '{' : k === 1 ? 'null' : k === 2 ? 'x'.repeat(9000) : k === 3 ? '{"t":"xyz"}' : k === 4 ? '{"t":"seal","f":-1}' : JSON.stringify({ m: net.match.seed, start: 1e9, inputs: [1], ack: 1e9, sums: 'a' }));
      },
    },
  },
  'sai ao perder': { needs: true, want: 'soft', kind: 'quit', cheat: { tick: (m, _n, s, note) => void (s.hp[1] <= 1 && s.won < 0 && (note(), m.leave())) } },
  'vida infinita, copiando os resumos do honesto': {
    want: 'none',
    cheat: {
      sim: (s, b) => (s.hp[1] < b.hp[1] ? ((s.hp[1] = b.hp[1]), (s.won = b.won), true) : false),
      // Não manda resumo, selo nem resultado: é o mesmo que copiar os do outro.
      wire: swap((m) => (m.t === 'seal' || m.t === 'result' ? null : m.t ? undefined : { ...m, sums: [] })),
    },
  },
};

describe('clientes trapaceiros', () => {
  const rows: string[] = [];
  for (const [name, a] of Object.entries(attacks))
    it(name, async () => {
      let runs = 0;
      const late: number[] = [];
      let hit = 0;
      for (let i = 0; i < Math.min(N, 20); i++) {
        const o = await play({ seed: 100 + i, secs: 150, net: { lag: 60, jit: 20, loss: 0.03 }, cheat: a.cheat });
        const me = (1 - (a.cheat.seat ?? 1)) as 0 | 1;
        // A ocasião não apareceu nesta partida (ele ganhou sem precisar): não conta para nenhum lado.
        if (o.cheatAt < 0 && a.needs) continue;
        runs++;
        if (a.want === 'refused') hit += o.started[me] ? 0 : 1;
        else if (a.want === 'hard') {
          // Um cliente que nunca chegou a tirar vantagem nesta partida não conta contra a vigia.
          const s = hard(o, me);
          // 'rewrite' ou 'desync': o que chegar primeiro (o resumo do pacote ou o selo).
          if (s.some((x) => x.kind === a.kind || (a.kind === 'rewrite' && x.kind === 'desync'))) hit++;
          if (o.cheatAt >= 0 && o.voidAt >= 0) late.push(o.voidAt - o.cheatAt);
        } else if (a.want === 'soft') hit += kinds(o, me).includes(a.kind!) && !hard(o, me).length ? 1 : 0;
        else hit += hard(o, me).length ? 0 : 1;
      }
      late.sort((x, y) => x - y);
      rows.push(`${name} | ${a.want} | ${hit}/${runs} | quadros: mediana ${late[late.length >> 1] ?? '-'}, pior ${late[late.length - 1] ?? '-'}`);
      expect(runs).toBeGreaterThan(0);
      expect(hit).toBe(runs);
    });
  afterAll(() => console.log(rows.join('\n')));
});

describe('várias partidas na mesma sala', () => {
  it('selo e resultado atrasados da partida anterior não contam nesta (revanche, PRÓXIMA FASE)', () => {
    const g = new MatchGuard({ seat: 0, build: 'x', proto: 5, mode: 'coop', level: 'coop_2', seed: 2, setup: { delay: 4, loadouts: [[], []] } });
    g.receive({ t: 'seal', m: 1, f: 30, h: 9, c: 'velho' });
    g.receive({ t: 'result', m: 1, f: 20, w: 0, h: 9, c: 'velho' });
    for (let f = 0; f <= 60; f++) {
      g.step(f, 0, 0);
      if (f % 30 === 0) g.sum(f, 7);
    }
    expect(g.suspicions).toEqual([]);
    // Com a marca desta partida, conta.
    g.receive({ t: 'seal', m: 2, f: 60, h: 9, c: 'outro' });
    expect(g.voided?.kind).toBe('rewrite');
  });
});

describe('semente combinada (AC-09)', () => {
  it('a semente sai dos números dos dois, igual nos dois, e a prova mostra a conta', async () => {
    const o = await play({ seed: 3, secs: 20 });
    expect(o.starts[0]!.seed).toBe(o.starts[1]!.seed);
    const e = o.guards[0]!.evidence();
    expect(e.seed).toBe(seedFrom(e.nonces![0], e.nonces![1]));
    expect(o.guards[1]!.evidence().nonces).toEqual(e.nonces);
  });
});

describe('a prova (MatchEvidence)', () => {
  it('os dois lados guardam os mesmos comandos; vai e volta em texto; tem os selos do outro', async () => {
    const o = await play({ seed: 5, secs: 60, net: { lag: 60, loss: 0.05 } });
    const [a, b] = o.guards.map((g) => g!.evidence());
    expect(b.inputs).toEqual(a.inputs);
    expect(a.frames).toBeGreaterThan(100);
    expect(a.seals?.ok).toBeTruthy();
    expect(a.seals?.end?.w).toBe(a.result?.w);
    expect(a.keys).toEqual(b.keys);
    expect(unpackEvidence(packEvidence(a))).toEqual(a);
    expect(JSON.stringify(a)).not.toMatch(/Ana|Bia/);
  });
  it('partida longa: cabe no limite, cortada no fim, e continua válida', () => {
    const runs = () => Array.from({ length: 40000 }, (_, i) => (i % 2 ? 1 + (i % 3) : i & 0xffff));
    const r = runs();
    const frames = r.reduce((n, v, i) => n + (i % 2 ? v : 0), 0);
    const ev = { v: 1 as const, build: 'x', proto: 5, mode: 'versus' as const, level: 'a', seed: 1, me: 0 as const, setup: { delay: 4, loadouts: [[], []] }, frames, inputs: [r, runs()] as [number[], number[]], sums: [] as Array<[number, number, number]>, suspicions: [] };
    for (let f = 0; f < frames; f += 30) ev.sums.push([f, 4000000000, 4000000000]);
    const cut = fitEvidence(ev);
    expect(JSON.stringify(cut).length).toBeLessThanOrEqual(EVIDENCE_MAX);
    expect(cut.cut).toBe(cut.frames);
    expect(unpackEvidence(JSON.stringify(cut))).toEqual(cut);
  });
  it('prova estragada ou escrita à mão fora do formato: null', async () => {
    const o = await play({ seed: 6, secs: 15 });
    const good = o.guards[0]!.evidence();
    for (const bad of [{ frames: 5 }, { inputs: [[1, 2]] }, { me: 2 }, { seed: -1 }, { sums: [[30, 1, 1], [0, 1, 1]] }, { suspicions: [{ kind: 'x', frame: 1, hard: true }] }, { level: 'a'.repeat(99) }, { setup: null }, { nonces: ['a'] }])
      expect(unpackEvidence(JSON.stringify({ ...good, ...bad }))).toBeNull();
    expect(unpackEvidence('{')).toBeNull();
    expect(unpackEvidence('null')).toBeNull();
  });
});
