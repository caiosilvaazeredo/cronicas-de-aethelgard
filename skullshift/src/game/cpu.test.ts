import { describe, expect, it } from 'vitest';
import { CpuController } from './cpu';

const fighter = (x: number, extra: Record<string, unknown> = {}) => ({ x, feet: 500, alive: true, onGround: true, state: 'idle', attackId: 0, faceTarget: null, def: { melee: { reach: 70 } }, ...extra });
const level = (gap?: [number, number]) => ({ groundY: (x: number) => (gap && x > gap[0] && x < gap[1] ? null : 500) });

function cpu(me: object, foe: object, opts: { goal?: number; gap?: [number, number]; item?: boolean } = {}) {
  return new CpuController({
    level: level(opts.gap) as never,
    self: () => me as never,
    foe: () => foe as never,
    goal: opts.goal ?? -1,
    itemNear: () => !!opts.item,
    dt: () => 1 / 60,
    rand: () => 0,
  });
}

describe('CPU do Versus', () => {
  it('sem ninguém no caminho, corre para o objetivo', () => {
    const it = cpu(fighter(1000), fighter(1500)).read();
    expect(it.move).toBe(-1);
    expect(it.sprint).toBe(true);
  });

  it('pula o buraco à frente', () => {
    const it = cpu(fighter(1000), fighter(3000), { gap: [900, 960] }).read();
    expect(it.jump).toBe(true);
  });

  it('com o outro no caminho e ao alcance, golpeia (depois da reação inicial)', () => {
    const c = cpu(fighter(1000), fighter(950));
    let hit = false;
    for (let k = 0; k < 60 && !hit; k++) hit = c.read().attack;
    expect(hit).toBe(true);
  });

  it('responde ao golpe do outro no tempo do contra', () => {
    const foe = fighter(940);
    const c = cpu(fighter(1000), foe);
    for (let k = 0; k < 60; k++) c.read(); // gasta o primeiro golpe
    foe.state = 'attack';
    foe.attackId = 7;
    let frames = 0;
    let atk = false;
    while (!atk && frames < 30) {
      atk = c.read().attack;
      frames++;
    }
    expect(atk).toBe(true);
    expect(frames).toBeGreaterThan(3); // não é instantâneo
  });

  it('pega o item ao alcance', () => {
    const it = cpu(fighter(1000), fighter(3000), { item: true }).read();
    expect(it.pick).toBe(true);
  });

  it('morto não faz nada', () => {
    const it = cpu(fighter(1000, { alive: false }), fighter(900)).read();
    expect(it.move).toBe(0);
  });

  it('degrau mais alto à frente: pula; chão plano ou mais baixo: não', () => {
    const at = (ground: (x: number) => number) =>
      new CpuController({ level: { groundY: ground } as never, self: () => fighter(1000) as never, foe: () => fighter(3000) as never, goal: -1, itemNear: () => false, dt: () => 1 / 60, rand: () => 0 }).read();
    expect(at((x) => (x < 960 ? 436 : 500)).jump).toBe(true); // degrau de 1 bloco
    expect(at(() => 500).jump).toBe(false);
    expect(at((x) => (x < 960 ? 600 : 500)).jump).toBe(false); // descida
  });

  it('o outro em outra altura (plataforma de cima) não é briga: segue para o objetivo', () => {
    const it = cpu(fighter(1000), fighter(950, { feet: 300 })).read();
    expect(it.move).toBe(-1);
    expect(it.attack).toBe(false);
    expect(it.sprint).toBe(true);
  });

  it('brigando, corre até o outro só quando está longe', () => {
    expect(cpu(fighter(1000), fighter(1300), { goal: 1 }).read().sprint).toBe(true);
    expect(cpu(fighter(1000), fighter(1150), { goal: 1 }).read().sprint).toBe(false);
  });

  it('colado no outro, às vezes para (dá chance ao contra)', () => {
    expect(cpu(fighter(1000), fighter(970)).read().move).toBe(0);
  });

  it('parado brigando não conta como preso: não sai pulando', () => {
    const c = cpu(fighter(1000), fighter(950));
    let jumped = false;
    for (let k = 0; k < 60; k++) jumped ||= c.read().jump;
    expect(jumped).toBe(false);
    // Sem briga, parado no mesmo lugar por um tempo: pula para sair.
    const free = cpu(fighter(1000), fighter(3000));
    let freed = false;
    for (let k = 0; k < 30; k++) freed ||= free.read().jump;
    expect(freed).toBe(true);
  });
});

describe('CPU que disputa a vez (V8)', () => {
  const mk = (me: object, foe: object, o: { leader?: number; goal?: number; skill?: 'easy' | 'normal' | 'hard'; rand?: () => number } = {}) =>
    new CpuController({
      level: level() as never,
      self: () => me as never,
      foe: () => foe as never,
      goal: o.goal ?? -1,
      itemNear: () => false,
      dt: () => 1 / 60,
      rand: o.rand ?? (() => 0.99),
      leader: o.leader === undefined ? undefined : () => o.leader!,
      skill: o.skill ?? 'normal',
    });

  it('sem a vez e com o outro a 400 px, vai atrás dele: move = sign(dx)', () => {
    // CPU é o jogador 2 (objetivo à esquerda); o jogador 1 tem a vez e está à direita, fugindo para lá.
    expect(mk(fighter(1000), fighter(1400), { leader: 0 }).read().move).toBe(1);
    expect(mk(fighter(1000), fighter(600), { leader: 0, goal: 1 }).read().move).toBe(1); // objetivo e outro do mesmo lado
    expect(mk(fighter(1000), fighter(600), { leader: 1, goal: 1 }).read().move).toBe(-1); // jogador 1, sem a vez (o 2 tem)
  });

  it('com a vez, corre para o objetivo mesmo com o outro atrás', () => {
    expect(mk(fighter(1000), fighter(1400), { leader: 1 }).read().move).toBe(-1);
  });

  it('sem o leader (como antes): corre para o objetivo', () => {
    expect(mk(fighter(1000), fighter(1400)).read().move).toBe(-1);
  });

  it('nível: no DIFÍCIL responde ao golpe mais vezes que no FÁCIL (mesmo sorteio)', () => {
    let seq = 0;
    const rnd = () => ((seq = (seq * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
    const counters = (skill: 'easy' | 'hard') => {
      seq = 7;
      const foe = fighter(940);
      const c = mk(fighter(1000), foe, { skill, rand: rnd });
      let n = 0;
      for (let k = 0; k < 400; k++) {
        if (k % 20 === 0) (foe.state = 'attack'), (foe.attackId = k);
        if (c.read().attack) n++;
      }
      return n;
    };
    expect(counters('hard')).toBeGreaterThan(counters('easy'));
  });

  it('a mesma sequência de sorteio dá as mesmas decisões', () => {
    const run = () => {
      let seq = 42;
      const rnd = () => ((seq = (seq * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
      const foe = fighter(950);
      const c = mk(fighter(1000), foe, { rand: rnd, leader: 0 });
      return Array.from({ length: 200 }, (_, k) => {
        if (k % 30 === 0) (foe.state = 'attack'), (foe.attackId = k);
        const it = c.read();
        return `${it.move}${+it.attack}${+it.jump}`;
      }).join();
    };
    expect(run()).toBe(run());
  });
});

describe('CPU que defende, agacha e atira (SOC-13)', () => {
  const seq = (...v: number[]) => { let k = 0; return () => v[Math.min(k++, v.length - 1)]; };
  const mk = (me: object, foe: object, rand: () => number, shots: Array<{ x: number; y: number; vx: number }> = []) =>
    new CpuController({ level: level() as never, self: () => me as never, foe: () => foe as never, goal: -1, itemNear: () => false, dt: () => 1 / 60, rand, shots: () => shots, skill: 'normal' });

  it('sem contra, às vezes levanta a guarda (agachada no golpe baixo)', () => {
    const foe = fighter(900, { state: 'attack', attackId: 3 });
    const it1 = mk(fighter(1000), foe, seq(0.9, 0)).read();
    expect([it1.guard, it1.crouch, it1.attack, it1.move]).toEqual([true, false, false, 0]);
    expect(mk(fighter(1000), { ...foe, crouching: true }, seq(0.9, 0)).read().crouch).toBe(true);
    expect(mk(fighter(1000), fighter(950, { state: 'attack', attackId: 3 }), seq(0.9, 0)).read().guard).toBe(false); // colado: a guarda quebraria
  });

  it('tiro na cabeça: agacha; no corpo: defende; decide uma vez por tiro', () => {
    const go = (y: number) => mk(fighter(1000), fighter(3000), seq(0), [{ x: 900, y, vx: 500 }]).read();
    expect(go(450).crouch).toBe(true);
    expect(go(475).guard).toBe(true);
    const c = mk(fighter(1000), fighter(3000), seq(0.99, 0), [{ x: 900, y: 450, vx: 500 }]);
    c.read();
    expect(c.read().crouch).toBe(false);
  });

  it('no alto do pulo contra uma parede de 2 blocos, ou caindo no vazio: segundo pulo', () => {
    const air = (ground: number | null, vy: number, jumps: number, land: number | null) =>
      new CpuController({ level: { groundY: () => ground, landingY: () => land } as never, self: () => fighter(1000, { onGround: false, feet: 400, jumps, body: { velocity: { y: vy } } }) as never, foe: () => fighter(3000) as never, goal: -1, itemNear: () => false, dt: () => 1 / 60, rand: () => 0.99 }).read().jump;
    expect(air(372, 0, 1, 500)).toBe(true);
    expect(air(372, -300, 1, 500)).toBe(false); // ainda subindo
    expect(air(372, 0, 2, 500)).toBe(false); // já gastou
    expect(air(null, 200, 1, null)).toBe(true);
    expect(air(500, 200, 1, 500)).toBe(false); // tem chão embaixo
  });

  it('forma que atira dispara de longe', () => {
    const c = mk(fighter(1000, { def: { projectile: {} } }), fighter(700), seq(0.99));
    let hit = false;
    for (let k = 0; k < 90 && !hit; k++) hit = c.read().attack;
    expect(hit).toBe(true);
  });
});
