import { storageFailed } from './health';
import { LEVELS } from './level';

/**
 * Progresso do modo história, em vários saves (slots). Cada save guarda: fases concluídas,
 * dificuldade, falas já vistas e a data do último jogo. Fica no navegador de quem joga
 * (localStorage); sem ele, vale só enquanto a página estiver aberta.
 *
 * Modo livre (temporário, para testes): todas as fases abertas, vidas infinitas e nada salvo.
 */

export type Difficulty = 'easy' | 'normal' | 'hard';

export interface SaveData {
  /** Quantas fases principais foram concluídas (para a tela de saves). */
  completed: number;
  /** Fases concluídas (ids). O mundo é dividido em áreas e a ordem é livre entre elas. */
  done?: string[];
  difficulty: Difficulty;
  seen: string[];
  /** Presentes pegos por fase (id da fase → índices 0..2). */
  gifts?: Record<string, number[]>;
  /** Segredos achados (ex.: 'retro' = rolo de filme da fase em preto e branco). */
  secrets?: string[];
  /** Fases secretas concluídas. */
  secretDone?: string[];
  /** Acordo feito na luta dos Príncipes: quem voa com a caveira. */
  pact?: 'bat' | 'bee';
  /** Final visto: 'free' (enfrentou e venceu o Xamã) ou 'home' (voltou para casa com ele). */
  ending?: 'free' | 'home' | 'chosen';
  /** Item guardado na caixa de reserva (como no Mario), entre fases. */
  reserve?: string;
  /** Ouro para gastar no Empório e aprimoramentos comprados. */
  coins?: number;
  upgrades?: string[];
  /** Contadores (golpes, contras, transformações...) e conquistas desbloqueadas. */
  stats?: Record<string, number>;
  ach?: string[];
  /** Experiência acumulada (o nível sai dela; ver levelOf). */
  xp?: number;
  /** Dungeons concluídas (id da área): abrem o selo do rei daquela área. */
  dungeons?: string[];
  /** Melhorias permanentes do Ferreiro (id → nível). */
  smith?: Record<string, number>;
  /** Novo Jogo+: quantas vezes recomeçou depois de um final (inimigos mais fortes, mais ouro). */
  ngPlus?: number;
  /** Fases vencidas nas voltas anteriores (as habilidades delas continuam liberadas). */
  kept?: string[];
  /**
   * Ordem das áreas livres (id da área → tier), gravada na 1ª fase vencida ou na 1ª dungeon da
   * área (R2-11). Ausente = save de antes disso (areas.ts migra uma vez).
   */
  tiers?: Record<string, number>;
  /**
   * TEC-04: fases concluídas que esta versão do jogo não conhece (save de uma versão mais nova, ou
   * estragado). Não contam para nada, mas ficam guardadas: sanear nunca apaga o que a pessoa fez.
   */
  lost?: string[];
  /** Data do último jogo (ms). */
  updated: number;
}

export const SLOT_COUNT = 3;
const SLOT_KEY = 'skullshift.slot';
const saveKey = (n: number) => `skullshift.save.${n}`;
const TOTAL_LEVELS = LEVELS.filter((l) => !l.secret).length;

/**
 * Reserva em memória, caso o navegador não deixe salvar. Chave cuja última gravação falhou
 * (sem espaço, navegador bloqueando) é lida da memória: o localStorage ainda guarda o valor
 * velho, e ler de lá desfazia em silêncio o progresso da sessão.
 */
const memory = new Map<string, string>();
const failed = new Set<string>();

/**
 * TEC-03: textos já lidos do navegador, para não ir ao localStorage dezenas de vezes por abate.
 * Saem quando outra aba grava (evento `storage`) e quando a página volta a aparecer (parada em
 * segundo plano, ela pode ter perdido o evento). Sem esse evento (testes no Node), nada é guardado.
 */
const texts = new Map<string, string>();
const watching = ((): boolean => {
  try {
    if (typeof StorageEvent === 'undefined') return false;
    window.addEventListener('storage', (e) => (e.key === null ? texts.clear() : texts.delete(e.key)));
    for (const ev of ['pageshow', 'focus']) window.addEventListener(ev, () => texts.clear());
    document.addEventListener('visibilitychange', () => texts.clear());
    return true;
  } catch {
    return false;
  }
})();

/** Lê uma chave. `fresh`: direto do navegador (antes de gravar por cima). */
function read(key: string, fresh = false): string | null {
  if (failed.has(key)) return memory.get(key) ?? null;
  try {
    const known = fresh ? undefined : texts.get(key);
    const v = known ?? window.localStorage.getItem(key);
    if (v !== null) {
      if (watching) texts.set(key, v);
      return v;
    }
  } catch {
    /* sem armazenamento */
  }
  return memory.get(key) ?? null;
}
function write(key: string, value: string | null): void {
  if (value === null) memory.delete(key);
  else memory.set(key, value);
  texts.delete(key);
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
    failed.delete(key);
    if (watching && value !== null) texts.set(key, value);
  } catch (e) {
    failed.add(key);
    // Vale só nesta sessão; avisa (sem espaço ou navegador bloqueando).
    storageFailed(e);
  }
}

/**
 * Saves antigos (antes dos slots) viram o save 1, uma vez só: depois de copiado, a marca impede
 * que um save 1 apagado volte do save antigo.
 */
const MIGRATED = 'skullshift.migrated.v1';
let migrated = false;
function migrate(): void {
  // Uma vez por sessão basta: esta versão nunca grava nas chaves antigas.
  if (migrated) return;
  migrated = watching;
  if (read(MIGRATED) !== null) return;
  const old = read('skullshift.progress.v1');
  if (old === null) return;
  if (read(saveKey(1)) !== null) return write(MIGRATED, '1');
  let seen: string[] = [];
  try {
    seen = JSON.parse(read('skullshift.seen.v1') ?? '[]') as string[];
  } catch {
    /* ignora */
  }
  const diff = read('skullshift.difficulty.v1') === 'hard' ? 'hard' : 'normal';
  write(saveKey(1), JSON.stringify({ completed: Number(old) || 0, difficulty: diff, seen, updated: Date.now() } satisfies SaveData));
  // Só marca se o save 1 ficou gravado de verdade (sem espaço, o save antigo continua valendo).
  if (!failed.has(saveKey(1))) write(MIGRATED, '1');
}

const strs = (v: unknown): string[] => (Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string'))] : []);
const plain = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
/** Contadores: só números finitos. */
const nums = (v: unknown): Record<string, number> => {
  const out: Record<string, number> = {};
  if (plain(v)) for (const [k, x] of Object.entries(v)) if (typeof x === 'number' && Number.isFinite(x)) out[k] = x;
  return out;
};
/** Presentes por fase: só listas de índices. */
const giftMap = (v: unknown): Record<string, number[]> => {
  const out: Record<string, number[]> = {};
  if (plain(v)) for (const [k, x] of Object.entries(v)) if (Array.isArray(x)) out[k] = [...new Set(x.filter((i): i is number => Number.isInteger(i)))];
  return out;
};

/** Tiers das áreas: só inteiros de 0 a 99. */
const tierMap = (v: unknown): Record<string, number> => {
  const out: Record<string, number> = {};
  for (const [k, x] of Object.entries(nums(v))) if (Number.isInteger(x) && x >= 0 && x < 100) out[k] = x;
  return out;
};

/**
 * Quantia (ouro, XP, voltas): inteiro de 0 a um bilhão menos 1; infinito, negativo ou texto viram 0.
 * Fração arredonda para cima: sanear nunca tira de quem joga.
 */
const MAX_AMOUNT = 999_999_999;
const amount = (v: unknown): number => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(MAX_AMOUNT, Math.max(0, Math.ceil(n))) : 0;
};
/** Níveis do Ferreiro: inteiros de 0 a 99. */
const smithMap = (v: unknown): Record<string, number> => {
  const out = nums(v);
  for (const k of Object.keys(out)) out[k] = Math.min(99, Math.max(0, Math.floor(out[k])));
  return out;
};

/** Ids das fases principais e das secretas (refeito se a lista crescer: dungeon, Oficina, coop). */
let known = { n: -1, main: new Set<string>(), secret: new Set<string>() };
function levelIds(): typeof known {
  if (known.n !== LEVELS.length)
    known = { n: LEVELS.length, main: new Set(LEVELS.filter((l) => !l.secret).map((l) => l.id)), secret: new Set(LEVELS.filter((l) => l.secret).map((l) => l.id)) };
  return known;
}

/** O save n, lido na hora do navegador (objeto novo: mudar nele não muda o save). */
export function loadSlot(n: number): SaveData | null {
  migrate();
  const raw = read(saveKey(n), true);
  return raw ? parseSave(raw) : null;
}

/** Texto gravado → save saneado (null se não der para ler). */
function parseSave(raw: string): SaveData | null {
  try {
    const d = JSON.parse(raw) as Partial<SaveData> | null;
    if (!plain(d)) return null;
    const completed = Math.max(0, Math.min(LEVELS.filter((l) => !l.secret).length, Number(d.completed) || 0));
    // Saves antigos (antes das áreas): as N primeiras fases da lista contam como concluídas.
    const listed = Array.isArray(d.done) ? strs(d.done) : LEVELS.filter((l) => !l.secret).slice(0, completed).map((l) => l.id);
    // TEC-04: cada id vai para a sua lista; o que esta versão não conhece fica à parte, sem contar.
    const ids = levelIds();
    const all = [...new Set([...listed, ...strs(d.secretDone), ...strs(d.lost)])];
    const done = all.filter((id) => ids.main.has(id));
    const lost = all.filter((id) => !ids.main.has(id) && !ids.secret.has(id));
    return {
      completed: done.length,
      done,
      difficulty: d.difficulty === 'hard' || d.difficulty === 'easy' ? d.difficulty : 'normal',
      seen: strs(d.seen),
      gifts: giftMap(d.gifts),
      secrets: strs(d.secrets),
      secretDone: all.filter((id) => ids.secret.has(id)),
      pact: d.pact === 'bat' || d.pact === 'bee' ? d.pact : undefined,
      ending: d.ending === 'free' || d.ending === 'home' || d.ending === 'chosen' ? d.ending : undefined,
      reserve: typeof d.reserve === 'string' ? d.reserve : undefined,
      coins: amount(d.coins),
      upgrades: strs(d.upgrades),
      stats: nums(d.stats),
      ach: strs(d.ach),
      xp: amount(d.xp),
      dungeons: strs(d.dungeons),
      smith: smithMap(d.smith),
      ngPlus: amount(d.ngPlus),
      kept: strs(d.kept),
      tiers: plain(d.tiers) ? tierMap(d.tiers) : undefined,
      lost: lost.length ? lost : undefined,
      updated: Number(d.updated) || 0,
    };
  } catch {
    return null;
  }
}

function saveSlot(n: number, d: SaveData): void {
  write(saveKey(n), JSON.stringify({ ...d, updated: Date.now() }));
  // O objeto em memória foi mudado por quem gravou: a próxima leitura refaz a partir do texto.
  cache = undefined;
}

export function deleteSlot(n: number): void {
  write(saveKey(n), null);
}

/** Começa um jogo novo no save n (apaga o que havia). */
export function newSlot(n: number, difficulty: Difficulty): void {
  saveSlot(n, { completed: 0, difficulty, seen: [], tiers: {}, updated: Date.now() });
  useSlot(n);
}

export function useSlot(n: number): void {
  free = false;
  write(SLOT_KEY, String(n));
}

export function currentSlot(): number {
  const n = Number(read(SLOT_KEY));
  return n >= 1 && n <= SLOT_COUNT ? n : 1;
}

/** O último save analisado e o texto de que saiu: o mesmo texto não é analisado de novo. */
let cache: { raw: string; data: SaveData } | undefined;
function cached(fresh: boolean): SaveData {
  migrate();
  const raw = read(saveKey(currentSlot()), fresh);
  if (raw && cache?.raw === raw) return cache.data;
  const data = raw ? parseSave(raw) : null;
  if (!raw || !data) return { completed: 0, difficulty: 'normal', seen: [], tiers: {}, updated: Date.now() };
  cache = { raw, data };
  return data;
}

/** Save em uso, só para consultar (um vazio se ainda não houver). Não mude o objeto: use `edit`. */
function current(): Readonly<SaveData> {
  return free ? freeSave : cached(false);
}

/** Save em uso para mudar e gravar: confere o navegador antes, para não apagar o que outra aba gravou. */
function edit(): SaveData {
  return free ? freeSave : cached(true);
}

// ---------- modo livre ----------

let free = false;
const freeSave: SaveData = { completed: TOTAL_LEVELS - 1, difficulty: 'normal', seen: ['first-shift'], coins: 300, updated: 0 };

export function setFreePlay(on: boolean): void {
  free = on;
}

export function isFreePlay(): boolean {
  return free;
}

// ---------- consultas do jogo ----------

export function completedCount(): number {
  return current().done?.length ?? 0;
}

/** A fase (id) já foi concluída neste save? */
export function isSecretDone(id: string): boolean {
  return !!current().secretDone?.includes(id);
}

export function isDone(id: string): boolean {
  return (current().done ?? []).includes(id);
}

/** Fases principais (as secretas ficam no fim de LEVELS e não contam na sequência). */
export const MAIN_COUNT = LEVELS.filter((l) => !l.secret).length;

/** Marca a fase como concluída (libera a seguinte). No modo livre, não salva nada. */
export function completeLevel(index: number): void {
  const lv = LEVELS[index];
  if (free || !lv) return;
  const d = edit();
  if (lv?.secret) d.secretDone = [...new Set([...(d.secretDone ?? []), lv.id])];
  else {
    d.done = [...new Set([...(d.done ?? []), lv.id])];
    d.completed = d.done.length;
  }
  saveSlot(currentSlot(), d);
  for (const cb of doneHooks) cb(lv.id);
}

/** Avisados quando uma fase é concluída (areas.ts grava o tier da área; sem import circular). */
const doneHooks: ((id: string) => void)[] = [];
export function onLevelDone(cb: (id: string) => void): void {
  doneHooks.push(cb);
}

/** Tiers gravados das áreas livres (undefined = save antigo, ainda sem a ordem). */
export function savedTiers(): Record<string, number> | undefined {
  if (free) return {};
  const t = current().tiers;
  return t ? { ...t } : undefined;
}

/** Grava o tier de várias áreas de uma vez (as que já têm tier não mudam). No modo livre, nada. */
export function saveTiers(add: Record<string, number>): void {
  if (free) return;
  const d = edit();
  const t = { ...(d.tiers ?? {}) };
  for (const [k, v] of Object.entries(add)) if (t[k] === undefined) t[k] = v;
  d.tiers = t;
  saveSlot(currentSlot(), d);
}

/** Presentes já pegos nesta fase. */
export function giftsOf(levelId: string): number[] {
  return [...(current().gifts?.[levelId] ?? [])];
}

export function markGift(levelId: string, i: number): void {
  const d = edit();
  const g = { ...(d.gifts ?? {}) };
  g[levelId] = [...new Set([...(g[levelId] ?? []), i])];
  d.gifts = g;
  if (!free) saveSlot(currentSlot(), d);
}

/** Segredos (o rolo de filme abre a fase em preto e branco). */
export function hasSecret(id: string): boolean {
  return isFreePlay() || (current().secrets ?? []).includes(id);
}

export function findSecret(id: string): void {
  const d = edit();
  if ((d.secrets ?? []).includes(id)) return;
  d.secrets = [...(d.secrets ?? []), id];
  if (!free) saveSlot(currentSlot(), d);
}

/** Acordo dos Príncipes ('bat' = poupou o morcego, 'bee' = derrotou o morcego). Modo livre: morcego. */
export function getPact(): 'bat' | 'bee' {
  return current().pact ?? 'bat';
}

/** Novo Jogo+ em que está (0 = primeira volta). */
export function ngPlus(): number {
  return free ? 0 : (current().ngPlus ?? 0);
}

/** Fase vencida numa volta anterior (Novo Jogo+). */
export function wasDone(id: string): boolean {
  return !free && (current().kept ?? []).includes(id);
}

/**
 * Novo Jogo+: a história recomeça do zero no mesmo save (fases, dungeons, acordo e final), mas
 * ficam o nível, o ouro, os aprimoramentos, o Ferreiro, as conquistas e as habilidades.
 */
export function startNewGamePlus(): void {
  if (free) return;
  const d = edit();
  saveSlot(currentSlot(), {
    ...d,
    kept: [...new Set([...(d.kept ?? []), ...(d.done ?? [])])],
    ngPlus: (d.ngPlus ?? 0) + 1,
    completed: 0,
    done: [],
    secretDone: [],
    gifts: {},
    dungeons: [],
    // Nova volta, nova ordem livre das áreas.
    tiers: {},
    pact: undefined,
    ending: undefined,
  });
}

export function getEnding(): 'free' | 'home' | 'chosen' | undefined {
  return current().ending;
}

export function setEnding(e: 'free' | 'home' | 'chosen'): void {
  const d = edit();
  d.ending = e;
  if (!free) saveSlot(currentSlot(), d);
}

/** O mundo ficou livre do Xamã (final livre ou o final secreto dos escolhidos). */
export const worldFree = (): boolean => getEnding() === 'free' || getEnding() === 'chosen';

export function getCoins(): number {
  return current().coins ?? 0;
}

/** Soma (ou gasta, se negativo) ouro. No modo livre vale só enquanto a página está aberta. */
export function addCoins(n: number): void {
  const d = edit();
  d.coins = amount((d.coins ?? 0) + (Number.isFinite(n) ? n : 0));
  if (!free) saveSlot(currentSlot(), d);
}

export function ownedUpgrades(): string[] {
  return [...(current().upgrades ?? [])];
}

export function saveUpgrade(id: string): void {
  const d = edit();
  d.upgrades = [...new Set([...(d.upgrades ?? []), id])];
  if (!free) saveSlot(currentSlot(), d);
}

export function getStat(k: string): number {
  return current().stats?.[k] ?? 0;
}

/** Soma um contador (não salva no modo livre). */
export function addStat(k: string, n = 1): void {
  if (free) return;
  const d = edit();
  d.stats = { ...(d.stats ?? {}), [k]: (d.stats?.[k] ?? 0) + n };
  saveSlot(currentSlot(), d);
}

/** Apaga os contadores cujo nome passa no filtro (não mexe em nada no modo livre). */
export function dropStats(drop: (k: string) => boolean): void {
  if (free) return;
  const d = edit();
  const keys = Object.keys(d.stats ?? {}).filter(drop);
  if (!keys.length) return;
  const stats = { ...(d.stats ?? {}) };
  for (const k of keys) delete stats[k];
  d.stats = stats;
  saveSlot(currentSlot(), d);
}

export function hasAch(id: string): boolean {
  return !!current().ach?.includes(id);
}

/** Marca a conquista; devolve true se é nova. */
export function unlockAch(id: string): boolean {
  if (free || hasAch(id)) return false;
  const d = edit();
  d.ach = [...(d.ach ?? []), id];
  saveSlot(currentSlot(), d);
  return true;
}

export function getReserve(): string | undefined {
  return current().reserve;
}

export function setReserve(item: string | undefined): void {
  const d = edit();
  d.reserve = item;
  if (!free) saveSlot(currentSlot(), d);
}

export function hasPact(): boolean {
  return !!current().pact;
}

export function setPact(p: 'bat' | 'bee'): void {
  const d = edit();
  d.pact = p;
  if (!free) saveSlot(currentSlot(), d);
}

/** Falas que só aparecem uma vez (primeira transformação, primeira vez em cada forma). */
export function hasSeen(key: string): boolean {
  return current().seen.includes(key);
}

export function unmarkSeen(key: string): void {
  const d = edit();
  if (!d.seen.includes(key)) return;
  d.seen = d.seen.filter((k) => k !== key);
  if (!free) saveSlot(currentSlot(), d);
}

export function markSeen(key: string): void {
  const d = edit();
  if (d.seen.includes(key)) return;
  d.seen.push(key);
  if (!free) saveSlot(currentSlot(), d);
}

export function getDifficulty(): Difficulty {
  return current().difficulty;
}

/**
 * Quantas mortes a fase aguenta antes de recomeçar do início (Infinity = vidas infinitas).
 * Normal: na 6ª morte ("morreu mais de 5 vezes"). Difícil: na 3ª.
 * A fase 1 é de aprendizado e o modo livre é para testes: nunca recomeçam.
 */
export function deathLimit(level: number, d: Difficulty = getDifficulty()): number {
  if (level === 0 || free) return Infinity;
  // Vela Extra e Vela Dupla (Empório): uma vida a mais cada.
  // Fácil: 10 vidas · Padrão: 6 · Difícil: 3.
  return (d === 'hard' ? 3 : d === 'easy' ? 10 : 6) + ['candle', 'candle2'].filter((id) => current().upgrades?.includes(id)).length;
}

// ---------- nível e experiência ----------

/** Nível máximo. */
export const MAX_LEVEL = 30;

/** XP total para chegar ao nível L (nível 1 = 0). Cresce em curva: 60, 180, 360, 600... */
export function xpForLevel(l: number): number {
  return 30 * (l - 1) * l;
}

export function levelOf(xp: number): number {
  let l = 1;
  while (l < MAX_LEVEL && xp >= xpForLevel(l + 1)) l++;
  return l;
}

export function getXp(): number {
  return current().xp ?? 0;
}

export function getLevel(): number {
  return levelOf(getXp());
}

/** Ouro da história com o bônus do Novo Jogo+ (×1,5, para cima). */
export function storyGold(n: number): number {
  return ngPlus() ? Math.ceil(n * 1.5) : n;
}

/** Progresso dentro do nível atual (0..1) e quanto falta para o próximo. */
export function levelProgress(xp = getXp()): { level: number; into: number; need: number; frac: number } {
  const level = levelOf(xp);
  if (level >= MAX_LEVEL) return { level, into: 0, need: 0, frac: 1 };
  const a = xpForLevel(level);
  const b = xpForLevel(level + 1);
  return { level, into: xp - a, need: b - a, frac: (xp - a) / (b - a) };
}

/** Soma XP; devolve quantos níveis subiu (0 se nenhum). No modo livre vale só na sessão. */
export function addXp(n: number): number {
  const d = edit();
  const before = levelOf(d.xp ?? 0);
  d.xp = amount((d.xp ?? 0) + (Number.isFinite(n) ? Math.round(n) : 0));
  if (!free) saveSlot(currentSlot(), d);
  return levelOf(d.xp) - before;
}

// ---------- dungeons ----------

export function isDungeonDone(area: string): boolean {
  return free || !!current().dungeons?.includes(area);
}

export function markDungeonDone(area: string): void {
  const d = edit();
  d.dungeons = [...new Set([...(d.dungeons ?? []), area])];
  if (!free) saveSlot(currentSlot(), d);
}

// ---------- Ferreiro (melhorias permanentes das dungeons) ----------

export function smithLevel(id: string): number {
  return current().smith?.[id] ?? 0;
}

/** Compra o próximo nível (se tiver ouro); devolve true se comprou. */
export function buySmith(id: string, cost: number): boolean {
  const d = edit();
  if ((d.coins ?? 0) < cost) return false;
  d.coins = (d.coins ?? 0) - cost;
  d.smith = { ...(d.smith ?? {}), [id]: (d.smith?.[id] ?? 0) + 1 };
  if (!free) saveSlot(currentSlot(), d);
  return true;
}

// ---------- dungeon em andamento (sobrevive a fechar a página) ----------

const runKey = () => `skullshift.run.${free ? 'free' : currentSlot()}`;

export function saveRunData(json: string | null): void {
  write(runKey(), json);
}

export function loadRunData(): string | null {
  return read(runKey());
}
