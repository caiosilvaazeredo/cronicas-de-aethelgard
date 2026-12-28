import { describe, expect, it } from 'vitest';
import { CHARS } from '../characters';
import { FOLHAS_REI, desenhaRei } from './kingbee';

describe('Rei das Abelhas', () => {
  it('tem as folhas da luta e as medidas da abelha comum nas três básicas', () => {
    expect(Object.keys(FOLHAS_REI).sort()).toEqual(['aim', 'attack', 'dive', 'dizzy', 'hurt', 'idle', 'run']);
    for (const p of ['idle', 'run', 'attack'] as const) {
      expect(FOLHAS_REI[p].n).toBe(CHARS.bee[p].n);
      expect(FOLHAS_REI[p].fps).toBe(CHARS.bee[p].fps);
    }
  });

  for (const [parte, f] of Object.entries(FOLHAS_REI))
    it(`${parte}: quadros certos, animados e inteiros dentro de 192 px`, () => {
      const qs = f.quadros().map((q) => desenhaRei(q));
      expect(qs.length).toBe(f.n);
      expect(new Set(qs.map((q) => q.data.join())).size).toBeGreaterThan(1);
      qs.forEach((q, i) => {
        let borda = 0;
        for (let k = 0; k < 192; k++) for (const [x, y] of [[k, 0], [k, 191], [0, k], [191, k]]) if (q.get(x, y) !== -1) borda++;
        expect(borda, `${parte} ${i} encosta na borda`).toBe(0);
      });
    });
});
