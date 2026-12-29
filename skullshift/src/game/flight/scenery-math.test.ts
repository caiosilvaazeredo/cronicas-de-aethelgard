import { describe, expect, it } from 'vitest';
import { BOLTS, BOLT_FADE, BOLT_HALF, BOLT_HIT, BOLT_PAIR, BOLT_WARN, WINDS, WIND_W, boltPhase, boltXs, duskAt, mixColor, palaceX, sunY, windAt, windSeen, windowsLit } from './scenery-math';

/** Segundos de rolagem de um voo de 5 telas (deitado). */
const SECS = (6400 - 1280) / 150;

describe('tempestade', () => {
  it('avisa 1 s antes e só machuca por um instante', () => {
    expect(boltPhase(0)).toBe('warn');
    expect(boltPhase(999)).toBe('warn');
    expect(boltPhase(BOLT_WARN)).toBe('hit');
    expect(boltPhase(BOLT_WARN + BOLT_HIT)).toBe('fade');
    expect(boltPhase(BOLT_WARN + BOLT_HIT + BOLT_FADE)).toBe('off');
  });
  it('o clarão fica muito abaixo de 3 por segundo', () => {
    for (let i = 1; i < BOLTS.length; i++) expect((BOLTS[i].p - BOLTS[i - 1].p) * SECS).toBeGreaterThan(3);
  });
  it('o primeiro cai longe do jogador, deitado e em pé', () => {
    for (const [l, r] of [[0, 1280], [303, 977]]) for (const x of [l + 60, (l + r) / 2, r - 80]) {
      expect(Math.abs(boltXs('far', x, l, r)[0] - x)).toBeGreaterThan(150);
    }
  });
  it('o par deixa um vão seguro no meio e cabe na tela', () => {
    expect(BOLT_PAIR - 2 * (BOLT_HALF + 16)).toBeGreaterThan(150);
    for (const x of [303, 640, 977]) {
      const [a, b] = boltXs('pair', x, 303, 977);
      expect(b - a).toBe(BOLT_PAIR);
      expect(a).toBeGreaterThanOrEqual(303 + 50);
      expect(b).toBeLessThanOrEqual(977 - 50);
    }
  });
});

describe('entardecer', () => {
  it('mistura cores canal a canal', () => {
    expect(mixColor(0x000000, 0xffffff, 1)).toBe(0xffffff);
    expect(mixColor(0x102030, 0x304050, 0.5)).toBe(0x203040);
  });
  it('escurece sem salto e termina em noite', () => {
    for (let p = 0; p < 1; p += 0.01) expect(Math.abs(duskAt(p + 0.01).alpha - duskAt(p).alpha)).toBeLessThan(0.02);
    expect(duskAt(1).top).toBe(0x0b1030);
    expect(duskAt(2)).toEqual(duskAt(1));
  });
  it('o sol só desce e some antes do fim', () => {
    expect(sunY(0.5)).toBeGreaterThan(sunY(0.2));
    expect(sunY(0.9)).toBeGreaterThan(720 + 80);
  });
});

describe('rota do vento', () => {
  it('no máximo duas correntes na tela ao mesmo tempo', () => {
    for (let l = 0; l <= 6400 - 1280; l += 10) expect(WINDS.filter((c) => windSeen(c, l, l + 1280)).length).toBeLessThanOrEqual(2);
  });
  it('acha a corrente certa', () => {
    expect(windAt(999)).toBeUndefined();
    expect(windAt(1000)?.dir).toBe(-1);
    expect(windAt(4000 + WIND_W)?.dir).toBe(-1);
  });
});

describe('palácio', () => {
  it('entra fora da tela e para no centro', () => {
    for (const h of [640, 337]) {
      expect(palaceX(0.5, 640, h, 450) - 225).toBeGreaterThan(640 + h);
      expect(palaceX(1, 640, h, 450)).toBe(640);
    }
  });
  it('as janelas acendem uma a uma', () => {
    expect([0.6, 0.7, 0.8, 0.9, 1].map(windowsLit)).toEqual([0, 1, 2, 3, 4]);
  });
});
