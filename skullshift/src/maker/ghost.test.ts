import { describe, expect, it } from 'vitest';
import { GHOST_MAX_CHARS, GHOST_MAX_SAMPLES, GhostRec, decodeGhost, encodeGhost, ghostPos, saneGhost } from './ghost';

/** Caminho de teste: corre para a direita a 26 px por amostra, pula de vez em quando. */
const run = (n: number) => Array.from({ length: n }, (_, i) => [100 + i * 26, 600 - Math.max(0, Math.sin(i / 3) * 120)]).flat();

describe('fantasma do recorde (item 13)', () => {
  it('ida e volta com erro de no máximo 2 px', () => {
    const pts = run(300);
    const s = encodeGhost(pts)!;
    expect(s.startsWith('G11')).toBe(true);
    expect(s.length).toBeLessThan(300 * 4);
    const g = decodeGhost(s)!;
    expect(g.step).toBe(100);
    expect(g.pts).toHaveLength(pts.length);
    g.pts.forEach((v, i) => expect(Math.abs(v - pts[i])).toBeLessThanOrEqual(2));
  });

  it('grande demais: dobra o passo até caber; lixo e excesso recusam', () => {
    const pts = Array.from({ length: 5000 }, (_, i) => [i * 10, (i % 2) * 3000]).flat();
    const s = encodeGhost(pts)!;
    expect(s.length).toBeLessThanOrEqual(GHOST_MAX_CHARS);
    expect(decodeGhost(s)!.step).toBeGreaterThan(100);
    expect(encodeGhost([])).toBeNull();
    expect(encodeGhost([1, 2, 3])).toBeNull();
    expect(encodeGhost([1, NaN])).toBeNull();
    expect(encodeGhost(run(GHOST_MAX_SAMPLES + 1))).toBeNull();
    for (const bad of [null, 5, '', 'G1', 'G13AB', 'X11AA', 'G11A*', 'G11AAA', 'G11' + 'z'.repeat(20), 'G11' + 'A'.repeat(GHOST_MAX_CHARS)]) expect(decodeGhost(bad)).toBeNull();
    expect(saneGhost('lixo')).toBeUndefined();
    expect(saneGhost(s)).toBe(s);
  });

  it('posição no tempo: interpola, lado e fim', () => {
    const g = decodeGhost(encodeGhost([0, 0, 40, 0, 40, 0, 0, 0])!)!;
    expect(ghostPos(g, 50)).toEqual({ x: 20, y: 0, dir: 1, done: false });
    expect(ghostPos(g, 150)?.x).toBe(40);
    expect(ghostPos(g, 250)).toMatchObject({ x: 20, dir: -1 });
    expect(ghostPos(g, 9999)).toMatchObject({ x: 0, done: true });
  });

  it('gravador: uma amostra por 100 ms, quadro pulado repete a última', () => {
    const r = new GhostRec();
    r.tick(10, 20, 0);
    r.tick(11, 20, 16);
    r.tick(50, 20, 320);
    expect(r.pts).toEqual([10, 20, 50, 20, 50, 20, 50, 20]);
    expect(decodeGhost(r.encode())!.pts).toEqual([12, 20, 52, 20, 52, 20, 52, 20]);
  });
});
