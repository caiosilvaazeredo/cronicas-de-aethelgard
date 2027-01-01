import type { Inst } from './score';

/**
 * O duo que toca a trilha: ocarina, violão e golpe no tampo, com amostras (public/assets/sf).
 *
 * O que faz soar como gente tocando, e não como notas soltas:
 *  - a ocarina sustenta a nota pelo tempo escrito (a amostra entra em laço), vibra nas notas longas e liga uma
 *    nota na outra com um escorregão curto;
 *  - o violão abafa a corda quando a mesma nota volta, e cada toque sai com uma afinação de nada diferente;
 *  - os dois ficam em lugares diferentes do estéreo e dividem a mesma sala (reverberação gerada na hora).
 * Funciona igual ao vivo (AudioContext) e gravando (OfflineAudioContext, scripts/musica/gravar.cjs).
 */
type Sampled = Exclude<Inst, 'golpe'>;
interface Sample {
  midi: number;
  buf: AudioBuffer;
  /** Laço da parte sustentada, em segundos (só ocarina). */
  loop?: [number, number];
}
export type Bank = Record<Sampled, Sample[]>;

const FILES: Record<Sampled, string> = { guitar: 'acoustic_guitar_nylon', ocarina: 'ocarina' };
/** Volume de cada instrumento (ganho) e para onde ele fica: -1 esquerda, 1 direita. */
const MIX: Record<Inst, { gain: number; pan: number; wet: number }> = {
  guitar: { gain: 0.68, pan: -0.2, wet: 0.8 },
  ocarina: { gain: 0.52, pan: 0.16, wet: 1.2 },
  golpe: { gain: 1, pan: -0.1, wet: 0.5 },
};
const PC: Record<string, number> = { C: 0, Db: 1, D: 2, Eb: 3, E: 4, F: 5, Gb: 6, G: 7, Ab: 8, A: 9, Bb: 10, B: 11 };

/**
 * Nivela o sopro: acima de Lá4 as amostras tremem até 36% no volume, num ritmo diferente em cada nota (parece
 * ondulação elétrica). Deixa a parte sustentada firme; quem dá a expressão é o `blow`. O ataque não muda.
 */
function steady(x: Float32Array<ArrayBuffer>, sr: number): Float32Array<ArrayBuffer> {
  const half = Math.floor(0.022 * sr);
  const env = new Float32Array(x.length);
  let sum = 0;
  for (let i = 0; i < x.length + half; i++) {
    if (i < x.length) sum += x[i] * x[i];
    if (i > 2 * half) sum -= x[i - 2 * half - 1] ** 2;
    if (i >= half) env[i - half] = Math.sqrt(Math.max(0, sum) / (2 * half + 1));
  }
  const body = env.slice(Math.floor(0.5 * sr), Math.floor(1.8 * sr)).sort();
  const target = body[body.length >> 1] || 1;
  const out = new Float32Array(x.length);
  for (let i = 0; i < x.length; i++) {
    const k = Math.max(0, Math.min(1, (i / sr - 0.12) / 0.2));
    out[i] = x[i] * (1 - k + k * Math.max(0.5, Math.min(2.2, target / (env[i] + 1e-6))));
  }
  return out;
}

/**
 * Prepara a ocarina para sustentar: acha um trecho de quase um segundo que recomeça em fase e funde a emenda,
 * para a nota longa não morrer no fim da amostra.
 */
function sustain(ctx: BaseAudioContext, buf: AudioBuffer): { buf: AudioBuffer; loop?: [number, number] } {
  const sr = buf.sampleRate;
  const x = steady(new Float32Array(buf.getChannelData(0)), sr);
  const from = Math.floor(0.7 * sr);
  const fade = Math.floor(0.12 * sr);
  const win = Math.floor(0.03 * sr);
  if (x.length < 1.9 * sr) return { buf };
  // Fim do laço: o ponto, perto de 1,7 s, cuja forma de onda mais se parece com a do começo.
  let best = -Infinity;
  let to = Math.floor(1.7 * sr);
  for (let c = Math.floor(1.6 * sr); c < Math.floor(1.62 * sr); c++) {
    let s = 0;
    for (let i = 0; i < win; i += 2) s += x[from + i] * x[c + i];
    if (s > best) (best = s), (to = c);
  }
  const out = ctx.createBuffer(1, to + 1, sr);
  const y = out.getChannelData(0);
  y.set(x.subarray(0, to + 1));
  // Os últimos instantes do laço viram, aos poucos, os que vêm antes do começo dele.
  for (let i = 0; i < fade; i++) {
    const k = i / fade;
    y[to - fade + i] = x[to - fade + i] * (1 - k) + x[from - fade + i] * k;
  }
  return { buf: out, loop: [from / sr, to / sr] };
}

export async function loadBank(ctx: BaseAudioContext, base = './assets/sf'): Promise<Bank> {
  const one = async (i: Sampled): Promise<Sample[]> => {
    const js = await (await fetch(`${base}/${FILES[i]}-mp3.js`)).text();
    const found = [...js.matchAll(/"([A-G]b?)(\d)":\s*"data:audio\/mp3;base64,([^"]+)"/g)];
    const list = await Promise.all(
      found.map(async ([, name, oct, b64]) => {
        const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
        // Com retorno por função: o Safari antigo não devolve promessa.
        const raw = await new Promise<AudioBuffer>((ok, no) => void ctx.decodeAudioData(bytes.buffer, ok, no));
        return { midi: 12 * (Number(oct) + 1) + PC[name], ...(i === 'ocarina' ? sustain(ctx, raw) : { buf: raw }) };
      }),
    );
    if (!list.length) throw new Error(`amostras de ${i} vazias`);
    return list;
  };
  const [guitar, ocarina] = await Promise.all([one('guitar'), one('ocarina')]);
  return { guitar, ocarina };
}

/** A sala: 1,3 s de eco difuso que escurece ao morrer (sem agudos). */
function room(ctx: BaseAudioContext): AudioBuffer {
  const sr = ctx.sampleRate;
  const n = Math.floor(1.3 * sr);
  const buf = ctx.createBuffer(2, n, sr);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    let low = 0;
    for (let i = Math.floor(0.012 * sr); i < n; i++) {
      const t = i / sr;
      // Filtro que vai fechando: o começo tem brilho, o fim só corpo.
      low += (rnd() - low) * (0.05 + 0.3 * Math.exp(-t * 6));
      d[i] = low * Math.exp(-t * 4.6);
    }
  }
  return buf;
}

export interface Play {
  inst: Inst;
  midi: number;
  /** Início no relógio do áudio e duração, em segundos. */
  time: number;
  dur: number;
  vel: number;
  lead?: boolean;
}

export class Band {
  private ins = {} as Record<Inst, AudioNode>;
  private send: GainNode | null = null;
  /** Última nota da melodia: para ligar a seguinte. */
  private last: { end: number; midi: number } | null = null;
  private ringing = new Map<number, { g: GainNode; end: number }>();

  constructor(
    private ctx: BaseAudioContext,
    private bank: Bank,
    out: AudioNode,
    /** Quanto de sala (0 = seco, sem reverberação nenhuma). */
    wet: number,
  ) {
    if (wet > 0) {
      const rev = ctx.createConvolver();
      rev.buffer = room(ctx);
      this.send = ctx.createGain();
      this.send.gain.value = wet;
      this.send.connect(rev).connect(out);
    }
    for (const i of ['guitar', 'ocarina', 'golpe'] as const) {
      const g = ctx.createGain();
      g.gain.value = MIX[i].gain;
      if (ctx.createStereoPanner) {
        const p = ctx.createStereoPanner();
        p.pan.value = MIX[i].pan;
        // O panorama tira 3 dB de quem está no meio: devolve, para o volume ser o de sempre.
        g.gain.value = MIX[i].gain * Math.SQRT2;
        g.connect(p).connect(out);
      } else g.connect(out);
      if (this.send) {
        const s = ctx.createGain();
        s.gain.value = MIX[i].wet;
        g.connect(s).connect(this.send);
      }
      this.ins[i] = g;
    }
  }

  /** Tamanho da sala da música atual (caverna ecoa, campo aberto quase nada), sem estalo. */
  space(wet: number, at: number): void {
    this.send?.gain.setTargetAtTime(wet, at, 0.6);
  }

  play(n: Play): void {
    if (n.inst === 'golpe') return this.golpe(n);
    const list = this.bank[n.inst];
    const s = list.reduce((a, b) => (Math.abs(b.midi - n.midi) < Math.abs(a.midi - n.midi) ? b : a));
    const src = this.ctx.createBufferSource();
    src.buffer = s.buf;
    const g = this.ctx.createGain();
    src.connect(g).connect(this.ins[n.inst]);
    const peak = (n.vel / 127) ** 2;
    const rate = 2 ** ((n.midi - s.midi) / 12);
    if (n.inst === 'ocarina') this.blow(n, s, src, g, peak, rate);
    else this.pluck(n, src, g, peak, rate);
  }

  private blow(n: Play, s: Sample, src: AudioBufferSourceNode, g: GainNode, peak: number, rate: number): void {
    const { time: t, dur } = n;
    const end = t + dur;
    const prev = this.last;
    const tied = !!n.lead && !!prev && t - prev.end < 0.09 && t >= prev.end - 0.09 && prev.midi !== n.midi;
    if (n.lead) this.last = { end, midi: n.midi };
    if (s.loop) {
      src.loop = true;
      [src.loopStart, src.loopEnd] = s.loop;
    }
    if (tied) {
      // Ligado: entra já soprando e escorrega da vizinhança da nota anterior.
      const slide = Math.max(-0.7, Math.min(0.7, prev!.midi - n.midi));
      src.playbackRate.setValueAtTime(rate * 2 ** (slide / 12), t);
      src.playbackRate.exponentialRampToValueAtTime(rate, t + Math.min(0.055, dur / 3));
    } else src.playbackRate.setValueAtTime(rate, t);
    const atk = tied ? 0.018 : 0.03;
    const hold = Math.max(t + atk + 0.01, end);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak * (tied ? 0.9 : 0.94), t + atk);
    // Nota longa respira: cresce um pouco e cede no fim.
    if (dur > 0.5) {
      g.gain.linearRampToValueAtTime(peak * 1.06, t + dur * 0.45);
      g.gain.linearRampToValueAtTime(peak * 0.86, hold);
    } else g.gain.setValueAtTime(peak * (tied ? 0.9 : 0.94), hold);
    g.gain.setTargetAtTime(0, hold, 0.035);
    const stop = hold + 0.25;
    if (dur > 0.42) {
      // Vibrato só depois que a nota assentou, abrindo devagar (uns 12 centésimos de semitom).
      const lfo = this.ctx.createOscillator();
      const amt = this.ctx.createGain();
      lfo.frequency.value = 5 + ((n.midi * 7) % 5) * 0.08;
      amt.gain.setValueAtTime(0, t);
      amt.gain.setValueAtTime(0, t + 0.22);
      amt.gain.linearRampToValueAtTime(rate * 0.007, t + Math.min(dur, 0.8));
      lfo.connect(amt).connect(src.playbackRate);
      lfo.start(t);
      lfo.stop(stop);
    }
    src.start(t, tied ? 0.035 : 0);
    src.stop(stop);
    src.onended = () => g.disconnect();
  }

  private pluck(n: Play, src: AudioBufferSourceNode, g: GainNode, peak: number, rate: number): void {
    const { time: t, dur } = n;
    // A mesma corda de novo: o som anterior é cortado pelo dedo.
    const old = this.ringing.get(n.midi);
    if (old && old.end > t) old.g.gain.setTargetAtTime(0, t, 0.012);
    const cents = ((n.midi * 31 + Math.round(t * 1000)) % 7) - 3;
    src.playbackRate.setValueAtTime(rate * 2 ** (cents / 1200), t);
    g.gain.setValueAtTime(peak, t);
    g.gain.setTargetAtTime(0, t + dur, 0.13);
    const stop = t + dur + 0.75;
    this.ringing.set(n.midi, { g, end: stop });
    src.start(t);
    src.stop(stop);
    src.onended = () => g.disconnect();
  }

  /** Golpe: a mão no tampo do violão (som feito na hora: um baque curto e abafado). */
  private golpe(n: Play): void {
    const a = this.ctx;
    const { time: t } = n;
    const high = n.midi > 0;
    const g = a.createGain();
    const peak = Math.pow(n.vel / 127, 1.5) * (high ? 0.1 : 0.22);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + (high ? 0.07 : 0.16));
    const o = a.createOscillator();
    o.type = 'triangle';
    o.frequency.setValueAtTime(high ? 330 : 135, t);
    o.frequency.exponentialRampToValueAtTime(high ? 210 : 72, t + 0.08);
    o.connect(g).connect(this.ins.golpe);
    o.start(t);
    o.stop(t + 0.2);
    o.onended = () => g.disconnect();
  }
}
