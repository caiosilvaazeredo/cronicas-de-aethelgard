/** Limites das explicações: cabem na tela do celular em pé e dão tempo de ler (rodada 1 da responsividade). */
import { describe, expect, it, vi } from 'vitest';
import './setup-node';

vi.mock('phaser', async () => await import('./phaser-stub'));
const { TIPS, tipsFor } = await import('../data/tips');
const { UPGRADES } = await import('../game/upgrades');
const { COOP_LEVELS } = await import('../game/coopLevels');
const { LEVELS, PROLOGUE_LEVELS, TOUCH_SIGN } = await import('../game/level');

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

  it('placa: 3 linhas de até 21 letras, nenhuma manda segurar a defesa para o CONTRA', () => {
    const signs = [...LEVELS, ...PROLOGUE_LEVELS].flatMap((l) => l.screens.flatMap((s) => (s.sign ? [s.sign[1]] : [])));
    expect(signs.filter((t) => t.split('\n').length > 3 || long(t.split('\n'), 21).length)).toEqual([]);
    expect(signs.filter((t) => t.includes('CONTRA') && /segure/i.test(t))).toEqual([]);
    // Na Vila, o contra é ensinado sem defesa; correr nunca é "2×" fixo: cada aparelho corre de um jeito.
    expect(signs).toContain('Solte a defesa.\nATACAR na hora\ndo golpe: CONTRA!');
    expect(signs.filter((t) => /2× na direção|CORRA!/.test(t))).toEqual([]);
  });

  it('dicas: a primeira do prólogo é do prólogo; nenhuma geral fala do versus nem ensina gesto que não existe', () => {
    for (let i = 0; i < 20; i++) expect(tipsFor('prologo')[0].area).toBe('prologo');
    const general = TIPS.filter((t) => t.kind === 'DICA' && !t.area).map((t) => t.text);
    expect(general.filter((t) => /versus|Agachado, PEGAR|2× na direção/i.test(t))).toEqual([]);
  });
});
