/**
 * Confere uma edição de fase que veio de fora (código SKS1 colado, arquivo importado, rascunho
 * guardado no navegador, arquivo publicado no GitHub) antes de ela entrar no jogo. Uma edição com
 * formato errado derrubaria a fase toda vez que o jogo abre (o rascunho fica guardado).
 *
 * Regra: o que tem formato errado em uma lista sai (só aquele item); o que a fase não funciona sem
 * (cenários, chave, porta e presentes do quebra-cabeça) com formato errado recusa a edição inteira.
 */
import type { Editable, LevelProps } from './model';
import { cleanLine, saneDesc, saneGoal, saneShare, saneTags } from './goals';
import { saneLight, saneMusic } from './mood';
import { saneTriggers } from './triggers';
import { saneChests, saneFoe } from './combos';

/* eslint-disable @typescript-eslint/no-explicit-any */
const isObj = (v: unknown): v is Record<string, any> => typeof v === 'object' && v !== null && !Array.isArray(v);
const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const prim = (v: unknown) => v === null || v === undefined || ['string', 'number', 'boolean'].includes(typeof v);

/** Inteiro entre `lo` e `hi` (limites dos cenários: 20 tiles de largura, alturas de -2 a 9). */
const int = (v: unknown, lo: number, hi: number): boolean => Number.isInteger(v) && (v as number) >= lo && (v as number) <= hi;
const TILE_MAX = 19;
/** Tiles de um cenário. */
const SCREEN_TILES = 20;
const H_MIN = -2;
const H_MAX = 9;
/**
 * Altura (OR2-03): finita, múltipla de 0,25, de -2 a 9. As fases do coop usam meias alturas e
 * quartos (`[0,5,4.5]`, `[2,12,5.75]`); tile, comprimento e altura do portão continuam inteiros.
 */
const hgt = (v: unknown): boolean => num(v) && Number.isInteger(v * 4) && v >= H_MIN && v <= H_MAX;
const optH = (v: unknown): boolean => v === undefined || v === null || hgt(v);
/** Ids de inimigo, enfeite e item (mesma regra de `combos.ts`). */
const ID_RE = /^[a-z][a-z0-9_]{1,23}$/;
/** Nome curto (porta, grupo de alavanca): 1 a 24 letras, sem controle nem formatação invisível. */
const label = (v: unknown): v is string => typeof v === 'string' && v.length >= 1 && v.length <= 24 && !/[\p{Cc}\p{Cf}]/u.test(v);

/** Tetos de texto (MPOA-03): nome, abertura, vitória e placa. */
export const TEXT_MAX = { name: 40, intro: 120, winText: 80, sign: 80 } as const;
/** Linhas da placa do cenário (as do jogo usam até 3). */
export const SIGN_LINES = 4;
/** Tetos de peças por cenário (MPOA-02), acima do maior cenário do jogo. */
export const SCREEN_CAPS = { segments: 30, floats: 30, deco: 40, enemies: 24, storyItems: 24, versusItems: 24, hangers: 12 } as const;
/** Tamanho máximo de uma edição já limpa (as fases do jogo têm poucos KB). */
export const EDIT_MAX_CHARS = 96 * 1024;

/** Tupla com os `n` primeiros números e o resto valores simples. */
const tup = (v: unknown, n: number): v is any[] => Array.isArray(v) && v.length >= n && v.slice(0, n).every(num) && v.every(prim);
/** Tupla [número, texto, altura?] (inimigo, enfeite, item, placa). */
const named = (v: unknown): v is any[] => Array.isArray(v) && v.length >= 2 && num(v[0]) && typeof v[1] === 'string' && (v[2] === undefined || v[2] === null || num(v[2])) && v.every(prim);
/** Peça de cenário: tile inteiro de 0 a 19, id válido e altura (se houver) de -2 a 9. */
const piece = (v: unknown): v is any[] => named(v) && int(v[0], 0, TILE_MAX) && ID_RE.test(v[1]) && optH(v[2]);
/** Números depois do 3º (MPOA2-01): inteiros de -2 a 40, no máximo 3 deles. */
const TAIL_MAX = 6;
/** Lugar [cenário, tile, altura, ...] dentro de uma fase de `n` cenários. */
const spot = (v: unknown, n: number): v is any[] =>
  Array.isArray(v) && v.length >= 3 && v.length <= TAIL_MAX && int(v[0], 0, n - 1) && int(v[1], 0, TILE_MAX) && hgt(v[2]) && v.slice(3).every((x) => int(x, -2, 40));
/** Lugar [cenário, tile, altura, x] com o 4º campo conferido por `ok` (esquema por lista do quebra-cabeça). */
const spot4 = (ok: (x: unknown) => boolean) => (v: unknown, n: number): boolean => Array.isArray(v) && v.length === 4 && spot(v.slice(0, 3), n) && ok(v[3]);
/** Tempo de alavanca/vela (MPOA2-07): inteiro de 500 a 30 000 ms (o mesmo do editor). */
const msOk = (v: unknown): boolean => int(v, 500, 30000);

function list(v: unknown, ok: (x: unknown) => boolean, max = Infinity): unknown[] | undefined {
  return Array.isArray(v) ? v.filter(ok).slice(0, max) : undefined;
}

/** Trecho de chão ou plataforma: [tile, comprimento, altura?] (tile 0–19 e comprimento 1–40 inteiros; altura -2–9 em quartos). */
const seg = (x: unknown): boolean => {
  if (!tup(x, 2) || (x as any[]).length > 3) return false;
  const [t, n, h] = x as any[];
  return int(t, 0, TILE_MAX) && int(n, 1, 40) && (h === undefined || hgt(h));
};

/**
 * Esquema de cada lista do quebra-cabeça (MPOA2-01): o 4º/5º campo vira laço, escala ou textura em
 * `puzzle.ts`, então tem teto. O item fora do esquema sai. Árvore e caranguejo seguem os limites do
 * editor (1–10) com folga.
 */
const PUZZLE_LISTS: Record<string, (v: unknown, n: number) => boolean> = {
  gates: (v, n) => Array.isArray(v) && v.length === 5 && spot(v.slice(0, 3), n) && int(v[3], 1, 9) && typeof v[4] === 'string' && ID_RE.test(v[4]),
  ladders: spot4(hgt),
  trees: spot4((x) => int(x, 1, 10)),
  crabs: spot4((x) => int(x, 1, 20)),
  blocks: spot4((x) => x === 'red' || x === 'blue'),
  plates: spot4((x) => typeof x === 'string' && ID_RE.test(x)),
  springs: spot,
  switches: spot,
  stones: spot,
  sheep: spot,
};
/** Chaves simples conhecidas (o resto sai, MPOA2-07). */
const PUZZLE_FLAGS = new Set(['keyOnCrab']);
const HAUNT_FLAGS = new Set(['dark', 'torches']);

/** Campos de cada objeto da casa assombrada e o que cada um aceita (campo estranho sai; campo conhecido com valor errado tira o objeto). */
const DOOR_SYMBOLS = new Set(['moon', 'redmoon', 'sun', 'star', 'skull']);
const isBool = (v: unknown) => typeof v === 'boolean';
const HAUNT_FIELDS: Record<string, Record<string, (v: unknown) => boolean>> = {
  doors: { id: label, to: label, symbol: (v) => typeof v === 'string' && DOOR_SYMBOLS.has(v), trick: isBool, exit: isBool },
  levers: { group: label, ms: msOk },
  ghostFloors: { n: (v) => int(v, 1, 40), group: label },
  crumbles: { n: (v) => int(v, 1, 40) },
  candles: { big: isBool },
};
const HAUNT_REQUIRED: Record<string, string[]> = { doors: ['id'] };

/** Objeto da casa assombrada limpo (cenário/tile/altura dentro da fase e campos do esquema) ou null. */
function hauntObj(kind: string, v: unknown, n: number): Record<string, unknown> | null {
  if (!isObj(v) || !int(v.screen, 0, n - 1) || !int(v.tile, 0, TILE_MAX) || !(v.h === undefined || hgt(v.h))) return null;
  const fields = HAUNT_FIELDS[kind];
  const out: Record<string, unknown> = {};
  for (const [k, x] of Object.entries(v)) {
    if (k === 'screen' || k === 'tile' || k === 'h') out[k] = x;
    else if (fields[k]) {
      if (x === undefined) continue;
      if (!fields[k](x)) return null;
      out[k] = x;
    }
  }
  for (const k of HAUNT_REQUIRED[kind] ?? []) if (out[k] === undefined) return null;
  return out;
}

/** Fundo (MPOA2-07): limites largos para o que o editor faz (colina usa `s` como largura em px). */
const BD_KINDS = ['cloud', 'hill', 'house', 'tree', 'dead_tree', 'sail', 'brace', 'web'];
const inR = (v: unknown, lo: number, hi: number) => num(v) && v >= lo && v <= hi;
const bdItem = (it: unknown): it is Record<string, unknown> =>
  isObj(it) &&
  BD_KINDS.includes(it.k as string) &&
  inR(it.x, -2000, 51200 + 2000) &&
  inR(it.y, -2000, 2000) &&
  inR(it.f, 0.05, 1) &&
  (it.s === undefined || (it.k === 'hill' ? inR(it.s, 20, 1600) : inR(it.s, 0.05, 4))) &&
  (it.v === undefined || inR(it.v, -400, 400));

/**
 * MPOA3-01: tiles que os trechos de chão (ou as plataformas) de um cenário cobrem, no máximo. O editor
 * cobre no máximo 20 (um por coluna); as fases do jogo também.
 */
export const SCREEN_TILES_MAX = 40;
/** MPOA3-01: inimigos na fase inteira (as do jogo têm até ~20; 24 × 40 cenários travavam a aba). */
export const LEVEL_ENEMIES_MAX = 200;

/**
 * MPOA3-01 ("bomba de peças"): trechos limpos sem sobreposição e com teto. Trechos da mesma altura
 * que se cobrem viram um só (o jogo só junta os encostados, e cada sobreposto era desenhado e tinha
 * física de novo); o que passa do fim da fase (`end`, em tiles a partir do começo do cenário) é
 * cortado; e o total coberto fica em `SCREEN_TILES_MAX`. Lista sem nada disso volta intacta.
 */
function unlap(l: unknown[], end: number): unknown[] {
  const segs = l as number[][];
  const hOf = (x: number[]) => x[2] ?? 0;
  let overlap = false;
  for (let i = 0; i < segs.length && !overlap; i++) {
    for (let j = i + 1; j < segs.length; j++) {
      const a = segs[i];
      const b = segs[j];
      if (hOf(a) === hOf(b) && a[0] < b[0] + b[1] && b[0] < a[0] + a[1]) {
        overlap = true;
        break;
      }
    }
  }
  let out: number[][] = segs;
  if (overlap) {
    // Une por altura, na ordem em que cada altura aparece (a forma da altura é a do 1º trecho dela).
    const groups = new Map<number, { form: number[]; iv: Array<[number, number]> }>();
    for (const x of segs) {
      const g = groups.get(hOf(x)) ?? { form: x, iv: [] };
      g.iv.push([x[0], x[0] + x[1]]);
      groups.set(hOf(x), g);
    }
    out = [];
    for (const { form, iv } of groups.values()) {
      iv.sort((a, b) => a[0] - b[0]);
      const merged: Array<[number, number]> = [];
      for (const [a, b] of iv) {
        const last = merged[merged.length - 1];
        if (last && a < last[1]) last[1] = Math.max(last[1], b);
        else merged.push([a, b]);
      }
      for (const [a, b] of merged) {
        // Trecho tem até 40 tiles: o que passa vira outro, encostado.
        for (let t = a; t < b; t += 40) {
          const n = Math.min(40, b - t);
          out.push(form.length > 2 ? [t, n, form[2]] : [t, n]);
        }
      }
    }
  }
  // Fim da fase e teto de tiles cobertos (o resto sai; o último pode encurtar).
  let left = SCREEN_TILES_MAX;
  let changed = out !== segs;
  const kept: number[][] = [];
  for (const x of out) {
    const n = Math.min(x[1], end - x[0], left);
    if (x[0] >= end || n < 1) {
      changed = true;
      continue;
    }
    if (n !== x[1]) {
      changed = true;
      kept.push(x.length > 2 ? [x[0], n, x[2]] : [x[0], n]);
    } else kept.push(x);
    left -= n;
  }
  return changed ? kept : l;
}

function screen(v: unknown, end = Infinity): Record<string, unknown> | null {
  if (!isObj(v)) return null;
  const out: Record<string, unknown> = { segments: unlap(list(v.segments, seg, SCREEN_CAPS.segments) ?? [], end) };
  const floats = list(v.floats, seg, SCREEN_CAPS.floats);
  if (floats) out.floats = unlap(floats, end);
  for (const k of ['deco', 'enemies', 'storyItems', 'versusItems'] as const) {
    const l = list(v[k], piece, SCREEN_CAPS[k]);
    // Inimigos (item 12): asas e item carregado limpos; combinação sem sentido sai (o inimigo fica).
    if (l) out[k] = k === 'enemies' ? l.map((t) => saneFoe(t as unknown[])) : l;
  }
  const hangers = list(v.hangers, (x) => int(x, 0, TILE_MAX), SCREEN_CAPS.hangers);
  if (hangers) out.hangers = hangers;
  if (named(v.sign) && int(v.sign[0], 0, TILE_MAX)) {
    const t = cleanLine(v.sign[1], TEXT_MAX.sign, SIGN_LINES);
    if (t) out.sign = [v.sign[0], t];
  }
  return out;
}

/** Propriedades simples (texto ou sim/não); `goal`, `desc`, `tags`, `share`, `music` e `light` têm limpeza própria. */
const PROP_TYPES: Record<Exclude<keyof LevelProps, 'goal' | 'desc' | 'tags' | 'share' | 'music' | 'light'>, 'string' | 'boolean'> = {
  name: 'string',
  intro: 'string',
  winText: 'string',
  theme: 'string',
  tiles: 'string',
  clearToAdvance: 'boolean',
  swamp: 'boolean',
  ember: 'boolean',
};

/** Partes do quebra-cabeça: tuplas com cenário, tile e altura; chave, porta e presentes obrigatórios. */
function puzzle(v: unknown, n: number): Record<string, unknown> | null {
  if (!isObj(v)) return null;
  const out: Record<string, unknown> = {};
  for (const [k, x] of Object.entries(v)) {
    if (k === 'key' || k === 'door') {
      if (!spot(x, n)) return null;
      out[k] = x;
    } else if (k === 'gifts') {
      if (!Array.isArray(x) || x.length !== 3 || !x.every((g) => spot(g, n))) return null;
      out[k] = x;
    } else if (PUZZLE_LISTS[k]) {
      const ok = PUZZLE_LISTS[k];
      if (Array.isArray(x)) out[k] = x.filter((t) => ok(t, n)).slice(0, 60);
    } else if (PUZZLE_FLAGS.has(k) && isBool(x)) out[k] = x;
  }
  return out;
}

/** Casa assombrada: listas de objetos com posição; chave é tupla. */
function haunt(v: unknown, n: number): Record<string, unknown> | null {
  if (!isObj(v)) return null;
  const out: Record<string, unknown> = {};
  for (const [k, x] of Object.entries(v)) {
    if (k === 'key') {
      if (spot(x, n)) out.key = x;
    } else if (HAUNT_FIELDS[k]) {
      if (Array.isArray(x)) out[k] = x.map((o) => hauntObj(k, o, n)).filter((o) => o !== null).slice(0, 60);
    } else if (HAUNT_FLAGS.has(k) && isBool(x)) out[k] = x;
    else if (k === 'darkFrom' && int(x, 1, n - 1)) out[k] = x;
  }
  return out;
}

/** A edição limpa, ou null se não dá para usar. */
export function saneEditable(ed: unknown): Editable | null {
  if (!isObj(ed) || !Array.isArray(ed.screens) || ed.screens.length < 1 || ed.screens.length > 40) return null;
  const total = ed.screens.length;
  const screens = ed.screens.map((v, i) => screen(v, (total - i) * SCREEN_TILES));
  if (screens.some((s) => s === null)) return null;
  // MPOA3-01: teto de inimigos na fase (os do fim saem; os cenários ficam).
  let foes = LEVEL_ENEMIES_MAX;
  for (const sc of screens as Array<Record<string, unknown>>) {
    const e = sc.enemies as unknown[] | undefined;
    if (!e) continue;
    if (e.length > foes) sc.enemies = e.slice(0, foes);
    foes -= (sc.enemies as unknown[]).length;
  }
  const out: Record<string, unknown> = { screens };
  const n = screens.length;
  if (ed.storyStart !== undefined) {
    if (!tup(ed.storyStart, 2)) return null;
    const [s, t] = ed.storyStart as number[];
    // Começo num cenário que a fase não tem (ou fora do cenário): vai para o começo da fase.
    out.storyStart = int(s, 0, n - 1) && int(t, 0, TILE_MAX) ? [s, t] : [0, 2];
  }
  if (ed.versusStart !== undefined) {
    if (!tup(ed.versusStart, 2)) return null;
    // Dois tiles do cenário do versus; fora do cenário volta ao padrão das pontas.
    const [a, b] = ed.versusStart as number[];
    out.versusStart = int(a, 0, TILE_MAX) && int(b, 0, TILE_MAX) ? [a, b] : [2, 16];
  }
  // Vento: [cenário, tile, largura].
  const winds = list(ed.winds, (x) => tup(x, 3) && int((x as any[])[0], 0, n - 1) && int((x as any[])[1], 0, TILE_MAX) && int((x as any[])[2], 1, 20), 4 * n);
  if (winds) out.winds = winds;
  if (ed.secretItem !== undefined) {
    const s = ed.secretItem;
    if (isObj(s) && typeof s.id === 'string' && ID_RE.test(s.id) && spot(s.at, n)) out.secretItem = { id: s.id, at: s.at.slice(0, 3) };
  }
  if (ed.puzzle !== undefined) {
    const p = puzzle(ed.puzzle, n);
    if (!p) return null;
    out.puzzle = p;
  }
  if (ed.haunt !== undefined) {
    const h = haunt(ed.haunt, n);
    if (!h) return null;
    out.haunt = h;
  }
  // Oficina: gatilhos de área (o que está malformado sai; lista vazia fica vazia).
  // Placa de gatilho: a mesma limpeza de texto das outras placas (MPOA2-06).
  const triggers = saneTriggers(ed.triggers, n)?.filter((t) => {
    if (t.a === 'sign') t.t = cleanLine(t.t ?? '', TEXT_MAX.sign);
    return t.a !== 'sign' || t.t !== '';
  });
  if (triggers) out.triggers = triggers;
  // Oficina: baús com inimigo (item 12).
  const chests = saneChests(ed.chests, n);
  if (chests) out.chests = chests;
  if (ed.arena !== undefined) {
    const a = screen(ed.arena);
    if (a) out.arena = a;
  }
  if (Array.isArray(ed.backdrop) && ed.backdrop.length <= 400) {
    // Fundo: só tipos conhecidos e números dentro dos limites (fator de parallax entre 0,05 e 1).
    const bd = ed.backdrop.filter(bdItem).map((it) => ({ k: it.k, x: it.x, y: it.y, f: it.f, ...(num(it.s) ? { s: it.s } : {}), ...(num(it.v) ? { v: it.v } : {}) }));
    out.backdrop = bd;
  }
  if (isObj(ed.props)) {
    const props: Record<string, unknown> = {};
    for (const [k, t] of Object.entries(PROP_TYPES)) if (typeof ed.props[k] === t) props[k] = ed.props[k];
    // Textos com teto (um banner de 100 mil letras passa do limite de textura) e ids de cenário curtos.
    // Uma linha só, sem controle nem bidi (MPOA2-06).
    for (const k of ['name', 'intro', 'winText'] as const) if (typeof props[k] === 'string') props[k] = cleanLine(props[k] as string, TEXT_MAX[k]);
    for (const k of ['theme', 'tiles'] as const) if (typeof props[k] === 'string' && !ID_RE.test(props[k] as string)) delete props[k];
    // Oficina: condição de vitória, descrição e etiquetas (malformado vira ausente).
    const goal = saneGoal(ed.props.goal);
    if (goal) props.goal = goal;
    const desc = saneDesc(ed.props.desc);
    if (desc) props.desc = desc;
    const tags = saneTags(ed.props.tags);
    if (tags) props.tags = tags;
    const share = saneShare(ed.props.share);
    if (share) props.share = share;
    // Oficina: trilha e luz (id desconhecido vira ausente; "dia" é o padrão e não é guardado).
    const music = saneMusic(ed.props.music);
    if (music) props.music = music;
    const light = saneLight(ed.props.light);
    if (light) props.light = light;
    out.props = props;
  }
  // Fase grande demais para o que um cenário comporta: recusada inteira.
  if (JSON.stringify(out).length > EDIT_MAX_CHARS) return null;
  return out as unknown as Editable;
}
