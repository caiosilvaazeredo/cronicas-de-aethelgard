import { describe, expect, it } from 'vitest';
import { Assists } from './assist';

describe('ajudas motoras da história', () => {
  it('desligada não gasta nem salva', () => {
    const a = new Assists();
    expect(a.take('net', false)).toBe(false);
    expect(a.take('net', true)).toBe(true);
  });
  it('cada uma vale uma vez por ponto de volta, sem gastar a outra', () => {
    const a = new Assists();
    a.checkpoint(100);
    expect([a.take('bone', true), a.take('bone', true), a.take('net', true)]).toEqual([true, false, true]);
    expect(a.checkpoint(100)).toBe(false);
    expect(a.take('bone', true)).toBe(false);
    expect(a.checkpoint(500)).toBe(true);
    expect(a.take('bone', true)).toBe(true);
  });
  it('renascer recarrega; começar de novo também apaga a marca de ajuda', () => {
    const a = new Assists();
    a.take('net', true);
    a.refill();
    expect(a.take('net', true)).toBe(true);
    a.used = true;
    a.reset();
    expect(a.used).toBe(false);
    expect(a.take('net', true)).toBe(true);
  });
});
