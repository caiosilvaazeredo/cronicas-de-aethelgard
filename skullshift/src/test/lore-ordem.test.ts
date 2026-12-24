/**
 * R1-12 (rodada 1 de qualidade): depois da Pradaria as áreas abrem em qualquer ordem, então nenhuma
 * fala ou resumo dessas áreas pode contar fragmentos ("segundo", "quinto", "último fragmento").
 * Maré (1º) e Pradaria (2º) têm ordem fixa e podem contar.
 */
import { describe, expect, it, vi } from 'vitest';
import './setup-node';
vi.mock('phaser', async () => await import('./phaser-stub'));

const { AREAS } = await import('../game/areas');
const { CHAPTER_BY_ID } = await import('../data/lore');

const ORDINAL = /(primeir|segund|terceir|quart|quint|sext|sétim|oitav|non|últim)[oa]s? fragmento|quase a última|último guardião/i;

describe('lore em ordem livre', () => {
  it('áreas de ordem livre não contam fragmentos', () => {
    const livres = AREAS.filter((a) => a.id !== 'mare' && a.id !== 'pradaria');
    const bad: string[] = [];
    for (const a of livres)
      for (const id of a.levels)
        for (const ch of [CHAPTER_BY_ID[id], CHAPTER_BY_ID[`${id}_bee`]]) {
          if (!ch) continue;
          for (const t of [ch.blurb, ...ch.lines.map((l) => l.text)]) if (ORDINAL.test(t)) bad.push(`${id}: ${t}`);
        }
    expect(bad).toEqual([]);
  });
});
