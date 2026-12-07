import { describe, expect, it } from 'vitest';
import { opaqueBottom, seatY } from './foot';

/** Alfa de uma imagem w×h (só o canal alfa, linha a linha). */
function alpha(w: number, h: number, on: Array<[number, number]>): Uint8ClampedArray {
  const a = new Uint8ClampedArray(w * h * 4);
  for (const [x, y] of on) a[(y * w + x) * 4 + 3] = 255;
  return a;
}

describe('opaqueBottom', () => {
  it('acha a última linha com pixel visível', () => {
    expect(opaqueBottom(alpha(4, 8, [[1, 2], [2, 5]]), 4, 8)).toBe(5);
  });
  it('ignora pixels quase transparentes (sombra suave)', () => {
    const a = alpha(2, 4, [[0, 1]]);
    a[(3 * 2 + 1) * 4 + 3] = 20;
    expect(opaqueBottom(a, 2, 4)).toBe(1);
  });
  it('imagem vazia: -1', () => {
    expect(opaqueBottom(alpha(3, 3, []), 3, 3)).toBe(-1);
  });
});

describe('seatY', () => {
  it('a base visível fica no chão mais o afundamento, com qualquer origem e escala', () => {
    // 128 px de altura, desenho termina na linha 95: com origem 1 e escala 1, o pé fica 32 px acima.
    const y = seatY({ row: 95, frameH: 128, originY: 1, scaleY: 1 }, 400, 4);
    expect(y + (96 - 128) * 1).toBe(404);
    const y2 = seatY({ row: 95, frameH: 128, originY: 0.5, scaleY: 0.6 }, 400, 4);
    expect(y2 + (96 - 64) * 0.6).toBeCloseTo(404);
  });
  it('sem desenho: fica no chão', () => {
    expect(seatY({ row: -1, frameH: 64, originY: 1, scaleY: 1 }, 300, 4)).toBe(304);
  });
});
