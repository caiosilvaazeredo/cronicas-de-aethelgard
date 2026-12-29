/// <reference types="vite/client" />
import Phaser from 'phaser';
import { cssScale } from '../ui/fit';

/**
 * Idiomas do jogo. O texto de origem é o português do Brasil: cada idioma é um dicionário
 * "texto em português" → "tradução" (src/i18n/locales/<id>.json, gerado por scripts/i18n).
 * Todo texto desenhado passa por tr() automaticamente (gancho em Text.setText), então as cenas
 * continuam escritas em português. Textos montados com `${...}` viram moldes com {0}, {1}...
 */
export interface Lang {
  id: string;
  /** Nome do idioma escrito nele mesmo (sem bandeira: idioma não é país). */
  name: string;
  /** Fonte dos títulos e do texto corrido (arquivo em public/fonts) quando a padrão não cobre o alfabeto. */
  display?: string;
  body?: string;
}

export const LANGS: Lang[] = [
  { id: 'pt-BR', name: 'Português (Brasil)' },
  { id: 'pt-PT', name: 'Português (Portugal)' },
  { id: 'en', name: 'English' },
  { id: 'es', name: 'Español', display: 'lilita-one.woff2' },
  { id: 'fr', name: 'Français', display: 'lilita-one.woff2' },
  { id: 'de', name: 'Deutsch', display: 'lilita-one.woff2' },
  { id: 'it', name: 'Italiano', display: 'lilita-one.woff2' },
  { id: 'pl', name: 'Polski', display: 'rubik-900.woff2', body: 'rubik-600.woff2' },
  { id: 'tr', name: 'Türkçe', display: 'rubik-900.woff2', body: 'rubik-600.woff2' },
  { id: 'ru', name: 'Русский', display: 'rubik-900.woff2', body: 'rubik-600.woff2' },
  // Japonês e chinês usam a fonte do próprio aparelho (as fontes do jogo não têm esses alfabetos).
  { id: 'ja', name: '日本語', display: '', body: '' },
  { id: 'zh-CN', name: '简体中文', display: '', body: '' },
];

const KEY = 'skullshift.lang';
let current = 'pt-BR';
let dict: Record<string, string> = {};
let lower: Record<string, string> = {};
/** Molde, tradução e o molde em português (os sinais · e — dele importam). `loose`: sem diferenciar maiúsculas. */
interface Mold {
  re: RegExp;
  to: string;
  pt: string;
  loose?: RegExp;
}
let molds: Mold[] = [];
const cache = new Map<string, string>();
/** Textos que apareceram na tela sem tradução (para o verificador de scripts/i18n). */
export const missing = new Set<string>();

function detect(): string {
  try {
    const q = new URLSearchParams(location.search).get('lang');
    if (q && LANGS.some((l) => l.id === q)) return q;
    const saved = localStorage.getItem(KEY);
    if (saved && LANGS.some((l) => l.id === saved)) return saved;
  } catch {
    /* sem armazenamento */
  }
  const nav = (typeof navigator !== 'undefined' && navigator.language) || 'pt-BR';
  const exact = LANGS.find((l) => l.id.toLowerCase() === nav.toLowerCase());
  if (exact) return exact.id;
  const base = nav.split('-')[0].toLowerCase();
  if (base === 'pt') return 'pt-BR';
  if (base === 'zh') return 'zh-CN';
  return LANGS.find((l) => l.id.toLowerCase() === base)?.id ?? 'en';
}

export const lang = (): string => current;
export const langInfo = (): Lang => LANGS.find((l) => l.id === current) ?? LANGS[0];

/** Troca o idioma: grava e recarrega (as fontes e o dicionário entram no carregamento). */
export function setLang(id: string): void {
  try {
    localStorage.setItem(KEY, id);
  } catch {
    /* sem armazenamento */
  }
  const u = new URL(location.href);
  u.searchParams.delete('lang');
  location.href = u.toString();
  if (location.href === u.toString()) location.reload();
}

const loaders = import.meta.glob('./locales/*.json') as Record<string, () => Promise<{ default: Record<string, string> }>>;

function esc(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Traduz um modelo com {0}, {1}... e preenche (para textos curtos que os moldes não pegam). */
export function trf(template: string, ...args: Array<string | number>): string {
  return tr(template).replace(/\{(\d+)\}/g, (_, k) => String(args[Number(k)] ?? ''));
}

/** Marca um Text que recebe texto já traduzido aos poucos (efeito de máquina de escrever). */
export function noTr<T extends Phaser.GameObjects.Text>(t: T): T {
  (t as T & { __noTr?: boolean }).__noTr = true;
  return t;
}

/** Carrega o dicionário do idioma escolhido (antes do jogo começar). */
export async function initI18n(): Promise<void> {
  current = detect();
  // Traduções guardadas são do idioma anterior (testes trocam de idioma sem recarregar a página).
  cache.clear();
  document.documentElement.lang = current;
  if (current === 'pt-BR') return;
  try {
    const mod = await loaders[`./locales/${current}.json`]?.();
    // Cópia: o objeto do módulo não pode ganhar as chaves aparadas lá embaixo (vale para outro idioma).
    dict = { ...(mod?.default ?? {}) };
    // O que ainda não foi traduzido neste idioma aparece em inglês (e não em português).
    if (current !== 'en' && current !== 'pt-PT') {
      const en = await loaders['./locales/en.json']?.();
      dict = { ...(en?.default ?? {}), ...dict };
    }
  } catch {
    dict = {};
  }
  // Chaves com quebra de linha ou espaço nas pontas ("\nA Bolsa Costurada guardou: {0}") também
  // valem sem elas: quando o texto chega dentro de outro molde, as pontas ficam de fora.
  for (const [pt, t] of Object.entries(dict)) {
    const k = pt.trim();
    if (k && k !== pt && dict[k] === undefined) dict[k] = t.trim();
  }
  lower = {};
  const list: Array<Mold & { size: number }> = [];
  for (const [pt, t] of Object.entries(dict)) {
    lower[pt.toLowerCase()] = t;
    if (!/\{\d+\}/.test(pt)) continue;
    const literal = pt.replace(/\{\d+\}/g, '');
    if (literal.replace(/[^\p{L}]/gu, '').length < 2) continue;
    const order: number[] = [];
    const src = pt
      .split(/(\{\d+\})/)
      .map((part) => {
        const m = /^\{(\d+)\}$/.exec(part);
        if (!m) return esc(part);
        order.push(Number(m[1]));
        return '([\\s\\S]+?)';
      })
      .join('');
    // A tradução usa {0}, {1}... na numeração do molde; guardamos a ordem dos grupos.
    list.push({ re: new RegExp(`^${src}$`), to: t.replace(/\{(\d+)\}/g, (_, k) => `{${order.indexOf(Number(k))}}`), pt, size: literal.length });
  }
  list.sort((a, b) => b.size - a.size);
  molds = list;
}

function upper(s: string): string {
  return s.toLocaleUpperCase(current);
}

function lookup(s: string): string | undefined {
  const d = dict[s];
  if (d !== undefined) return d;
  const l = lower[s.toLowerCase()];
  if (l !== undefined) return s === s.toUpperCase() && s !== s.toLowerCase() ? upper(l) : l;
  return undefined;
}

/**
 * O espaço do molde engoliu um pedaço separado por " · " ou " — " que não é dele ("descrição. · 0/10
 * fases vencidas"): a ordem da frase sairia trocada. Recusado, tr() corta nesses sinais.
 */
function swallows(m: RegExpExecArray, pt: string): boolean {
  return [' · ', ' — '].some((sep) => !pt.includes(sep) && m.slice(1).some((p) => p?.includes(sep)));
}

function one(s: string, depth: number): string | undefined {
  const lead = /^\s*/.exec(s)![0];
  const trail = /\s*$/.exec(s)![0];
  const core = s.slice(lead.length, s.length - trail.length);
  if (!core) return undefined;
  const hit = lookup(core);
  if (hit !== undefined) return lead + hit + trail;
  // Entre aspas ("Eu te seguro."): traduz o que está dentro.
  const q = /^(["“«「])([\s\S]+)(["”»」])$/u.exec(core);
  if (q) {
    const mid = lookup(q[2]);
    if (mid !== undefined) return lead + (current === 'ja' ? '「' + mid + '」' : q[1] + mid + q[3]) + trail;
  }
  // Com enfeites nas pontas (setas, cadeado, estrela...): traduz só o miolo.
  const deco = /^([^\p{L}\p{N}"'(¿¡{]+)?([\s\S]*?)([^\p{L}\p{N}.!?…)"'%}]+)?$/u.exec(core);
  if (deco && (deco[1] || deco[3]) && deco[2]) {
    const mid = lookup(deco[2]);
    if (mid !== undefined) return lead + (deco[1] ?? '') + mid + (deco[3] ?? '') + trail;
  }
  if (depth < 3) {
    const allUp = core === core.toUpperCase();
    // Tudo em maiúsculas ("JOGADOR 1") também acha o molde escrito normalmente ("Jogador {0}").
    for (const loose of allUp ? [false, true] : [false])
      for (const mold of molds) {
        const m = (loose ? (mold.loose ??= new RegExp(mold.re.source, 'i')) : mold.re).exec(core);
        if (!m || swallows(m, mold.pt)) continue;
        const out = mold.to.replace(/\{(\d+)\}/g, (_, k) => tr(m[Number(k) + 1] ?? '', depth + 1));
        return lead + (allUp ? upper(out) : out) + trail;
      }
  }
  return undefined;
}

/** Traduz um texto do jogo (português → idioma atual). Sem tradução, devolve o original. */
export function tr(s: string, depth = 0): string {
  if (current === 'pt-BR' || !s || !/\p{L}{2,}/u.test(s)) return s;
  const c = cache.get(s);
  if (c !== undefined) return c;
  let out: string | undefined = dict[s] ?? one(s, depth);
  if (out === undefined && s.includes('\n')) {
    let any = false;
    const lines = s.split('\n').map((line) => {
      const t = one(line, depth);
      if (t !== undefined) any = true;
      return t ?? line;
    });
    if (any) out = lines.join('\n');
  }
  if (out === undefined) {
    // Textos montados por partes ("Área 3 — Nome", "A · B", "Rótulo: valor"): traduz cada pedaço.
    // Primeiro em pedaços grandes (· — e quebras de linha); só o que não sair inteiro é cortado
    // de novo em ": " e ", " (assim uma frase com vírgula, ao lado de "· 5/6 fases", continua inteira).
    const piece = (part: string): string | undefined => {
      const num = /^(.*\S)(\s+\d+)$/.exec(part);
      const pre = /^(\d+\s+)(\S.*)$/.exec(part);
      if (pre) {
        const tp = one(pre[2], depth);
        if (tp !== undefined) return pre[1] + tp;
      }
      const whole = one(part, depth);
      if (whole !== undefined) return whole;
      const t = num ? one(num[1], depth) : undefined;
      return t === undefined ? undefined : t + num![2];
    };
    // Cada nível só corta o que o anterior não traduziu inteiro.
    const LEVELS_SPLIT = [/( — | · |\n)/, /(: )/, /(, )/];
    let any = false;
    const split = (text: string, lv: number): string => {
      if (lv > 0) {
        const t = piece(text);
        if (t !== undefined) {
          any = true;
          return t;
        }
      }
      if (lv >= LEVELS_SPLIT.length) {
        if (current !== 'pt-PT' && /\p{L}{3,}/u.test(text) && missing.size < 5000) missing.add(text);
        return text;
      }
      const parts = text.split(LEVELS_SPLIT[lv]);
      if (parts.length === 1) return split(text, lv + 1);
      return parts.map((part, i) => (i % 2 ? part : split(part, lv + 1))).join('');
    };
    if (/( — | · |\n|: |, )/.test(s) || /\s\d+$/.test(s) || /^\d+\s/.test(s)) {
      const joined = split(s, 0);
      if (any) out = joined;
    }
  }
  if (out === undefined) {
    if (current !== 'pt-PT' && depth === 0 && missing.size < 5000) missing.add(s);
    out = s;
  }
  if (cache.size > 4000) cache.clear();
  cache.set(s, out);
  return out;
}

/**
 * Japonês e chinês não separam palavras com espaço: quebra a linha entre letras. Ficam inteiros a
 * palavra latina, o número e a [TECLA]; a pontuação vai com a letra de antes e a abertura (「（) com a
 * de depois. Só um bloco maior que a linha toda é cortado letra a letra.
 */
const NO_START = '、。，．・：；？！」』）〕】〉》”’…ー々ゃゅょっぁぃぅぇぉャュョッァィゥェォ,.!?:;)\\]}';
const BLOCKS = new RegExp(`[「『（【〈《“‘(]*(?:\\[[^\\]\\n]*\\]|[A-Za-zÀ-ÿ0-9%+\\-/'&]+|[^])[${NO_START}]*`, 'gu');
function cjkWrap(text: string, obj: Phaser.GameObjects.Text): string[] {
  const max = (obj.style as unknown as { wordWrapWidth: number }).wordWrapWidth;
  const ctx = obj.context;
  const fits = (s: string) => ctx.measureText(s).width <= max;
  const out: string[] = [];
  for (const para of text.split('\n')) {
    let line = '';
    const put = (b: string) => {
      if (!line || fits(line + b)) return void (line += b);
      out.push(line);
      line = b === ' ' ? '' : b;
    };
    for (const b of para.match(BLOCKS) ?? []) {
      if (fits(b)) put(b);
      else for (const ch of b) put(ch);
    }
    out.push(line);
  }
  return out;
}
let CJK = false;

/** Text com o que o encaixe precisa lembrar entre um setText e outro. */
type Fitted = Phaser.GameObjects.Text & {
  __noTr?: boolean;
  /** Letra pedida pela cena, quando a que está na tela (`__fit`) foi encolhida aqui. */
  __base?: number;
  __fit?: number;
  /** Largura da caixa (boxTr), a lista do texto (boxGroup) e a letra que ele teria sozinho. */
  __box?: number;
  __group?: Fitted[];
  __own?: number;
};
const fontNow = (t: Fitted): number => parseFloat(String(t.style.fontSize)) || 16;

/** Letra que a cena pediu, mesmo que o encaixe a tenha encolhido. */
export function baseFont(t: Phaser.GameObjects.Text): number {
  const f = t as Fitted;
  const now = fontNow(f);
  // Se a letra não é mais a que o encaixe pôs, a cena a trocou depois: vale a nova.
  return f.__base !== undefined && f.__fit === now ? f.__base : now;
}

function show(t: Fitted, base: number, size: number): void {
  if (fontNow(t) !== size) t.setFontSize(size);
  t.__base = size === base ? undefined : base;
  t.__fit = size === base ? undefined : size;
}

/** Com a letra cheia na tela, encolhe até caber na caixa. */
function squeeze(t: Fitted, base: number): void {
  const box = t.__box!;
  // Contorno e margem não encolhem com a letra.
  const fixed = (t.padding.left ?? 0) + (t.padding.right ?? 0) + (t.style.strokeThickness || 0);
  let size = base;
  for (let i = 0; i < 3 && t.width > box; i++) {
    size = Math.max(4, Math.floor(((size * (box - fixed)) / Math.max(1, t.width - fixed)) * 10) / 10);
    t.setFontSize(size);
  }
  show(t, base, size);
  t.__own = size;
  if (t.__group) level(t.__group);
}

/** Lista: todas ficam com a letra da menor. */
function level(ts: Fitted[]): number {
  const alive = ts.filter((t) => t.scene && t.__own !== undefined);
  if (!alive.length) return 0;
  const min = Math.min(...alive.map((t) => t.__own!));
  for (const t of alive) show(t, baseFont(t), min);
  return min;
}

/**
 * Prende um texto de UMA linha a uma largura (px do jogo, antes da escala do pai). Vale agora e a
 * cada setText, em todos os idiomas, e só encolhe se passar. Mudou a letra com setFontSize? Chame de
 * novo. Não junte com fitInto/setScale no mesmo texto: encolheria duas vezes.
 */
export function boxTr<T extends Phaser.GameObjects.Text>(t: T, w: number): T {
  const f = t as Fitted;
  const base = baseFont(f);
  f.__box = w;
  if (fontNow(f) !== base) f.setFontSize(base);
  squeeze(f, base);
  return t;
}

/** boxTr numa lista: todas ficam com a letra da linha mais apertada. Devolve essa letra. */
export function boxGroup(ts: Phaser.GameObjects.Text[], w: number): number {
  const fs = ts as Fitted[];
  for (const t of fs) {
    t.__group = undefined;
    boxTr(t, w);
  }
  for (const t of fs) t.__group = fs;
  return level(fs);
}

/**
 * Gancho: todo Text do Phaser traduz o que recebe e, com caixa (boxTr), cabe nela. Sem caixa, se a
 * tradução ficar mais larga que o original (alemão, russo...), a fonte encolhe para caber no mesmo
 * espaço, até 11 px na tela; texto com quebra de linha só quebra.
 */
export function hookText(): void {
  CJK = current === 'ja' || current === 'zh-CN';
  const proto = Phaser.GameObjects.Text.prototype as unknown as {
    setText(v: string | string[]): Phaser.GameObjects.Text;
    setWordWrapWidth(w: number | null, advanced?: boolean): Phaser.GameObjects.Text;
    __i18n?: boolean;
  };
  if (proto.__i18n) return;
  proto.__i18n = true;
  type Wrap = { wordWrapWidth?: number | null; wordWrapCallback?: unknown; wordWrapCallbackScope?: unknown };
  const byLetter = (st: Wrap) => {
    st.wordWrapCallback = cjkWrap;
    st.wordWrapCallbackScope = null;
  };
  const origWrap = proto.setWordWrapWidth;
  proto.setWordWrapWidth = function (this: Phaser.GameObjects.Text, w, advanced) {
    const st = this.style as unknown as Wrap;
    if (CJK && w && !st.wordWrapCallback) byLetter(st);
    // Sem largura, a quebra por letra sai junto (ela não teria limite).
    else if (!w && st.wordWrapCallback === cjkWrap) st.wordWrapCallback = null;
    return origWrap.call(this, w, advanced);
  };
  const orig = proto.setText;
  proto.setText = function (this: Phaser.GameObjects.Text, v: string | string[]) {
    const self = this as Fitted;
    const st = this.style as unknown as Wrap;
    if (CJK && st.wordWrapWidth && !st.wordWrapCallback) byLetter(st);
    if (current === 'pt-BR' && !self.__box) return orig.call(this, v);
    if (self.__noTr && !self.__box) return orig.call(this, v);
    const src = Array.isArray(v) ? v.join('\n') : typeof v === 'string' ? v : String(v ?? '');
    const out = self.__noTr ? src : tr(src);
    const base = baseFont(self);
    if (self.__box) {
      // Mesmo texto (placar que se redesenha a todo quadro): já está encaixado.
      if (out === this.text) return this;
      if (fontNow(self) !== base) this.setFontSize(base);
      orig.call(this, out);
      squeeze(self, base);
      return this;
    }
    if (out === src || st.wordWrapWidth) {
      if (out === src) show(self, base, base);
      return orig.call(this, out === src ? v : out);
    }
    if (fontNow(self) !== base) this.setFontSize(base);
    orig.call(this, src);
    const w0 = this.width;
    orig.call(this, out);
    const w1 = this.width;
    const small = w0 > 0 && w1 > w0 * 1.12;
    show(self, base, small ? Math.max(base * 0.58, Math.min(base, 11 / cssScale()), (base * w0 * 1.12) / w1) : base);
    return this;
  };
}
