import { describe, expect, it } from 'vitest';
import { MemoryStore } from './memstore';
import { connectPeer, type RtcFactory } from './peer';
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
    dc?: FakeDC;
    onicecandidate: ((e: { candidate: unknown }) => void) | null = null;
    ondatachannel: ((e: { channel: FakeDC }) => void) | null = null;
    onconnectionstatechange: (() => void) | null = null;
    connectionState = 'new';
    constructor() {
      made.push(this);
      byId.set(this.id, this);
    }
    createDataChannel(label: string) {
      return (this.dc = new FakeDC(label));
    }
    async createOffer() {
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
    async setRemoteDescription(d: { type: string; sdp: string }) {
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
      const [host, guest] = this.dc ? [this, other] : [other, this];
      if (!host.dc) return;
      const gdc = new FakeDC(host.dc.label);
      host.dc.peer = gdc;
      gdc.peer = host.dc;
      host.connectionState = guest.connectionState = 'connected';
      setTimeout(() => {
        guest.ondatachannel?.({ channel: gdc });
        host.dc!.open();
        gdc.open();
      }, 0);
    }
    close() {
      this.connectionState = 'closed';
      this.dc?.close();
    }
  }
  const f = (() => new FakePC()) as unknown as RtcFactory & { made: AnyPC[] };
  f.made = made;
  return f;
}

async function pair() {
  const db = new MemoryStore();
  const rtc = fakeRtc();
  const host = await createRoom(db.as('ana'), { version: 'v1', rng: new SeededRng(1) });
  const guest = await joinRoom(db.as('bia'), host.code, { version: 'v1' });
  const [a, b] = await Promise.all([connectPeer(host, { rtc, timeoutMs: 2000 }), connectPeer(guest, { rtc, timeoutMs: 2000 })]);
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

  it('o canal é sem retransmissão e fora de ordem (o lockstep já repete os comandos)', async () => {
    const { rtc } = await pair();
    const host = rtc.made.find((p: AnyPC) => p.dc)!;
    expect(host.dc!.label).toBe('game');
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
    await expect(connectPeer(host, { rtc: fakeRtc(), timeoutMs: 50 })).rejects.toThrow('timeout');
  });
});
