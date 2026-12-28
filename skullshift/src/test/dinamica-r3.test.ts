/**
 * Rodada 3 de qualidade (dinâmica): o pouso da 1ª tela do Recife com um coral só (R3-09).
 */
import { describe, expect, it, vi } from 'vitest';
import './setup-node';
vi.mock('phaser', async () => await import('./phaser-stub'));

const { LEVELS } = await import('../game/level');

const reef = LEVELS.find((l) => l.id === 'reef')!;
const corals = (screen: number) => (reef.sea?.corals ?? []).filter((c) => c[0] === screen);

describe('R3-09: Recife c0', () => {
  it('c0 fica só com o coral que ensina (tile 11); o do tile 13 saiu', () => {
    expect(corals(0)).toEqual([[0, 11, 0]]);
  });
  it('c1 continua com o coral que torce e não ganha outro', () => {
    expect(corals(1)).toEqual([[1, 7, 0], [1, 9, 0]]);
  });
  it('o resto da fase fica igual: maré, caixotes e inimigos do c0', () => {
    expect(reef.sea?.tide).toEqual({ high: 70, hold: 5000, move: 2000 });
    expect(reef.sea?.crates?.length).toBe(6);
    expect(reef.sea?.corals?.length).toBe(9);
    expect(reef.screens[0].enemies).toEqual([[17, 'shark_coral']]);
  });
});
