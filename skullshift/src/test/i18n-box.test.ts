/** Encaixe de texto pela caixa e quebra de linha em japonês, com um Text que mede 0,5 da letra (1 no japonês). */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import './setup-node';
const wide = (s: string) => [...s].reduce((n, c) => n + (c > '⺀' ? 1 : 0.5), 0);
class FakeText {
  width = 0;
  lines: string[] = [];
  text = '';
  scene = {};
  padding = { left: 0, right: 0 };
  style: { fontSize: string; strokeThickness: number; wordWrapWidth: number | null; wordWrapCallback?: (t: string, o: unknown) => string[] };
  context = { measureText: (s: string) => ({ width: wide(s) * parseFloat(this.style.fontSize) }) };
  constructor(text: string, size: number, wrap: number | null = null) {
    this.style = { fontSize: `${size}px`, strokeThickness: 0, wordWrapWidth: wrap };
    this.setText(text);
  }
  private update() {
    const { wordWrapCallback: cb } = this.style;
    this.lines = cb ? cb(this.text, this) : this.text.split('\n');
    this.width = Math.max(...this.lines.map((l) => this.context.measureText(l).width));
    return this;
  }
  setText(v: string | string[]) {
    this.text = Array.isArray(v) ? v.join('\n') : v;
    return this.update();
  }
  setFontSize(n: number) {
    this.style.fontSize = `${n}px`;
    return this.update();
  }
  setWordWrapWidth(w: number | null) {
    this.style.wordWrapWidth = w;
    return this.update();
  }
}
vi.mock('phaser', () => ({ default: { GameObjects: { Text: FakeText } } }));
const I = await import('../i18n');
const make = (t: string, size: number, wrap?: number) => new FakeText(t, size, wrap);
const boxTr = I.boxTr as unknown as (t: FakeText, w: number) => FakeText;
const noTr = I.noTr as unknown as (t: FakeText) => FakeText;
const boxGroup = I.boxGroup as unknown as (t: FakeText[], w: number) => number;
const baseFont = I.baseFont as unknown as (t: FakeText) => number;
const px = (t: FakeText) => parseFloat(t.style.fontSize);
const use = async (l: string) => {
  localStorage.setItem('skullshift.lang', l);
  await I.initI18n();
  I.hookText();
};

describe('caixa (boxTr)', () => {
  beforeEach(() => use('pt-BR'));
  it('vale em português: só encolhe se passar, e volta quando cabe', () => {
    const t = boxTr(make('OI', 20), 100);
    expect(px(t)).toBe(20);
    t.setText('UM RÓTULO COMPRIDO DEMAIS');
    expect(t.width).toBeLessThanOrEqual(100);
    expect(baseFont(t)).toBe(20);
    t.setText('OI');
    expect(px(t)).toBe(20);
  });
  it('letra trocada pela cena passa a ser a base', () => {
    const t = boxTr(make('UM RÓTULO COMPRIDO', 20), 100);
    boxTr(t.setFontSize(30), 1000);
    expect(px(t)).toBe(30);
  });
  it('desfaz o encolhimento de quem ainda não tinha caixa', async () => {
    await use('de');
    const t = make('PULAR', 20);
    const w = t.width;
    boxTr(t, 1000);
    expect(px(t)).toBe(20);
    expect(t.width).toBeGreaterThanOrEqual(w);
  });
  it('texto já traduzido (noTr) também cabe', () => {
    const t = boxTr(noTr(make('', 20)), 60);
    t.setText('UM NOME COMPRIDO');
    expect(t.width).toBeLessThanOrEqual(60);
  });
  it('lista: todas com a letra da mais apertada, também depois de trocar o texto', () => {
    const a = make('A', 20);
    const b = make('UMA LINHA COMPRIDA', 20);
    const min = boxGroup([a, b], 100);
    expect(px(a)).toBe(min);
    expect(px(b)).toBe(min);
    b.setText('B');
    expect([px(a), px(b)]).toEqual([20, 20]);
  });
});

describe('japonês: quebra de linha', () => {
  beforeEach(() => use('ja'));
  it('largura dada depois: 46 letras saem em 2 linhas ou mais, dentro do limite', () => {
    const t = noTr(make('あ'.repeat(45) + '。', 40));
    expect(t.lines.length).toBe(1);
    t.setWordWrapWidth(1200);
    expect(t.lines.length).toBeGreaterThanOrEqual(2);
    expect(t.width).toBeLessThanOrEqual(1200);
  });
  it('[SHIFT] e palavra latina não se partem; abertura não fica no fim; pontuação cabe', () => {
    for (let n = 1; n < 14; n++) {
      const t = noTr(make(`${'あ'.repeat(n)}[SHIFT]「SKULLSHIFT」を、おす。`, 10));
      t.setWordWrapWidth(100);
      expect(t.lines.join('')).toBe(t.text);
      expect(t.lines.some((l) => l.includes('[SHIFT]'))).toBe(true);
      expect(t.lines.some((l) => l.includes('SKULLSHIFT'))).toBe(true);
      for (const l of t.lines) {
        expect(l).not.toMatch(/「$|^[、。」]/);
        expect(wide(l) * 10).toBeLessThanOrEqual(100);
      }
    }
  });
});
