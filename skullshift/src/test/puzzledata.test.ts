/**
 * Fases de chave e porta, casas assombradas: tudo dentro da fase, cada placa com o seu portão,
 * cada alavanca com a sua ponte, e as coisas que ficam no chão em cima de chão de verdade.
 */
import { describe, expect, it, vi } from 'vitest';
import './setup-node';
vi.mock('phaser', async () => await import('./phaser-stub'));
const L = await import('../game/level');

const all = [...L.LEVELS, ...L.BONUS_LEVELS, ...L.PROLOGUE_LEVELS].map((d) => L.levelFor(d, true));
const puzzles = all.filter((d) => d.puzzle);
const haunts = all.filter((d) => d.haunt);

type At = readonly number[];
function problems(d: (typeof all)[number]): string[] {
  const S = d.screens;
  const out: string[] = [];
  const tops = (s: number, t: number): number[] => {
    const sc = S[s];
    if (!sc) return [];
    return [...sc.segments, ...(sc.floats ?? [])].filter(([a, n]) => t >= a && t < a + n).map(([, , h]) => h ?? 0);
  };
  const inside = (what: string, at: At | undefined) => {
    if (!at) return false;
    const [s, t, h] = at;
    const ok = Number.isInteger(s) && s >= 0 && s < S.length && Number.isInteger(t) && t >= 0 && t < L.SCREEN_TILES && Number.isInteger(h) && h >= 0;
    if (!ok) out.push(`${what} fora da fase ${JSON.stringify(at)}`);
    return ok;
  };
  const onGround = (what: string, at: At | undefined) => {
    if (!inside(what, at)) return;
    const [s, t, h] = at!;
    if (!tops(s, t).includes(h)) out.push(`${what} sem chão ${JSON.stringify(at)}`);
  };
  const p = d.puzzle;
  if (p) {
    inside('chave', p.key);
    inside('porta', p.door); // a porta se acerta pelo chão de verdade
    p.gifts.forEach((g, i) => inside(`presente ${i}`, g));
    p.springs?.forEach((x) => inside('mola', x));
    p.switches?.forEach((x) => onGround('alavanca', x));
    p.sheep?.forEach((x) => onGround('ovelha', x));
    p.plates?.forEach((x) => onGround('placa', [x[0], x[1], x[2]]));
    p.gates?.forEach((x) => onGround('portão', [x[0], x[1], x[2]]));
    p.crabs?.forEach((x) => onGround('caranguejo', [x[0], x[1], x[2]]));
    p.trees?.forEach((x) => onGround('árvore', [x[0], x[1], x[2]]));
    p.blocks?.forEach((x) => inside('bloco', [x[0], x[1], x[2]]));
    // Pedra empilhada: em cima do chão ou de outra pedra.
    p.stones?.forEach((x) => {
      const under = p.stones!.some((o) => o[0] === x[0] && o[1] === x[1] && o[2] === x[2] - 1);
      if (!under) onGround('pedra', x);
    });
    p.ladders?.forEach(([s, t, a, b]) => {
      inside('escada', [s, t, a]);
      if (!(b > a)) out.push(`escada de cabeça para baixo ${JSON.stringify([s, t, a, b])}`);
    });
    const gates = new Set(p.gates?.map((g) => g[4]));
    const plates = new Set(p.plates?.map((g) => g[3]));
    for (const g of plates) if (!gates.has(g)) out.push(`placa para portão que não existe: ${g}`);
    for (const g of gates) if (!plates.has(g)) out.push(`portão sem placa: ${g}`);
    if (!!p.switches?.length !== !!p.blocks?.length) out.push('alavanca de cor sem blocos, ou blocos sem alavanca');
    if (p.keyOnCrab && !p.crabs?.length) out.push('chave no caranguejo sem caranguejo');
  }
  const h = d.haunt;
  if (h) {
    if (h.key) inside('chave', h.key);
    const ids = new Set<string>();
    for (const x of h.doors ?? []) {
      if (ids.has(x.id)) out.push(`porta repetida ${x.id}`);
      ids.add(x.id);
      inside(`porta ${x.id}`, [x.screen, x.tile, x.h ?? 0]);
    }
    for (const x of h.doors ?? []) if (x.to && !ids.has(x.to)) out.push(`porta ${x.id} leva a ${x.to}, que não existe`);
    if (h.doors?.length && !h.doors.some((x) => x.exit)) out.push('casa sem porta de saída');
    h.levers?.forEach((x) => inside('alavanca', [x.screen, x.tile, x.h ?? 0]));
    h.candles?.forEach((x) => inside('vela', [x.screen, x.tile, x.h ?? 0]));
    const lg = new Set(h.levers?.map((x) => x.group));
    const fg = new Set(h.ghostFloors?.map((x) => x.group));
    for (const g of lg) if (!fg.has(g)) out.push(`alavanca sem ponte: ${g}`);
    for (const g of fg) if (!lg.has(g)) out.push(`ponte sem alavanca: ${g}`);
  }
  return out;
}

describe('dados das fases de quebra-cabeça', () => {
  it('há fases para conferir', () => {
    expect(puzzles.length).toBeGreaterThan(10);
    expect(haunts.length).toBeGreaterThan(2);
  });
  for (const d of [...puzzles, ...haunts]) {
    it(`${d.id}: tudo no lugar e ligado`, () => {
      expect(problems(d)).toEqual([]);
    });
  }
  it('o próprio teste acha um portão sem placa e uma pedra no ar', () => {
    const d = puzzles[0];
    const bad = { ...d, puzzle: { ...d.puzzle!, gates: [[0, 5, 0, 2, 'x']] as Array<[number, number, number, number, string]>, stones: [[0, 5, 3]] as Array<[number, number, number]> } };
    expect(problems(bad).join(' | ')).toMatch(/portão sem placa: x.*pedra sem chão|pedra sem chão.*portão sem placa/);
  });
});
