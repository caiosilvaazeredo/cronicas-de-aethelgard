/**
 * O SDK de verdade contra os emuladores do Firebase (com as regras do projeto): sala, entrada, sinalização, queda e
 * volta. Só roda com os emuladores ligados: EMU=1 npx vitest run src/net/firebase.emu.test.ts (docs/online/LIGAR.md).
 */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { getApp } from 'firebase/app';
import { getDatabase, goOffline, goOnline } from 'firebase/database';
import { EMULATOR, openFirebase } from './firebase';
import { createRoom, joinRoom, type RoomError } from './room';
import type { SignalStore } from './store';

const on = (globalThis as { process?: { env: Record<string, string> } }).process?.env.EMU === '1';
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const kind = (p: Promise<unknown>) => p.then(() => 'ok', (e: RoomError) => e.kind ?? e.message);
const net = (who: string) => getDatabase(getApp(who));

describe.runIf(on)('Firebase de verdade (emulador)', () => {
  let ana: SignalStore;
  let bia: SignalStore;
  let caio: SignalStore;
  beforeAll(async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    [ana, bia, caio] = await Promise.all(['ana', 'bia', 'caio'].map((n) => openFirebase(EMULATOR.cfg, true, n)));
  }, 20000);
  afterAll(() => ['ana', 'bia', 'caio'].forEach((n) => goOffline(net(n))));

  it('sala que não existe: "não encontrada", e não "sem internet"', async () => {
    expect(await kind(joinRoom(bia, 'ZZZZZ', { version: 'v' }))).toBe('not-found');
  });

  it('cria, entra, recusa versão e sala cheia, conversa nos dois sentidos e fecha', async () => {
    const h = await createRoom(ana, { version: 'v' });
    expect(await kind(joinRoom(bia, h.code, { version: 'outra' }))).toBe('version');
    const waiting = h.waitGuest();
    const g = await joinRoom(bia, h.code, { version: 'v' });
    await waiting;
    expect(g.seed).toBe(h.seed);
    expect(await kind(joinRoom(caio, h.code, { version: 'v' }))).toBe('full');
    await expect(caio.get(`rooms/${h.code}/sig`)).rejects.toThrow('refused');
    const atH: unknown[] = [];
    const atG: unknown[] = [];
    await h.signal.send({ n: 1 });
    h.signal.onMessage((m) => atH.push(m));
    g.signal.onMessage((m) => atG.push(m));
    await h.signal.send({ n: 2, nada: null });
    await g.signal.send({ ice: 'x' });
    await sleep(200);
    expect(atG).toEqual([{ n: 1 }, { n: 2, nada: null }]);
    expect(atH).toEqual([{ ice: 'x' }]);
    await h.close();
    await g.close(); // a sala já não existe: não pode estourar
    expect(await bia.get(`rooms/${h.code}/info`)).toBe(null);
  });

  it('o amigo sai e outro entra no lugar', async () => {
    const h = await createRoom(ana, { version: 'v' });
    await (await joinRoom(bia, h.code, { version: 'v' })).close();
    expect(await kind(joinRoom(caio, h.code, { version: 'v' }))).toBe('ok');
    await h.close();
  });

  it('quem criou cai de vez: o servidor apaga a sala', async () => {
    const dora = await openFirebase(EMULATOR.cfg, true, 'dora');
    const h = await createRoom(dora, { version: 'v' });
    goOffline(net('dora'));
    await sleep(700);
    expect(await bia.get(`rooms/${h.code}/info`)).toBe(null);
    await h.close().catch(() => {});
  }, 20000);

  it('esperando o amigo, a internet de quem criou oscila: o mesmo código volta a valer', async () => {
    const h = await createRoom(ana, { version: 'v' });
    const waiting = h.waitGuest();
    goOffline(net('ana'));
    await sleep(500);
    goOnline(net('ana'));
    await sleep(2500);
    expect(await kind(joinRoom(bia, h.code, { version: 'v' }))).toBe('ok');
    await waiting;
    await h.close();
  }, 20000);

  it('no meio da partida, oscila quem criou e depois quem entrou: a sinalização continua nos dois sentidos', async () => {
    const h = await createRoom(ana, { version: 'v' });
    const waiting = h.waitGuest();
    const g = await joinRoom(bia, h.code, { version: 'v' });
    await waiting;
    const atH: unknown[] = [];
    const atG: unknown[] = [];
    h.signal.onMessage((m) => atH.push(m));
    g.signal.onMessage((m) => atG.push(m));
    await h.signal.send({ n: 1 });
    for (const who of ['ana', 'bia']) {
      goOffline(net(who));
      await sleep(400);
      goOnline(net(who));
      // Sem esperar: a oferta do reinício do ICE sai assim que a rede muda.
      await Promise.all([h.signal.send({ oferta: who }), h.signal.send({ ice: who })]);
      await g.signal.send({ resposta: who });
      await sleep(1500);
    }
    expect(atG).toEqual([{ n: 1 }, { oferta: 'ana' }, { ice: 'ana' }, { oferta: 'bia' }, { ice: 'bia' }]);
    expect(atH).toEqual([{ resposta: 'ana' }, { resposta: 'bia' }]);
    expect(await kind(joinRoom(caio, h.code, { version: 'v' }))).toBe('full');
    await h.close();
    await sleep(300);
    expect(await bia.get(`rooms/${h.code}/info`)).toBe(null); // e não se refaz depois de fechada
  }, 40000);
});
