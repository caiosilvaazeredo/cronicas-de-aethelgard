import { TURN_SERVERS } from './firebase-config';
import type { Room } from './room';

/**
 * Conexão direta entre os dois jogadores (WebRTC DataChannel). O Firebase só serve para os dois
 * trocarem os "endereços" (oferta, resposta e candidatos); depois os comandos vão direto de um
 * computador para o outro, sem servidor no meio.
 *
 * Dois canais: 'game' é sem retransmissão e sem ordem (o lockstep já repete os comandos não
 * confirmados em cada pacote, então esperar um pacote perdido só atrasaria o jogo); 'ctrl' é
 * confiável e em ordem, para as poucas mensagens de controle (oi, começar, revanche, saída), que
 * não podem se perder.
 */
export type RtcFactory = (cfg: RTCConfiguration) => RTCPeerConnection;

export interface Link {
  /** Pacotes do jogo (podem se perder). */
  send(data: string): void;
  /** Mensagens de controle: chegam sempre, na ordem. Sem ele, vão por 'send'. */
  sendCtrl?(data: string): void;
  onMessage(cb: (data: string) => void): void;
  onClose(cb: () => void): void;
  /** A conexão oscilou ('disconnected') e está tentando voltar (true) ou voltou (false). */
  onUnstable?(cb: (unstable: boolean) => void): void;
  close(): void;
}

/** Quanto tempo a conexão pode ficar 'disconnected' antes de desistir (ms reais). */
export const RECONNECT_MS = 8000;

/** Servidores STUN públicos e gratuitos (só dizem a cada um o próprio endereço na internet). */
const STUN: RTCIceServer[] = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }];
/** STUN e, se a configuração tiver, os TURN (repassam a partida quando a rede não deixa ligar direto). */
export const iceServers = (turn: RTCIceServer[] = TURN_SERVERS): RTCIceServer[] => [...STUN, ...turn];

type Sig = { sdp: RTCSessionDescriptionInit } | { ice: RTCIceCandidateInit };

/**
 * Falha com 'timeout' (os dois se falaram, mas a ligação direta não abriu: a rede de um deles não deixa) ou
 * 'no-answer' (o outro nunca respondeu pela sala: fechou o jogo ou perdeu a internet).
 */
export function connectPeer(room: Room, o: { rtc?: RtcFactory; timeoutMs?: number; reconnectMs?: number } = {}): Promise<Link> {
  const make: RtcFactory = o.rtc ?? ((cfg) => new RTCPeerConnection(cfg));
  const pc = make({ iceServers: iceServers() });
  const host = room.seat === 0;
  const pendingIce: RTCIceCandidateInit[] = [];
  let haveRemote = false;

  pc.onicecandidate = (e) => {
    if (e.candidate) void room.signal.send({ ice: e.candidate.toJSON ? e.candidate.toJSON() : e.candidate }).catch(() => {});
  };

  return new Promise<Link>((resolve, reject) => {
    let stopSig = () => {};
    const giveUp = (why: Error) => {
      clearTimeout(timer);
      stopSig();
      pc.close();
      reject(why);
    };
    const timer = setTimeout(() => giveUp(new Error(haveRemote ? 'timeout' : 'no-answer')), o.timeoutMs ?? 20000);

    const chans: Partial<Record<'game' | 'ctrl', RTCDataChannel>> = {};
    let resolved = false;
    const done = () => {
      const dc = chans.game;
      const cc = chans.ctrl;
      if (resolved || !dc || !cc || dc.readyState !== 'open' || cc.readyState !== 'open') return;
      resolved = true;
      clearTimeout(timer);
      // A sinalização continua aberta enquanto a conexão viver (V4): é por ela que o caminho novo é combinado
      // quando a rede muda (wi-fi → 4G). Só fecha com a conexão.
      const closers: Array<() => void> = [];
      const unstableCbs: Array<(u: boolean) => void> = [];
      let closed = false;
      let shaky: ReturnType<typeof setTimeout> | undefined;
      const fireClose = () => {
        if (closed) return;
        closed = true;
        if (shaky) clearTimeout(shaky);
        stopSig();
        closers.forEach((c) => c());
      };
      // Reinício do ICE (V4): só quem criou a sala oferece de novo (quem entrou responde pela sinalização, como no
      // começo). Sem isso, a "reconexão" só voltava se o caminho de rede não tivesse mudado.
      let offering = false;
      const reoffer = async () => {
        if (!host || closed || offering) return;
        offering = true;
        try {
          const offer = await pc.createOffer({ iceRestart: true });
          await pc.setLocalDescription(offer);
          await room.signal.send({ sdp: { type: offer.type, sdp: offer.sdp } });
        } catch {
          /* o navegador recusou agora: tenta de novo na próxima oscilação */
        } finally {
          offering = false;
        }
      };
      pc.onnegotiationneeded = () => void reoffer();
      dc.onclose = fireClose;
      cc.onclose = fireClose;
      pc.onconnectionstatechange = () => {
        const st = pc.connectionState;
        if (st === 'failed' || st === 'closed') return fireClose();
        if (st === 'disconnected') {
          // Oscilou (wi-fi trocando de antena, 4G piscando): costuma voltar sozinha. Espera um
          // pouco antes de desistir, e pede uma vez para o navegador procurar o caminho de novo.
          if (shaky || closed) return;
          unstableCbs.forEach((c) => c(true));
          // Quem criou pede o caminho novo (a cada oscilação): restartIce() dispara o 'negotiationneeded' e a oferta
          // nova vai pela sinalização; num navegador sem restartIce, a oferta sai direto.
          if (host) {
            try {
              if (pc.restartIce) pc.restartIce();
              else void reoffer();
            } catch {
              void reoffer();
            }
          }
          shaky = setTimeout(() => {
            shaky = undefined;
            fireClose();
          }, o.reconnectMs ?? RECONNECT_MS);
        } else if (st === 'connected' && shaky) {
          clearTimeout(shaky);
          shaky = undefined;
          unstableCbs.forEach((c) => c(false));
        }
      };
      const listeners: Array<(d: string) => void> = [];
      const deliver = (e: MessageEvent) => listeners.forEach((l) => l(String(e.data)));
      dc.onmessage = deliver;
      cc.onmessage = deliver;
      const sendOn = (ch: RTCDataChannel) => (d: string) => {
        if (ch.readyState === 'open') ch.send(d);
      };
      resolve({
        send: sendOn(dc),
        sendCtrl: sendOn(cc),
        onMessage: (cb) => listeners.push(cb),
        onClose: (cb) => closers.push(cb),
        onUnstable: (cb) => unstableCbs.push(cb),
        close: () => {
          dc.close();
          cc.close();
          pc.close();
          fireClose();
        },
      });
    };
    const ready = (ch: RTCDataChannel) => {
      const label = ch.label;
      if (label !== 'game' && label !== 'ctrl') return;
      chans[label] = ch;
      if (ch.readyState === 'open') done();
      else ch.onopen = done;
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
      // O de controle primeiro: quem entrou só se dá por ligado quando os dois abriram.
      ready(pc.createDataChannel('ctrl', { ordered: true }));
      ready(pc.createDataChannel('game', { ordered: false, maxRetransmits: 0 }));
      void (async () => {
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        await room.signal.send({ sdp: { type: offer.type, sdp: offer.sdp } });
      })().catch((e) => giveUp(e instanceof Error ? e : new Error('server')));
    } else
      pc.ondatachannel = (e) => {
          // Quem entrou recebe os dois canais, um de cada vez: só segue com os dois abertos.
        ready(e.channel);
      };
  });
}
