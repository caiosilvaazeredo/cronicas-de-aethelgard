/**
 * Rodada 2 de qualidade (dinâmica): 1as telas justas, vida do chefe ao renascer e ordem das áreas.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import './setup-node';
vi.mock('phaser', async () => await import('./phaser-stub'));

const { LEVELS } = await import('../game/level');
const P = await import('../game/progress');
const A = await import('../game/areas');
const { refillHp, stageOf, warnSfx } = await import('../game/boss');

const lv = (id: string) => LEVELS.find((l) => l.id === id)!;
/** Vãos (tiles sem chão) de um cenário: lista de [início, largura]. */
function gaps(segs: [number, number, number?][]): [number, number][] {
  const out: [number, number][] = [];
  const sorted = [...segs].sort((a, b) => a[0] - b[0]);
  for (let i = 1; i < sorted.length; i++) {
    const end = sorted[i - 1][0] + sorted[i - 1][1];
    if (sorted[i][0] > end) out.push([end, sorted[i][0] - end]);
  }
  return out;
}

describe('R2-09: primeiras telas justas', () => {
  it('Maré c0: um vão de 2 tiles e o gnoll longe da borda', () => {
    const c0 = lv('shore').screens[0];
    expect(gaps(c0.segments as [number, number, number?][])).toEqual([[10, 2]]);
    expect(c0.enemies).toEqual([[18, 'gnoll']]);
    expect(c0.storyItems).toEqual([[4, 'crest']]);
  });
  it('Pradaria c0: gnoll no tile 18', () => {
    expect(lv('road').screens[0].enemies).toEqual([[18, 'gnoll']]);
  });
  it('Naufrágio c0: nenhum vão de 3 tiles e o gnoll fora da borda de pouso', () => {
    const c0 = lv('wreck').screens[0];
    const g = gaps(c0.segments as [number, number, number?][]);
    expect(g[g.length - 1]).toEqual([12, 2]);
    expect(c0.enemies).toEqual([[19, 'gnoll_wreck']]);
  });
  it('Forja c0: vão de 2 tiles, sem flutuante nem inimigo; o gêiser continua no chão alto', () => {
    const def = lv('forgegate');
    const c0 = def.screens[0];
    expect(gaps(c0.segments as [number, number, number?][])).toEqual([[7, 2], [14, 2]]);
    expect(c0.floats ?? []).toEqual([]);
    expect(c0.enemies).toEqual([]);
    const g = def.field!.geysers!.find((x) => x[0] === 0)!;
    const seg = c0.segments.find(([s, n]) => g[1] >= s && g[1] < s + n)!;
    expect(seg[2]).toBe(g[2]);
  });
});

describe('R2-10: chefe guarda a parte da barra', () => {
  it('a vida ao renascer cai na mesma parte (Fácil e Padrão)', () => {
    for (let max = 4; max <= 24; max++)
      for (let s = 0; s < 3; s++) {
        const hp = refillHp(max, s, 'normal');
        expect(stageOf(hp, max), `max ${max} parte ${s}`).toBe(s);
        expect(refillHp(max, s, 'easy')).toBe(hp);
      }
    expect(refillHp(22, 1, 'normal')).toBe(14);
    expect(refillHp(22, 2, 'normal')).toBe(7);
  });
  it('Difícil volta com a vida cheia', () => {
    for (let s = 0; s < 3; s++) expect(refillHp(20, s, 'hard')).toBe(20);
  });
  it('avisos juntos tocam um som só (trava de 120 ms)', () => {
    expect(warnSfx(10_000)).toBe(true);
    expect(warnSfx(10_050)).toBe(false);
    expect(warnSfx(10_130)).toBe(true);
  });
});

describe('R2-11: fase vencida grava o tier da área', () => {
  beforeEach(() => {
    window.localStorage.clear();
    P.setFreePlay(false);
    P.newSlot(1, 'normal');
  });
  it('vencer a 1ª fase do Céu primeiro faz dele o 3º mundo', () => {
    const ceu = A.areaById('ceu')!;
    const lagoa = A.areaById('lagoa')!;
    P.completeLevel(A.levelIndex('sky'));
    expect(A.recommendedLevel(ceu)).toBe(5);
    expect(A.recommendedLevel(lagoa)).toBe(7);
    // Mais fases da mesma área não mudam o tier.
    P.completeLevel(A.levelIndex('emberclouds'));
    P.completeLevel(A.levelIndex('swampedge'));
    expect(A.areaTier(ceu)).toBe(2);
    expect(A.areaTier(lagoa)).toBe(3);
  });
  it('Maré e Pradaria não entram na ordem livre', () => {
    P.completeLevel(A.levelIndex('shore'));
    P.completeLevel(A.levelIndex('road'));
    expect(P.loadSlot(1)!.tiers).toEqual({});
    expect(A.areaTier(A.areaById('lagoa')!)).toBe(2);
  });
});
