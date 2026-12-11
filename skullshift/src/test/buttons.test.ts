/**
 * Placas e falas citam as ações pelo nome ("segure ATACAR"); com um controle definido, o nome
 * vira o botão daquele controle. Confere em todos os idiomas, com os textos reais do jogo.
 */
import { readFileSync } from 'node:fs';
import { afterAll, describe, expect, it, vi } from 'vitest';
import './setup-node';
vi.mock('phaser', async () => await import('./phaser-stub'));

const I = await import('../i18n');
const B = await import('../game/buttons');

const LANGS = ['pt-BR', 'pt-PT', 'en', 'es', 'fr', 'de', 'it', 'ja', 'zh-CN', 'ru', 'pl', 'tr'];
const DEVICES = ['kb-full', 'kb-right', 'pad0', 'touch'] as const;
// Textos em português que citam uma ação pelo nome (o botão "PULAR" sozinho é "pular a cena").
const ACTION = /(?<!\p{L})(PULAR|ATACAR|DEFESA|DEFENDER|PEGAR)(?!\p{L})/u;
const pt = Object.keys(JSON.parse(readFileSync(new URL('../i18n/locales/en.json', import.meta.url), 'utf8')) as Record<string, string>).filter(
  (k) => ACTION.test(k) && k.trim() !== 'PULAR',
);

async function use(l: string): Promise<void> {
  localStorage.setItem('skullshift.lang', l);
  await I.initI18n();
}

afterAll(async () => {
  B.setButtonDevice(undefined);
  await use('pt-BR');
});

describe('nome da ação vira o botão do controle', () => {
  it('há textos do jogo para conferir', () => {
    expect(pt.length).toBeGreaterThan(40);
  });

  for (const l of LANGS) {
    it(`${l}: todo texto que cita uma ação mostra um botão, sem colchete dobrado`, async () => {
      await use(l);
      for (const d of DEVICES) {
        B.setButtonDevice(d);
        for (const k of pt) {
          const out = B.buttonize(I.tr(k));
          expect(out, `${d}: ${k}`).not.toMatch(/\[\[|\]\]/);
          expect(out, `${d}: ${k}`).toMatch(/\[[^\]]+\]/);
        }
      }
    });
  }

  it('tela de toque em japonês e chinês: um colchete só', async () => {
    await use('ja');
    B.setButtonDevice('touch');
    expect(B.buttonize('「ガード」を長押し、「ジャンプ」で跳ぶ')).toBe('[ガード]を長押し、[ジャンプ]で跳ぶ');
    await use('zh-CN');
    expect(B.buttonize('按住“防御”格挡，按“攻击”反击')).toBe('按住[防御]格挡，按[攻击]反击');
  });

  it('palavra colada em outra não é trocada; sem controle, o texto fica igual', async () => {
    await use('pt-BR');
    B.setButtonDevice('pad0');
    expect(B.buttonize('Eles ATACARAM. Segure ATACAR.')).toBe('Eles ATACARAM. Segure [X].');
    B.setButtonDevice(undefined);
    expect(B.buttonize('Segure ATACAR.')).toBe('Segure ATACAR.');
  });

  it('formas flexionadas em russo, polonês e turco', async () => {
    B.setButtonDevice('pad0');
    await use('ru');
    expect(B.buttonize('Держи ЗАЩИТУ, нажми АТАКУ')).toBe('Держи [B], нажми [X]');
    await use('pl');
    expect(B.buttonize('Przytrzymaj GARDĘ')).toBe('Przytrzymaj [B]');
    await use('tr');
    expect(B.buttonize('SAVUN ya da SAVUNMA, SAVUNMAK değil')).toBe('[B] ya da [B], SAVUNMAK değil');
  });

  it('botão trocado pelo jogador: o texto mostra o novo (controle 1 e 2 usam a troca do controle)', async () => {
    const KEY = 'skullshift.settings.v1';
    const before = localStorage.getItem(KEY);
    localStorage.setItem('skullshift.lang', 'pt-BR');
    localStorage.setItem(KEY, JSON.stringify({ pad: { attack: [3] }, keys: { 'kb-full': { attack: [71] } } }));
    vi.resetModules();
    try {
      const B2 = await import('../game/buttons');
      await (await import('../i18n')).initI18n();
      for (const d of ['pad0', 'pad1'] as const) {
        B2.setButtonDevice(d);
        expect(B2.buttonize('Segure ATACAR.'), d).toBe('Segure [Y].');
      }
      B2.setButtonDevice('kb-full');
      expect(B2.buttonize('Segure ATACAR.')).toBe('Segure [G].');
      B2.setButtonDevice('kb-right');
      expect(B2.buttonize('Segure ATACAR.')).toBe('Segure [ENTER].');
      B2.setButtonDevice('touch');
      expect(B2.buttonize('Segure ATACAR.')).toBe('Segure [ATQ].');
    } finally {
      if (before === null) localStorage.removeItem(KEY);
      else localStorage.setItem(KEY, before);
    }
  });
});
