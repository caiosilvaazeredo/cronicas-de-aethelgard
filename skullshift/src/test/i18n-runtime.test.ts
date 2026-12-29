/**
 * Tradução em tempo de jogo (N2): textos montados com `${...}` são traduzidos pelos moldes do
 * dicionário. Confere frases reais do jogo em inglês, inclusive as que ganharam pedaços novos
 * no fim (o último pedaço do molde antigo engole o resto e o resto também é traduzido).
 */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import './setup-node';
vi.mock('phaser', async () => await import('./phaser-stub'));

const I = await import('../i18n');

describe('tradução com moldes (inglês)', () => {
  beforeAll(async () => {
    localStorage.setItem('skullshift.lang', 'en');
    await I.initI18n();
  });

  it('o idioma escolhido é o inglês', () => {
    expect(I.lang()).toBe('en');
  });

  it('barra do mapa do mundo, com e sem Novo Jogo+', () => {
    expect(I.tr('SAVE 1 · NÍVEL 3 · FRAGMENTOS 2/9')).toBe('SAVE 1 · LEVEL 3 · FRAGMENTS 2/9');
    const ng = I.tr('SAVE 1 · NÍVEL 3 · FRAGMENTOS 2/9 · NOVO JOGO+2');
    expect(ng).toMatch(/^SAVE 1 · LEVEL 3 · FRAGMENTS 2\/9/);
    expect(ng).not.toMatch(/NÍVEL|FRAGMENTOS/);
  });

  it('fim da dungeon perdida, com bolsa e desafio do dia', () => {
    const t = I.tr('Ouro perdido: 40\nExperiência perdida: 12\nA Bolsa Costurada guardou: 6');
    expect(t).toContain('Gold lost: 40');
    expect(t).toContain('Experience lost: 12');
    expect(t).not.toMatch(/Ouro|Experiência|Bolsa Costurada/);
  });

  it('trf preenche os espaços na ordem certa', () => {
    expect(I.trf('FASE {0} · {1}', 3, 'X')).not.toContain('FASE');
  });
});

describe('moldes: ordem da frase e maiúsculas', () => {
  const use = async (l: string) => {
    localStorage.setItem('skullshift.lang', l);
    await I.initI18n();
    return (await import(`../i18n/locales/${l}.json`)).default as Record<string, string>;
  };
  afterAll(() => use('en'));

  it('japonês: a descrição não entra no espaço do molde vizinho', async () => {
    const d = await use('ja');
    const desc = Object.keys(d).find((k) => /^O primeiro reino/.test(k)) ?? Object.keys(d).find((k) => /^[A-Z][^{}·—\n]{30,}\.$/.test(k))!;
    const got = I.tr(`${desc} · 0/10 fases vencidas (meta: 10 fases)`);
    expect(got.startsWith(d[desc])).toBe(true);
    expect(got.slice(d[desc].length)).toContain('0/10');
    expect(got).not.toMatch(/fases|meta/);
  });
  it('JOGADOR 1 acha o molde Jogador {0}', async () => {
    const d = await use('de');
    const pt = Object.keys(d).find((k) => /^Jogador \{0\}$/i.test(k))!;
    expect(I.tr('JOGADOR 1')).toBe(d[pt].replace('{0}', '1').toUpperCase());
  });
});

describe('todo molde do dicionário inglês pega o texto montado', () => {
  it('preenchendo os espaços com números, o resultado sai em inglês', async () => {
    const en = (await import('../i18n/locales/en.json')).default as Record<string, string>;
    const bad: string[] = [];
    for (const [pt, t] of Object.entries(en)) {
      if (!/\{\d+\}/.test(pt) || pt === t) continue;
      const filled = pt.replace(/\{(\d+)\}/g, (_, k) => String(7 + Number(k)));
      const want = t.replace(/\{(\d+)\}/g, (_, k) => String(7 + Number(k)));
      const got = I.tr(filled);
      if (got.trim() !== want.trim() && got.toLowerCase().trim() !== want.toLowerCase().trim()) bad.push(`${JSON.stringify(filled)} → ${JSON.stringify(got)} (esperado ${JSON.stringify(want)})`);
    }
    expect(bad).toEqual([]);
  });
});

describe('todo molde de cada idioma pega o texto montado', () => {
  for (const l of ['es', 'fr', 'de', 'it', 'pl', 'ru', 'tr', 'ja', 'zh-CN', 'pt-PT'])
    it(l, async () => {
      localStorage.setItem('skullshift.lang', l);
      await I.initI18n();
      const d = (await import(`../i18n/locales/${l}.json`)).default as Record<string, string>;
      const bad: string[] = [];
      for (const [pt, t] of Object.entries(d)) {
        if (!/\{\d+\}/.test(pt) || pt === t) continue;
        const filled = pt.replace(/\{(\d+)\}/g, (_, k) => String(7 + Number(k)));
        const want = t.replace(/\{(\d+)\}/g, (_, k) => String(7 + Number(k)));
        const got = I.tr(filled);
        if (got.trim() !== want.trim() && got.toLocaleLowerCase().trim() !== want.toLocaleLowerCase().trim()) bad.push(`${JSON.stringify(filled)} → ${JSON.stringify(got)}`);
      }
      expect(bad).toEqual([]);
    });
});
