import { beforeEach, describe, expect, it } from 'vitest';
import { ENDLESS_HIDE_MAX, ENDLESS_KEY, ENDLESS_LIVES, endlessBegin, endlessBest, endlessCurrent, endlessEnd, endlessHidden, endlessHideCurrent, endlessLose, endlessPool, endlessPoolInfo, endlessRun, endlessSkip, endlessSkipCost, endlessTakeResult, endlessUnhideAll, endlessWin, saneHide } from './endless';
import { blankLevel } from './store';

const mem = new Map<string, string>();
(globalThis as unknown as { window: unknown }).window = {
  localStorage: {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => void mem.set(k, v),
    removeItem: (k: string) => void mem.delete(k),
  },
};
const seq = (...v: number[]) => {
  let i = 0;
  return () => v[i++ % v.length];
};
const dl = (n: string) => ({ ...blankLevel('campo', n), from: 'code' as const, cleared: true });

describe('MOP3-01: sem fim justo', () => {
  beforeEach(() => {
    endlessEnd();
    endlessTakeResult();
    mem.clear();
  });

  it('pular é grátis antes da 1ª morte e depois de 3; no meio custa 1 vida', () => {
    endlessBegin(['a', 'b', 'c', 'd'], seq(0.5));
    expect(endlessSkipCost()).toBe(0);
    endlessSkip(seq(0.5));
    expect(endlessRun()!.lives).toBe(ENDLESS_LIVES);
    endlessLose();
    expect(endlessSkipCost()).toBe(1);
    endlessLose();
    expect(endlessSkipCost()).toBe(1);
    endlessLose();
    expect(endlessRun()!.lives).toBe(ENDLESS_LIVES - 3);
    expect(endlessSkipCost()).toBe(0);
    endlessSkip(seq(0.5));
    expect(endlessRun()!.lives).toBe(ENDLESS_LIVES - 3);
    // Fase nova: a contagem zera.
    endlessLose();
    endlessSkip(seq(0.5));
    expect(endlessRun()!.lives).toBe(ENDLESS_LIVES - 5);
  });

  it('a mesma semente dá a mesma sequência (com e sem pulos grátis)', () => {
    const go = () => {
      endlessBegin(['a', 'b', 'c', 'd', 'e'], seq(0.1, 0.7, 0.3));
      const out = [endlessCurrent()];
      for (let i = 0; i < 12; i++) out.push(i % 3 ? endlessWin(seq(0.2, 0.9))!.next : endlessSkip(seq(0.4))!.next);
      endlessEnd();
      return out;
    };
    expect(go()).toEqual(go());
  });

  it('tirar do sorteio: não volta na partida nem no próximo sorteio; devolver traz de volta', () => {
    const lv = [dl('A'), dl('B'), dl('C'), dl('D')];
    endlessBegin(endlessPool(lv), seq(0.3));
    const out = endlessCurrent()!;
    expect(endlessHideCurrent()).toBe(true);
    endlessSkip(seq(0.3));
    for (let i = 0; i < 20; i++) expect(endlessWin(seq(0.1, 0.6, 0.9))!.next).not.toBe(out);
    endlessEnd();
    expect(endlessHidden()).toEqual([out]);
    expect(endlessPool(lv)).not.toContain(out);
    const info = endlessPoolInfo(lv);
    expect(info).toMatchObject({ total: 4, tiradas: 1, semProva: 0, filtradas: 0 });
    expect(info.pool.length).toBe(3);
    // O recorde fica junto com as tiradas.
    expect(endlessBest()).toBe(20);
    expect(endlessUnhideAll()).toBe(true);
    expect(endlessPool(lv)).toContain(out);
    expect(endlessBest()).toBe(20);
  });

  it('todas tiradas: acaba sem próxima', () => {
    endlessBegin(['a', 'b', 'c'], seq(0));
    for (let i = 0; i < 2; i++) {
      endlessHideCurrent();
      expect(endlessSkip(seq(0))!.over).toBe(false);
    }
    endlessHideCurrent();
    expect(endlessSkip(seq(0))).toEqual({ over: true, next: null });
  });

  it('hide saneado: até 60, sem repetir, só textos; guardado antigo (só best) continua valendo', () => {
    expect(saneHide(['a', 'a', 3, '', 'x'.repeat(41), 'b'])).toEqual(['a', 'b']);
    expect(saneHide(Array.from({ length: 80 }, (_, i) => `u${i}`))).toHaveLength(ENDLESS_HIDE_MAX);
    expect(saneHide('nada')).toEqual([]);
    mem.set(ENDLESS_KEY, JSON.stringify({ best: 7 }));
    expect(endlessBest()).toBe(7);
    expect(endlessHidden()).toEqual([]);
    mem.set(ENDLESS_KEY, JSON.stringify({ best: 7, hide: 'x' }));
    expect(endlessHidden()).toEqual([]);
  });
});
