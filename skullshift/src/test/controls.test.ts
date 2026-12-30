/**
 * Leitura do teclado e do controle físico (PlayerController) com teclas e controles de mentira:
 * direções, apertou agora x segurando, pique com toque duplo, trocas de botões das configurações
 * e qual controle é de qual jogador.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import './setup-node';

// Códigos de tecla reais do navegador para os nomes que os layouts usam.
const CODES: Record<string, number> = {
  A: 65, D: 68, W: 87, S: 83, Q: 81, K: 75, F: 70, J: 74, E: 69, L: 76, G: 71, R: 82,
  SHIFT: 16, TAB: 9, LEFT: 37, UP: 38, RIGHT: 39, DOWN: 40, SPACE: 32, ENTER: 13,
  PERIOD: 190, COMMA: 188, FORWARD_SLASH: 191, NUMPAD_ZERO: 96, NUMPAD_ONE: 97, NUMPAD_TWO: 98, NUMPAD_THREE: 99,
};
vi.mock('phaser', async () => {
  const stub = (await import('./phaser-stub')).default as unknown as Record<string, unknown>;
  const KeyCodes = new Proxy({}, { get: (_t, k) => CODES[String(k)] ?? 1000 });
  const Input = { Keyboard: { KeyCodes, JustDown: (k: { just: boolean }) => k.just } };
  return { default: new Proxy(stub, { get: (t, k) => (k === 'Input' ? Input : t[k as string]) }) };
});

type Key = { isDown: boolean; just: boolean };
type Pad = { connected: boolean; axes: { getValue: () => number }[]; buttons: { pressed: boolean }[] };

function scene() {
  const keys = new Map<number, Key>();
  const pads: (Pad | undefined)[] = [];
  const s = {
    time: { now: 0 },
    input: {
      keyboard: {
        addKey: (c: number) => {
          if (!keys.has(c)) keys.set(c, { isDown: false, just: false });
          return keys.get(c)!;
        },
      },
      gamepad: { gamepads: pads },
    },
  };
  /** Aperta (ou solta) teclas; `just` só vale neste quadro. */
  const press = (names: string[], down = true) => {
    for (const k of keys.values()) k.just = false;
    for (const n of names) {
      const k = keys.get(CODES[n]);
      if (!k) continue;
      k.just = down && !k.isDown;
      k.isDown = down;
    }
  };
  const pad = (axes: number[] = [0, 0], pressed: number[] = [], connected = true): Pad => ({
    connected,
    axes: axes.map((v) => ({ getValue: () => v })),
    buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: pressed.includes(i) })),
  });
  return { s: s as never, keys, pads, press, pad, time: s.time };
}

async function load(saved?: object) {
  localStorage.removeItem('skullshift.settings.v1');
  if (saved) localStorage.setItem('skullshift.settings.v1', JSON.stringify(saved));
  vi.resetModules();
  return await import('../game/controls');
}

beforeEach(() => localStorage.removeItem('skullshift.settings.v1'));

describe('teclado', () => {
  it('direções: A/D e setas, as duas juntas se anulam', async () => {
    const C = await load();
    const f = scene();
    const pc = new C.PlayerController(f.s, 'kb-full');
    f.press(['D']);
    expect(pc.read().move).toBe(1);
    f.press(['LEFT']);
    expect(pc.read().move).toBe(0);
    f.press(['D'], false);
    expect(pc.read().move).toBe(-1);
  });

  it('pular conta só no quadro em que apertou; segurar fica em jumpHeld', async () => {
    const C = await load();
    const f = scene();
    const pc = new C.PlayerController(f.s, 'kb-full');
    f.press(['SPACE']);
    let it = pc.read();
    expect([it.jump, it.jumpHeld, it.up, it.climb]).toEqual([true, true, true, false]);
    f.press([]);
    it = pc.read();
    expect([it.jump, it.jumpHeld]).toEqual([false, true]);
    // W pula e também sobe a escada.
    f.press(['SPACE'], false);
    f.press(['W']);
    it = pc.read();
    expect([it.jump, it.climb]).toEqual([true, true]);
  });

  it('atacar, defesa, pegar, agachar e soltar a reserva', async () => {
    const C = await load();
    const f = scene();
    const pc = new C.PlayerController(f.s, 'kb-full');
    f.press(['J', 'K', 'E', 'S', 'R']);
    const it = pc.read();
    expect([it.attack, it.attackHeld, it.guard, it.pick, it.crouch, it.reserve]).toEqual([true, true, true, true, true, true]);
    f.press([]);
    const again = pc.read();
    expect([again.attack, again.attackHeld, again.guard, again.pick, again.reserve]).toEqual([false, true, true, false, false]);
  });

  it('as duas metades do teclado no versus não se misturam', async () => {
    const C = await load();
    const f = scene();
    const p1 = new C.PlayerController(f.s, 'kb-left');
    const p2 = new C.PlayerController(f.s, 'kb-right');
    f.press(['D', 'ENTER']);
    expect([p1.read().move, p1.read().attack]).toEqual([1, false]);
    f.press(['D'], false);
    f.press(['LEFT', 'F']);
    const a = p1.read();
    const b = p2.read();
    expect([a.move, a.attack, b.move, b.attack]).toEqual([0, true, -1, false]);
  });

  it('pique: dois toques rápidos na mesma direção e segurar', async () => {
    const C = await load();
    const f = scene();
    const pc = new C.PlayerController(f.s, 'kb-full');
    const step = (t: number, down: boolean) => {
      f.time.now = t;
      f.press(['D'], down);
      return pc.read();
    };
    expect(step(0, true).sprint).toBe(false);
    // Só segurar a direção não é toque duplo.
    f.time.now = 100;
    f.press([]);
    expect(pc.read().sprint).toBe(false);
    step(150, false);
    expect(step(250, true).sprint).toBe(true);
    // Soltar a direção acaba o pique.
    expect(step(400, false).sprint).toBe(false);
    // Toques devagar não dão pique.
    step(1000, true);
    step(1100, false);
    expect(step(1400, true).sprint).toBe(false);
    // Direções diferentes também não.
    step(1500, false);
    f.time.now = 1550;
    f.press(['A']);
    expect(pc.read().sprint).toBe(false);
  });

  it('pique com toque duplo desligado nas configurações; Shift ainda corre', async () => {
    const C = await load({ doubleTapSprint: false });
    const f = scene();
    const pc = new C.PlayerController(f.s, 'kb-full');
    f.press(['D']);
    pc.read();
    f.time.now = 100;
    f.press(['D'], false);
    pc.read();
    f.time.now = 200;
    f.press(['D']);
    expect(pc.read().sprint).toBe(false);
    f.press(['SHIFT']);
    expect(pc.read().sprint).toBe(true);
    // Shift parado não corre.
    f.press(['D'], false);
    expect(pc.read().sprint).toBe(false);
  });

  it('tecla trocada nas configurações vale no lugar da padrão', async () => {
    const C = await load({ keys: { 'kb-full': { attack: [71] } } });
    const f = scene();
    const pc = new C.PlayerController(f.s, 'kb-full');
    f.press(['F']);
    expect(pc.read().attack).toBe(false);
    f.press(['G']);
    expect(pc.read().attack).toBe(true);
  });

  it('troca estragada nas configurações não tira as teclas padrão', async () => {
    const C = await load({ keys: { 'kb-full': { attack: 'G', jump: [null] } } });
    const f = scene();
    const pc = new C.PlayerController(f.s, 'kb-full');
    f.press(['F', 'SPACE']);
    const it = pc.read();
    expect([it.attack, it.jump]).toEqual([true, true]);
  });
});

describe('controle físico', () => {
  it('analógico só move depois da zona morta; direcional também move', async () => {
    const C = await load();
    const f = scene();
    const pc = new C.PlayerController(f.s, 'pad0');
    f.pads[0] = f.pad([0.3, 0]);
    expect(pc.read().move).toBe(0);
    f.pads[0] = f.pad([-0.5, 0]);
    expect(pc.read().move).toBe(-1);
    f.pads[0] = f.pad([0, 0], [15]);
    expect(pc.read().move).toBe(1);
  });

  it('A pula só no quadro em que apertou; segurar fica em jumpHeld', async () => {
    const C = await load();
    const f = scene();
    const pc = new C.PlayerController(f.s, 'pad0');
    f.pads[0] = f.pad([0, 0], [0]);
    let it = pc.read();
    expect([it.jump, it.jumpHeld]).toEqual([true, true]);
    it = pc.read();
    expect([it.jump, it.jumpHeld]).toEqual([false, true]);
    f.pads[0] = f.pad();
    pc.read();
    f.pads[0] = f.pad([0, 0], [0]);
    expect(pc.read().jump).toBe(true);
  });

  it('cima no direcional pula e sobe; analógico para cima sobe; para baixo agacha', async () => {
    const C = await load();
    const f = scene();
    const pc = new C.PlayerController(f.s, 'pad0');
    f.pads[0] = f.pad([0, 0], [12]);
    let it = pc.read();
    expect([it.jump, it.climb, it.up]).toEqual([true, true, true]);
    f.pads[0] = f.pad([0, -0.7]);
    it = pc.read();
    expect([it.jump, it.climb]).toEqual([false, true]);
    f.pads[0] = f.pad([0, 0.5]);
    expect(pc.read().crouch).toBe(false);
    f.pads[0] = f.pad([0, 0.7]);
    expect(pc.read().crouch).toBe(true);
  });

  it('X ataca, B e gatilhos defendem, Y pega uma vez, SELECT solta a reserva uma vez', async () => {
    const C = await load();
    const f = scene();
    const pc = new C.PlayerController(f.s, 'pad0');
    f.pads[0] = f.pad([0, 0], [2, 7, 3, 8]);
    let it = pc.read();
    expect([it.attack, it.guard, it.pick, it.reserve]).toEqual([true, true, true, true]);
    it = pc.read();
    expect([it.attack, it.attackHeld, it.guard, it.pick, it.reserve]).toEqual([false, true, true, false, false]);
  });

  it('botão trocado nas configurações vale no lugar do padrão', async () => {
    const C = await load({ pad: { attack: [3], pick: [2] } });
    const f = scene();
    const pc = new C.PlayerController(f.s, 'pad0');
    f.pads[0] = f.pad([0, 0], [3]);
    const it = pc.read();
    expect([it.attack, it.pick]).toEqual([true, false]);
  });

  it('controle 2 lê o segundo controle conectado; desconectado não conta', async () => {
    const C = await load();
    const f = scene();
    const p1 = new C.PlayerController(f.s, 'pad0');
    const p2 = new C.PlayerController(f.s, 'pad1');
    f.pads[0] = f.pad([0, 0], [], false);
    f.pads[1] = f.pad([1, 0]);
    f.pads[2] = f.pad([-1, 0]);
    expect(p1.read().move).toBe(1);
    expect(p2.read().move).toBe(-1);
    expect(C.connectedPads(f.s)).toHaveLength(2);
  });

  it('controle sem analógico (só botões) não quebra', async () => {
    const C = await load();
    const f = scene();
    const pc = new C.PlayerController(f.s, 'pad0');
    f.pads[0] = f.pad([], [14]);
    expect(pc.read().move).toBe(-1);
  });

  it('quem joga sozinho usa o controle se houver um conectado, senão o teclado', async () => {
    const C = await load();
    const f = scene();
    expect(C.soloDevices(f.s)).toEqual(['kb-full']);
    f.pads[0] = f.pad();
    expect(C.soloDevices(f.s)).toEqual(['pad0']);
  });

  it('quem escolheu o aparelho fica com ele ao sair da Vila (antes virava teclado e a fase abria sem botões de toque)', async () => {
    const C = await load();
    const f = scene();
    C.setSoloChoice('touch');
    expect(C.soloDevices(f.s)).toEqual(['touch']);
    f.pads[0] = f.pad();
    expect(C.soloDevices(f.s)).toEqual(['touch']);
    C.setSoloChoice('pad0');
    expect(C.soloDevices(f.s)).toEqual(['pad0']);
    f.pads[0] = undefined;
    expect(C.soloDevices(f.s)).toEqual(['kb-full']);
    C.setSoloChoice(undefined);
    // Nenhuma cena troca de tela com o teclado fixo.
    const fs = await import('node:fs');
    for (const n of fs.readdirSync('src/scenes')) expect(fs.readFileSync(`src/scenes/${n}`, 'utf8'), n).not.toMatch(/start\([^\n]*devices: \['kb-full'\]/);
  });

  it('sem controle conectado não quebra e fica parado', async () => {
    const C = await load();
    const f = scene();
    const pc = new C.PlayerController(f.s, 'pad1');
    f.pads[0] = f.pad([1, 0]);
    expect(pc.read()).toMatchObject({ move: 0, jump: false, attack: false });
  });
});

describe('toque', () => {
  it('os botões de toque viram a intenção do jogador', async () => {
    const C = await load();
    const f = scene();
    let t = { left: false, right: true, jumpPressed: true, attackPressed: false, guard: true, pickPressed: false, crouch: false, jumpHeld: true, attackHeld: false, up: false, climb: true };
    const pc = new C.PlayerController(f.s, 'touch', () => ({ read: () => t }) as never);
    expect(pc.read()).toMatchObject({ move: 1, jump: true, guard: true, jumpHeld: true, climb: true });
    t = { ...t, right: false, left: true, jumpPressed: false };
    expect(pc.read()).toMatchObject({ move: -1, jump: false });
  });

  it('sem botões na tela (girando o aparelho) fica parado', async () => {
    const C = await load();
    const f = scene();
    const pc = new C.PlayerController(f.s, 'touch', () => undefined);
    expect(pc.read()).toMatchObject({ move: 0, jump: false });
  });
});

describe('botão PASSA do coop (R3-01)', () => {
  type Spec = [string, number, number, number];
  const round = (specs: Spec[]) => specs.map(([id, x, y, r]) => [id, Math.round(x), Math.round(y), Math.round(r)]);

  it('história e versus deitados: cada botão no seu lugar (no versus, todos abaixo do chão)', async () => {
    const T = await import('../game/touch');
    const C = await import('../config');
    const saved = { ...C.VIEW };
    try {
      Object.assign(C.VIEW, { portrait: false, h: 720 });
      expect(round(T.touchLayout('full', undefined, false, false, false, undefined, 1).specs)).toEqual([
        ['left', 80, 590, 56], ['right', 240, 590, 56], ['crouch', 160, 672, 40], ['guard', 1000, 640, 50],
        ['jump', 1110, 530, 54], ['attack', 1190, 650, 64], ['pick', 880, 650, 46], ['up', 160, 500, 44],
      ]);
      expect(round(T.touchLayout('left', undefined, false, false, false, undefined, 1).specs)).toEqual([
        ['left', 56, 660, 44], ['right', 160, 660, 44], ['crouch', 108, 560, 42], ['guard', 212, 560, 42],
        ['jump', 264, 660, 46], ['attack', 374, 660, 50], ['pick', 316, 560, 42],
      ]);
      expect(round(T.touchLayout('right', undefined, false, false, false, undefined, 1).specs)).toEqual([
        ['left', 1120, 660, 44], ['right', 1224, 660, 44], ['crouch', 1172, 560, 42], ['guard', 1068, 560, 42],
        ['jump', 1016, 660, 46], ['attack', 906, 660, 50], ['pick', 964, 560, 42],
      ]);
    } finally {
      Object.assign(C.VIEW, saved);
    }
  });

  it('PASSA só no coop; no coop nenhum botão encosta em outro e, deitado, todos ficam abaixo do chão', async () => {
    const T = await import('../game/touch');
    const C = await import('../config');
    const saved = { ...C.VIEW };
    try {
      for (const view of [{ portrait: false, h: 720 }, { portrait: true, h: 2400 }, { portrait: true, h: 2000 }, { portrait: true, h: 2800 }]) {
        Object.assign(C.VIEW, view);
        const tag = JSON.stringify(view);
        for (const side of ['full', 'left', 'right'] as const) {
          expect(T.touchLayout(side, undefined, false, false, false, undefined, 1).specs.some((s) => s[0] === 'pass'), tag).toBe(false);
        }
        for (const size of [0, 1, 2])
          for (const side of ['left', 'right'] as const) {
            const specs = T.touchLayout(side, undefined, false, false, false, undefined, size, true).specs;
            const ids = specs.map((s) => s[0]).sort().join(',');
            expect(ids, tag).toBe('attack,crouch,guard,jump,left,pass,pick,right');
            for (let i = 0; i < specs.length; i++)
              for (let j = i + 1; j < specs.length; j++) {
                const [a, b] = [specs[i], specs[j]];
                expect(Math.hypot(a[1] - b[1], a[2] - b[2]), `${tag} ${size} ${side}: ${a[0]} × ${b[0]}`).toBeGreaterThanOrEqual(a[3] + b[3] + 6);
              }
            if (!view.portrait) for (const [id, , y, r] of specs) expect(y - r, `${size} ${side}: ${id}`).toBeGreaterThanOrEqual(520);
          }
      }
    } finally {
      Object.assign(C.VIEW, saved);
    }
  });

  it('PASSA no toque vira intent.reserve por um quadro só', async () => {
    const C = await load();
    const f = scene();
    const base = { left: false, right: false, jumpPressed: false, attackPressed: false, guard: false, pickPressed: false, crouch: false, jumpHeld: false, attackHeld: false, up: false, climb: false };
    let t = { ...base, passPressed: true };
    const pc = new C.PlayerController(f.s, 'touch', () => ({ read: () => t }) as never);
    expect(pc.read().reserve).toBe(true);
    t = { ...base, passPressed: false };
    expect(pc.read().reserve).toBe(false);
  });
});

describe('TouchPad: o botão PASSA dispara uma vez por toque', () => {
  it('segurar o PASSA não repete o passe', async () => {
    const T = await import('../game/touch');
    const specs = T.touchLayout('left', undefined, false, false, false, undefined, 1, true).specs;
    const [, x, y] = specs.find((s) => s[0] === 'pass')!;
    const chain = (): Record<string, unknown> => {
      const p: Record<string, unknown> = new Proxy({}, { get: (_t, k) => (String(k).startsWith('__') ? undefined : () => p) });
      return p;
    };
    const mouse = { isDown: true, wasTouch: false, x, y };
    const sc = {
      g: { mode: 'coop' },
      add: { circle: chain, text: chain, rectangle: chain },
      scale: { transformX: (v: number) => v, transformY: (v: number) => v },
      input: { manager: { mousePointer: mouse } },
      tweens: { add: () => undefined },
    } as never;
    const pad = new T.TouchPad(sc, 'left');
    expect(pad.read().passPressed).toBe(true);
    expect(pad.read().passPressed).toBe(false);
    mouse.isDown = false;
    expect(pad.read().passPressed).toBe(false);
    mouse.isDown = true;
    expect(pad.read().passPressed).toBe(true);
  });
});
