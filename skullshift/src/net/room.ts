import { SeededRng } from './rng';
import type { SignalStore } from './store';

/**
 * Salas amigáveis (sem ranqueada): quem cria recebe um código de 5 letras e passa para o amigo.
 * A sala guarda só o necessário para os dois se acharem: quem criou, quem entrou, a semente da
 * partida, a versão do jogo e as mensagens de sinalização da conexão direta (WebRTC).
 *
 *   rooms/<CODE>/info = { host, guest?, seed, version, at }
 *   rooms/<CODE>/sig/host  → mensagens de quem criou para quem entrou
 *   rooms/<CODE>/sig/guest → mensagens de quem entrou para quem criou
 *
 *   met/<EU>/<O OUTRO>/<CODE> → "estive nesta sala com ele" (só vale se for verdade: as regras conferem a sala)
 *
 * O 'met' fica depois que a sala some: é ele que deixa denunciar (report.ts) só quem jogou junto.
 *
 * 'info' e 'sig' são separados por causa das regras (firebase/database.rules.json): quem tem o código lê a 'info',
 * mas a sinalização leva endereços de internet e só os dois da sala a leem.
 */

/** Sem 0/O, 1/I/L (confundem quando ditas ou digitadas). */
export const CODE_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const CODE_LEN = 5;

export type RoomErrorKind = 'not-found' | 'full' | 'version' | 'busy' | 'cancelled' | 'blocked';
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
  at: unknown;
}

/**
 * Sala mais velha que isto é sobra (o navegador de quem criou morreu): qualquer um pode apagar e ninguém entra.
 * O convite vale menos, 2 h, e quem decide é a regra do banco (o relógio do aparelho pode estar errado); enquanto
 * espera, quem criou renova a hora da sala.
 */
export const ROOM_TTL_MS = 12 * 3600 * 1000;
const RENEW_MS = 30 * 60 * 1000;
const expired = (r: RoomRecord): boolean => typeof r.at === 'number' && r.at < Date.now() - ROOM_TTL_MS;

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
  /** Identidade (login anônimo) do outro; '' enquanto ninguém entrou. */
  peer(): string;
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
const infoPath = (code: string) => `${path(code)}/info`;
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Quantas vezes uma mensagem da sinalização tenta de novo (a sala pode sumir por instantes quando a internet oscila). */
const SEND_TRIES = 8;

/** As mensagens vão como texto JSON (a regra do banco limita o tamanho de cada uma). */
function channel(store: SignalStore, code: string, me: 'host' | 'guest', open: () => boolean): SignalChannel {
  const other = me === 'host' ? 'guest' : 'host';
  const push = (text: string) => store.push(`${path(code)}/sig/${me}`, text);
  // Depois de uma recusa, as seguintes esperam a vez: a oferta tem de chegar antes dos candidatos dela.
  let held: Promise<void> | null = null;
  const retry = async (text: string, before: Promise<void> | null) => {
    await before?.catch(() => {});
    for (let i = 0; ; i++) {
      if (!open()) return;
      try {
        return await push(text);
      } catch (e) {
        if (i + 1 >= SEND_TRIES) throw e;
        await wait(250 * (i + 1));
      }
    }
  };
  return {
    send: async (msg) => {
      const text = JSON.stringify(msg);
      if (!held)
        try {
          return await push(text);
        } catch {
          /* recusada: entra na fila abaixo */
        }
      const mine = retry(text, held);
      held = mine;
      try {
        await mine;
      } finally {
        if (held === mine) held = null;
      }
    },
    onMessage: (cb) =>
      store.onAdded(`${path(code)}/sig/${other}`, (v) => {
        let msg: unknown;
        try {
          msg = JSON.parse(String(v));
        } catch {
          return; // mensagem estragada: ignora
        }
        cb(msg);
      }),
  };
}

/** Deixa registrado que os dois estiveram nesta sala (ver o cabeçalho). Tenta de novo em segundo plano; nunca atrapalha a partida. */
async function markMet(store: SignalStore, code: string, peer: string, open: () => boolean): Promise<void> {
  for (let i = 0; i < 6 && open(); i++) {
    try {
      // Já registrado (voltou para a mesma sala): a regra recusa repetir, e não faz falta.
      return await store.set(`met/${store.uid}/${peer}/${code}`, store.stamp());
    } catch (e) {
      if (e instanceof Error && e.message === 'refused' && i > 1) return;
      await wait(400 * (i + 1));
    }
  }
}

/** `blocked`: quem este jogador bloqueou não fica na sala (`onBlocked` avisa), e a espera continua. */
export async function createRoom(store: SignalStore, o: { version: string; rng?: SeededRng; blocked?: (uid: string) => boolean; onBlocked?: () => void }): Promise<HostRoom> {
  const r = o.rng ?? new SeededRng((Date.now() ^ Math.floor(Math.random() * 4294967296)) >>> 0);
  for (let tries = 0; tries < 20; tries++) {
    const code = makeCode(r);
    const rec: RoomRecord = { host: store.uid, seed: Math.floor(r.next() * 4294967296) >>> 0, version: o.version, at: store.stamp() };
    const res = await store
      .transact<RoomRecord>(infoPath(code), (cur) => (cur ? undefined : rec))
      .catch((e) => {
        // O banco demorou e a sala ainda pode nascer depois: não deixa sobra.
        void store.remove(path(code)).catch(() => {});
        throw e;
      });
    if (!res.committed) {
      if (res.value && expired(res.value)) void store.remove(path(code)).catch(() => {});
      continue;
    }
    let closed = false;
    let disarm = () => {};
    const arm = async () => {
      disarm();
      const off = await store.removeOnDisconnect(path(code));
      if (closed) off();
      else disarm = off;
    };
    try {
      await arm();
    } catch (e) {
      void store.remove(path(code)).catch(() => {});
      throw e;
    }
    // A internet de quem criou oscilou (wi-fi → 4G, celular bloqueado): o servidor apaga a sala (removeOnDisconnect),
    // mas este jogo voltou. Refaz a sala igual, com o mesmo amigo: o código continua valendo e a partida ainda tem
    // por onde combinar o caminho novo (V4).
    let guest: string | undefined;
    let healing = false;
    const heal = async () => {
      if (healing) return;
      healing = true;
      for (let i = 0; i < 10 && !closed; i++) {
        try {
          const back: RoomRecord = { ...rec, at: store.stamp(), ...(guest ? { guest } : {}) };
          const r2 = await store.transact<RoomRecord>(infoPath(code), (cur) => (cur ? undefined : back));
          if (closed) void store.remove(path(code)).catch(() => {});
          else if (r2.value?.host === store.uid) await arm();
          break;
        } catch {
          await wait(500 * (i + 1));
        }
      }
      healing = false;
    };
    const renew = setInterval(() => !closed && !guest && void store.set(`${infoPath(code)}/at`, store.stamp()).catch(() => {}), RENEW_MS);
    (renew as { unref?: () => void }).unref?.();
    const offInfo = store.onValue<RoomRecord>(infoPath(code), (v) => {
      if (closed) return;
      if (v) guest = v.guest;
      else void heal();
    });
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
      signal: channel(store, code, 'host', () => !closed),
      peer: () => guest ?? '',
      close: async () => {
        stopAll();
        if (closed) return;
        closed = true;
        clearInterval(renew);
        offInfo();
        disarm();
        await store.remove(path(code)).catch(() => {});
      },
      stop: stopAll,
      waitGuest: () =>
        new Promise<void>((resolve, reject) => {
          if (stopped) return reject(new RoomError('cancelled'));
          const w = { off: () => {}, fail: reject };
          waits.push(w);
          w.off = store.onValue<string>(`${infoPath(code)}/guest`, (g) => {
            if (!g) return;
            if (o.blocked?.(g)) {
              guest = undefined;
              void store.remove(`${infoPath(code)}/guest`).catch(() => {});
              o.onBlocked?.();
              return;
            }
            guest = g;
            void markMet(store, code, g, () => !closed);
            w.off();
            waits.splice(waits.indexOf(w), 1);
            resolve();
          });
        }),
    };
  }
  throw new RoomError('busy');
}

export async function joinRoom(store: SignalStore, rawCode: string, o: { version: string; blocked?: (uid: string) => boolean }): Promise<Room> {
  const code = normalizeCode(rawCode);
  if (code.length !== CODE_LEN) throw new RoomError('not-found');
  // Lê primeiro e só depois ocupa o lugar: escrever numa sala que não existe é recusado pelas regras, e a recusa
  // parecia falta de internet em vez de "sala não encontrada".
  const room = await store.get<RoomRecord>(infoPath(code));
  if (!room) throw new RoomError('not-found');
  if (expired(room)) {
    void store.remove(path(code)).catch(() => {});
    throw new RoomError('not-found');
  }
  if (room.version !== o.version) throw new RoomError('version');
  if (o.blocked?.(room.host)) throw new RoomError('blocked');
  const seat = `${infoPath(code)}/guest`;
  const res = await store
    .transact<string>(seat, (cur) => (cur && cur !== store.uid ? undefined : store.uid))
    .catch((e: unknown) => {
      // A sala fechou neste meio-tempo.
      throw e instanceof Error && e.message === 'refused' ? new RoomError('not-found') : e;
    });
  if (!res.committed) throw new RoomError('full');
  let closed = false;
  void markMet(store, code, room.host, () => !closed);
  return {
    code,
    seed: room.seed,
    seat: 1,
    peer: () => room.host,
    signal: channel(store, code, 'guest', () => !closed),
    close: async () => {
      if (closed) return;
      closed = true;
      await store.remove(seat).catch(() => {});
    },
  };
}
