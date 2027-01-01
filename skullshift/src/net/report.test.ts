import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { EVIDENCE_MAX, type MatchEvidence } from './evidence';
import { MemoryStore } from './memstore';
import { APPEAL_MAX, block, blockedList, buildReport, cleanText, isBlocked, NOTE_MAX, readBan, REASONS, sendAppeal, sendReport, unblock, type Encounter, type ReportError } from './report';
import { createRoom, joinRoom, type RoomError } from './room';
import type { SignalStore } from './store';

const proof: MatchEvidence = { v: 1, build: 'b', proto: 5, mode: 'versus', level: 'f1', seed: 7, me: 0, setup: { delay: 4, loadouts: [[], []] }, frames: 2, inputs: [[0, 2], [1, 2]], sums: [], suspicions: [] };
const enc = (store: SignalStore, o: Partial<Encounter> = {}): Encounter => ({ store, code: 'AB3CD', peer: 'bia', name: () => 'Bia', mode: () => 'versus', left: () => null, proof: () => proof, ...o });
const kind = (p: Promise<unknown>) => p.then(() => 'ok', (e: ReportError | RoomError) => e.kind);
const tick = () => new Promise((r) => setTimeout(r, 20));
/** Banco que recusa, como as regras, as `n` primeiras escritas da denúncia. */
const refusing = (s: SignalStore, n: number, msg = 'refused'): SignalStore & { tried: Array<Record<string, { n?: number }>> } => {
  const tried: Array<Record<string, { n?: number }>> = [];
  return { ...s, tried, update: async (v) => (tried.push(v as never), tried.length <= n ? Promise.reject(new Error(msg)) : s.update(v)) };
};

describe('o que vai na denúncia', () => {
  const s = new MemoryStore().as('ana');
  it('leva só o necessário; o nome do outro, só quando o motivo é o nome', () => {
    const r = buildReport(enc(s), 'cheat', '  oi \n\u0007 tudo  ');
    expect(Object.keys(r).sort()).toEqual(['at', 'build', 'mode', 'note', 'proof', 'reason', 'v']);
    expect(r.note).toBe('oi tudo');
    expect(JSON.parse(r.proof!)).toEqual(proof);
    expect(buildReport(enc(s), 'name').name).toBe('Bia');
  });
  it('sem partida, ou com a prova estragada, a denúncia sai do mesmo jeito', () => {
    expect(buildReport(enc(s, { proof: () => null }), 'quit')).not.toHaveProperty('proof');
    const boom = () => {
      throw new Error('x');
    };
    expect(buildReport(enc(s, { proof: boom, left: () => 'bye' }), 'quit')).toMatchObject({ reason: 'quit', left: 'bye' });
  });
  it('o comentário cabe no limite do banco sem cortar um emoji ao meio', () => {
    const c = cleanText('a' + '😀'.repeat(100));
    expect(c.length).toBeLessThanOrEqual(NOTE_MAX);
    expect(c.endsWith('😀')).toBe(true);
    expect(cleanText(undefined)).toBe('');
  });
  it('os limites e os motivos são os das regras do banco', () => {
    const rules = readFileSync('firebase/database.rules.json', 'utf8');
    for (const n of [NOTE_MAX, APPEAL_MAX, EVIDENCE_MAX]) expect(rules).toContain(`<= ${n}"`);
    expect(rules).toContain(`/^(${REASONS.map((r) => r.id).join('|')})$/`);
  });
});

describe('envio', () => {
  it('grava a denúncia e o contador juntos, e não manda a segunda', async () => {
    const s = new MemoryStore().as('ana');
    const e = enc(s);
    await sendReport(e, buildReport(e, 'cheat'));
    expect(await s.get('reports/ana/bia/AB3CD')).toMatchObject({ v: 1, reason: 'cheat' });
    expect(await s.get('reportRate/ana')).toMatchObject({ n: 1 });
    expect(await kind(sendReport(e, buildReport(e, 'cheat')))).toBe('twice');
    const other = enc(s, { code: 'ZZZZZ' });
    await sendReport(other, buildReport(other, 'other'));
    expect(await s.get('reportRate/ana')).toMatchObject({ n: 2 });
  });
  it('relógio do aparelho errado: recusado de um jeito, tenta do outro', async () => {
    const m = new MemoryStore().as('ana');
    await m.set('reportRate/ana', { at: Date.now() - 2 * 86400000, since: Date.now() - 2 * 86400000, n: 4 });
    const s = refusing(m, 1);
    await sendReport(enc(s), buildReport(enc(s), 'cheat'));
    expect(s.tried.map((t) => t['reportRate/ana'].n)).toEqual([1, 5]);
  });
  it('diz por que não foi: cedo demais, dez no dia, recusada, sem internet', async () => {
    const m = new MemoryStore().as('ana');
    const s = refusing(m, 99);
    const go = () => kind(sendReport(enc(s), buildReport(enc(s), 'cheat')));
    expect(await go()).toBe('refused');
    await m.set('reportRate/ana', { at: Date.now() - 5000, since: Date.now() - 5000, n: 1 });
    expect(await go()).toBe('wait');
    await m.set('reportRate/ana', { at: Date.now() - 600000, since: Date.now() - 900000, n: 10 });
    expect(await go()).toBe('limit');
    const off = refusing(m, 99, 'offline');
    expect(await kind(sendReport(enc(off), buildReport(enc(off), 'cheat')))).toBe('offline');
  });
});

describe('bloqueio', () => {
  const g = globalThis as unknown as { localStorage?: unknown };
  const old = g.localStorage;
  let box: Record<string, string> = {};
  beforeEach(() => {
    box = {};
    g.localStorage = { getItem: (k: string) => box[k] ?? null, setItem: (k: string, v: string) => void (box[k] = v) };
  });
  afterEach(() => void (g.localStorage = old));

  it('bloqueia uma vez só, lista e desbloqueia', () => {
    block('bia', 'Bia');
    block('bia', 'Bia 2');
    block('', 'ninguém');
    expect(blockedList().map((b) => b.name)).toEqual(['Bia 2']);
    unblock('bia');
    expect(isBlocked('bia')).toBe(false);
    box['skullshift.blocked'] = '{estragado';
    expect(blockedList()).toEqual([]);
  });
  it('navegador que não grava: vale até fechar', () => {
    (g.localStorage as { setItem: unknown }).setItem = () => {
      throw new Error('cheio');
    };
    block('bia', 'Bia');
    expect(isBlocked('bia')).toBe(true);
    (g.localStorage as { setItem: unknown }).setItem = (k: string, v: string) => void (box[k] = v);
    unblock('bia');
    expect(isBlocked('bia')).toBe(false);
  });
  it('não entra na sala de quem bloqueou, e não ocupa o lugar', async () => {
    const db = new MemoryStore();
    const h = await createRoom(db.as('bia'), { version: 'v' });
    expect(await kind(joinRoom(db.as('ana'), h.code, { version: 'v', blocked: (u) => u === 'bia' }))).toBe('blocked');
    expect(await db.as('ana').get(`rooms/${h.code}/info/guest`)).toBe(null);
    await h.close();
  });
  it('quem criou: o bloqueado sai da sala e a espera continua para outro', async () => {
    const db = new MemoryStore();
    let warned = 0;
    const h = await createRoom(db.as('ana'), { version: 'v', blocked: (u) => u === 'bia', onBlocked: () => warned++ });
    const waiting = h.waitGuest();
    await joinRoom(db.as('bia'), h.code, { version: 'v' });
    await tick();
    expect(warned).toBe(1);
    expect(await db.as('ana').get(`rooms/${h.code}/info/guest`)).toBe(null);
    await joinRoom(db.as('caio'), h.code, { version: 'v' });
    await waiting;
    expect(h.peer()).toBe('caio');
    await tick();
    expect(await db.as('ana').get(`met/ana/caio/${h.code}`)).toEqual(expect.any(Number));
    expect(await db.as('ana').get(`met/caio/ana/${h.code}`)).toEqual(expect.any(Number));
    expect(await db.as('ana').get('met/ana/bia')).toBe(null);
    await h.close();
  });
});

describe('suspensão', () => {
  it('lê a que vale, ignora a vencida e a estragada, e contesta uma vez pelo caso', async () => {
    const db = new MemoryStore();
    const s = db.as('bia');
    expect(await readBan(s)).toBe(null);
    await s.set('bans/bia', { until: Date.now() - 1, reason: 'cheat', case: 'c1' });
    expect(await readBan(s)).toBe(null);
    await s.set('bans/bia', { until: 'sempre' });
    expect(await readBan(s)).toBe(null);
    await s.set('bans/bia', { until: Date.now() + 1000, reason: '<b>', case: 'c1' });
    const ban = (await readBan(s))!;
    expect(ban).toMatchObject({ reason: 'other', case: 'c1' });
    expect(await sendAppeal(s, ban, '   ')).toBe(false);
    expect(await sendAppeal(s, ban, 'não fui eu')).toBe(true);
    expect(await s.get('appeals/bia/c1')).toMatchObject({ text: 'não fui eu' });
  });
  it('se o banco não responde à pergunta, não inventa suspensão', async () => {
    const s = { ...new MemoryStore().as('bia'), get: () => Promise.reject(new Error('server')) } as SignalStore;
    expect(await readBan(s)).toBe(null);
  });
});
