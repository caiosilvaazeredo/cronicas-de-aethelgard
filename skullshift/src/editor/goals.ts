/**
 * Condição de vitória, descrição e etiquetas de uma fase da Oficina (todas opcionais, em
 * `Editable.props`, viajam no código SKS1). Módulo puro, sem imports: usado pelo saneamento, pelo
 * editor, pelo jogo e pelo hub. Os textos são do jogo (PT-BR) e passam por `tr`/`trf` em quem mostra.
 */

export type GoalKind = 'nodeath' | 'nojump' | 'kills' | 'coins' | 'time';

/** Condição de vitória: `n` só nas que contam (inimigos, moedas, segundos). */
export interface LevelGoal {
  k: GoalKind;
  n?: number;
}

/** Texto (com `{0}` = n), limites e valor inicial de cada condição. Ordem = ordem no editor. */
export const GOALS: Record<GoalKind, { text: string; one?: string; min?: number; max?: number; def?: number }> = {
  nodeath: { text: 'Vença sem morrer' },
  nojump: { text: 'Vença sem pular' },
  kills: { text: 'Derrote {0} inimigos', one: 'Derrote 1 inimigo', min: 1, max: 99, def: 5 },
  coins: { text: 'Pegue {0} moedas', one: 'Pegue 1 moeda', min: 1, max: 999, def: 10 },
  time: { text: 'Vença em até {0} segundos', min: 10, max: 600, def: 60 },
};
/** Texto da condição para `n` (chave PT-BR para `trf`; forma no singular quando n = 1). */
export function goalKey(k: GoalKind, n: number | string): string {
  const g = GOALS[k];
  return n === 1 && g.one ? g.one : g.text;
}
export const GOAL_KINDS = Object.keys(GOALS) as GoalKind[];

/** Tamanho máximo da descrição (letras). */
export const DESC_MAX = 140;
/** Etiquetas por fase. */
export const TAGS_MAX = 2;

/** Etiquetas fixas: o id vai no código (igual em todo idioma); o texto passa por `tr`. */
export const MAKER_TAGS: ReadonlyArray<{ id: string; text: string }> = [
  { id: 'curta', text: 'Curta' },
  { id: 'longa', text: 'Longa' },
  { id: 'enigma', text: 'Quebra-cabeça' },
  { id: 'combate', text: 'Combate' },
  { id: 'voo', text: 'Voo' },
  { id: 'plataforma', text: 'Plataforma' },
  { id: 'dificil', text: 'Difícil' },
  { id: 'iniciante', text: 'Iniciante' },
];
const TAG_IDS = new Set(MAKER_TAGS.map((t) => t.id));

/** Texto de uma etiqueta (sem tradução) ou undefined se não existe. */
export function tagText(id: string): string | undefined {
  return MAKER_TAGS.find((t) => t.id === id)?.text;
}

/** Condição limpa (tipo conhecido, `n` inteiro dentro dos limites) ou undefined. */
export function saneGoal(v: unknown): LevelGoal | undefined {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return undefined;
  const o = v as Record<string, unknown>;
  if (typeof o.k !== 'string' || !(o.k in GOALS)) return undefined;
  const k = o.k as GoalKind;
  const g = GOALS[k];
  if (g.min === undefined || g.max === undefined) return { k };
  const n = typeof o.n === 'number' && Number.isFinite(o.n) ? Math.round(o.n) : (g.def ?? g.min);
  return { k, n: Math.min(g.max, Math.max(g.min, n)) };
}

/** Caracteres de direção do texto (bidi): invertem ou embaralham o que vem depois (MPOA2-06). */
const BIDI_RE = /[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g;
/** Emenda de emoji (ZWJ) ou seletor de variação que sobrou solto no fim depois do corte. */
const DANGLING_RE = /[\u200d\ufe0e\ufe0f]+$/;

/**
 * Texto limpo (MPOA2-06): sem caracteres de controle, sem marcas bidi, espaços juntados, sem espaço
 * nas pontas e cortado por letra (`n` letras; não parte emoji ao meio). Com `lines` = 1 (nome,
 * abertura, vitória, gatilho de placa, descrição) as quebras viram espaço; a placa do cenário guarda
 * até `lines` linhas (as do jogo usam até 3) e linhas vazias saem.
 */
export function cleanLine(s: string, n: number, lines = 1): string {
  const parts = s
    .replace(BIDI_RE, '')
    .split(/\r\n|[\n\r\u2028\u2029]/)
    .map((l) => l.replace(/\p{Cc}/gu, ' ').replace(/\s+/g, ' ').trim())
    .filter(Boolean);
  const keep = Math.max(1, lines) - 1;
  const t = [...parts.slice(0, keep), parts.slice(keep).join(' ')].filter(Boolean).join('\n');
  const a = Array.from(t);
  return a.length > n ? a.slice(0, n).join('').replace(DANGLING_RE, '').trim() : t;
}

/** Descrição limpa (sem quebras, sem espaços nas pontas, até 140 letras) ou undefined se vazia. */
export function saneDesc(v: unknown): string | undefined {
  if (typeof v !== 'string') return undefined;
  return cleanLine(v, DESC_MAX) || undefined;
}

/** Etiquetas limpas (só as conhecidas, sem repetir, até 2) ou undefined se nenhuma. */
export function saneTags(v: unknown): string[] | undefined {
  if (!Array.isArray(v)) return undefined;
  const out: string[] = [];
  for (const t of v) if (typeof t === 'string' && TAG_IDS.has(t) && !out.includes(t) && out.length < TAGS_MAX) out.push(t);
  return out.length ? out : undefined;
}

/**
 * Identidade de uma fase compartilhada (item 15): `o` = uid da fase no navegador do autor, `r` =
 * versão (sobe quando o autor compartilha depois de mudar a fase). Vai no código SKS1, em
 * `props.share`; quem baixa usa para achar "a mesma fase" e trocar a antiga pela nova (com aviso).
 */
export interface ShareId {
  o: string;
  r: number;
}
/** Versão máxima (o código não cresce sem fim). */
export const SHARE_REV_MAX = 99999;

/** Identidade limpa (`o`: 4–40 letras minúsculas/números; `r`: inteiro 1–99999) ou undefined. */
export function saneShare(v: unknown): ShareId | undefined {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return undefined;
  const o = v as Record<string, unknown>;
  if (typeof o.o !== 'string' || !/^[a-z0-9]{4,40}$/.test(o.o)) return undefined;
  if (typeof o.r !== 'number' || !Number.isFinite(o.r)) return undefined;
  const r = Math.round(o.r);
  if (r < 1) return undefined;
  return { o: o.o, r: Math.min(SHARE_REV_MAX, r) };
}
