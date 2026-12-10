/**
 * N2: dicionários de idioma. Cada tradução precisa ter os mesmos espaços {0}, {1}... do texto de
 * origem (senão o número some ou aparece "{1}" na tela), não pode estar vazia e mantém as quebras
 * de linha das pontas (o layout conta com elas).
 */
import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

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
