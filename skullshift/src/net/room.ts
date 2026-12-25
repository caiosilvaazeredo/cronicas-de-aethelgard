import { SeededRng } from './rng';
import type { SignalStore } from './store';

/**
 * Salas amigáveis (sem ranqueada): quem cria recebe um código de 5 letras e passa para o amigo.
 * A sala guarda só o necessário para os dois se acharem: quem criou, quem entrou, a semente da
 * partida, a versão do jogo e as mensagens de sinalização da conexão direta (WebRTC).
 *
 *   rooms/<CODE> = { host, guest?, seed, version, at }
 *   rooms/<CODE>/sig/host  → mensagens de quem criou para quem entrou
 *   rooms/<CODE>/sig/guest → mensagens de quem entrou para quem criou
 */

/** Sem 0/O, 1/I/L (confundem quando ditas ou digitadas). */
export const CODE_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const CODE_LEN = 5;

export type RoomErrorKind = 'not-found' | 'full' | 'version' | 'busy' | 'cancelled';
export class RoomError extends Error {
  constructor(readonly kind: RoomErrorKind) {
    super(kind);
  }
}

interface RoomRecord {
  host: string;
  guest?: string;
  seed: number;
  version: string;
  at: number;
}

export interface SignalChannel {
  send(msg: unknown): Promise<void>;
  onMessage(cb: (msg: unknown) => void): () => void;
}

export interface Room {
  code: string;
  seed: number;
  /** 0 = quem criou, 1 = quem entrou (vira o jogador 1 e 2 da partida). */
  seat: 0 | 1;
  signal: SignalChannel;
  close(): Promise<void>;
}
export interface HostRoom extends Room {
  /** Resolve quando um amigo entrar (ou falha com 'cancelled' se 'stop' vier antes). */
  waitGuest(): Promise<void>;
  /** Para de esperar o amigo (o jogador cancelou). */
  stop(): void;
}

export function makeCode(r: SeededRng): string {
  let s = '';
  for (let i = 0; i < CODE_LEN; i++) s += r.pick(CODE_ALPHABET.split(''));
  return s;
}

export function normalizeCode(input: string): string {
  return input.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

const path = (code: string) => `rooms/${code}`;

function channel(store: SignalStore, code: string, me: 'host' | 'guest'): SignalChannel {
  const other = me === 'host' ? 'guest' : 'host';
  return {
    send: (msg) => store.push(`${path(code)}/sig/${me}`, msg),
    onMessage: (cb) => store.onAdded(`${path(code)}/sig/${other}`, cb),
  };
}

export async function createRoom(store: SignalStore, o: { version: string; rng?: SeededRng }): Promise<HostRoom> {
  const r = o.rng ?? new SeededRng((Date.now() ^ Math.floor(Math.random() * 4294967296)) >>> 0);
  for (let tries = 0; tries < 20; tries++) {
    const code = makeCode(r);
    const rec: RoomRecord = { host: store.uid, seed: Math.floor(r.next() * 4294967296) >>> 0, version: o.version, at: Date.now() };
    const res = await store.transact<RoomRecord>(path(code), (cur) => (cur ? undefined : rec));
    if (!res.committed) continue;
    store.removeOnDisconnect(path(code));
    const waits: Array<{ off: () => void; fail: (e: Error) => void }> = [];
    let stopped = false;
    const stopAll = () => {
      stopped = true;
      for (const w of waits.splice(0)) {
        w.off();
        w.fail(new RoomError('cancelled'));
      }
    };
    return {
      code,
      seed: rec.seed,
      seat: 0,
      signal: channel(store, code, 'host'),
      close: () => {
        stopAll();
        return store.remove(path(code));
      },
      stop: stopAll,
      waitGuest: () =>
        new Promise<void>((resolve, reject) => {
          if (stopped) return reject(new RoomError('cancelled'));
          const w = { off: () => {}, fail: reject };
          waits.push(w);
          w.off = store.onValue<string>(`${path(code)}/guest`, (g) => {
            if (!g) return;
            w.off();
            waits.splice(waits.indexOf(w), 1);
            resolve();
          });
        }),
    };
  }
  throw new RoomError('busy');
}

export async function joinRoom(store: SignalStore, rawCode: string, o: { version: string }): Promise<Room> {
  const code = normalizeCode(rawCode);
  let why: RoomErrorKind | null = null;
  const res = await store.transact<RoomRecord>(path(code), (cur) => {
    why = null;
    if (!cur) return (why = 'not-found'), undefined;
    if (cur.version !== o.version) return (why = 'version'), undefined;
    if (cur.guest && cur.guest !== store.uid) return (why = 'full'), undefined;
    return { ...cur, guest: store.uid };
  });
  if (!res.committed || !res.value) throw new RoomError(why ?? 'not-found');
  return {
    code,
    seed: res.value.seed,
    seat: 1,
    signal: channel(store, code, 'guest'),
    close: () => store.remove(`${path(code)}/guest`),
  };
}
