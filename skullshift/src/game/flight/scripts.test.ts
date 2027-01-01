import { describe, expect, it, vi } from 'vitest';
import '../../test/setup-node';
import { GATE_ROWS, SCRIPTS, diveAt, gunOf, members, pace, stopAt, troopHp, waveAt, waveHp } from './scripts';
import type { Foe, FlightSquad as Squad } from './waves';
import { SCROLL, type FlightWorld } from './world';
vi.mock('phaser', async () => await import('../../test/phaser-stub'));
const { FlightSquad } = await import('./waves');

const IDS = ['plane', 'skyroute', 'stormflight', 'duskflight', 'flight'];
const WIDTH = (id: string) => (id === 'flight' ? 6 : 5) * 1280;
const PACTS = ['bat', 'bee'] as const;
const HALVES = [640, 335];
const dur = (id: string) => (WIDTH(id) - 1280) / SCROLL;

/** Mundo de mentira: rola a câmera e deixa a tropa andar. */
function fly(id: string, pact: 'bat' | 'bee', half: number, each?: (w: ReturnType<typeof world>, sq: Squad, t: number) => void, secs = 70) {
  const w = world(id, pact, half);
  const sq = new FlightSquad(w as unknown as FlightWorld, WIDTH(id));
  const dt = 1 / 60;
  let ended = Infinity;
  for (let t = 0; t < secs; t += dt) {
    w.cam = Math.min(WIDTH(id) - half, w.cam + SCROLL * dt);
    w.scene.time.now = t * 1000;
    sq.update(t * 1000, dt);
    each?.(w, sq, t);
    sq.foes = sq.foes.filter((f) => f.hp > 0);
    if (w.cam >= WIDTH(id) - half && !sq.waves.length && !sq.foes.length) {
      ended = t;
      break;
    }
  }
  return { w, sq, ended };
}
function sprite(x: number, y: number, key: string) {
  const o: Record<string, unknown> = { x, y, active: true, texture: { key } };
  o.setPosition = (a: number, b: number) => ((o.x = a), (o.y = b), o);
  for (const k of ['setScale', 'setFlipX', 'setDepth', 'play', 'setTint', 'clearTint', 'setRotation', 'setVisible', 'setTexture', 'once', 'destroy']) o[k] = () => o;
  return o;
}
function world(level: string, pact: 'bat' | 'bee', half: number) {
  const shots: number[] = [];
  const texts: string[] = [];
  return {
    level, pact, enemy: pact === 'bat' ? 'bee' : 'bat', hard: pact === 'bee', ember: level === 'plane', halfView: half, top: 70, bottom: 560,
    cam: half, done: false, playerAlive: true, playerY: 315, shots: [], fired: shots, texts,
    get left() { return this.cam - half; },
    get right() { return this.cam + half; },
    get playerX() { return this.left + 220; },
    scene: { time: { now: 0 }, add: { sprite, image: sprite }, textures: { exists: (k: string) => k === 'sonic_wave' }, anims: { exists: () => false } },
    enemyShot: (x: number) => void shots.push(x),
    popText: (_x: number, _y: number, s: string) => void texts.push(s),
  };
}

describe('roteiros do voo', () => {
  it.each(IDS)('%s: tempos em ordem, depois do respiro e dentro da rolagem', (id) => {
    const ts = SCRIPTS[id].map((v) => v.t);
    expect(ts).toEqual([...ts].sort((a, b) => a - b));
    expect(ts[0]).toBeGreaterThanOrEqual(5);
    for (const half of HALVES)
      for (const v of SCRIPTS[id]) {
        const last = Math.max(...members(v, 'bee', half).map((m) => m.delay));
        const at = waveAt(v.t, WIDTH(id), half);
        expect(at).toBeGreaterThan(2 * half);
        expect(at + last * SCROLL).toBeLessThan(WIDTH(id));
      }
  });

  it.each(IDS)('%s: vida total cabe no ferrão (2,5 por segundo)', (id) => {
    const hp = SCRIPTS[id].reduce((s, v) => s + waveHp(v, 'bee'), 0);
    expect(hp).toBeLessThanOrEqual(id === 'flight' ? 90 : 75);
    // Nenhum trecho de 10 s passa muito da conta.
    for (const { t } of SCRIPTS[id]) {
      const part = SCRIPTS[id].filter((v) => v.t >= t && v.t < t + 10).reduce((s, v) => s + waveHp(v, 'bee'), 0);
      expect(part, `${id} em ${t}s`).toBeLessThanOrEqual(34);
    }
  });

  it('na rota da abelha um ferrão derruba o voador; na do morcego o grito também', () => {
    expect(troopHp('V', 'bee', 'flight')).toBe(1);
    expect(troopHp('V', 'bat', 'flight')).toBeLessThanOrEqual(2);
    expect(troopHp('V', 'bat', 'plane')).toBe(1);
  });

  it('a abelha enfrenta mais gente que o morcego', () => {
    const sum = (id: string, k: 0 | 1) => SCRIPTS[id].reduce((s, v) => s + v.n[k], 0);
    for (const id of IDS) expect(sum(id, 1)).toBeGreaterThan(sum(id, 0));
  });

  it('fases sem chefe têm esquadrão final com capitão', () => {
    for (const id of ['skyroute', 'stormflight', 'duskflight']) {
      const end = SCRIPTS[id].filter((v) => v.t >= 22.5);
      expect(end.length).toBeGreaterThanOrEqual(2);
      expect(end.at(-1)!.host).toBe('C');
      expect(dur(id) - end.at(-1)!.t).toBeLessThan(8);
    }
  });

  it('todo portão deixa vão de pelo menos 160 px', () => {
    for (const id of IDS)
      for (const v of SCRIPTS[id].filter((o) => o.f === 'portao')) {
        const ys = members(v, 'bee', 335).map((m) => m.y);
        expect(ys).toHaveLength(GATE_ROWS.length - 2);
        expect(v.n).toEqual([ys.length, ys.length]);
        const up = Math.max(...ys.filter((y) => y < v.y));
        const dn = Math.min(...ys.filter((y) => y > v.y));
        // Contato: raio 28 - 6 da tropa + 16 do jogador.
        expect(dn - up - 2 * 38).toBeGreaterThanOrEqual(160);
      }
  });

  it('atiradores param e o mergulho avisa dentro da tela, também em pé', () => {
    for (const h of HALVES) {
      expect(stopAt(h)).toBeLessThan(2 * h - 280);
      expect(diveAt(h)).toBeLessThan(2 * h - 280);
    }
  });
});

describe('tropa em voo', () => {
  for (const id of IDS)
    for (const pact of PACTS)
      for (const half of HALVES)
        it(`${id} ${pact} ${half * 2} px: sem tocar em nada, a fase termina`, () => {
          let most = 0;
          const { w, ended } = fly(id, pact, half, (_w, sq) => {
            most = Math.max(most, sq.foes.length);
            for (const f of sq.foes) expect(Number.isFinite(f.sprite.x + f.sprite.y)).toBe(true);
          });
          // Ninguém fica na borda para sempre: tudo acaba até 14 s depois da rolagem.
          expect(ended).toBeLessThan((WIDTH(id) - 2 * half) / SCROLL + 14);
          expect(most).toBeLessThanOrEqual(22);
          expect(w.fired.length).toBeGreaterThan(0);
          expect(w.texts).not.toContain('ESQUADRÃO!');
        });

  it('o atirador faz 3 salvas e sai', () => {
    const { w } = fly('plane', 'bat', 640);
    expect(w.fired).toHaveLength(9);
  });

  it('ninguém é acertado antes de aparecer', () => {
    for (const id of IDS)
      fly(id, 'bat', 335, (w, sq) => {
        for (const f of sq.foes) if (f.sprite.x > w.right) expect(f.r).toBeLessThan(0);
      });
  });

  it('formação inteira derrubada rende uma recompensa só', () => {
    let got = 0;
    const kill = (f: Foe) => (f.hp = 0);
    fly('skyroute', 'bat', 640, (w, sq, t) => {
      sq.onSquad = () => got++;
      if (t < 10.7) for (const f of sq.foes) if (f.sprite.x < w.right - 200) kill(f);
    }, 11);
    expect(got).toBe(2);
  });

  it('na abelha, três quartos da formação já rendem a recompensa; no morcego, só ela inteira', () => {
    for (const [pact, want] of [['bee', 1], ['bat', 0]] as const) {
      let got = 0;
      const w = world('skyroute', pact, 640);
      const sq = new FlightSquad(w as unknown as FlightWorld, WIDTH('skyroute'));
      sq.onSquad = () => got++;
      sq.waves = sq.waves.slice(2, 3); // a lança de 5
      sq.waves[0].at = 0;
      let down = 0;
      for (let i = 0; i < 60 * 8; i++) {
        sq.update(i * 16, 1 / 60);
        for (const f of sq.foes) if (f.hp > 0 && f.sprite.x < w.right - 100 && down < 4) (down++, (f.hp = 0));
        sq.foes = sq.foes.filter((f) => f.hp > 0);
      }
      expect(down).toBe(4);
      expect(got).toBe(want);
    }
  });

  it('em pé a tropa dá tempo de leitura parecido com o da tela deitada', () => {
    expect(pace(640)).toBe(1);
    expect(pace(335)).toBeCloseTo(0.6);
    const v = SCRIPTS.duskflight[0];
    const secs = (half: number) => (2 * half + 60 - Math.min(220, half * 0.36)) / -members(v, 'bat', half)[0].vx;
    expect(secs(335)).toBeGreaterThan(secs(640) * 0.7);
  });

  it('todo atirador avisa por 450 ms ou mais, e fora do 1º voo atira em leque nos dois pactos', () => {
    for (const pact of PACTS)
      for (const who of ['A', 'C'] as const) {
        expect(gunOf(who, pact, 'flight')!.warn).toBeGreaterThanOrEqual(0.45);
        expect(gunOf(who, pact, 'flight')!.fan).toHaveLength(3);
      }
    expect(gunOf('A', 'bat', 'plane')!.fan).toEqual([0]);
  });

  it('a fase não acaba com gente ainda por entrar', () => {
    const w = world('skyroute', 'bat', 640);
    const sq = new FlightSquad(w as unknown as FlightWorld, WIDTH('skyroute'));
    sq.waves = [];
    sq.line('bat', 3, 300);
    sq.update(0, 1 / 60);
    expect(sq.foes).toHaveLength(1);
    expect(sq.waves.length).toBeGreaterThan(0);
    for (let i = 0; i < 60; i++) sq.update(0, 1 / 60);
    expect(sq.foes).toHaveLength(3);
    expect(sq.waves).toHaveLength(0);
  });
});
