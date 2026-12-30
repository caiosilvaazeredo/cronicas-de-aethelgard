import { beforeEach, describe, expect, it, vi } from 'vitest';
import '../test/setup-node';
vi.mock('phaser', async () => await import('../test/phaser-stub'));
const { setInputMode } = await import('./hotkey');
const { focusNav, nearest } = await import('./focus');
const { footerSlots } = await import('./footer');

type Fn = (...a: never[]) => void;
const bus = () => {
  const m = new Map<string, Set<Fn>>();
  const on = (e: string, f: Fn) => void m.set(e, (m.get(e) ?? new Set()).add(f));
  return { on, once: on, off: (e: string, f: Fn) => void m.get(e)?.delete(f), emit: (e: string, ...a: unknown[]) => [...(m.get(e) ?? [])].forEach((f) => (f as (...x: unknown[]) => void)(...a)) };
};
function setup() {
  const events = bus();
  const keyboard = bus();
  const pad = { connected: true, buttons: Array.from({ length: 16 }, () => ({ pressed: false })), axes: [0, 0].map(() => ({ v: 0, getValue() { return this.v; } })) };
  const scene = { events, input: { keyboard, gamepad: { gamepads: [pad] } } };
  const item = (x: number, y: number, w = 100, h = 100) => {
    const b = bus();
    return { ...b, scene, visible: true, x, y, scaleX: 1, width: w, height: h, focus: false, press: vi.fn(), setFocus(on: boolean) { this.focus = on; } };
  };
  const key = (code: string, repeat = false) => keyboard.emit('keydown', { code, repeat });
  return { scene, pad, item, key, tick: () => events.emit('update'), events };
}
const nav = (s: ReturnType<typeof setup>, objs: unknown[], o = {}) => focusNav(s.scene as never, objs.map((obj) => ({ obj, act: () => undefined })) as never, o);

beforeEach(() => setInputMode('kb'));

describe('foco', () => {
  it('vai ao vizinho mais próximo e não dá a volta', () => {
    const s = setup();
    const f = nav(s, [s.item(100, 100), s.item(300, 100), s.item(100, 300), s.item(300, 300)]);
    s.key('ArrowLeft');
    s.key('ArrowUp');
    expect(f.at()).toBe(0);
    s.key('KeyD');
    expect(f.at()).toBe(1);
    s.key('ArrowRight');
    expect(f.at()).toBe(1);
    s.key('ArrowDown');
    expect(f.at()).toBe(3);
    s.key('ArrowLeft');
    expect(f.at()).toBe(2);
  });
  it('de lado, não muda de fileira', () => {
    const box = (x: number, y: number, w: number, h: number) => ({ x, y, w, h });
    const list = [box(300, 300, 500, 400), box(1100, 668, 250, 58), box(900, 200, 500, 100)];
    expect(nearest(list, 0, 'right')).toBe(2);
    expect(nearest(list, 2, 'down')).toBe(1);
    expect(nearest([list[0], null, null], 0, 'right')).toBe(-1);
  });
  it('tecla ou botão já apertado ao entrar não aciona', () => {
    const s = setup();
    const a = s.item(100, 100);
    s.pad.buttons[0].pressed = true;
    nav(s, [a]);
    s.key('Enter', true);
    s.tick();
    s.tick();
    expect(a.press).not.toHaveBeenCalled();
    s.pad.buttons[0].pressed = false;
    s.tick();
    s.pad.buttons[0].pressed = true;
    s.tick();
    s.tick();
    expect(a.press).toHaveBeenCalledTimes(1);
    s.key('Space');
    expect(a.press).toHaveBeenCalledTimes(2);
  });
  it('a cena pode ficar com uma tecla ou um comando do controle; pausado não anda', () => {
    const s = setup();
    const a = s.item(100, 100);
    const back = vi.fn();
    const f = nav(s, [a, s.item(300, 100)], { back, onKey: (e: KeyboardEvent) => e.code === 'Space', onPad: (_: number, c: string) => c === 'ok' });
    s.key('Space');
    s.tick();
    s.pad.buttons[0].pressed = true;
    s.tick();
    expect(a.press).not.toHaveBeenCalled();
    s.pad.buttons[1].pressed = true;
    s.tick();
    expect(back).toHaveBeenCalledTimes(1);
    f.pause(true);
    s.key('ArrowRight');
    s.key('Escape');
    expect(f.at()).toBe(0);
    expect(back).toHaveBeenCalledTimes(1);
  });
  it('moldura some no toque e volta com tecla; saiu da tela, para de ouvir', () => {
    const s = setup();
    setInputMode('touch');
    const a = s.item(100, 100);
    nav(s, [a]);
    expect(a.focus).toBe(false);
    setInputMode('kb');
    s.tick();
    expect(a.focus).toBe(true);
    s.events.emit('shutdown');
    s.key('Enter');
    expect(a.press).not.toHaveBeenCalled();
  });
  it('replace troca os itens e ignora o que sumiu', () => {
    const s = setup();
    const [a, b, c] = [s.item(100, 100), s.item(300, 100), s.item(500, 100)];
    const f = nav(s, [a, b, c], { start: 2 });
    f.replace([{ obj: a, act() {} }, { obj: b, act() {} }] as never);
    expect(f.at()).toBe(1);
    expect(c.focus).toBe(false);
    b.visible = false;
    s.key('ArrowRight');
    expect(f.at()).toBe(0);
  });
});

describe('rodapé', () => {
  const tidy = (list: Array<{ x: number; y: number; w: number }>) => {
    for (const b of list) {
      expect(b.x - b.w / 2).toBeGreaterThanOrEqual(24);
      expect(b.x + b.w / 2).toBeLessThanOrEqual(1256);
    }
    list.forEach((a, i) => list.slice(i + 1).forEach((b) => a.y === b.y && expect(Math.abs(a.x - b.x) - (a.w + b.w) / 2).toBeGreaterThanOrEqual(15)));
  };
  it('nada encosta, com 0 a 3 extras, deitado e em pé', () => {
    for (const P of [true, false])
      for (const main of [undefined, { w: 250 }])
        for (const n of [0, 1, 2, 3]) tidy(footerSlots(P, P ? 2272 : 720, {}, Array.from({ length: n }, () => ({ w: 300 })), main));
  });
  it('medidas do conceito', () => {
    expect(footerSlots(false, 720, { w: 210 }, [{ w: 300 }, { w: 250 }]).map((s) => s.x)).toEqual([145, 816, 1107]);
    expect(footerSlots(false, 720, {}, [], { w: 250 })[1].x).toBe(1110);
  });
});
