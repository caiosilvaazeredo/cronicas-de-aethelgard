/**
 * Mundos do criador (item 6 da Oficina): até 4 mundos com até 5 fases cada, em ordem, jogados como
 * uma campanha pequena. Cada mundo é uma lista de uids de fases guardadas neste navegador (minhas
 * ou baixadas); fica só aqui, em `localStorage` (`skullshift.maker.worlds.v1`), sem código.
 *
 * Progresso: `won` = quantas fases seguidas, desde a primeira, já foram vencidas dentro do mundo.
 * A fase `i` abre quando `i <= won` (a primeira sempre). Vencer a fase `won` sobe `won`.
 *
 * Partida (igual ao desafio sem fim): vive só na memória. O hub começa (`worldBegin`), o jogo
 * pergunta `worldCurrent()` e, na vitória, chama `worldWin()` para saber a próxima fase.
 * Módulo puro sobre `MakerWorld[]` + `readWorlds`/`writeWorlds`.
 */

export const WORLDS_KEY = 'skullshift.maker.worlds.v1';
export const WORLDS_MAX = 4;
export const WORLD_LEVELS_MAX = 5;
export const WORLD_NAME_MAX = 24;

export interface MakerWorld {
  /** `w1`…`w4` (estável; a posição na lista é a ordem no hub). */
  id: string;
  name: string;
  /** Uids das fases, em ordem (sem repetir dentro do mundo; a mesma fase pode estar em dois mundos). */
  levels: string[];
  /** Fases vencidas em sequência (0 a `levels.length`). */
  won: number;
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Nome limpo (sem quebras, até 24 letras); vazio → `Mundo N`. */
export function worldName(v: unknown, n: number): string {
  const s = typeof v === 'string' ? Array.from(v.replace(/\s+/g, ' ').trim()).slice(0, WORLD_NAME_MAX).join('').trim() : '';
  return s || `Mundo ${n}`;
}

/**
 * Mundos limpos. `exists(uid)` diz se a fase ainda está guardada: fases apagadas saem do mundo (e o
 * progresso fica preso ao novo tamanho). Até 4 mundos, ids `w1`–`w4` sem repetir, até 5 fases cada.
 */
export function saneWorlds(v: unknown, exists: (uid: string) => boolean = () => true): MakerWorld[] {
  if (!Array.isArray(v)) return [];
  const out: MakerWorld[] = [];
  for (const x of v) {
    if (out.length >= WORLDS_MAX) break;
    if (!isObj(x) || typeof x.id !== 'string' || !/^w[1-4]$/.test(x.id) || out.some((w) => w.id === x.id)) continue;
    const levels: string[] = [];
    let won = typeof x.won === 'number' && Number.isFinite(x.won) ? Math.max(0, Math.round(x.won)) : 0;
    const raw = Array.isArray(x.levels) ? x.levels : [];
    raw.forEach((u, i) => {
      const ok = typeof u === 'string' && u.length > 0 && u.length <= 40 && !levels.includes(u) && levels.length < WORLD_LEVELS_MAX;
      if (ok && exists(u)) levels.push(u);
      // Fase que saiu antes do ponto vencido: o progresso recua junto (ninguém pula fase).
      else if (i < won) won = Math.max(0, won - 1);
    });
    out.push({ id: x.id, name: worldName(x.name, out.length + 1), levels, won: Math.min(won, levels.length) });
  }
  return out;
}

/** Mundo novo (no fim). Null com 4 mundos. */
export function worldAdd(list: MakerWorld[], name: string): { list: MakerWorld[]; world: MakerWorld } | null {
  if (list.length >= WORLDS_MAX) return null;
  const id = ['w1', 'w2', 'w3', 'w4'].find((i) => !list.some((w) => w.id === i))!;
  const world: MakerWorld = { id, name: worldName(name, list.length + 1), levels: [], won: 0 };
  return { list: [...list, world], world };
}

export function worldRemove(list: MakerWorld[], id: string): MakerWorld[] {
  return list.filter((w) => w.id !== id);
}

export function worldRename(list: MakerWorld[], id: string, name: string): MakerWorld[] {
  return list.map((w, i) => (w.id === id ? { ...w, name: worldName(name, i + 1) } : w));
}

/**
 * Troca as fases do mundo (ordem nova). Repetidas e além de 5 saem. O progresso volta a 0 se a
 * ordem das fases já vencidas mudou; senão fica (acrescentar fase no fim não apaga o progresso).
 */
export function worldSetLevels(list: MakerWorld[], id: string, uids: string[]): MakerWorld[] {
  return list.map((w) => {
    if (w.id !== id) return w;
    const levels = uids.filter((u, i) => typeof u === 'string' && u && uids.indexOf(u) === i).slice(0, WORLD_LEVELS_MAX);
    const keep = w.levels.slice(0, w.won).every((u, i) => levels[i] === u);
    return { ...w, levels, won: keep ? Math.min(w.won, levels.length) : 0 };
  });
}

/** A fase `i` do mundo pode ser jogada? (a primeira sempre; as outras depois de vencer a anterior). */
export function worldOpen(w: MakerWorld, i: number): boolean {
  return i >= 0 && i < w.levels.length && i <= w.won;
}

/** Mundo completo (todas as fases vencidas, e tem pelo menos uma)? */
export function worldDone(w: MakerWorld): boolean {
  return w.levels.length > 0 && w.won >= w.levels.length;
}

// ---------- armazenamento ----------

/** Cópia do texto dos mundos que não deu para ler (O1): nada grava por cima dele. */
export const WORLDS_BAK = `${WORLDS_KEY}.bak`;
/** Texto ilegível sem cópia: não gravar até haver. */
let worldsBlocked = false;

/** Copia o texto ilegível para `.bak` (ou uma chave própria do texto, se a `.bak` já guarda outro). */
function backupWorlds(raw: string): boolean {
  try {
    const ls = window.localStorage;
    const cur = ls.getItem(WORLDS_BAK);
    if (cur === raw) return true;
    let h = 0x811c9dc5;
    for (let i = 0; i < raw.length; i++) h = Math.imul(h ^ raw.charCodeAt(i), 0x01000193) >>> 0;
    const dst = cur === null ? WORLDS_BAK : `${WORLDS_BAK}.${h.toString(36)}`;
    if (ls.getItem(dst) !== raw) ls.setItem(dst, raw);
    return ls.getItem(dst) === raw;
  } catch {
    return false;
  }
}

/**
 * Mundos guardados. `exists` como em `saneWorlds`: passe também as fases guardadas à parte
 * (`makerHeld`) para que uma fase que esta versão não abre não saia do mundo na próxima gravação.
 */
export function readWorlds(exists?: (uid: string) => boolean): MakerWorld[] {
  worldsBlocked = false;
  let raw: string | null;
  try {
    raw = window.localStorage.getItem(WORLDS_KEY);
  } catch {
    return [];
  }
  if (!raw) return [];
  let v: unknown;
  try {
    v = JSON.parse(raw);
  } catch {
    v = undefined;
  }
  if (!Array.isArray(v)) {
    worldsBlocked = !backupWorlds(raw);
    return [];
  }
  return saneWorlds(v, exists);
}

/** Falso se o armazenamento recusou (ou se o texto guardado não deu para ler nem copiar). */
export function writeWorlds(list: MakerWorld[]): boolean {
  if (worldsBlocked) return false;
  try {
    window.localStorage.setItem(WORLDS_KEY, JSON.stringify(saneWorlds(list)));
    return true;
  } catch {
    return false;
  }
}

// ---------- partida (memória) ----------

export interface WorldRun {
  id: string;
  name: string;
  levels: string[];
  pos: number;
}

let run: WorldRun | null = null;
let last: { id: string; name: string; done: boolean; reached: number } | null = null;

/** Começa o mundo na fase `i` (precisa estar aberta). Null se não dá. */
export function worldBegin(w: MakerWorld, i: number): WorldRun | null {
  if (!worldOpen(w, i)) return null;
  run = { id: w.id, name: w.name, levels: [...w.levels], pos: i };
  last = null;
  return run;
}

export function worldRun(): WorldRun | null {
  return run;
}

/** Uid da fase em jogo no mundo (ou null fora de um mundo). */
export function worldCurrent(): string | null {
  return run ? (run.levels[run.pos] ?? null) : null;
}

/** Linha do alto do jogo: nome do mundo e "fase i de n" (o jogo traduz). */
export function worldLine(): { name: string; at: number; of: number } | null {
  return run ? { name: run.name, at: run.pos + 1, of: run.levels.length } : null;
}

/**
 * Venceu a fase atual do mundo: grava o progresso (`won` sobe se era a fase da frente) e anda.
 * `next` = uid da próxima fase (o jogo monta e começa), ou null quando o mundo acabou (`done`).
 * `store` permite testar sem `localStorage`.
 */
export function worldWin(store: { read: () => MakerWorld[]; write: (l: MakerWorld[]) => boolean } = { read: () => readWorlds(), write: writeWorlds }): { next: string | null; done: boolean } {
  if (!run) return { next: null, done: false };
  const list = store.read();
  const w = list.find((x) => x.id === run!.id);
  if (w && w.levels[run.pos] === run.levels[run.pos] && run.pos === w.won) {
    store.write(list.map((x) => (x === w ? { ...w, won: Math.min(w.levels.length, w.won + 1) } : x)));
  }
  run.pos += 1;
  const next = run.levels[run.pos] ?? null;
  if (!next) {
    last = { id: run.id, name: run.name, done: true, reached: run.levels.length };
    run = null;
    return { next: null, done: true };
  }
  return { next, done: false };
}

/** Saiu do mundo (pausa → Oficina, fim): encerra a partida. O hub lê o resumo com `worldTakeResult`. */
export function worldEnd(): void {
  if (run) last = { id: run.id, name: run.name, done: false, reached: run.pos };
  run = null;
}

/** Resumo da última partida de mundo (uma vez só), para o hub mostrar. */
export function worldTakeResult(): { id: string; name: string; done: boolean; reached: number } | null {
  const r = last;
  last = null;
  return r;
}
