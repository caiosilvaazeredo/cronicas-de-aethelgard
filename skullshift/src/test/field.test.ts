/**
 * Perigos do campo (FieldSystem) com cena e caveira de mentira: pedras que caem do teto (com
 * aviso), rochas que rolam (um golpe quebra), gêiseres de fogo, estouro da manada e cogumelos
 * que quicam. Inclui o que acontece ao chegar numa tela nova.
 */
import { describe, expect, it, vi } from 'vitest';
import './setup-node';
vi.mock('phaser', async () => await import('./phaser-stub'));
vi.mock('../game/settings', () => ({ sfx: () => undefined, settings: () => ({}) }));
vi.mock('../game/fieldart', () => ({ makeFieldArt: () => undefined }));
vi.mock('../game/bake', () => ({ bakeGfx: () => undefined }));

const { FieldSystem } = await import('../game/field');
const { W, FLOOR_Y, TILE } = await import('../config');

type Obj = { x: number; y: number; angle: number; key: string; destroyed: boolean };

function setup(def: Record<string, unknown>, opts: { ground?: (x: number) => number | null } = {}) {
  const made: Obj[] = [];
  const mk = (x: number, y: number, key = ''): unknown => {
    const t: Obj & Record<string, unknown> = { x, y, angle: 0, key, destroyed: false, anims: { timeScale: 1 } };
    const p: unknown = new Proxy(t, {
      get: (o, k) => (k in o ? o[k as string] : k === 'destroy' ? () => (o.destroyed = true) : () => p),
      set: (o, k, v) => ((o[k as string] = v), true),
    });
    made.push(t);
    return p;
  };
  const scene = {
    time: { now: 0 },
    add: {
      image: (x: number, y: number, key: string) => mk(x, y, key),
      sprite: (x: number, y: number, key: string) => mk(x, y, key),
      graphics: () => mk(0, 0, 'g'),
    },
    tweens: { add: () => undefined },
    cameras: { main: { shake: () => undefined, scrollX: 0, width: W } },
  };
  const ground = opts.ground ?? (() => FLOOR_Y);
  const level = {
    tileX: (sc: number, t: number) => sc * W + t * TILE + TILE / 2,
    screenOf: (x: number) => Math.max(0, Math.floor(x / W)),
    // Chão (ou plataforma) entre y0 e y1 nesta coluna.
    landingY: (x: number, y0: number, y1: number) => {
      const g = ground(x);
      return g !== null && g >= y0 && g <= y1 ? g : null;
    },
  };
  const vel = { y: 0 };
  const p = {
    alive: true,
    invulnerable: false,
    zipping: false,
    x: 100,
    feet: FLOOR_Y,
    hit: null as null | { x1: number; x2: number; y1: number; y2: number },
    activeHitBox: () => p.hit,
    body: { velocity: { y: 0 }, setVelocityY: (v: number) => (vel.y = v) },
  };
  const deaths: number[] = [];
  const pops: string[] = [];
  const host = {
    scene,
    level,
    player: () => p,
    killPlayer: () => deaths.push(scene.time.now),
    popText: (_x: number, _y: number, t: string) => pops.push(t),
  };
  const fs = new FieldSystem(host as never, def as never);
  const run = (ms: number, step = 20) => {
    for (let t = 0; t < ms; t += step) {
      scene.time.now += step;
      fs.update(scene.time.now, step / 1000);
    }
  };
  const priv = fs as unknown as { rocks: { img: Obj }[]; boulders: { img: Obj }[]; runners: { sprite: Obj }[] };
  return { fs, p, vel, deaths, pops, made, run, scene, priv };
}

describe('pedras do teto', () => {
  // Ponto no tile 6 da tela 0, a cada 2,4 s.
  const X = 6 * TILE + TILE / 2;

  it('avisa com poeira 0,7 s antes e a pedra cai no ponto marcado', () => {
    const s = setup({ rockfall: [[0, 6, 2400]] });
    s.run(780);
    expect(s.made.filter((o) => o.key === 'spark')).toHaveLength(0);
    s.run(40);
    expect(s.made.filter((o) => o.key === 'spark')).toHaveLength(4);
    expect(s.priv.rocks).toHaveLength(0);
    s.run(700);
    expect(s.priv.rocks).toHaveLength(1);
    expect(s.priv.rocks[0].img.x).toBe(X);
  });

  it('acerta quem está embaixo; quem pisca não morre; no chão a pedra some', () => {
    const s = setup({ rockfall: [[0, 6, 2400]] });
    s.p.x = X;
    s.run(2400);
    expect(s.deaths.length).toBeGreaterThan(0);
    const t = setup({ rockfall: [[0, 6, 2400]] });
    t.p.x = X;
    t.p.invulnerable = true;
    t.run(2400);
    expect(t.deaths).toHaveLength(0);
    expect(t.priv.rocks).toHaveLength(0);
  });

  it('chegando na tela depois de muito tempo, a primeira pedra ainda tem o aviso inteiro', () => {
    // Pontos na tela 1, com o ritmo um depois do outro (0, 0,8 s e 1,6 s).
    const s = setup({ rockfall: [[1, 4, 2400], [1, 9, 2400, 800], [1, 14, 2400, 1600]] });
    s.p.x = 300; // na tela 0
    s.run(20000);
    s.p.x = W + 40; // entra na tela 1
    s.run(20);
    // Nada cai sem aviso: a primeira pedra só cai 0,7 s depois da poeira.
    const fellAt: number[] = [];
    const warnAt: number[] = [];
    let sparks = 0;
    let rocks = 0;
    for (let i = 0; i < 300; i++) {
      s.run(20);
      const n = s.made.filter((o) => o.key === 'spark').length;
      if (n > sparks) warnAt.push(s.scene.time.now);
      sparks = n;
      const r = s.made.filter((o) => o.key === 'stone2').length;
      if (r > rocks) fellAt.push(s.scene.time.now);
      rocks = r;
    }
    expect(fellAt.length).toBeGreaterThanOrEqual(3);
    expect(fellAt[0] - 20020).toBeGreaterThanOrEqual(700);
    expect(fellAt[0] - warnAt[0]).toBeGreaterThanOrEqual(680);
    // E caem uma depois da outra, não as três juntas.
    expect(new Set(fellAt.slice(0, 3)).size).toBe(3);
  });

  it('com o jogador em outra tela, não cai pedra', () => {
    const s = setup({ rockfall: [[1, 4, 2400]] });
    s.run(10000);
    expect(s.made.filter((o) => o.key === 'stone2')).toHaveLength(0);
  });
});

describe('rochas que rolam', () => {
  // Nascem no tile 15 da tela 0 (chão baixo) e rolam para a esquerda a cada 4,2 s.
  const B: [number, number, number, number, number] = [0, 15, 0, -1, 4200];

  it('nascem 1,2 s depois da largada e rolam na direção certa', () => {
    const s = setup({ boulders: [B] });
    s.run(1180);
    expect(s.priv.boulders).toHaveLength(0);
    s.run(40);
    expect(s.priv.boulders).toHaveLength(1);
    const x0 = s.priv.boulders[0].img.x;
    s.run(500);
    expect(s.priv.boulders[0].img.x).toBeLessThan(x0 - 100);
    // Rolando no chão (não afunda).
    expect(s.priv.boulders[0].img.y).toBeCloseTo(FLOOR_Y - 30);
  });

  it('encostar na rocha mata; um golpe quebra a rocha', () => {
    const s = setup({ boulders: [B] });
    s.p.x = 15 * TILE + TILE / 2 - 120;
    s.run(1600);
    expect(s.deaths.length).toBeGreaterThan(0);
    const t = setup({ boulders: [B] });
    t.p.x = 15 * TILE + TILE / 2 - 120;
    t.p.hit = { x1: t.p.x, x2: t.p.x + 90, y1: FLOOR_Y - 64, y2: FLOOR_Y + 4 };
    t.run(1600);
    expect(t.deaths).toHaveLength(0);
    expect(t.priv.boulders).toHaveLength(0);
  });

  it('piscando, a rocha passa sem matar; em outra altura também', () => {
    const s = setup({ boulders: [B] });
    s.p.x = 15 * TILE + TILE / 2 - 120;
    s.p.invulnerable = true;
    s.run(1600);
    expect(s.deaths).toHaveLength(0);
    const t = setup({ boulders: [B] });
    t.p.x = 15 * TILE + TILE / 2 - 120;
    t.p.feet = FLOOR_Y - 200;
    t.run(1600);
    expect(t.deaths).toHaveLength(0);
  });

  it('cai no buraco e some', () => {
    // Buraco entre x = 600 e 800.
    const s = setup({ boulders: [B] }, { ground: (x) => (x > 600 && x < 800 ? null : FLOOR_Y) });
    s.run(1220);
    expect(s.priv.boulders).toHaveLength(1);
    s.run(2000);
    expect(s.priv.boulders).toHaveLength(0);
  });

  it('chegando na tela depois de muito tempo, a primeira rocha não nasce na hora', () => {
    const s = setup({ boulders: [[1, 2, 0, 1, 4200]] });
    s.run(20000);
    expect(s.priv.boulders).toHaveLength(0);
    s.p.x = W + 20;
    s.run(1000);
    expect(s.priv.boulders).toHaveLength(0);
    s.run(400);
    expect(s.priv.boulders).toHaveLength(1);
  });
});

describe('gêiseres de fogo', () => {
  const X = 10 * TILE + TILE / 2;

  it('borbulham 0,8 s antes; a coluna de fogo mata só quem está em cima', () => {
    const s = setup({ geysers: [[0, 10, 0, 2600]] });
    s.p.x = X;
    s.run(1480);
    expect(s.deaths).toHaveLength(0);
    s.run(300);
    expect(s.deaths.length).toBeGreaterThan(0);
    const t = setup({ geysers: [[0, 10, 0, 2600]] });
    t.p.x = X + 40;
    t.run(3000);
    expect(t.deaths).toHaveLength(0);
  });

  it('pulando bem acima da coluna, passa; depois do fogo, espera o intervalo', () => {
    const s = setup({ geysers: [[0, 10, 0, 2600]] });
    s.p.x = X;
    s.p.feet = FLOOR_Y - 300;
    s.run(3000);
    expect(s.deaths).toHaveLength(0);
    // Fogo acabou em ~2,6 s; o próximo vem 2,6 s depois (aviso aos 4,4 s).
    s.p.feet = FLOOR_Y;
    s.run(1300);
    expect(s.deaths).toHaveLength(0);
  });

  it('o atraso (offset) desencontra dois gêiseres', () => {
    const s = setup({ geysers: [[0, 10, 0, 2600], [0, 12, 0, 2600, 1000]] });
    s.p.x = 12 * TILE + TILE / 2;
    s.run(1800);
    expect(s.deaths).toHaveLength(0);
    s.run(1000);
    expect(s.deaths.length).toBeGreaterThan(0);
  });
});

describe('estouro da manada', () => {
  it('avisa 1,8 s antes; os bois atropelam quem está no chão baixo', () => {
    const s = setup({ stampede: { every: 7500, count: 6, from: 'left' } });
    s.run(5680);
    expect(s.pops).toHaveLength(0);
    s.run(40);
    expect(s.pops).toEqual(['ESTOURO DA MANADA! SUBA!']);
    s.run(1800);
    expect(s.priv.runners).toHaveLength(6);
    s.run(1500);
    expect(s.deaths.length).toBeGreaterThan(0);
  });

  it('no alto (plataforma) a manada passa por baixo; depois os bois saem da tela', () => {
    const s = setup({ stampede: { every: 7500, count: 6, from: 'right' } });
    s.p.feet = FLOOR_Y - 128;
    s.run(7600);
    expect(s.priv.runners).toHaveLength(6);
    s.run(4000);
    expect(s.deaths).toHaveLength(0);
    expect(s.priv.runners).toHaveLength(0);
  });
});

describe('cogumelos', () => {
  const X = 5 * TILE + TILE / 2;
  const TOP = FLOOR_Y - TILE;

  it('caindo em cima, quica bem alto; subindo, não', () => {
    const s = setup({ mushrooms: [[0, 5, 1]] });
    s.p.x = X;
    s.p.feet = TOP - 30;
    s.p.body.velocity.y = 300;
    s.run(20);
    expect(s.vel.y).toBe(-1050);
    const t = setup({ mushrooms: [[0, 5, 1]] });
    t.p.x = X;
    t.p.feet = TOP - 30;
    t.p.body.velocity.y = -200;
    t.run(20);
    expect(t.vel.y).toBe(0);
  });

  it('ao lado, alto demais, preso (teia, escada) ou morto, não quica', () => {
    const cases: Array<Record<string, unknown>> = [{ x: X + 60 }, { feet: TOP - 90 }, { zipping: true }, { alive: false }];
    for (const c of cases) {
      const s = setup({ mushrooms: [[0, 5, 1]] });
      Object.assign(s.p, { x: X, feet: TOP - 30 }, c);
      s.p.body.velocity.y = 300;
      s.run(20);
      expect(s.vel.y, JSON.stringify(c)).toBe(0);
    }
  });
});
