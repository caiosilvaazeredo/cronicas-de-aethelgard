import { Soundfont } from 'smplr';
import { audio, settings } from './settings';

/**
 * Trilha do jogo: solista (flauta; ocarina no menu, em dueto só com o violão dedilhado, flauta de Pã nas ilhas, clarinete nas minas, celesta no céu), VIOLÃO e HARPA (e piano elétrico macio), com amostras de instrumentos de verdade
 * (soundfont FluidR3_GM, em public/assets/sf) tocadas pela biblioteca `smplr`.
 *
 * Três "famílias" de arranjo, inspiradas no clima (não nas melodias) de Zelda:
 *  - 'storm'  (à la Song of Storms): valsa em menor; o violão faz "baixo-acorde-acorde"
 *             (oom-pah-pah), a flauta canta frases sincopadas e a harpa fecha cada frase.
 *  - 'gerudo' (à la Gerudo Valley): rasgueado flamenco no violão (batidas rápidas com acento),
 *             cadência andaluza (i–VII–VI–V), flauta ágil por cima e harpa arpejando.
 *  - 'calm'   (vales, memórias, conversas): violão dedilhado, harpa em arpejo lento e flauta longa.
 *
 * Cada fase tem a sua música (tom, andamento, progressão e melodia derivados do id da fase), mas a
 * troca NUNCA corta: a música é um relógio só. `playMusic` não reinicia nada — agenda a mudança
 * para o próximo início de compasso, o andamento desliza até o novo e a harmonia continua com os
 * mesmos instrumentos. Parece sempre a mesma música, mudando de humor.
 */

type Family = 'storm' | 'gerudo' | 'calm';

interface Style {
  family: Family;
  bpm: number;
  /** Tônica (nota MIDI do baixo do violão). */
  root: number;
  mode: number[];
  /** Graus (índice na escala) de cada compasso das seções A e B. */
  progA: number[];
  progB: number[];
  density: number;
  seed: number;
  /** Harpa: 0 (quase nada) a 1 (arpejo constante). */
  harp: number;
  /** Quem canta a melodia (padrão: flauta). A ocarina é mais redonda, quase sem agudos. */
  lead?: Inst;
  /** Desloca a melodia (semitons) depois de posta na região: -12 = uma oitava abaixo, mesmo desenho. */
  shift?: number;
  /** Piano elétrico (Rhodes, bem macio) em acordes sustentados por baixo da melodia: força (0 = sem piano). */
  piano?: number;
  /** Corte do passa-baixa nesta música (padrão 3600 Hz). */
  lp?: number;
  /** Áreas de ação: o violão dobra o baixo uma oitava abaixo, com mais peso. */
  bassDouble?: boolean;
  /** Dueto: só o solista e o violão clássico dedilhado (fingerstyle), sem piano nem harpa. */
  duo?: boolean;
}

const DORIAN = [0, 2, 3, 5, 7, 9, 10];
const AEOLIAN = [0, 2, 3, 5, 7, 8, 10];
const HARMONIC = [0, 2, 3, 5, 7, 8, 11];
const PHRYG_DOM = [0, 1, 4, 5, 7, 8, 10];
const IONIAN = [0, 2, 4, 5, 7, 9, 11];
const MIXO = [0, 2, 4, 5, 7, 9, 10];
const LYDIAN = [0, 2, 4, 6, 7, 9, 11];

export type Track =
  | 'menu' | 'world' | 'mare' | 'pradaria' | 'lagoa' | 'teias' | 'forja' | 'bosque' | 'minas' | 'ceu' | 'reino'
  | 'centro' | 'boss' | 'final' | 'memory' | 'story' | 'versus' | 'flight';

// Cadência andaluza (i, VII, VI, V) em graus da escala menor harmônica / frígia dominante.
const ANDALUZ = [0, 6, 5, 4, 0, 6, 5, 4];

const STYLES: Record<Track, Style> = {
  menu: { family: 'storm', bpm: 112, root: 50, mode: DORIAN, progA: [0, 0, 3, 3, 0, 0, 4, 4], progB: [6, 6, 3, 3, 0, 5, 4, 4], density: 0.6, seed: 11, harp: 0.3, lead: 'ocarina', shift: -12, lp: 2400, duo: true },
  world: { family: 'calm', bpm: 96, root: 48, mode: IONIAN, progA: [0, 3, 4, 0, 5, 3, 1, 4], progB: [5, 3, 0, 4, 5, 1, 3, 4], density: 0.5, seed: 23, harp: 0.8 },
  mare: { family: 'storm', bpm: 120, root: 50, mode: AEOLIAN, progA: [0, 0, 5, 6, 0, 0, 3, 4], progB: [3, 3, 0, 0, 5, 6, 4, 4], density: 0.62, seed: 37, harp: 0.4, lead: 'panflute' },
  pradaria: { family: 'gerudo', bpm: 132, root: 47, mode: MIXO, progA: [0, 6, 3, 0, 0, 6, 4, 0], progB: [3, 3, 0, 0, 6, 6, 4, 4], density: 0.66, seed: 41, harp: 0.3, bassDouble: true },
  lagoa: { family: 'calm', bpm: 84, root: 45, mode: DORIAN, progA: [0, 3, 0, 3, 6, 3, 4, 0], progB: [5, 3, 6, 0, 5, 3, 4, 4], density: 0.45, seed: 53, harp: 1 },
  teias: { family: 'storm', bpm: 104, root: 45, mode: HARMONIC, progA: [0, 0, 5, 4, 0, 3, 5, 4], progB: [3, 5, 1, 4, 3, 5, 4, 4], density: 0.5, seed: 67, harp: 0.6 },
  forja: { family: 'gerudo', bpm: 144, root: 45, mode: PHRYG_DOM, progA: ANDALUZ, progB: [0, 1, 0, 1, 6, 5, 4, 4], density: 0.68, seed: 71, harp: 0.3, bassDouble: true },
  bosque: { family: 'storm', bpm: 126, root: 48, mode: LYDIAN, progA: [0, 1, 0, 1, 4, 3, 1, 4], progB: [3, 4, 2, 5, 3, 1, 4, 4], density: 0.64, seed: 83, harp: 0.5 },
  minas: { family: 'gerudo', bpm: 128, root: 45, mode: HARMONIC, progA: ANDALUZ, progB: [3, 3, 0, 0, 5, 5, 4, 4], density: 0.6, seed: 97, harp: 0.3, lead: 'clarinet' },
  ceu: { family: 'gerudo', bpm: 150, root: 47, mode: PHRYG_DOM, progA: [0, 1, 0, 6, 0, 1, 5, 4], progB: [3, 1, 6, 0, 3, 1, 4, 4], density: 0.68, seed: 101, harp: 0.4, lead: 'celesta', shift: -12 },
  reino: { family: 'storm', bpm: 132, root: 47, mode: HARMONIC, progA: [0, 3, 4, 0, 5, 3, 4, 4], progB: [5, 1, 4, 0, 5, 3, 4, 4], density: 0.64, seed: 113, harp: 0.6 },
  centro: { family: 'calm', bpm: 72, root: 46, mode: HARMONIC, progA: [0, 5, 0, 4, 0, 5, 1, 4], progB: [5, 1, 4, 0, 5, 1, 4, 4], density: 0.35, seed: 127, harp: 0.9 },
  boss: { family: 'gerudo', bpm: 156, root: 45, mode: HARMONIC, progA: ANDALUZ, progB: [5, 6, 0, 0, 5, 6, 4, 4], density: 0.72, seed: 131, harp: 0.4 },
  final: { family: 'gerudo', bpm: 164, root: 46, mode: PHRYG_DOM, progA: ANDALUZ, progB: [0, 1, 0, 1, 5, 6, 4, 4], density: 0.74, seed: 149, harp: 0.6 },
  memory: { family: 'calm', bpm: 70, root: 48, mode: IONIAN, progA: [0, 5, 3, 4, 0, 5, 1, 4], progB: [3, 4, 5, 0, 3, 4, 1, 4], density: 0.5, seed: 157, harp: 1 },
  story: { family: 'calm', bpm: 80, root: 45, mode: DORIAN, progA: [0, 3, 0, 4, 5, 3, 1, 4], progB: [3, 4, 0, 5, 3, 4, 6, 4], density: 0.4, seed: 163, harp: 0.8 },
  versus: { family: 'gerudo', bpm: 146, root: 47, mode: DORIAN, progA: [0, 0, 6, 6, 3, 3, 4, 4], progB: [5, 5, 3, 3, 0, 0, 4, 4], density: 0.68, seed: 173, harp: 0.3 },
  flight: { family: 'storm', bpm: 150, root: 47, mode: MIXO, progA: [0, 6, 3, 4, 0, 6, 3, 0], progB: [3, 4, 5, 6, 3, 4, 6, 6], density: 0.7, seed: 181, harp: 0.5 },
};

function rng(seed: number): () => number {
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

function hash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}

const PROGS_MINOR = [ANDALUZ, [0, 5, 3, 4, 0, 5, 3, 4], [0, 3, 0, 4, 5, 3, 4, 4], [0, 6, 3, 4, 0, 6, 5, 4]];
const PROGS_MAJOR = [[0, 3, 4, 0, 5, 3, 1, 4], [0, 4, 5, 3, 0, 4, 3, 4], [0, 5, 3, 4, 0, 5, 1, 4], [0, 3, 0, 4, 5, 3, 4, 4]];

/** A música de uma fase: mesma família da área, com tom, andamento, progressão e melodia próprios. */
function variantOf(base: Style, id: string): Style {
  const h = hash(id);
  const r = rng(h);
  const minor = base.mode[2] === 3;
  const pick = <T>(a: T[]): T => a[Math.floor(r() * a.length)];
  return {
    ...base,
    seed: (h % 99991) + 7,
    root: base.root + pick([-2, 0, 0, 2, 3]),
    bpm: Math.round(base.bpm * (0.93 + r() * 0.14)),
    progA: r() < 0.4 ? base.progA : pick(minor ? PROGS_MINOR : PROGS_MAJOR),
    progB: r() < 0.5 ? base.progB : pick(minor ? PROGS_MINOR : PROGS_MAJOR),
    density: Math.max(0.35, Math.min(0.78, base.density + (r() - 0.5) * 0.16)),
  };
}

// ------------------------------------------------------------------
// Composição: cada compasso vira uma lista de notas com o instante (em colcheias) dentro dele.
// ------------------------------------------------------------------

type Inst = 'flute' | 'ocarina' | 'panflute' | 'clarinet' | 'celesta' | 'piano' | 'guitar' | 'harp';
/**
 * Camada de um evento: sem camada toca sempre (menos no modo calmo); 'tense' só entra com tensão
 * (chefe, fuga); 'calm' só com o jogo pausado ou numa conversa (piano e harpa, bem baixinho).
 */
type Layer = 'tense' | 'calm';
interface Ev {
  inst: Inst;
  /** Instante em colcheias desde o início do compasso (pode ter frações). */
  at: number;
  midi: number;
  /** Duração em colcheias. */
  len: number;
  vel: number;
  layer?: Layer;
  /** Melodia principal (flauta e companhia). */
  lead?: boolean;
  /** Piano: 'duet' é a voz que canta junto com a melodia; 'lh' a mão esquerda. */
  voice?: 'duet' | 'lh';
}
interface Bar {
  events: Ev[];
  /** Colcheias no compasso. */
  size: number;
  /** Jeito do piano neste compasso (para testes e depuração). */
  mode?: DuetMode;
  /** Classes de nota do acorde do compasso (0–11). */
  chordPcs?: number[];
}

/**
 * Como o piano canta junto com a melodia: em terças/sextas logo abaixo (dueto), em eco (a mesma
 * frase meio compasso depois), respondendo nos respiros e notas longas, ou em movimento contrário.
 */
type DuetMode = 'answer' | 'thirds' | 'echo' | 'contrary';
const DUET_MODES: DuetMode[] = ['thirds', 'echo', 'answer', 'contrary'];
/** Região das amostras do piano (aparadas): Ré3 a Dó#5. */
const PIANO_LO = 50;
const PIANO_HI = 73;

/**
 * Compõe a música. 'alt' é a versão da repetição: mesma harmonia e mesmo ritmo, mas notas de
 * passagem diferentes e acordes em outra inversão (a música muda um pouco a cada volta).
 */
function compose(st: Style, alt = false): Bar[] {
  const r = rng(st.seed);
  // Notas de passagem e o "jeito humano" da melodia têm sorteios próprios (a versão alternativa troca só eles).
  const rp = rng(st.seed * 7 + (alt ? 3 : 1));
  const hum = rng(st.seed * 13 + (alt ? 5 : 2));
  const n = st.mode.length;
  const beats = st.family === 'storm' ? 3 : 4;
  const spb = beats * 2;
  const midiOf = (deg: number, oct: number) => st.root + 12 * (oct + Math.floor(deg / n)) + st.mode[((deg % n) + n) % n];
  const chord = (c: number) => [c, c + 2, c + 4];
  /** Acorde de violão em posição fechada (5 cordas), sem passar de Mi4. Na repetição, outra inversão. */
  const guitarChord = (c: number) => {
    let notes = [midiOf(c, 0), midiOf(c + 4, 0), midiOf(c, 1), midiOf(c + 2, 1), midiOf(c + 4, 1)];
    if (alt) notes = [notes[0], midiOf(c + 2, 0), midiOf(c + 4, 0), midiOf(c, 1), midiOf(c + 2, 1)];
    return notes.map((m) => (m > 76 ? m - 12 : m)).sort((a, b) => a - b);
  };
  /** Acorde do piano (Mi3–Sol4, abaixo da melodia); na repetição, outra inversão. */
  const pianoChord = (c: number) => {
    const v = chord(c).map((t) => midiOf(t, 1)).map((m) => (m > 67 ? m - 12 : m < 52 ? m + 12 : m)).sort((a, b) => a - b);
    if (alt) {
      if (v[0] + 12 <= 67) v.push(v.shift()! + 12);
      else v.unshift(v.pop()! - 12);
    }
    return v;
  };

  type Note = { s: number; d: number; len: number };
  const melody = (prog: number[]): Note[][] => {
    let cur = prog[0] + n + 2;
    const motif: Note[][] = [];
    return prog.map((c, bi) => {
      const cadence = bi === prog.length - 1;
      if (bi >= 4 && bi <= 6 && motif[bi - 4]) return motif[bi - 4].map((x) => ({ ...x, d: x.d + c - prog[bi - 4] }));
      let out: Note[] = [];
      for (let s = 0; s < spb; s++) {
        if (cadence && s > 0) break;
        const strong = s === 0 || (st.family === 'storm' && s === 3);
        const p = strong ? 0.92 : s % 2 === 0 ? st.density : st.density * 0.6;
        if (r() > p) continue;
        if (strong || cadence) {
          const tones = chord(c).flatMap((t) => [t + n, t + 2 * n]);
          const near = tones.filter((t) => Math.abs(t - cur) <= 3);
          cur = cadence ? c + n : near.length ? near[Math.floor(r() * near.length)] : tones[0];
        } else cur += [-2, -1, -1, 1, 1, 2][Math.floor(rp() * 6)];
        cur = Math.max(n, Math.min(2 * n + 3, cur));
        out.push({ s, d: cur, len: 1 });
      }
      // Respiração: no fim de cada frase de 4 compassos a melodia para antes, deixando um respiro
      // (é onde a harpa faz o glissando).
      if (bi % 4 === 3 && !cadence && out.length > 1) out = out.filter((x, i) => i === 0 || x.s < spb - 2);
      for (let i = 0; i < out.length; i++) out[i].len = Math.min(4, (out[i + 1]?.s ?? spb) - out[i].s);
      if (bi % 4 === 3 && !cadence) {
        const last = out[out.length - 1];
        if (last) last.len = Math.max(1, Math.min(last.len, spb - 2 - last.s) * 0.8);
      }
      if (cadence && out[0]) out[0].len = spb - 1.5;
      if (bi <= 2) motif[bi] = out;
      return out;
    });
  };

  const leadInst = st.lead ?? 'flute';
  let lastMode: DuetMode | undefined;
  const section = (prog: number[], variant: number, idx: number): Bar[] => {
    const mel = melody(prog);
    // Jeito do piano em cada frase de 4 compassos: a 1ª frase da música só responde (a melodia se
    // apresenta sozinha); depois, sorteado sem repetir o anterior, e diferente a cada volta.
    const rd = rng(st.seed * 31 + idx * 7 + (alt ? 11 : 0));
    const phraseModes: DuetMode[] = [];
    for (let ph = 0; ph < 2; ph++) {
      const prev = phraseModes[ph - 1] ?? lastMode;
      const opts = DUET_MODES.filter((m) => m !== prev);
      phraseModes.push(idx === 0 && ph === 0 && !alt ? 'answer' : opts[Math.floor(rd() * opts.length)]);
    }
    lastMode = phraseModes[1];
    return prog.map((c, bi) => {
      const ev: Ev[] = [];
      const add = (inst: Inst, at: number, midi: number, len: number, vel: number, layer?: Layer) => ev.push({ inst, at, midi, len, vel, layer });
      // De vez em quando um compasso só com harpa e piano (um respiro no meio da seção B).
      const rest = variant === 2 && bi === 3;
      const leadMidi = (d: number) => {
        let midi = midiOf(d, 1);
        while (midi > 86) midi -= 12;
        while (midi < 62) midi += 12;
        return midi + (st.shift ?? 0);
      };
      // Melodia: na região média (nunca estridente). Viva: cada nota com força e início levemente
      // diferentes, e o tempo forte um pouco mais acentuado.
      if (!rest) {
        for (const m of mel[bi]) {
          const base = variant === 2 ? 70 : 82;
          const vel = Math.round(base + (m.s === 0 ? 5 : 0) + (hum() - 0.5) * 12);
          const at = Math.max(0, m.s + (m.s === 0 ? 0 : (hum() - 0.5) * 0.08));
          ev.push({ inst: leadInst, at, midi: leadMidi(m.d), len: m.len * 0.95, vel, lead: true });
        }
      }
      // Piano que canta junto (ver duet abaixo).
      const mode = phraseModes[bi < 4 ? 0 : 1];
      if (!rest && !st.duo) duet(ev, mel[bi], mel[bi + 1], c, mode, variant, bi, leadMidi, rd);
      const gc = guitarChord(c);
      const bass = midiOf(c, 0) > 52 ? midiOf(c, 0) - 12 : midiOf(c, 0);
      const strum = (at: number, vel: number, down = true, spread = 0.06, layer?: Layer) =>
        (down ? gc : [...gc].reverse()).forEach((m, k) => add('guitar', at + k * spread, m, 1.6, vel - k * 3, layer));
      if (st.duo) {
        fingerstyle(ev, c, bi, prog.length, rest, gc, bass);
        return { events: ev.sort((x, y) => x.at - y.at), size: spb, chordPcs: chord(c).map((t) => ((midiOf(t, 0) % 12) + 12) % 12) };
      }
      if (rest) {
        // sem violão neste compasso
      } else if (st.family === 'storm') {
        // Valsa: baixo no 1, acorde no 2 e no 3 (oom-pah-pah).
        add('guitar', 0, bass, 2, 92);
        strum(2, 66, true, 0.05);
        strum(4, 60, false, 0.05);
        if (bi % 2 === 1) add('guitar', 5, midiOf(c + 4, 0) > 52 ? midiOf(c + 4, 0) - 12 : midiOf(c + 4, 0), 1, 70);
        // Tensão: rasgueado nos contratempos.
        strum(3, 56, false, 0.03, 'tense');
        strum(5, 52, false, 0.03, 'tense');
      } else if (st.family === 'gerudo') {
        // Rasgueado: batidas em semicolcheia com acentos (3+3+2), baixo no tempo forte.
        add('guitar', 0, bass, 2, 96);
        const accents = [0, 1.5, 3, 4.5, 6];
        for (let h = 0; h < 8; h += 0.5) {
          const acc = accents.includes(h);
          // As batidas que ficam de fora entram com tensão (rasgueado cheio).
          if (!acc && r() < 0.35) strum(h, 52, Math.round(h * 2) % 2 === 0, 0.02, 'tense');
          else strum(h, acc ? 74 : 44, Math.round(h * 2) % 2 === 0, acc ? 0.035 : 0.02);
        }
      } else {
        // Dedilhado: baixo e as cordas de cima em sequência.
        const pat = [bass, gc[2], gc[3], gc[4], gc[3], gc[2], bass + 7, gc[3]];
        pat.forEach((m, k) => add('guitar', k, m, 1.8, k === 0 ? 84 : 58));
        strum(0, 60, true, 0.05, 'tense');
        strum(4, 54, true, 0.05, 'tense');
      }
      // Áreas de ação: o baixo dobrado uma oitava abaixo, com peso, no 1 e no meio do compasso.
      if (st.bassDouble && !rest) {
        add('guitar', 0, bass - 12, 2.5, 100);
        add('guitar', spb / 2, bass - 12, 1.5, 84);
      }
      // Piano: acorde fechado na região média, abaixo da melodia, dedilhado bem de leve no 1º tempo e
      // segurado o compasso todo; na valsa, um toque mais fraco no 3º tempo. Nunca passa da melodia.
      const pv = pianoChord(c);
      if (rest) pv.forEach((m, k) => add('piano', k * 0.12, m, spb - 0.2, 50 - k * 4));
      // Harpa: arpejo subindo (e um glissando no fim de cada frase de 4 compassos).
      const up = chord(c).map((t) => midiOf(t, 2)).concat(midiOf(c, 3)).map((m) => Math.min(84, m));
      if (rest) up.concat([...up].reverse().slice(1)).forEach((m, k) => add('harp', k * (spb / 7), m, 2.5, 56));
      else if (r() < st.harp || bi % 4 === 3) {
        if (bi % 4 === 3) up.forEach((m, k) => add('harp', spb - 2 + k * 0.25, m, 3, 64 - k * 4));
        else up.forEach((m, k) => add('harp', k * (spb / 4), m, 2.5, 52));
      }
      // Calmo (pausa, conversa): só piano segurando o acorde e harpa em arpejo lento, bem baixinho.
      pv.forEach((m, k) => add('piano', k * 0.15, m, spb - 0.2, 40 - k * 3, 'calm'));
      up.forEach((m, k) => add('harp', k * (spb / 4), m, 3, 36, 'calm'));
      return { events: ev.sort((x, y) => x.at - y.at), size: spb, mode, chordPcs: chord(c).map((t) => ((midiOf(t, 0) % 12) + 12) % 12) };
    });
  };

  /**
   * Violão clássico dedilhado (fingerstyle), para o dueto com o solista: o polegar faz o baixo no
   * 1º tempo (e a quinta no meio dos compassos pares), os dedos i-m-a sobem e descem pelas cordas de
   * cima, notas deixadas soando. No fim de cada frase, o acorde é arpejado devagar (como um
   * "rasgueo" de dedo) e desce de volta. Nunca toca por cima da melodia no mesmo instante.
   */
  const fingerstyle = (ev: Ev[], c: number, bi: number, bars: number, rest: boolean, gc: number[], bass: number) => {
    const g: Ev[] = [];
    const pluck = (at: number, midi: number, len: number, vel: number, layer?: Layer) =>
      g.push({ inst: 'guitar', at, midi, len, vel: Math.round(vel + (hum() - 0.5) * 8), layer });
    const [i, m, a] = [gc[2], gc[3], gc[4]];
    const end = bi % 4 === 3 || bi === bars - 1 || rest;
    pluck(0, bass, spb, 84);
    if (end) {
      // Acorde arpejado devagar e a volta descendo.
      gc.slice(1).forEach((n2, k) => pluck(0.12 * (k + 1), n2, spb - 0.5, 60 - k * 3));
      [a, m, i].forEach((n2, k) => pluck(spb / 2 + k, n2, 2, 52));
    } else {
      // p-i-m-a-m-i (na volta da música, p-a-m-i-m-a), cada nota deixada soando.
      const up = alt ? [a, m, i, m, a] : [i, m, a, m, i];
      const steps = spb === 6 ? up : [...up, alt ? m : a, i];
      steps.forEach((n2, k) => pluck(k + 1, n2, 2.6, k === 2 ? 60 : 54));
      if (bi % 2 === 1) pluck(spb / 2, Math.min(bass + 7, gc[1]), spb / 2, 70);
    }
    // Calmo (pausa, conversa): o mesmo violão, só um arpejo lento e baixinho.
    [bass, i, m, a].forEach((n2, k) => pluck(k * (spb / 4), n2, 3, 38 - k * 2, 'calm'));
    // Nada por cima da melodia: a nota do violão que bater junto, acima dela, desce uma oitava ou sai.
    const leads = ev.filter((e) => e.lead);
    for (const e of g) {
      const l = leads.find((x) => Math.abs(x.at - e.at) < 0.2);
      if (l && e.midi >= l.midi) e.midi -= 12;
      if (l && e.midi >= l.midi) continue;
      ev.push(e);
    }
  };

  /**
   * A voz do piano num compasso. Fica sempre abaixo da melodia (pelo menos uma terça menor) e dentro
   * das amostras; nos tempos fortes, canta notas do acorde.
   */
  const duet = (ev: Ev[], notes: Note[], next: Note[] | undefined, c: number, mode: DuetMode, variant: number, bi: number, leadMidi: (d: number) => number, rd: () => number) => {
    const vel = (st.piano ? st.piano + 6 : 58) - (variant === 2 ? 6 : 0);
    const chordDeg = (d: number) => [c, c + 2, c + 4].some((t) => (((d - t) % n) + n) % n === 0);
    /** Nota da melodia soando em s (MIDI), ou null. */
    const leadAt = (s: number) => {
      const m = notes.find((x) => x.s <= s + 0.01 && x.s + x.len > s + 0.01);
      return m ? leadMidi(m.d) : null;
    };
    /** Põe a nota (grau) na região do piano, abaixo da melodia que estiver soando. */
    const place = (d: number, at: number): number | null => {
      let m = leadMidi(d);
      const top = Math.min(PIANO_HI, (leadAt(at) ?? 99) - 3, (leadAt(at + 0.5) ?? 99) - 3);
      while (m > top) m -= 12;
      return m >= PIANO_LO ? m : null;
    };
    const play = (d: number, at: number, len: number, v = vel) => {
      if (at >= spb - 0.05) return;
      const m = place(d, at);
      if (m === null) return;
      ev.push({ inst: 'piano', at, midi: m, len: Math.max(0.5, Math.min(len, spb - at)), vel: Math.round(v + (rd() - 0.5) * 8), voice: 'duet' });
    };
    /** Nota do acorde mais perto de d. */
    const snap = (d: number) => {
      for (const k of [0, -1, 1, -2, 2, -3, 3]) if (chordDeg(d + k)) return d + k;
      return d;
    };
    const strong = (at: number) => Number.isInteger(at) && at % 2 === 0;
    // Mão esquerda: nota grave do acorde no 1, e a quinta no meio do compasso nos compassos pares.
    const lhVel = (st.piano ?? 46) - 8;
    const lh = (d: number, at: number, len: number) => {
      let m = midiOf(d, 0);
      while (m < PIANO_LO) m += 12;
      while (m > 57) m -= 12;
      if (m < PIANO_LO) m += 12;
      const top = (leadAt(at) ?? 99) - 3;
      if (m <= top) ev.push({ inst: 'piano', at, midi: m, len, vel: lhVel, voice: 'lh' });
    };
    lh(c, 0, spb / 2);
    if (bi % 2 === 0) lh(c + 4, spb / 2, spb / 2 - 0.3);

    if (mode === 'thirds') {
      // Dueto: logo abaixo, em terça ou sexta (a que for nota do acorde nos tempos fortes).
      for (const m of notes) {
        if (!strong(m.s) && rd() < 0.25) continue;
        const a = m.d - 2;
        const b = m.d - 5;
        const d = strong(m.s) ? (chordDeg(a) ? a : chordDeg(b) ? b : snap(a)) : rd() < 0.6 ? a : b;
        play(d, m.s, m.len * 0.95);
      }
    } else if (mode === 'echo') {
      // Eco: a mesma frase meio compasso depois, uma sexta abaixo.
      const off = spb === 6 ? 3 : 4;
      for (const m of notes) {
        const at = m.s + off;
        if (at >= spb) continue;
        const d = m.d - 5;
        play(strong(at) && !chordDeg(d) ? snap(d) : d, at, Math.min(m.len, 2));
      }
      // O começo do compasso (antes do eco): uma nota do acorde segurada.
      play(snap((notes[0]?.d ?? c + n) - 5), 0, off - 0.2, vel - 6);
    } else if (mode === 'answer') {
      // Resposta: canta nos espaços — notas longas e respiros da melodia — com uma frasezinha própria.
      for (let i = 0; i < notes.length; i++) {
        const m = notes[i];
        if (m.len < 2.5) continue;
        const goal = (notes[i + 1] ?? next?.[0])?.d ?? m.d;
        let d = snap(m.d - 5);
        const steps = m.len >= 4 ? 3 : 2;
        for (let k = 0; k < steps; k++) {
          const at = m.s + 1 + k;
          if (strong(at)) d = snap(d);
          play(d, at, 1);
          d += Math.sign(goal - 5 - d) || (k % 2 ? -1 : 1);
        }
      }
      if (!notes.length || notes[0].s > 0) play(snap(c + n), 0, 2);
      // Respiro do fim da frase: uma escalinha descendo até a nota do acorde.
      if (bi % 4 === 3) {
        let d = snap(c + n + 2) + 1;
        for (const at of [spb - 2, spb - 1.5, spb - 1, spb - 0.5]) play(d--, at, 0.5, vel - 4);
      }
    } else {
      // Contrário: notas do acorde nos tempos; quando a melodia sobe, o piano desce (e vice-versa),
      // com uma nota de passagem entre os tempos.
      let d = snap((notes[0]?.d ?? c + n) - 7);
      let prevLead = leadAt(0);
      for (let at = 0; at < spb; at += 2) {
        const l = leadAt(at);
        const dir = l !== null && prevLead !== null ? Math.sign(l - prevLead) : 0;
        prevLead = l ?? prevLead;
        let nd = d - (dir || (rd() < 0.5 ? 1 : -1)) * 2;
        nd = snap(nd);
        if (nd === d) nd = snap(d + (dir > 0 ? -3 : 3));
        play(nd, at, 1.6);
        if (Math.abs(nd - d) >= 2 && at > 0) play(Math.round((nd + d) / 2), at - 1, 0.9, vel - 8);
        d = nd;
      }
    }
  };

  return [...section(st.progA, 0, 0), ...section(st.progA, 1, 1), ...section(st.progB, 2, 2), ...section(st.progA, 1, 3)];
}

/** Introdução: os 2 primeiros compassos só com o violão (a melodia entra depois). */
function introOf(bars: Bar[]): Bar[] {
  return bars.slice(0, 2).map((b) => ({ size: b.size, events: b.events.filter((e) => e.inst === 'guitar' || e.layer === 'calm') }));
}

// ------------------------------------------------------------------
// Tocador: um relógio contínuo. Trocar de música não para nada.
// ------------------------------------------------------------------

let bus: GainNode | null = null;
let duckGain: GainNode | null = null;
/** Saída das vinhetas: fora do duckGain (a trilha abaixa, a vinheta não) e com volume próprio. */
let jingleGain: GainNode | null = null;
/** Instrumentos só das vinhetas (harpa, flauta, piano), ligados ao jingleGain. */
const jinst: Partial<Record<Inst, Soundfont>> = {};
const jloaded = new Set<Inst>();
let lowpass: BiquadFilterNode | null = null;
const inst: Partial<Record<Inst, Soundfont>> = {};
/** Instrumentos que já terminaram de baixar (os solistas de cada mundo baixam só quando precisam). */
const loaded = new Set<Inst>();
let ready = false;
let ctx: AudioContext | null = null;
const SF: Record<Inst, [string, number]> = {
  guitar: ['acoustic_guitar_nylon', 105],
  harp: ['orchestral_harp', 78],
  flute: ['flute', 88],
  ocarina: ['ocarina', 92],
  piano: ['electric_piano_1', 80],
  panflute: ['pan_flute', 86],
  clarinet: ['clarinet', 90],
  celesta: ['celesta', 84],
};
const DECAY: Partial<Record<Inst, number>> = { flute: 0.12, ocarina: 0.12, panflute: 0.12, clarinet: 0.12, piano: 0.8, celesta: 0.7 };

/** Baixa um instrumento (uma vez). */
function want(i: Inst): Promise<unknown> {
  const a = ctx;
  if (!a || !duckGain) return Promise.resolve();
  if (!inst[i]) {
    const [name, volume] = SF[i];
    const sf = new Soundfont(a, { instrumentUrl: `./assets/sf/${name}-mp3.js`, destination: duckGain, volume });
    inst[i] = sf;
    sf.load.then(() => loaded.add(i)).catch(() => {
      /* sem amostra: a flauta canta no lugar */
    });
  }
  return inst[i]!.load;
}

type Intensity = 'normal' | 'tense' | 'calm';
let intensity: Intensity = 'normal';
/**
 * Intensidade por situação, sem cortes (as camadas entram e saem nota a nota):
 * 'tense' (chefe lutando, fuga) entra o rasgueado cheio, o violão mais forte e o andamento sobe um pouco;
 * 'calm' (pausa, conversa) fica só piano e harpa, bem baixinho.
 */
export function setMusicIntensity(i: Intensity): void {
  intensity = i;
}
let timer: number | undefined;

interface Song {
  key: string;
  track: Track;
  style: Style;
  intro: Bar[];
  bars: Bar[];
  /** A mesma música com outras passagens e inversões (toca nas voltas ímpares). */
  alt: Bar[];
}

/** O compasso 'i' de uma música: introdução, depois a música em laço alternando as duas versões. */
function barOf(s: Song, i: number): Bar {
  if (i < s.intro.length) return s.intro[i];
  const j = i - s.intro.length;
  return (Math.floor(j / s.bars.length) % 2 ? s.alt : s.bars)[j % s.bars.length];
}
let current: Song | null = null;
let pending: Song | null = null;
/** Compasso tocando e o instante (no relógio do áudio) em que ele começou. */
let barIdx = 0;
let barStart = 0;
/** Andamento atual (desliza até o da música nova). */
let bpm = 100;
/** Próximo evento ainda não agendado dentro do compasso atual. */
let evIdx = 0;

function musicVol(): number {
  const s = settings();
  return (s.master / 10) * (s.music / 10);
}
/** Volume das vinhetas: quem zera só a música ainda ouve a vitória pelo volume dos efeitos. */
function jingleVol(): number {
  const s = settings();
  return (s.master / 10) * (Math.max(s.music, s.sfx) / 10);
}

function setup(a: AudioContext): void {
  if (bus) return;
  bus = a.createGain();
  bus.gain.value = musicVol();
  duckGain = a.createGain();
  // Sem agudos: passa-baixa suave na saída.
  const lp = a.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 3600;
  lp.Q.value = 0.4;
  lowpass = lp;
  duckGain.connect(bus).connect(lp).connect(a.destination);
  // Vinhetas: direto no passa-baixa, sem passar pelo duckGain nem pelo volume da música.
  jingleGain = a.createGain();
  jingleGain.gain.value = jingleVol();
  jingleGain.connect(lp);
  for (const i of ['harp', 'flute', 'piano'] as Inst[]) {
    const [name, volume] = SF[i];
    const sf = new Soundfont(a, { instrumentUrl: `./assets/sf/${name}-mp3.js`, destination: jingleGain, volume });
    jinst[i] = sf;
    sf.load.then(() => jloaded.add(i)).catch(() => {
      /* sem amostra: a vinheta usa a flauta */
    });
  }
  ctx = a;
  void Promise.all((['guitar', 'harp', 'flute', 'ocarina', 'piano'] as Inst[]).map(want))
    .then(() => {
      ready = true;
      barStart = a.currentTime + 0.1;
      evIdx = 0;
    })
    .catch(() => {
      /* sem amostras: fica em silêncio */
    });
}

/** Notas já agendadas (para a cena "tocar junto": o bardo, o martelo do ferreiro...). */
const played: Array<{ t: number; midi: number; inst: string }> = [];

/**
 * Notas que soaram desde 'since' (segundos do relógio de áudio) até agora, e o "agora".
 * Uso: guardar o 'now' devolvido e passar de novo na próxima chamada.
 */
export function musicNotesSince(since: number): { now: number; notes: Array<{ midi: number; inst: string }> } {
  const a = audio();
  if (!a || !ready) return { now: since, notes: [] };
  const now = a.currentTime;
  return { now, notes: played.filter((n) => n.t > since && n.t <= now) };
}

/** Tempo (batida) da música: índice da batida desde o compasso atual e a fração dentro dela. */
export function musicBeat(): { beat: number; frac: number } | null {
  const a = audio();
  if (!a || !ready || !current) return null;
  const b = 60 / bpm;
  const e = (a.currentTime - barStart) / b;
  return { beat: barIdx * 64 + Math.floor(e), frac: e - Math.floor(e) };
}

/** Ajusta o passa-baixa para a música atual (deslizando, sem estalo). */
function tone(a: AudioContext, at: number): void {
  if (!lowpass || !current) return;
  lowpass.frequency.setTargetAtTime(current.style.lp ?? 3600, Math.max(at, a.currentTime), 0.4);
}

function eighth(): number {
  return 60 / bpm / 2;
}

function schedule(): void {
  const a = audio();
  if (!a || !bus || !current || !ready) return;
  if (a.state === 'suspended') {
    void a.resume();
    return;
  }
  bus.gain.setTargetAtTime(musicVol(), a.currentTime, 0.05);
  // Aba escondida por muito tempo: retoma do compasso seguinte, sem despejar notas atrasadas.
  if (barStart < a.currentTime - 4) {
    barStart = a.currentTime + 0.1;
    evIdx = 0;
  }
  const horizon = a.currentTime + 0.3;
  for (let guard = 0; guard < 8; guard++) {
    const bar = barOf(current, barIdx);
    const e8 = eighth();
    while (evIdx < bar.events.length) {
      const ev = bar.events[evIdx];
      const t = barStart + ev.at * e8;
      if (t > horizon) return;
      const on = intensity === 'calm' ? ev.layer === 'calm' : ev.layer !== 'calm' && (ev.layer !== 'tense' || intensity === 'tense');
      if (on && t >= a.currentTime - 0.02) {
        // Solista do mundo ainda baixando: a flauta canta no lugar.
        const who: Inst = loaded.has(ev.inst) ? ev.inst : 'flute';
        const vel = intensity === 'tense' && ev.inst === 'guitar' ? Math.min(127, Math.round(ev.vel * 1.15)) : ev.vel;
        inst[who]?.start({ note: ev.midi, time: t, duration: ev.len * e8, velocity: vel, decayTime: DECAY[who] ?? 0.4 });
        played.push({ t, midi: ev.midi, inst: who });
        if (played.length > 64) played.shift();
      }
      evIdx++;
    }
    const end = barStart + bar.size * e8;
    if (end > horizon) return;
    // Fim do compasso: aqui (e só aqui) entra a música nova, e o andamento desliza até o dela.
    barStart = end;
    evIdx = 0;
    barIdx++;
    if (pending) {
      current = pending;
      pending = null;
      barIdx = 0;
      tone(a, end);
    }
    const target = current.style.bpm * (intensity === 'tense' ? 1.08 : 1);
    bpm += Math.max(-8, Math.min(8, target - bpm));
  }
}

/**
 * Toca a música de um lugar. Com 'variant' (o id da fase), é a versão daquela fase.
 * Nunca reinicia: a troca acontece no próximo compasso, com o andamento deslizando.
 */
export function playMusic(track: Track, variant?: string): void {
  // Cena nova: volta à intensidade normal (a cena liga a calma/tensão de novo se precisar).
  intensity = 'normal';
  const key = variant ? `${track}:${variant}` : track;
  if ((pending ?? current)?.key === key) return;
  const a = audio();
  if (!a) return;
  setup(a);
  const style = variant ? variantOf(STYLES[track], variant) : { ...STYLES[track] };
  // A vila e o empório são lugares calmos: sem o baixo dobrado das áreas de ação.
  if (variant === 'vila' || variant === 'emporio') style.bassDouble = false;
  if (style.lead) void want(style.lead);
  const bars = compose(style);
  const song: Song = { key, track, style, intro: introOf(bars), bars, alt: compose(style, true) };
  if (!current) {
    current = song;
    bpm = style.bpm;
    barIdx = 0;
    barStart = a.currentTime + 0.15;
    evIdx = 0;
    tone(a, a.currentTime);
  } else pending = song;
  if (timer === undefined) timer = window.setInterval(schedule, 50);
}

/** Para a música (só usado ao sair do jogo). */
export function stopMusic(): void {
  current = null;
  pending = null;
  if (timer !== undefined) window.clearInterval(timer);
  timer = undefined;
}

export const currentTrack = (): Track | undefined => (pending ?? current)?.track;

/** Abaixamento em curso (relógio de áudio): até quando e até que nível. */
let duckUntil = 0;
let duckTo = 1;

/**
 * Junta um abaixamento novo ao que já está em curso: nunca encurta nem sobe um abaixamento maior
 * (o lampejo de memória pede dois seguidos; vale o mais longo e o mais fundo).
 */
export function __duckPlan(now: number, ms: number, to: number, until: number, prevTo: number): { until: number; to: number } {
  const active = until > now;
  return { until: Math.max(now + ms / 1000, active ? until : 0), to: active ? Math.min(to, prevTo) : to };
}

/** Abaixa a música por um instante (lembranças, vitória) e volta, sem parar. */
export function duckMusic(ms: number, to = 0.3): void {
  const a = audio();
  if (!a || !duckGain) return;
  const plan = __duckPlan(a.currentTime, ms, to, duckUntil, duckTo);
  duckUntil = plan.until;
  duckTo = plan.to;
  const g = duckGain.gain;
  g.cancelScheduledValues(a.currentTime);
  g.setTargetAtTime(plan.to, a.currentTime, 0.12);
  g.setTargetAtTime(1, plan.until, 0.5);
}

type JNote = { inst: Inst; midi: number; at: number; len: number; vel: number };

/**
 * Notas de uma vinheta no tom da música que está tocando ('pc' = classe da tônica, 0 = Dó;
 * 'minor' = tom menor). Ficam na mesma região de antes (a tônica entre Lá3 e Sol#4).
 */
function jingleNotes(kind: 'win' | 'seal' | 'lose', pc: number, minor: boolean): JNote[] {
  const t = 57 + ((pc - 9 + 12) % 12);
  const third = minor ? 3 : 4;
  if (kind === 'win')
    return [
      ...[0, third, 7, 12].map((d, i) => ({ inst: 'harp' as Inst, midi: t + d, at: i * 0.1, len: 1.2, vel: 80 })),
      { inst: 'flute', midi: t + 19 > 86 ? t + 7 : t + 19, at: 0.4, len: 0.9, vel: 85 },
    ];
  if (kind === 'seal')
    return [
      ...[0, 3, 6, 9, 12].map((d, i) => ({ inst: 'harp' as Inst, midi: t + d, at: i * 0.18, len: 1.8, vel: 72 })),
      { inst: 'flute', midi: t + 17, at: 0.9, len: 1.6, vel: 75 },
    ];
  return [7, 6, 5, 4].map((d, i) => ({ inst: 'flute' as Inst, midi: t + d, at: i * 0.22, len: 0.3, vel: 70 }));
}

/**
 * Tema da memória: uma frase curta e fixa de piano, sempre a mesma (no tom da música), que toca
 * quando aparece uma memória e volta no final.
 */
const MEMORY_THEME: Array<[number, number, number]> = [
  // [semitons acima da tônica, início (s), duração (s)]
  [-5, 0, 0.5], [0, 0.42, 0.5], [2, 0.84, 0.5], [4, 1.26, 1.1], [7, 2.1, 0.9], [4, 2.7, 0.5], [2, 3.12, 0.5], [0, 3.54, 2.2],
];
function memoryNotes(pc: number): JNote[] {
  const base = 55 + ((pc - 7 + 12) % 12); // tônica entre Sol3 e Fá#4: a frase fica na região média do piano
  return MEMORY_THEME.map(([d, at, len], i) => ({ inst: 'piano' as Inst, midi: base + d, at, len, vel: i === 3 || i === 7 ? 70 : 62 }));
}

function keyNow(): { pc: number; minor: boolean } {
  const st = (pending ?? current)?.style;
  return st ? { pc: st.root % 12, minor: st.mode[2] === 3 } : { pc: 0, minor: false };
}

/** Toca as vinhetas nos instrumentos próprios (fora do duckGain), no volume cheio das vinhetas. */
function playNotes(a: AudioContext, notes: JNote[], t: number): void {
  jingleGain?.gain.setTargetAtTime(jingleVol(), a.currentTime, 0.02);
  for (const n of notes) {
    const who: Inst = jloaded.has(n.inst) ? n.inst : 'flute';
    jinst[who]?.start({ note: n.midi, time: t + n.at, duration: n.len, velocity: n.vel, decayTime: DECAY[who] ?? 0.4 });
  }
}

/** Toca o tema da memória por cima da música (que abaixa um pouco). */
export function memoryTheme(): void {
  const a = audio();
  if (!a || !ready || jingleVol() <= 0) return;
  duckMusic(5800, 0.35);
  const k = keyNow();
  playNotes(a, memoryNotes(k.pc), a.currentTime + 0.08);
}

/** Vinhetas curtas por cima da música (que só abaixa), no tom dela: vitória, selo, derrota, lembrança. */
export function jingle(kind: 'win' | 'seal' | 'lose' | 'flash'): void {
  const a = audio();
  if (!a || !ready || jingleVol() <= 0) return;
  if (kind === 'flash') return memoryTheme();
  duckMusic(kind === 'seal' ? 2600 : 1500, 0.2);
  const k = keyNow();
  playNotes(a, jingleNotes(kind, k.pc, k.minor), a.currentTime + 0.05);
}

/** Ferramenta: notas usadas por instrumento em todas as músicas possíveis (faixas de scripts/trim-soundfonts.py). */
export function __notesUsed(variants: string[]): Record<string, number[]> {
  const out: Record<string, Set<number>> = {};
  const put = (i: string, m: number) => (out[SF[i as Inst][0]] ??= new Set()).add(m);
  for (const t of Object.keys(STYLES) as Track[]) {
    for (const v of [undefined, ...variants]) {
      const st = v ? variantOf(STYLES[t], v) : STYLES[t];
      for (const alt of [false, true]) for (const bar of compose(st, alt)) for (const ev of bar.events) put(ev.inst, ev.midi);
    }
  }
  for (let pc = 0; pc < 12; pc++) {
    for (const kind of ['win', 'seal', 'lose'] as const) for (const minor of [false, true]) for (const n of jingleNotes(kind, pc, minor)) put(n.inst, n.midi);
    for (const n of memoryNotes(pc)) put(n.inst, n.midi);
  }
  return Object.fromEntries(Object.entries(out).map(([k, s]) => [k, [...s].sort((a, b) => a - b)]));
}

/** Só para testes: a música composta (sem tocar). */
export function __composeForTest(track: Track, alt = false): Bar[] {
  return compose(STYLES[track], alt);
}
