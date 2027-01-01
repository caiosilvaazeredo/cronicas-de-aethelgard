import { infoOf, isDrum, type Timbre } from './instruments';
import { BEATS, type Beat } from './beats';
import type { Bar, Compiled, Ev, Inst } from './score';

/**
 * Orquestração: a partitura (score.ts) é escrita para ocarina e violão; aqui cada música escolhe QUEM toca.
 * A composição não muda: a melodia, os acordes, o baixo e as respostas são os escritos. O que entra a mais (cama,
 * peso, bateria) sai dos acordes e da energia (`dyn`) de cada trecho.
 *
 * Os conjuntos e quem usa cada um ficam em ensembles.ts.
 */
type Voice = Timbre | 'ocarina' | 'guitar';
/** Quem soa grave, de apoio ou em naipe. */
export interface Ensemble {
  /** Quem canta a melodia. */
  lead: Voice;
  /** Outro cantor em algumas seções (nome da seção -> instrumento). */
  leadIn?: Record<string, Voice>;
  /** Outro cantor nas voltas ímpares (e nas etapas de número ímpar). */
  leadAlt?: Voice;
  /** O mesmo por seção para a segunda voz, as respostas (`gui`) e o acompanhamento. */
  secondIn?: Record<string, Voice>;
  soloIn?: Record<string, Voice>;
  compIn?: Record<string, Voice>;
  /** Oitavas que a melodia sobe ou desce; sem isto, a que couber melhor no instrumento. */
  octave?: number;
  /** A segunda voz (sem isto, o próprio cantor). */
  second?: Voice;
  /** Alguém dobra a melodia a partir de uma energia. */
  double?: { by: Voice; from: number; octave?: number };
  /** Quem toca os dedilhados e acordes do violão (null = ninguém: a cama e o peso bastam). */
  comp: Voice | null;
  /** Acima desta energia ele para (dá lugar às guitarras). */
  compUntil?: number;
  /** As vozes escritas do violão (`gui`). Sem isto, a linha grave vai ao baixo e o resto a quem acompanha (ou à segunda voz, se ele já for o cantor). */
  solo?: Voice;
  /** Baixo à parte. Sem ele, o grave fica com quem acompanha. */
  bass?: Timbre;
  /** Acordes sustentados por trás, a partir de uma energia. */
  pad?: { by: Timbre; from?: number; vel?: number };
  /** Guitarras de peso: acorde segurado a partir de `from`, cavalgada abafada a partir de `gallop`. */
  heavy?: { from: number; gallop: number };
  /** Percussão: o desenho, o kit e quanto a energia conta (`lift` soma: 0.2 entra mais cedo). */
  beat?: { style: Beat; kit: Timbre; lift?: number };
  /** Abertura do filtro (Hz). O padrão do jogo é 3600; banda precisa de mais. */
  lp?: number;
}

/** Oitava em que a melodia inteira cabe melhor no instrumento. */
function shiftFor(notes: number[], inst: Voice, octave?: number): number {
  const info = infoOf(inst);
  if (octave !== undefined) return octave * 12;
  if (!info || !notes.length) return 0;
  const out = (k: number) => notes.filter((n) => n + k < info.lo || n + k > info.hi).length;
  return [0, -12, 12].reduce((a, b) => (out(b) < out(a) ? b : a));
}
/** Nota solta que ainda fica fora da região: muda de oitava sozinha. */
function fold(midi: number, inst: Voice): number {
  const info = infoOf(inst);
  if (!info) return midi;
  while (midi < info.lo) midi += 12;
  while (midi > info.hi) midi -= 12;
  return midi;
}

export function instrumentsOf(e: Ensemble): Array<Exclude<Inst, 'golpe'>> {
  const all = [e.lead, ...[e.leadIn, e.secondIn, e.soloIn, e.compIn].flatMap((x) => Object.values(x ?? {})), e.leadAlt, e.second, e.double?.by, e.comp, e.solo, e.bass, e.pad?.by, e.beat?.kit, ...(e.heavy ? (['guitarra_base', 'guitarra_abafada'] as const) : [])];
  return [...new Set(all.filter((x): x is Voice => !!x))];
}

export function vestir(c: Compiled, e: Ensemble, volume = 1): Compiled {
  const everything = [c.intro, ...c.stages, ...c.alts].flat();
  const sung = everything.flatMap((b) => b.events.filter((x) => x.lead).map((x) => x.midi));
  const shifts = new Map<string, number>();
  // Cantor chamado só para uma seção: a oitava é a que serve àquela seção.
  const shift = (i: Voice, section?: string) => {
    const key = `${i}:${section ?? ''}`;
    if (!shifts.has(key)) {
      const notes = section ? everything.filter((b) => b.section === section).flatMap((b) => b.events.filter((x) => x.lead).map((x) => x.midi)) : sung;
      shifts.set(key, shiftFor(notes, i, i === e.lead ? e.octave : undefined));
    }
    return shifts.get(key)!;
  };
  const dress = (bars: Bar[], odd: boolean): Bar[] => {
    let voicing = [55, 60, 64];
    return bars.map((b, bi) => {
      const out: Ev[] = [];
      const dyn = b.dyn ?? 0.5;
      const lead = e.leadIn?.[b.section] ?? (odd && e.leadAlt ? e.leadAlt : e.lead);
      const put = (ev: Ev, inst: Voice | Timbre, midi = ev.midi, k = 1) => out.push({ ...ev, inst, midi: isDrum(inst) ? midi : fold(midi, inst), vel: Math.max(12, Math.min(124, Math.round(ev.vel * k * volume))) });
      const comp = e.compIn?.[b.section] ?? e.comp ?? 'guitar';
      const second = e.secondIn?.[b.section] ?? e.second;
      const solo = e.soloIn?.[b.section] ?? e.solo;
      // Linha grave escrita, sem solista marcado (ou com o baixo de solista): é do baixo, e a cavalgada dele espera.
      const line = !!e.bass && (!solo || solo === e.bass) && b.events.some((x) => x.solo && x.midi <= 52);
      const quiet = e.comp && dyn <= (e.compUntil ?? 1);
      const galloping = !!e.heavy && dyn >= e.heavy.gallop;
      for (const ev of b.events) {
        if (ev.inst === 'golpe') {
          // O tampo do violão só existe onde há violão e nenhuma bateria.
          if (!e.beat && e.comp === 'guitar') out.push(ev);
        } else if (ev.inst === 'ocarina') {
          const who = ev.lead || ev.layer === 'calm' ? lead : (second ?? lead);
          const midi = ev.midi + shift(who, who === e.leadIn?.[b.section] && who !== e.lead ? b.section : undefined);
          // Dedilhado ou tecla cantando precisa de mais mão para passar por cima do acompanhamento.
          // Com a banda cheia, qualquer cantor também.
          put(ev.lead || ev.layer ? ev : { ...ev, voz: true }, who, midi, !ev.lead ? 1 : (infoOf(who)?.kind === 'toque' ? 1.16 : 1) * (e.beat || e.heavy ? 1 + 0.16 * dyn : 1));
          if (ev.lead && e.double && dyn >= e.double.from && ev.len > 0.2) put({ ...ev, lead: undefined, voz: true }, e.double.by, midi + 12 * (e.double.octave ?? 0), 0.8);
        } else if (ev.layer === 'calm') {
          // Conversa e pausa: o mesmo arpejo, em quem acompanha; sem acompanhante, na cama.
          put(ev, e.comp ? comp : (e.pad?.by ?? 'guitar'));
        } else if (ev.layer === 'tense') {
          if (!e.heavy && !b.corte) put(ev, comp, ev.midi, 0.85);
        } else if (ev.solo && line && ev.midi <= 52) put(ev, e.bass!, ev.midi - 12 >= 28 ? ev.midi - 12 : ev.midi);
        else if (ev.solo) put(ev, solo ?? (comp === lead && second ? second : comp));
        else if (e.bass && ev.midi <= 52) {
          if (!galloping || line || b.corte) put(ev, e.bass, ev.midi - 12 >= 28 ? ev.midi - 12 : ev.midi);
        } else if (quiet) put(ev, comp);
      }
      const harm = b.harm ?? [];
      if (e.pad && !b.corte && dyn >= (e.pad.from ?? 0)) {
        for (const h of harm) {
          // Cada voz anda o mínimo até o acorde novo.
          const pcs = h.pcs.slice(0, 3);
          voicing = pcs.map((pc, k) => {
            const near = voicing[k];
            let m = near - ((((near - pc) % 12) + 12) % 12);
            if (near - m > 6) m += 12;
            return m < 50 ? m + 12 : m > 69 ? m - 12 : m;
          }).sort((x, y) => x - y);
          for (const m of voicing) put({ inst: 'guitar', at: h.at, midi: m, len: h.span * 0.98, vel: (e.pad.vel ?? 54) * (0.7 + 0.6 * dyn) }, e.pad.by);
        }
      }
      if (e.heavy && !b.corte && dyn >= e.heavy.from) {
        for (const h of harm) {
          const low = h.bass - (h.bass >= 50 ? 12 : 0);
          // A quinta já vem na amostra: com o baixo invertido, a guitarra fica na fundamental.
          const root = 38 + ((((h.pcs[0] - 38) % 12) + 12) % 12);
          const v = 72 + 34 * dyn;
          if (!galloping) {
            put({ inst: 'guitar', at: h.at, midi: root, len: h.span * 0.97, vel: v }, 'guitarra_base');
            continue;
          }
          for (let at = 0; at < h.span - 0.01; at += 2) {
            const hitAt = at === 0 || (h.span === 8 && at === 6);
            if (hitAt) put({ inst: 'guitar', at: h.at + at, midi: root, len: 1, vel: v + 4 }, 'guitarra_base');
            else put({ inst: 'guitar', at: h.at + at, midi: root, len: 0.9, vel: v }, 'guitarra_abafada');
            put({ inst: 'guitar', at: h.at + at + 1, midi: root, len: 0.45, vel: v - 10 }, 'guitarra_abafada');
            put({ inst: 'guitar', at: h.at + at + 1.5, midi: root, len: 0.45, vel: v - 14 }, 'guitarra_abafada');
            if (e.bass && !line) for (const [d, l] of [[0, 0.9], [1, 0.45], [1.5, 0.45]]) put({ inst: 'guitar', at: h.at + at + d, midi: low - 12 >= 28 ? low - 12 : low, len: l, vel: v - (d ? 12 : 0) }, e.bass);
          }
        }
      }
      if (e.beat && !b.corte) {
        const full = Math.max(0, Math.min(1, dyn + 1.6 * (e.beat.lift ?? 0) * dyn));
        // Quatro degraus de energia: nada, leve, cheio, disparado. A tensão sobe um degrau.
        const level = full < 0.28 ? 0 : full < 0.52 ? 1 : full < 0.78 ? 2 : 3;
        const draw = (n: number) => BEATS[e.beat!.style][b.size === 8 ? 4 : 3][Math.min(3, n)];
        const hits = (n: number) => Object.entries(draw(n)).flatMap(([piece, line]) => [...line].flatMap((ch, k) => (ch === '.' ? [] : [{ piece: Number(piece), k, ch }])));
        const fill = !!b.end && level >= 2;
        const from = b.size === 8 ? 12 : 8;
        const now = hits(level);
        const has = new Set(now.map((h) => `${h.piece}:${h.k}`));
        const more = hits(level + 1).filter((h) => !has.has(`${h.piece}:${h.k}`));
        const add = (h: (typeof now)[number], layer?: 'tense') => {
          if (fill && h.k >= from && h.piece !== 36) return;
          const v = (h.ch === 'X' ? 104 : h.ch === 'x' ? 84 : 58) * (0.72 + 0.36 * full);
          put({ inst: 'golpe', at: h.k / 2, midi: h.piece, len: 0.5, vel: v, ...(layer ? { layer } : {}) }, e.beat!.kit, undefined, layer ? 0.85 : 1);
        };
        now.forEach((h) => add(h));
        more.forEach((h) => add(h, 'tense'));
        const turn = BEATS[e.beat.style].fill;
        if (fill) turn.forEach((piece, k) => piece && put({ inst: 'golpe', at: (from + k) / 2, midi: piece, len: 0.5, vel: 78 + k * 7 }, e.beat!.kit));
        // Prato no começo da seção cheia.
        const first = bi === 0 || bars[bi - 1].section !== b.section;
        const crash = BEATS[e.beat.style].crash;
        if (first && level >= 2 && crash) put({ inst: 'golpe', at: 0, midi: crash, len: 1, vel: 74 + 26 * full }, e.beat.kit);
      }
      return { ...b, events: out.sort((x, y) => x.at - y.at) };
    });
  };
  return { ...c, lp: e.lp ?? c.lp, intro: dress(c.intro, false), stages: c.stages.map((s, i) => dress(s, c.stages.length > 1 && i % 2 === 1)), alts: c.alts.map((s, i) => dress(s, c.stages.length > 1 ? i % 2 === 1 : true)) };
}
