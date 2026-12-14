/**
 * Tipos do modo Cidade Viva. O mundo não conhece duração, fases nem metas
 * narrativas: só lugares, pessoas, o que querem, o que escondem e no que
 * acreditam.
 */

import type { StoryEvent, Trama, MetricaConvergencia } from '../../types';
import type { Linhagem } from '../../services/linhagem';
import type { LigacaoTipada } from '../../services/grafo';

export interface Local {
  id: string;
  nome: string;
  descricao: string;
}

export interface ConfigAgente {
  id: string;
  nome: string;
  faccao: string | null;
  objetivo: string; // o que ele quer; não o que vai acontecer
  segredo: string | null;
  localInicial: string;
  crencas: string[]; // o que ele acredita no início
  /** papel social, usado só na geração dos mundos do Estudo 3 */
  papel?: string;
}

/** Aresta do grafo de mundo desenhado (mundos gerados por topologia). */
export interface ArestaMundo {
  de: string;
  rel: string;
  para: string;
  /** lugar em que a relação se ancora */
  onde?: string;
  /** quem sabe dessa relação (modo de informação separada) */
  visivelPara?: string[];
}

export interface Faccao {
  id: string;
  nome: string;
  interesse: string;
}

export interface ConfigMundo {
  id: string;
  nome: string;
  descricao?: string;
  locais: Local[];
  agentes: ConfigAgente[];
  faccoes: Faccao[];
  /**
   * Subconjuntos de agentes para o experimento de número de agentes. A chave
   * é o número de agentes; o valor, os ids. Sem variante, usa todos.
   */
  variantes?: Record<string, string[]>;
  /** grafo de mundo explícito; obrigatório para a representação em grafo */
  grafo?: { arestas: ArestaMundo[] };
  /** métricas da topologia, registradas pelo gerador (não entram no prompt) */
  topologia?: Record<string, unknown>;
}

export const ID_JOGADOR = 'jogador';

export type PerfilJogador = 'investigador' | 'intrometido' | 'passivo';

/** Um StoryEvent do grafo, com o que o motor sabe além do que o arcos.ts usa. */
export interface EventoCidade extends StoryEvent {
  dia: number;
  autorId: string; // id do agente, ou 'jogador'
  local: string;
  testemunhas: string[]; // quem estava no mesmo local ao fim do dia
  /** tipo e força de cada causa (só com a opção ligacoesTipadas) */
  ligacoes?: LigacaoTipada[];
}

/** A versão contada de um evento real, de um agente a outro. */
export interface Relato {
  id: string;
  dia: number;
  eventoId: string; // o evento real
  deId: string;
  paraId: string;
  local: string;
  versao: string; // o que foi dito
  falhaEstrutura?: boolean;
}

export interface EstadoPersonagem {
  id: string;
  local: string;
  /** ids de eventos que viu ou ouviu, na ordem em que soube */
  conhece: string[];
  /** ids de relatos que ouviu */
  ouviu: string[];
}

export interface Narracao {
  tramaId: string;
  dia: number;
  cadeia: { id: string; conteudo: string }[];
  texto: string | null;
  falhaEstrutura?: string;
}

export interface EstadoMundo {
  dia: number; // último dia concluído (0 = nenhum)
  personagens: Record<string, EstadoPersonagem>;
  eventos: EventoCidade[];
  relatos: Relato[];
  tramas: Trama[];
  metricas: MetricaConvergencia[];
  narracoes: Narracao[];
  /** nascimentos, fusões e fechamentos de tramas, dia a dia (services/linhagem.ts) */
  linhagem?: Linhagem;
}
