import { describe, expect, it } from 'vitest';
import { MemoryStore } from './memstore';
import { CODE_ALPHABET, createRoom, joinRoom, makeCode, normalizeCode, ROOM_TTL_MS, RoomError } from './room';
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

  it('a internet de quem criou oscila: a sala se refaz com o mesmo código, a mesma semente e o mesmo amigo', async () => {
    const db = new MemoryStore();
    const ana = db.as('ana');
    const host = await createRoom(ana, { version: 'v1', rng: new SeededRng(1) });
    await joinRoom(db.as('bia'), host.code, { version: 'v1' });
    await flush();
    db.disconnect('ana', true);
    await flush();
    const info = await ana.get<{ guest: string; seed: number }>(`rooms/${host.code}/info`);
    expect(info).toMatchObject({ guest: 'bia', seed: host.seed });
    // Continua armada: se cair de novo e não voltar, some. Fechada, não se refaz.
    await host.close();
    await flush();
    expect(await ana.get(`rooms/${host.code}`)).toBe(null);
  });

  it('sala velha (sobra): quem tenta entrar não acha, e ela é apagada', async () => {
    const db = new MemoryStore();
    const bia = db.as('bia');
    await bia.set('rooms/ABCDE/info', { host: 'x', seed: 1, version: 'v1', at: Date.now() - ROOM_TTL_MS - 1000 });
    await expect(joinRoom(bia, 'ABCDE', { version: 'v1' })).rejects.toEqual(new RoomError('not-found'));
    await flush();
    expect(await bia.get('rooms/ABCDE')).toBe(null);
  });

  it('a sinalização recusada por instantes tenta de novo, na ordem', async () => {
    const db = new MemoryStore();
    const ana = db.as('ana');
    let refuse = 2;
    const shaky = { ...ana, push: (p: string, v: unknown) => (refuse-- > 0 ? Promise.reject(new Error('refused')) : ana.push(p, v)) };
    const host = await createRoom(shaky, { version: 'v1', rng: new SeededRng(1) });
    const guest = await joinRoom(db.as('bia'), host.code, { version: 'v1' });
    const got: unknown[] = [];
    guest.signal.onMessage((m) => got.push(m));
    await Promise.all([host.signal.send('oferta'), host.signal.send('ice 1')]);
    await host.signal.send('ice 2');
    await flush();
    expect(got).toEqual(['oferta', 'ice 1', 'ice 2']);
  });

  it('fechar com o banco recusando não estoura', async () => {
    const db = new MemoryStore();
    const no = () => Promise.reject(new Error('refused'));
    const host = await createRoom({ ...db.as('ana'), remove: no }, { version: 'v1', rng: new SeededRng(1) });
    const guest = await joinRoom({ ...db.as('bia'), remove: no }, host.code, { version: 'v1' });
    await expect(guest.close()).resolves.toBeUndefined();
    await expect(host.close()).resolves.toBeUndefined();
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
