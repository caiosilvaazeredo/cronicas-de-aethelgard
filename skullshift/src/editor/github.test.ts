import { afterEach, describe, expect, it, vi } from 'vitest';
import { b64decode, b64encode, describeHttp, layerEdits, publishDrafts, publishPlan, rawUrl } from './github';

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

describe('publishDrafts (GitHub de mentira)', () => {
  const T = { repo: 'dono/repo', branch: 'b', path: 'f.json' };
  afterEach(() => vi.unstubAllGlobals());
  /** fetch que responde pela ordem da lista e guarda o que foi enviado. */
  const fake = (answers: Array<(init?: RequestInit) => Response>) => {
    const sent: Array<{ url: string; init?: RequestInit }> = [];
    let i = 0;
    vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
      sent.push({ url, init });
      const f = answers[Math.min(i++, answers.length - 1)];
      return f(init);
    });
    return sent;
  };
  const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status });

  it('junta com o que está no GitHub e grava', async () => {
    const sent = fake([() => json({ sha: 's1', content: b64encode(JSON.stringify({ a: ed(1) })), encoding: 'base64', size: 10 }), () => json({ commit: { html_url: 'u' } })]);
    const r = await publishDrafts(T, 'tok', { b: ed(2) }, 'msg');
    expect(r.ok).toBe(true);
    const body = JSON.parse(String(sent[1].init?.body));
    expect(body.sha).toBe('s1');
    expect(Object.keys(JSON.parse(b64decode(body.content))).sort()).toEqual(['a', 'b']);
  });

  it('arquivo acima de 1 MB: lê o arquivo cru em vez de apagar as fases dos outros', async () => {
    const big = { a: ed(1), c: ed(3) };
    const sent = fake([() => json({ sha: 's1', content: '', encoding: 'none', size: 2_000_000 }), () => new Response(JSON.stringify(big)), () => json({ commit: {} })]);
    const r = await publishDrafts(T, 'tok', { b: ed(2) }, 'msg');
    expect(r.ok).toBe(true);
    const body = JSON.parse(String(sent[2].init?.body));
    expect(Object.keys(JSON.parse(b64decode(body.content))).sort()).toEqual(['a', 'b', 'c']);
  });

  it('arquivo grande que não dá para ler: não envia nada', async () => {
    const sent = fake([() => json({ sha: 's1', content: '', encoding: 'none', size: 2_000_000 }), () => new Response('erro', { status: 500 })]);
    const r = await publishDrafts(T, 'tok', { b: ed(2) }, 'msg');
    expect(r.ok).toBe(false);
    expect(sent.some((s) => s.init?.method === 'PUT')).toBe(false);
  });

  it('conflito na primeira tentativa: lê de novo e tenta mais uma vez', async () => {
    const sent = fake([
      () => json({ sha: 's1', content: b64encode('{}'), encoding: 'base64', size: 2 }),
      () => json({}, 409),
      () => json({ sha: 's2', content: b64encode(JSON.stringify({ z: ed(9) })), encoding: 'base64', size: 9 }),
      () => json({ commit: {} }),
    ]);
    const r = await publishDrafts(T, 'tok', { b: ed(2) }, 'msg');
    expect(r.ok).toBe(true);
    const body = JSON.parse(String(sent[3].init?.body));
    expect(body.sha).toBe('s2');
    expect(Object.keys(JSON.parse(b64decode(body.content))).sort()).toEqual(['b', 'z']);
  });

  it('sem internet: mensagem clara e nada enviado', async () => {
    vi.stubGlobal('fetch', async () => {
      throw new TypeError('Failed to fetch');
    });
    const r = await publishDrafts(T, 'tok', { b: ed(2) }, 'msg');
    expect(r.ok).toBe(false);
    expect(r.msg).toMatch(/conexão/i);
  });
});
