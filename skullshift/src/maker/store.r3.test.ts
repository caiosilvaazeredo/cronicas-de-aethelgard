import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MAKER_BUDGET, MAKER_KEY, authorProven, blankLevel, clearMaker, getMaker, importMaker, importMakerWhy, makerLevels, makerOverBudget, makerUids, putMaker, setMakerFav, shareEd } from './store';

const mem = new Map<string, string>();
/** Cota do navegador (~5 M letras por origem). */
const QUOTA = 5_000_000;
const used = () => [...mem.values()].reduce((n, v) => n + v.length, 0);
const getItem = vi.fn((k: string) => mem.get(k) ?? null);
(globalThis as unknown as { window: unknown }).window = {
  localStorage: {
    getItem,
    setItem: (k: string, v: string) => {
      if (used() - (mem.get(k)?.length ?? 0) + v.length > QUOTA) throw new Error('QuotaExceededError');
      mem.set(k, v);
    },
    removeItem: (k: string) => void mem.delete(k),
  },
};
const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x));

/** Fase grande e válida (letreiros longos nos cenários). */
const big = (n: string, screens = 30) => {
  const ed = blankLevel('campo', n).ed;
  ed.screens = Array.from({ length: screens }, (_, i) => ({ segments: [[0, 20, 0]], sign: [3, `${n} ${i} ${'x'.repeat(60)}`] })) as never;
  return ed;
};

describe('O3: hub leve', () => {
  beforeEach(() => {
    mem.clear();
    getItem.mockClear();
  });

  it('20 getMaker fazem 1 JSON.parse (cache pelo texto bruto)', () => {
    const lv = blankLevel('campo', 'A');
    putMaker(lv);
    for (let i = 0; i < 5; i++) putMaker(blankLevel('praia', `B${i}`));
    // Texto mudado por fora: a primeira leitura relê, as outras usam o cache.
    mem.set(MAKER_KEY, `${mem.get(MAKER_KEY)!} `);
    const spy = vi.spyOn(JSON, 'parse');
    for (let i = 0; i < 20; i++) expect(getMaker(lv.uid)?.name).toBe('A');
    expect(spy).toHaveBeenCalledTimes(1);
    spy.mockRestore();
  });

  it('mudar o objeto devolvido não muda o guardado; gravar atualiza o cache', () => {
    const lv = blankLevel('campo', 'A');
    putMaker(lv);
    const g = getMaker(lv.uid)!;
    g.name = 'mexido';
    g.ed.screens.push({ segments: [] } as never);
    expect(getMaker(lv.uid)!.name).toBe('A');
    expect(getMaker(lv.uid)!.ed.screens).toHaveLength(3);
    setMakerFav(lv.uid, true);
    expect(getMaker(lv.uid)!.fav).toBe(true);
    expect(JSON.parse(mem.get(MAKER_KEY)!)[0].fav).toBe(true);
    expect(makerUids().has(lv.uid)).toBe(true);
    // Outra aba apagou tudo: o texto mudou, a lista também.
    mem.set(MAKER_KEY, '[]');
    expect(getMaker(lv.uid)).toBeUndefined();
    expect(makerLevels()).toEqual([]);
  });

  it('importação que passaria de 2 M é recusada (full) e o save do coop continua gravando', async () => {
    // Uma fase de uma versão mais nova (esta não abre, fica guardada crua) já ocupa quase tudo.
    mem.set(MAKER_KEY, JSON.stringify([{ uid: 'novo', futuro: 'x'.repeat(MAKER_BUDGET - 2500) }]));
    expect(importMakerWhy(blankLevel('campo', 'Pequena').ed)).toMatchObject({ lv: { name: 'Pequena' } });
    const r = importMakerWhy(big('Grande'));
    expect(r).toEqual({ err: 'full' });
    expect(makerOverBudget()).toBe(true);
    expect(mem.get(MAKER_KEY)!.length).toBeLessThanOrEqual(MAKER_BUDGET);
    // Mudar uma fase que já está (sem crescer) continua valendo.
    const first = makerLevels()[0];
    expect(setMakerFav(first.uid, true)).toBe(true);
    expect(makerOverBudget()).toBe(false);
    expect(JSON.parse(mem.get(MAKER_KEY)!).some((x: { uid: string }) => x.uid === 'novo')).toBe(true);
    const { saveCoop, loadCoop } = await import('../game/coopsave');
    saveCoop({ ...loadCoop(), done: ['coop_1'] } as never);
    expect(loadCoop().done).toContain('coop_1');
    expect([...mem.keys()].some((k) => k.includes('coop'))).toBe(true);
  });
});

describe('O2: prova honesta', () => {
  beforeEach(() => mem.clear());

  it('código com uma peça desconhecida entra com cleared: false (pruned)', () => {
    const mine = blankLevel('campo', 'Do autor');
    putMaker(mine);
    clearMaker(mine.uid, 1000);
    const shared = shareEd(mine.uid)!;
    mem.clear();
    const bad = clone(shared);
    (bad.screens[0] as { enemies?: unknown[] }).enemies = [[3, 'X!']];
    const lv = importMaker(bad, 'maker')!;
    expect(lv.pruned).toBe(true);
    expect(lv.cleared).toBe(false);
    expect(authorProven(lv)).toBe(false);
    mem.clear();
    const ok = importMaker(clone(shared), 'maker')!;
    expect(ok.cleared).toBe(true);
    expect(authorProven(ok)).toBe(true);
  });
});
