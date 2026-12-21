import { beforeEach, describe, expect, it } from 'vitest';
import { TRAIL_KEY, TRAIL_MAX_DEATHS, TRAIL_MAX_PTS, TRAIL_MAX_RUNS, clearTrail, lastTrail, saneTrail, trailArm, trailArmed, trailBegin, trailDeath, trailDisarm, trailEnd, trailGrid, trailKey, trailSample } from './trail';
import { FLOOR_Y, TILE } from '../config';

const ses = new Map<string, string>();
(globalThis as unknown as { window: Record<string, unknown> }).window = {
  ...((globalThis as unknown as { window?: Record<string, unknown> }).window ?? {}),
  sessionStorage: {
    getItem: (k: string) => ses.get(k) ?? null,
    setItem: (k: string, v: string) => void ses.set(k, v),
    removeItem: (k: string) => void ses.delete(k),
  },
};

describe('rastro do último teste', () => {
  beforeEach(() => {
    clearTrail();
    ses.clear();
  });

  it('armar, gravar com intervalo e distância, morrer (traço novo), reiniciar e acabar', () => {
    const k = trailKey('maker', 'mk1');
    expect(k).toBe('maker:mk1');
    expect(trailKey('shore1')).toBe('shore1');
    trailBegin(k); // sem armar: nada
    trailSample(1, 1, 0);
    expect(lastTrail(k)).toBeNull();
    trailArm(k);
    expect(trailArmed()).toBe(k);
    trailBegin('outra'); // chave errada: nada
    trailBegin(k);
    trailSample(10.4, 400, 0);
    trailSample(50, 400, 50); // cedo demais
    trailSample(12, 401, 200); // perto demais
    trailSample(80, 390, 300);
    trailDeath(200, 600);
    trailSample(64, 400, 400); // reapareceu no ponto de controle: traço novo
    trailSample(120, 400, 600);
    trailBegin(k); // reiniciou a fase
    trailSample(64, 400, 0);
    trailSample(300, 400, 200);
    trailEnd('fail');
    trailSample(900, 400, 5000); // depois do fim: nada
    trailDisarm();
    trailSample(950, 400, 9000); // desarmado: nada
    expect(trailArmed()).toBeNull();
    const t = lastTrail(k)!;
    expect(t.runs).toEqual([[10, 400, 80, 390, 200, 600], [64, 400, 120, 400], [64, 400, 300, 400]]);
    expect(t.deaths).toEqual([200, 600]);
    expect(t.end).toBe('fail');
    expect(lastTrail('outra')).toBeNull();
    // Sobrevive a recarregar a aba (lê do sessionStorage).
    expect(saneTrail(JSON.parse(ses.get(TRAIL_KEY)!))).toMatchObject({ key: k, deaths: [200, 600], end: 'fail' });
  });

  it('cheio: pontos e traços com teto (o último ponto fica); mortes com teto', () => {
    trailArm('x');
    trailBegin('x');
    for (let i = 0; i <= TRAIL_MAX_PTS + 5; i++) trailSample(i * 20, 400, i * 100);
    const t = lastTrail('x')!;
    expect(t.runs.reduce((n, r) => n + r.length / 2, 0)).toBeLessThanOrEqual(TRAIL_MAX_PTS);
    expect(t.runs[t.runs.length - 1].slice(-2)).toEqual([(TRAIL_MAX_PTS + 5) * 20, 400]);
    trailArm('y');
    for (let i = 0; i < TRAIL_MAX_DEATHS + 10; i++) {
      trailSample(i * 50 + 1, 300, i * 1000);
      trailDeath(i * 50, 400);
    }
    const y = lastTrail('y')!;
    expect(y.deaths.length / 2).toBe(TRAIL_MAX_DEATHS);
    expect(y.runs.length).toBeLessThanOrEqual(TRAIL_MAX_RUNS);
  });

  it('lixo no sessionStorage vira nada ou só o que presta', () => {
    expect(saneTrail(null)).toBeNull();
    expect(saneTrail({ key: 7 })).toBeNull();
    expect(saneTrail({ key: 'a', runs: [[1, 2, 'x', 4, 5, NaN, 7, 8, 9], 'não', []], deaths: 'muitas', end: 'talvez' })).toEqual({ key: 'a', runs: [[1, 2, 7, 8]], deaths: [], end: null });
    expect(saneTrail({ key: 'a', runs: [[1e9, -1e9]] })?.runs).toEqual([[60000, -60000]]);
    ses.set(TRAIL_KEY, 'quebrado');
    expect(lastTrail('a')).toBeNull();
  });

  it('converte para a grade do editor', () => {
    expect(trailGrid(3 * TILE, FLOOR_Y - 2 * TILE)).toEqual({ g: 3, h: 2 });
  });

  it('pés no chão de cada altura caem na mesma altura da grade do editor', () => {
    for (const h of [-1, 0, 1, 3, 6]) expect(trailGrid(5 * TILE + 10, FLOOR_Y - h * TILE).h).toBe(h);
    // rastro guardado sem "end" (aba fechada no meio) vale, com end null
    expect(saneTrail({ key: 'maker:mkabc', runs: [[0, FLOOR_Y, 20, FLOOR_Y]], deaths: [] })).toMatchObject({ end: null, runs: [[0, FLOOR_Y, 20, FLOOR_Y]] });
  });
});
