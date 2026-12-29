import { describe, expect, it } from 'vitest';
import { approach, batShotFrame, bitOf, flapRate, flashPoint, frameCount, hurtKick, kick, KICK, muzzlePoint, seatOf } from './riderpose';

describe('tiro do morcego', () => {
  it('nasce com a boca aberta e nunca usa a mordida (attack 3 a 6)', () => {
    expect(batShotFrame(0)).toEqual({ sheet: 'attack', i: 2 });
    for (let t = 0; t < 400; t++) {
      const f = batShotFrame(t);
      if (f?.sheet === 'attack') expect(f.i).toBeLessThan(3);
    }
  });
  it('fecha a boca antes do próximo tiro (190 ms) e devolve a asa depois', () => {
    expect(batShotFrame(189)?.sheet).toBe('idle');
    expect(batShotFrame(230)).toBeNull();
  });
});

describe('recuo', () => {
  it('é máximo no instante do tiro e some antes do próximo', () => {
    expect(kick('bat', 0)).toEqual({ x: -4, angle: 0 });
    expect(kick('bee', 0)).toEqual({ x: -3, angle: -14 });
    expect(kick('bat', 190)).toEqual({ x: 0, angle: 0 });
    expect(kick('bee', 260)).toEqual({ x: 0, angle: 0 });
  });
  it('sem tiro não mexe', () => {
    expect(kick('bee', -1)).toEqual({ x: 0, angle: 0 });
  });
});

describe('ponto do tiro', () => {
  it('gira com a inclinação e soma o balanço', () => {
    expect(muzzlePoint('bat', 0, 3)).toEqual({ x: 40, y: -3 });
    expect(muzzlePoint('bat', 12, 0).y).toBeGreaterThan(0);
  });
  it('o clarão, já com recuo e golpe, fica a menos de 12 px do tiro', () => {
    for (const pact of ['bat', 'bee'] as const) {
      const f = flashPoint(pact);
      const a = (KICK[pact].turn * Math.PI) / 180;
      const x = f.x * Math.cos(a) - f.y * Math.sin(a) - KICK[pact].recoil;
      const y = f.x * Math.sin(a) + f.y * Math.cos(a);
      const m = muzzlePoint(pact, 0, 0);
      expect(Math.hypot(x - m.x, y - m.y)).toBeLessThan(12);
    }
  });
});

describe('manobra e golpe', () => {
  it('sobe batendo forte; o morcego plana ao descer', () => {
    expect(flapRate('bat', 0, -1)).toBeGreaterThan(flapRate('bat', 0, 0));
    expect(flapRate('bat', 0, 1)).toBe(0);
    expect(flapRate('bee', 0, 1)).toBeGreaterThan(0);
  });
  it('o golpe recua na hora e volta ao lugar', () => {
    expect(hurtKick(0).x).toBeCloseTo(-10);
    expect(hurtKick(219).x).toBeCloseTo(0, 0);
    expect(hurtKick(220)).toEqual({ x: 0, angle: 0 });
  });
  it('a inclinação dá no mesmo em 30 ou 60 quadros por segundo', () => {
    const once = approach(0, 12, 1 / 30, 0.07);
    expect(approach(approach(0, 12, 1 / 60, 0.07), 12, 1 / 60, 0.07)).toBeCloseTo(once);
  });
});

it('todo quadro usado tem assento e ponta de rédea', () => {
  for (const [p, s] of [['bat', 'idle'], ['bat', 'attack'], ['bee', 'idle']] as const)
    for (let i = 0; i < frameCount(p, s); i++) {
      expect(seatOf(p, { sheet: s, i })).toHaveLength(2);
      expect(bitOf(p, { sheet: s, i })).toHaveLength(2);
    }
});
