/**
 * R1-12 (rodada 1 de qualidade): depois da Pradaria as áreas abrem em qualquer ordem, então nenhuma
 * fala ou resumo dessas áreas pode contar fragmentos ("segundo", "quinto", "último fragmento").
 * Maré (1º) e Pradaria (2º) têm ordem fixa e podem contar.
 * R2-13: o mesmo vale para as falas dentro das fases (BEATS), e nenhum lampejo de fase pode contar
 * as memórias 6 a 9 (a ponte na chuva, o roxo, a água gelada, o nome) antes delas: a memória grande
 * sai pela contagem de reis, mas o lampejo sai pela fase, em qualquer ordem. Só o Santuário, que
 * abre depois das nove memórias, pode repeti-las.
 */
import { describe, expect, it, vi } from 'vitest';
import './setup-node';
vi.mock('phaser', async () => await import('./phaser-stub'));

const { AREAS, CENTER } = await import('../game/areas');
const { CHAPTER_BY_ID, MEMORIES, REVELATION } = await import('../data/lore');
const { BEATS } = await import('../data/beats');

const ORDINAL = /(primeir|segund|terceir|quart|quint|sext|sétim|oitav|non|últim)[oa]s? fragmento|quase a última|último guardião|falta um só|quase fechad/i;
const livres = () => AREAS.filter((a) => a.id !== 'mare' && a.id !== 'pradaria');

/** Sequências de 4 palavras seguidas (sem pontuação nem caixa) de um texto. */
const grams = (t: string, n = 4): string[] => {
  const w = t.toLowerCase().normalize('NFC').replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter(Boolean);
  return w.slice(0, Math.max(0, w.length - n + 1)).map((_, i) => w.slice(i, i + n).join(' '));
};

describe('lore em ordem livre', () => {
  it('áreas de ordem livre não contam fragmentos', () => {
    const bad: string[] = [];
    for (const a of livres())
      for (const id of a.levels)
        for (const ch of [CHAPTER_BY_ID[id], CHAPTER_BY_ID[`${id}_bee`]]) {
          if (!ch) continue;
          for (const t of [ch.blurb, ...ch.lines.map((l) => l.text)]) if (ORDINAL.test(t)) bad.push(`${id}: ${t}`);
        }
    expect(bad).toEqual([]);
  });

  it('falas dentro das fases de ordem livre também não contam reis nem fragmentos', () => {
    const bad: string[] = [];
    for (const a of livres())
      for (const id of a.levels) for (const [, , t] of BEATS[id] ?? []) if (ORDINAL.test(t)) bad.push(`${id}: ${t}`);
    expect(bad).toEqual([]);
  });

  it('nenhuma fala de fase (fora do Santuário) repete trecho das memórias 6 a 9', () => {
    const tarde = new Set(MEMORIES.slice(5).flatMap((m) => m.lines.flatMap((l) => grams(l))));
    expect(tarde.size).toBeGreaterThan(20);
    const centro = new Set(CENTER.levels);
    const bad: string[] = [];
    for (const [id, beats] of Object.entries(BEATS)) {
      if (centro.has(id)) continue;
      for (const [, , t] of beats) {
        const hit = grams(t).find((g) => tarde.has(g));
        if (hit) bad.push(`${id}: "${hit}" em ${t}`);
      }
    }
    expect(bad).toEqual([]);
  });

  it('a revelação começa sabendo da ponte: Ossian não pergunta pelo Portão (R3-10, E13)', () => {
    const t = REVELATION.lines.map((l) => l.text);
    expect(t.filter((x) => /Cadê o Portão/i.test(x))).toEqual([]);
    expect(t[0]).toMatch(/ponte/);
  });
});
