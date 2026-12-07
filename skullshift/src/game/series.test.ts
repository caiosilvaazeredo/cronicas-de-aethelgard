import { describe, expect, it } from 'vitest';
import { addStat, champion, needed, newSeries, nextBestOf, recordWin, statRows } from './series';

describe('série do Versus (melhor de N)', () => {
  it('precisa da maioria das rodadas', () => {
    expect(needed(newSeries(1))).toBe(1);
    expect(needed(newSeries(3))).toBe(2);
    expect(needed(newSeries(5))).toBe(3);
  });

  it('melhor de 3: 2 vitórias decidem, uma só não', () => {
    let s = newSeries(3);
    s = recordWin(s, 0);
    expect(champion(s)).toBe(-1);
    expect(s.round).toBe(2);
    s = recordWin(s, 1);
    expect(champion(s)).toBe(-1);
    s = recordWin(s, 1);
    expect(champion(s)).toBe(1);
    expect(s.wins).toEqual([1, 2]);
  });

  it('melhor de 1 termina na primeira vitória', () => {
    expect(champion(recordWin(newSeries(1), 0))).toBe(0);
  });

  it('não muda a série anterior (cada rodada recebe uma cópia)', () => {
    const a = newSeries(3);
    const b = recordWin(a, 0);
    addStat(b, 0, 'kos');
    expect(a.wins).toEqual([0, 0]);
    expect(a.stats[0].kos).toBe(0);
  });

  it('as estatísticas somam ao longo das rodadas', () => {
    let s = newSeries(3);
    addStat(s, 0, 'kos');
    addStat(s, 1, 'counters');
    s = recordWin(s, 0);
    addStat(s, 0, 'kos');
    addStat(s, 0, 'shifts');
    addStat(s, 1, 'items');
    expect(s.stats[0]).toEqual({ kos: 2, counters: 0, shifts: 1, items: 0 });
    expect(s.stats[1]).toEqual({ kos: 0, counters: 1, shifts: 0, items: 1 });
  });

  it('a tabela marca quem foi melhor em cada linha (empate: ninguém)', () => {
    let s = newSeries(3);
    addStat(s, 0, 'kos');
    addStat(s, 1, 'items');
    addStat(s, 0, 'counters');
    addStat(s, 1, 'counters');
    s = recordWin(s, 0);
    const rows = statRows(s);
    expect(rows.map((r) => r.key)).toEqual(['wins', 'kos', 'counters', 'shifts', 'items']);
    expect(rows.find((r) => r.key === 'wins')).toMatchObject({ values: [1, 0], best: 0 });
    expect(rows.find((r) => r.key === 'items')).toMatchObject({ values: [0, 1], best: 1 });
    expect(rows.find((r) => r.key === 'counters')?.best).toBe(-1);
    expect(rows.find((r) => r.key === 'shifts')?.best).toBe(-1);
  });

  it('o seletor gira 1 → 3 → 5 → 1', () => {
    expect([1, 3, 5].map(nextBestOf)).toEqual([3, 5, 1]);
    expect(nextBestOf(2)).toBe(3);
  });
});
