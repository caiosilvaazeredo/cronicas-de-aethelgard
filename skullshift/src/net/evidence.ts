/**
 * Prova de uma partida online: o que o anticheat junta e a denúncia envia. Como a partida é
 * determinística, semente + comandos bastam para refazê-la (scripts/online/rever-prova.cjs). Sem nome, e-mail, IP
 * nem texto livre aqui.
 *
 * Como pegar (dono: ANTICHEAT): `currentOnline()?.evidence()` durante a partida e na tela do fim, ou
 * `lastEvidence()` (src/net/online.ts) depois de sair dela. As duas devolvem `MatchEvidence | null` (null: nenhuma
 * partida começou), na hora, e não mudam nada na partida.
 * Como guardar: `packEvidence(ev)` devolve UM texto (até EVIDENCE_MAX letras). Guarde o texto, não o objeto: o
 * banco apaga listas vazias e a prova chegaria diferente. `unpackEvidence(texto)` confere tudo e devolve null se
 * estiver estragada.
 *
 * ATENÇÃO: a prova vem de um lado só e quem denuncia pode tê-la inventado. Nunca puna por ela sem rever
 * (docs/online/ANTICHEAT.md).
 */
export type SuspicionKind =
  /** Os resumos dos dois aparelhos divergem. */
  | 'desync'
  /** O resultado anunciado não bate com o da simulação daqui. */
  | 'result'
  /** Mensagem fora do formato, fora de ordem ou impossível. */
  | 'protocol'
  /** Comando reescrito depois de enviado. */
  | 'rewrite'
  /** Ritmo estranho (câmera lenta, responder sempre depois). */
  | 'pace'
  /** Saiu no meio da partida. */
  | 'quit';

export interface Suspicion {
  kind: SuspicionKind;
  frame: number;
  /** true: não acontece numa partida honesta e anula a partida. false: só sinal; nunca anula nem pune. */
  hard: boolean;
  note?: string;
  /** Quantas vezes se repetiu (sem o campo, uma). */
  n?: number;
}

/** O que muda a simulação, além da semente e dos comandos. */
export interface MatchSetup {
  /** Atraso de comando (quadros). */
  delay: number;
  loadouts: string[][];
  /** Só no coop. */
  diff?: string;
  /** Assinatura da fase (levelSigOf) e das regras (RULES_HASH) no aparelho de quem gerou a prova. */
  sig?: number;
  rules?: number;
}

/** Resumo assinado por um dos lados: "no quadro f, com estes comandos (c), o meu jogo deu h". */
export interface Seal {
  f: number;
  h: number;
  /** Corrente SHA-256 de todos os comandos dos dois até f. */
  c: string;
  /** Assinatura (ECDSA P-256, base64). */
  s: string;
  /** Só no selo do resultado: quem venceu. */
  w?: number;
}

export interface MatchEvidence {
  v: 1;
  build: string;
  proto: number;
  mode: 'versus' | 'coop';
  /** Id da fase (LEVELS[].id). */
  level: string;
  seed: number;
  /** Índice de quem gerou a prova (0 = criou a sala). */
  me: 0 | 1;
  /** Opções que mudam a simulação. */
  setup: MatchSetup;
  frames: number;
  /** Comandos por jogador, em sequências [valor, repetições] achatadas. */
  inputs: [number[], number[]];
  /** Resumos (hash) de tempos em tempos: [quadro, daqui, de lá]. */
  sums: Array<[number, number, number]>;
  suspicions: Suspicion[];
  /** Os dois sorteios que deram a semente [de quem criou, de quem entrou]. */
  nonces?: [string, string];
  /** Chave pública de cada um nesta partida [jogador 0, jogador 1] (base64). Só vale se a sala a guardou: ver o documento. */
  keys?: [string, string];
  /** Selos do OUTRO: o último que bateu, o primeiro que não bateu e o do resultado. */
  seals?: { ok?: Seal; bad?: Seal; end?: Seal };
  /** Resultado: quadro e vencedor daqui; `peer`: o que o outro anunciou. */
  result?: { f: number; w: number; peer?: { f: number; w: number } };
  /** A prova foi cortada neste quadro (partida longa demais): dali em diante não há comandos. */
  cut?: number;
}

/** Maior prova guardada, em letras (uma partida de Versus normal tem de 5 mil a 40 mil). */
export const EVIDENCE_MAX = 120_000;
const KINDS: readonly SuspicionKind[] = ['desync', 'result', 'protocol', 'rewrite', 'pace', 'quit'];
const int = (v: unknown, min = 0, max = 4294967295): v is number => typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;
const str = (v: unknown, max: number): v is string => typeof v === 'string' && v.length <= max;

/** Quantos quadros uma lista [valor, repetições] cobre. */
export function runFrames(runs: readonly number[]): number {
  let n = 0;
  for (let i = 1; i < runs.length; i += 2) n += runs[i];
  return n;
}

/** Os comandos quadro a quadro. */
export function expandRuns(runs: readonly number[]): number[] {
  const out: number[] = [];
  for (let i = 0; i + 1 < runs.length; i += 2) for (let k = 0; k < runs[i + 1]; k++) out.push(runs[i]);
  return out;
}

/**
 * Diminui a prova até caber em `max`: primeiro ralos os resumos iguais (o replay refaz todos), depois corta o fim
 * dos comandos e marca `cut`.
 */
export function fitEvidence(ev: MatchEvidence, max = EVIDENCE_MAX): MatchEvidence {
  const size = (e: MatchEvidence) => JSON.stringify(e).length;
  if (size(ev) <= max) return ev;
  const n = ev.sums.length;
  let out: MatchEvidence = { ...ev, sums: ev.sums.filter(([, a, b], i) => a !== b || i % 10 === 0 || i >= n - 4) };
  while (size(out) > max && out.frames > 60) {
    const keep = Math.floor(out.frames * 0.85);
    const clip = (runs: number[]) => {
      const r: number[] = [];
      let left = keep;
      for (let i = 0; i + 1 < runs.length && left > 0; i += 2) {
        r.push(runs[i], Math.min(left, runs[i + 1]));
        left -= runs[i + 1];
      }
      return r;
    };
    out = { ...out, frames: keep, cut: keep, inputs: [clip(out.inputs[0]), clip(out.inputs[1])], sums: out.sums.filter(([f]) => f < keep) };
  }
  return out;
}

/** A prova num texto só, dentro do limite. */
export const packEvidence = (ev: MatchEvidence, max = EVIDENCE_MAX): string => JSON.stringify(fitEvidence(ev, max));

const saneSeal = (s: unknown): s is Seal => {
  const o = s as Seal | null;
  return !!o && typeof o === 'object' && int(o.f) && int(o.h) && str(o.c, 64) && str(o.s, 120) && (o.w === undefined || int(o.w, -1, 1));
};

/** Lê uma prova que veio de fora: qualquer coisa fora do formato dá null (ela pode ter sido escrita à mão). */
export function unpackEvidence(text: string): MatchEvidence | null {
  if (typeof text !== 'string' || text.length > EVIDENCE_MAX) return null;
  let e: MatchEvidence;
  try {
    e = JSON.parse(text) as MatchEvidence;
  } catch {
    return null;
  }
  if (!e || typeof e !== 'object' || e.v !== 1 || !str(e.build, 40) || !int(e.proto, 0, 1000) || !str(e.level, 60)) return null;
  if ((e.mode !== 'versus' && e.mode !== 'coop') || !int(e.seed) || (e.me !== 0 && e.me !== 1) || !int(e.frames, 0, 1_000_000)) return null;
  const st = e.setup as MatchSetup | null;
  if (!st || typeof st !== 'object' || !int(st.delay, 1, 20) || !Array.isArray(st.loadouts) || st.loadouts.length > 2) return null;
  if (!st.loadouts.every((l) => Array.isArray(l) && l.length <= 20 && l.every((x) => str(x, 30)))) return null;
  if ((st.diff !== undefined && !str(st.diff, 10)) || (st.sig !== undefined && !int(st.sig)) || (st.rules !== undefined && !int(st.rules))) return null;
  const runs = (r: unknown): boolean => Array.isArray(r) && r.length % 2 === 0 && r.every((v, i) => int(v, i % 2, i % 2 ? 1_000_000 : 0xffff)) && runFrames(r as number[]) === e.frames;
  if (!Array.isArray(e.inputs) || e.inputs.length !== 2 || !e.inputs.every(runs)) return null;
  let last = -1;
  const sums = Array.isArray(e.sums) && e.sums.every((s) => Array.isArray(s) && s.length === 3 && s.every((v) => int(v)) && s[0] > last && ((last = s[0]), true));
  if (!sums || !Array.isArray(e.suspicions) || e.suspicions.length > 40) return null;
  if (!e.suspicions.every((s) => s && typeof s === 'object' && KINDS.includes(s.kind) && int(s.frame, 0, 1_000_000) && typeof s.hard === 'boolean' && (s.note === undefined || str(s.note, 80)) && (s.n === undefined || int(s.n)))) return null;
  const pair = (p: unknown, max: number) => p === undefined || (Array.isArray(p) && p.length === 2 && p.every((x) => str(x, max)));
  if (!pair(e.nonces, 64) || !pair(e.keys, 200)) return null;
  if (e.seals !== undefined && (!e.seals || typeof e.seals !== 'object' || ![e.seals.ok, e.seals.bad, e.seals.end].every((s) => s === undefined || saneSeal(s)))) return null;
  const res = (r: { f: number; w: number } | undefined) => r === undefined || (!!r && typeof r === 'object' && int(r.f, 0, 1_000_000) && int(r.w, -1, 1));
  if (!res(e.result) || !res(e.result?.peer) || (e.cut !== undefined && !int(e.cut))) return null;
  return e;
}
