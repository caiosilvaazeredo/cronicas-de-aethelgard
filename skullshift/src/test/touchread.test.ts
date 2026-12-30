/**
 * Leitura dos botões de toque (Rodada 40): cada dedo aperta só o botão mais perto, "apertou
 * agora" só no primeiro quadro, ▲ escondido não conta, o manche de voo dá a direção, e um
 * "soltar" perdido se corrige no toque seguinte.
 */
import { describe, expect, it, vi } from 'vitest';
import './setup-node';
vi.mock('phaser', async () => await import('./phaser-stub'));
// O encaixe do rótulo mede o texto de verdade; aqui só interessa a leitura dos dedos.
vi.mock('../i18n', async (real) => ({ ...(await real<object>()), boxTr: (t: unknown) => t }));

type Fn = (e: unknown) => void;
const listeners: Record<string, Fn[]> = {};
const g = globalThis as unknown as Record<string, unknown>;
g.addEventListener = (t: string, f: Fn) => void (listeners[t] ??= []).push(f);
(g.document as Record<string, unknown>).addEventListener = (t: string, f: Fn) => void (listeners[t] ??= []).push(f);

const T = await import('../game/touch');

/** Dedos na tela agora: [id, x, y] (coordenadas do jogo; a escala do teste é 1). */
function touches(type: string, list: Array<[number, number, number]>): void {
  const ts = list.map(([identifier, pageX, pageY]) => ({ identifier, pageX, pageY }));
  for (const f of listeners[type] ?? []) f({ touches: Object.assign(ts, { item: (i: number) => ts[i] }) });
}

function chain(): Record<string, unknown> {
  const p: Record<string, unknown> = new Proxy({}, { get: () => () => p });
  return p;
}
const mouse = { isDown: false, wasTouch: false, x: 0, y: 0 };
function scene() {
  return {
    add: { circle: chain, text: chain, rectangle: chain },
    scale: { transformX: (x: number) => x, transformY: (y: number) => y },
    input: { manager: { mousePointer: mouse } },
    tweens: { add: () => undefined },
  } as never;
}
const at = (id: string, b: Array<[string, number, number, number]>) => b.find((s) => s[0] === id)!;
const layout = (flight = false) => T.touchLayout('full', undefined, false, flight, false, undefined, 1).specs;

describe('botões de toque: leitura dos dedos', () => {
  it('sem toque nenhum, o mouse aperta os botões (teste no computador)', () => {
    const pad = new T.TouchPad(scene(), 'full');
    const [, x, y] = at('jump', layout());
    Object.assign(mouse, { isDown: true, x, y });
    expect(pad.read().jumpPressed).toBe(true);
    Object.assign(mouse, { isDown: false });
    expect(pad.read().jumpHeld).toBe(false);
  });

  it('dedo no PULA: "apertou" só no primeiro quadro, "segurando" enquanto fica', () => {
    const pad = new T.TouchPad(scene(), 'full');
    const [, x, y] = at('jump', layout());
    touches('touchstart', [[1, x, y]]);
    let s = pad.read();
    expect([s.jumpPressed, s.jumpHeld]).toEqual([true, true]);
    s = pad.read();
    expect([s.jumpPressed, s.jumpHeld]).toEqual([false, true]);
    touches('touchend', []);
    s = pad.read();
    expect([s.jumpPressed, s.jumpHeld]).toEqual([false, false]);
  });

  it('depois do primeiro toque, clique simulado pelo celular (mouse) é ignorado', () => {
    const pad = new T.TouchPad(scene(), 'full');
    const [, x, y] = at('attack', layout());
    Object.assign(mouse, { isDown: true, x, y });
    expect(pad.read().attackHeld).toBe(false);
    Object.assign(mouse, { isDown: false });
  });

  it('um dedo na área de dois botões aperta só o mais perto (antes apertava os dois)', () => {
    const pad = new T.TouchPad(scene(), 'full');
    const J = at('jump', layout());
    const A = at('attack', layout());
    let pt: [number, number] | undefined;
    for (let t = 0; t <= 1 && !pt; t += 0.002) {
      const x = J[1] + (A[1] - J[1]) * t;
      const y = J[2] + (A[2] - J[2]) * t;
      const dj = Math.hypot(x - J[1], y - J[2]) / J[3];
      const da = Math.hypot(x - A[1], y - A[2]) / A[3];
      if (dj <= 1.25 && da <= 1.25 && dj < da) pt = [x, y];
    }
    expect(pt, 'as áreas do PULA e do ATQ se encostam').toBeDefined();
    touches('touchstart', [[1, pt![0], pt![1]]]);
    const s = pad.read();
    expect([s.jumpHeld, s.attackHeld]).toEqual([true, false]);
    touches('touchend', []);
  });

  it('vários dedos: andar, defender e atacar ao mesmo tempo', () => {
    const pad = new T.TouchPad(scene(), 'full');
    const b = layout();
    touches('touchstart', [[1, at('right', b)[1], at('right', b)[2]], [2, at('guard', b)[1], at('guard', b)[2]], [3, at('attack', b)[1], at('attack', b)[2]]]);
    const s = pad.read();
    expect([s.right, s.guard, s.attackPressed, s.left, s.jumpHeld]).toEqual([true, true, true, false, false]);
    touches('touchend', []);
  });

  it('dedo longe de tudo (no meio da tela) não aperta nada', () => {
    const pad = new T.TouchPad(scene(), 'full');
    touches('touchstart', [[1, 640, 300]]);
    const s = pad.read();
    expect(Object.values(s).some(Boolean)).toBe(false);
    touches('touchend', []);
  });

  it('▲ escondido não conta; perto da escada, sim', () => {
    const pad = new T.TouchPad(scene(), 'full');
    const [, x, y] = at('up', layout());
    touches('touchstart', [[1, x, y]]);
    expect(pad.read().climb).toBe(false);
    expect(pad.hits(x, y)).toBe(false);
    pad.showClimb(true);
    expect(pad.read().climb).toBe(true);
    expect(pad.hits(x, y)).toBe(true);
    pad.showClimb(false);
    expect(pad.read().climb).toBe(false);
    touches('touchend', []);
  });

  it('"soltar" perdido: o próximo toque traz a lista certa e o botão solta', () => {
    const pad = new T.TouchPad(scene(), 'full');
    const b = layout();
    touches('touchstart', [[1, at('attack', b)[1], at('attack', b)[2]]]);
    expect(pad.read().attackHeld).toBe(true);
    // o touchend do dedo 1 se perdeu; o dedo 2 encosta no ◀ e a lista só tem ele
    touches('touchstart', [[2, at('left', b)[1], at('left', b)[2]]]);
    const s = pad.read();
    expect([s.attackHeld, s.left]).toEqual([false, true]);
    // app em segundo plano: solta tudo
    for (const f of listeners.blur ?? []) f({});
    expect(pad.read().left).toBe(false);
  });

  it('escondido (menu aberto), nenhum botão aperta', () => {
    const pad = new T.TouchPad(scene(), 'full');
    const [, x, y] = at('jump', layout());
    touches('touchstart', [[1, x, y]]);
    pad.setVisible(false);
    expect(pad.read().jumpHeld).toBe(false);
    expect(pad.hits(x, y)).toBe(false);
    pad.setVisible(true);
    expect(pad.read().jumpPressed).toBe(true);
    touches('touchend', []);
  });

  it('manche de voo: direção pela posição do dedo; perto do centro, parado', () => {
    const pad = new T.TouchPad(scene(), 'full', undefined, undefined, false, true);
    const [, x, y, r] = at('stick', layout(true));
    const dir = (dx: number, dy: number) => {
      touches('touchmove', [[1, x + dx * r, y + dy * r]]);
      const s = pad.read();
      return [s.left, s.right, s.up, s.crouch];
    };
    expect(dir(0.8, 0)).toEqual([false, true, false, false]);
    expect(dir(-0.8, 0)).toEqual([true, false, false, false]);
    expect(dir(0, -0.8)).toEqual([false, false, true, false]);
    expect(dir(0, 0.8)).toEqual([false, false, false, true]);
    expect(dir(0.6, -0.6)).toEqual([false, true, true, false]);
    expect(dir(0.1, 0.05)).toEqual([false, false, false, false]);
    // dedo que escorregou um pouco para fora do desenho ainda guia
    expect(dir(1.5, 0)).toEqual([false, true, false, false]);
    touches('touchend', []);
  });

  it('versus: dedo no botão do outro jogador não aperta o meu', () => {
    const p1 = new T.TouchPad(scene(), 'left');
    const p2 = new T.TouchPad(scene(), 'right');
    const b2 = T.touchLayout('right', undefined, false, false, false, undefined, 1).specs;
    const [, x, y] = at('attack', b2);
    touches('touchstart', [[1, x, y]]);
    expect(p1.read().attackHeld).toBe(false);
    expect(p2.read().attackHeld).toBe(true);
    touches('touchend', []);
  });

  it('cada modo tem os seus botões (deitado e em pé)', async () => {
    const C = await import('../config');
    const saved = { ...C.VIEW };
    const ids = (side: 'full' | 'left' | 'right', flight: boolean, special: boolean, preset?: 'walk' | 'walk-jump') =>
      T.touchLayout(side, undefined, false, flight, special, preset, 1).specs.map((b) => b[0]).sort().join(',');
    try {
      for (const portrait of [false, true]) {
        Object.assign(C.VIEW, portrait ? { portrait: true, h: 2400 } : { portrait: false, h: 720 });
        const tag = portrait ? 'em pé' : 'deitado';
        expect(ids('full', false, false), tag).toBe('attack,crouch,guard,jump,left,pick,right,up');
        expect(ids('left', false, false), tag).toBe('attack,crouch,guard,jump,left,pick,right');
        expect(ids('full', true, false), tag).toBe('attack,stick');
        expect(ids('full', true, true), tag).toBe('attack,pick,stick');
        expect(ids('full', false, false, 'walk'), tag).toBe('jump,left,pick,right');
        expect(ids('full', false, false, 'walk-jump'), tag).toBe('jump,left,right');
      }
      Object.assign(C.VIEW, { portrait: true, h: 2400 });
      expect(T.touchLayout('left', undefined, false, false, false, undefined, 1).divider).toBeDefined();
      expect(T.touchLayout('right', undefined, false, false, false, undefined, 1).divider).toBeUndefined();
    } finally {
      Object.assign(C.VIEW, saved);
    }
  });
});
