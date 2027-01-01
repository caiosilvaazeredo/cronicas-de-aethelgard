import { describe, expect, it } from 'vitest';
import { MemoryStore } from './memstore';
import { connectPeer, iceServers, type RtcFactory } from './peer';
import { createRoom, joinRoom } from './room';
import { SeededRng } from './rng';

/** WebRTC de mentira: as duas pontas se ligam quando cada uma tem a descrição da outra e um candidato. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyPC = any;
function fakeRtc(): RtcFactory & { made: AnyPC[] } {
  const made: AnyPC[] = [];
  const byId = new Map<string, AnyPC>();
  class FakeDC {
    readyState = 'connecting';
    onopen: (() => void) | null = null;
    onmessage: ((e: { data: string }) => void) | null = null;
    onclose: (() => void) | null = null;
    peer?: FakeDC;
    constructor(readonly label: string) {}
    send(d: string) {
      if (this.readyState !== 'open') throw new Error('not open');
      const p = this.peer!;
      setTimeout(() => p.onmessage?.({ data: d }), 0);
    }
    close() {
      this.readyState = 'closed';
      this.onclose?.();
      if (this.peer && this.peer.readyState !== 'closed') this.peer.close();
    }
    open() {
      this.readyState = 'open';
      this.onopen?.();
    }
  }
  class FakePC {
    id = 'pc' + made.length;
    local?: { type: string; sdp: string };
    remote?: { type: string; sdp: string };
    gotIce = false;
    dcs: FakeDC[] = [];
    get dc(): FakeDC | undefined {
      return this.dcs.find((d) => d.label === 'game');
    }
    restarts = 0;
    restartIce() {
      this.restarts++;
    }
    /** Simula a rede mudando de estado (oscilar, voltar, cair). */
    setState(st: string) {
      this.connectionState = st;
      this.onconnectionstatechange?.();
    }
    onicecandidate: ((e: { candidate: unknown }) => void) | null = null;
    ondatachannel: ((e: { channel: FakeDC }) => void) | null = null;
    onconnectionstatechange: (() => void) | null = null;
    connectionState = 'new';
    constructor() {
      made.push(this);
      byId.set(this.id, this);
    }
    createDataChannel(label: string) {
      const d = new FakeDC(label);
      this.dcs.push(d);
      return d;
    }
    offers: unknown[] = [];
    onnegotiationneeded: (() => void) | null = null;
    async createOffer(o?: unknown) {
      this.offers.push(o);
      return { type: 'offer', sdp: this.id };
    }
    async createAnswer() {
      return { type: 'answer', sdp: this.id };
    }
    async setLocalDescription(d: { type: string; sdp: string }) {
      this.local = d;
      setTimeout(() => {
        this.onicecandidate?.({ candidate: { candidate: 'c-' + this.id, sdpMid: '0' } });
        this.onicecandidate?.({ candidate: null });
      }, 0);
    }
    remotes = 0;
    async setRemoteDescription(d: { type: string; sdp: string }) {
      this.remotes++;
      this.remote = d;
      this.tryConnect();
    }
    async addIceCandidate() {
      this.gotIce = true;
      this.tryConnect();
    }
    tryConnect() {
      const other = this.remote && byId.get(this.remote.sdp);
      if (!other || !this.local || !other.remote || !this.gotIce || !other.gotIce || this.connectionState === 'connected') return;
      // Já ligados uma vez (reinício do ICE): os canais continuam os mesmos.
      if ([this, other].some((p: AnyPC) => p.dcs.some((d: FakeDC) => d.peer))) return;
      const [host, guest] = this.dcs.length ? [this, other] : [other, this];
      if (!host.dcs.length) return;
      const pairs = host.dcs.map((hd: FakeDC) => {
        const gd = new FakeDC(hd.label);
        hd.peer = gd;
        gd.peer = hd;
        return [hd, gd] as const;
      });
      host.connectionState = guest.connectionState = 'connected';
      // Um canal de cada vez, como no navegador.
      pairs.forEach(([hd, gd]: readonly [FakeDC, FakeDC], k: number) =>
        setTimeout(() => {
          guest.ondatachannel?.({ channel: gd });
          hd.open();
          gd.open();
        }, k),
      );
    }
    close() {
      this.connectionState = 'closed';
      this.dcs.forEach((d) => d.readyState !== 'closed' && d.close());
    }
  }
  const f = (() => new FakePC()) as unknown as RtcFactory & { made: AnyPC[] };
  f.made = made;
  return f;
}

async function pair(reconnectMs?: number) {
  const db = new MemoryStore();
  const rtc = fakeRtc();
  const host = await createRoom(db.as('ana'), { version: 'v1', rng: new SeededRng(1) });
  const guest = await joinRoom(db.as('bia'), host.code, { version: 'v1' });
  const [a, b] = await Promise.all([connectPeer(host, { rtc, timeoutMs: 2000, reconnectMs }), connectPeer(guest, { rtc, timeoutMs: 2000, reconnectMs })]);
  return { a, b, rtc };
}

describe('conexão direta entre os dois jogadores', () => {
  it('liga quem criou com quem entrou e troca mensagens nos dois sentidos', async () => {
    const { a, b } = await pair();
    const atA: string[] = [];
    const atB: string[] = [];
    a.onMessage((m) => atA.push(m));
    b.onMessage((m) => atB.push(m));
    a.send('oi');
    b.send('olá');
    await new Promise((r) => setTimeout(r, 10));
    expect(atB).toEqual(['oi']);
    expect(atA).toEqual(['olá']);
  });

  it('dois canais: o do jogo sem retransmissão e o de controle confiável', async () => {
    const { a, b, rtc } = await pair();
    const host = rtc.made.find((p: AnyPC) => p.dcs.length)!;
    expect(host.dcs.map((d: { label: string }) => d.label).sort()).toEqual(['ctrl', 'game']);
    const atB: string[] = [];
    b.onMessage((m) => atB.push(m));
    a.sendCtrl!('{"t":"again"}');
    a.send('pacote');
    await new Promise((r) => setTimeout(r, 10));
    expect(atB.sort()).toEqual(['pacote', '{"t":"again"}'].sort());
  });

  it('conexão que oscila e volta não fecha; avisa enquanto oscila', async () => {
    const { a, rtc } = await pair(400);
    let closed = false;
    const shaky: boolean[] = [];
    a.onClose(() => (closed = true));
    a.onUnstable!((u) => shaky.push(u));
    const host = rtc.made.find((p: AnyPC) => p.dcs.length)!;
    host.setState('disconnected');
    expect(host.restarts).toBe(1);
    await new Promise((r) => setTimeout(r, 20));
    host.setState('connected');
    await new Promise((r) => setTimeout(r, 450));
    expect(closed).toBe(false);
    expect(shaky).toEqual([true, false]);
  });

  it('reconexão de verdade (V4): oscila, quem criou oferece de novo pela sinalização, a resposta volta e liga', async () => {
    const { a, b, rtc } = await pair(8000);
    const host = rtc.made.find((p: AnyPC) => p.dcs.length)!;
    const guest = rtc.made.find((p: AnyPC) => p !== host)!;
    let closed = false;
    a.onClose(() => (closed = true));
    const t0 = performance.now();
    host.setState('disconnected');
    expect(host.restarts).toBe(1);
    // O navegador dispara 'negotiationneeded' depois do restartIce().
    host.onnegotiationneeded?.();
    await new Promise((r) => setTimeout(r, 30));
    expect(host.offers.at(-1)).toEqual({ iceRestart: true });
    expect(guest.remotes).toBe(2); // a oferta nova chegou a quem entrou
    expect(host.remotes).toBe(2); // e a resposta voltou
    host.setState('connected');
    expect(performance.now() - t0).toBeLessThan(8000);
    const got: string[] = [];
    b.onMessage((m) => got.push(m));
    a.send('ainda aqui');
    await new Promise((r) => setTimeout(r, 10));
    expect(got).toEqual(['ainda aqui']);
    expect(closed).toBe(false);
  });

  it('conexão que fica oscilando além do tempo de espera fecha', async () => {
    const { a, rtc } = await pair(150);
    let closed = false;
    a.onClose(() => (closed = true));
    rtc.made.find((p: AnyPC) => p.dcs.length)!.setState('disconnected');
    await new Promise((r) => setTimeout(r, 20));
    expect(closed).toBe(false);
    await new Promise((r) => setTimeout(r, 250));
    expect(closed).toBe(true);
  });

  it('conexão que falha fecha na hora', async () => {
    const { a, rtc } = await pair();
    let closed = false;
    a.onClose(() => (closed = true));
    rtc.made.find((p: AnyPC) => p.dcs.length)!.setState('failed');
    expect(closed).toBe(true);
  });

  it('avisa quando o outro sai', async () => {
    const { a, b } = await pair();
    let closed = false;
    b.onClose(() => (closed = true));
    a.close();
    await new Promise((r) => setTimeout(r, 10));
    expect(closed).toBe(true);
  });

  it('desiste depois do tempo limite se o outro nunca responder', async () => {
    const db = new MemoryStore();
    const host = await createRoom(db.as('ana'), { version: 'v1', rng: new SeededRng(1) });
    await expect(connectPeer(host, { rtc: fakeRtc(), timeoutMs: 50 })).rejects.toThrow('no-answer');
  });

  it('os dois se falaram mas a ligação direta não abriu: erro diferente ("timeout", a rede não deixa)', async () => {
    const db = new MemoryStore();
    const host = await createRoom(db.as('ana'), { version: 'v1', rng: new SeededRng(1) });
    const guest = await joinRoom(db.as('bia'), host.code, { version: 'v1' });
    await guest.signal.send({ sdp: { type: 'answer', sdp: 'ninguém' } });
    await expect(connectPeer(host, { rtc: fakeRtc(), timeoutMs: 50 })).rejects.toThrow('timeout');
  });

  it('a oferta não passou pelo banco: desiste com o motivo, sem esperar o tempo todo', async () => {
    const db = new MemoryStore();
    const host = await createRoom(db.as('ana'), { version: 'v1', rng: new SeededRng(1) });
    const room = { ...host, signal: { ...host.signal, send: () => Promise.reject(new Error('refused')) } };
    await expect(connectPeer(room, { rtc: fakeRtc(), timeoutMs: 5000 })).rejects.toThrow('refused');
  });

  it('TURN é opcional: sem ele só STUN; com ele, os dois', () => {
    expect(iceServers([])).toHaveLength(1);
    const turn = { urls: 'turn:x:3478', username: 'u', credential: 'c' };
    expect(iceServers([turn]).at(-1)).toEqual(turn);
  });
});
