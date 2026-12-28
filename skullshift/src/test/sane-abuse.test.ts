/**
 * MPOA2-01/07/11 e OR2-03: abuso na 2ª camada do saneamento (os campos depois do 3º no quebra-cabeça,
 * a casa assombrada e o fundo). Cada código-bomba sai, e rápido; as meias alturas do coop ficam.
 */
import { describe, expect, it } from 'vitest';
import { saneEditable } from '../editor/sane';

type AnyObj = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

const base = { screens: [{ segments: [[0, 20]] }] };
const ok = { key: [0, 1, 0], door: [0, 5, 0], gifts: [[0, 1, 0], [0, 2, 0], [0, 3, 0]] };
/** Saneia e mede: nenhum caso pode levar 50 ms. */
const timed = (ed: unknown): AnyObj | null => {
  const t0 = performance.now();
  const s = saneEditable(ed) as AnyObj | null;
  expect(performance.now() - t0).toBeLessThan(50);
  return s;
};
const puz = (extra: AnyObj) => timed({ ...base, puzzle: { ...ok, ...extra } })!.puzzle as AnyObj;
const haunt = (h: AnyObj) => timed({ ...base, haunt: h })!.haunt as AnyObj;

describe('saneamento da 2ª camada (abuso)', () => {
  it('portão com altura gigante sai (travava a aba); 60 deles também', () => {
    expect(puz({ gates: [[0, 10, 0, 1e9, 'g1'], [0, 10, 0, 5, 'g1']] }).gates).toEqual([[0, 10, 0, 5, 'g1']]);
    expect(puz({ gates: Array.from({ length: 60 }, () => [0, 10, 0, 1e9, 'gx']) }).gates).toEqual([]);
    // Altura 0, id estranho e campo a mais também saem.
    expect(puz({ gates: [[0, 10, 0, 0, 'g1'], [0, 10, 0, 3, 'G!'], [0, 10, 0, 3, 'g1', 7], [0, 10, 0, 3]] }).gates).toEqual([]);
  });

  it('árvore, caranguejo, escada, bloco e placa de pressão com o 4º campo fora do esquema saem', () => {
    expect(puz({ trees: [[0, 3, 0, 1e7], [0, 3, 0, 6]] }).trees).toEqual([[0, 3, 0, 6]]);
    expect(puz({ crabs: [[0, 3, 0, 1e9], [0, 3, 0, 8]] }).crabs).toEqual([[0, 3, 0, 8]]);
    expect(puz({ ladders: [[0, 3, 0, 1e9], [0, 3, 0, 4.5], [0, 3, 0, 4.3]] }).ladders).toEqual([[0, 3, 0, 4.5]]);
    expect(puz({ blocks: [[0, 3, 0, 'x'], [0, 3, 0, 'blue'], [0, 3, 0]] }).blocks).toEqual([[0, 3, 0, 'blue']]);
    expect(puz({ plates: [[0, 3, 0, 'x'.repeat(5000)], [0, 3, 0, 'g1']] }).plates).toEqual([[0, 3, 0, 'g1']]);
  });

  it('nas outras listas, número depois do 3º só inteiro de -2 a 40', () => {
    expect(puz({ springs: [[0, 3, 0, 1e9], [0, 3, 0, 2], [0, 3, 0, 'x'.repeat(5000)]], stones: [[0, 3, 0, 0, 0, 0, 0]] })).toMatchObject({ springs: [[0, 3, 0, 2]], stones: [] });
  });

  it('chaves soltas desconhecidas saem; keyOnCrab fica', () => {
    const p = puz({ foo: 1e9, keyOnCrab: true, bar: 'x' });
    expect(p.foo).toBeUndefined();
    expect(p.bar).toBeUndefined();
    expect(p.keyOnCrab).toBe(true);
    expect(haunt({ foo: 1e9, dark: true, torches: 'sim' })).toEqual({ dark: true });
  });

  it('casa assombrada: tempo de alavanca, porta e campos estranhos', () => {
    const lv = { screen: 0, tile: 3, group: 'a' };
    expect(haunt({ levers: [{ ...lv, ms: -1e15 }, { ...lv, ms: 1e15 }, { ...lv, ms: 4000.5 }, { ...lv, ms: 4000 }] }).levers).toEqual([{ ...lv, ms: 4000 }]);
    const dr = { id: 'a0', screen: 0, tile: 3 };
    expect(haunt({ doors: [{ ...dr, to: 'x'.repeat(5000) }, { ...dr, to: 'b1', symbol: 'moon', trick: true }, { ...dr, symbol: 'nada' }, { screen: 0, tile: 3 }, { ...dr, id: 'a\u202eb' }] }).doors).toEqual([{ ...dr, to: 'b1', symbol: 'moon', trick: true }]);
    // Campo que nenhuma peça usa sai (a peça fica).
    expect(haunt({ candles: [{ screen: 0, tile: 3, big: true, junk: 'x'.repeat(5000) }] }).candles).toEqual([{ screen: 0, tile: 3, big: true }]);
  });

  it('fundo: tamanho e posição sem teto saem', () => {
    const bd = (it: AnyObj) => (timed({ ...base, backdrop: [it] })!.backdrop as unknown[]).length;
    expect(bd({ k: 'cloud', x: 100, y: 80, f: 0.25, s: 1e9 })).toBe(0);
    expect(bd({ k: 'cloud', x: 1e300, y: 80, f: 0.25 })).toBe(0);
    expect(bd({ k: 'cloud', x: 100, y: -1e9, f: 0.25 })).toBe(0);
    expect(bd({ k: 'cloud', x: 100, y: 80, f: 0.25, v: 1e9 })).toBe(0);
    // O que o editor faz (nuvem pequena, colina larga começando antes da borda) fica.
    expect(bd({ k: 'cloud', x: 100, y: 80, f: 0.25, s: 0.6, v: 3 })).toBe(1);
    expect(bd({ k: 'hill', x: -200, y: 470, f: 0.15, s: 520, v: 220 })).toBe(1);
  });

  it('alturas: múltiplas de 0,25 de -2 a 9 (meias alturas do coop ficam)', () => {
    const s = timed({ screens: [{ segments: [[0, 20, 3.5], [0, 4, 4.3], [0, 4, 9.25]], floats: [[4, 3, 3.5]], storyItems: [[3, 'bone', 2.75], [3, 'bone', 2.7]] }], puzzle: { ...ok, gifts: [[0, 5, 4.5], [0, 12, 5.75], [0, 3, 0]], switches: [[0, 15, 3.5], [0, 15, 3.6]] } })!;
    expect(s.screens[0].segments).toEqual([[0, 20, 3.5]]);
    expect(s.screens[0].floats).toEqual([[4, 3, 3.5]]);
    expect(s.screens[0].storyItems).toEqual([[3, 'bone', 2.75]]);
    expect(s.puzzle.switches).toEqual([[0, 15, 3.5]]);
    // Presente com altura fora da regra recusa a fase (presentes são obrigatórios).
    expect(saneEditable({ ...base, puzzle: { ...ok, gifts: [[0, 5, 4.3], [0, 12, 5.75], [0, 3, 0]] } })).toBeNull();
    // Tile e comprimento continuam inteiros.
    expect(timed({ screens: [{ segments: [[0.5, 20, 0], [0, 20.5, 0]] }] })!.screens[0].segments).toEqual([]);
  });
});

describe('MPOA3-01: bomba de peças', () => {
  const tiles = (s: AnyObj) => (s.screens as AnyObj[]).reduce((n, sc) => n + [...(sc.segments ?? []), ...(sc.floats ?? [])].reduce((m: number, x: number[]) => m + x[1], 0), 0);
  const foes = (s: AnyObj) => (s.screens as AnyObj[]).reduce((n, sc) => n + (sc.enemies ?? []).length, 0);

  it('2400 trechos sobrepostos e 960 inimigos saem com ≤ 1600 tiles e ≤ 200 inimigos, rápido', async () => {
    const bomb = {
      screens: Array.from({ length: 40 }, () => ({
        segments: Array.from({ length: 30 }, () => [0, 40, 9]),
        floats: Array.from({ length: 30 }, () => [0, 40, 5]),
        enemies: Array.from({ length: 24 }, (_, i) => [i % 20, 'goblin']),
      })),
    };
    const s = timed(bomb)!;
    expect(tiles(s)).toBeLessThanOrEqual(1600 * 2);
    for (const sc of s.screens as AnyObj[]) {
      for (const k of ['segments', 'floats']) expect((sc[k] as number[][]).reduce((m, x) => m + x[1], 0)).toBeLessThanOrEqual(40);
    }
    expect((s.screens as AnyObj[])[0].segments).toEqual([[0, 40, 9]]);
    // O último cenário não passa do fim da fase.
    expect((s.screens as AnyObj[])[39].segments).toEqual([[0, 20, 9]]);
    expect(foes(s)).toBe(200);
    // Pelo código SKS1 (o caso forjado de 743 letras): entra já sem a bomba.
    const { encodeLevel, decodeLevel } = await import('../editor/tools');
    const code = await encodeLevel('maker', bomb as never);
    expect(code.length).toBeLessThan(2000);
    const got = await decodeLevel(code);
    const s2 = timed(got!.ed)!;
    expect(foes(s2)).toBe(200);
    expect(tiles(s2)).toBe(tiles(s));
  });

  it('sem sobreposição fica intacto; trechos da mesma altura que se cobrem viram um; alturas diferentes ficam', () => {
    const scr = { segments: [[0, 8], [10, 10, 2]], floats: [[3, 4, 3], [9, 2, 3]] };
    expect(timed({ screens: [scr, { segments: [[0, 20]] }] })!.screens[0]).toEqual(scr);
    const s = timed({ screens: [{ segments: [[0, 10], [5, 10], [2, 3, 1]] }, { segments: [[0, 20]] }] })!;
    expect(s.screens[0].segments).toEqual([[0, 15], [2, 3, 1]]);
    // Trecho que passa do cenário (para o próximo) continua valendo dentro da fase.
    expect(timed({ screens: [{ segments: [[10, 30]] }, { segments: [] }] })!.screens[0].segments).toEqual([[10, 30]]);
    expect(timed({ screens: [{ segments: [[10, 30]] }] })!.screens[0].segments).toEqual([[10, 10]]);
  });
});
