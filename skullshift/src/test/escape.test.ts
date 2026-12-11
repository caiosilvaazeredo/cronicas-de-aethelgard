/**
 * Fuga da Forja (EscapeSystem) com uma cena e uma caveira de mentira: a onda de lava espera,
 * avança, nunca fica longe demais, pega quem fica para trás e recua quando a caveira renasce;
 * e as tirolesas: agarrar no ar, não agarrar parado no chão, chegar ao fim, pular no meio.
 */
import { describe, expect, it, vi } from 'vitest';
import './setup-node';
vi.mock('phaser', async () => await import('./phaser-stub'));
vi.mock('../game/settings', () => ({ sfx: () => undefined, settings: () => ({}) }));
vi.mock('../game/fx', () => ({ playFx: () => undefined }));

const { EscapeSystem } = await import('../game/escape');
const { W } = await import('../config');

function setup(opts: { zips?: Array<[number, number, number, number, number]>; paused?: boolean; checkpoint?: number } = {}) {
  const obj: unknown = new Proxy({}, { get: (_t, k) => (k === 'scaleX' || k === 'scaleY' ? 1 : () => obj) });
  const delayed: Array<() => void> = [];
  const scene = {
    time: { now: 0, delayedCall: (_ms: number, cb: () => void) => delayed.push(cb) },
    add: new Proxy({}, { get: () => () => obj }),
    tweens: { add: () => undefined },
    cameras: { main: { shake: () => undefined } },
  };
  const vel = { x: 0, y: 0 };
  const p = {
    alive: true,
    reviving: false,
    invulnerable: false,
    zipping: false,
    onGround: true,
    x: 2000,
    feet: 472,
    facing: 1 as 1 | -1,
    labelHeight: 40,
    def: { feetY: 32, frame: 64 },
    intent: { jump: false, move: 0 },
    sprite: { setAngle: () => undefined, setFlipX: () => undefined },
    body: {
      moves: true,
      reset: (x: number, y: number) => {
        p.x = x;
        p.feet = y;
      },
      setVelocity: (x: number, y: number) => {
        vel.x = x;
        vel.y = y;
      },
    },
  };
  const burns: number[] = [];
  const pops: string[] = [];
  const restored: number[] = [];
  let checkpoint = opts.checkpoint ?? 2000;
  const level = {
    tileX: (sc: number, t: number) => sc * W + t * 64 + 32,
    restoreFrom: (t: number) => restored.push(t),
    shakeTo: () => undefined,
    collapseTo: () => [],
    groundY: () => 472,
  };
  const host = {
    scene,
    level,
    player: () => p,
    checkpointX: () => checkpoint,
    burn: () => {
      burns.push(scene.time.now);
      p.alive = false;
    },
    popText: (_x: number, _y: number, t: string) => pops.push(t),
    paused: () => !!opts.paused,
  };
  const esc = new EscapeSystem(host as never, { speed: 200, delay: 1000, zips: opts.zips });
  const waveX = () => (esc as unknown as { waveX: number }).waveX;
  const run = (ms: number, step = 50) => {
    for (let t = 0; t < ms; t += step) {
      scene.time.now += step;
      esc.update(scene.time.now, step / 1000);
    }
  };
  const meteors = () => (esc as unknown as { meteors: Array<{ x: number; y: number }> }).meteors;
  const fire = () => delayed.splice(0).forEach((cb) => cb());
  return { esc, p, vel, burns, pops, restored, waveX, run, scene, meteors, fire, setCheckpoint: (x: number) => (checkpoint = x) };
}

describe('onda de lava', () => {
  it('começa atrás do checkpoint e espera o tempo de largada', () => {
    const s = setup();
    expect(s.waveX()).toBe(2000 - 560);
    s.run(900);
    expect(s.waveX()).toBe(2000 - 560);
    s.run(1000);
    expect(s.waveX()).toBeGreaterThan(2000 - 560);
  });

  it('pausado, a onda não anda', () => {
    const s = setup({ paused: true });
    s.run(5000);
    expect(s.waveX()).toBe(2000 - 560);
  });

  it('nunca fica longe demais da caveira', () => {
    const s = setup();
    s.run(1100);
    s.p.x = 9000;
    s.run(50);
    expect(s.waveX()).toBeGreaterThanOrEqual(9000 - W * 0.9);
  });

  it('corre, para e cresce (com aviso), dispara mais rápido, e volta a correr', () => {
    const s = setup();
    // A caveira sempre 1000 px à frente (sem o empurrão de "nunca longe demais").
    const speeds: number[] = [];
    let t = 0;
    for (; t < 10000; t += 100) {
      s.p.x = s.waveX() + 1000;
      const before = s.waveX();
      s.run(100, 100);
      speeds.push((s.waveX() - before) * 10);
    }
    const avg = (a: number, b: number) => speeds.slice(a / 100, b / 100).reduce((x, y) => x + y, 0) / ((b - a) / 100);
    // 0–1 s: esperando; 1–5,2 s: correndo; 5,2–6,7 s: crescendo; 6,7–8,3 s: disparando; depois corre.
    expect(avg(0, 900)).toBe(0);
    expect(avg(1500, 5000)).toBeGreaterThan(150);
    expect(avg(1500, 5000)).toBeLessThan(250);
    expect(avg(5400, 6600)).toBeLessThan(20);
    expect(avg(6900, 8200)).toBeGreaterThan(290);
    expect(avg(8500, 10000)).toBeGreaterThan(150);
    expect(avg(8500, 10000)).toBeLessThan(250);
    expect(s.pops).toEqual(['A ONDA ESTÁ CRESCENDO!']);
  });

  it('pega quem ficou para trás; quem renasce volta com a onda atrás do checkpoint', () => {
    const s = setup();
    s.run(1100);
    s.p.x = s.waveX() - 100;
    s.run(50);
    expect(s.burns).toHaveLength(1);
    s.run(500); // morta por um tempo
    // Renasce no checkpoint novo: a onda recua e o chão dali para a frente volta.
    s.setCheckpoint(5000);
    s.p.alive = true;
    s.p.x = 5000;
    s.run(50);
    expect(s.waveX()).toBe(5000 - 560);
    expect(s.restored.at(-1)).toBe(Math.floor((5000 - 560 + 60) / 64));
    // E espera 1,5 s antes de voltar a correr.
    s.run(1400);
    expect(s.waveX()).toBe(5000 - 560);
  });

  it('renascendo (o xamã trazendo de volta), a onda não pega a caveira', () => {
    const s = setup();
    s.run(1100);
    s.p.reviving = true;
    s.p.x = s.waveX() - 100;
    s.run(200);
    expect(s.burns).toHaveLength(0);
  });
});

describe('tirolesas', () => {
  // Corda do tile 2 (altura 1) ao tile 8 (altura 1) do cenário 0: de (160, 268) a (544, 308).
  const ZIP: [number, number, number, number, number] = [0, 2, 1, 8, 1];
  const atStart = (s: ReturnType<typeof setup>) => {
    s.p.x = 170;
    s.p.feet = 268 + 36; // a mão (pés - 0,9 × altura) na corda
  };

  it('no ar, encostando na corda perto do começo, agarra', () => {
    const s = setup({ zips: [ZIP], checkpoint: 0 });
    atStart(s);
    s.p.onGround = false;
    s.run(50);
    expect([s.p.zipping, s.p.body.moves, s.p.facing]).toEqual([true, false, 1]);
    expect(s.pops).toContain('TIROLESA!');
  });

  it('parado no chão não agarra; apertando pular agarra', () => {
    const s = setup({ zips: [ZIP], checkpoint: 0 });
    atStart(s);
    s.run(50);
    expect(s.p.zipping).toBe(false);
    s.p.intent.jump = true;
    s.run(50);
    expect(s.p.zipping).toBe(true);
  });

  it('longe do começo da corda não agarra', () => {
    const s = setup({ zips: [ZIP], checkpoint: 0 });
    s.p.onGround = false;
    s.p.x = 480; // perto do fim
    s.p.feet = 300 + 36;
    s.run(50);
    expect(s.p.zipping).toBe(false);
  });

  it('desce até o fim, solta e segue com o embalo', () => {
    const s = setup({ zips: [ZIP], checkpoint: 0 });
    atStart(s);
    s.p.onGround = false;
    s.run(50);
    for (let i = 0; i < 40 && s.p.zipping; i++) s.run(50);
    expect(s.p.zipping).toBe(false);
    expect(s.p.body.moves).toBe(true);
    expect(s.p.x).toBeCloseTo(544);
    expect(s.vel.x).toBeGreaterThan(0);
    expect(s.vel.y).toBe(-120);
  });

  it('pular no meio da corda solta mais alto', () => {
    const s = setup({ zips: [ZIP], checkpoint: 0 });
    atStart(s);
    s.p.onGround = false;
    s.run(50);
    s.run(100);
    s.p.intent.jump = true;
    s.run(50);
    expect(s.p.zipping).toBe(false);
    expect(s.vel.y).toBe(-560);
    expect(s.p.x).toBeLessThan(544);
  });

  it('morrer na corda e renascer: a caveira pode pegar a tirolesa de novo', async () => {
    const { Fighter } = await import('../game/Fighter');
    const s = setup({ zips: [ZIP], checkpoint: 0 });
    atStart(s);
    s.run(1100);
    s.p.onGround = false;
    s.run(50);
    expect(s.p.zipping).toBe(true);
    // A onda pega a caveira na corda.
    s.p.alive = false;
    s.run(50);
    // Renasce (o renascer de verdade do lutador).
    const chain: unknown = new Proxy({}, { get: (_t, k) => (k === 'anims' ? { timeScale: 0 } : () => chain) });
    const f = Object.assign(s.p, {
      baseChar: 'skull',
      scene: { time: { now: 0 }, tweens: { killTweensOf: () => undefined } },
      applyChar: () => undefined,
      setMarkersVisible: () => undefined,
      updateMarkers: () => undefined,
    });
    const sprite = s.p.sprite;
    (f as { sprite: unknown }).sprite = chain;
    (f.body as { setEnable?: () => void }).setEnable = () => undefined;
    Fighter.prototype.respawn.call(f as never, 170, 472);
    (f as { sprite: unknown }).sprite = sprite;
    expect([s.p.zipping, s.p.body.moves]).toEqual([false, true]);
    s.run(50);
    atStart(s);
    s.p.onGround = false;
    s.run(50);
    expect(s.p.zipping).toBe(true);
  });

  it('preso por outra coisa (escada, teia) não agarra a tirolesa', () => {
    const s = setup({ zips: [ZIP], checkpoint: 0 });
    atStart(s);
    s.p.onGround = false;
    s.p.zipping = true;
    s.run(50);
    expect(s.pops).not.toContain('TIROLESA!');
  });

  it('corda da direita para a esquerda: a caveira se vira para a esquerda', () => {
    const s = setup({ zips: [[0, 8, 1, 2, 1]], checkpoint: 0 });
    s.p.x = 534;
    s.p.feet = 268 + 36;
    s.p.onGround = false;
    s.run(50);
    expect([s.p.zipping, s.p.facing]).toEqual([true, -1]);
  });

  it('corda comprida: a velocidade tem limite', () => {
    const s = setup({ zips: [[0, 1, 1, 19, 1]], checkpoint: 0 });
    s.p.x = 100;
    s.p.feet = 268 + 36;
    s.p.onGround = false;
    s.run(50);
    expect(s.p.zipping).toBe(true);
    for (let i = 0; i < 80 && s.p.zipping; i++) s.run(50);
    expect(s.p.zipping).toBe(false);
    expect(s.vel.x).toBeCloseTo(780 * 0.55);
  });
});

describe('meteoros', () => {
  it('caem à frente da caveira com aviso; acertando, queimam', () => {
    const s = setup();
    s.run(1100);
    expect(s.meteors()).toHaveLength(0);
    s.fire(); // passa o aviso de 0,9 s
    expect(s.meteors()).toHaveLength(1);
    const m = s.meteors()[0];
    expect(m.x - s.p.x).toBeGreaterThanOrEqual(180);
    expect(m.x - s.p.x).toBeLessThanOrEqual(520);
    // A caveira vai para baixo dele.
    s.p.x = m.x;
    for (let i = 0; i < 30 && s.burns.length === 0; i++) s.run(20, 20);
    expect(s.burns).toHaveLength(1);
  });

  it('piscando depois de levar dano (invulnerável), o meteoro não queima', () => {
    const s = setup();
    s.run(1100);
    s.fire();
    s.p.invulnerable = true;
    s.p.x = s.meteors()[0].x;
    for (let i = 0; i < 40; i++) s.run(20, 20);
    expect(s.burns).toHaveLength(0);
  });

  it('meteoro que chega no chão some', () => {
    const s = setup();
    s.run(1100);
    s.fire();
    for (let i = 0; i < 60 && s.meteors().length; i++) s.run(20, 20);
    expect(s.meteors()).toHaveLength(0);
    expect(s.burns).toHaveLength(0);
  });

  it('nada de meteoro antes da largada, nem na tirolesa', () => {
    const s = setup({ zips: [[0, 1, 1, 19, 1]], checkpoint: 0 });
    s.run(900);
    s.fire();
    expect(s.meteors()).toHaveLength(0);
    s.p.x = 100;
    s.p.feet = 268 + 36;
    s.p.onGround = false;
    s.run(300);
    expect(s.p.zipping).toBe(true);
    s.run(1000);
    expect(s.p.zipping).toBe(true);
    s.fire();
    expect(s.meteors()).toHaveLength(0);
  });
});
