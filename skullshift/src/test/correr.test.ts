/** CORRER e gestos nos textos: cada aparelho lê o que ele mesmo faz, com os ajustes de agora. */
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import './setup-node';
vi.mock('phaser', async () => {
  const stub = (await import('./phaser-stub')).default as unknown as Record<string, unknown>;
  const KeyCodes: Record<string, number> = { A: 65, D: 68, E: 69, F: 70, G: 71, J: 74, K: 75, L: 76, Q: 81, R: 82, S: 83, W: 87, SPACE: 32, SHIFT: 16, LEFT: 37, UP: 38, RIGHT: 39, DOWN: 40, ENTER: 13, TAB: 9, PERIOD: 190, COMMA: 188, FORWARD_SLASH: 191, NUMPAD_ZERO: 96, NUMPAD_ONE: 97, NUMPAD_TWO: 98, NUMPAD_THREE: 99 };
  return { default: new Proxy(stub, { get: (t, k) => (k === 'Input' ? { Keyboard: { KeyCodes } } : t[k as string]) }) };
});

(document as unknown as { querySelector: () => null }).querySelector ??= () => null;
const I = await import('../i18n');
const B = await import('../game/buttons');
const S = await import('../game/settings');
const { setInputMode } = await import('../ui/hotkey');
const { LEVELS } = await import('../game/level');

const WORD: Record<string, string> = { 'pt-BR': 'CORRER', 'pt-PT': 'CORRER', en: 'RUN', es: 'CORRER', fr: 'COURIR', de: 'LAUFEN', it: 'CORRI', ja: '「ダッシュ」', 'zh-CN': '“奔跑”', ru: 'БЕГ', pl: 'BIEG', tr: 'KOŞ' };
const use = async (l: string) => {
  localStorage.setItem('skullshift.lang', l);
  await I.initI18n();
};
const on = (d: Parameters<typeof B.setButtonDevice>[0], text: string) => {
  B.setButtonDevice(d);
  return B.buttonize(text);
};

beforeEach(async () => {
  S.resetSettings();
  setInputMode('kb');
  await use('pt-BR');
});
afterAll(() => {
  B.setButtonDevice(undefined);
  S.resetSettings();
});

describe('CORRER vira o jeito de correr do aparelho', () => {
  const T = 'CORRER: segure.';
  it('tecla própria, 2× na direção ou arrastar longe', () => {
    expect(on('kb-full', T)).toBe('[SHIFT]: segure.');
    expect(on('kb-left', T)).toBe('[2× D]: segure.');
    expect(on('kb-right', T)).toBe('[2× ▶]: segure.');
    expect(on('pad0', T)).toBe('[2× ▶]: segure.');
    expect(on('touch', T)).toBe('[2× ▶]: segure.');
    expect(on('gesture', T)).toBe('[ARRASTE LONGE]: segure.');
    // Dois jogadores (sem aparelho definido): fica o nome da ação.
    expect(on(undefined, T)).toBe(T);
  });
  it('segue a tecla trocada', () => {
    S.setSetting('keys', { 'kb-full': { sprint: [67] }, 'kb-left': { right: [72] } });
    expect(on('kb-full', T)).toBe('[C]: segure.');
    expect(on('kb-left', T)).toBe('[2× H]: segure.');
  });
  it('sem toque duplo: não manda fazer o impossível, diz onde se liga', () => {
    S.setSetting('doubleTapSprint', false);
    for (const d of ['kb-left', 'kb-right', 'pad0', 'touch'] as const) expect(on(d, T), d).toBe('CORRER (ligue em CONFIGURAÇÕES): segure.');
    expect(on('kb-full', T)).toBe('[SHIFT]: segure.');
    expect(on('gesture', T)).toBe('[ARRASTE LONGE]: segure.');
  });
  it('nos 12 idiomas; palavra comum das falas não é trocada', async () => {
    for (const [l, w] of Object.entries(WORD)) {
      await use(l);
      expect(on('pad0', `${w}: ok`), l).toBe('[2× ▶]: ok');
    }
    await use('ja');
    expect(on('pad0', 'ダッシュで突進')).toBe('ダッシュで突進');
  });
  it('a placa da Escadaria usa a palavra', () => {
    const signs = LEVELS.find((l) => l.id === 'stairs')!.screens.flatMap((s) => (s.sign ? [s.sign[1]] : []));
    expect(signs.map((t) => on('kb-full', t))).toContain('[SHIFT]: segure.\nNo vão, [ESPAÇO] 2×.');
  });
});

describe('gestos têm palavras próprias', () => {
  const T = 'PULAR, ATACAR, DEFENDER, PEGAR';
  it('a mão no toque, o mouse fora dele', () => {
    setInputMode('touch');
    expect(on('gesture', T)).toBe('[DESLIZE ▲], [TOQUE], [2º DEDO], [SEGURE PARADO]');
    setInputMode('kb');
    expect(on('gesture', T)).toBe('[DESLIZE ▲], [CLIQUE], [BOTÃO DIREITO], [SEGURE PARADO]');
    // Continua sem tecla para quem pergunta pela tecla (selos do HUD).
    expect(B.actionKey('gesture', 'attack')).toBe('');
  });
});
