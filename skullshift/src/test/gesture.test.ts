import './setup-node';
import { describe, expect, it, vi } from 'vitest';

vi.mock('phaser', async () => await import('./phaser-stub'));

/** Ponteiro falso com o que o GestureInput lê do Phaser. */
interface FakePointer {
  x: number;
  y: number;
  downX: number;
  downY: number;
  upX: number;
  upY: number;
  downTime: number;
  upTime: number;
  isDown: boolean;
  wasTouch: boolean;
  button: number;
  left: boolean;
  right: boolean;
  middle: boolean;
  leftButtonDown(): boolean;
  rightButtonDown(): boolean;
  middleButtonDown(): boolean;
}
const pointer = (touch: boolean): FakePointer => ({
  x: 0, y: 0, downX: 0, downY: 0, upX: 0, upY: 0, downTime: 0, upTime: 0,
  isDown: false, wasTouch: touch, button: 0, left: false, right: false, middle: false,
  leftButtonDown() { return this.left; },
  rightButtonDown() { return this.right; },
  middleButtonDown() { return this.middle; },
});

async function rig() {
  const { GestureInput } = await import('../game/gesture');
  const mouse = pointer(false);
  const f1 = pointer(true);
  const f2 = pointer(true);
  const scene = {
    time: { now: 1000 },
    input: { mouse: { disableContextMenu() {} }, mousePointer: mouse, manager: { pointers: [mouse, f1, f2] } },
    scene: { get: () => undefined },
  };
  const g = new GestureInput(scene as never);
  const step = (ms = 16) => {
    scene.time.now += ms;
    return g.read();
  };
  const down = (p: FakePointer, x = 300, y = 300, button = 0) => {
    p.x = p.downX = x;
    p.y = p.downY = y;
    p.downTime = scene.time.now + 1;
    p.button = button;
    p.isDown = true;
    if (p === mouse) {
      if (button === 0) p.left = true;
      if (button === 2) p.right = true;
    }
  };
  const up = (p: FakePointer, button = 0) => {
    p.upX = p.x;
    p.upY = p.y;
    p.upTime = scene.time.now + 2;
    p.button = button;
    if (p === mouse) {
      if (button === 0) p.left = false;
      if (button === 2) p.right = false;
    }
    p.isDown = p === mouse ? p.left || p.right || p.middle : false;
  };
  g.read();
  return { g, scene, mouse, f1, f2, step, down, up };
}

describe('gestos e mouse (Rodada 37)', () => {
  it('toque curto visto em quadros diferentes ataca uma vez', async () => {
    const r = await rig();
    r.step();
    r.down(r.f1);
    expect(r.step().attack).toBe(false);
    r.up(r.f1);
    expect(r.step().attack).toBe(true);
    expect(r.step().attack).toBe(false);
  });

  it('clique que começa e acaba entre dois quadros (toque do trackpad) também ataca', async () => {
    const r = await rig();
    r.step();
    r.down(r.mouse);
    r.up(r.mouse);
    expect(r.step().attack).toBe(true);
    expect(r.step().attack).toBe(false);
  });

  it('toque de dedo entre dois quadros ataca; arrastado não', async () => {
    const r = await rig();
    r.step();
    r.down(r.f1);
    r.up(r.f1);
    expect(r.step().attack).toBe(true);
    r.down(r.f1, 300, 300);
    r.f1.x = 360;
    r.up(r.f1);
    expect(r.step().attack).toBe(false);
  });

  it('clique direito rápido entre quadros não ataca', async () => {
    const r = await rig();
    r.step();
    r.down(r.mouse, 300, 300, 2);
    r.up(r.mouse, 2);
    expect(r.step().attack).toBe(false);
  });

  it('clique feito com o jogo parado (menu) não vira ataque ao voltar', async () => {
    const r = await rig();
    r.step();
    r.down(r.mouse);
    r.up(r.mouse);
    expect(r.step(2000).attack).toBe(false);
    expect(r.step().attack).toBe(false);
  });

  it('o clique que abriu a fase não vira ataque na primeira leitura', async () => {
    const { GestureInput } = await import('../game/gesture');
    const m = pointer(false);
    m.downTime = 900;
    m.upTime = 950;
    const scene = { time: { now: 1000 }, input: { mouse: { disableContextMenu() {} }, mousePointer: m, manager: { pointers: [m] } }, scene: { get: () => undefined } };
    const g = new GestureInput(scene as never);
    expect(g.read().attack).toBe(false);
  });

  it('segurar parado pega o item', async () => {
    const r = await rig();
    r.step();
    r.down(r.f1);
    let picked = false;
    for (let i = 0; i < 40; i++) picked = r.step().pick || picked;
    expect(picked).toBe(true);
  });

  it('defender com o segundo dedo e o primeiro parado não pega o item', async () => {
    const r = await rig();
    r.step();
    r.down(r.f1, 200, 300);
    r.step();
    r.down(r.f2, 600, 300);
    let picked = false;
    let guarded = false;
    for (let i = 0; i < 40; i++) {
      const s = r.step();
      picked = s.pick || picked;
      guarded = s.guard || guarded;
    }
    expect(guarded).toBe(true);
    expect(picked).toBe(false);
    // soltar a defesa ainda com o primeiro dedo no lugar também não pega
    r.up(r.f2);
    for (let i = 0; i < 10; i++) expect(r.step().pick).toBe(false);
  });

  it('defender com o botão direito segurando o esquerdo parado não pega o item', async () => {
    const r = await rig();
    r.step();
    r.down(r.mouse);
    r.step();
    r.mouse.right = true;
    let picked = false;
    for (let i = 0; i < 40; i++) picked = r.step().pick || picked;
    expect(picked).toBe(false);
  });

  it('soltar o primeiro dedo enquanto o segundo defende não ataca pelo segundo', async () => {
    const r = await rig();
    r.step();
    r.down(r.f1, 200, 300);
    r.step();
    r.down(r.f2, 600, 300);
    for (let i = 0; i < 30; i++) r.step();
    r.up(r.f1);
    const s = r.step();
    expect(s.attack).toBe(false);
    expect(s.guard).toBe(true);
    r.up(r.f2);
    expect(r.step().attack).toBe(false);
  });

  it('deslizar rápido para cima pula e não ataca ao soltar', async () => {
    const r = await rig();
    r.step();
    r.down(r.f1, 300, 400);
    r.step();
    r.f1.y = 340;
    const s = r.step();
    expect(s.jump).toBe(true);
    r.up(r.f1);
    expect(r.step().attack).toBe(false);
  });

  it('arrastar para os lados anda; longe, pique; para baixo agacha; para cima marca "para cima"', async () => {
    const r = await rig();
    r.step();
    r.down(r.f1, 300, 300);
    r.step();
    r.f1.x = 340;
    let s = r.step();
    expect([s.move, s.sprint]).toEqual([1, false]);
    r.f1.x = 180;
    s = r.step();
    expect([s.move, s.sprint]).toEqual([-1, true]);
    r.f1.x = 300;
    r.f1.y = 300;
    r.up(r.f1);
    r.step();
    r.down(r.f1, 300, 300);
    r.step();
    r.f1.y = 370;
    s = r.step();
    expect([s.crouch, s.up, s.move]).toEqual([true, false, 0]);
    r.f1.x = 400; // mais para o lado que para baixo: não agacha
    expect(r.step().crouch).toBe(false);
    r.f1.x = 300;
    r.f1.y = 300;
    r.up(r.f1);
    r.step();
    r.down(r.f1, 300, 300);
    r.step();
    for (let y = 300; y >= 250; y -= 2) {
      r.f1.y = y; // subida lenta: não é pulo
      expect(r.step().jump).toBe(false);
    }
    s = r.step();
    expect(s.up).toBe(true);
    r.f1.x = 420; // mais para o lado que para cima
    expect(r.step().up).toBe(false);
  });

  it('arrastar e voltar ao ponto antes de soltar não ataca', async () => {
    const r = await rig();
    r.step();
    r.down(r.f1, 300, 300);
    r.step();
    r.f1.x = 330;
    r.step();
    r.f1.x = 300;
    r.step();
    r.up(r.f1);
    expect(r.step().attack).toBe(false);
  });

  it('dedo que encostou entre dois quadros e continua na tela não ataca antes de soltar', async () => {
    const r = await rig();
    r.step();
    r.down(r.f1);
    expect(r.step().attack).toBe(false);
    expect(r.step().attack).toBe(false);
  });

  it('botão do meio pega uma vez por clique', async () => {
    const r = await rig();
    r.step();
    r.mouse.middle = true;
    expect(r.step().pick).toBe(true);
    expect(r.step().pick).toBe(false);
    r.mouse.middle = false;
    r.step();
    r.mouse.middle = true;
    expect(r.step().pick).toBe(true);
  });

  it('descer o dedo e logo deslizar para cima conta do ponto mais baixo (pula)', async () => {
    const r = await rig();
    r.step();
    r.down(r.f1, 300, 300);
    r.step();
    r.f1.y = 360;
    r.step();
    r.f1.y = 315;
    expect(r.step().jump).toBe(true);
  });
});
