import { beforeEach, describe, expect, it, vi } from 'vitest';

// R4-08 (Empório em ondas): os itens chegam conforme os reis vencidos.
// progress.ts e areas.ts só precisam dos ids das fases: os três primeiros reis e uma fase comum.
vi.mock('./level', () => ({
  LEVELS: ['shore', 'sharkking', 'gnollking', 'lizardking', 'queen', 'volcano', 'gnomeking', 'goblinking', 'plane', 'flight'].map((id) => ({ id })),
  TRIAL_LEVELS: [{ trial: { world: 'forja', char: 'minotaur' } }],
}));
vi.mock('./health', () => ({ storageFailed: () => {} }));

class FakeStorage {
  data = new Map<string, string>();
  getItem(k: string): string | null {
    return this.data.get(k) ?? null;
  }
  setItem(k: string, v: string): void {
    this.data.set(k, String(v));
  }
  removeItem(k: string): void {
    this.data.delete(k);
  }
}

type P = typeof import('./progress');
type U = typeof import('./upgrades');
let P: P;
let U: U;

beforeEach(async () => {
  (globalThis as unknown as { window: unknown }).window = { localStorage: new FakeStorage() };
  vi.resetModules();
  P = await import('./progress');
  U = await import('./upgrades');
  P.newSlot(1, 'normal');
  P.addCoins(1000);
});

const open = () => U.UPGRADES.filter((u) => U.isUnlocked(u)).map((u) => u.id).sort();

describe('Empório em ondas (R4-08)', () => {
  it('as fases de rei são as últimas das áreas', () => {
    expect(U.KING_LEVELS.slice(0, 3)).toEqual(['sharkking', 'gnollking', 'lizardking']);
  });

  it('com 0 reis, 3 itens à venda; com 1, 5; com 3, 7; com 5, 9; com 7, os 10 (PR5-01)', () => {
    expect(U.kingsBeaten()).toBe(0);
    expect(open()).toEqual(['candle', 'cloak', 'magnet']); // R5-10
    P.completeLevel(0); // fase comum não conta
    expect(U.kingsBeaten()).toBe(0);
    P.completeLevel(1);
    expect(open()).toEqual(['candle', 'cloak', 'goldtooth', 'magnet', 'stubborn']);
    P.completeLevel(2);
    expect(open()).toHaveLength(5);
    P.completeLevel(3);
    expect(U.kingsBeaten()).toBe(3);
    expect(open()).toHaveLength(7);
    P.completeLevel(4);
    expect(open()).toHaveLength(7);
    P.completeLevel(5);
    expect(open()).toHaveLength(9);
    P.completeLevel(6);
    P.completeLevel(7);
    expect(U.kingsBeaten()).toBe(7);
    expect(open()).toHaveLength(U.UPGRADES.length);
    expect(U.UPGRADES).toHaveLength(10);
  });

  it('comprar item trancado devolve false e não desconta ouro', () => {
    const coins = P.getCoins();
    expect(U.buyUpgrade('reflex')).toBe(false);
    expect(U.buyUpgrade('goldtooth')).toBe(false);
    expect(P.getCoins()).toBe(coins);
    expect(U.buyUpgrade('magnet')).toBe(true);
    P.completeLevel(1);
    expect(U.buyUpgrade('goldtooth')).toBe(true);
  });

  it('quem já comprou não perde o item', () => {
    // Save antigo: Reflexo comprado antes das ondas existirem.
    P.saveUpgrade('reflex');
    expect(U.hasUpgrade('reflex')).toBe(true);
    expect(U.buyUpgrade('reflex')).toBe(false);
    expect(P.ownedUpgrades()).toContain('reflex');
  });

  it('Reflexo de Osso custa 150 e chega com o 3º rei', () => {
    const r = U.UPGRADES.find((u) => u.id === 'reflex')!;
    expect(r.price).toBe(150);
    expect(U.kingsToUnlock(r, 0)).toBe(3);
    expect(U.kingsToUnlock(r, 2)).toBe(1);
    expect(U.kingsToUnlock(r, 5)).toBe(0);
  });
});

describe('o que cada coisa paga (PR5-03, PR5-04, PR5-08, PR5-11)', () => {
  it('todo rei paga como rei, também os dois do voo; repetir paga menos', () => {
    for (const id of U.KING_LEVELS) expect(U.clearGold({ id }, true), id).toBe(15);
    expect(U.paysAsKing({ id: 'plane' })).toBe(true);
    expect(U.paysAsKing({ id: 'flight' })).toBe(true);
    // Chefe que não é rei de área (Príncipes, Mercador, final) segue pagando como rei.
    expect(U.clearGold({ id: 'princes', boss: {} }, true)).toBe(15);
    expect(U.clearGold({ id: 'shore' }, true)).toBe(5);
    expect(U.clearGold({ id: 'shore' }, false)).toBe(1);
    expect(U.clearGold({ id: 'flight' }, false)).toBe(5);
  });

  it('Novo Jogo+: o fim de fase também rende ×1,5', () => {
    P.startNewGamePlus();
    expect(U.clearGold({ id: 'shore' }, true)).toBe(8);
    expect(U.clearGold({ id: 'flight' }, true)).toBe(23);
  });

  it('Vela Extra e Vela Dupla somam uma vida cada; o Bolso Fundo traz a forma do mundo', () => {
    const base = P.deathLimit(1);
    P.saveUpgrade('candle2');
    expect(P.deathLimit(1)).toBe(base + 1);
    P.saveUpgrade('candle');
    expect(P.deathLimit(1)).toBe(base + 2);
    expect(U.pocketItem('forja')).toBe('horn');
    expect(U.pocketItem('centro')).toBe('bone');
  });
});
