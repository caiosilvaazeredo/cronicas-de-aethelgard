import { beforeEach, describe, expect, it, vi } from 'vitest';

const warned: unknown[] = [];
vi.mock('./health', () => ({ storageFailed: (e: unknown) => warned.push(e) }));

class FakeStorage {
  data = new Map<string, string>();
  full = false;
  getItem(k: string): string | null {
    return this.data.get(k) ?? null;
  }
  setItem(k: string, v: string): void {
    if (this.full) throw Object.assign(new Error('quota'), { name: 'QuotaExceededError' });
    this.data.set(k, String(v));
  }
  removeItem(k: string): void {
    this.data.delete(k);
  }
}

type M = typeof import('./coopsave');
let S: M;
let store: FakeStorage;

beforeEach(async () => {
  store = new FakeStorage();
  (globalThis as unknown as { window: unknown }).window = { localStorage: store };
  warned.length = 0;
  vi.resetModules();
  S = await import('./coopsave');
});

describe('coopsave', () => {
  it('começa com o padrão e só coop_1 aberta', () => {
    const s = S.loadCoop();
    expect(s).toEqual({ v: 1, done: [], diff: 'normal', seenIntro: false });
    expect(S.coopUnlocked('coop_1')).toBe(true);
    expect(S.coopUnlocked('coop_2')).toBe(false);
    expect(S.coopUnlocked('coop_boss')).toBe(false);
  });

  it('cada fase libera a seguinte; coop_3 libera coop_4 e o chefe', () => {
    S.markCoopDone('coop_1');
    expect(S.coopUnlocked('coop_2')).toBe(true);
    expect(S.coopUnlocked('coop_3')).toBe(false);
    S.markCoopDone('coop_2');
    S.markCoopDone('coop_3');
    expect(S.coopUnlocked('coop_4')).toBe(true);
    expect(S.coopUnlocked('coop_boss')).toBe(true);
    expect(S.coopFinished()).toBe(false);
    S.markCoopDone('coop_boss');
    expect(S.coopFinished()).toBe(true);
    expect(S.loadCoop().done).toEqual(['coop_1', 'coop_2', 'coop_3', 'coop_boss']);
  });

  it('save de antes da coop_4: troll vencido continua valendo e a fase nova aparece aberta', () => {
    store.data.set(S.COOP_SAVE_KEY, JSON.stringify({ v: 1, done: ['coop_1', 'coop_2', 'coop_3', 'coop_boss'], diff: 'hard', seenIntro: true, best: { coop_boss: 81 } }));
    expect(S.loadCoop()).toEqual({ v: 1, done: ['coop_1', 'coop_2', 'coop_3', 'coop_boss'], diff: 'hard', seenIntro: true, best: { coop_boss: 81 } });
    expect(S.coopFinished()).toBe(true);
    expect(S.coopUnlocked('coop_4')).toBe(true);
    S.markCoopDone('coop_4', 100);
    S.markCoopGift('coop_4', 1);
    expect(S.loadCoop().done).toEqual(['coop_1', 'coop_2', 'coop_3', 'coop_4', 'coop_boss']);
    expect(S.loadCoop().gifts).toEqual({ coop_4: [1] });
  });

  it('usa chave própria e não toca nos saves da história', () => {
    store.data.set('skullshift.save.0', '{"completed":3}');
    S.markCoopDone('coop_1', 100);
    expect([...store.data.keys()].sort()).toEqual(['skullshift.coop.v1', 'skullshift.save.0']);
    expect(store.data.get('skullshift.save.0')).toBe('{"completed":3}');
  });

  it('guarda o melhor tempo', () => {
    S.markCoopDone('coop_1', 120);
    S.markCoopDone('coop_1', 150);
    expect(S.loadCoop().best?.coop_1).toBe(120);
    S.markCoopDone('coop_1', 99.94);
    expect(S.loadCoop().best?.coop_1).toBe(99.9);
  });

  it('lê JSON ruim e campos estranhos sem quebrar', () => {
    store.data.set(S.COOP_SAVE_KEY, '{oops');
    expect(S.loadCoop().done).toEqual([]);
    store.data.set(S.COOP_SAVE_KEY, JSON.stringify({ done: ['coop_3', 'x', 7, 'coop_1'], diff: 'insane', seenIntro: 1, best: { coop_1: -3, coop_2: 50, zz: 4 } }));
    expect(S.loadCoop()).toEqual({ v: 1, done: ['coop_1', 'coop_3'], diff: 'normal', seenIntro: false, best: { coop_2: 50 } });
  });

  it('dificuldade e abertura vista persistem', () => {
    S.setCoopDiff('hard');
    S.markCoopIntroSeen();
    const s = S.loadCoop();
    expect(s.diff).toBe('hard');
    expect(s.seenIntro).toBe(true);
  });

  it('presentes: guardados por fase, sem repetir, e saneados', () => {
    S.markCoopGift('coop_2', 2);
    S.markCoopGift('coop_2', 0);
    S.markCoopGift('coop_2', 2);
    S.markCoopDone('coop_2', 80);
    expect(S.loadCoop().gifts).toEqual({ coop_2: [0, 2] });
    store.data.set(S.COOP_SAVE_KEY, JSON.stringify({ gifts: { coop_1: [0, 9, -1, 'a', 1.5], zz: [1], coop_3: 'x' } }));
    expect(S.loadCoop().gifts).toEqual({ coop_1: [0] });
  });

  it('gravação recusada: avisa e segue na memória', () => {
    store.full = true;
    S.markCoopDone('coop_1');
    expect(warned.length).toBe(1);
    expect(S.coopUnlocked('coop_2')).toBe(true);
  });

  it('sem window: funciona só na memória', async () => {
    delete (globalThis as unknown as { window?: unknown }).window;
    vi.resetModules();
    const T: M = await import('./coopsave');
    T.markCoopDone('coop_1');
    expect(T.loadCoop().done).toEqual(['coop_1']);
  });
});
