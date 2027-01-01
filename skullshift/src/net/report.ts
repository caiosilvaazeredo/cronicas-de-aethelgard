import { cleanName } from '../game/names';
import { packEvidence, type MatchEvidence } from './evidence';
import type { SignalStore } from './store';
import { GAME_BUILD } from './version';

/**
 * Denúncia e bloqueio de jogador no online (docs/online/DENUNCIAS.md).
 *
 * A denúncia vai para reports/<EU>/<O OUTRO>/<SALA>, onde só se escreve: ninguém do jogo lê, edita ou apaga
 * (firebase/database.rules.json). Vale uma por sala, só contra quem esteve nela com este jogador, até 24 h depois,
 * uma por minuto e dez por dia. Quem decide é quem fez o jogo, à mão (scripts/online/denuncias.cjs).
 * O bloqueio fica só neste aparelho. Os dois lados são identificados pelo login anônimo: quem limpa o navegador
 * vira outra pessoa para o jogo.
 */
export type ReportReason = 'cheat' | 'quit' | 'name' | 'level' | 'other';
export const REASONS: ReadonlyArray<{ id: ReportReason; label: string }> = [
  { id: 'cheat', label: 'TRAPAÇA' },
  { id: 'quit', label: 'SAIU DE PROPÓSITO' },
  { id: 'name', label: 'NOME OFENSIVO' },
  { id: 'level', label: 'FASE DA OFICINA OFENSIVA' },
  { id: 'other', label: 'OUTRO MOTIVO' },
];
/** Limites iguais aos das regras do banco. */
export const NOTE_MAX = 140;
export const APPEAL_MAX = 300;
const MINUTE = 60000;
const DAY = 24 * 3600 * 1000;
const PER_DAY = 10;

/** Com quem este jogador esteve ligado: fica depois que a sala e a partida acabam, para dar tempo de denunciar. */
export interface Encounter {
  store: SignalStore;
  code: string;
  peer: string;
  /** Lidos na hora: o nome chega depois da ligação, e a prova cresce durante a partida. */
  name: () => string;
  mode: () => 'versus' | 'coop';
  left: () => 'bye' | 'drop' | 'version' | null;
  proof: () => MatchEvidence | null;
  sent?: boolean;
}

let last: Encounter | null = null;
export const setEncounter = (e: Encounter): void => void (last = e);
/** O último jogador com quem este esteve ligado, desde que o jogo abriu. */
export const lastEncounter = (): Encounter | null => last;

/** Texto digitado, limpo: uma linha, sem caractere invisível, no limite. */
export function cleanText(v: unknown, max = NOTE_MAX): string {
  const s = (typeof v === 'string' ? v : '').replace(/\p{C}+/gu, ' ').replace(/\s+/g, ' ').trim();
  // O banco conta unidades UTF-16 (um emoji vale 2): corta por letra inteira sem passar do limite.
  let out = '';
  for (const ch of s) {
    if (out.length + ch.length > max) break;
    out += ch;
  }
  return out.trim();
}

export interface Report {
  v: 1;
  reason: ReportReason;
  at: unknown;
  build: string;
  mode: 'versus' | 'coop';
  left?: 'bye' | 'drop' | 'version';
  note?: string;
  name?: string;
  proof?: string;
}

/** A prova como texto ('' sem partida). Um defeito nela nunca impede a denúncia. */
function proofText(e: Encounter): string {
  try {
    const p = e.proof();
    return p ? packEvidence(p) : '';
  } catch {
    return '';
  }
}

/** Só o necessário: o nome do outro vai apenas quando o motivo é o nome. */
export function buildReport(e: Encounter, reason: ReportReason, note = ''): Report {
  const n = cleanText(note);
  const name = reason === 'name' ? cleanName(e.name()) : '';
  const left = e.left();
  const proof = proofText(e);
  return {
    v: 1,
    reason,
    at: e.store.stamp(),
    build: GAME_BUILD.slice(0, 40),
    mode: e.mode(),
    ...(left ? { left } : {}),
    ...(n ? { note: n } : {}),
    ...(name ? { name } : {}),
    ...(proof ? { proof } : {}),
  };
}

/** Tamanho da prova em KB (0 = vai sem ela). */
export const proofKb = (r: Report): number => (r.proof ? Math.max(1, Math.round(r.proof.length / 1024)) : 0);

/** Código curto de um jogador, para mostrar e conversar sem expor o inteiro. */
export const shortId = (uid: string): string => uid.slice(-6);

/** 'twice' já denunciou nesta sala; 'wait' menos de 1 min da anterior; 'limit' dez no dia; 'refused' o banco negou. */
export type ReportFail = 'twice' | 'wait' | 'limit' | 'refused' | 'offline';
export class ReportError extends Error {
  constructor(readonly kind: ReportFail) {
    super(kind);
  }
}

interface Rate {
  at: number;
  since: number;
  n: number;
}

/** Envia. A denúncia e o contador vão na mesma escrita: sem um, as regras recusam o outro. */
export async function sendReport(e: Encounter, report: Report): Promise<void> {
  if (e.sent) throw new ReportError('twice');
  const { store } = e;
  const ratePath = `reportRate/${store.uid}`;
  const fail = (x: unknown): never => {
    throw new ReportError(x instanceof Error && x.message === 'refused' ? 'refused' : 'offline');
  };
  const rate = await store.get<Rate>(ratePath).catch(fail);
  const now = Date.now();
  const fresh = { at: store.stamp(), since: store.stamp(), n: 1 };
  const next = rate ? { at: store.stamp(), since: rate.since, n: rate.n + 1 } : fresh;
  // O relógio do aparelho só escolhe por onde começar; quem decide é a hora do servidor.
  const tries = !rate ? [fresh] : now - rate.since > DAY ? [fresh, next] : [next, fresh];
  for (const r of tries) {
    try {
      await store.update({ [`reports/${store.uid}/${e.peer}/${e.code}`]: report, [ratePath]: r });
      e.sent = true;
      return;
    } catch (x) {
      if (!(x instanceof Error) || x.message !== 'refused') fail(x);
    }
  }
  if (rate && now - rate.at < MINUTE) throw new ReportError('wait');
  if (rate && rate.n >= PER_DAY && now - rate.since < DAY) throw new ReportError('limit');
  throw new ReportError('refused');
}

// ---------- bloqueio (só neste aparelho) ----------

const BLOCK_KEY = 'skullshift.blocked';
const BLOCK_MAX = 200;
export interface Blocked {
  uid: string;
  name: string;
  at: number;
}
/** Reserva para quando o navegador não deixa gravar: vale até fechar a página. */
let memory: Blocked[] | null = null;

export function blockedList(): Blocked[] {
  if (memory) return memory;
  try {
    const v = JSON.parse(localStorage.getItem(BLOCK_KEY) ?? '[]') as unknown;
    return Array.isArray(v) ? v.filter((b): b is Blocked => typeof b?.uid === 'string' && typeof b.name === 'string') : [];
  } catch {
    return [];
  }
}
function save(list: Blocked[]): void {
  try {
    localStorage.setItem(BLOCK_KEY, JSON.stringify(list));
    memory = null;
  } catch {
    memory = list;
  }
}
export const isBlocked = (uid: string): boolean => blockedList().some((b) => b.uid === uid);
export function block(uid: string, name: string): void {
  if (!uid) return;
  save([{ uid, name: name.slice(0, 40), at: Date.now() }, ...blockedList().filter((b) => b.uid !== uid)].slice(0, BLOCK_MAX));
}
export function unblock(uid: string): void {
  save(blockedList().filter((b) => b.uid !== uid));
}

// ---------- suspensão ----------

export interface Ban {
  until: number;
  reason: ReportReason;
  /** Número do caso, para contestar. */
  case: string;
}

/**
 * A suspensão deste jogador, ou null. Se não der para ler, segue: quem barra de verdade são as regras do banco, que
 * não deixam um suspenso criar sala nem entrar.
 */
export async function readBan(store: SignalStore): Promise<Ban | null> {
  const b = await store.get<Partial<Ban>>(`bans/${store.uid}`).catch(() => null);
  if (!b || typeof b.until !== 'number' || b.until <= Date.now()) return null;
  return { until: b.until, reason: REASONS.some((r) => r.id === b.reason) ? b.reason! : 'other', case: String(b.case ?? '') };
}

/** Contestação: uma por caso. false = não foi (já mandou, ou sem internet). */
export async function sendAppeal(store: SignalStore, ban: Ban, text: string): Promise<boolean> {
  const t = cleanText(text, APPEAL_MAX);
  if (!t || !ban.case) return false;
  return store.set(`appeals/${store.uid}/${ban.case}`, { text: t, at: store.stamp() }).then(
    () => true,
    () => false,
  );
}
