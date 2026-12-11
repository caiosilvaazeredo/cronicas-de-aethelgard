/**
 * Botões de toque em vários aparelhos (em pé e deitado, 3 tamanhos de botão, todos os modos):
 * nenhum cortado pela borda, nenhum por cima do jogo, nenhum por cima de outro.
 */
import { afterAll, describe, expect, it, vi } from 'vitest';
import './setup-node';
vi.mock('phaser', async () => await import('./phaser-stub'));
const C = await import('../config');
const T = await import('../game/touch');

const g = globalThis as unknown as Record<string, unknown> & { document: Record<string, unknown> & { body: Record<string, unknown> } };
const saved = { w: g.innerWidth, h: g.innerHeight, ce: g.document.createElement, ap: g.document.body.appendChild, view: { ...C.VIEW } };
afterAll(() => {
  g.innerWidth = saved.w;
  g.innerHeight = saved.h;
  g.document.createElement = saved.ce;
  g.document.body.appendChild = saved.ap;
  Object.assign(C.VIEW, saved.view);
});

/** Largura, altura e área segura do topo (notch), em px de tela. */
const DEVICES: Array<[string, number, number, number]> = [
  ['iPhone SE', 375, 667, 20],
  ['iPhone 14', 390, 844, 47],
  ['iPhone 15 Pro Max', 430, 932, 59],
  ['Galaxy S8', 360, 740, 24],
  ['Pixel 7', 412, 915, 30],
  ['iPad mini', 744, 1133, 24],
  ['iPad', 768, 1024, 20],
  ['iPad Pro 12.9', 1024, 1366, 24],
  ['Fold aberto', 673, 841, 24],
  ['janela quase quadrada', 900, 1000, 0],
  ['celular deitado', 844, 390, 0],
  ['notebook', 1366, 768, 0],
  ['monitor', 1920, 1080, 0],
];

function screen(w: number, h: number, inset: number) {
  g.innerWidth = w;
  g.innerHeight = h;
  g.document.createElement = () => ({ style: {}, offsetHeight: inset, remove() {} });
  g.document.body.appendChild = () => undefined;
  const v = C.computeView();
  Object.assign(C.VIEW, v);
  return v;
}

type Mode = [string, Parameters<typeof T.touchLayout>];
function modes(portrait: boolean, size: number): Mode[] {
  const list: Mode[] = [
    ['1 jogador', ['full', undefined, false, false, false, undefined, size]],
    ['versus, esquerda', ['left', undefined, false, false, false, undefined, size]],
    ['versus, direita', ['right', undefined, false, false, false, undefined, size]],
    ['vila', ['full', undefined, false, false, false, 'walk', size]],
    ['minijogo', ['full', undefined, false, false, false, 'walk-jump', size]],
    ['voo', ['full', undefined, false, true, false, undefined, size]],
    ['voo com grito', ['full', undefined, false, true, true, undefined, size]],
  ];
  if (portrait) {
    C.computeSplit(C.VIEW.h);
    const area = { top: C.VIEW.h / 2 + C.SPLIT.hudS + C.SPLIT.bandH, h: C.VIEW.h / 2 - C.SPLIT.hudS - C.SPLIT.bandH };
    list.push(['mesa, de baixo', ['full', area, false, false, false, undefined, size]], ['mesa, de cima', ['full', area, true, false, false, undefined, size]]);
  }
  return list;
}

describe('botões de toque em vários aparelhos', () => {
  for (const [name, w, h, inset] of DEVICES) {
    it(name, () => {
      const v = screen(w, h, inset);
      for (const size of [0, 1, 2]) {
        for (const [mode, args] of modes(v.portrait, size)) {
          const area = args[1];
          const flip = args[2];
          const { specs } = T.touchLayout(...args);
          let top = v.portrait ? (area?.top ?? C.portraitPanelTop()) : 0;
          let bottom = v.portrait ? top + (area?.h ?? v.h - top) : v.h;
          if (flip) [top, bottom] = [v.h - bottom, v.h - top];
          const where = `${mode}, tamanho ${size}`;
          for (const [id, x, y, r] of specs) {
            expect(r, `${where}: ${id}`).toBeGreaterThan(20);
            expect(x - r, `${where}: ${id} à esquerda`).toBeGreaterThanOrEqual(-0.5);
            expect(x + r, `${where}: ${id} à direita`).toBeLessThanOrEqual(C.W + 0.5);
            expect(y - r, `${where}: ${id} em cima`).toBeGreaterThanOrEqual(top - 0.5);
            expect(y + r, `${where}: ${id} embaixo`).toBeLessThanOrEqual(bottom + 0.5);
          }
          for (let i = 0; i < specs.length; i++)
            for (let j = i + 1; j < specs.length; j++) {
              const [a, b] = [specs[i], specs[j]];
              expect(Math.hypot(a[1] - b[1], a[2] - b[2]), `${where}: ${a[0]} e ${b[0]} se encostam`).toBeGreaterThanOrEqual(a[3] + b[3] - 0.5);
            }
          const l = specs.find((s) => s[0] === 'left');
          const r = specs.find((s) => s[0] === 'right');
          if (l && r && !flip) expect(l[1], `${where}: ◀ à esquerda de ▶`).toBeLessThan(r[1]);
        }
      }
    });
  }

  it('num celular comum em pé, os botões ficam onde o desenho manda', () => {
    const v = screen(390, 844, 47);
    const { specs } = T.touchLayout('full', undefined, false, false, false, undefined, 1);
    const top = C.portraitPanelTop();
    const atk = specs.find((s) => s[0] === 'attack')!;
    expect(atk[1]).toBeCloseTo(0.85 * C.W);
    expect(atk[2]).toBeCloseTo(top + 0.66 * (v.h - top));
    expect(atk[3]).toBeCloseTo(0.11 * C.W);
  });
});
