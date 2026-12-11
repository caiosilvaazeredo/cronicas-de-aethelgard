import { describe, expect, it } from 'vitest';
import { findSecretSpot, groundAt, ladderPalette, widenLadderFloats, type Seg } from './secrets';

const flat = (tiles: number, h = 0): Seg[] => [[0, tiles, h]];

describe('groundAt', () => {
  it('acha a altura do chão no tile, ou null num buraco', () => {
    const segs: Seg[] = [[0, 5, 0], [7, 3, 2]];
    expect(groundAt(segs, 2)).toBe(0);
    expect(groundAt(segs, 6)).toBeNull();
    expect(groundAt(segs, 8)).toBe(2);
  });
});

describe('widenLadderFloats', () => {
  it('alarga em 1 tile de cada lado a plataforma onde a escada chega', () => {
    const floats: Seg[] = [[22, 3, 3]];
    const out = widenLadderFloats(floats, flat(60), [[23, 3]], 60);
    expect(out).toEqual([[21, 5, 3]]);
  });
  it('não alarga para dentro de um paredão da mesma altura ou mais alto', () => {
    const segs: Seg[] = [[0, 21, 3], [21, 39, 0]];
    const out = widenLadderFloats([[21, 3, 3]], segs, [[22, 3]], 60);
    expect(out).toEqual([[21, 4, 3]]);
  });
  it('não encosta em outra plataforma', () => {
    const out = widenLadderFloats([[10, 3, 3], [14, 2, 3]], flat(40), [[11, 3]], 40);
    expect(out[0]).toEqual([9, 4, 3]);
    expect(out[1]).toEqual([14, 2, 3]);
  });
  it('alarga até deixar um tile livre entre a plataforma e a vizinha', () => {
    // A vizinha ocupa 17..19; a da escada (22..24) pode ir até 21, deixando o 20 vazio.
    const floats: Seg[] = [[17, 3, 3], [22, 3, 3]];
    expect(widenLadderFloats(floats, flat(60), [[23, 3]], 60)).toEqual([[17, 3, 3], [21, 5, 3]]);
    // Encostada (vizinha em 17..20), não alarga para a esquerda.
    expect(widenLadderFloats([[17, 4, 3], [22, 3, 3]], flat(60), [[23, 3]], 60)).toEqual([[17, 4, 3], [22, 4, 3]]);
  });

  it('escada que chega num paredão (sem plataforma) não muda nada', () => {
    const floats: Seg[] = [[30, 2, 4]];
    expect(widenLadderFloats(floats, flat(60), [[10, 3]], 60)).toEqual([[30, 2, 4]]);
  });
});

describe('ladderPalette', () => {
  it('cada conjunto de tiles tem sua madeira e seu cipó', () => {
    const grass = ladderPalette('tilemap');
    const lava = ladderPalette('tiles_volcano');
    const sky = ladderPalette('tiles_sky');
    expect(grass.id).toBe('grass');
    expect(lava.id).not.toBe(grass.id);
    expect(lava.wood[0]).not.toBe(grass.wood[0]);
    expect(sky.vine[0]).not.toBe(grass.vine[0]);
  });
  it('tiles desconhecidos usam a escada de grama', () => {
    expect(ladderPalette('???').id).toBe('grass');
  });
});

describe('findSecretSpot', () => {
  it('acha chão plano e livre longe do começo e do fim', () => {
    const spot = findSecretSpot({ segments: flat(100), floats: [], tiles: 100, kind: 'vine', seed: 3 });
    expect(spot).not.toBeNull();
    expect(spot!.tile).toBeGreaterThanOrEqual(22);
    expect(spot!.tile).toBeLessThan(78);
    expect(spot!.ground).toBe(0);
    expect(spot!.toH - spot!.ground).toBeGreaterThanOrEqual(3);
  });
  it('é sempre o mesmo lugar para a mesma semente', () => {
    const a = findSecretSpot({ segments: flat(100), floats: [], tiles: 100, kind: 'hollow', seed: 7 });
    const b = findSecretSpot({ segments: flat(100), floats: [], tiles: 100, kind: 'hollow', seed: 7 });
    expect(a).toEqual(b);
  });
  it('evita plataformas por cima, buracos e prédios', () => {
    // Só sobra o trecho 40..59 (o resto tem plataforma por cima ou buraco).
    const segs: Seg[] = [[0, 30, 0], [33, 67, 0]];
    const floats: Seg[] = [[60, 40, 3], [20, 13, 2]];
    const avoid: Array<[number, number]> = [[50 * 64, 54 * 64]];
    for (let seed = 0; seed < 10; seed++) {
      const spot = findSecretSpot({ segments: segs, floats, tiles: 100, kind: 'vine', seed, avoid });
      expect(spot).not.toBeNull();
      expect(spot!.tile).toBeGreaterThanOrEqual(36);
      expect(spot!.tile).toBeLessThan(58);
      expect(spot!.tile + 3 < 50 || spot!.tile - 3 > 54).toBe(true);
    }
  });
  it('sem lugar bom, nada', () => {
    const segs: Seg[] = [];
    for (let t = 0; t < 100; t += 3) segs.push([t, 2, 0]);
    expect(findSecretSpot({ segments: segs, floats: [], tiles: 100, kind: 'hollow', seed: 1 })).toBeNull();
  });
});
