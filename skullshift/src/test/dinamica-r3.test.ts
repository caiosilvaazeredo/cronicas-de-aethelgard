/**
 * Rodada 3 de qualidade (dinâmica): o pouso da 1ª tela do Recife com um coral só (R3-09).
 * Rodada 4: o c1 do Recife (R4-04), a 1ª tela de Bosque, Minas e Lagoa (R4-03) e o c0 do Cemitério (R4-05).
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
    // R4-04: vão de 1 tile, h0 curto (6–9) sob a maré e degrau h1 até o h2.
    expect(reef.screens[1].segments).toEqual([[0, 5, 1], [6, 4, 0], [10, 2, 1], [12, 3, 2], [17, 3, 1]]);
    // Na maré cheia a água fica em 438: o h0 (472) afunda, o h1 (408) fica 30 px acima.
  });
  it('c1 fica com um coral só (R4-04: o do tile 7 saiu)', () => {
    expect(corals(1)).toEqual([[1, 9, 0]]);
  });
  it('o resto da fase fica igual: maré e caixotes; c0 sem inimigo (DIF5-03: o tubarão ia até o pouso)', () => {
    expect(reef.sea?.tide).toEqual({ high: 70, hold: 5000, move: 2000 });
    expect(reef.sea?.crates?.length).toBe(6);
    expect(reef.sea?.corals?.length).toBe(8);
    expect(reef.screens[0].enemies ?? []).toEqual([]);
    expect(reef.screens[2].enemies?.[0]).toEqual([12, 'shark_coral']);
    expect(reef.screens[1].enemies).toEqual([[8, 'lizard_tide'], [18, 'shark_hammer']]);
  });
});

const lv = (id: string) => LEVELS.find((l) => l.id === id)!;

describe('R4-03: 1ª tela de Bosque, Minas e Lagoa como a da road', () => {
  it.each([
    ['woods', 'sgnome'],
    ['mineentry', 'torchgob'],
    ['swampedge', 'lizard'],
  ])('%s: o inimigo do c0 no tile 18, fora do pouso do 1º vão', (id, char) => {
    expect(lv(id).screens[0].enemies).toEqual([[18, char]]);
    expect(lv(id).screens[0].sign?.[0]).toBe(3);
  });
});

describe('R4-05: Cemitério de Ossos c0 só com a rocha', () => {
  const b = lv('boneyard');
  it('c0 sem inimigo e com a placa da rocha; o caçador vai para o c1', () => {
    expect(b.screens[0].enemies ?? []).toEqual([]);
    expect(b.screens[0].sign).toEqual([3, 'Rocha rolando:\npule ou golpeie!']);
    // (Outros passes de level.ts juntam inimigos de forma depois: só os dois primeiros são do c1 escrito.)
    expect(b.screens[1].enemies?.slice(0, 2)).toEqual([[14, 'gnoll_brute'], [16, 'gnoll_hunter']]);
  });
  it('a rocha do c0 rola a cada 6000 ms e cai no vão antes dos degraus (LD5-06)', () => {
    expect(b.field?.boulders?.[0]).toEqual([0, 18, 3, -1, 6000]);
    expect(b.screens[0].segments).toEqual([[0, 5, 0], [5, 2, 1], [7, 3, 2], [12, 8, 3]]);
  });
});
