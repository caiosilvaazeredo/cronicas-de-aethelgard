import { describe, expect, it } from 'vitest';
import { ReplayBuffer, type Snap } from './replay';

const snap = (t: number): Snap => ({ t, camX: t / 10, camY: 0, p: [] });

describe('replay do Versus', () => {
  it('guarda só os últimos segundos', () => {
    const r = new ReplayBuffer(1000);
    for (let t = 0; t <= 3000; t += 16) r.push(snap(t));
    expect(r.frames[0].t).toBeGreaterThanOrEqual(3000 - 1000 - 16);
    expect(r.frames[r.frames.length - 1].t).toBe(2992);
  });

  it('acha o quadro de um instante', () => {
    const r = new ReplayBuffer();
    for (let t = 0; t <= 1000; t += 100) r.push(snap(t));
    expect(r.at(450)?.t).toBe(400);
    expect(r.at(-5)?.t).toBe(0);
    expect(r.at(5000)?.t).toBe(1000);
  });

  it('câmera lenta no golpe decisivo; sem golpe no trecho, na chegada', () => {
    const r = new ReplayBuffer();
    for (let t = 0; t <= 4000; t += 16) r.push(snap(t));
    expect(r.slowAt()).toBe(4000 - 16 * 0 - 500 + (r.frames[r.frames.length - 1].t - 4000));
    r.lastKo = 2000;
    expect(r.slowAt()).toBe(2000);
    expect(r.speedAt(2100)).toBe(0.25);
    expect(r.speedAt(500)).toBe(1);
    r.lastKo = -9999; // golpe antigo, fora do trecho
    expect(r.speedAt(r.frames[r.frames.length - 1].t - 400)).toBe(0.25);
  });
});
