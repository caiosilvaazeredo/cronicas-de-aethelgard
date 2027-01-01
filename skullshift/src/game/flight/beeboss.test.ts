/**
 * Chefes do voo: contas dos padrões (avisos, vãos, alcance) e a luta inteira num céu de mentira.
 */
import { describe, expect, it, vi } from 'vitest';
import '../../test/setup-node';
vi.mock('phaser', async () => await import('../../test/phaser-stub'));

const B = await import('./beeboss');
const { FlightBoss, FLASH_GAP, STUN_MS, breathAngles, echoAngles, revoadaSpot } = await import('./boss');
type World = import('./world').FlightWorld;
type Shot = import('./world').Shot;

const WIDTHS = [1280, 670];
const DIFFS = ['easy', 'normal', 'hard'] as const;
const TOP = 70;
const BOTTOM = 560;
/** Velocidade do morcego (px/s) e soma dos raios gota + corpo. */
const SPEED = 390;
const TOUCH = 25;

describe('contas dos padrões', () => {
  it('todo aviso dura 450 ms ou mais', () => {
    for (const p of ['favo', 'ferroes', 'guarda', 'mergulho', 'chuva', 'danca'] as const)
      for (const stage of [0, 1, 2]) for (const d of DIFFS) expect(B.beeWarn(p, stage, d)).toBeGreaterThanOrEqual(450);
  });
  it('toda parte tem brecha', () => {
    B.BEE_POOLS.forEach((pool, stage) => pool.forEach((p) => expect(B.beeBreak(p, stage)).toBeGreaterThanOrEqual(700)));
  });
  it('Guarda: a faixa vazia tem 90 px livres ou mais e dá tempo de chegar', () => {
    const lanes = B.guardLanes(TOP);
    expect(lanes[3]).toBeLessThanOrEqual(BOTTOM - 20);
    for (let lane = 0; lane < 4; lane++)
      for (let k = 0; k < 2; k++) {
        const e = B.guardEmpty(lane, k);
        expect(Math.abs(e - lane)).toBe(1);
        const lo = e ? lanes[e - 1] + 42 : TOP + 40;
        const hi = e < 3 ? lanes[e + 1] - 42 : BOTTOM - 20;
        expect(hi - lo).toBeGreaterThanOrEqual(90);
        expect((114 * 1.5) / SPEED).toBeLessThan(0.45);
      }
  });
  it('Chuva: vão de 200 px ou mais, ao alcance, nas duas larguras', () => {
    for (const W of WIDTHS)
      for (const [gap, step, every, speed] of [[2, W > 1000 ? 2 : 1, 1000, SPEED], [3, 1, 1100, 300]]) {
        const cols = B.rainColumns(0, W);
        for (let px = 60; px <= W - 80; px += 10) {
          const g = B.rainGaps(cols, px, 4, gap, step);
          for (const i of g) {
            expect(i).toBeGreaterThanOrEqual(1);
            expect(i + gap).toBeLessThan(cols.length);
            expect(cols[i + gap] - cols[i - 1] - 2 * TOUCH).toBeGreaterThanOrEqual(200);
          }
          const mid = (i: number) => (cols[i] + cols[i + gap - 1]) / 2;
          // O primeiro vão cabe no aviso; os outros, no intervalo entre ondas.
          const half = (cols[gap + 1] - cols[0]) / 2 - TOUCH;
          expect(Math.max(0, Math.abs(mid(g[0]) - px) - half) / speed).toBeLessThan(0.65);
          for (let k = 1; k < g.length; k++) {
            expect(g[k]).not.toBe(g[k - 1]);
            expect(Math.abs(mid(g[k]) - mid(g[k - 1])) / speed).toBeLessThan(every / 1000 - 0.35);
          }
        }
      }
  });
  it('Favo: nunca abre em cima do jogador, e há passagem entre as gotas', () => {
    for (const W of WIDTHS)
      for (let px = 60; px <= W - 80; px += 15)
        for (let py = TOP + 40; py <= BOTTOM - 20; py += 15)
          for (const [f, dy] of [[0.4, 160], [0.62, 380]]) {
            const x = B.combSpot(W * f, TOP + dy, px, py, W);
            expect(Math.hypot(px - x, py - TOP - dy)).toBeGreaterThanOrEqual(180 - 1e-6);
            expect(x).toBeGreaterThan(0);
            expect(x).toBeLessThan(W);
          }
    expect(2 * 150 * Math.sin(Math.PI / 6) - 2 * TOUCH).toBeGreaterThanOrEqual(90);
  });
  it('Dança: anéis nos cantos do oito, dentro da tela e com passagem', () => {
    for (let k = 0; k < B.DANCE_RINGS; k++) {
      const p = B.danceAt(B.danceRing(k), 150, 95);
      expect(Math.abs(p.y)).toBeCloseTo(95);
      expect(Math.abs(p.x)).toBeCloseTo(150 * Math.SQRT1_2);
    }
    expect(B.danceRing(1) - B.danceRing(0)).toBe(750);
    // Em pé (670): nem o corpo do rei chega ao jogador que renasce em left + 200.
    expect(670 - 230 - 70 - 63 - 16).toBeGreaterThan(200);
    expect(2 * 200 * Math.sin(Math.PI / 8) - 2 * TOUCH).toBeGreaterThanOrEqual(90);
  });
  it('Mergulho: sempre para a esquerda, e a trava dá tempo de sair da linha', () => {
    for (let px = 60; px < 1200; px += 40)
      for (const y of [170, 512]) expect(Math.cos(B.diveAngle(1130, y, px, 300))).toBeLessThan(-0.5);
    expect(79 / SPEED).toBeLessThan(B.DIVE_LOCK / 1000);
  });
  it('ferrão gira pelo lado curto', () => {
    expect(B.turnTo(3, -3, 0.1)).toBeCloseTo(3.1);
    expect(B.turnTo(0, 0.05, 0.1)).toBeCloseTo(0.05);
  });
  it('Baforada: a borda do lado do jogador fica livre em qualquer distância', () => {
    for (const side of [1, -1] as const) {
      const y0 = (TOP + BOTTOM) / 2 + side * 100;
      const end = breathAngles(side)[9];
      for (let d = 100; d <= 1020; d += 20) {
        const y = y0 + Math.tan(Math.PI - end) * d * 1;
        const room = side > 0 ? y - TOUCH - (TOP + 40) : BOTTOM - 20 - (y + TOUCH);
        expect(room).toBeGreaterThan(0);
      }
    }
  });
  it('Eco: vão de uns 100° em volta da direção pedida', () => {
    const off = echoAngles(2).map((a) => Math.abs(Math.atan2(Math.sin(a - 2), Math.cos(a - 2))));
    expect(off).toHaveLength(11);
    expect(Math.min(...off)).toBeGreaterThan(0.87);
  });
  it('Revoada: surge a mais de 270 px do jogador', () => {
    for (const W of WIDTHS)
      for (let px = 60; px <= W - 80; px += 10)
        for (let py = TOP + 40; py <= BOTTOM - 20; py += 10) {
          const p = revoadaSpot(px, py, 0, W, TOP, BOTTOM);
          expect(Math.hypot(p.x - px, p.y - py)).toBeGreaterThan(270);
        }
  });
  it('clarão do acerto: menos de 3 por segundo', () => expect(1000 / FLASH_GAP).toBeLessThan(3));
});

// ---------- céu de mentira ----------

class Obj {
  x = 0;
  y = 0;
  active = true;
  visible = true;
  tex = '';
  constructor(x: number, y: number, tex: string) {
    Object.assign(this, { x, y, tex });
    return new Proxy(this, {
      get: (t, k, r) => (k in t ? Reflect.get(t, k) : k === 'then' ? undefined : () => r),
    });
  }
  setPosition(x: number, y: number) {
    this.x = x;
    this.y = y;
    return this;
  }
  setVisible(v: boolean) {
    this.visible = v;
    return this;
  }
  setTexture(k: string) {
    this.tex = k;
    return this;
  }
  destroy() {
    this.active = false;
  }
}

function sky(kind: 'imp' | 'bee' | 'bat', W = 1280) {
  let q: Array<{ at: number; fn: () => void }> = [];
  const objs: Obj[] = [];
  const time = { now: 1000, delayedCall: (ms: number, fn: () => void) => void q.push({ at: time.now + ms, fn }) };
  const make = (x: number, y: number, t: string) => {
    const o = new Obj(x, y, t);
    objs.push(o);
    return o;
  };
  const nop = () => {};
  const scene = {
    time,
    textures: { exists: () => true },
    anims: { exists: (k: string) => /_(idle|attack)$/.test(k), get: () => ({ frames: [], frameRate: 8, repeat: -1 }), create: () => undefined },
    add: { image: make, sprite: make },
    tweens: { add: nop },
    events: { on: nop, off: nop },
    cameras: { main: { shake: nop, flash: nop } },
  };
  const log = { fired: [] as Array<{ t: number; x: number; y: number }>, hits: 0, wins: 0, minions: 0, max: 0 };
  const w = {
    scene, level: 'flight', progress: 1, halfView: W / 2, bossOn: true, pact: kind === 'bat' ? 'bee' : 'bat', enemy: kind === 'bat' ? 'bat' : 'bee', hard: kind === 'bat',
    ember: false, top: TOP, bottom: BOTTOM, left: 0, right: W, done: false, playerX: 220, playerY: 315, playerAlive: true, shots: [] as Shot[],
    bar: () => undefined, popText: nop, pop: nop, spark: nop, gust: nop, strike: nop,
    enemyShot(x: number, y: number, a: number, v: number, anim: string) {
      log.fired.push({ t: time.now, x, y });
      w.shots.push({ obj: make(x, y, anim) as never, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 9, enemy: true, anim });
    },
    hits(x: number, y: number, r: number) {
      const hit = w.playerAlive && Math.hypot(x - w.playerX, y - (w.playerY - 14)) <= r + 16;
      if (hit) log.hits++;
      return hit;
    },
    minions: () => void log.minions++,
    bossDefeated: () => void log.wins++,
  };
  const boss = new FlightBoss(w as unknown as World, kind);
  const step = (each?: (dt: number) => void) => {
    const dt = 1 / 60;
    time.now += 1000 * dt;
    const due = q.filter((e) => e.at <= time.now).sort((a, b) => a.at - b.at);
    q = q.filter((e) => e.at > time.now);
    due.forEach((e) => e.fn());
    each?.(dt);
    for (const sh of w.shots) {
      sh.move?.(sh, dt, time.now);
      sh.obj.x += sh.vx * dt;
      sh.obj.y += sh.vy * dt;
      if (sh.obj.x > W + 80 || sh.obj.x < -80 || sh.obj.y < -100 || sh.obj.y > 900) sh.r = -1;
      if (sh.enemy && sh.r >= 0 && w.hits(sh.obj.x, sh.obj.y, sh.r)) sh.r = -1;
    }
    w.shots = w.shots.filter((s) => (s.r < 0 ? (s.obj.destroy(), false) : true));
    boss.update(time.now, dt);
    log.max = Math.max(log.max, w.shots.filter((s) => s.enemy).length);
  };
  const run = (ms: number, each?: (dt: number) => void) => {
    for (const end = time.now + ms; time.now < end; ) step(each);
  };
  return { w, boss, run, log, time, objs };
}
const enemies = (w: { shots: Shot[] }) => w.shots.filter((s) => s.enemy && s.r >= 0).length;

describe('luta inteira', () => {
  for (const kind of ['imp', 'bee', 'bat'] as const)
    for (const W of WIDTHS)
      it(`${kind} em ${W}: três partes, teto de tiros e derrota uma vez só`, () => {
        const f = sky(kind, W);
        f.run(1100);
        expect(f.log.fired).toHaveLength(0);
        for (const part of [0, 1, 2]) {
          if (part) f.boss.hp = Math.floor(f.boss.max * (part === 1 ? 0.6 : 0.3));
          const t0 = f.time.now;
          const n0 = f.log.fired.length;
          f.run(24000);
          expect(f.boss.stage).toBe(part);
          // O Diabrete na parte II só dá bote e chama a tropa.
          expect(f.log.fired.length + f.log.minions).toBeGreaterThan(n0);
          // Entre a troca de parte e o primeiro tiro: a pausa e mais um aviso inteiro.
          if (part && f.log.fired[n0]) expect(f.log.fired[n0].t - t0).toBeGreaterThanOrEqual(1200 + 440);
        }
        expect(f.log.max).toBeLessThanOrEqual(B.SHOT_CAP);
        f.boss.hp = 1;
        f.boss.blast(f.boss.sprite.x, f.boss.sprite.y, 9999);
        f.run(300);
        // Pode ter pego o Rei dos Morcegos desfeito em revoada: espera ele voltar.
        for (let i = 0; i < 40 && !f.boss.dying; i++) (f.run(100), f.boss.blast(0, 0, 9999));
        expect(f.boss.dying).toBe(true);
        const n = f.log.fired.length;
        f.run(6000);
        expect(f.log.wins).toBe(1);
        expect(f.log.fired.length).toBe(n);
        expect(enemies(f.w)).toBe(0);
      });

  it('a morte do jogador cancela o ataque e só recomeça depois que ele volta', () => {
    const f = sky('bee');
    f.boss.hp = 90;
    f.run(8000);
    f.w.playerAlive = false;
    f.run(50);
    const n = f.log.fired.length;
    expect(enemies(f.w)).toBe(0);
    f.run(3000);
    expect(f.log.fired.length).toBe(n);
    f.w.playerAlive = true;
    f.run(900 + 440);
    expect(f.log.fired.length).toBe(n);
    f.run(4000);
    expect(f.log.fired.length).toBeGreaterThan(n);
  });

  it('tiro e grito dão dano pelo mesmo caminho, e a troca de parte protege o rei', () => {
    const f = sky('bee');
    f.run(3000);
    const sp = f.boss.sprite;
    f.boss.hp = 201;
    f.w.shots.push({ obj: new Obj(sp.x, sp.y, 'sonic_wave') as never, vx: 0, vy: 0, r: 16, enemy: false });
    f.run(17);
    expect(f.boss.hp).toBe(200);
    expect(f.boss.stage).toBe(1);
    f.boss.blast(sp.x, sp.y, 380);
    expect(f.boss.hp).toBe(200);
    f.run(1250);
    f.boss.blast(sp.x, sp.y, 380);
    expect(f.boss.hp).toBe(185);
  });

  it('grito de perto atordoa: corta o ataque, tiro vale o dobro, e depois ele volta a atacar', () => {
    for (const kind of ['imp', 'bee'] as const) {
      const f = sky(kind);
      f.run(5000);
      const sp = f.boss.sprite;
      // Longe demais: nada acontece.
      const hp = f.boss.hp;
      const blow = kind === 'imp' ? 12 : 15; // 5% da barra
      expect(f.boss.blast(sp.x - 531, sp.y, 380)).toBe(false);
      expect(f.boss.hp).toBe(hp);
      expect(f.boss.blast(sp.x - 300, sp.y, 380)).toBe(true);
      expect(f.boss.hp).toBe(hp - blow);
      const n = f.log.fired.length;
      f.w.shots.push({ obj: new Obj(sp.x, sp.y, 'sonic_wave') as never, vx: 0, vy: 0, r: 16, enemy: false });
      f.run(17);
      expect(f.boss.hp).toBe(hp - blow - 2);
      f.run(STUN_MS - 100);
      expect(f.log.fired.length).toBe(n);
      expect(f.objs.filter((o) => o.active && o.tex === 'fb_star')).toHaveLength(3);
      f.run(200);
      expect(f.objs.filter((o) => o.active && o.tex === 'fb_star')).toHaveLength(0);
      f.w.shots.push({ obj: new Obj(sp.x, sp.y, 'sonic_wave') as never, vx: 0, vy: 0, r: 16, enemy: false });
      f.run(17);
      expect(f.boss.hp).toBe(hp - blow - 3);
      f.run(9000);
      expect(f.log.fired.length).toBeGreaterThan(n);
    }
  });

  it('favo quebrado antes de abrir não solta gota', () => {
    const f = sky('bee');
    f.run(3200 + 800);
    let broke = 0;
    f.run(900, () => {
      for (const o of f.objs) if (o.active && /^fb_comb/.test(o.tex)) for (let i = 0; i < 5; i++) (broke++, f.w.shots.push({ obj: new Obj(o.x, o.y, 'x') as never, vx: 0, vy: 0, r: 16, enemy: false }));
    });
    expect(broke).toBeGreaterThan(0);
    expect(f.log.fired).toHaveLength(0);
  });

  it('cancelar não deixa enfeite para trás', () => {
    const f = sky('bee');
    f.run(3200);
    for (const hp of [150, 90]) {
      f.boss.hp = hp;
      for (let i = 0; i < 24; i++) {
        f.run(690);
        f.w.playerAlive = false;
        f.run(40);
        expect(f.objs.filter((o) => o.active && /^fb_(comb|line|aim|tick|spear)/.test(o.tex))).toHaveLength(0);
        f.w.playerAlive = true;
        f.run(900);
      }
    }
  });

  it('parado, o jogador é atingido nas três partes', () => {
    const f = sky('bee');
    for (const hp of [300, 150, 90]) {
      f.boss.hp = hp;
      const n = f.log.hits;
      f.run(20000);
      expect(f.log.hits).toBeGreaterThan(n);
    }
  });

  // Robô simples: olha 0,6 s à frente em linha reta e escolhe a direção mais folgada. Não atira.
  for (const W of WIDTHS)
    it(`dá para desviar sem atirar em ${W}`, () => {
      const f = sky('bee', W);
      let last = 0;
      const falls: string[] = [];
      let safeUntil = 0;
      const prev = new Map<object, [number, number]>();
      const bot = (dt: number) => {
        const { w } = f;
        const hz: Array<[number, number, number, number, number]> = [];
        for (const s of w.shots) if (s.enemy) hz.push([s.obj.x, s.obj.y, s.vx, s.vy, s.r + 16]);
        for (const o of f.objs) {
          if (!o.active || !/^(king_bee_idle|bee_idle)$/.test(o.tex)) continue;
          const p = prev.get(o) ?? [o.x, o.y];
          prev.set(o, [o.x, o.y]);
          hz.push([o.x, o.y, (o.x - p[0]) / dt, (o.y - p[1]) / dt, o.tex === 'bee_idle' ? 42 : 79]);
        }
        const lines = f.objs.filter((o) => o.active && /^fb_line/.test(o.tex));
        let best = -1e9;
        let go = [0, 0];
        for (const mx of [0, -1, 1])
          for (const my of [0, -1, 1]) {
            let worst = 90;
            for (let t = 0.05; t <= 0.9; t += 0.05) {
              const x = Math.max(60, Math.min(W - 80, w.playerX + mx * SPEED * Math.min(t, 0.45)));
              const y = Math.max(TOP + 40, Math.min(BOTTOM - 20, w.playerY + my * SPEED * Math.min(t, 0.45))) - 14;
              for (const [hx, hy, vx, vy, r] of hz) worst = Math.min(worst, Math.hypot(hx + vx * t - x, hy + vy * t - y) - r + t * 20);
            }
            const x = w.playerX + mx * 60;
            const y = w.playerY + my * 60 - 14;
            for (const l of lines) worst -= Math.abs(l.y - y) < 45 || Math.abs(l.x - x) < 28 ? 25 : 0;
            const score = worst - Math.hypot(x - 260, y - 315) * 0.02 - (mx || my ? 1 : 0);
            if (score > best) [best, go] = [score, [mx, my]];
          }
        w.playerX = Math.max(60, Math.min(W - 80, w.playerX + go[0] * SPEED * dt));
        w.playerY = Math.max(TOP + 40, Math.min(BOTTOM - 20, w.playerY + go[1] * SPEED * dt));
        if (f.log.hits > last) {
          if (f.time.now > safeUntil) (falls.push(`${f.boss.stage}@${Math.round(f.time.now)}`), (safeUntil = f.time.now + 1200));
          last = f.log.hits;
        }
      };
      f.run(20000, bot);
      f.boss.hp = 150;
      f.run(25000, bot);
      f.boss.hp = 90;
      f.run(30000, bot);
      // 75 s sem dar um tiro: poucos golpes (o escudo segura um a cada 12 s).
      expect(falls.length).toBeLessThanOrEqual(6);
    });
});
