import { storageFailed } from './health';
import Phaser from 'phaser';
import { PLAYER_HEX, PLAYER_TINT } from '../ui/devices';

/**
 * Configurações do jogo (salvas no navegador). Cada opção tem efeito de verdade:
 * texto da visual novel, falas, tremor/clarões da câmera, tela cheia, brilho, volumes dos
 * efeitos sonoros, corrida com toque duplo, botões de toque e cores para daltonismo.
 */
export interface Settings {
  /** 0 lento · 1 normal · 2 rápido · 3 instantâneo */
  textSpeed: number;
  quips: boolean;
  /** Tremor da tela, 0 a 10 (10 = 100%). */
  shake: number;
  flashes: boolean;
  /** Brilho 5 a 15 (10 = 100%). */
  brightness: number;
  master: number;
  sfx: number;
  /** Volume da música, 0 a 10. */
  music: number;
  doubleTapSprint: boolean;
  /** Tamanho dos botões de toque: 0 pequeno · 1 médio · 2 grande */
  touchSize: number;
  /** Opacidade dos botões de toque, 2 a 10. */
  touchOpacity: number;
  colorblind: boolean;
  /** Vibração curta no celular (golpe, dano, contra, item). */
  vibrate: boolean;
  /** Esticar/achatar e rastros (desligue se enjoar com movimento). */
  motionFx: boolean;
  /** Transição simples (só escurecer) em vez das temáticas. */
  simpleTransition: boolean;
  /** Janela do computador (versão Steam): 0 atual · 1 720p · 2 900p · 3 1080p · 4 1440p. */
  resolution: number;
  /** Computador: desenha na resolução da janela (textos e bordas nítidos). */
  hires: boolean;
  /** Profundidade das casas (teste): 0 atual · 1 na borda · 2 camadas · 3 pátio. */
  houseStyle: number;
  /** Versus: melhor de 1, 3 ou 5 rodadas. */
  bestOf: number;
  /** História: cronômetro na tela e o fantasma do recorde. */
  timeTrial: boolean;
  /** Tamanho do texto das falas e da visual novel: 0 100% · 1 125% · 2 150%. */
  textSize: number;
  /** Voo: atira sozinho, sem segurar ATACAR (só nas fases de voo da história). */
  autoFire: boolean;
  /** Teclas trocadas pelo jogador, por predefinição de teclado (só o que difere do padrão). */
  keys: Record<string, Partial<Record<string, number[]>>>;
  /** Botões do controle trocados (só o que difere do padrão). */
  pad: Partial<Record<string, number[]>>;
}

export const DEFAULTS: Settings = {
  textSpeed: 1,
  quips: true,
  shake: 10,
  flashes: true,
  brightness: 10,
  master: 8,
  sfx: 8,
  music: 6,
  doubleTapSprint: true,
  touchSize: 1,
  touchOpacity: 10,
  colorblind: false,
  vibrate: true,
  motionFx: true,
  simpleTransition: false,
  resolution: 0,
  hires: true,
  houseStyle: 2,
  bestOf: 3,
  timeTrial: false,
  textSize: 0,
  autoFire: false,
  keys: {},
  pad: {},
};

const KEY = 'skullshift.settings.v1';
let current: Settings = load();

/** Valores que o menu deixa escolher em cada opção de número (inteiros, de/até). */
const RANGES: Partial<Record<keyof Settings, [number, number]>> = {
  textSpeed: [0, 3],
  shake: [0, 10],
  brightness: [5, 15],
  master: [0, 10],
  sfx: [0, 10],
  music: [0, 10],
  touchSize: [0, 2],
  touchOpacity: [2, 10],
  resolution: [0, 4],
  houseStyle: [0, 3],
  bestOf: [1, 5],
  textSize: [0, 2],
};

/**
 * Configurações lidas do navegador: cada opção só vale se tiver o tipo da padrão (número de
 * verdade, sim/não, tabela de teclas) e, se for número, um valor que o menu deixa escolher. Um
 * arquivo estragado não derruba o jogo, volta ao padrão (brilho 0 deixaria a tela toda preta, sem
 * como chegar ao menu para consertar).
 */
export function clean(v: unknown): Settings {
  const out: Settings = { ...DEFAULTS };
  if (!v || typeof v !== 'object' || Array.isArray(v)) return out;
  const src = v as Record<string, unknown>;
  for (const k of Object.keys(DEFAULTS) as Array<keyof Settings>) {
    const x = src[k];
    const d = DEFAULTS[k];
    const ok =
      typeof d === 'number' ? inRange(k, x) : typeof d === 'boolean' ? typeof x === 'boolean' : !!x && typeof x === 'object' && !Array.isArray(x);
    if (ok) (out as unknown as Record<string, unknown>)[k] = x;
  }
  return out;
}

function inRange(k: keyof Settings, x: unknown): boolean {
  if (typeof x !== 'number' || !Number.isFinite(x)) return false;
  const r = RANGES[k];
  if (!r) return true;
  if (!Number.isInteger(x) || x < r[0] || x > r[1]) return false;
  // Versus: melhor de 1, 3 ou 5.
  return k !== 'bestOf' || x % 2 === 1;
}

function load(): Settings {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) return clean(JSON.parse(raw));
  } catch {
    /* sem armazenamento */
  }
  return { ...DEFAULTS };
}

export function settings(): Settings {
  return current;
}

export function setSetting<K extends keyof Settings>(key: K, value: Settings[K]): void {
  current = { ...current, [key]: value };
  try {
    window.localStorage.setItem(KEY, JSON.stringify(current));
  } catch (e) {
    storageFailed(e);
  }
  applySettings();
}

export function resetSettings(): void {
  current = { ...DEFAULTS };
  try {
    window.localStorage.setItem(KEY, JSON.stringify(current));
  } catch (e) {
    storageFailed(e);
  }
  applySettings();
}

/** Milissegundos por letra na visual novel. */
export function typeDelay(): number {
  return [45, 22, 10, 0][current.textSpeed] ?? 22;
}

/** Fator do tamanho do texto escolhido na aba AJUDA (1, 1,25 ou 1,5). */
export function textScale(): number {
  return [1, 1.25, 1.5][current.textSize] ?? 1;
}

/** Tamanho de fonte em px já escalado (com teto `max`, para caixas de altura fixa). Com 100% devolve a base. */
export function textPx(base: number, max = 1.5): string {
  return `${Math.round(base * Math.min(textScale(), max))}px`;
}

let patched = false;

/** Aplica o que é global: brilho do canvas, cores dos jogadores e o filtro de tremor/clarões. */
export function applySettings(): void {
  const canvas = document.querySelector('#game canvas') as HTMLCanvasElement | null;
  if (canvas) canvas.style.filter = current.brightness === 10 ? '' : `brightness(${current.brightness / 10})`;
  // Daltonismo: P2 laranja em vez de vermelho (azul × laranja se distinguem melhor).
  PLAYER_TINT[1] = current.colorblind ? 0xff9f1c : 0xe5463a;
  PLAYER_HEX[1] = current.colorblind ? '#ff9f1c' : '#e5463a';
  if (!patched) {
    patched = true;
    const proto = Phaser.Cameras.Scene2D.Camera.prototype;
    const shake = proto.shake;
    proto.shake = function (this: Phaser.Cameras.Scene2D.Camera, duration?: number, intensity?: number | Phaser.Math.Vector2, ...rest: unknown[]) {
      const k = current.shake / 10;
      if (k <= 0) return this;
      const i = typeof intensity === 'number' ? intensity * k : intensity;
      return (shake as (...a: unknown[]) => Phaser.Cameras.Scene2D.Camera).call(this, duration, i, ...rest);
    } as typeof proto.shake;
    const flash = proto.flash;
    proto.flash = function (this: Phaser.Cameras.Scene2D.Camera, ...args: unknown[]) {
      if (!current.flashes) return this;
      return (flash as (...a: unknown[]) => Phaser.Cameras.Scene2D.Camera).apply(this, args);
    } as typeof proto.flash;
  }
}

// ------------------------------------------------------------------
// Efeitos sonoros 8-bit (sintetizados na hora, sem arquivos de áudio)
// ------------------------------------------------------------------

let ctx: AudioContext | null = null;

/** Contexto de áudio compartilhado (efeitos e música). */
export function audio(): AudioContext | null {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = new AC();
  } catch {
    ctx = null;
  }
  return ctx;
}

export type Sfx = 'jump' | 'attack' | 'hit' | 'death' | 'pick' | 'door' | 'boom' | 'select' | 'boss' | 'click' | 'clack' | 'coin' | 'step';

/** Toca um efeito curto de chiptune (onda quadrada/ruído), no volume das configurações. */
/** Vibração curta no celular (se o aparelho tiver e a opção estiver ligada). */
export function buzz(ms: number | number[]): void {
  if (!current.vibrate) return;
  try {
    navigator.vibrate?.(ms);
  } catch {
    /* sem vibração */
  }
}

/**
 * pitch: multiplica a altura (combo que sobe de tom). Cada repetição já varia um pouquinho
 * (±4%), para o mesmo som não soar mecânico.
 */
export function sfx(kind: Sfx, pitch = 1): void {
  pitch *= 0.96 + Math.random() * 0.08;
  const vol = (current.master / 10) * (current.sfx / 10);
  if (vol <= 0) return;
  const a = audio();
  if (!a) return;
  if (a.state === 'suspended') void a.resume();
  const t = a.currentTime;
  const gain = a.createGain();
  gain.connect(a.destination);
  const tone = (type: OscillatorType, f0: number, f1: number, dur: number, v = 0.12) => {
    const o = a.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f0 * pitch, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(30, f1 * pitch), t + dur);
    const g = a.createGain();
    g.gain.setValueAtTime(v * vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(gain);
    o.start(t);
    o.stop(t + dur);
  };
  const noise = (dur: number, v = 0.2) => {
    const len = Math.floor(a.sampleRate * dur);
    const buf = a.createBuffer(1, len, a.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = a.createBufferSource();
    src.buffer = buf;
    const g = a.createGain();
    g.gain.setValueAtTime(v * vol, t);
    src.connect(g).connect(gain);
    src.start(t);
  };
  switch (kind) {
    case 'jump':
      tone('square', 330, 660, 0.12, 0.08);
      break;
    case 'attack':
      noise(0.08, 0.12);
      tone('square', 220, 110, 0.08, 0.06);
      break;
    case 'hit':
      tone('square', 520, 140, 0.15, 0.12);
      break;
    case 'death':
      tone('square', 440, 60, 0.5, 0.12);
      break;
    case 'pick':
      tone('square', 660, 1320, 0.18, 0.08);
      break;
    case 'door':
      tone('triangle', 180, 90, 0.3, 0.15);
      break;
    case 'boom':
      noise(0.35, 0.3);
      tone('square', 120, 40, 0.3, 0.1);
      break;
    case 'boss':
      tone('sawtooth', 110, 55, 0.6, 0.1);
      break;
    case 'select':
      tone('square', 880, 880, 0.05, 0.06);
      break;
    case 'click':
      // Clique macio de botão.
      tone('triangle', 1300, 900, 0.035, 0.05);
      break;
    case 'clack':
      // Mandíbula batendo: dois estalos secos de osso.
      tone('square', 1800, 1200, 0.02, 0.05);
      noise(0.025, 0.06);
      break;
    case 'coin':
      tone('square', 988, 988, 0.05, 0.05);
      tone('square', 1319, 1319, 0.12, 0.04);
      break;
    case 'step':
      noise(0.03, 0.025);
      break;
  }
}
