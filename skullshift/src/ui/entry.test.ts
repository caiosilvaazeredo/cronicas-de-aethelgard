import { beforeEach, describe, expect, it, vi } from 'vitest';
import '../test/setup-node';
vi.mock('phaser', async () => await import('../test/phaser-stub'));
let touch = false;
let kb = true;
vi.mock('../config', async (orig) => ({ ...(await orig<object>()), wantsTouchControls: () => touch, hasKeyboard: () => kb }));

const { setInputMode } = await import('./hotkey');
const E = await import('./entry');
const scene = (pads = 0) => ({ input: { gamepad: { gamepads: Array.from({ length: pads }, () => ({ connected: true })) } } }) as never;

beforeEach(() => {
  window.localStorage.removeItem('skullshift.entry.v1');
  E.forgetEntry();
  touch = false;
  kb = true;
  setInputMode('kb');
});

describe('aparelho em uso', () => {
  it('teclado usado com controle ligado dá teclado, mesmo se a última escolha foi o controle', () => {
    E.rememberDevices(['pad0']);
    expect(E.guessDevice(scene(1))).toBe('kb-full');
    setInputMode('pad');
    expect(E.guessDevice(scene(1))).toBe('pad0');
  });
  it('GESTOS escolhido no toque volta no toque, depois de reabrir, e não vira mouse no teclado', () => {
    touch = true;
    setInputMode('touch');
    expect(E.guessDevice(scene())).toBe('touch');
    E.rememberDevices(['gesture']);
    E.forgetEntry();
    expect(E.guessDevice(scene())).toBe('gesture');
    setInputMode('kb');
    expect(E.guessDevice(scene())).toBe('kb-full');
  });
  it('escolha que sumiu é ignorada', () => {
    setInputMode('pad');
    E.rememberDevices(['pad1']);
    expect(E.guessDevice(scene(2))).toBe('pad1');
    expect(E.guessDevice(scene(1))).toBe('pad0');
    expect(E.guessDevice(scene(0))).toBe('kb-full');
  });
  it('celular sem teclado nunca recebe teclado', () => {
    touch = true;
    kb = false;
    setInputMode('pad');
    expect(E.guessDevice(scene())).toBe('touch');
    expect(E.guessPair(scene())).toEqual(['touch', 'touch']);
    expect(E.guessPair(scene(1))).toEqual(['touch', 'pad0']);
  });
  it('dupla: a última se ainda der, senão o padrão', () => {
    expect(E.guessPair(scene())).toEqual(['kb-left', 'kb-right']);
    E.rememberDevices(['pad0', 'cpu']);
    expect(E.guessPair(scene(1))).toEqual(['pad0', 'cpu']);
    expect(E.guessPair(scene())).toEqual(['kb-left', 'kb-right']);
    expect(E.guessPair(scene(2))).toEqual(['pad0', 'cpu']);
  });
  it('duplas impossíveis', () => {
    expect(E.pairOk(['touch', 'gesture'])).toBe(false);
    expect(E.pairOk(['cpu', 'kb-left'])).toBe(false);
    expect(E.pairOk(['kb-left', 'kb-left'])).toBe(false);
    expect(E.pairOk(['touch', 'touch'])).toBe(true);
  });
  it('sem localStorage, ou com lixo nele, não quebra', () => {
    window.localStorage.setItem('skullshift.entry.v1', '{"solo":3,"pair":["x"],"seen":null}');
    expect(E.guessDevice(scene())).toBe('kb-full');
    E.forgetEntry();
    const get = vi.spyOn(window.localStorage, 'getItem').mockImplementation(() => { throw new Error('não'); });
    const set = vi.spyOn(window.localStorage, 'setItem').mockImplementation(() => { throw new Error('não'); });
    expect(E.sawHowTo('versus')).toBe(false);
    E.markHowTo('versus');
    expect(E.sawHowTo('versus')).toBe(true);
    expect(E.sawHowTo('story')).toBe(false);
    get.mockRestore();
    set.mockRestore();
  });
});
