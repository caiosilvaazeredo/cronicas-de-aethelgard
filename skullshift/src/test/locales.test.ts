/**
 * N2: dicionários de idioma. Cada tradução precisa ter os mesmos espaços {0}, {1}... do texto de
 * origem (senão o número some ou aparece "{1}" na tela), não pode estar vazia e mantém as quebras
 * de linha das pontas (o layout conta com elas).
 */
import { describe, expect, it, vi } from 'vitest';
import './setup-node';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

vi.mock('phaser', async () => await import('./phaser-stub'));
const { TIPS } = await import('../data/tips');
const { COOP_LEVELS } = await import('../game/coopLevels');
const { LEVELS } = await import('../game/level');

const dir = join(__dirname, '../i18n/locales');
const files = readdirSync(dir).filter((f) => f.endsWith('.json'));
const holes = (s: string) => (s.match(/\{\d+\}/g) ?? []).sort().join('');

describe('dicionários de idioma', () => {
  it('existem os 11 idiomas além do pt-BR', () => {
    expect(files.length).toBe(11);
  });
  for (const f of files) {
    it(`${f}: espaços {n}, textos vazios e quebras de linha das pontas`, () => {
      const dict = JSON.parse(readFileSync(join(dir, f), 'utf8')) as Record<string, unknown>;
      const bad: string[] = [];
      for (const [pt, t] of Object.entries(dict)) {
        const show = JSON.stringify(pt).slice(0, 60);
        if (typeof t !== 'string') {
          bad.push(`${show}: não é texto`);
          continue;
        }
        if (pt.trim() && !t.trim()) bad.push(`${show}: vazio`);
        if (holes(pt) !== holes(t)) bad.push(`${show}: ${holes(pt)} -> ${holes(t)}`);
        if (/^\n/.test(pt) !== /^\n/.test(t) || /\n$/.test(pt) !== /\n$/.test(t)) bad.push(`${show}: quebra de linha nas pontas`);
      }
      expect(bad).toEqual([]);
    });
  }
});

/** Frase trocada em português sem tradução volta ao português nos outros idiomas, sem erro na tela. */
describe('explicações traduzidas (IDI-08 e IDI-09)', () => {
  const read = (l: string) => JSON.parse(readFileSync(join(dir, `${l}.json`), 'utf8')) as Record<string, string>;
  const all = Object.fromEntries(files.map((f) => [f.replace('.json', ''), read(f.replace('.json', ''))]));
  type Screen = { sign?: [number, string] };
  const levels = [...LEVELS, ...Object.values(COOP_LEVELS)] as unknown as { id: string; intro?: string; screens?: Screen[] }[];
  const signs = [...new Set(levels.flatMap((l) => (l.screens ?? []).flatMap((s) => (s.sign ? [s.sign[1]] : []))))];

  it('todo idioma (menos pt-PT, que só guarda o que muda) tem as chaves do inglês', () => {
    const ok = new Set(['AD ←→', 'IDIOMA · LANGUAGE']);
    const bad = Object.entries(all).flatMap(([l, d]) => (l === 'pt-PT' ? [] : Object.keys(all.en).filter((k) => !(k in d) && !ok.has(k)).map((k) => `${l}: ${k}`)));
    expect(bad).toEqual([]);
  });
  it('toda placa, abertura de fase e dica tem tradução', () => {
    const texts = [...signs, ...levels.flatMap((l) => (l.intro ? [l.intro] : [])), ...TIPS.map((t) => t.text)];
    expect(texts.length).toBeGreaterThan(150);
    expect([...new Set(texts)].filter((s) => !(s in all.en) && !(s.replace(/\d+/, '{0}') in all.en))).toEqual([]);
  });
  it('placas: até 3 linhas de 21 letras (12 em japonês e chinês)', () => {
    const bad: string[] = [];
    for (const s of signs)
      for (const [l, d] of [['pt-BR', {}], ...Object.entries(all)] as [string, Record<string, string>][]) {
        const lines = (d[s] ?? s).split('\n');
        const max = l === 'ja' || l === 'zh-CN' ? 12 : 21;
        if (lines.length > 3 || lines.some((x) => [...x].length > max)) bad.push(`${l}: ${lines.join(' | ')}`);
      }
    expect(bad).toEqual([]);
  });
});
