import type { Room } from './room';

/**
 * Conexão direta entre os dois jogadores (WebRTC DataChannel). O Firebase só serve para os dois
 * trocarem os "endereços" (oferta, resposta e candidatos); depois os comandos vão direto de um
 * computador para o outro, sem servidor no meio.
 *
 * O canal é sem retransmissão e sem ordem: o lockstep já repete os comandos não confirmados em
 * cada pacote, então esperar um pacote perdido só atrasaria o jogo.
 */
export type RtcFactory = (cfg: RTCConfiguration) => RTCPeerConnection;

export interface Link {
  send(data: string): void;
  onMessage(cb: (data: string) => void): void;
  onClose(cb: () => void): void;
  close(): void;
}

/** Servidores STUN públicos e gratuitos (só dizem a cada um o próprio endereço na internet). */
const ICE: RTCIceServer[] = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }];

type Sig = { sdp: RTCSessionDescriptionInit } | { ice: RTCIceCandidateInit };

export function connectPeer(room: Room, o: { rtc?: RtcFactory; timeoutMs?: number } = {}): Promise<Link> {
  const make: RtcFactory = o.rtc ?? ((cfg) => new RTCPeerConnection(cfg));
  const pc = make({ iceServers: ICE });
  const host = room.seat === 0;
  const pendingIce: RTCIceCandidateInit[] = [];
  let haveRemote = false;

  pc.onicecandidate = (e) => {
    if (e.candidate) void room.signal.send({ ice: e.candidate.toJSON ? e.candidate.toJSON() : e.candidate });
  };

  return new Promise<Link>((resolve, reject) => {
    let stopSig = () => {};
    const timer = setTimeout(() => {
      stopSig();
      pc.close();
      reject(new Error('timeout'));
    }, o.timeoutMs ?? 20000);

    const ready = (dc: RTCDataChannel) => {
      const done = () => {
        clearTimeout(timer);
        stopSig();
        const closers: Array<() => void> = [];
        let closed = false;
        const fireClose = () => {
          if (closed) return;
          closed = true;
          closers.forEach((c) => c());
        };
        dc.onclose = fireClose;
        pc.onconnectionstatechange = () => {
          if (pc.connectionState === 'failed' || pc.connectionState === 'closed' || pc.connectionState === 'disconnected') fireClose();
        };
        const listeners: Array<(d: string) => void> = [];
        dc.onmessage = (e) => listeners.forEach((l) => l(String(e.data)));
        resolve({
          send: (d) => {
            if (dc.readyState === 'open') dc.send(d);
          },
          onMessage: (cb) => listeners.push(cb),
          onClose: (cb) => closers.push(cb),
          close: () => {
            dc.close();
            pc.close();
            fireClose();
          },
        });
      };
      if (dc.readyState === 'open') done();
      else dc.onopen = done;
    };

    stopSig = room.signal.onMessage((raw) => {
      const m = raw as Sig;
      void (async () => {
        if ('sdp' in m) {
          await pc.setRemoteDescription(m.sdp);
          haveRemote = true;
          for (const c of pendingIce.splice(0)) await pc.addIceCandidate(c);
          if (m.sdp.type === 'offer') {
            const ans = await pc.createAnswer();
            await pc.setLocalDescription(ans);
            await room.signal.send({ sdp: { type: ans.type, sdp: ans.sdp } });
          }
        } else if ('ice' in m) {
          if (haveRemote) await pc.addIceCandidate(m.ice);
          else pendingIce.push(m.ice);
        }
      })().catch(() => {
        /* mensagem velha ou repetida: ignora */
      });
    });

    if (host) {
      ready(pc.createDataChannel('game', { ordered: false, maxRetransmits: 0 }));
      void (async () => {
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        await room.signal.send({ sdp: { type: offer.type, sdp: offer.sdp } });
      })();
    } else pc.ondatachannel = (e) => ready(e.channel);
  });
}
