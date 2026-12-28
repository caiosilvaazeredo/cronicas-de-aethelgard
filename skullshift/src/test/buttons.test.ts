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

describe('actionKey: tecla de cada ação, com a troca de botões (R3-01)', () => {
  it('padrão: passe/reserva em R, R, vírgula, SELECT, SELECT e PASSA; gestos e CPU sem tecla', async () => {
    await use('pt-BR');
    const want: Record<string, string> = { 'kb-full': 'R', 'kb-left': 'R', 'kb-right': ',', pad0: 'SELECT', pad1: 'SELECT', touch: 'PASSA', gesture: '', cpu: '' };
    for (const [d, k] of Object.entries(want)) expect(B.actionKey(d as never, 'reserve'), d).toBe(k);
    expect(B.actionKey('kb-left', 'attack')).toBe('F');
    expect(B.actionKey('pad0', 'jump')).toBe('A');
    expect(B.actionKey(undefined, 'attack')).toBe('');
  });

  it('ATACAR trocado para G: o aviso de reanimar diz "SEGURE G"; o selo do passe segue a troca', async () => {
    const KEY = 'skullshift.settings.v1';
    const before = localStorage.getItem(KEY);
    localStorage.setItem('skullshift.lang', 'pt-BR');
    localStorage.setItem(KEY, JSON.stringify({ pad: { reserve: [3] }, keys: { 'kb-left': { attack: [71], reserve: [84] } } }));
    vi.resetModules();
    try {
      await (await import('../i18n')).initI18n();
      const H = await import('../ui/coophud');
      expect(H.attackKey('kb-left')).toBe('G');
      expect(H.attackKey('kb-right')).toBe('ENTER');
      expect(H.attackKey('cpu')).toBe('');
      expect(H.passSeal('kb-left')).toBe('PASSA: T');
      expect(H.passSeal('kb-right')).toBe('PASSA: VÍRGULA');
      expect(H.passSeal('pad1')).toBe('PASSA: Y');
      for (const d of ['cpu', 'touch', 'gesture'] as const) expect(H.passSeal(d), d).toBe('');
    } finally {
      if (before === null) localStorage.removeItem(KEY);
      else localStorage.setItem(KEY, before);
    }
  });
});

describe('HUD do coop dentro da tela e legível (R3-07)', () => {
  it('aviso do balão: dentro da tela, abaixo do anel; balão fora da câmera vira anel na borda', async () => {
    const H = await import('../ui/coophud');
    const view = { left: 0, right: 1280, top: 50, bottom: 545 };
    // Na tela: o anel fica no balão e o aviso logo abaixo dele.
    let s = H.balloonSpot(600, 300, 40, 200, 26, view);
    expect([s.cx, s.cy, s.edge]).toEqual([600, 300, 0]);
    expect(s.ty).toBe(300 + 40 + 14);
    // Fora pela esquerda (o caso "…E ENTER" cortado): anel e aviso inteiros na tela.
    for (const x of [-300, -10, 1290, 1800]) {
      s = H.balloonSpot(x, 350, 40, 220, 26, view);
      expect(s.edge).toBe(x < 0 ? -1 : 1);
      expect(s.cx - 40).toBeGreaterThan(view.left);
      expect(s.cx + 40).toBeLessThan(view.right);
      expect(s.tx - 110).toBeGreaterThanOrEqual(view.left + 12);
      expect(s.tx + 110).toBeLessThanOrEqual(view.right - 12);
    }
    // Balão alto (perto da faixa do HUD) ou baixo demais: tudo entre o HUD e os botões.
    for (const y of [-100, 0, 700, 900]) {
      s = H.balloonSpot(640, y, 40, 200, 26, view);
      expect(s.cy - 40).toBeGreaterThanOrEqual(view.top);
      expect(s.ty).toBeGreaterThan(s.cy + 40);
      expect(s.ty + 26).toBeLessThanOrEqual(view.bottom);
    }
  });

  it('"DE OLHO EM PICO" no céu de coop_boss: contraste ≥ 4,5:1 (antes 1,55:1)', async () => {
    const H = await import('../ui/coophud');
    const sky = 0x4bb7b0; // rgb(75,183,176), medido na captura coop_boss-luta-2
    expect(H.contrast(0x2f86e0, sky)).toBeLessThan(1.7);
    const plate = H.blend(0x10223a, H.HUD_PLATE_A, sky);
    expect(H.contrast(0xfff7dc, plate)).toBeGreaterThanOrEqual(4.5);
    // Também no céu mais claro do jogo (quase branco).
    expect(H.contrast(0xfff7dc, H.blend(0x10223a, H.HUD_PLATE_A, 0xffffff))).toBeGreaterThanOrEqual(4.5);
    expect(H.HUD_TEXT.color).toBe('#fff7dc');
  });
});
