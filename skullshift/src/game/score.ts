import type { Timbre } from './instruments';

/**
 * Partituras da trilha: DUETO de ocarina e violão clássico em todas as músicas, como na tela inicial.
 *
 * Cada mundo tem um tema ESCRITO (melodia com motivo, seções e forma) em src/game/themes/*.ts, e cada
 * fase do mundo tem o seu jeito dele: tom, andamento, forma, levadas e um trecho só dela (`tweak`).
 * Este arquivo transforma a partitura em compassos com notas (`compile`); quem toca é o music.ts.
 *
 * Como escrever uma melodia (`lead`): compassos separados por `|`, notas separadas por espaço.
 *   grau[oitava]:duração     duração em COLCHEIAS (aceita 0.5, 1.5...); sem `:` vale 1
 *   1..7  grau da escala     '  oitava acima (5')     ,  oitava abaixo (5,)
 *   b3 #4 acidente           ^5:2  apojatura (nota vizinha rápida antes)     -:2  pausa
 *   Cada compasso tem de somar meter*2 colcheias (3 → 6, 4 → 8). O grau 1 sem marca é a tônica
 *   na oitava da ocarina (entre Fá3 e Mi4).
 * Acordes (`chords`): um por compasso, separados por espaço; `1/5` = meio compasso cada.
 *   grau, com acidente antes (b7), e depois: M, m, sus, o (diminuto), 7, 7M, 9
 *   (5M = dominante maior num tom menor; 5M7; 1m9; 4M7M). Baixo que não é a fundamental: ponto e o
 *   grau dele, `1.3` (terça no baixo), `5M.#7`; pedal de verdade é repetir o baixo: `1.1 b7.1 4.1`.
 * Variação por volta: `leadAlt` (melodia das voltas ímpares: mesma cabeça, cauda nova) e `formAlt`
 *   (outra ordem das seções nas voltas ímpares, com o mesmo total de compassos).
 */

/** Na partitura só existem estes três; `vestir` (ensemble.ts) entrega as notas aos instrumentos de cada música. */
export type Inst = 'ocarina' | 'guitar' | 'golpe' | Timbre;
/** sem camada: sempre (menos no calmo). 'tense': chefe, fuga. 'calm': pausa e conversa. */
export type Layer = 'tense' | 'calm';
export interface Ev {
  inst: Inst;
  /** Instante em colcheias desde o início do compasso. */
  at: number;
  /** Nota MIDI ('golpe' = batida no tampo do violão: 0 grave, 1 aguda). */
  midi: number;
  len: number;
  vel: number;
  layer?: Layer;
  /** Melodia principal. */
  lead?: boolean;
  /** Voz escrita do violão (`gui`). */
  solo?: boolean;
  /** Reforço da melodia (segunda voz, dobra): a mesa conta como canto. */
  voz?: boolean;
}
/** Um acorde dentro do compasso. */
export interface Harm {
  at: number;
  span: number;
  /** Nota do baixo (MIDI 40 a 52) e classes do acorde, com a fundamental na frente. */
  bass: number;
  pcs: number[];
}
export interface Bar {
  events: Ev[];
  /** Colcheias no compasso. */
  size: number;
  chordPcs: number[];
  section: string;
  harm?: Harm[];
  /** Energia escrita (0 a 1) e fim de frase: quem orquestra usa para entrar, sair e virar. */
  dyn?: number;
  end?: boolean;
  corte?: boolean;
}

/**
 * Levadas do violão (todas de violão clássico):
 *  arpejo     p-i-m-a-m-i, notas soando (a do menu)       lento      poucas notas, muito espaço
 *  valsa      baixo e dois toques de acorde               alternado  polegar alterna baixo e quinta
 *  galope     baixo em "tá-tatá", cavalgada: voo, fuga    tremolo    nota aguda repetida em semicolcheias
 *  rasgueado  acordes varridos com acento 3+3+2           campanella cascata de semicolcheias
 *  marcha     baixo no tempo, acorde seco no contratempo  pedal      tônica insistente e acordes cortantes
 *  sincopa    acorde sincopado sobre baixo firme          respiro    um acorde arpejado e silêncio
 *  silencio   nada: só o que estiver escrito em `gui` e `golpe`
 */
export type Groove =
  | 'arpejo' | 'lento' | 'valsa' | 'alternado' | 'galope' | 'tremolo' | 'rasgueado' | 'campanella' | 'marcha' | 'pedal' | 'sincopa' | 'respiro' | 'silencio';

export interface Section {
  chords: string;
  /** Melodia da ocarina ('' = trecho só de violão). */
  lead: string;
  /** Melodia das voltas ímpares (mesmo tamanho). Sem ela, a ocarina se repete igual em todas as voltas. */
  leadAlt?: string;
  /** Segunda ocarina: 'tercas' ou 'sextas' abaixo (graus da escala), ou uma melodia escrita. */
  lead2?: string;
  /** Segunda ocarina das voltas ímpares (melodia escrita). */
  lead2Alt?: string;
  groove: Groove | Groove[];
  /** Energia do trecho: 0 (sussurro) a 1 (auge). Muda a força das notas. `[de, até]` cresce ou morre. */
  dyn: number | [number, number];
  /**
   * Melodia ou baixo escrito do violão (mesma escrita do `lead`; o 1 sem marca é a tônica do baixo, MIDI
   * 35 a 56). Enquanto ele canta, a levada cala nessa região: responder à ocarina no respiro, solo, baixo andando.
   */
  gui?: string;
  /** Batidas no tampo do violão (golpe), por compasso: uma casa por colcheia, X grave, x aguda, . nada. */
  golpe?: string;
  /** A banda cala: nem percussão, nem cama, nem guitarra de peso, nem a camada de tensão. Para o corte antes do golpe. */
  corte?: boolean;
}

/** O jeito de uma fase: tudo opcional, por cima do tema do mundo. */
export interface Tweak {
  /** Sobe ou desce o tom (semitons, -5 a 5). */
  transpose?: number;
  /** Troca a escala e o compasso (só em fase com seções e forma próprias). */
  mode?: number[];
  meter?: 3 | 4;
  /** Multiplica o andamento (0.85 a 1.2). */
  tempo?: number;
  /** Seções só desta fase (somam-se às do tema ou trocam as de mesmo nome). */
  sections?: Record<string, Section>;
  intro?: string[];
  form?: string[];
  formAlt?: string[];
  stages?: string[][];
  /** Troca a levada de seções (nome da seção → levada). */
  grooves?: Record<string, Groove | Groove[]>;
}

export interface Theme {
  /** Tempos por compasso (3 = 6 colcheias, 4 = 8). */
  meter: 3 | 4;
  bpm: number;
  /** Tônica no baixo do violão (MIDI 40 a 51). */
  root: number;
  mode: number[];
  /** Corte do passa-baixa (padrão 3600 Hz; menu 2400). */
  lp?: number;
  sections: Record<string, Section>;
  /** Tocada uma vez, na entrada. */
  intro?: string[];
  /** Ordem das seções, em laço. */
  form: string[];
  /** Ordem nas voltas ímpares (mesmo total de compassos; só para música sem etapas). */
  formAlt?: string[];
  /**
   * Formas por etapa, para fases que crescem (voo: 0 decolagem, 1 ondas, 2 auge, 3 chefe). A troca
   * acontece no próximo par de compassos (`setMusicStage`). Sem `stages`, vale `form`.
   */
  stages?: string[][];
  levels?: Record<string, Tweak>;
}

export const DORIAN = [0, 2, 3, 5, 7, 9, 10];
export const AEOLIAN = [0, 2, 3, 5, 7, 8, 10];
export const HARMONIC = [0, 2, 3, 5, 7, 8, 11];
export const PHRYGIAN = [0, 1, 3, 5, 7, 8, 10];
export const PHRYG_DOM = [0, 1, 4, 5, 7, 8, 10];
export const IONIAN = [0, 2, 4, 5, 7, 9, 11];
export const MIXO = [0, 2, 4, 5, 7, 9, 10];
export const LYDIAN = [0, 2, 4, 6, 7, 9, 11];

/** Região da ocarina: a das amostras, com 2 semitons de folga. Mais que isso fica estridente. */
export const OCA_LO = 53;
export const OCA_HI = 79;
/** Região do violão (amostras de Ré#1 a Fá#5; ele não passa de Mi5). */
export const GUI_LO = 33;
export const GUI_HI = 76;

export function rng(seed: number): () => number {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5;
    s >>>= 0;
    return s / 4294967296;
  };
}
export function hash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}

export interface LeadNote {
  at: number;
  len: number;
  /** Semitons acima da tônica (null = pausa). */
  semi: number | null;
  /** Grau (0 = tônica) para achar terças e sextas. */
  deg: number;
  acc: number;
  grace: boolean;
}

const semiOf = (mode: number[], deg: number) => 12 * Math.floor(deg / 7) + mode[((deg % 7) + 7) % 7];

/** Lê uma melodia. Erro de escrita vira exceção com o compasso (os testes pegam). */
export function parseLead(text: string, mode: number[], size: number, where = ''): LeadNote[][] {
  if (!text.trim()) return [];
  return text
    .trim()
    .replace(/^\||\|$/g, '')
    .split('|')
    .map((bar, bi) => {
      let at = 0;
      const out: LeadNote[] = [];
      for (const tok of bar.trim().split(/\s+/)) {
        const m = tok.match(/^(\^?)([b#]?)([1-7]|-)([',]*)(?::(\d*\.?\d+))?$/);
        if (!m) throw new Error(`${where} compasso ${bi + 1}: nota inválida "${tok}"`);
        const len = m[5] === undefined ? 1 : Number(m[5]);
        const rest = m[3] === '-';
        const oct = [...m[4]].reduce((s, c) => s + (c === "'" ? 1 : -1), 0);
        const deg = rest ? 0 : Number(m[3]) - 1 + 7 * oct;
        const acc = m[2] === 'b' ? -1 : m[2] === '#' ? 1 : 0;
        out.push({ at, len, semi: rest ? null : semiOf(mode, deg) + acc, deg, acc, grace: !!m[1] });
        at += len;
      }
      if (Math.abs(at - size) > 0.01) throw new Error(`${where} compasso ${bi + 1}: soma ${at} colcheias, deveria somar ${size} ("${bar.trim()}")`);
      return out;
    });
}

export interface Chord {
  /** Semitons acima da tônica: fundamental, terça, quinta (e sétima). */
  tones: number[];
  /** Baixo, quando não é a fundamental. */
  bass?: number;
}
export function parseChord(tok: string, mode: number[], where = ''): Chord {
  const m = tok.match(/^([b#]?)([1-7])(M|m|sus|o)?(7M|7|9)?(?:\.([b#]?)([1-7]))?$/);
  if (!m) throw new Error(`${where}: acorde inválido "${tok}"`);
  const d = Number(m[2]) - 1;
  const base = semiOf(mode, d) + (m[1] === 'b' ? -1 : m[1] === '#' ? 1 : 0);
  let third = semiOf(mode, d + 2) - semiOf(mode, d);
  let fifth = semiOf(mode, d + 4) - semiOf(mode, d);
  if (m[3] === 'M') (third = 4), (fifth = 7);
  if (m[3] === 'm') (third = 3), (fifth = 7);
  if (m[3] === 'sus') (third = 5), (fifth = 7);
  if (m[3] === 'o') (third = 3), (fifth = 6);
  const tones = [base, base + third, base + fifth];
  if (m[4]) tones.push(base + (m[4] === '7M' ? 11 : m[4] === '9' ? 14 : m[3] === 'o' ? 9 : 10));
  const bass = m[6] ? semiOf(mode, Number(m[6]) - 1) + (m[5] === 'b' ? -1 : m[5] === '#' ? 1 : 0) : undefined;
  return bass === undefined ? { tones } : { tones, bass };
}

/** Violão num pedaço de compasso [from, from+span) com um acorde. */
function strumOn(
  push: (at: number, midi: number, len: number, vel: number, layer?: Layer) => void,
  groove: Groove,
  ch: Chord,
  root: number,
  from: number,
  span: number,
  o: { alt: boolean; bi: number; end: boolean; v: (x: number) => number; prev?: number },
): number {
  // Baixo entre Mi2 e Mi3; dedos em posição fechada, entre Sol3 e Mi5.
  let b = root + (ch.bass ?? ch.tones[0]);
  while (b > 52) b -= 12;
  while (b < 40) b += 12;
  // O Mi cabe nas duas pontas: vai na mais perto do baixo anterior (Lá Sol Fá Mi desce de verdade).
  if (b === 52 && o.prev !== undefined && o.prev < 46) b = 40;
  let f = root + ch.tones[2];
  while (f > b + 11) f -= 12;
  while (f < b) f += 12;
  const pcs = [...new Set(ch.tones.map((t) => (((root + t) % 12) + 12) % 12))];
  const up: number[] = [];
  for (let m = (o.alt ? 58 : 55); up.length < 4 && m <= GUI_HI; m++) if (pcs.includes(m % 12)) up.push(m);
  const [i, m, a, x] = [up[0], up[1], up[2], up[3] ?? up[2]];
  const p = (at: number, midi: number, len: number, vel: number, layer?: Layer) => {
    if (at < span - 0.01) push(from + at, midi, Math.min(len, span - at + 2), o.v(vel), layer);
  };
  const chordAt = (at: number, len: number, vel: number, spread = 0.03, layer?: Layer, down = true) =>
    (down ? [i, m, a, x] : [x, a, m]).forEach((n, k) => p(at + k * spread, n, len, vel - k * 3, layer));
  const each = (step: number, start: number, notes: number[], len: number, vel: number, accent = 0) => {
    for (let at = start, k = 0; at < span - 0.01; at += step, k++) p(at, notes[k % notes.length], len, vel + (accent && k % accent === 0 ? 8 : 0));
  };
  if (groove !== 'respiro' && o.end && ['arpejo', 'lento', 'valsa', 'campanella'].includes(groove)) {
    // Fim de frase: o acorde aberto devagar e a volta descendo.
    p(0, b, span, 84);
    [f, i, m, a].forEach((n, k) => p(0.12 * (k + 1), n, span, 62 - k * 3));
    [a, m, i].forEach((n, k) => p(span / 2 + k, n, 2, 52));
    return b;
  }
  switch (groove) {
    case 'arpejo':
      p(0, b, span, 84);
      each(1, 1, o.alt ? [a, m, i, m] : [i, m, a, m], 2.6, 54);
      if (o.bi % 2) p(span / 2, f, span / 2, 68);
      break;
    case 'lento':
      p(0, b, span, 78);
      each(2, 1, o.alt ? [a, m, i] : [i, m, a], 4, 50);
      break;
    case 'valsa':
      p(0, b, 2, 86);
      for (let at = 2; at < span; at += 2) chordAt(at, 1.6, at === 2 ? 62 : 56, 0.03);
      if (o.bi % 2) p(span - 1, f, 1, 66);
      break;
    case 'alternado':
      for (let at = 0; at < span; at += 2) p(at, at % 4 ? f : b, 1.8, at % 4 ? 74 : 88);
      each(2, 1, [m, a, i, x], 1.6, 60);
      each(4, 2, [a, m], 1.6, 52);
      break;
    case 'galope':
      // Cavalgada: colcheia no baixo e duas semicolcheias nos dedos, sem parar.
      for (let at = 0; at < span; at += 2) {
        p(at, at % 4 ? f : b, 1.2, at % 4 ? 82 : 96);
        p(at + 1, b, 0.5, 70);
        p(at + 1.5, i, 0.5, 66);
        p(at, a, 0.9, 62);
        p(at + 1, m, 0.5, 58);
      }
      break;
    case 'tremolo':
      p(0, b, span, 90);
      if (span > 3) p(span / 2, f, span / 2, 78);
      for (let at = 0.5, k = 0; at < span; at += 0.5, k++) {
        const slot = at % 2;
        if (slot === 0) p(at, k % 8 < 4 ? i : m, 1.4, 62);
        else p(at, a, 0.7, 56 + (slot === 0.5 ? 6 : 0));
      }
      break;
    case 'rasgueado': {
      p(0, b, 2, 98);
      const acc = span % 8 === 0 ? [0, 3, 6] : [0, 1.5, 3];
      for (let h = 0; h < span; h += 1) if (!acc.includes(h)) chordAt(h, 0.7, 48, 0.02, undefined, h % 2 === 0);
      for (const h of acc) if (h < span) chordAt(h, 1.6, 78, 0.035);
      p(span / 2, f, 1.4, 84);
      break;
    }
    case 'campanella':
      p(0, b, span, 86);
      each(0.5, 0.5, o.alt ? [x, a, m, i] : [i, m, a, x, a, m], 2.2, 50, 4);
      break;
    case 'marcha':
      for (let at = 0; at < span; at += 2) {
        p(at, at % 4 ? f : b, 1, at % 4 ? 80 : 94);
        chordAt(at + 1, 0.5, 60, 0.015);
      }
      break;
    case 'pedal':
      each(1, 0, [b], 0.9, 78, 4);
      for (const h of span % 8 === 0 ? [1.5, 4, 5.5] : [1.5, 4]) if (h < span) chordAt(h, 1.1, 70, 0.02);
      break;
    case 'sincopa':
      p(0, b, 1.5, 90);
      p(1.5, f, 0.8, 70);
      if (span > 3) p(span / 2, b, 1.5, 84);
      for (const h of [0, 1, 2.5, 4, 5, 6.5]) if (h < span) chordAt(h, 0.9, h % 1 ? 70 : 58, 0.02);
      break;
    case 'silencio':
      break;
    case 'respiro':
      p(0, b, span, 74);
      [f, i, m, a].forEach((n, k) => p(0.2 * (k + 1), n, span, 56 - k * 3));
      break;
  }
  return b;
}

const bars = (s: string) => s.trim().split(/\s+/);

function sectionBars(th: Theme, name: string, sec: Section, root: number, alt: boolean, seed: number): Bar[] {
  const size = th.meter * 2;
  const hum = rng(seed);
  const chords = bars(sec.chords);
  const lead = parseLead(alt && sec.leadAlt ? sec.leadAlt : sec.lead, th.mode, size, name);
  if (lead.length && lead.length !== chords.length) throw new Error(`${name}: ${chords.length} acordes e ${lead.length} compassos de melodia`);
  const two = alt && sec.lead2Alt ? sec.lead2Alt : sec.lead2;
  const auto = two === 'tercas' ? -2 : two === 'sextas' ? -5 : 0;
  const second = two && !auto ? parseLead(two, th.mode, size, `${name} (2ª voz)`) : [];
  if (second.length && second.length !== chords.length) throw new Error(`${name}: 2ª voz com ${second.length} compassos, esperados ${chords.length}`);
  // Tônica da ocarina: entre Fá3 e Mi4.
  let tonic = root;
  while (tonic < OCA_LO) tonic += 12;
  while (tonic > OCA_LO + 11) tonic -= 12;
  const grooves = Array.isArray(sec.groove) ? sec.groove : [sec.groove];
  const golpe = sec.golpe?.trim().split(/\s+/) ?? [];
  const [d0, d1] = Array.isArray(sec.dyn) ? sec.dyn : [sec.dyn, sec.dyn];
  let force = 0;
  const gui = sec.gui ? parseLead(sec.gui, th.mode, size, `${name} (violão)`) : [];
  if (gui.length && gui.length !== chords.length) throw new Error(`${name}: violão com ${gui.length} compassos, esperados ${chords.length}`);
  const v = (x: number) => Math.max(18, Math.min(120, Math.round(x * force + (hum() - 0.5) * 7)));
  let prev: number | undefined;
  return chords.map((tok, bi) => {
    const d = d0 + ((d1 - d0) * bi) / Math.max(1, chords.length - 1);
    force = 0.58 + 0.58 * Math.max(0, Math.min(1, d));
    const ev: Ev[] = [];
    const sing = (notes: LeadNote[], isLead: boolean) => {
      for (const n of notes) {
        if (n.semi === null) continue;
        const midi = tonic + n.semi;
        const strong = n.at === 0 || n.at === size / 2;
        const at = n.at + (n.at === 0 ? 0 : (hum() - 0.5) * 0.05);
        const vel = v((isLead ? 84 : 62) + (strong ? 6 : 0));
        if (n.grace && isLead) {
          const g = 0.16;
          ev.push({ inst: 'ocarina', at, midi: tonic + semiOf(th.mode, n.deg + 1), len: g, vel: Math.round(vel * 0.8), lead: true });
          ev.push({ inst: 'ocarina', at: at + g, midi, len: Math.max(0.2, n.len * 0.95 - g), vel, lead: true });
        } else ev.push({ inst: 'ocarina', at, midi, len: n.len * 0.95, vel, lead: isLead || undefined });
      }
    };
    if (lead[bi]) sing(lead[bi], true);
    if (second[bi]) sing(second[bi], false);
    const half = tok.split('/').map((c) => parseChord(c, th.mode, name));
    if (auto && lead[bi]) {
      // Voz de baixo em terças ou sextas; nos tempos fortes, desce até a nota do acorde mais perto.
      const voice = lead[bi].map((n) => {
        if (n.semi === null) return n;
        const c = half[Math.min(half.length - 1, Math.floor((n.at / size) * half.length))];
        const pcs = c.tones.map((t) => ((t % 12) + 12) % 12);
        const has = (x: number) => pcs.includes(((x % 12) + 12) % 12);
        let semi = semiOf(th.mode, n.deg + auto);
        // Nos tempos, a nota do acorde mais perto; nos outros, só foge da que raspa (a um semitom do
        // acorde ou da melodia: acontece nos acordes emprestados).
        const rubs = !has(semi) && (has(semi + 1) || has(semi - 1));
        if (n.at % 2 === 0 || rubs) {
          const near = [0, -1, 1, -2, 2, -3].find((k) => has(semi + k) && semi + k < n.semi! - 2);
          if (near !== undefined) semi += near;
        }
        return { ...n, semi, grace: false };
      });
      sing(voice.filter((n) => n.semi !== null && tonic + n.semi >= OCA_LO && n.len >= 0.5), false);
    }
    const g: Ev[] = [];
    const end = bi % 4 === 3 || bi === chords.length - 1;
    const span = size / half.length;
    half.forEach((ch, k) => {
      prev = strumOn((at, midi, len, vel, layer) => g.push({ inst: 'guitar', at, midi, len, vel, layer }), grooves[bi % grooves.length], ch, root, k * span, span, { alt, bi, end: end && half.length === 1, v, prev });
    });
    // Com dois acordes no compasso, a nota do primeiro que não está no segundo também é abafada.
    half.forEach((_, k) => {
      const next = half[k + 1];
      if (!next) return;
      const at = (k + 1) * span;
      const pcs = next.tones.map((t) => (((root + t) % 12) + 12) % 12);
      for (const e of g) if (e.at < at - 0.05 && e.at >= k * span && e.at + e.len > at + 0.05 && !pcs.includes(e.midi % 12)) e.len = Math.max(0.2, at - e.at);
    });
    // Voz escrita do violão: cala o baixo (ou os dedos) da levada enquanto canta.
    const own = (gui[bi] ?? []).filter((n) => n.semi !== null);
    if (own.length) {
      const k = g.filter((e) => !own.some((n) => {
        const w = root + n.semi!;
        return e.at >= n.at - 0.05 && e.at < n.at + n.len - 0.05 && (w < 57 ? e.midi <= Math.max(52, w + 2) : e.midi >= w - 2);
      }));
      g.length = 0;
      g.push(...k, ...own.map((n): Ev => ({ inst: 'guitar', at: n.at, midi: root + n.semi!, len: n.len * 1.05, vel: v(92), solo: true })));
    }
    // Tensão: rasgueado de dedo nos acentos por cima da levada, e o tampo marcando.
    const pcsOf = (c: Chord) => c.tones.map((t) => (((root + t) % 12) + 12) % 12);
    const highOf = (c: Chord) => {
      const out: number[] = [];
      for (let m = 57; out.length < 3; m++) if (pcsOf(c).includes(m % 12)) out.push(m);
      return out;
    };
    const chordAt = (at: number) => half[Math.min(half.length - 1, Math.floor((at / size) * half.length))];
    const c0 = pcsOf(half[0]);
    // Segue o dyn do trecho; no respiro (abaixo de 0.5) sobra só o ataque do 1, senão o rasgueado apaga a calma escrita.
    for (const at of d < 0.5 ? [0] : size === 8 ? [0, 3, 6] : [0, 3]) {
      highOf(chordAt(at)).forEach((m, k) => g.push({ inst: 'guitar', at: at + k * 0.03, midi: m, len: 1.1, vel: Math.round((66 - k * 3) * force), layer: 'tense' }));
      const casas = golpe.length ? golpe[bi % golpe.length] : '';
      const ja = /x/i.test(casas[Math.round((at * casas.length) / size)] ?? '');
      if (!ja) ev.push({ inst: 'golpe', at, midi: at ? 1 : 0, len: 0.5, vel: Math.round((at ? 58 : 80) * force), layer: 'tense' });
    }
    // Calmo (pausa, conversa): um arpejo lento e baixinho, e só as notas longas da melodia, no ar.
    half.forEach((ch, h) => {
      let low = root + (ch.bass ?? ch.tones[0]);
      while (low > 52) low -= 12;
      while (low < 40) low += 12;
      const notes = half.length > 1 ? [low, highOf(ch)[1]] : [low, ...highOf(ch)];
      notes.forEach((m, k) => {
        if (k === 1 && notes.length > 2 && bi % 2) return;
        g.push({ inst: 'guitar', at: h * span + (k * span) / notes.length, midi: m, len: 3, vel: 50 - k * 2, layer: 'calm' });
      });
    });
    // O violão nunca cobre a melodia: nota que bate junto e fica acima (ou a um semitom) desce ou sai.
    const leads = ev.filter((e) => e.lead);
    // A 2ª ocarina também sai quando raspa (um semitom) na melodia por mais de meia colcheia.
    const over = (x: Ev, y: Ev) => Math.min(x.at + x.len, y.at + Math.min(y.len, 3)) - Math.max(x.at, y.at);
    for (let k = ev.length - 1; k >= 0; k--) {
      const e = ev[k];
      if (e.inst === 'ocarina' && !e.lead && leads.some((l) => over(l, e) > 0.5 && Math.abs(l.midi - e.midi) < 2)) ev.splice(k, 1);
    }
    const wind = ev.filter((e) => e.inst === 'ocarina' && e.len > 0.3);
    for (const e of g) {
      const l = leads.find((n) => n.at <= e.at + 0.12 && n.at + n.len > e.at + 0.05);
      if (l && e.midi >= l.midi - 1) e.midi -= 12;
      if (l && e.midi >= l.midi - 1) continue;
      if (e.midi < GUI_LO) continue;
      if (e.at > 0 && e.layer !== 'calm' && wind.some((o) => over(o, e) > 0.9 && Math.abs(o.midi - e.midi) === 1)) continue;
      ev.push(e);
    }
    const gp = golpe.length ? golpe[bi % golpe.length] : '';
    [...gp].forEach((c, k) => {
      if (c === 'X' || c === 'x') ev.push({ inst: 'golpe', at: (k * size) / gp.length, midi: c === 'X' ? 0 : 1, len: 0.5, vel: v(c === 'X' ? 84 : 60) });
    });
    for (const e of leads) if (e.len >= 2.8) ev.push({ inst: 'ocarina', at: e.at, midi: e.midi, len: e.len, vel: 40, layer: 'calm' });
    const harm = half.map((ch, k): Harm => {
      let low = root + (ch.bass ?? ch.tones[0]);
      while (low > 52) low -= 12;
      while (low < 40) low += 12;
      return { at: k * span, span, bass: low, pcs: pcsOf(ch) };
    });
    return { events: ev.sort((x, y) => x.at - y.at), size, chordPcs: c0, section: name, harm, dyn: d, end, ...(sec.corte ? { corte: true } : {}) };
  });
}

export interface Compiled {
  bpm: number;
  root: number;
  minor: boolean;
  lp?: number;
  intro: Bar[];
  /** Compassos por etapa (sempre pelo menos uma). */
  stages: Bar[][];
  /** A mesma música com outras vozes do violão (toca nas voltas ímpares). */
  alts: Bar[][];
}

/** Junta o tema do mundo e o jeito da fase. Fase sem jeito próprio ganha tom e andamento pelo id. */
export function themeFor(th: Theme, level?: string): Theme {
  if (!level) return th;
  const own = th.levels?.[level];
  const h = hash(level);
  const tw: Tweak = own ?? { transpose: [-2, 0, 2, 3][h % 4], tempo: 0.96 + ((h >> 4) % 9) / 100 };
  const sections = { ...th.sections, ...tw.sections };
  for (const [k, g] of Object.entries(tw.grooves ?? {})) if (sections[k]) sections[k] = { ...sections[k], groove: g };
  return {
    ...th,
    mode: tw.mode ?? th.mode,
    meter: tw.meter ?? th.meter,
    root: th.root + (tw.transpose ?? 0),
    bpm: Math.round(th.bpm * (tw.tempo ?? 1)),
    sections,
    intro: tw.intro ?? th.intro,
    form: tw.form ?? th.form,
    formAlt: tw.formAlt ?? (tw.form ? undefined : th.formAlt),
    stages: tw.stages ?? (tw.form ? undefined : th.stages),
  };
}

/**
 * Mão que abafa: nota do violão que passa do fim do compasso só continua soando se pertence ao acorde
 * seguinte; senão raspa na primeira nota da melodia nova.
 */
function damp(list: Bar[], after?: Bar): Bar[] {
  return list.map((b, i) => {
    const next = list[i + 1] ?? after;
    const rings = (e: Ev) => e.inst === 'guitar' && e.at < b.size && e.at + e.len > b.size + 0.05 && !next?.chordPcs.includes(e.midi % 12);
    return next && b.events.some(rings) ? { ...b, events: b.events.map((e) => (rings(e) ? { ...e, len: Math.max(0.2, b.size - e.at) } : e)) } : b;
  });
}

export function compile(theme: Theme, level?: string): Compiled {
  const th = themeFor(theme, level);
  const seed = hash(level ?? 'tema') % 99991;
  const cache = new Map<string, Bar[]>();
  const sec = (name: string, alt: boolean): Bar[] => {
    const key = `${name}|${alt}`;
    if (!cache.has(key)) {
      const s = th.sections[name];
      if (!s) throw new Error(`Seção "${name}" não existe`);
      cache.set(key, sectionBars(th, name, s, th.root, alt, seed + hash(key) % 9973));
    }
    return cache.get(key)!;
  };
  const forms = th.stages?.length ? th.stages : [th.form];
  const outras = !th.stages?.length && th.formAlt ? [th.formAlt] : forms;
  const alts = outras.map((f) => f.flatMap((n) => sec(n, true)));
  const stages = forms.map((f) => f.flatMap((n) => sec(n, false)));
  // O tocador alterna as duas versões pelo número do compasso: têm de ter o mesmo tamanho.
  if (alts.some((a, i) => a.length !== stages[i].length)) throw new Error(`formAlt com ${alts[0].length} compassos, esperados ${stages[0].length}`);
  return {
    bpm: th.bpm,
    root: th.root,
    minor: th.mode[2] === 3,
    lp: th.lp,
    intro: damp((th.intro ?? []).flatMap((n) => sec(n, false)), stages[0][0]),
    stages: stages.map((b, k) => damp(b, alts[k][0])),
    alts: alts.map((b, k) => damp(b, stages[k][0])),
  };
}
