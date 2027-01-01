import { describe, expect, it, vi } from 'vitest';
// game/names.ts traduz o nome padrão (i18n puxa o Phaser): no Node, o Phaser de mentira.
vi.mock('phaser', async () => await import('../test/phaser-stub'));
import { NetSession, type Off } from './session';
import { delayFor, LEVEL_MISMATCH, MAX_DELAY, nextCoopLevel, OnlineMatch, pingBand, rttStats, saneCoopDone, saneMode, saneRoom, saneStart, type RoomChoice, sanePeerName, type StartedMatch } from './match';
import type { Link } from './peer';

/**
 * Duas pontas ligadas em memória (entrega assíncrona, como a rede). 'loseGame' perde as primeiras
 * mensagens de quem criou no canal do jogo (sem retransmissão); o de controle ('ctrl') nunca perde.
 */
function linkPair(latencyMs = 0, o: { loseGame?: number; ctrl?: boolean } = {}): [Link, Link] {
  const subs: Array<Array<(d: string) => void>> = [[], []];
  const closers: Array<Array<() => void>> = [[], []];
  let open = true;
  let lose = o.loseGame ?? 0;
  const deliver = (me: 0 | 1, d: string) => {
    if (open) setTimeout(() => subs[1 - me].forEach((s) => s(d)), latencyMs);
  };
  const mk = (me: 0 | 1): Link => ({
    send: (d) => {
      if (me === 0 && lose > 0) return void lose--;
      deliver(me, d);
    },
    ...(o.ctrl ? { sendCtrl: (d: string) => deliver(me, d) } : {}),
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
// A medida da distância espera até 1 s por resposta: com a máquina carregada (testes em paralelo), uma
// revanche pode levar alguns segundos.
vi.setConfig({ testTimeout: 40000 });
/**
 * Espera até `ok()` (a revanche mede a distância de novo antes do 'start': leva algumas idas e voltas). O prazo é
 * de relógio (B10): contar voltas de 5 ms esticava a espera muito além do prazo do teste com a máquina carregada.
 */
async function until(ok: () => boolean, ms = 25000): Promise<void> {
  const end = performance.now() + ms;
  while (!ok() && performance.now() < end) await wait(5);
}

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
    await until(() => seeds.length === 2);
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

describe('medida da distância sem pico', () => {
  it('mediana e, como oscilação, o segundo pior menos a mediana', () => {
    const s = rttStats([40, 42, 41, 1000, 43]);
    expect(s.rtt).toBe(42);
    expect(s.jitter).toBe(1);
    expect(delayFor(s.rtt, s.jitter)).toBe(3);
  });
  it('sem nenhuma resposta: conta como rede ruim', () => {
    expect(rttStats([])).toEqual({ rtt: 1000, jitter: 0 });
  });
});

describe('canal de controle confiável', () => {
  it('perder a 1ª mensagem do canal do jogo não impede começar nem a revanche', async () => {
    const [a, b] = linkPair(0, { loseGame: 1, ctrl: true });
    const host = new OnlineMatch(a, 0, 'Ana');
    const guest = new OnlineMatch(b, 1, 'Bia');
    let starts = 0;
    guest.onStart(() => starts++);
    host.start(2, 4);
    await wait();
    expect(starts).toBe(1);
    host.rematch();
    guest.rematch();
    await until(() => starts === 2);
    expect(starts).toBe(2);
    expect(guest.peerName).toBe('Ana');
  });

  it('sem o canal de controle, a mesma perda travaria o começo (por isso ele existe)', async () => {
    const [a, b] = linkPair(0, { loseGame: 2 });
    const host = new OnlineMatch(a, 0, 'Ana');
    const guest = new OnlineMatch(b, 1, 'Bia');
    let starts = 0;
    guest.onStart(() => starts++);
    host.start(2, 4);
    await wait();
    expect(starts).toBe(0);
  });

  it('um segundo hello não troca o nome', async () => {
    const [a, b] = linkPair(0, { ctrl: true });
    new OnlineMatch(a, 0, 'Ana');
    const guest = new OnlineMatch(b, 1, 'Bia');
    await wait();
    a.send(JSON.stringify({ t: 'hello', name: 'Outro' }));
    await wait();
    expect(guest.peerName).toBe('Ana');
  });

  it('pacote de 5 KB é ignorado antes de ser lido', async () => {
    const [a, b] = linkPair(0, { ctrl: true });
    const host = new OnlineMatch(a, 0, 'Ana');
    new OnlineMatch(b, 1, 'Bia');
    const seen: string[] = [];
    host.transport().onMessage((d) => seen.push(d));
    b.send(JSON.stringify({ start: 5, inputs: [1], ack: 4, sums: [], pad: 'x'.repeat(5000) }));
    b.send(JSON.stringify({ start: 5, inputs: [1], ack: 4, sums: [] }));
    await wait();
    expect(seen.length).toBe(1);
  });

  it('responde no máximo 10 pings por segundo', async () => {
    const [a, b] = linkPair(0, { ctrl: true });
    new OnlineMatch(a, 0, 'Ana');
    new OnlineMatch(b, 1, 'Bia');
    const pongs: string[] = [];
    b.onMessage((d) => d.includes('pong') && pongs.push(d));
    for (let i = 0; i < 50; i++) b.send(JSON.stringify({ t: 'ping', id: i }));
    await wait(40);
    expect(pongs.length).toBe(10);
  });
});

describe('fim de partida justo', () => {
  it('start no meio da partida é ignorado (só vale como revanche que os dois pediram)', async () => {
    const [a, b] = linkPair(0, { ctrl: true });
    const host = new OnlineMatch(a, 0, 'Ana');
    const guest = new OnlineMatch(b, 1, 'Bia');
    let starts = 0;
    guest.onStart(() => starts++);
    host.start(2, 4);
    await wait();
    a.sendCtrl!(JSON.stringify({ t: 'start', level: 3, seed: 9, delay: 4 }));
    await wait();
    expect(starts).toBe(1);
    guest.rematch();
    a.sendCtrl!(JSON.stringify({ t: 'start', level: 3, seed: 9, delay: 4 }));
    await wait();
    expect(starts).toBe(1);
  });

  it('diz se o amigo saiu de propósito ou se a conexão caiu', async () => {
    const [a, b] = linkPair(0, { ctrl: true });
    const host = new OnlineMatch(a, 0, 'Ana');
    const guest = new OnlineMatch(b, 1, 'Bia');
    guest.leave();
    await wait();
    expect(host.leftReason).toBe('bye');
    const [c, d] = linkPair(0, { ctrl: true });
    const h2 = new OnlineMatch(c, 0, 'Ana');
    new OnlineMatch(d, 1, 'Bia');
    d.close();
    await wait();
    expect(h2.leftReason).toBe('drop');
  });

  it('avisa quando o amigo sai da janela do jogo e quando volta', async () => {
    const [a, b] = linkPair(0, { ctrl: true });
    const host = new OnlineMatch(a, 0, 'Ana');
    const guest = new OnlineMatch(b, 1, 'Bia');
    guest.away(true);
    await wait();
    expect(host.peerAway).toBe(true);
    guest.away(false);
    await wait();
    expect(host.peerAway).toBe(false);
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

describe('start do coop (campos opcionais)', () => {
  it('quem entrou recebe modo, fase e dificuldade do coop; a revanche repete o coop', async () => {
    const [a, b] = linkPair();
    const host = new OnlineMatch(a, 0, 'Ana');
    const guest = new OnlineMatch(b, 1, 'Bia');
    const got: StartedMatch[] = [];
    guest.onStart((m) => got.push(m));
    host.start(9, 4, { mode: 'coop', coop: { level: 'coop_2', diff: 'easy' } });
    await wait();
    expect(got[0].mode).toBe('coop');
    expect(got[0].coop).toEqual({ level: 'coop_2', diff: 'easy' });
    expect(got[0].level).toBe(9);
    host.rematch();
    guest.rematch();
    await until(() => got.length === 2);
    expect(got.length).toBe(2);
    expect(got[1].coop).toEqual({ level: 'coop_2', diff: 'easy' });
  });

  it('sem modo (peer antigo) é Versus; coop com fase ou dificuldade desconhecida é "unknown" (versões diferentes)', async () => {
    const [a, b] = linkPair();
    const host = new OnlineMatch(a, 0, 'Ana');
    const guest = new OnlineMatch(b, 1, 'Bia');
    const got: StartedMatch[] = [];
    guest.onStart((m) => got.push(m));
    host.start(3, 4);
    await wait();
    expect(got[0].mode).toBeUndefined();
    expect(got[0].coop).toBeUndefined();
    expect(saneMode({ mode: 'coop', coop: { level: 'coop_9', diff: 'easy' } })).toEqual({ mode: 'unknown' });
    expect(saneMode({ mode: 'coop', coop: { level: 'coop_1', diff: 'insane' } })).toEqual({ mode: 'unknown' });
    expect(saneMode({ mode: 'coop' })).toEqual({ mode: 'unknown' });
    expect(saneMode({ mode: 'versus', coop: { level: 'coop_1', diff: 'easy' } })).toEqual({});
    expect(saneMode({ mode: 'coop', coop: { level: 'coop_boss', diff: 'hard' } })).toEqual({ mode: 'coop', coop: { level: 'coop_boss', diff: 'hard' } });
  });
});

describe('escolha da sala antes do start (sendRoom/onRoom)', () => {
  it('anfitrião escolhe antes de o convidado entrar: chega quando ele se apresenta; mudanças seguem', async () => {
    const [a, b] = linkPair(5, { ctrl: true });
    const host = new OnlineMatch(a, 0, 'Ana');
    host.sendRoom({ mode: 'coop', coop: { level: 'coop_1', diff: 'hard' }, level: 3 });
    const guest = new OnlineMatch(b, 1, 'Bia');
    const got: RoomChoice[] = [];
    guest.onRoom((c) => got.push(c));
    await wait(40);
    expect(got.at(-1)).toEqual({ mode: 'coop', coop: { level: 'coop_1', diff: 'hard' }, level: 3 });
    host.sendRoom({ level: 2 });
    await wait(30);
    expect(got.at(-1)).toEqual({ mode: 'versus', level: 2 });
    // Quem registra depois recebe a última na hora.
    let late: RoomChoice | undefined;
    guest.onRoom((c) => (late = c));
    expect(late).toEqual({ mode: 'versus', level: 2 });
  });

  it('só o anfitrião escolhe; depois do start a sala não muda mais', async () => {
    const [a, b] = linkPair(0, { ctrl: true });
    const host = new OnlineMatch(a, 0, 'Ana');
    const guest = new OnlineMatch(b, 1, 'Bia');
    expect(() => guest.sendRoom({})).toThrow();
    const got: RoomChoice[] = [];
    guest.onRoom((c) => got.push(c));
    await wait(10);
    host.start(0, 4);
    await wait(10);
    host.sendRoom({ level: 1 });
    await wait(10);
    expect(got).toEqual([]);
  });

  it('saneRoom: coop estragado vira Versus; fase só inteira ≥ 0', () => {
    expect(saneRoom({ mode: 'coop', coop: { level: 'x', diff: 'easy' }, level: 1.5 })).toEqual({ mode: 'versus' });
    expect(saneRoom({ mode: 'coop', coop: { level: 'coop_boss', diff: 'easy' } })).toEqual({ mode: 'coop', coop: { level: 'coop_boss', diff: 'easy' } });
    expect(saneRoom({ level: -1 })).toEqual({ mode: 'versus' });
  });
});

describe('fim da fase confirmado pelos dois (V4)', () => {
  it("'done' chega pelo canal de controle mesmo com o canal do jogo perdendo tudo", async () => {
    const [a, b] = linkPair(0, { loseGame: 1e9, ctrl: true });
    const host = new OnlineMatch(a, 0, 'Ana');
    const guest = new OnlineMatch(b, 1, 'Bia');
    let started = 0;
    host.onStart(() => started++);
    guest.onStart(() => started++);
    await wait();
    host.start(-1, 4, { mode: 'coop', coop: { level: 'coop_1', diff: 'normal' } });
    await until(() => started === 2);
    host.done(321);
    await wait();
    expect(guest.peerDoneFrame).toBe(321);
    // Quem se registra depois de o 'done' chegar recebe na hora.
    const seen: number[] = [];
    guest.onPeerDone((f) => seen.push(f));
    expect(seen).toEqual([321]);
    guest.done(330);
    guest.done(999); // uma vez por partida
    await wait();
    expect(host.peerDoneFrame).toBe(330);
  });

  it("quadro estragado no 'done' é ignorado", async () => {
    const [a, b] = linkPair(0, { ctrl: true });
    new OnlineMatch(a, 0, 'Ana');
    const guest = new OnlineMatch(b, 1, 'Bia');
    for (const f of [-1, 1.5, '7', null]) a.sendCtrl!(JSON.stringify({ t: 'done', f }));
    await wait();
    expect(guest.peerDoneFrame).toBeUndefined();
  });
});

describe('PRÓXIMA FASE na mesma sala (V5)', () => {
  it('venceu coop_1 → os dois pedem → começa coop_2 na MESMA OnlineMatch, com o atraso medido de novo', { timeout: 60000 }, async () => {
    const [a, b] = linkPair(20, { ctrl: true });
    let pings = 0;
    const send = a.sendCtrl!;
    a.sendCtrl = (d) => (d.includes('"t":"ping"') && pings++, send(d));
    const host = new OnlineMatch(a, 0, 'Ana');
    const guest = new OnlineMatch(b, 1, 'Bia');
    const got: StartedMatch[] = [];
    const hostGot: StartedMatch[] = [];
    guest.onStart((m) => got.push(m));
    host.onStart((m) => hostGot.push(m));
    await wait(50);
    // Atraso 2 no 1º 'start': delayFor nunca dá menos de 3, então qualquer atraso ≥ 3 na revanche saiu da
    // medida nova (B10: com a máquina carregada a ida e volta medida varia; o teste não depende dela).
    host.start(-1, 2, { mode: 'coop', coop: { level: 'coop_1', diff: 'hard' } });
    await until(() => got.length === 1 && hostGot.length === 1);
    expect(got[0].level).toBe(-1);
    host.done(600);
    guest.done(600);
    expect(nextCoopLevel('coop_1')).toBe('coop_2');
    host.rematch('coop_2');
    guest.rematch('coop_2');
    await until(() => got.length === 2 && hostGot.length === 2);
    expect(got[1].coop).toEqual({ level: 'coop_2', diff: 'hard' });
    expect(hostGot[1].coop).toEqual({ level: 'coop_2', diff: 'hard' });
    expect(got[1].seed).toBe(hostGot[1].seed);
    // Mediu de novo: 5 respostas contadas (a 1ª não conta) e o atraso saiu da medida, não do 9 de antes.
    expect(pings).toBeGreaterThanOrEqual(6);
    // O atraso saiu da medida nova (≥ 3, não os 2 do primeiro 'start'), igual nos dois e no intervalo aceito.
    expect(got[1].delay).toBeGreaterThanOrEqual(3);
    expect(got[1].delay).toBeLessThanOrEqual(MAX_DELAY);
    expect(got[1].delay).toBe(hostGot[1].delay);
    // A partida nova zera o fim da anterior.
    expect(host.peerDoneFrame).toBeUndefined();
  });

  it('depois do chefe não há próxima; pedir uma fase que não é a seguinte repete a mesma', async () => {
    expect(nextCoopLevel('coop_boss')).toBeUndefined();
    const [a, b] = linkPair(0, { ctrl: true });
    const host = new OnlineMatch(a, 0, 'Ana');
    const guest = new OnlineMatch(b, 1, 'Bia');
    const got: StartedMatch[] = [];
    const hostGot: StartedMatch[] = [];
    guest.onStart((m) => got.push(m));
    host.onStart((m) => hostGot.push(m));
    await wait();
    host.start(-1, 4, { mode: 'coop', coop: { level: 'coop_1', diff: 'easy' } });
    // OR3-07: quem criou só começa com o 'go'; pedir a revanche antes disso seria zerado pelo próprio começo.
    await until(() => got.length === 1 && hostGot.length === 1);
    host.rematch('coop_3');
    guest.rematch('coop_3');
    await until(() => got.length === 2 && hostGot.length === 2);
    expect(got[1].coop?.level).toBe('coop_1');
  });

  it('a revanche do Versus continua repetindo a mesma fase', async () => {
    const [a, b] = linkPair(0, { ctrl: true });
    const host = new OnlineMatch(a, 0, 'Ana');
    const guest = new OnlineMatch(b, 1, 'Bia');
    const got: StartedMatch[] = [];
    const hostGot: StartedMatch[] = [];
    guest.onStart((m) => got.push(m));
    host.onStart((m) => hostGot.push(m));
    await wait();
    host.start(7, 4);
    await until(() => got.length === 1 && hostGot.length === 1);
    host.rematch();
    guest.rematch();
    await until(() => got.length === 2 && hostGot.length === 2);
    expect(got[1].level).toBe(7);
    expect(got[1].mode).toBeUndefined();
  });
});

describe('fase igual nos dois antes de começar (V6)', () => {
  it('assinatura diferente: ninguém começa, os dois recebem o aviso e a sala continua', async () => {
    const [a, b] = linkPair(0, { ctrl: true });
    const host = new OnlineMatch(a, 0, 'Ana');
    const guest = new OnlineMatch(b, 1, 'Bia');
    host.sigOf = () => 111;
    guest.sigOf = () => 222;
    const warn: string[] = [];
    host.onMismatch((on) => warn.push(`host ${on}`));
    guest.onMismatch((on) => warn.push(`guest ${on}`));
    let starts = 0;
    host.onStart(() => starts++);
    guest.onStart(() => starts++);
    await wait();
    host.start(3, 4);
    await wait(20);
    expect(starts).toBe(0);
    expect(host.mismatch).toBe(true);
    expect(guest.mismatch).toBe(true);
    expect(warn).toContain('host true');
    expect(warn).toContain('guest true');
    expect(host.phase).toBe('lobby');
    expect(guest.phase).toBe('lobby');
    // Mesma fase nos dois: começa (o COMEÇAR de novo funciona; a sala não fechou).
    guest.sigOf = () => 111;
    host.start(3, 4);
    await until(() => starts === 2);
    expect(starts).toBe(2);
  });

  it('o aviso já aparece na sala, com o room, antes do COMEÇAR', async () => {
    const [a, b] = linkPair(0, { ctrl: true });
    const host = new OnlineMatch(a, 0, 'Ana');
    const guest = new OnlineMatch(b, 1, 'Bia');
    host.sigOf = (s) => (s.mode === 'coop' ? 5 : s.level);
    guest.sigOf = (s) => (s.mode === 'coop' ? 6 : s.level);
    await wait();
    host.sendRoom({ mode: 'versus', level: 2 });
    await wait(10);
    expect(guest.mismatch).toBe(false);
    host.sendRoom({ mode: 'coop', coop: { level: 'coop_2', diff: 'normal' } });
    await wait(10);
    expect(guest.mismatch).toBe(true);
    expect(host.mismatch).toBe(true);
    host.sendRoom({ mode: 'versus', level: 4 });
    await wait(10);
    expect(guest.mismatch).toBe(false);
    expect(host.mismatch).toBe(false);
  });

  it('peer sem assinatura (antigo) começa como hoje', async () => {
    const [a, b] = linkPair(0, { ctrl: true });
    const host = new OnlineMatch(a, 0, 'Ana');
    const guest = new OnlineMatch(b, 1, 'Bia');
    guest.sigOf = () => 9;
    let n = 0;
    guest.onStart(() => n++);
    await wait();
    host.start(3, 4);
    await until(() => n === 1);
    expect(n).toBe(1);
  });

  it("quem criou com um convidado antigo (sem 'v' no hello) começa na hora, sem esperar o 'go'", async () => {
    const [a, b] = linkPair(0, { ctrl: true });
    const host = new OnlineMatch(a, 0, 'Ana');
    b.sendCtrl!(JSON.stringify({ t: 'hello', name: 'Velho' }));
    await wait();
    let n = 0;
    host.onStart(() => n++);
    host.start(3, 4);
    expect(n).toBe(1);
  });

  it("coop com fase que este jogo não tem: 'bye' de versão e os dois saem com o aviso de versão", async () => {
    const [a, b] = linkPair(0, { ctrl: true });
    const host = new OnlineMatch(a, 0, 'Ana');
    const guest = new OnlineMatch(b, 1, 'Bia');
    let n = 0;
    guest.onStart(() => n++);
    await wait();
    a.sendCtrl!(JSON.stringify({ t: 'start', level: -1, seed: 5, delay: 4, mode: 'coop', coop: { level: 'coop_9', diff: 'normal' } }));
    await wait(80);
    expect(n).toBe(0);
    expect(guest.leftReason).toBe('version');
    expect(host.leftReason).toBe('version');
  });

  it('saneStart: índice -1 só vale no coop (vale o id)', () => {
    expect(saneStart({ level: -1, seed: 1, delay: 4, mode: 'coop' })).toEqual({ level: -1, seed: 1, delay: 4 });
    expect(saneStart({ level: -1, seed: 1, delay: 4 })).toBeNull();
  });
});

describe('rastro da divergência pelo canal de controle (V7)', () => {
  it('o detalhe vai uma vez por partida; o resto é ignorado', async () => {
    const [a, b] = linkPair(0, { ctrl: true });
    const host = new OnlineMatch(a, 0, 'Ana');
    const guest = new OnlineMatch(b, 1, 'Bia');
    const got: Array<[number, string]> = [];
    guest.desyncRelay().onPeer((f, d) => got.push([f, d]));
    host.desyncRelay().send(90, '{"x":1}');
    host.desyncRelay().send(120, '{"x":2}');
    a.sendCtrl!(JSON.stringify({ t: 'desync', f: 3, d: 'y'.repeat(3000) }));
    await wait();
    expect(got).toEqual([[90, '{"x":1}']]);
  });
});

describe('rodada 3 da multiplayer', () => {
  it('V6: o pedido de revanche do outro chama onPeerRematch (uma vez), e quem chega depois recebe na hora', async () => {
    const [a, b] = linkPair(0, { ctrl: true });
    const host = new OnlineMatch(a, 0, 'Ana');
    const guest = new OnlineMatch(b, 1, 'Bia');
    let n = 0;
    host.onPeerRematch(() => n++);
    await wait();
    host.start(3, 4);
    await wait(20);
    guest.rematch();
    await wait(20);
    expect(n).toBe(1);
    let late = 0;
    host.onPeerRematch(() => late++);
    expect(late).toBe(1);
  });

  it('V6: o ping de fundo atualiza rttNow a cada 2 s', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'setTimeout', 'performance'] });
    try {
      const [a, b] = linkPair(30, { ctrl: true });
      const host = new OnlineMatch(a, 0, 'Ana');
      new OnlineMatch(b, 1, 'Bia');
      await vi.advanceTimersByTimeAsync(100);
      expect(host.rttNow).toBe(0);
      await vi.advanceTimersByTimeAsync(2100);
      expect(host.rttNow).toBeGreaterThanOrEqual(55);
      expect(host.rttNow).toBeLessThanOrEqual(70);
      const sent: string[] = [];
      const send = a.sendCtrl!;
      a.sendCtrl = (d) => (sent.push(d), send(d));
      await vi.advanceTimersByTimeAsync(4000);
      expect(sent.filter((d) => d.includes('"t":"ping"')).length).toBe(2);
      host.leave();
    } finally {
      vi.useRealTimers();
    }
    expect(pingBand(48)).toBe('good');
    expect(pingBand(120)).toBe('ok');
    expect(pingBand(300)).toBe('bad');
  });

  it("V7: a lista 'coopDone' estragada vira []; a boa chega até 4, sem repetir; peer antigo sem o campo", async () => {
    expect(saneCoopDone('coop_1')).toEqual([]);
    expect(saneCoopDone([1, null, 'x'])).toEqual([]);
    expect(saneCoopDone(['coop_1', 'coop_1', 'coop_2', 'zz'])).toEqual(['coop_1', 'coop_2']);
    expect(saneCoopDone(undefined)).toEqual([]);
    const [a, b] = linkPair(0, { ctrl: true });
    const host = new OnlineMatch(a, 0, 'Ana');
    new OnlineMatch(b, 1, 'Bia', { coopDone: ['coop_1', 'coop_2'] });
    await wait(10);
    expect(host.peerCoopDone).toEqual(['coop_1', 'coop_2']);
    const [c, d] = linkPair(0, { ctrl: true });
    const h2 = new OnlineMatch(c, 0, 'Ana');
    new OnlineMatch(d, 1, 'Bia');
    await wait(10);
    expect(h2.peerCoopDone).toEqual([]);
  });

  it('V9: 100 escolhas da sala seguidas dão no máximo 4 avisos (e a última chega) e 1 nope', async () => {
    const [a, b] = linkPair(0, { ctrl: true });
    const nopes: string[] = [];
    const send = b.sendCtrl!;
    b.sendCtrl = (d) => (d.includes('"t":"nope"') && nopes.push(d), send(d));
    const host = new OnlineMatch(a, 0, 'Ana');
    const guest = new OnlineMatch(b, 1, 'Bia');
    host.sigOf = () => 111;
    guest.sigOf = () => 222;
    const seen: RoomChoice[] = [];
    guest.onRoom((c) => seen.push(c));
    await wait(10);
    for (let i = 0; i < 100; i++) host.sendRoom({ mode: 'versus', level: i % 5 });
    await wait(50);
    expect(seen.length).toBeLessThanOrEqual(4);
    expect(nopes.length).toBeLessThanOrEqual(1);
    await until(() => seen[seen.length - 1]?.level === 4, 3000);
    expect(seen[seen.length - 1].level).toBe(4);
    expect(nopes.length).toBeLessThanOrEqual(2);
    expect(guest.mismatch).toBe(true);
  });

  it("V9: o 'nope' leva 'edit' quando a edição é de quem recusa; o aviso não pede outra fase", async () => {
    expect(LEVEL_MISMATCH).not.toMatch(/Escolham/);
    const [a, b] = linkPair(0, { ctrl: true });
    const host = new OnlineMatch(a, 0, 'Ana');
    const guest = new OnlineMatch(b, 1, 'Bia');
    host.sigOf = () => 111;
    guest.sigOf = () => 222;
    guest.editedOf = () => true;
    await wait(10);
    host.sendRoom({ mode: 'versus', level: 2 });
    await wait(20);
    expect(guest.mismatchEdit).toBe('mine');
    expect(host.mismatch).toBe(true);
    expect(host.mismatchEdit).toBe('peer');
  });

  it('V2: o modo da partida (para a saída) e o "fora" por menu e por aba', async () => {
    const [a, b] = linkPair(0, { ctrl: true });
    const host = new OnlineMatch(a, 0, 'Ana');
    const guest = new OnlineMatch(b, 1, 'Bia');
    await wait();
    expect(host.mode).toBe('versus');
    host.start(-1, 4, { mode: 'coop', coop: { level: 'coop_1', diff: 'easy' } });
    await wait(20);
    expect(host.mode).toBe('coop');
    expect(guest.mode).toBe('coop');
    host.away(true, 'tab');
    host.away(true, 'menu');
    await wait();
    expect(guest.peerAway).toBe(true);
    host.away(false, 'tab');
    await wait();
    expect(guest.peerAway).toBe(true);
    host.away(false, 'menu');
    await wait();
    expect(guest.peerAway).toBe(false);
  });
});

describe('nome padrão vazio no hello (MPV3-01)', () => {
  it('onHello inscrito depois do hello é chamado, com os dois nomes vazios', async () => {
    const [a, b] = linkPair(0, { ctrl: true });
    const host = new OnlineMatch(a, 0, '', { pingEveryMs: 0 });
    const guest = new OnlineMatch(b, 1, '', { pingEveryMs: 0 });
    await wait(20);
    let h = 0;
    let g = 0;
    host.onHello(() => h++);
    guest.onHello(() => g++);
    expect([h, g]).toEqual([1, 1]);
    expect(host.peerName).toBe('');
  });
});

describe('ouvintes da sala (TEC-12)', () => {
  /**
   * Uma ponta como o jogo liga: os ouvintes da sala inteira uma vez (bindOnline) e, a cada partida, uma NetSession e
   * os das telas, que se desligam no 'shutdown' (GameScene.startNet, coopNetEnd e a tela de fim da UIScene).
   */
  function side(l: Link, seat: 0 | 1) {
    const m = new OnlineMatch(l, seat, seat ? 'Bia' : 'Ana', { pingEveryMs: 0 });
    const me = { m, games: 0, levels: [] as Array<string | number>, room: 0, closed: [] as number[], endScreen: 0, net: undefined as NetSession | undefined, shutdown: (): void => undefined };
    m.onPeerLeft(() => me.room++);
    m.onStart((s) => {
      me.shutdown();
      const n = ++me.games;
      me.levels.push(s.coop?.level ?? s.level);
      const net = (me.net = new NetSession(s, m.transport()));
      let offs: Off[] = [];
      const load = () => {
        offs = [net.onClose(() => me.closed.push(n)), net.onDesync(() => undefined)];
        net.traceDesyncs({ build: 't', mode: 'coop', level: 1 }, m.desyncRelay(), undefined);
      };
      me.shutdown = () => offs.splice(0).forEach((off) => off());
      load();
      // A dupla caiu: a cena recomeça com a mesma sessão.
      me.shutdown();
      load();
      // Fim da fase.
      offs.push(m.onPeerDone(() => undefined), m.onMismatch(() => undefined), m.onPeerRematch(() => undefined), m.onPeerLeft(() => me.endScreen++));
    });
    return me;
  }

  it('10 fases, recomeços e revanches na mesma sala: nenhuma lista cresce, e quem sai avisa uma vez só', async () => {
    const [a, b] = linkPair(0, { ctrl: true });
    const host = side(a, 0);
    const guest = side(b, 1);
    await wait();
    host.m.start(-1, 4, { mode: 'coop', coop: { level: 'coop_1', diff: 'normal' } });
    await until(() => host.games === 1 && guest.games === 1);
    const first = [host, guest].map((s) => ({ room: { ...s.m.listeners }, net: s.net!.sizes }));
    expect(first[0].room).toMatchObject({ start: 1, mismatch: 1, done: 1, rematch: 1, left: 2, session: 1, desync: 1, game: 1 });
    for (let k = 2; k <= 10; k++) {
      // PRÓXIMA FASE até o chefe; depois, revanche da mesma.
      for (const s of [host, guest]) s.m.rematch(nextCoopLevel(s.levels[s.levels.length - 1] as 'coop_1'));
      await until(() => host.games === k && guest.games === k);
      expect([host, guest].map((s) => ({ room: { ...s.m.listeners }, net: s.net!.sizes })), `partida ${k}`).toEqual(first);
    }
    expect(host.levels.slice(0, 5)).toEqual(['coop_1', 'coop_2', 'coop_3', 'coop_4', 'coop_boss']);
    expect(guest.levels).toEqual(host.levels);
    guest.m.leave();
    await wait(80); // o 'bye' e, depois, o fechamento da conexão
    // A sala inteira, a sessão desta partida (só a 10ª) e a tela de fim: uma vez cada.
    expect(host.room).toBe(1);
    expect(host.closed).toEqual([10]);
    expect(host.endScreen).toBe(1);
    expect(host.m.leftReason).toBe('bye');
  });
});
