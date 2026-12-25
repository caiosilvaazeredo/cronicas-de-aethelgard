import { describe, expect, it } from 'vitest';
import { MemoryStore } from './memstore';
import { CODE_ALPHABET, createRoom, joinRoom, makeCode, normalizeCode, RoomError } from './room';
import { SeededRng } from './rng';

const flush = () => new Promise((r) => setTimeout(r, 0));

describe('código da sala', () => {
  it('tem 5 letras de um alfabeto sem as confusas (0/O, 1/I/L)', () => {
    const r = new SeededRng(3);
    for (let i = 0; i < 200; i++) {
      const c = makeCode(r);
      expect(c).toMatch(/^[A-Z0-9]{5}$/);
      for (const ch of c) expect(CODE_ALPHABET).toContain(ch);
    }
    for (const bad of ['0', 'O', '1', 'I', 'L']) expect(CODE_ALPHABET).not.toContain(bad);
  });

  it('normaliza o que o jogador digita', () => {
    expect(normalizeCode('  ab c-d e ')).toBe('ABCDE');
  });
});

describe('sala amigável', () => {
  it('quem cria e quem entra recebem a mesma semente; quem criou fica sabendo', async () => {
    const db = new MemoryStore();
    const host = await createRoom(db.as('ana'), { version: 'v1', rng: new SeededRng(1) });
    let joined = false;
    void host.waitGuest().then(() => (joined = true));
    const guest = await joinRoom(db.as('bia'), host.code, { version: 'v1' });
    await flush();
    expect(joined).toBe(true);
    expect(guest.seed).toBe(host.seed);
    expect(guest.code).toBe(host.code);
  });

  it('código que não existe', async () => {
    const db = new MemoryStore();
    await expect(joinRoom(db.as('bia'), 'ABCDE', { version: 'v1' })).rejects.toEqual(new RoomError('not-found'));
  });

  it('sala cheia', async () => {
    const db = new MemoryStore();
    const host = await createRoom(db.as('ana'), { version: 'v1', rng: new SeededRng(1) });
    await joinRoom(db.as('bia'), host.code, { version: 'v1' });
    await expect(joinRoom(db.as('caio'), host.code, { version: 'v1' })).rejects.toEqual(new RoomError('full'));
  });

  it('versões diferentes do jogo não jogam juntas (a simulação tem que ser idêntica)', async () => {
    const db = new MemoryStore();
    const host = await createRoom(db.as('ana'), { version: 'v1', rng: new SeededRng(1) });
    await expect(joinRoom(db.as('bia'), host.code, { version: 'v2' })).rejects.toEqual(new RoomError('version'));
  });

  it('código já usado: sorteia outro', async () => {
    const db = new MemoryStore();
    const first = makeCode(new SeededRng(5));
    await createRoom(db.as('x'), { version: 'v1', rng: new SeededRng(5) });
    const second = await createRoom(db.as('y'), { version: 'v1', rng: new SeededRng(5) });
    expect(second.code).not.toBe(first);
  });

  it('mensagens de sinalização chegam ao outro, em ordem, e nunca voltam para quem mandou', async () => {
    const db = new MemoryStore();
    const host = await createRoom(db.as('ana'), { version: 'v1', rng: new SeededRng(1) });
    const guest = await joinRoom(db.as('bia'), host.code, { version: 'v1' });
    const atHost: unknown[] = [];
    const atGuest: unknown[] = [];
    host.signal.onMessage((m) => atHost.push(m));
    guest.signal.onMessage((m) => atGuest.push(m));
    await host.signal.send({ n: 1 });
    await host.signal.send({ n: 2 });
    await guest.signal.send({ ok: true });
    await flush();
    expect(atGuest).toEqual([{ n: 1 }, { n: 2 }]);
    expect(atHost).toEqual([{ ok: true }]);
  });

  it('mensagens mandadas antes do outro escutar não se perdem', async () => {
    const db = new MemoryStore();
    const host = await createRoom(db.as('ana'), { version: 'v1', rng: new SeededRng(1) });
    const guest = await joinRoom(db.as('bia'), host.code, { version: 'v1' });
    await guest.signal.send({ early: 1 });
    const got: unknown[] = [];
    host.signal.onMessage((m) => got.push(m));
    await flush();
    expect(got).toEqual([{ early: 1 }]);
  });

  it('fechar a sala apaga tudo dela', async () => {
    const db = new MemoryStore();
    const host = await createRoom(db.as('ana'), { version: 'v1', rng: new SeededRng(1) });
    await host.close();
    await expect(joinRoom(db.as('bia'), host.code, { version: 'v1' })).rejects.toEqual(new RoomError('not-found'));
  });

  it('se quem criou cair, a sala some (removeOnDisconnect)', async () => {
    const db = new MemoryStore();
    const store = db.as('ana');
    const host = await createRoom(store, { version: 'v1', rng: new SeededRng(1) });
    db.disconnect('ana');
    await expect(joinRoom(db.as('bia'), host.code, { version: 'v1' })).rejects.toEqual(new RoomError('not-found'));
  });

  it('cancelar a espera: waitGuest falha com "cancelled" e um amigo que chegue depois não conta', async () => {
    const db = new MemoryStore();
    const host = await createRoom(db.as('ana'), { version: 'v1', rng: new SeededRng(1) });
    let joined = false;
    const p = host.waitGuest().then(() => (joined = true));
    host.stop();
    await expect(p).rejects.toEqual(new RoomError('cancelled'));
    await host.close();
    await expect(joinRoom(db.as('bia'), host.code, { version: 'v1' })).rejects.toEqual(new RoomError('not-found'));
    await flush();
    expect(joined).toBe(false);
  });
});
