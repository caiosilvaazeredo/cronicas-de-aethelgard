import { describe, expect, it } from 'vitest';
import { SeededRng } from '../net/rng';
import {
  BAL,
  BALLOON_UP,
  CAM_GRACE,
  COCOON_APART,
  COCOON_AWAY,
  COCOON_CUT_MIN,
  COCOON_GRACE,
  COCOON_HOLD,
  COCOON_WARN,
  LIVES,
  PARRY,
  PARRY_GAP,
  PARRY_LOCK,
  PASS_COOLDOWN,
  PULL_F,
  RESPAWN_F,
  STEP_LOCK,
  STEP_REACH,
  STUN,
  TURN_ANIM,
  TURN_LOCK,
  aimPass,
  bossDamage,
  bossImpact,
  bossStage,
  center,
  cloneCoop,
  coopDeath,
  coopStep,
  createBossCoop,
  createCoopState,
  hashCoop,
  stepBossCoop,
  type BossView,
  type CocoonView,
  type CoopEvent,
  type CoopInput,
  type CoopLevelView,
  type CoopPlayerView,
  type CoopState,
  type Pi,
} from './coop';

// ---------- fábricas de retrato ----------

const noInput = (): CoopInput => ({ reserve: false, attack: false, jump: false, down: false, dirX: 0 });

type PvOpts = Partial<Omit<CoopPlayerView, 'input'>> & { input?: Partial<CoopInput> };

function pv(o: PvOpts = {}): CoopPlayerView {
  const { input, ...rest } = o;
  return {
    x: 200,
    feet: 600,
    vy: 0,
    grounded: true,
    alive: true,
    form: 'pico',
    base: 'pico',
    facing: 1,
    bodyW: 40,
    bodyH: 60,
    inputPrev: { reserve: false, attack: false, jump: false },
    hurtAgo: 255,
    ...rest,
    input: { ...noInput(), ...input },
  };
}

const pico = (o: PvOpts = {}) => pv({ base: 'pico', form: 'pico', ...o });
const bolota = (o: PvOpts = {}) => pv({ base: 'bolota', form: 'bolota', x: 400, ...o });

function lvl(o: Partial<CoopLevelView> = {}): CoopLevelView {
  return { screens: 4, screenIdx: 0, edgeReached: [false, false], solidAt: () => false, deathY: 2000, ...o };
}

const kinds = (ev: CoopEvent[]) => ev.map((e) => e.k);
const find = <K extends CoopEvent['k']>(ev: CoopEvent[], k: K) => ev.find((e) => e.k === k) as Extract<CoopEvent, { k: K }> | undefined;

/** Roda n quadros iguais e junta os eventos. */
function run(s: CoopState, n: number, v: () => [CoopPlayerView, CoopPlayerView], l: () => CoopLevelView = () => lvl()): CoopEvent[] {
  const all: CoopEvent[] = [];
  for (let i = 0; i < n; i++) all.push(...coopStep(s, v(), l()));
  return all;
}

// ---------- 1. determinismo ----------

/** Fita de 600 quadros sorteada pelo rng do jogo (posições, comandos, mortes, bordas). */
function tape(seed: number, n = 600): Array<{ v: [CoopPlayerView, CoopPlayerView]; l: CoopLevelView }> {
  const r = new SeededRng(seed);
  const pos = [
    { x: 200, feet: 600, form: 'pico' },
    { x: 330, feet: 600, form: 'bolota' },
  ];
  const prev = [noInput(), noInput()];
  const alive = [true, true];
  const out: Array<{ v: [CoopPlayerView, CoopPlayerView]; l: CoopLevelView }> = [];
  for (let f = 0; f < n; f++) {
    const views = [0, 1].map((p) => {
      const q = pos[p];
      q.x = Math.max(20, Math.min(1260, q.x + r.between(-6, 6)));
      q.feet = Math.max(300, Math.min(640, q.feet + r.between(-8, 8)));
      if (r.next() < 0.02) q.form = r.pick(['spider', 'bat', p === 0 ? 'pico' : 'bolota']);
      if (!alive[p] && r.next() < 0.05) alive[p] = true;
      const input: CoopInput = { reserve: r.next() < 0.08, attack: r.next() < 0.3, jump: r.next() < 0.1, down: r.next() < 0.05, dirX: r.pick([-1, 0, 1] as const) };
      const view = pv({ x: q.x, feet: q.feet, vy: r.between(-600, 600), grounded: r.next() < 0.6, alive: alive[p], form: q.form, base: p === 0 ? 'pico' : 'bolota', facing: r.next() < 0.5 ? 1 : -1, hurtAgo: r.between(0, 255), input, inputPrev: { reserve: prev[p].reserve, attack: prev[p].attack, jump: prev[p].jump } });
      prev[p] = input;
      return view;
    }) as [CoopPlayerView, CoopPlayerView];
    const died: [{ x: number; y: number } | undefined, { x: number; y: number } | undefined] = [undefined, undefined];
    for (const p of [0, 1] as Pi[])
      if (alive[p] && r.next() < 0.01) {
        alive[p] = false;
        died[p] = { x: pos[p].x, y: pos[p].feet - 30 };
      }
    const edge: [boolean, boolean] = [r.next() < 0.3, r.next() < 0.3];
    const hits: [number, number] = [r.next() < 0.1 ? 1 : 0, r.next() < 0.1 ? 1 : 0];
    out.push({
      v: views,
      l: lvl({ screenIdx: f % 3, edgeReached: edge, died, solidAt: (_x, y) => y > 650, boss: { x: 640, top: 380, hitsBy: hits, busy: r.next() < 0.2 } }),
    });
  }
  return out;
}

describe('coop: determinismo', () => {
  it('duas simulações com a mesma fita dão o mesmo hash em todo quadro', () => {
    const t1 = tape(1234);
    const t2 = tape(1234);
    const a = createCoopState('normal', { boss: true });
    const b = createCoopState('normal', { boss: true });
    let evA = 0;
    for (let f = 0; f < t1.length; f++) {
      const ea = coopStep(a, t1[f].v, t1[f].l);
      const eb = coopStep(b, t2[f].v, t2[f].l);
      expect(ea).toEqual(eb);
      expect(hashCoop(a)).toBe(hashCoop(b));
      evA += ea.length;
    }
    // A fita mexe de verdade no estado (não é um teste vazio).
    expect(evA).toBeGreaterThan(50);
    expect(a.stats.deaths[0] + a.stats.deaths[1]).toBeGreaterThan(0);
  });

  it('fitas diferentes divergem; cópia (cloneCoop) segue igual à original', () => {
    const a = createCoopState('normal', { boss: true });
    const b = createCoopState('normal', { boss: true });
    const ta = tape(1);
    const tb = tape(2);
    for (let f = 0; f < 300; f++) {
      coopStep(a, ta[f].v, ta[f].l);
      coopStep(b, tb[f].v, tb[f].l);
    }
    expect(hashCoop(a)).not.toBe(hashCoop(b));
    const c = cloneCoop(a);
    expect(hashCoop(c)).toBe(hashCoop(a));
    for (let f = 300; f < 600; f++) {
      coopStep(a, ta[f].v, ta[f].l);
      coopStep(c, ta[f].v, ta[f].l);
    }
    expect(hashCoop(c)).toBe(hashCoop(a));
  });

  it('o retrato não é alterado por coopStep', () => {
    const s = createCoopState('normal');
    const v: [CoopPlayerView, CoopPlayerView] = [pico({ form: 'spider', input: { reserve: true } }), bolota()];
    const copy = JSON.stringify(v);
    coopStep(s, v, lvl());
    expect(JSON.stringify(v)).toBe(copy);
  });
});

// ---------- 2. passe ----------

describe('coop: passe de forma', () => {
  it('aimPass aterrissa exatamente em to.y no quadro T (passo discreto)', () => {
    const cases = [
      [{ x: 0, y: 500 }, { x: 300, y: 500 }],
      [{ x: 0, y: 500 }, { x: 480, y: 200 }],
      [{ x: 900, y: 300 }, { x: 700, y: 560 }],
      [{ x: 10, y: 10 }, { x: 12, y: 12 }],
    ] as const;
    for (const [from, to] of cases) {
      const a = aimPass(from, to);
      expect(a.T).toBeGreaterThanOrEqual(24);
      expect(a.T).toBeLessThanOrEqual(54);
      let x = from.x;
      let y = from.y;
      let vy = a.vy;
      for (let i = 0; i < a.T; i++) {
        vy += 0.35;
        x += a.vx;
        y += vy;
      }
      expect(Math.abs(x - to.x)).toBeLessThan(0.5);
      expect(Math.abs(y - to.y)).toBeLessThan(0.5);
    }
  });

  it('lança, quem lança volta à base (evento), o parceiro pega no raio e a recarga é de 45 f', () => {
    const s = createCoopState('normal');
    const ev0 = coopStep(s, [pico({ form: 'spider', input: { reserve: true } }), bolota()], lvl());
    expect(find(ev0, 'passThrow')).toEqual({ k: 'passThrow', from: 0, form: 'spider' });
    expect(s.pass).toBeDefined();
    // Bolota parada: o osso chega.
    const evs = run(s, 80, () => [pico(), bolota()]);
    const c = find(evs, 'passCatch');
    expect(c).toMatchObject({ to: 1, form: 'spider', perfect: false });
    expect(s.pass).toBeUndefined();
    expect(s.stats.passes).toBe(1);
    // recarga: 45 contados depois da pegada (já desceu alguns quadros dentro do run)
    const s2 = createCoopState('normal');
    coopStep(s2, [pico({ form: 'spider', input: { reserve: true } }), bolota()], lvl());
    let caughtAt = -1;
    for (let f = 1; f < 120 && caughtAt < 0; f++) if (find(coopStep(s2, [pico(), bolota()], lvl()), 'passCatch')) caughtAt = f;
    expect(s2.passCooldown[0]).toBe(PASS_COOLDOWN);
    run(s2, PASS_COOLDOWN - 1, () => [pico(), bolota()]);
    expect(s2.passCooldown[0]).toBe(1);
    const denied = coopStep(s2, [pico({ form: 'bat', input: { reserve: true } }), bolota()], lvl());
    expect(kinds(denied)).toContain('passThrow'); // cooldown chegou a 0 no começo do quadro
  });

  it('recusa: forma-base, parceiro caído e recarga', () => {
    const s = createCoopState('normal');
    expect(find(coopStep(s, [pico({ input: { reserve: true } }), bolota()], lvl()), 'passDenied')).toMatchObject({ p: 0, why: 'base' });
    expect(find(coopStep(s, [pico({ form: 'bat', input: { reserve: true } }), bolota({ alive: false })], lvl()), 'passDenied')).toMatchObject({ why: 'mateDown' });
    s.passCooldown[0] = 10;
    expect(find(coopStep(s, [pico({ form: 'bat', input: { reserve: true } }), bolota()], lvl()), 'passDenied')).toMatchObject({ why: 'cooldown' });
  });

  it('P1 ganha o empate de lançamento', () => {
    const s = createCoopState('normal');
    const ev = coopStep(s, [pico({ form: 'bat', input: { reserve: true } }), bolota({ form: 'spider', input: { reserve: true } })], lvl());
    expect(ev.filter((e) => e.k === 'passThrow')).toEqual([{ k: 'passThrow', from: 0, form: 'bat' }]);
    expect(s.pass?.from).toBe(0);
  });

  it('osso que toca chão sólido vira item (passDrop)', () => {
    const s = createCoopState('normal');
    coopStep(s, [pico({ form: 'spider', input: { reserve: true } }), bolota({ x: 900 })], lvl());
    const ev = run(s, 100, () => [pico(), bolota({ x: 900, alive: false })], () => lvl({ solidAt: (_x, y) => y > 620 }));
    expect(find(ev, 'passDrop')).toMatchObject({ form: 'spider' });
    expect(s.stats.passDrops).toBe(1);
    expect(s.passCooldown[0]).toBeGreaterThan(0);
  });

  it('osso que passa do tempo (T + 40) cai mesmo sem chão', () => {
    const s = createCoopState('normal');
    coopStep(s, [pico({ form: 'spider', input: { reserve: true } }), bolota()], lvl());
    const T = s.pass!.T;
    const ev = run(s, T + 41, () => [pico(), bolota({ alive: false })]);
    expect(find(ev, 'passDrop')).toBeDefined();
  });

  it('pegada perfeita: RESERVA nos 8 f antes; quem recebe em forma solta a antiga (dropPrev)', () => {
    const s = createCoopState('normal');
    const mate = { x: 260 }; // perto: chega rápido
    coopStep(s, [pico({ form: 'spider', input: { reserve: true } }), bolota(mate)], lvl());
    let caught: Extract<CoopEvent, { k: 'passCatch' }> | undefined;
    let prev = false;
    for (let f = 0; f < 80 && !caught; f++) {
      // aperta RESERVA a cada quadro alternado: sempre há uma borda nos últimos 8 f
      const press = f % 2 === 0;
      caught = find(coopStep(s, [pico(), bolota({ ...mate, form: 'bat', input: { reserve: press }, inputPrev: { reserve: prev, attack: false, jump: false } })], lvl()), 'passCatch');
      prev = press;
    }
    expect(caught).toMatchObject({ perfect: true, dropPrev: 'bat' });
    expect(s.stats.perfectCatches).toBe(1);
  });

  it('guiado leve acha o parceiro que andou um pouco', () => {
    const s = createCoopState('normal');
    coopStep(s, [pico({ form: 'spider', input: { reserve: true } }), bolota({ x: 500 })], lvl());
    let x = 500;
    const ev = run(s, 90, () => {
      x += 1; // anda 1 px/f
      return [pico(), bolota({ x })];
    });
    expect(find(ev, 'passCatch')).toBeDefined();
  });
});

// ---------- 3. balão ----------

describe('coop: vidas da dupla e osso-balão', () => {
  const [dur, need, r] = BAL.normal;

  it('reanima em exatamente `need` quadros segurando ATAQUE no raio', () => {
    const s = createCoopState('normal');
    coopDeath(s, 1, { x: 400, y: 570 }, true, []);
    // parceiro dentro do raio do balão (o balão sobe; fica 0 px na horizontal)
    const near = () => [pico({ x: 400, feet: 600 - 30 + 30, input: { attack: true } }), bolota({ alive: false })] as [CoopPlayerView, CoopPlayerView];
    const evs: CoopEvent[] = [];
    for (let f = 1; f <= need; f++) {
      const ev = coopStep(s, near(), lvl());
      evs.push(...ev);
      if (f < need) expect(find(ev, 'revive')).toBeUndefined();
    }
    expect(find(evs, 'revive')).toMatchObject({ owner: 1, by: 0 });
    expect(find(evs, 'reviverShield')).toEqual({ k: 'reviverShield', by: 0 });
    expect(s.balloons[1]).toBeUndefined();
    expect(s.lives).toBe(LIVES.normal);
    expect(s.stats.revives).toBe(1);
  });

  it('S1-2: de pé no mesmo chão, ao lado, reanima o balão já parado no alto (morte no chão e na água)', () => {
    for (const diff of ['easy', 'normal', 'hard'] as const) {
      const [, needD, rD] = BAL[diff];
      // morte no chão: balão no centro de quem caiu (pés 600, corpo 50 → 575) e sobe BALLOON_UP
      // água/queda: último chão firme 48 px acima (coopscene.BALLOON_ABOVE) e sobe BALLOON_UP
      for (const y0 of [575, 600 - 48]) {
        const s = createCoopState(diff);
        coopDeath(s, 1, { x: 400, y: y0 }, true, []);
        run(s, 200, () => [pico({ x: 1200 }), bolota({ alive: false })]); // sobe até parar
        expect(s.balloons[1]!.y).toBe(y0 - BALLOON_UP);
        const ev = run(s, needD, () => [pico({ x: 400 + rD / 2, feet: 600, bodyH: 50, input: { attack: true } }), bolota({ alive: false })]);
        expect(find(ev, 'revive')).toBeDefined();
      }
    }
  });

  it('soltar ATAQUE um quadro tira 2 do progresso (não zera)', () => {
    const s = createCoopState('normal');
    coopDeath(s, 1, { x: 400, y: 570 }, true, []);
    const hold = (a: boolean) => [pico({ x: 400, input: { attack: a } }), bolota({ alive: false })] as [CoopPlayerView, CoopPlayerView];
    run(s, 10, () => hold(true));
    expect(s.balloons[1]!.revive).toBe(10);
    coopStep(s, hold(false), lvl());
    expect(s.balloons[1]!.revive).toBe(8);
    // longe do raio também cai
    coopStep(s, [pico({ x: 400 + r + 50, input: { attack: true } }), bolota({ alive: false })], lvl());
    expect(s.balloons[1]!.revive).toBe(6);
  });

  it('estoura em `left` quadros, gasta 1 vida e volta ao lado do parceiro depois de 72 f', () => {
    const s = createCoopState('normal');
    const ev0: CoopEvent[] = [];
    coopDeath(s, 0, { x: 300, y: 500 }, true, ev0);
    expect(kinds(ev0)).toEqual(['balloon']);
    const away = () => [pico({ alive: false }), bolota({ x: 1200 })] as [CoopPlayerView, CoopPlayerView];
    expect(find(run(s, dur - 1, away), 'balloonPop')).toBeUndefined();
    const ev = coopStep(s, away(), lvl());
    expect(kinds(ev)).toEqual(['balloonPop', 'lifeLost']);
    expect(s.lives).toBe(LIVES.normal - 1);
    expect(find(run(s, RESPAWN_F - 1, away), 'respawn')).toBeUndefined();
    expect(find(coopStep(s, away(), lvl()), 'respawn')).toEqual({ k: 'respawn', p: 0, at: 'mate' });
    // (o quadro em que o balão nasceu foi fora de coopStep; o da volta já conta como em jogo)
    expect(s.stats.maxOutF[0]).toBe(dur + RESPAWN_F - 1);
  });

  it('o balão nasce por lvl.died, sobe até BALLOON_UP (48 px) e o dono guia com o direcional (±160 px)', () => {
    const s = createCoopState('normal');
    coopStep(s, [pico({ alive: false }), bolota({ x: 1200 })], lvl({ died: [{ x: 300, y: 500 }, undefined] }));
    expect(s.balloons[0]).toMatchObject({ x: 300, y: 500 });
    run(s, 300, () => [pico({ alive: false, input: { dirX: 1 } }), bolota({ x: 1200 })]);
    expect(s.balloons[0]!.y).toBe(500 - BALLOON_UP);
    expect(s.balloons[0]!.x).toBe(460);
  });

  it('queda da dupla gasta 1 vida (não 2) e os dois voltam no marco', () => {
    const s = createCoopState('normal');
    coopDeath(s, 0, { x: 300, y: 500 }, true, []);
    const ev: CoopEvent[] = [];
    coopDeath(s, 1, { x: 500, y: 500 }, true, ev);
    expect(kinds(ev)).toEqual(['wipe', 'lifeLost']);
    expect(s.lives).toBe(LIVES.normal - 1);
    expect(s.balloons).toEqual([undefined, undefined]);
    const back = run(s, RESPAWN_F, () => [pico({ alive: false }), bolota({ alive: false })]);
    expect(back.filter((e) => e.k === 'respawn')).toEqual([
      { k: 'respawn', p: 0, at: 'checkpoint' },
      { k: 'respawn', p: 1, at: 'checkpoint' },
    ]);
  });

  it('os dois morrem no mesmo quadro: uma queda da dupla, uma vida', () => {
    const s = createCoopState('normal');
    const ev = coopStep(s, [pico({ alive: false }), bolota({ alive: false })], lvl({ died: [{ x: 1, y: 1 }, { x: 2, y: 2 }] }));
    expect(kinds(ev)).toEqual(['wipe', 'lifeLost']);
    expect(s.lives).toBe(LIVES.normal - 1);
    expect(s.stats.deaths).toEqual([1, 1]);
    expect(s.stats.wipes).toBe(1);
  });

  it('gameOver ao zerar as vidas repõe o valor da dificuldade', () => {
    const s = createCoopState('hard');
    const ev: CoopEvent[] = [];
    for (let i = 0; i < LIVES.hard; i++) {
      coopDeath(s, 0, { x: 0, y: 0 }, false, ev);
    }
    expect(kinds(ev).filter((k) => k === 'gameOver')).toHaveLength(1);
    expect(s.lives).toBe(LIVES.hard);
  });
});

// ---------- 4. degrau ----------

describe('coop: degrau', () => {
  // base com cabeça em 600 − 60 = 540; top caindo com os pés em 540
  const top = (o: PvOpts = {}) => pico({ x: 400, feet: 540, vy: 200, grounded: false, ...o });
  const base = (o: PvOpts = {}) => bolota({ x: 400, feet: 600, ...o });

  it('cair na cabeça dá vy = −638', () => {
    const s = createCoopState('normal');
    const ev = coopStep(s, [top(), base()], lvl());
    expect(find(ev, 'step')).toEqual({ k: 'step', top: 0, base: 1, vy: -638, pushVy: 0 });
  });

  it('base agachada: ×0,85 (−493)', () => {
    const s = createCoopState('normal');
    expect(find(coopStep(s, [top(), base({ input: { down: true } })], lvl()), 'step')?.vy).toBe(-493);
  });

  it('subindo, fora da faixa ou longe na horizontal: nada', () => {
    const s = createCoopState('normal');
    expect(find(coopStep(s, [top({ vy: -100 }), base()], lvl()), 'step')).toBeUndefined();
    expect(find(coopStep(s, [top({ feet: 520 }), base()], lvl()), 'step')).toBeUndefined();
    expect(find(coopStep(s, [top({ x: 400 + 40 + STEP_REACH + 1 }), base()], lvl()), 'step')).toBeUndefined();
  });

  it('S2-2: janela mais larga — a meia largura dos dois + STEP_REACH na horizontal, e a queda de um quadro abaixo', () => {
    const s = createCoopState('normal');
    expect(find(coopStep(s, [top({ x: 400 + 40 + STEP_REACH }), base()], lvl()), 'step')).toBeDefined();
    const s2 = createCoopState('normal');
    // caindo a 900 px/s (15 px/f): pés 18 px abaixo da cabeça ainda valem
    expect(find(coopStep(s2, [top({ feet: 558, vy: 900 }), base()], lvl()), 'step')).toBeDefined();
  });

  it('SEN4-01: teste varrido — queda a 900 px/s que atravessa a cabeça entre dois passos ainda aciona', () => {
    const s = createCoopState('normal');
    // passo 1: pés 20 px acima da cabeça (fora da faixa); passo 2 (um passo pulado na cena): 30 px abaixo
    expect(find(coopStep(s, [top({ feet: 520, vy: 900 }), base()], lvl()), 'step')).toBeUndefined();
    expect(find(coopStep(s, [top({ feet: 570, vy: 900 }), base()], lvl()), 'step')).toBeDefined();
    // sem a amostra anterior (estado novo), 30 px abaixo não vale
    expect(find(coopStep(createCoopState('normal'), [top({ feet: 570, vy: 900 }), base()], lvl()), 'step')).toBeUndefined();
    // já abaixo da cabeça no passo anterior: não vale (não "puxa" quem está ao lado do parceiro)
    const s3 = createCoopState('normal');
    coopStep(s3, [top({ feet: 560, vy: 900 }), base()], lvl());
    expect(find(coopStep(s3, [top({ feet: 590, vy: 900 }), base()], lvl()), 'step')).toBeUndefined();
  });

  it('SEN4-01: 10 pulos com amostras de 0–4 passos por quadro: todos acionam', () => {
    let hits = 0;
    for (let k = 0; k < 10; k++) {
      const s = createCoopState('normal');
      let feet = 440 + k * 3; // de cima, a 600–900 px/s
      const vy = 600 + k * 30;
      for (let f = 0; f < 40; f++) {
        feet += (vy / 60) * (((f + k) % 3) + 1); // 1–3 passos de física entre duas amostras
        if (find(coopStep(s, [top({ feet, vy }), base()], lvl()), 'step')) {
          hits++;
          break;
        }
        if (feet > 600) break;
      }
    }
    expect(hits).toBe(10);
  });

  it('feetPrev entra na cópia e no resumo', () => {
    const s = createCoopState('normal');
    coopStep(s, [top(), base({ x: 900 })], lvl());
    const c = cloneCoop(s);
    c.feetPrev[0] = 1;
    expect(s.feetPrev[0]).toBe(540);
    expect(hashCoop(c)).not.toBe(hashCoop(s));
  });

  it('trava de 20 f', () => {
    const s = createCoopState('normal');
    expect(find(coopStep(s, [top(), base()], lvl()), 'step')).toBeDefined();
    for (let f = 1; f <= STEP_LOCK; f++) expect(find(coopStep(s, [top(), base()], lvl()), 'step')).toBeUndefined();
    expect(find(coopStep(s, [top(), base()], lvl()), 'step')).toBeDefined();
  });

  it('S2-4: sem degrau aéreo — base no ar não serve de degrau; no chão, sim', () => {
    const s = createCoopState('normal');
    const air = () => [top(), base({ grounded: false })] as [CoopPlayerView, CoopPlayerView];
    expect(find(run(s, STEP_LOCK + 5, air), 'step')).toBeUndefined();
    expect(find(coopStep(s, air(), lvl()), 'step')).toBeUndefined();
    expect(find(coopStep(s, [top(), base()], lvl()), 'step')).toEqual({ k: 'step', top: 0, base: 1, vy: -638, pushVy: 0 });
  });

  it('o degrau nunca vale com parceiro caído', () => {
    const s = createCoopState('normal');
    expect(find(coopStep(s, [top(), base({ alive: false })], lvl()), 'step')).toBeUndefined();
  });
});

// ---------- 5. câmera ----------

describe('coop: câmera da dupla', () => {
  it('avança na hora quando os dois chegam à borda', () => {
    const s = createCoopState('normal');
    const ev = coopStep(s, [pico(), bolota()], lvl({ edgeReached: [true, true], screenIdx: 1 }));
    expect(find(ev, 'camAdvance')).toEqual({ k: 'camAdvance', left: 2560 });
  });

  it('um só chegou: puxa o atrasado em 240 f', () => {
    const s = createCoopState('normal');
    const l = () => lvl({ edgeReached: [false, true] });
    const first = coopStep(s, [pico(), bolota()], l());
    expect(find(first, 'camWait')).toMatchObject({ waitFor: 0 });
    const mid = run(s, PULL_F - 2, () => [pico(), bolota()], l);
    expect(find(mid, 'camPull')).toBeUndefined();
    const last = coopStep(s, [pico(), bolota()], l());
    expect(kinds(last)).toEqual(['camPull', 'camAdvance']);
    expect(s.stats.pulls).toEqual([1, 0]);
  });

  it('se o adiantado sai da borda, a espera zera', () => {
    const s = createCoopState('normal');
    run(s, 100, () => [pico(), bolota()], () => lvl({ edgeReached: [true, false] }));
    expect(s.cam.waitFor).toBe(1);
    coopStep(s, [pico(), bolota()], lvl());
    expect(s.cam.waitFor).toBeUndefined();
    expect(s.cam.pull).toBe(0);
  });

  it('carência de 60 f, uma vez, para o atrasado que está lutando', () => {
    const s = createCoopState('normal');
    const l = () => lvl({ edgeReached: [true, false] });
    const ev = run(s, PULL_F + CAM_GRACE + 10, () => [pico(), bolota({ hurtAgo: 5 })], l);
    const pullAt = ev.findIndex((e) => e.k === 'camPull');
    expect(pullAt).toBeGreaterThan(-1);
    // conta os quadros até o puxão
    const s2 = createCoopState('normal');
    let f = 0;
    while (f < 1000 && !find(coopStep(s2, [pico(), bolota({ hurtAgo: 5 })], l()), 'camPull')) f++;
    expect(f + 1).toBe(PULL_F + CAM_GRACE);
  });

  it('o balão do atrasado é puxado junto, mantendo left e revive', () => {
    const s = createCoopState('normal');
    coopDeath(s, 0, { x: 100, y: 500 }, true, []);
    const ev = run(s, PULL_F, () => [pico({ alive: false }), bolota({ x: 1250 })], () => lvl({ edgeReached: [false, true] }));
    expect(find(ev, 'camPull')).toEqual({ k: 'camPull', who: 0 });
    expect(s.balloons[0]!.x).toBe(1250 - 32);
    expect(s.balloons[0]!.left).toBe(BAL.normal[0] - PULL_F);
  });

  it('último cenário: não avança (a borda é a meta)', () => {
    const s = createCoopState('normal');
    expect(find(coopStep(s, [pico(), bolota()], lvl({ screens: 4, screenIdx: 3, edgeReached: [true, true] })), 'camAdvance')).toBeUndefined();
  });
});

// ---------- 6. chefe ----------

describe('coop: Troll do Vau', () => {
  const bv = (o: Partial<BossView> = {}): BossView => ({ x: 640, top: 400, hitsBy: [0, 0], busy: false, ...o });

  it('golpe de frente = 0, de costas = base, de cima = base, atordoado de costas = ×2', () => {
    const b = createBossCoop('normal'); // facing −1: frente é a esquerda
    expect(bossDamage(b, bv(), { x: 600, y: 500, vy: 0 }, 1)).toBe(0);
    expect(bossDamage(b, bv(), { x: 700, y: 500, vy: 0 }, 1)).toBe(1);
    expect(bossDamage(b, bv(), { x: 600, y: 390, vy: 100 }, 1)).toBe(1);
    b.stun = 10;
    expect(bossDamage(b, bv(), { x: 700, y: 500, vy: 0 }, 1)).toBe(2);
    expect(bossDamage(b, bv(), { x: 600, y: 500, vy: 0 }, 1)).toBe(0);
    expect(bossDamage(createBossCoop('normal'), bv(), { x: 700, y: 500, vy: 0 }, 9)).toBe(3); // teto por golpe
  });

  it('aparar: ATAQUE dentro da janela atordoa por 120 f; fora, leva o golpe', () => {
    const b = createBossCoop('normal');
    const ev: CoopEvent[] = [];
    const v = (attack: boolean, prev: boolean) => [pico({ x: 560, input: { attack }, inputPrev: { attack: prev, reserve: false, jump: false } }), bolota({ x: 760 })] as [CoopPlayerView, CoopPlayerView];
    stepBossCoop(b, v(true, false), bv(), ev);
    for (let i = 0; i < 10; i++) stepBossCoop(b, v(true, true), bv(), ev);
    expect(bossImpact(b, 0, 'normal', ev)).toBe('parry');
    expect(b.stun).toBe(STUN);
    expect(find(ev, 'bossParry')).toEqual({ k: 'bossParry', by: 0 });
    const b2 = createBossCoop('normal');
    stepBossCoop(b2, v(true, false), bv(), []);
    for (let i = 0; i < 11; i++) stepBossCoop(b2, v(true, true), bv(), []);
    expect(bossImpact(b2, 0, 'normal', [])).toBe('hit');
    expect(bossImpact(b2, 0, 'easy', [])).toBe('parry'); // janela maior no Fácil
  });

  // R3-03: apertar sem parar não apara (filtro de 18 passos, como o contra da história).
  const tapper = (taps: Set<number>) => (f: number) =>
    [pico({ x: 560, input: { attack: taps.has(f) }, inputPrev: { attack: taps.has(f - 1), reserve: false, jump: false } }), bolota({ x: 760 })] as [CoopPlayerView, CoopPlayerView];

  it('toques a cada 6 passos durante 600 passos: nenhuma aparada', () => {
    for (const diff of ['easy', 'normal', 'hard'] as const) {
      const b = createBossCoop(diff);
      const taps = new Set<number>();
      for (let f = 0; f < 600; f += 6) taps.add(f);
      const v = tapper(taps);
      let parries = 0;
      for (let f = 0; f < 600; f++) {
        stepBossCoop(b, v(f), bv(), []);
        if (f > 20 && bossImpact(b, 0, diff, []) === 'parry') parries++;
        b.stun = 0;
      }
      expect(parries).toBe(0);
    }
  });

  it('toque isolado 5 passos antes do impacto apara nas 3 dificuldades', () => {
    for (const diff of ['easy', 'normal', 'hard'] as const) {
      const b = createBossCoop(diff);
      const v = tapper(new Set([100]));
      for (let f = 0; f <= 105; f++) stepBossCoop(b, v(f), bv(), []);
      expect(b.attackAgo[0]).toBeLessThanOrEqual(PARRY[diff]);
      expect(bossImpact(b, 0, diff, [])).toBe('parry');
    }
  });

  it('toque que não aparou trava (C20): o próximo só apara depois de janela + PARRY_LOCK passos; pausa curta: não', () => {
    const open = PARRY.normal + 1 + PARRY_LOCK; // 35: a janela fecha no passo 11 e a trava recusa 12..35
    for (const [gap, want] of [[open + 1, 'parry'], [open, 'hit'], [PARRY_GAP + 1, 'hit'], [PARRY_GAP, 'hit'], [6, 'hit']] as const) {
      const b = createBossCoop('normal');
      const v = tapper(new Set([100, 100 + gap]));
      for (let f = 0; f <= 100 + gap + 5; f++) stepBossCoop(b, v(f), bv(), []);
      expect(bossImpact(b, 0, 'normal', [])).toBe(want);
    }
  });

  it('C20: toque que aparou não trava — toque, aparada, pausa de 19 passos e toque: apara de novo', () => {
    const b = createBossCoop('normal');
    const v = tapper(new Set([100, 119]));
    for (let f = 0; f <= 105; f++) stepBossCoop(b, v(f), bv(), []);
    expect(bossImpact(b, 0, 'normal', [])).toBe('parry');
    for (let f = 106; f <= 124; f++) stepBossCoop(b, v(f), bv(), []);
    expect(bossImpact(b, 0, 'normal', [])).toBe('parry');
  });

  it('C20: bater a cada 19 passos sem olhar o aviso deixa a janela aberta ≤ 30% do tempo (era 58% no Padrão)', () => {
    const share: Record<string, number> = {};
    for (const diff of ['easy', 'normal', 'hard'] as const) {
      const b = createBossCoop(diff);
      const taps = new Set<number>();
      for (let f = 0; f < 1140; f += 19) taps.add(f);
      const v = tapper(taps);
      let openF = 0;
      for (let f = 0; f < 1140; f++) {
        stepBossCoop(b, v(f), bv(), [], diff);
        if (b.attackAgo[0] <= PARRY[diff]) openF++;
      }
      share[diff] = openF / 1140;
    }
    expect(share.normal).toBeLessThanOrEqual(0.3);
    expect(share.easy).toBeLessThanOrEqual(0.3);
    expect(share.hard).toBeLessThanOrEqual(0.3);
  });

  it('parryLock entra na cópia e no resumo; coopStep passa a dificuldade', () => {
    const s = createCoopState('normal', { boss: true });
    const h = hashCoop(s);
    const c = cloneCoop(s);
    c.boss!.parryLock[0] = 5;
    expect(s.boss!.parryLock[0]).toBe(0);
    expect(hashCoop(c)).not.toBe(h);
  });

  it('lastEdge entra na cópia e no resumo', () => {
    const s = createCoopState('normal', { boss: true });
    const h = hashCoop(s);
    const c = cloneCoop(s);
    c.boss!.lastEdge[1] = 3;
    expect(s.boss!.lastEdge[1]).not.toBe(3);
    expect(hashCoop(c)).not.toBe(h);
  });

  it('troca de alvo por ameaça respeita TURN_LOCK e a virada leva 18 f', () => {
    const b = createBossCoop('normal');
    b.sinceTurn = 0;
    // Bolota atrás (direita), batendo muito; Pico longe na frente.
    const v = () => [pico({ x: 100 }), bolota({ x: 760 })] as [CoopPlayerView, CoopPlayerView];
    const ev: CoopEvent[] = [];
    let turnedAt = -1;
    for (let f = 1; f <= 200 && turnedAt < 0; f++) {
      const n = ev.length;
      stepBossCoop(b, v(), bv({ hitsBy: [0, 1] }), ev);
      if (ev.slice(n).some((e) => e.k === 'bossTurn')) turnedAt = f;
    }
    expect(turnedAt).toBe(TURN_LOCK);
    expect(b.target).toBe(1);
    expect(b.facing).toBe(-1);
    for (let i = 0; i < TURN_ANIM; i++) stepBossCoop(b, v(), bv(), []);
    expect(b.facing).toBe(1);
  });

  it('durante a virada o golpe pega de qualquer lado', () => {
    const b = createBossCoop('normal');
    b.turning = 5;
    expect(bossDamage(b, bv(), { x: 600, y: 500, vy: 0 }, 1)).toBe(1);
  });

  it('não vira no meio de um padrão (busy) nem atordoado', () => {
    const b = createBossCoop('normal');
    const v = () => [pico({ x: 100 }), bolota({ x: 760 })] as [CoopPlayerView, CoopPlayerView];
    for (let f = 0; f < 200; f++) stepBossCoop(b, v(), bv({ hitsBy: [0, 1], busy: true }), []);
    expect(b.turning).toBe(0);
    expect(b.target).toBe(0);
    b.stun = 50;
    for (let f = 0; f < 49; f++) stepBossCoop(b, v(), bv({ hitsBy: [0, 1] }), []);
    expect(b.turning).toBe(0);
  });

  it('as 3 partes da barra', () => {
    const b = createBossCoop('normal');
    expect(bossStage(b)).toBe(0);
    b.hp = 24;
    expect(bossStage(b)).toBe(1);
    b.hp = 12;
    expect(bossStage(b)).toBe(2);
  });

  it('coopStep só roda o chefe quando o estado e o retrato existem', () => {
    const s = createCoopState('normal', { boss: true });
    coopStep(s, [pico(), bolota()], lvl({ boss: bv({ hitsBy: [1, 0] }) }));
    expect(s.boss!.threat[0]).toBe(3);
    const s2 = createCoopState('normal');
    expect(() => coopStep(s2, [pico(), bolota()], lvl({ boss: bv() }))).not.toThrow();
  });
});

describe('coop: utilidades', () => {
  it('center usa os pés e a altura da caixa', () => {
    expect(center(pico({ x: 10, feet: 100, bodyH: 40 }))).toEqual({ x: 10, y: 80 });
  });
});

// ---------- casulo (coop_3 c2) ----------

describe('casulo', () => {
  const view = (o: Partial<CocoonView> = {}): CocoonView => ({ wallX: 832, top: 400, lit: false, lever: false, cut: [false, false], climb: [false, false], passClimb: false, away: [false, false], ...o });
  const L = (o: Partial<CocoonView> = {}, l: Partial<CoopLevelView> = {}) => lvl({ cocoon: view(o), ...l });
  /** Pico (P1) em cima do paredão, Bolota (P2) no fundo. */
  const sep = (a: PvOpts = {}, b: PvOpts = {}): [CoopPlayerView, CoopPlayerView] => [pico({ x: 900, feet: 400, ...a }), bolota({ x: 300, feet: 624, ...b })];
  const preso = () => {
    const s = createCoopState('normal');
    const ev = run(s, COCOON_APART + COCOON_WARN, () => sep(), () => L());
    expect(kinds(ev)).toEqual(['cocoonWarn', 'cocoonHold']);
    return s;
  };
  const why = (ev: CoopEvent[]) => find(ev, 'cocoonFree')?.why;

  it('separou: avisa em COCOON_APART e prende COCOON_WARN depois', () => {
    const s = createCoopState('normal');
    expect(run(s, COCOON_APART - 1, () => sep(), () => L())).toEqual([]);
    expect(kinds(run(s, 1, () => sep(), () => L()))).toEqual(['cocoonWarn']);
    expect(run(s, COCOON_WARN - 1, () => sep(), () => L())).toEqual([]);
    expect(run(s, 1, () => sep(), () => L())).toEqual([{ k: 'cocoonHold', who: 1, x: 300, floor: 624 }]);
  });

  it('solta pela alavanca, pelo golpe (depois do mínimo) e por um passe que chega ao preso', () => {
    expect(why(coopStep(preso(), sep(), L({ lever: true, lit: true })))).toBe('lever');
    const s = preso();
    expect(run(s, COCOON_CUT_MIN - 1, () => sep(), () => L({ cut: [true, false] }))).toEqual([]);
    expect(why(coopStep(s, sep(), L({ cut: [true, false] })))).toBe('cut');
    const q = preso();
    coopStep(q, sep({ x: 500, form: 'spider', input: { reserve: true } }), L());
    expect(why(run(q, 80, () => sep({ x: 500 }), () => L()))).toBe('pass');
  });

  it('nunca trava: tempo, morte do parceiro, parceiro na borda de saída, cenário que mudou', () => {
    const s = preso();
    expect(run(s, COCOON_HOLD - 1, () => sep(), () => L())).toEqual([]);
    expect(why(coopStep(s, sep(), L()))).toBe('time');
    expect(why(coopStep(preso(), sep({ alive: false }), L({}, { died: [{ x: 900, y: 400 }, undefined] })))).toBe('mateDown');
    const b = preso();
    expect(run(b, COCOON_AWAY - 1, () => sep(), () => L({ away: [true, false] }))).toEqual([]);
    expect(why(coopStep(b, sep(), L({ away: [true, false] })))).toBe('mateAway');
    expect(why(coopStep(preso(), sep(), lvl()))).toBe('mateAway');
  });

  it('uma vez por tentativa; alavanca já golpeada: não cai', () => {
    const s = preso();
    coopStep(s, sep(), L({ lever: true }));
    expect(run(s, 1000, () => sep(), () => L())).toEqual([]);
    expect(run(createCoopState('normal'), 1000, () => sep(), () => L({ lit: true }))).toEqual([]);
  });

  it('aviso desiste se o parceiro desce, se quem ficou sobe ou se a aranha vai para ele, e pode voltar depois', () => {
    for (const [v, c] of [
      [sep({ x: 700, feet: 624 }), {}],
      [sep({}, { x: 900, feet: 400 }), {}],
      [sep(), { passClimb: true }],
      [sep(), { climb: [false, true] as [boolean, boolean] }],
    ] as Array<[[CoopPlayerView, CoopPlayerView], Partial<CocoonView>]>) {
      const s = createCoopState('normal');
      run(s, COCOON_APART + 10, () => sep(), () => L());
      expect(s.cocoon.phase).toBe('warn');
      expect(kinds(coopStep(s, v, L(c)))).toEqual(['cocoonCancel']);
      expect(kinds(run(s, COCOON_APART + COCOON_WARN, () => sep(), () => L()))).toEqual(['cocoonWarn', 'cocoonHold']);
    }
  });

  it('no ar (pulo, escada) não prende: espera o pé no chão', () => {
    const s = createCoopState('normal');
    run(s, COCOON_APART, () => sep(), () => L());
    expect(run(s, COCOON_WARN + 30, () => sep({}, { grounded: false, feet: 560 }), () => L())).toEqual([]);
    expect(kinds(coopStep(s, sep({}, { x: 340 }), L()))).toEqual(['cocoonHold']);
    expect(s.cocoon.x).toBe(340);
  });

  it('caminho da aranha (C2): quem subiu com ela tem COCOON_GRACE para passar; passe perdido devolve o prazo', () => {
    const s = createCoopState('normal');
    const climb: [boolean, boolean] = [true, false];
    expect(run(s, COCOON_GRACE - 1, () => sep({ form: 'spider' }), () => L({ climb }))).toEqual([]);
    expect(kinds(coopStep(s, sep({ form: 'spider' }), L({ climb })))).toEqual(['cocoonWarn']);
    const q = createCoopState('normal');
    coopStep(q, sep({ form: 'spider', input: { reserve: true } }), L({ passClimb: true }));
    const ev = run(q, 200, () => sep({}, { x: -900 }), () => L({ passClimb: !!q.pass }));
    expect(kinds(ev)).toContain('passDrop');
    expect(q.cocoon.phase).toBe('idle');
    expect(kinds(run(q, COCOON_GRACE, () => sep(), () => L()))).toContain('cocoonWarn');
  });

  it('clone e hash: o casulo é copiado e entra no resumo; duas simulações iguais', () => {
    const a = preso();
    const b = cloneCoop(a);
    expect(hashCoop(b)).toBe(hashCoop(a));
    b.cocoon.left--;
    expect(hashCoop(b)).not.toBe(hashCoop(a));
    expect(a.cocoon.left).toBe(COCOON_HOLD);
    const [x, y] = [createCoopState('normal'), createCoopState('normal')];
    for (let f = 0; f < 1100; f++) {
      const v = () => sep({}, { x: 300 + (f % 50) });
      coopStep(x, v(), L());
      coopStep(y, v(), L());
      expect(hashCoop(y)).toBe(hashCoop(x));
    }
    expect(x.cocoon.phase).toBe('done');
  });
});
