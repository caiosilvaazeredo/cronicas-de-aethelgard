import { Band, glue, loadBank, loadInst, type Bank, type Sampled } from './band';
import { instrumentsOf, vestir } from './ensemble';
import { ensembleOf } from './ensembles';
import { isDrum } from './instruments';
import { VOLUMES } from './volumes';
import { audio, settings } from './settings';
import { compile, type Bar, type Compiled, type Theme } from './score';
import { composeMenu, menuSong } from './themes/menu';
import { WORLD } from './themes/world';
import { MARE } from './themes/mare';
import { PRADARIA } from './themes/pradaria';
import { LAGOA } from './themes/lagoa';
import { TEIAS } from './themes/teias';
import { FORJA } from './themes/forja';
import { BOSQUE } from './themes/bosque';
import { MINAS } from './themes/minas';
import { CEU } from './themes/ceu';
import { REINO } from './themes/reino';
import { CENTRO } from './themes/centro';
import { BOSS } from './themes/boss';
import { FINAL } from './themes/final';
import { MEMORY } from './themes/memory';
import { STORY } from './themes/story';
import { VERSUS } from './themes/versus';
import { FLIGHT } from './themes/flight';

/**
 * Trilha do jogo, com amostras de instrumentos de verdade (FluidR3_GM, em public/assets/sf) tocadas por band.ts.
 * O menu é um dueto de ocarina e violão clássico dedilhado; cada outra música tem o seu conjunto (ensembles.ts):
 * grupo regional, orquestra, trio de jazz, banda, metal melódico, piano sozinho.
 *
 * As músicas são partituras escritas: um tema por mundo em src/game/themes/ e, dentro dele, o jeito
 * de cada fase. O formato está em score.ts. Este arquivo só toca.
 *
 * A troca de música NUNCA corta: a trilha é um relógio só. `playMusic` não reinicia nada, agenda a
 * mudança para o próximo começo de compasso, e o andamento desliza até o novo.
 */

export type Track =
  | 'menu' | 'world' | 'mare' | 'pradaria' | 'lagoa' | 'teias' | 'forja' | 'bosque' | 'minas' | 'ceu' | 'reino'
  | 'centro' | 'boss' | 'final' | 'memory' | 'story' | 'versus' | 'flight';

export const THEMES: Record<Exclude<Track, 'menu'>, Theme> = {
  world: WORLD, mare: MARE, pradaria: PRADARIA, lagoa: LAGOA, teias: TEIAS, forja: FORJA, bosque: BOSQUE, minas: MINAS, ceu: CEU,
  reino: REINO, centro: CENTRO, boss: BOSS, final: FINAL, memory: MEMORY, story: STORY, versus: VERSUS, flight: FLIGHT,
};

function songOf(track: Track, variant?: string): Compiled {
  if (track === 'menu') return menuSong();
  const e = ensembleOf(track, variant);
  const c = compile(THEMES[track], variant);
  return e ? vestir(c, e, VOLUMES[variant ? `${track}:${variant}` : track]) : c;
}
/** A música como ela toca: partitura mais conjunto (ferramentas e testes usam a mesma). */
export const songFor = songOf;
export const instrumentsFor = (track: Track, variant?: string): Sampled[] => {
  const e = ensembleOf(track, variant);
  return e ? instrumentsOf(e) : [];
};

// ------------------------------------------------------------------
// Tocador: um relógio contínuo. Trocar de música não para nada.
// ------------------------------------------------------------------

let bus: GainNode | null = null;
let duckGain: GainNode | null = null;
/** Saída das vinhetas: fora do duckGain (a trilha abaixa, a vinheta não) e com volume próprio. */
let jingleGain: GainNode | null = null;
/** A banda da trilha e a das vinhetas (mesmas amostras, outra saída, sem sala). */
let bank: Bank | null = null;
let band: Band | null = null;
let jband: Band | null = null;
let lowpass: BiquadFilterNode | null = null;
let ready = false;
let ctx: AudioContext | null = null;
/**
 * Tamanho da sala de cada lugar: caverna e santuário ecoam, campo aberto e voo quase nada.
 */
const SPACE: Partial<Record<Track, number>> = { menu: 0.18, minas: 0.42, teias: 0.42, centro: 0.5, memory: 0.5, story: 0.38, final: 0.3, flight: 0.16, versus: 0.16, pradaria: 0.18 };
export const spaceOf = (track: Track) => SPACE[track] ?? 0.26;

type Intensity = 'normal' | 'tense' | 'calm';
let intensity: Intensity = 'normal';
/**
 * Intensidade por situação, sem cortes (as camadas entram e saem nota a nota):
 * 'tense' (chefe lutando, fuga) entra o rasgueado cheio, o violão mais forte e o andamento sobe um pouco;
 * 'calm' (pausa, conversa) fica só um arpejo de violão, bem baixinho.
 */
export function setMusicIntensity(i: Intensity): void {
  intensity = i;
}
let timer: number | undefined;

interface Song extends Compiled {
  key: string;
  track: Track;
  needs: Sampled[];
  /** Instrumentos prontos (ou desistimos de esperar): só então a troca acontece. */
  loaded: boolean;
}

/** Instrumentos baixando ou já na banda. */
const learning = new Map<Sampled, Promise<void>>();
/** Mais que isto na memória, os que nenhuma música próxima usa saem. */
const KEEP = 14;
let soon: Sampled[] = [];
function learn(a: AudioContext, list: Sampled[]): Promise<unknown> {
  return Promise.all(
    list.map((i) => {
      if (bank?.[i] && !learning.has(i)) return undefined;
      if (!learning.has(i)) {
        learning.set(
          i,
          loadInst(a, i)
            .then((s) => void (bank ? (bank[i] = s) : undefined))
            // Sem internet: o duo cobre, e a próxima música tenta de novo.
            .catch(() => void learning.delete(i)),
        );
      }
      return learning.get(i);
    }),
  );
}
function forget(): void {
  if (!bank) return;
  const keep = new Set<Sampled>(['guitar', 'ocarina', ...(current?.needs ?? []), ...(pending?.needs ?? []), ...soon]);
  for (const i of [...learning.keys()]) {
    if (learning.size <= KEEP) return;
    if (keep.has(i) || !bank[i]) continue;
    delete bank[i];
    learning.delete(i);
  }
}
/** Junta os instrumentos de uma música; a que está tocando segue até lá (no máximo 8 s). */
function gather(a: AudioContext, s: Song): void {
  const go = () => {
    s.loaded = true;
  };
  if (!bank) return;
  void learn(a, s.needs).then(go);
  window.setTimeout(go, 8000);
}
/** Baixa antes da hora os instrumentos de uma música que vem aí (a do chefe da fase). */
export function prepareMusic(track: Track, variant?: string): void {
  soon = instrumentsFor(track, variant);
  const a = audio();
  if (a && bank) void learn(a, soon);
}

/** Etapa tocando (forma da partitura) e a pedida: a troca espera o próximo par de compassos. */
let stage = 0;
let wantStage = 0;
/**
 * Etapa da música, para fases que crescem (voo: 0 decolagem, 1 ondas, 2 auge, 3 chefe; chefes: uma por
 * parte da vida). Músicas sem etapas ignoram. Volta a 0 a cada música nova.
 */
export function setMusicStage(n: number): void {
  wantStage = Math.max(0, Math.floor(n) || 0);
}
/**
 * Chefe perdendo vida: a música sobe de etapa junto com as partes da barra, e nunca desce (barra que
 * enche de novo). A luta final tem nove barras: lá a etapa é do mundo da vez (GameScene).
 */
export function bossMusicHp(frac: number): void {
  if (currentTrack() === 'boss') setMusicStage(Math.max(wantStage, frac > 2 / 3 ? 0 : frac > 1 / 3 ? 1 : 2));
}
const stageIn = (s: Song, n: number) => Math.min(n, s.stages.length - 1);

/** O compasso 'i' de uma música: introdução, depois a etapa em laço alternando as duas versões. */
function barOf(s: Song, i: number): Bar {
  if (i < s.intro.length) return s.intro[i];
  const j = i - s.intro.length;
  const k = stageIn(s, stage);
  const bars = s.stages[k];
  return (Math.floor(j / bars.length) % 2 ? s.alts[k] : bars)[j % bars.length];
}
let current: Song | null = null;
/**
 * Chefe e luta final: a entrada toca cheia durante a apresentação do rei (que é uma conversa, e deixaria tudo
 * calmo), e a luta abre no começo do tema, não no meio da frase.
 */
const ENTERS: Track[] = ['boss', 'final'];
let opened = true;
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
  duckGain.connect(bus).connect(lp).connect(glue(a, a.destination));
  // Vinhetas: direto no passa-baixa, sem passar pelo duckGain nem pelo volume da música.
  jingleGain = a.createGain();
  jingleGain.gain.value = jingleVol();
  jingleGain.connect(lp);
  void loadBank(a)
    .then((b) => {
      bank = b;
      band = new Band(a, bank, duckGain!, spaceOf((pending ?? current)?.track ?? 'menu'));
      jband = new Band(a, bank, jingleGain!, 0);
      ready = true;
      barStart = a.currentTime + 0.1;
      evIdx = 0;
      if (current) gather(a, current);
      if (pending) gather(a, pending);
      void learn(a, soon);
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
  lowpass.frequency.setTargetAtTime(current.lp ?? 3600, Math.max(at, a.currentTime), 0.4);
  band?.space(spaceOf(current.track), Math.max(at, a.currentTime));
}

/** Tensão: todos tocam mais forte, e quem canta mais que os outros, senão a banda cheia o encobre. */
export const strength = (e: { vel: number; lead?: boolean }, tense: boolean) => (tense ? Math.min(127, Math.round(e.vel * (e.lead ? 1.16 : 1.05))) : e.vel);

function eighth(): number {
  return 60 / bpm / 2;
}

function schedule(): void {
  const a = audio();
  if (!a || !bus || !current || !ready) return;
  // Só acontece quando o jogo abre direto numa fase: espera a banda chegar.
  if (!current.loaded) {
    barStart = a.currentTime + 0.1;
    evIdx = 0;
    return;
  }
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
    const mood: Intensity = intensity === 'calm' && barIdx < current.intro.length && ENTERS.includes(current.track) ? 'normal' : intensity;
    while (evIdx < bar.events.length) {
      const ev = bar.events[evIdx];
      const t = barStart + ev.at * e8;
      if (t > horizon) return;
      const on = mood === 'calm' ? ev.layer === 'calm' : ev.layer !== 'calm' && (ev.layer !== 'tense' || mood === 'tense');
      if (on && t >= a.currentTime - 0.02) {
        const vel = strength(ev, mood === 'tense');
        band?.play({ inst: ev.inst, midi: ev.midi, time: Math.max(t, a.currentTime), dur: ev.len * e8, vel, lead: ev.lead });
        if (!isDrum(ev.inst)) played.push({ t, midi: ev.midi, inst: ev.inst });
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
    if (pending?.loaded) {
      current = pending;
      pending = null;
      barIdx = 0;
      stage = wantStage;
      opened = !ENTERS.includes(current.track);
      tone(a, end);
      forget();
    }
    if (!opened && barIdx >= current.intro.length && intensity !== 'calm') {
      opened = true;
      barIdx = current.intro.length;
    }
    const loc = barIdx - current.intro.length;
    if (stage !== wantStage && loc >= 0 && loc % 2 === 0) {
      const from = stageIn(current, stage);
      stage = wantStage;
      // Etapa nova começa do começo dela; se a música não tem etapas, segue de onde estava.
      if (stageIn(current, stage) !== from) barIdx = current.intro.length;
    }
    const target = current.bpm * (intensity === 'tense' ? 1.08 : 1);
    // Desliza até o andamento novo; chefe e luta final chegam em poucos compassos, senão a luta começa arrastada.
    const gap = target - bpm;
    const step = current.track === 'boss' || current.track === 'final' ? Math.max(8, Math.abs(gap) / 2) : 8;
    bpm += Math.max(-step, Math.min(step, gap));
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
  const song: Song = { key, track, ...songOf(track, variant), needs: instrumentsFor(track, variant), loaded: false };
  gather(a, song);
  wantStage = 0;
  if (!current) {
    current = song;
    stage = 0;
    bpm = song.bpm;
    opened = !ENTERS.includes(song.track);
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

type JNote = { inst: 'guitar' | 'ocarina'; midi: number; at: number; len: number; vel: number };

/**
 * Notas de uma vinheta no tom da música que está tocando ('pc' = classe da tônica, 0 = Dó;
 * 'minor' = tom menor): violão arpejado e a ocarina fechando.
 */
function jingleNotes(kind: 'win' | 'seal' | 'lose', pc: number, minor: boolean): JNote[] {
  const t = 57 + ((pc - 9 + 12) % 12);
  const third = minor ? 3 : 4;
  const g = (ds: number[], step: number, len: number, vel: number): JNote[] => ds.map((d, i) => ({ inst: 'guitar', midi: t - 12 + d, at: i * step, len, vel }));
  if (kind === 'win')
    return [...g([0, 7, 12, 12 + third, 19], 0.08, 1.4, 88), { inst: 'ocarina', midi: t + third, at: 0.2, len: 0.2, vel: 84 }, { inst: 'ocarina', midi: t + 7, at: 0.42, len: 0.95, vel: 92 }];
  if (kind === 'seal')
    return [...g([0, 3, 6, 9, 12, 15], 0.16, 1.8, 80), { inst: 'ocarina', midi: t + 5, at: 0.9, len: 1.6, vel: 78 }];
  return [7, 6, 5, 4].map((d, i) => ({ inst: 'ocarina', midi: t + d, at: i * 0.22, len: 0.3, vel: 74 }));
}

/**
 * Tema da memória: uma frase curta e fixa de ocarina sobre o violão, sempre a mesma (no tom da
 * música), que toca quando aparece uma memória e volta no final.
 */
const MEMORY_THEME: Array<[number, number, number]> = [
  // [semitons acima da tônica, início (s), duração (s)]
  [-5, 0, 0.42], [0, 0.42, 0.42], [2, 0.84, 0.42], [4, 1.26, 0.84], [7, 2.1, 0.6], [9, 2.7, 0.42], [7, 3.12, 0.42], [4, 3.54, 2.2],
];
function memoryNotes(pc: number): JNote[] {
  const base = 58 + ((pc - 10 + 12) % 12);
  const g: Array<[number, number]> = [[-12, 0], [-5, 0.42], [0, 0.84], [-8, 1.26], [-5, 1.68], [0, 2.1], [-7, 2.7], [-5, 3.12], [-12, 3.54], [-5, 3.75], [0, 3.96]];
  return [
    ...MEMORY_THEME.map(([d, at, len], i): JNote => ({ inst: 'ocarina', midi: base + d, at, len, vel: i === 3 || i === 7 ? 78 : 70 })),
    ...g.map(([d, at]): JNote => ({ inst: 'guitar', midi: base + d, at, len: 1.6, vel: 56 })),
  ];
}

function keyNow(): { pc: number; minor: boolean } {
  const s = pending ?? current;
  return s ? { pc: s.root % 12, minor: s.minor } : { pc: 0, minor: false };
}

/** Toca as vinhetas nos instrumentos próprios (fora do duckGain), no volume cheio das vinhetas. */
function playNotes(a: AudioContext, notes: JNote[], t: number): void {
  jingleGain?.gain.setTargetAtTime(jingleVol(), a.currentTime, 0.02);
  for (const n of notes) {
    jband?.play({ inst: n.inst, midi: n.midi, time: t + n.at, dur: n.len, vel: n.vel, lead: n.inst === 'ocarina' });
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

/** Ferramenta: notas usadas por instrumento em todas as músicas (faixas de scripts/trim-soundfonts.py). */
export function __notesUsed(): Record<string, number[]> {
  const out: Record<string, Set<number>> = {};
  const put = (i: Sampled, m: number) => (out[i] ??= new Set()).add(m);
  const all = (c: Compiled) => [c.intro, ...c.stages, ...c.alts].forEach((bars) => bars.forEach((b) => b.events.forEach((e) => e.inst !== 'golpe' && put(e.inst as Sampled, e.midi))));
  all(menuSong());
  for (const th of Object.values(THEMES)) for (const v of [undefined, ...Object.keys(th.levels ?? {})]) all(compile(th, v));
  for (let pc = 0; pc < 12; pc++) {
    for (const kind of ['win', 'seal', 'lose'] as const) for (const minor of [false, true]) for (const n of jingleNotes(kind, pc, minor)) put(n.inst, n.midi);
    for (const n of memoryNotes(pc)) put(n.inst, n.midi);
  }
  return Object.fromEntries(Object.entries(out).map(([k, s]) => [k, [...s].sort((a, b) => a - b)]));
}

/** Só para testes: a música composta (sem tocar), na primeira etapa. */
export function __composeForTest(track: Track, alt = false, variant?: string): Bar[] {
  if (track === 'menu') return composeMenu(alt);
  const c = compile(THEMES[track], variant);
  return (alt ? c.alts : c.stages)[0];
}
