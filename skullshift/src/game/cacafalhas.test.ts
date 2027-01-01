import { expect, it } from 'vitest';
import { dressPortrait, dressSheet, recolor, SWAP_VOO, type Bitmap } from './cacafalhas';

/** Um crânio de mentira (osso com contorno) no meio de cada quadro. */
function sheet(fw: number, n: number): Bitmap {
  const b: Bitmap = { data: new Uint8ClampedArray(fw * n * fw * 4), width: fw * n, height: fw };
  for (let f = 0; f < n; f++) for (let y = 70; y < 100; y++) for (let x = 80; x < 112; x++) b.data.set(y === 70 || x === 80 || x === 111 ? [22, 28, 46, 255] : [240, 225, 180, 255], (y * b.width + f * fw + x) * 4);
  return b;
}

it('a roupa mantém o tamanho da folha e não mexe na original', () => {
  const src = sheet(192, 3);
  const before = src.data.slice();
  for (const out of [dressSheet(src, 192), recolor(src, SWAP_VOO), dressPortrait(src)]) {
    expect([out.width, out.height, out.data.length]).toEqual([src.width, src.height, src.data.length]);
    expect(Buffer.compare(Buffer.from(src.data), Buffer.from(before))).toBe(0);
  }
});
