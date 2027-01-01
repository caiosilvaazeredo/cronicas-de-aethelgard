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
  /** História: a 1ª queda de cada ponto de volta não mata (src/game/assist.ts). */
  safetyNet: boolean;
  /** História: o 1º golpe de cada ponto de volta não derruba. */
  boneShield: boolean;
  /** Teclas trocadas pelo jogador, por predefinição de teclado (só o que difere do padrão). */
  keys: Record<string, Partial<Record<string, number[]>>>;
  /** Botões do controle trocados (só o que difere do padrão). */
  pad: Partial<Record<string, number[]>>;

  // ---- Gráficos (src/game/quality.ts; leia por `gfx()`, que já conta a predefinição automática) ----
  /** Predefinição automática: mede o tempo de quadro e escolhe entre BAIXA e ULTRA. */
  gfxAuto: boolean;
  /** Escala de renderização: 0 50% · 1 75% · 2 100% · 3 150%. */
  renderScale: number;
  /** Partículas de golpe, poeira e faísca: 0 poucas · 1 metade · 2 todas · 3 extra. */
  particles: number;
  /** Sombras no chão: 0 desligadas · 1 do cenário · 2 do cenário e dos personagens. */
  shadows: number;
  /** Camadas do fundo: 0 só o céu · 1 metade · 2 todas. */
  layers: number;
  /** Clima no ar (folhas, cinzas, gotas, névoa do brejo): 0 desligado · 1 leve · 2 completo. */
  weather: number;
  /** Brilhos somados à imagem (lampiões, auras de item). */
  glow: boolean;
  /** Rastros da corrida e riscos do golpe. */
  trails: boolean;
  /** Árvores, moitas e espuma se mexendo. */
  decoAnim: boolean;
  /** Suaviza a imagem ao caber na tela (desligado: pixel quadrado). */
  smooth: boolean;
  /** Nitidez da letra: 0 simples · 1 nítida · 2 máxima. */
  textRes: number;

  // ---- Tela ----
  /** Limite de quadros desenhados: 0 sem limite · 1 30 · 2 60 · 3 120. Não muda a simulação. */
  fpsCap: number;
  /** Contraste e cor da imagem, 5 a 15 (10 = 100%). */
  contrast: number;
  saturation: number;
  /** Medidor: 0 desligado · 1 quadros · 2 quadros, tempo e conexão. */
  perf: number;
  /** Computador: 0 janela · 1 sem borda · 2 tela cheia. */
  windowMode: number;
  /** Computador: em qual monitor (0 = principal). */
  monitor: number;
  /** Computador: espera o monitor para trocar de quadro. */
  vsync: boolean;

  // ---- Som: partes dos efeitos (multiplicam o volume dos efeitos) ----
  sfxUi: number;
  sfxHits: number;
  sfxAmb: number;
  /** Continua tocando com a janela em segundo plano. */
  bgSound: boolean;

  // ---- Online ----
  /** Mostra o ping no canto durante a partida. */
  showPing: boolean;
  /** Troca o nome do amigo por JOGADOR na partida (para quem transmite ou grava). */
  hideNames: boolean;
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
  safetyNet: false,
  boneShield: false,
  keys: {},
  pad: {},
  // O jogo de sempre: a predefinição ALTA (quem já tinha ajustes salvos não vê diferença).
  gfxAuto: false,
  renderScale: 2,
  particles: 2,
  shadows: 1,
  layers: 2,
  weather: 2,
  glow: true,
  trails: true,
  decoAnim: true,
  smooth: false,
  textRes: 1,
  fpsCap: 0,
  contrast: 10,
  saturation: 10,
  perf: 0,
  windowMode: 0,
  monitor: 0,
  vsync: true,
  sfxUi: 10,
  sfxHits: 10,
  sfxAmb: 10,
  bgSound: true,
  showPing: true,
  hideNames: false,
};

const KEY = 'skullshift.settings.v1';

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
  renderScale: [0, 3],
  particles: [0, 3],
  shadows: [0, 2],
  layers: [0, 2],
  weather: [0, 2],
  textRes: [0, 2],
  fpsCap: [0, 3],
  contrast: [5, 15],
  saturation: [0, 15],
  perf: [0, 2],
  windowMode: [0, 2],
  monitor: [0, 7],
  sfxUi: [0, 10],
  sfxHits: [0, 10],
  sfxAmb: [0, 10],
};

// Depois de RANGES: lido antes dela, `load` dava erro, o erro era engolido e o jogo abria sempre no padrão.
let current: Settings = load();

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
  setSettings({ [key]: value });
}

/** Várias opções de uma vez (predefinição, restaurar uma categoria): grava e aplica uma vez só. */
export function setSettings(part: Partial<Settings>): void {
  current = { ...current, ...part };
  try {
    window.localStorage.setItem(KEY, JSON.stringify(current));
  } catch (e) {
    storageFailed(e);
  }
  applySettings();
}

export function resetSettings(): void {
  setSettings({ ...DEFAULTS });
}

/** Avisa quando as opções mudam (os gráficos se reaplicam na cena aberta). */
const watchers = new Set<() => void>();
export function onSettings(fn: () => void): () => void {
  watchers.add(fn);
  return () => void watchers.delete(fn);
}

/** Milissegundos por letra na visual novel. */
export function typeDelay(): number {
  return [45, 22, 10, 0][current.textSpeed] ?? 22;
}

/** Tempo que um balão fica aberto, conforme a velocidade do texto (lento fica mais). Só a apresentação: nunca a regra do jogo. */
export function speechMs(ms: number): number {
  return Math.round(ms * ([1.6, 1, 0.85, 0.85][current.textSpeed] ?? 1));
}

/** Clarões ligados? (o que pisca sem ser pela câmera pergunta aqui). */
export const flashesOn = (): boolean => current.flashes;

/** Fator do tamanho do texto escolhido na aba AJUDA (1, 1,25 ou 1,5). */
export function textScale(): number {
  return [1, 1.25, 1.5][current.textSize] ?? 1;
}

/** Tamanho de fonte em px já escalado (com teto `max`, para caixas de altura fixa). Com 100% devolve a base. */
export function textPx(base: number, max = 1.5): string {
  return `${Math.round(base * Math.min(textScale(), max))}px`;
}

/** Brilho, contraste e cor da imagem, feitos pela placa de vídeo sobre a tela pronta. */
export function imageFilter(s: Pick<Settings, 'brightness' | 'contrast' | 'saturation'>): string {
  const on = (name: string, v: number) => (v === 10 ? [] : [`${name}(${v / 10})`]);
  return [...on('brightness', s.brightness), ...on('contrast', s.contrast), ...on('saturate', s.saturation)].join(' ');
}

let patched = false;

/** Aplica o que é global: brilho do canvas, cores dos jogadores e o filtro de tremor/clarões. */
export function applySettings(): void {
  const canvas = document.querySelector('#game canvas') as HTMLCanvasElement | null;
  if (canvas) canvas.style.filter = imageFilter(current);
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
  gate();
  watchers.forEach((w) => w());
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
    // Tudo (efeitos e música) passa por uma torneira só: fecha quando a janela vai para trás.
    const out = ctx.createGain();
    out.connect(ctx.destination);
    Object.defineProperty(ctx, 'destination', { configurable: true, get: () => out });
    tap = out;
    gate();
    for (const ev of ['blur', 'focus']) window.addEventListener(ev, gate);
    document.addEventListener('visibilitychange', gate);
  } catch {
    /* sem áudio, ou navegador que não deixa trocar a saída: toca direto */
  }
  return ctx;
}

let tap: GainNode | undefined;
/** Som em segundo plano: desligado, o jogo cala quando a janela perde o foco ou a aba some. */
function gate(): void {
  if (!tap || !ctx) return;
  const away = document.hidden || (typeof document.hasFocus === 'function' && !document.hasFocus());
  tap.gain.setTargetAtTime(!current.bgSound && away ? 0 : 1, ctx.currentTime, 0.04);
}

/** De que parte é cada efeito: interface e itens, golpes, ou passos e cenário. */
export const SFX_PART: Record<Sfx, 'sfxUi' | 'sfxHits' | 'sfxAmb'> = {
  select: 'sfxUi', click: 'sfxUi', coin: 'sfxUi', pick: 'sfxUi',
  attack: 'sfxHits', hit: 'sfxHits', death: 'sfxHits', boom: 'sfxHits', boss: 'sfxHits',
  jump: 'sfxAmb', step: 'sfxAmb', door: 'sfxAmb', clack: 'sfxAmb',
};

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
  const vol = (current.master / 10) * (current.sfx / 10) * (current[SFX_PART[kind]] / 10);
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
