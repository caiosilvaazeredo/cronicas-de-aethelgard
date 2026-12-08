import { describe, expect, it } from 'vitest';
import { b64decode, b64encode, describeHttp, layerEdits, publishPlan, rawUrl } from './github';

const ed = (n: number) => ({ screens: [{ segments: [[0, n]] }] }) as never;

describe('camadas de edições', () => {
  it('a de cima vence; null volta ao original', () => {
    const out = layerEdits({ a: ed(1), b: ed(2) }, { b: ed(3), c: ed(4) }, { a: null, d: null });
    expect(Object.keys(out).sort()).toEqual(['b', 'c']);
    expect(out.b).toEqual(ed(3));
  });
  it('camadas vazias ou estragadas não quebram', () => {
    expect(layerEdits(undefined, null as never, {})).toEqual({});
  });
});

describe('envio para o GitHub', () => {
  it('junta o arquivo do GitHub com os rascunhos e diz o que muda', () => {
    const remote = { a: ed(1), b: ed(2) };
    const plan = publishPlan(remote, { b: ed(5), c: ed(6), a: null, z: null });
    expect(Object.keys(plan.file).sort()).toEqual(['b', 'c']);
    expect(plan.changed.sort()).toEqual(['b', 'c']);
    expect(plan.removed).toEqual(['a']);
    // 'z' não estava no GitHub: nada a remover.
    expect(plan.removed).not.toContain('z');
  });
  it('rascunho igual ao que já está no GitHub não conta como mudança', () => {
    const plan = publishPlan({ a: ed(1) }, { a: ed(1) });
    expect(plan.changed).toEqual([]);
    expect(plan.removed).toEqual([]);
  });
  it('base64 com acentos ida e volta', () => {
    const s = JSON.stringify({ nome: 'Fase da Maré — 1', x: 'ção' });
    expect(b64decode(b64encode(s))).toBe(s);
    expect(b64decode('eyJhIjox\nfQ==')).toBe('{"a":1}');
  });
  it('endereço do arquivo cru', () => {
    expect(rawUrl({ repo: 'dono/repo', branch: 'claude/x', path: 'skullshift/src/data/leveledits.json' })).toBe(
      'https://raw.githubusercontent.com/dono/repo/claude/x/skullshift/src/data/leveledits.json',
    );
  });
  it('erros do GitHub em palavras simples', () => {
    expect(describeHttp(401)).toMatch(/token/i);
    expect(describeHttp(404)).toMatch(/não encontr/i);
    expect(describeHttp(409)).toMatch(/de novo/i);
  });
});
