import { describe, expect, it } from 'vitest';
import { goalEvent, goalFailed, goalLeft, goalMissing, goalOk, goalProgress, goalStart, goalTick, endlessCost, screenOfX, startedAtStart } from './rules';

describe('condição de vitória', () => {
  it('sem condição sempre vale', () => {
    const st = goalStart(undefined, 0);
    goalEvent(st, 'death');
    goalEvent(st, 'jump', 5);
    goalTick(st, 999999);
    expect(goalFailed(st)).toBeNull();
    expect(goalOk(st)).toBe(true);
    expect(goalProgress(st)).toBeNull();
    expect(goalLeft(st)).toBeNull();
  });

  it('tipo desconhecido vira sem condição', () => {
    expect(goalOk(goalStart({ k: 'xyz' } as never, 0))).toBe(true);
  });

  it('sem morrer: cumpre e quebra', () => {
    const st = goalStart({ k: 'nodeath' }, 0);
    goalEvent(st, 'jump');
    expect(goalOk(st)).toBe(true);
    goalEvent(st, 'death');
    expect(goalFailed(st)).toBe('Você morreu.');
    expect(goalOk(st)).toBe(false);
  });

  it('sem pular: cumpre e quebra', () => {
    const st = goalStart({ k: 'nojump' }, 0);
    goalEvent(st, 'death');
    goalEvent(st, 'kill', 3);
    expect(goalOk(st)).toBe(true);
    goalEvent(st, 'jump');
    expect(goalFailed(st)).toBe('Você pulou.');
    expect(goalOk(st)).toBe(false);
  });

  it('derrotar N: progresso, falta e cumpre', () => {
    const st = goalStart({ k: 'kills', n: 3 }, 0);
    expect(goalProgress(st)).toEqual({ have: 0, need: 3 });
    goalEvent(st, 'kill');
    expect(goalFailed(st)).toBeNull(); // só falha na chegada
    expect(goalOk(st)).toBe(false);
    expect(goalMissing(st)).toEqual({ text: 'Faltaram {0} inimigos.', n: 2 });
    goalEvent(st, 'kill', 2);
    expect(goalOk(st)).toBe(true);
    goalEvent(st, 'kill', 4);
    expect(goalProgress(st)).toEqual({ have: 3, need: 3 });
  });

  it('pegar N moedas: conta várias de uma vez', () => {
    const st = goalStart({ k: 'coins', n: 5 }, 0);
    goalEvent(st, 'coin', 2);
    expect(goalOk(st)).toBe(false);
    expect(goalMissing(st)).toEqual({ text: 'Faltaram {0} moedas.', n: 3 });
    goalEvent(st, 'coin', 3);
    expect(goalOk(st)).toBe(true);
    goalEvent(st, 'coin', -4);
    goalEvent(st, 'coin', NaN);
    expect(goalProgress(st)).toEqual({ have: 5, need: 5 });
  });

  it('sem n usa o valor inicial da tabela', () => {
    expect(goalProgress(goalStart({ k: 'kills' }, 0))).toEqual({ have: 0, need: 5 });
    expect(goalLeft(goalStart({ k: 'time' }, 0))).toBe(60);
  });

  it('tempo limite: segundos restantes e falha no limite', () => {
    const st = goalStart({ k: 'time', n: 10 }, 1000);
    expect(goalLeft(st)).toBe(10);
    goalTick(st, 1000 + 9500);
    expect(goalLeft(st)).toBe(1);
    expect(goalOk(st)).toBe(true);
    goalTick(st, 1000 + 10000);
    expect(goalLeft(st)).toBe(0);
    expect(goalFailed(st)).toBeNull(); // exatamente no limite ainda vale
    goalTick(st, 1000 + 10001);
    expect(goalFailed(st)).toBe('O tempo acabou.');
    expect(goalOk(st)).toBe(false);
    goalTick(st, 500); // relógio não volta
    expect(goalFailed(st)).toBe('O tempo acabou.');
  });

  it('depois de falhar continua falho (inimigos não salvam)', () => {
    const st = goalStart({ k: 'nodeath' }, 0);
    goalEvent(st, 'death');
    goalEvent(st, 'kill', 50);
    expect(goalOk(st)).toBe(false);
  });
});

describe('cenário de uma posição', () => {
  it('divide pela largura e prende nos limites', () => {
    expect(screenOfX(0, 1280)).toBe(0);
    expect(screenOfX(1279, 1280)).toBe(0);
    expect(screenOfX(1280, 1280)).toBe(1);
    expect(screenOfX(3000, 1280, 5)).toBe(2);
    expect(screenOfX(99999, 1280, 5)).toBe(4);
    expect(screenOfX(-10, 1280, 5)).toBe(0);
    expect(screenOfX(NaN, 1280, 5)).toBe(0);
    expect(screenOfX(100, 0, 5)).toBe(0);
  });
});

describe('teste começado do início', () => {
  it('só vale com o início guardado', () => {
    expect(startedAtStart([0, 2], [0, 2])).toBe(true);
    expect(startedAtStart([3, 5], [0, 2])).toBe(false);
    expect(startedAtStart(undefined, undefined)).toBe(true);
    expect(startedAtStart([0, 2], undefined)).toBe(false);
    expect(startedAtStart(undefined, [0, 2])).toBe(false);
  });
});

describe('custo no desafio sem fim', () => {
  it('morrer, perder o desafio ou pular custam uma vida', () => {
    expect(endlessCost('death')).toBe(1);
    expect(endlessCost('fail')).toBe(1);
    expect(endlessCost('skip')).toBe(1);
  });
  it('falha do desafio por causa de uma morte não cobra duas vezes', () => {
    expect(endlessCost('fail', true)).toBe(0);
    expect(endlessCost('death', true)).toBe(1);
    expect(endlessCost('fail', false)).toBe(1);
  });
});
