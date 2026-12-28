import { DORIAN, rng, type Bar, type Compiled, type Ev, type Layer } from '../score';

/**
 * Música da tela inicial: dueto de ocarina e violão dedilhado, aprovado pelo usuário. NÃO MUDAR as
 * notas (src/game/score.test.ts compara com o retrato). As outras músicas seguem esta ideia, com
 * partituras escritas (ver score.ts).
 */
const MENU = { bpm: 112, root: 50, mode: DORIAN, progA: [0, 0, 3, 3, 0, 0, 4, 4], progB: [6, 6, 3, 3, 0, 5, 4, 4], density: 0.6, seed: 11, shift: -12, lp: 2400 };

/** 'alt' é a repetição: mesma harmonia, outras notas de passagem e outra inversão. */
export function composeMenu(alt = false): Bar[] {
  const st = MENU;
  const r = rng(st.seed);
  // Notas de passagem e o "jeito humano" da melodia têm sorteios próprios (a versão alternativa troca só eles).
  const rp = rng(st.seed * 7 + (alt ? 3 : 1));
  const hum = rng(st.seed * 13 + (alt ? 5 : 2));
  const n = st.mode.length;
  const spb = 6;
  const midiOf = (deg: number, oct: number) => st.root + 12 * (oct + Math.floor(deg / n)) + st.mode[((deg % n) + n) % n];
  const chord = (c: number) => [c, c + 2, c + 4];
  /** Acorde de violão em posição fechada (5 cordas), sem passar de Mi4. Na repetição, outra inversão. */
  const guitarChord = (c: number) => {
    let notes = [midiOf(c, 0), midiOf(c + 4, 0), midiOf(c, 1), midiOf(c + 2, 1), midiOf(c + 4, 1)];
    if (alt) notes = [notes[0], midiOf(c + 2, 0), midiOf(c + 4, 0), midiOf(c, 1), midiOf(c + 2, 1)];
    return notes.map((m) => (m > 76 ? m - 12 : m)).sort((a, b) => a - b);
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
        const strong = s === 0 || s === 3;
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

  const section = (prog: number[], variant: number): Bar[] => {
    const mel = melody(prog);
    return prog.map((c, bi) => {
      const ev: Ev[] = [];
      // De vez em quando um compasso só com harpa e piano (um respiro no meio da seção B).
      const rest = variant === 2 && bi === 3;
      const leadMidi = (d: number) => {
        let midi = midiOf(d, 1);
        while (midi > 86) midi -= 12;
        while (midi < 62) midi += 12;
        return midi + (st.shift);
      };
      // Melodia: na região média (nunca estridente). Viva: cada nota com força e início levemente
      // diferentes, e o tempo forte um pouco mais acentuado.
      if (!rest) {
        for (const m of mel[bi]) {
          const base = variant === 2 ? 70 : 82;
          const vel = Math.round(base + (m.s === 0 ? 5 : 0) + (hum() - 0.5) * 12);
          const at = Math.max(0, m.s + (m.s === 0 ? 0 : (hum() - 0.5) * 0.08));
          ev.push({ inst: 'ocarina', at, midi: leadMidi(m.d), len: m.len * 0.95, vel, lead: true });
        }
      }
      const gc = guitarChord(c);
      const bass = midiOf(c, 0) > 52 ? midiOf(c, 0) - 12 : midiOf(c, 0);
      fingerstyle(ev, bi, prog.length, rest, gc, bass);
      return { events: ev.sort((x, y) => x.at - y.at), size: spb, chordPcs: chord(c).map((t) => ((midiOf(t, 0) % 12) + 12) % 12), section: 'menu' };
    });
  };

  /**
   * Violão clássico dedilhado (fingerstyle), para o dueto com o solista: o polegar faz o baixo no
   * 1º tempo (e a quinta no meio dos compassos pares), os dedos i-m-a sobem e descem pelas cordas de
   * cima, notas deixadas soando. No fim de cada frase, o acorde é arpejado devagar (como um
   * "rasgueo" de dedo) e desce de volta. Nunca toca por cima da melodia no mesmo instante.
   */
  const fingerstyle = (ev: Ev[], bi: number, bars: number, rest: boolean, gc: number[], bass: number) => {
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

  return [...section(st.progA, 0), ...section(st.progA, 1), ...section(st.progB, 2), ...section(st.progA, 1)];
}


export function menuSong(): Compiled {
  const bars = composeMenu(false);
  // Introdução: os 2 primeiros compassos só com o violão.
  const intro = bars.slice(0, 2).map((b) => ({ ...b, events: b.events.filter((e) => e.inst === 'guitar' || e.layer === 'calm') }));
  return { bpm: MENU.bpm, root: MENU.root, minor: true, lp: MENU.lp, intro, stages: [bars], alts: [composeMenu(true)] };
}
