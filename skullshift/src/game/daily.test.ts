import { describe, expect, it } from 'vitest';
import { dailyArea, dailyKey, dailySeed, finishTry, startTry, today } from './daily';

describe('desafio do dia', () => {
  it('a chave é a data local', () => {
    expect(dailyKey(new Date(2026, 0, 5))).toBe('2026-01-05');
  });

  it('mesma data → mesma semente e mesma área; outra data → outra semente', () => {
    expect(dailySeed('2026-12-07')).toBe(dailySeed('2026-12-07'));
    expect(dailySeed('2026-12-07')).not.toBe(dailySeed('2026-12-08'));
    const areas = ['a', 'b', 'c', 'd'];
    expect(dailyArea('2026-12-07', areas)).toBe(dailyArea('2026-12-07', areas));
    const seen = new Set(Array.from({ length: 30 }, (_, i) => dailyArea(dailyKey(new Date(2026, 0, i + 1)), areas)));
    expect(seen.size).toBeGreaterThan(2);
    expect(dailyArea('x', [])).toBeUndefined();
  });

  it('tentativas, melhor campanha e a 1ª vitória do dia', () => {
    let s = today(undefined, '2026-12-07');
    s = startTry(s);
    s = finishTry(s, 3, false).state;
    s = startTry(s);
    const w = finishTry(s, 2, true);
    expect(w.firstWin).toBe(true);
    expect(w.state).toMatchObject({ tries: 2, bestRooms: 3, won: true, streak: 1 });
    expect(finishTry(w.state, 6, true).firstWin).toBe(false);
  });

  it('sequência: continua no dia seguinte, quebra se pular um dia', () => {
    let s = finishTry(today(undefined, '2026-12-07'), 5, true).state;
    s = today(s, '2026-12-08');
    expect(s.tries).toBe(0);
    s = finishTry(s, 5, true).state;
    expect(s.streak).toBe(2);
    expect(today(s, '2026-12-10').streak).toBe(0);
    // virada de mês
    const m = finishTry(today(undefined, '2026-11-30'), 1, true).state;
    expect(finishTry(today(m, '2026-12-01'), 1, true).state.streak).toBe(2);
  });

  it('estado guardado com tipo errado é corrigido (tentativas não viram texto)', () => {
    const s = today({ key: '2026-12-10', tries: '3', bestRooms: -2, won: 'sim', streak: NaN } as never, '2026-12-10');
    expect(s).toEqual({ key: '2026-12-10', tries: 0, bestRooms: 0, won: false, streak: 0, lastWon: undefined });
    expect(startTry(s).tries).toBe(1);
    for (const v of [5, 'x', [], null, { tries: 2 }]) expect(today(v as never, '2026-12-10').tries).toBe(0);
  });

  it('a sequência continua de um dia para o seguinte o ano inteiro (mudança de horário de verão incluída)', () => {
    // Vence todo dia de 2025 a 2027, ao meio-dia local: a sequência nunca quebra.
    let s = today(undefined, dailyKey(new Date(2025, 0, 1, 12)));
    let n = 0;
    for (let d = new Date(2025, 0, 1, 12); d.getFullYear() < 2028; d.setDate(d.getDate() + 1)) {
      s = finishTry(startTry(today(s, dailyKey(d))), 1, true).state;
      n++;
      expect(s.streak, dailyKey(d)).toBe(n);
    }
  });
});
