/**
 * Conquistas (N2): ids únicos (o save e a Steam guardam pelo id), lista da Steam em dia, e cada
 * conquista é ganha pelo que diz, não por outra.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import './setup-node';
vi.mock('phaser', async () => await import('./phaser-stub'));

const { ACHIEVEMENTS, checkAchievements } = await import('../game/achievements');
const P = await import('../game/progress');
const { LEVELS } = await import('../game/level');
const { PROLOGUE } = await import('../game/areas');

describe('conquistas', () => {
  beforeEach(() => {
    window.localStorage.clear();
    P.setFreePlay(false);
    P.newSlot(1, 'normal');
  });

  it('cada conquista tem id próprio, só com letras minúsculas e números', () => {
    const ids = ACHIEVEMENTS.map((a) => a.id);
    const dup = ids.filter((id, i) => ids.indexOf(id) !== i);
    expect(dup).toEqual([]);
    for (const id of ids) expect(id).toMatch(/^[a-z0-9]+$/);
  });

  it('a lista para a Steam (desktop/achievements.csv) tem todas, na ordem do jogo', () => {
    const csv = readFileSync(new URL('../../desktop/achievements.csv', import.meta.url), 'utf8').trim().split('\n').slice(1);
    expect(csv.map((l) => l.split(',')[0].replace(/"/g, ''))).toEqual(ACHIEVEMENTS.map((a) => `ACH_${a.id.toUpperCase()}`));
  });

  it('terminar o prólogo não marca a do final secreto (e o final secreto ainda avisa depois)', () => {
    for (const id of PROLOGUE.levels) P.completeLevel(LEVELS.findIndex((l) => l.id === id));
    const first = checkAchievements().map((a) => a.id);
    expect(first).toContain('chosen');
    expect(P.hasAch('freechosen')).toBe(false);
    P.setEnding('chosen');
    const later = checkAchievements().map((a) => a.id);
    expect(later).toContain('freechosen');
    expect(later).toContain('free');
  });

  it('save novo não ganha nada; conferir duas vezes não avisa duas vezes', () => {
    expect(checkAchievements()).toEqual([]);
    P.completeLevel(LEVELS.findIndex((l) => l.id === 'shore'));
    expect(checkAchievements().map((a) => a.id)).toContain('wake');
    expect(checkAchievements()).toEqual([]);
  });

  it('Metade da Coroa pede 5 reis e Cacos de Lembrança pede 3 memórias (nem um a menos)', async () => {
    const { AREAS } = await import('../game/areas');
    const got = () => checkAchievements().map((a) => a.id);
    const beat = (n: number) => AREAS.slice(0, n).forEach((a) => a.levels.forEach((id) => P.completeLevel(LEVELS.findIndex((l) => l.id === id))));
    beat(4);
    expect(got()).not.toContain('seal5');
    beat(5);
    expect(got()).toContain('seal5');
    P.markSeen('memory-1');
    P.markSeen('memory-2');
    expect(got()).not.toContain('mem3');
    P.markSeen('memory-3');
    expect(got()).toContain('mem3');
  });
});
