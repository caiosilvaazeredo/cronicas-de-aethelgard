/** Limites das explicações: cabem na tela do celular em pé e dão tempo de ler (rodada 1 da responsividade). */
import { describe, expect, it, vi } from 'vitest';
import './setup-node';

vi.mock('phaser', async () => await import('./phaser-stub'));
const { TIPS } = await import('../data/tips');
const { UPGRADES } = await import('../game/upgrades');
const { COOP_LEVELS } = await import('../game/coopLevels');
const { LEVELS, TOUCH_SIGN } = await import('../game/level');

const levels = [...LEVELS, ...COOP_LEVELS];
const long = (list: string[], max: number) => list.filter((t) => t.length > max);

describe('explicações curtas', () => {
  it('abertura de fase: até 84 letras', () => {
    expect(long(levels.flatMap((l) => (l.intro ? [l.intro] : [])), 84)).toEqual([]);
  });

  it('dica: até 84 letras, também a do toque', () => {
    expect(long(TIPS.flatMap((t) => [t.text, ...(t.touch ? [t.touch] : [])]), 84)).toEqual([]);
  });

  it('melhoria: até 80 letras (Poderes mostra 2 linhas)', () => {
    expect(long(UPGRADES.map((u) => u.how), 80)).toEqual([]);
  });

  it('placa do toque: 3 linhas de 21 letras, e troca uma placa que existe', () => {
    const signs = new Set(levels.flatMap((l) => l.screens.flatMap((s) => (s.sign ? [s.sign[1]] : []))));
    for (const [from, to] of Object.entries(TOUCH_SIGN)) {
      expect(signs.has(from)).toBe(true);
      expect(to.split('\n').length).toBeLessThanOrEqual(3);
      expect(long(to.split('\n'), 21)).toEqual([]);
    }
  });
});
