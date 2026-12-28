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
  it('c0 fica só com o coral que ensina (tile 11, no pouso); o do tile 13 saiu', () => {
    expect(corals(0)).toEqual([[0, 11, 1]]);
  });
  it('c0: começo e pouso no h1, acima da maré cheia (high 70)', () => {
    const segs = reef.screens[0].segments as [number, number, number][];
    expect(segs).toEqual([[0, 8, 1], [9, 5, 1], [16, 4, 1]]);
    // O c1 continua com o chão baixo (h0) que a maré cobre.
    expect(reef.screens[1].segments).toEqual([[0, 4, 1], [6, 5, 0], [13, 2, 2], [17, 3, 1]]);
    // Na maré cheia a água fica em 438: o h0 (472) afunda, o h1 (408) fica 30 px acima.
  });
  it('c1 continua com o coral que torce e não ganha outro', () => {
    expect(corals(1)).toEqual([[1, 7, 0], [1, 9, 0]]);
  });
  it('o resto da fase fica igual: maré e caixotes; o tubarão do c0 no fim do h1', () => {
    expect(reef.sea?.tide).toEqual({ high: 70, hold: 5000, move: 2000 });
    expect(reef.sea?.crates?.length).toBe(6);
    expect(reef.sea?.corals?.length).toBe(9);
    expect(reef.screens[0].enemies).toEqual([[19, 'shark_coral']]);
    expect(reef.screens[1].enemies).toEqual([[8, 'lizard_tide'], [18, 'shark_hammer']]);
  });
});
