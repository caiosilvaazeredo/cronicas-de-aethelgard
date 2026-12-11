/**
 * Idioma na primeira abertura: o do endereço (?lang=), senão o escolhido antes, senão o do
 * aparelho (português de qualquer país vira o do Brasil, chinês vira o simplificado, e um idioma
 * que o jogo não tem vira inglês).
 */
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import './setup-node';
vi.mock('phaser', async () => await import('./phaser-stub'));

const I = await import('../i18n');
const g = globalThis as unknown as { location: { search: string }; navigator: { language: string } };
const nav = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
const setNav = (language: string) => Object.defineProperty(globalThis, 'navigator', { value: { ...g.navigator, language }, configurable: true, writable: true });

describe('idioma na primeira abertura', () => {
  beforeEach(() => {
    localStorage.clear();
    g.location.search = '';
  });
  afterAll(() => {
    if (nav) Object.defineProperty(globalThis, 'navigator', nav);
    localStorage.clear();
  });

  const pick = async (language: string): Promise<string> => {
    setNav(language);
    await I.initI18n();
    return I.lang();
  };

  it('pelo aparelho', async () => {
    expect(await pick('pt-BR')).toBe('pt-BR');
    expect(await pick('pt-AO')).toBe('pt-BR');
    expect(await pick('PT-pt')).toBe('pt-PT');
    expect(await pick('zh-TW')).toBe('zh-CN');
    expect(await pick('es-MX')).toBe('es');
    expect(await pick('sw-KE')).toBe('en');
  });

  it('o escolhido antes vence o aparelho; o do endereço vence os dois', async () => {
    setNav('de-DE');
    localStorage.setItem('skullshift.lang', 'fr');
    await I.initI18n();
    expect(I.lang()).toBe('fr');
    g.location.search = '?lang=ja';
    await I.initI18n();
    expect(I.lang()).toBe('ja');
    // Idioma que não existe no endereço ou guardado não vale.
    g.location.search = '?lang=xx';
    localStorage.setItem('skullshift.lang', 'yy');
    await I.initI18n();
    expect(I.lang()).toBe('de');
  });

  it('japonês põe o nome citado entre 「」', async () => {
    g.location.search = '?lang=ja';
    await I.initI18n();
    expect(I.tr('"Eu te seguro."')).toBe('「つかまえたぞ。」');
    expect(I.tr('“Eu te seguro.”')).toBe('「つかまえたぞ。」');
    // Em outro idioma, ficam as aspas de antes.
    g.location.search = '?lang=en';
    await I.initI18n();
    expect(I.tr('“Eu te seguro.”')).toMatch(/^“.+”$/);
  });
});
