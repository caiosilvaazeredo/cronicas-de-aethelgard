/** Estudo 3 da tese: mundos por topologia, informação separada e representação em grafo. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { expandirCampanha, type ConfigCampanha } from '../core/experimento/condicoes';
import { blocoGrafoMundo, usuarioAgenteIndividual, usuarioAgentes } from '../core/prompts/agente';
import { carregarMundo } from '../sim/arquivos';
import { rodarSessaoNoDisco } from '../sim/sessao';
import { condicao, dirTemporario, lerJsonl, mundo, SIMULADO } from './auxiliares';

const TOPOLOGIAS = ['centralizada', 'modular', 'distribuida'];

test('expansão: dimensões novas viram sufixos; sem elas, ids antigos não mudam', () => {
  const base: ConfigCampanha = {
    nome: 't',
    dimensoes: { modelosAgentes: [SIMULADO], estadoTramas: ['nao-informa'], numAgentes: [6], jogador: ['nenhum'], mundos: ['porto-das-brumas'] },
    modelosFixos: { jogador: SIMULADO, curador: SIMULADO },
    repeticoes: 2,
    dias: 3,
    temperatura: 0.7,
    sementeBase: 10,
  };
  const antigas = expandirCampanha(base);
  assert.equal(antigas.length, 2);
  assert.ok(!antigas[0].id.includes('info-'));
  assert.equal(antigas[0].informacao, undefined);
  const novas = expandirCampanha({ ...base, dimensoes: { ...base.dimensoes, informacao: ['compartilhada', 'separada'], representacao: ['texto', 'grafo'] } });
  assert.equal(novas.length, 8);
  assert.equal(new Set(novas.map((s) => s.id)).size, 8);
  assert.ok(novas.some((s) => s.id.includes('info-separada_rep-grafo') && s.informacao === 'separada' && s.representacao === 'grafo'));
  // pareamento: mesma repetição, mesma semente em todas as células
  assert.deepEqual([...new Set(novas.filter((s) => s.repeticao === 1).map((s) => s.semente))], [11]);
});

test('mundos gerados: mesmo elenco, lugares e tipos de relação; só a fiação muda', async () => {
  for (const cen of ['sargaco', 'ferro']) {
    const ms = TOPOLOGIAS.map((t) => mundo(`t3-${cen}-${t}`));
    const rels = ms.map((m) => m.grafo!.arestas.map((e) => e.rel).sort().join(','));
    assert.equal(new Set(rels).size, 1, 'mesmos tipos de relação');
    assert.equal(new Set(ms.map((m) => m.agentes.map((a) => a.id).join(','))).size, 1);
    assert.equal(new Set(ms.map((m) => m.locais.map((l) => l.id).join(','))).size, 1);
    assert.equal(new Set(ms.map((m) => JSON.stringify(m.grafo!.arestas.map((e) => [e.de, e.para])))).size, 3, 'fiações diferentes');
    for (const m of ms) {
      for (const e of m.grafo!.arestas) {
        assert.ok(m.agentes.some((a) => a.id === e.de) && m.agentes.some((a) => a.id === e.para));
        if (e.onde) assert.ok(m.locais.some((l) => l.id === e.onde));
      }
    }
  }
});

test('grafo no prompt: completo no modo compartilhado; só as arestas conhecidas no separado', () => {
  const m = mundo('t3-ferro-modular');
  const ativos = m.variantes!['6'];
  const todo = blocoGrafoMundo(m, ativos);
  assert.equal((todo.match(/^- /gm) ?? []).length, 6 + m.grafo!.arestas.length);
  // heitor suspeita de jacira: jacira não sabe quem suspeita dela
  const deJacira = blocoGrafoMundo(m, ativos, 'jacira');
  assert.ok(!deJacira.includes('heitor --suspeita--> jacira'));
  assert.ok(blocoGrafoMundo(m, ativos, 'heitor').includes('heitor --suspeita--> jacira'));
  assert.throws(() => blocoGrafoMundo(mundo('porto-das-brumas'), ['odete']), /não tem grafo/);
  // texto: sem bloco de grafo; grafo: com
  const entrada = {
    mundo: m, agentesAtivos: ativos, dia: 1, eventosRecentes: [], relatosRecentes: [], condicao: 'nao-informa' as const, tramasAbertas: [],
    personagens: Object.fromEntries(ativos.map((id) => [id, { id, local: m.agentes.find((a) => a.id === id)!.localInicial, conhece: [], ouviu: [] }])),
  };
  assert.ok(!usuarioAgentes(entrada).includes('Grafo do mundo'));
  assert.ok(usuarioAgentes({ ...entrada, representacao: 'grafo' }).includes('Grafo do mundo'));
});

test('prompt individual: só as premissas do próprio personagem e os eventos que ele conhece', () => {
  const m = mundo('t3-sargaco-centralizada');
  const ativos = m.variantes!['6'];
  const eu = m.agentes[1];
  const outro = m.agentes[3];
  const ev = (id: string, autor: string) => ({ id, turno: 1, dia: 1, conteudo: `evento ${id}`, causadoPor: [], tensao: 1, tramaId: null, ehKernel: false, autorId: autor, local: 'farol', testemunhas: [autor] });
  const txt = usuarioAgenteIndividual({
    mundo: m, agenteId: eu.id, agentesAtivos: ativos, dia: 2,
    personagem: { id: eu.id, local: eu.localInicial, conhece: ['D1.a'], ouviu: [] },
    eventosConhecidos: [ev('D1.a', eu.id)], relatosOuvidos: [],
  });
  assert.ok(txt.includes(eu.objetivo));
  assert.ok(!txt.includes(outro.objetivo), 'não vê o objetivo de outro personagem');
  if (outro.segredo) assert.ok(!txt.includes(outro.segredo));
  assert.ok(txt.includes('(D1.a)'));
  assert.ok(!txt.includes('D1.b'));
});

test('sessão separada com grafo (simulado): uma chamada por personagem e causas só do que ele conhece', async () => {
  const c = condicao({ mundo: 't3-sargaco-modular', jogador: 'nenhum', estadoTramas: 'nao-informa', dias: 6, informacao: 'separada', representacao: 'grafo' });
  const dir = join(await dirTemporario('e3'), c.id);
  await rodarSessaoNoDisco(c, await carregarMundo(c.mundo), { diretorioSessao: dir, cache: null });
  const chamadas = lerJsonl(await readFile(join(dir, 'chamadas.jsonl'), 'utf8'));
  const deAgentes = chamadas.filter((x: any) => String(x.tarefa).startsWith('acao-agente-'));
  assert.equal(deAgentes.length, 6 * 6);
  assert.ok(deAgentes.every((x: any) => x.usuario.includes('Grafo do mundo')));
  const eventos = lerJsonl(await readFile(join(dir, 'eventos.jsonl'), 'utf8'));
  // toda causa é de um evento anterior que o autor conhecia: viu (testemunha) ou ouviu (relato)
  const relatos = lerJsonl(await readFile(join(dir, 'relatos.jsonl'), 'utf8'));
  const porId = new Map(eventos.map((e: any) => [e.id, e]));
  for (const e of eventos as any[]) {
    for (const cid of e.causadoPor) {
      const causa: any = porId.get(cid);
      assert.ok(causa && causa.dia < e.dia, `${cid} -> ${e.id}`);
      const viu = causa.testemunhas.includes(e.autorId);
      const ouviu = relatos.some((r: any) => r.eventoId === cid && r.paraId === e.autorId && r.dia < e.dia);
      assert.ok(viu || ouviu, `${e.autorId} não conhecia ${cid}`);
    }
  }
});
