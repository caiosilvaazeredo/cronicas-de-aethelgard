import { describe, expect, it } from 'vitest';
import { WING_BOB, WING_HOVER, WING_SWOOP, carryDropX, chestNear, hoverFeet, hoverVy } from './combo';

describe('combinações no jogo', () => {
  it('voador paira 1,5 tile acima do chão onde nasceu, com ½ tile de balanço', () => {
    const base = 600;
    let lo = Infinity;
    let hi = -Infinity;
    for (let ms = 0; ms <= 2000; ms += 10) {
      const f = hoverFeet(base, base, ms);
      lo = Math.min(lo, f);
      hi = Math.max(hi, f);
    }
    expect(hi - lo).toBeCloseTo(WING_BOB, 0);
    expect((hi + lo) / 2).toBeCloseTo(base - WING_HOVER, 0);
    expect(hoverFeet(base, base, 0)).toBeCloseTo(hoverFeet(base, base, 2000));
  });

  it('buraco embaixo não derruba o voo; morro levanta; rasante desce', () => {
    expect(hoverFeet(600, null, 0)).toBe(600 - WING_HOVER);
    expect(hoverFeet(600, 800, 0)).toBe(600 - WING_HOVER);
    expect(hoverFeet(600, 472, 0)).toBe(472 - WING_HOVER);
    expect(hoverFeet(600, 600, 0, 0, true)).toBe(600 - WING_SWOOP);
  });

  it('mola vertical aponta para o alvo e tem teto', () => {
    expect(hoverVy(500, 400)).toBeLessThan(0);
    expect(hoverVy(400, 500)).toBeGreaterThan(0);
    expect(hoverVy(0, 10000)).toBe(260);
    expect(hoverVy(450, 450)).toBe(0);
  });

  it('baú abre só com os pés perto', () => {
    expect(chestNear(100, 600, 100, 600)).toBe(true);
    expect(chestNear(148, 664, 100, 600)).toBe(true);
    expect(chestNear(149, 600, 100, 600)).toBe(false);
    expect(chestNear(100, 665, 100, 600)).toBe(false);
    expect(chestNear(100, 535, 100, 600)).toBe(false);
  });

  it('item carregado cai ao lado do item comum', () => {
    expect(carryDropX(300, 1, false)).toBe(300);
    expect(carryDropX(300, 1, true)).toBe(260);
    expect(carryDropX(300, -1, true)).toBe(340);
  });
});
