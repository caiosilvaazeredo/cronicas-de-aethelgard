import { beforeEach, describe, expect, it } from 'vitest';
import { ENDLESS_KEY, ENDLESS_LIVES, endlessBegin, endlessBest, endlessCurrent, endlessEnd, endlessLose, endlessPool, endlessPoolInfo, endlessRun, endlessSkip, endlessTakeResult, endlessWin } from './endless';
import { blankLevel } from './store';

const mem = new Map<string, string>();
(globalThis as unknown as { window: unknown }).window = {
  localStorage: {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => void mem.set(k, v),
    removeItem: (k: string) => void mem.delete(k),
  },
};

/** Sorteio previsível. */
const seq = (...v: number[]) => {
  let i = 0;
  return () => v[i++ % v.length];
};

describe('desafio sem fim', () => {
  beforeEach(() => {
    endlessEnd();
    endlessTakeResult();
    mem.clear();
  });

  it('só baixadas entram; menos de 3 não começa', () => {
    const me = blankLevel('campo', 'Minha');
    const dl = { ...blankLevel('campo', 'Baixada'), from: 'code' as const, cleared: true };
    // O5: baixada sem prova de conclusão fica fora do sorteio.
    const raw = { ...blankLevel('campo', 'Sem prova'), from: 'code' as const, cleared: false };
    expect(endlessPool([me, dl, raw])).toEqual([dl.uid]);
    expect(endlessBegin(['a', 'b'])).toBeNull();
    expect(endlessBegin(['a', 'a', 'b'])).toBeNull();
    expect(endlessRun()).toBeNull();
    expect(endlessCurrent()).toBeNull();
  });

  it('O5: o sorteio se explica (sem prova, filtro, quanto falta)', () => {
    const dl = (n: string, cleared: boolean) => ({ ...blankLevel('campo', n), from: 'code' as const, cleared });
    const a = dl('A', true);
    const b = dl('B', true);
    const c = dl('C', false);
    const me = blankLevel('campo', 'Minha');
    const all = [me, a, b, c];
    const i = endlessPoolInfo(all);
    expect({ pool: i.pool.length, total: i.total, semProva: i.semProva, filtradas: i.filtradas, falta: i.falta }).toEqual({ pool: 2, total: 3, semProva: 1, filtradas: 0, falta: 1 });
    // Filtro da aba deixou só a A: a B (com prova) conta como filtrada.
    const f = endlessPoolInfo(all, [a, c]);
    expect({ pool: f.pool, semProva: f.semProva, filtradas: f.filtradas, falta: f.falta }).toEqual({ pool: [a.uid], semProva: 1, filtradas: 1, falta: 2 });
    expect(f.total).toBe(f.semProva + f.filtradas + f.pool.length);
    expect(endlessPoolInfo([a, b, dl('D', true)]).falta).toBe(0);
  });

  it('sorteia sem repetir na volta e não repete na virada', () => {
    const r = endlessBegin(['a', 'b', 'c'], seq(0))!;
    expect(r.lives).toBe(ENDLESS_LIVES);
    const seen = [endlessCurrent()];
    for (let i = 0; i < 2; i++) seen.push(endlessWin(seq(0))!.next);
    expect([...seen].sort()).toEqual(['a', 'b', 'c']);
    const next = endlessWin(seq(0))!.next;
    expect(next).not.toBe(seen[2]);
  });

  it('vidas: morrer e pular custam uma; vida extra a cada 5; sem vidas acaba', () => {
    endlessBegin(['a', 'b', 'c'], seq(0.5));
    for (let i = 0; i < 4; i++) expect(endlessWin()?.bonus).toBe(false);
    expect(endlessWin()?.bonus).toBe(true);
    expect(endlessRun()?.lives).toBe(ENDLESS_LIVES + 1);
    // MOP3-01: pular depois de 1 morte na fase custa uma vida (antes da 1ª é grátis).
    endlessLose();
    expect(endlessSkip()?.over).toBe(false);
    expect(endlessRun()?.skipped).toBe(1);
    expect(endlessRun()?.lives).toBe(ENDLESS_LIVES - 1);
    for (let i = 0; i < ENDLESS_LIVES - 2; i++) expect(endlessLose()?.over).toBe(false);
    expect(endlessLose()).toEqual({ lives: 0, over: true });
    expect(endlessLose()?.lives).toBe(0);
  });

  it('recorde guardado; resultado para o hub sai uma vez; lixo no armazenamento vira 0', () => {
    endlessBegin(['a', 'b', 'c']);
    endlessWin();
    endlessWin();
    expect(endlessEnd()).toEqual({ cleared: 2, best: 2, record: true });
    expect(endlessRun()).toBeNull();
    expect(endlessTakeResult()).toEqual({ cleared: 2, best: 2, record: true });
    expect(endlessTakeResult()).toBeNull();
    endlessBegin(['a', 'b', 'c']);
    endlessWin();
    expect(endlessEnd()).toEqual({ cleared: 1, best: 2, record: false });
    expect(endlessBest()).toBe(2);
    mem.set(ENDLESS_KEY, '{"best":"muito"}');
    expect(endlessBest()).toBe(0);
    mem.set(ENDLESS_KEY, 'não é json');
    expect(endlessBest()).toBe(0);
    mem.set(ENDLESS_KEY, '{"best":1e12}');
    expect(endlessBest()).toBe(9999);
    expect(endlessWin()).toBeNull();
    expect(endlessSkip()).toBeNull();
    expect(endlessEnd()).toBeNull();
  });
});
