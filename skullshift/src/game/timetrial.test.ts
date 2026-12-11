import { describe, expect, it } from 'vitest';
import { TrialBook, ghostAt, medalFor, pars, type GhostSample } from './timetrial';

const mem = () => {
  let v: string | null = null;
  return { get: () => v, set: (x: string) => void (v = x) };
};

describe('contra-relógio', () => {
  it('metas crescem com o tamanho da fase e ficam em ordem', () => {
    const a = pars(4800);
    const b = pars(9600);
    expect(b.gold).toBeGreaterThan(a.gold);
    expect(a.gold).toBeLessThan(a.silver);
    expect(a.silver).toBeLessThan(a.bronze);
  });

  it('medalha pelo tempo', () => {
    const p = pars(4800);
    expect(medalFor(p.gold, 4800)).toBe('gold');
    expect(medalFor(p.gold + 1, 4800)).toBe('silver');
    expect(medalFor(p.bronze, 4800)).toBe('bronze');
    expect(medalFor(p.bronze + 1, 4800)).toBeNull();
  });

  it('recorde só quando melhora; a medalha guardada é a melhor já ganha', () => {
    const st = mem();
    const book = new TrialBook(st);
    const p = pars(4800);
    expect(book.submit('a', p.silver * 1000, 4800, []).record).toBe(true);
    const r = book.submit('a', (p.bronze + 50) * 1000, 4800, []);
    expect(r.record).toBe(false);
    expect(r.best).toBe('silver');
    const g = book.submit('a', p.gold * 1000, 4800, [[1, 2, 1, 't', 0]]);
    expect(g.record).toBe(true);
    expect(g.prevMs).toBe(p.silver * 1000);
    // Persistiu: um livro novo lê o mesmo.
    expect(new TrialBook(st).best('a')?.medal).toBe('gold');
  });

  it('guarda no máximo 25 fantasmas (os mais recentes)', () => {
    const book = new TrialBook(mem());
    for (let i = 0; i < 30; i++) book.submit('l' + i, 1000, 4800, [[0, 0, 1, 't', 0]], i);
    expect(book.best('l0')?.ghost).toBeUndefined();
    expect(book.best('l0')?.ms).toBe(1000);
    expect(book.best('l29')?.ghost).toBeDefined();
  });

  it('o fantasma interpola entre amostras e para no fim', () => {
    const g: GhostSample[] = [
      [0, 100, 1, 't', 0],
      [10, 100, 1, 't', 1],
      [30, 90, -1, 't', 2],
    ];
    expect(ghostAt(g, 50)?.[0]).toBe(5);
    expect(ghostAt(g, 150)?.[0]).toBe(20);
    expect(ghostAt(g, 9999)?.[0]).toBe(30);
  });

  it('armazenamento estragado não quebra', () => {
    const book = new TrialBook({ get: () => '{oops', set: () => {} });
    expect(book.best('x')).toBeUndefined();
  });

  it('guardado estragado não derruba o fim da fase', () => {
    for (const raw of ['5', '[1]', 'null', '{"a":null,"b":5,"c":{"ms":"x"},"d":{"ms":900,"ghost":"x"}}', '{nao e json']) {
      let saved = '';
      const book = new TrialBook({ get: () => raw, set: (v) => (saved = v) });
      expect(() => book.submit('a', 1000, 4800, [[0, 0, 1, 't', 0]])).not.toThrow();
      expect(() => book.submit('b', 1000, 4800, [])).not.toThrow();
      expect(JSON.parse(saved).a.ms).toBe(1000);
    }
    const book = new TrialBook({ get: () => '{"d":{"ms":900,"ghost":"x","medal":"gold","at":5}}', set: () => {} });
    expect(book.best('d')).toEqual({ ms: 900, medal: 'gold', at: 5 });
  });

  it('recorde guardado com tempo 0 ou negativo é descartado (seria impossível de bater)', () => {
    const book = new TrialBook({ get: () => '{"z":{"ms":0},"n":{"ms":-50},"ok":{"ms":30000}}', set: () => {} });
    expect(book.best('z')).toBeUndefined();
    expect(book.best('n')).toBeUndefined();
    expect(book.best('ok')?.ms).toBe(30000);
    expect(book.submit('z', 25000, 4800, []).record).toBe(true);
  });

  it('fantasma guardado com posição que não é número fica de fora; o tempo fica', () => {
    const raw = JSON.stringify({ a: { ms: 900, ghost: [[1, 2, 1, 't', 0], ['x', 2, 1, 't', 0]] }, b: { ms: 900, ghost: [[1, 2, 1, 7, 0]] }, c: { ms: 900, ghost: [[1, 2, -1, 't', 'f3']] } });
    const book = new TrialBook({ get: () => raw, set: () => {} });
    expect(book.best('a')?.ghost).toBeUndefined();
    expect(book.best('b')?.ghost).toBeUndefined();
    expect(book.best('a')?.ms).toBe(900);
    expect(book.best('c')?.ghost).toEqual([[1, 2, -1, 't', 'f3']]);
  });
});
