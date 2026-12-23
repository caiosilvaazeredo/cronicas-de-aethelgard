import { beforeEach, describe, expect, it } from 'vitest';
import { SHORT_ALPHABET, SHORT_KEY, formatShort, parseShort, resolveShort, saneShortIndex, shortAssign, shortFor, shortFrom, shortLookup, shortOf } from './shortcode';

const mem = new Map<string, string>();
(globalThis as unknown as { window: unknown }).window = {
  localStorage: {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => void mem.set(k, v),
    removeItem: (k: string) => void mem.delete(k),
  },
};

describe('código curto (só neste navegador)', () => {
  beforeEach(() => mem.clear());

  it('9 símbolos sem 0/O/1/I, estável, e o salt muda', () => {
    const a = shortFrom('SKS1-abc');
    expect(a).toHaveLength(9);
    expect([...a].every((c) => SHORT_ALPHABET.includes(c))).toBe(true);
    expect(SHORT_ALPHABET).not.toMatch(/[0O1I]/);
    expect(shortFrom('SKS1-abc')).toBe(a);
    expect(shortFrom('SKS1-abc', 1)).not.toBe(a);
    expect(shortFrom('SKS1-abd')).not.toBe(a);
  });

  it('mostra com hífens e lê do jeito que a pessoa digitar', () => {
    expect(formatShort('KXP4M29QA')).toBe('KXP-4M2-9QA');
    expect(parseShort(' kxp-4m2 9qa ')).toBe('KXP4M29QA');
    for (const v of ['KXP-4M2-9Q', 'KXP-4M2-9QAA', 'KXP-4M2-9Q0', 'OXP4M29QA', 'SKS1-abc', 7, null]) expect(parseShort(v)).toBeNull();
  });

  it('uma fase tem um código só; colisão tenta outro', () => {
    const a = shortAssign([], 'mk1', 'SKS1-x', 1);
    expect(shortAssign(a.index, 'mk1', 'SKS1-outro', 2).code).toBe(a.code);
    const b = shortAssign(a.index, 'mk2', 'SKS1-x', 3);
    expect(b.code).not.toBe(a.code);
    expect(shortLookup(b.index, formatShort(b.code).toLowerCase(), () => true)).toBe('mk2');
    expect(shortLookup(b.index, b.code, (u) => u !== 'mk2')).toBeNull();
  });

  it('grava, acha e esquece fases apagadas', () => {
    const c = shortFor('mk1', 'SKS1-x')!;
    expect(shortOf('mk1')).toBe(c);
    expect(shortFor('mk1', 'SKS1-y')).toBe(c);
    expect(resolveShort(formatShort(c), () => true)).toBe('mk1');
    expect(resolveShort(c, () => false)).toBeNull();
    expect(shortOf('mk1')).toBeNull();
    expect(resolveShort('AAAAAAAAA', () => true)).toBeNull();
  });

  it('índice estragado vira vazio; entradas repetidas saem', () => {
    mem.set(SHORT_KEY, '{');
    expect(shortOf('x')).toBeNull();
    expect(saneShortIndex([{ s: 'AAAAAAAAA', u: 'a', at: 2 }, { s: 'AAAAAAAAA', u: 'b', at: 1 }, { s: 'BBBBBBBBB', u: 'a', at: 0 }, { s: 'bad', u: 'c' }, null])).toEqual([{ s: 'AAAAAAAAA', u: 'a', at: 2 }]);
  });
});
