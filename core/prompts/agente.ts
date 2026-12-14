/**
 * Prompt da chamada diária que decide as ações de todos os agentes.
 *
 * Informa o estado do mundo; não direciona a forma da história. Este arquivo
 * é varrido pelo teste de restrições (tests/restricoes-prompts.test.ts).
 */

import type { ConfigMundo, EventoCidade, Relato, EstadoPersonagem } from '../mundo/tipos';
import type { TramaAbertaResumo } from '../../services/arcos';
import { INSTRUCAO_CAUSAS, instrucaoCausasLimitadas } from './causas';

export type EstadoTramasNoPrompt = 'informa' | 'nao-informa';

export interface EntradaPromptAgentes {
  mundo: ConfigMundo;
  agentesAtivos: string[];
  personagens: Record<string, EstadoPersonagem>;
  dia: number;
  eventosRecentes: EventoCidade[];
  relatosRecentes: Relato[];
  condicao: EstadoTramasNoPrompt;
  /** usado só na condição 'informa' */
  tramasAbertas: TramaAbertaResumo[];
  /** Estudo 3: acrescenta o grafo de mundo ao prompt (padrão: texto) */
  representacao?: 'texto' | 'grafo';
}

/**
 * Grafo de mundo como lista de arestas. Com `paraQuem`, só as arestas que
 * esse personagem conhece (visivelPara), para o modo de informação separada.
 */
export function blocoGrafoMundo(mundo: ConfigMundo, agentesAtivos: string[], paraQuem?: string): string {
  if (!mundo.grafo) throw new Error(`O mundo ${mundo.id} não tem grafo; a representação em grafo exige o campo "grafo".`);
  const nomes = new Map<string, string>([
    ...mundo.agentes.map((a) => [a.id, a.nome] as [string, string]),
    ...mundo.locais.map((l) => [l.id, l.nome] as [string, string]),
    ...mundo.faccoes.map((f) => [f.id, f.nome] as [string, string]),
  ]);
  const linhas: string[] = [];
  const citados = new Set<string>();
  const aresta = (de: string, rel: string, para: string, onde?: string) => {
    linhas.push(`- ${de} --${rel}--> ${para}${onde ? ` (em ${onde})` : ''}`);
    [de, para, onde].forEach((x) => x && citados.add(x));
  };
  mundo.agentes
    .filter((a) => agentesAtivos.includes(a.id) && (!paraQuem || a.id === paraQuem))
    .forEach((a) => {
      aresta(a.id, 'começa em', a.localInicial);
      if (a.faccao) aresta(a.id, 'membro de', a.faccao);
    });
  mundo.grafo.arestas
    .filter((e) => agentesAtivos.includes(e.de) && agentesAtivos.includes(e.para))
    .filter((e) => !paraQuem || (e.visivelPara ?? [e.de, e.para]).includes(paraQuem))
    .forEach((e) => aresta(e.de, e.rel, e.para, e.onde));
  const legenda = [...citados]
    .filter((id) => nomes.has(id))
    .map((id) => `${id} = ${nomes.get(id)}`)
    .join('; ');
  return `Grafo do mundo (quem se relaciona com quem e onde; as mesmas informações das descrições acima, em forma de rede):\n${linhas.join('\n')}\nLegenda: ${legenda}`;
}

export function sistemaAgentes(mundo: ConfigMundo, ligacoesTipadas = false, causasMaximas?: number): string {
  const causas = ligacoesTipadas
    ? INSTRUCAO_CAUSAS
    : causasMaximas
      ? instrucaoCausasLimitadas(causasMaximas, 'acao')
      : 'Em "causadoPor", indique os ids dos eventos listados que tornaram a ação possível. Se a ação não decorre de nenhum deles, deixe a lista vazia.';
  const campo = ligacoesTipadas ? '"causas"' : '"causadoPor"';
  return `Você simula os habitantes de ${mundo.nome}. A cada dia, decide o que cada personagem listado faz.

Cada personagem age de acordo com o que quer, o que esconde, no que acredita e o que sabe. Um personagem só age sobre o que ele próprio sabe.
Cada ação acontece em um dos locais do mundo; o personagem pode permanecer onde está ou ir para outro local.
Descreva cada ação em uma ou duas frases concretas (até 280 caracteres), em português.
${causas}
Em "tensao", indique de 0 a 10 o quão carregado é o momento para quem age.
Responda apenas com JSON no formato {"acoes": [{"agenteId", "local", "acao", ${campo}, "tensao"}]}, com uma ação para cada personagem listado.`;
}

function linhaEvento(e: EventoCidade, nomes: Map<string, string>): string {
  return `(${e.id}) dia ${e.dia}, ${nomes.get(e.local) ?? e.local}: ${e.conteudo}`;
}

export function blocoEventos(
  entrada: Pick<EntradaPromptAgentes, 'condicao' | 'eventosRecentes' | 'tramasAbertas' | 'mundo'>
): string {
  const nomesLocais = new Map(entrada.mundo.locais.map((l) => [l.id, l.nome]));
  if (entrada.condicao === 'nao-informa') {
    if (entrada.eventosRecentes.length === 0) return 'Eventos recentes: nenhum ainda.';
    return `Eventos recentes:\n${entrada.eventosRecentes.map((e) => linhaEvento(e, nomesLocais)).join('\n')}`;
  }

  const partes: string[] = [];
  const idsEmTramas = new Set<string>();
  if (entrada.tramasAbertas.length === 0) {
    partes.push('Tramas em andamento: nenhuma ainda.');
  } else {
    const blocos = entrada.tramasAbertas.map((t) => {
      t.eventosRecentes.forEach((e) => idsEmTramas.add(e.id));
      const eventos = t.eventosRecentes.map((e) => `    (${e.id}) ${e.conteudo}`).join('\n');
      return `- [trama ${t.id}] tensão atual ${t.tensaoAtual}/10. Eventos mais recentes:\n${eventos}`;
    });
    partes.push(`Tramas em andamento (acontecimentos ligados entre si):\n${blocos.join('\n')}`);
  }
  const soltos = entrada.eventosRecentes.filter((e) => !idsEmTramas.has(e.id));
  if (soltos.length > 0) {
    partes.push(`Outros eventos recentes:\n${soltos.map((e) => linhaEvento(e, nomesLocais)).join('\n')}`);
  }
  return partes.join('\n\n');
}

export function usuarioAgentes(entrada: EntradaPromptAgentes): string {
  const { mundo } = entrada;
  const nomesLocais = new Map(mundo.locais.map((l) => [l.id, l.nome]));
  const faccoes = new Map(mundo.faccoes.map((f) => [f.id, f]));

  const locais = mundo.locais.map((l) => `- ${l.id}: ${l.nome}. ${l.descricao}`).join('\n');
  const listaFaccoes = mundo.faccoes.map((f) => `- ${f.id}: ${f.nome}. Interesse: ${f.interesse}`).join('\n');

  const relatosPorOuvinte = new Map<string, Relato[]>();
  entrada.relatosRecentes.forEach((r) => {
    if (!relatosPorOuvinte.has(r.paraId)) relatosPorOuvinte.set(r.paraId, []);
    relatosPorOuvinte.get(r.paraId)!.push(r);
  });

  const agentes = mundo.agentes
    .filter((a) => entrada.agentesAtivos.includes(a.id))
    .map((a) => {
      const estado = entrada.personagens[a.id];
      const faccao = a.faccao ? faccoes.get(a.faccao)?.nome ?? a.faccao : 'nenhuma';
      const conhecidosRecentes = entrada.eventosRecentes
        .filter((e) => estado?.conhece.includes(e.id))
        .map((e) => e.id);
      const ouviu = (relatosPorOuvinte.get(a.id) ?? []).map((r) => `"${r.versao}" (sobre ${r.eventoId})`);
      return [
        `- ${a.id}: ${a.nome}`,
        `  facção: ${faccao}`,
        `  está em: ${nomesLocais.get(estado?.local ?? a.localInicial) ?? estado?.local}`,
        `  quer: ${a.objetivo}`,
        `  esconde: ${a.segredo ?? 'nada'}`,
        `  acredita: ${a.crencas.join('; ') || 'nada em particular'}`,
        `  sabe dos eventos recentes: ${conhecidosRecentes.join(', ') || 'nenhum'}`,
        ouviu.length > 0 ? `  ouviu contar: ${ouviu.join('; ')}` : null,
      ]
        .filter(Boolean)
        .join('\n');
    })
    .join('\n');

  const grafo = entrada.representacao === 'grafo' ? `\n\n${blocoGrafoMundo(mundo, entrada.agentesAtivos)}` : '';
  return `${mundo.descricao ? `${mundo.descricao}\n\n` : ''}Locais:
${locais}

Facções:
${listaFaccoes || 'nenhuma'}

Personagens:
${agentes}${grafo}

${blocoEventos(entrada)}

Dia ${entrada.dia}. Decida uma ação para cada personagem listado.`;
}

export interface EntradaPromptAgenteIndividual {
  mundo: ConfigMundo;
  agenteId: string;
  agentesAtivos: string[];
  personagem: EstadoPersonagem;
  dia: number;
  /** só os eventos que este personagem viu ou ouviu, dentro da janela */
  eventosConhecidos: EventoCidade[];
  /** só os relatos que este personagem ouviu ontem */
  relatosOuvidos: Relato[];
  representacao?: 'texto' | 'grafo';
}

/**
 * Modo de informação separada (Estudo 3): o prompt de um personagem só
 * contém o mundo, as premissas dele e o que ele próprio viu ou ouviu.
 */
export function usuarioAgenteIndividual(e: EntradaPromptAgenteIndividual): string {
  const { mundo } = e;
  const nomesLocais = new Map(mundo.locais.map((l) => [l.id, l.nome]));
  const faccoes = new Map(mundo.faccoes.map((f) => [f.id, f]));
  const a = mundo.agentes.find((x) => x.id === e.agenteId);
  if (!a) throw new Error(`Agente ${e.agenteId} não existe em ${mundo.id}`);
  const locais = mundo.locais.map((l) => `- ${l.id}: ${l.nome}. ${l.descricao}`).join('\n');
  const listaFaccoes = mundo.faccoes.map((f) => `- ${f.id}: ${f.nome}. Interesse: ${f.interesse}`).join('\n');
  const outros = mundo.agentes
    .filter((x) => e.agentesAtivos.includes(x.id) && x.id !== a.id)
    .map((x) => `${x.id} (${x.nome})`)
    .join(', ');
  const faccao = a.faccao ? faccoes.get(a.faccao)?.nome ?? a.faccao : 'nenhuma';
  const ouviu = e.relatosOuvidos.map((r) => `"${r.versao}" (sobre ${r.eventoId})`);
  const bloco = [
    `- ${a.id}: ${a.nome}`,
    `  facção: ${faccao}`,
    `  está em: ${nomesLocais.get(e.personagem.local) ?? e.personagem.local}`,
    `  quer: ${a.objetivo}`,
    `  esconde: ${a.segredo ?? 'nada'}`,
    `  acredita: ${a.crencas.join('; ') || 'nada em particular'}`,
    ouviu.length > 0 ? `  ouviu contar: ${ouviu.join('; ')}` : null,
  ]
    .filter(Boolean)
    .join('\n');
  const eventos =
    e.eventosConhecidos.length === 0
      ? 'Eventos que este personagem viu ou ouviu: nenhum ainda.'
      : `Eventos que este personagem viu ou ouviu:\n${e.eventosConhecidos.map((x) => linhaEvento(x, nomesLocais)).join('\n')}`;
  const grafo = e.representacao === 'grafo' ? `\n\n${blocoGrafoMundo(mundo, e.agentesAtivos, a.id)}` : '';
  return `${mundo.descricao ? `${mundo.descricao}\n\n` : ''}Locais:
${locais}

Facções:
${listaFaccoes || 'nenhuma'}

Outros habitantes: ${outros}

Personagens:
${bloco}${grafo}

${eventos}

Dia ${e.dia}. Decida uma ação para cada personagem listado.`;
}
