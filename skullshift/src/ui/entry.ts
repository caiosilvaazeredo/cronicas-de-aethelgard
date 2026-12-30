import type Phaser from 'phaser';
import { hasKeyboard, wantsTouchControls } from '../config';
import { connectedPads, padOrdinal, type DeviceId } from '../game/controls';
import { inputMode, type InputMode } from './hotkey';

/**
 * Uma regra só para "o aparelho em uso": a família de quem mexeu por último (teclado, controle ou
 * toque) e, nela, a última escolha guardada, se ainda existir. Chave própria no navegador.
 */
const KEY = 'skullshift.entry.v1';
interface Saved {
  /** Última escolha de quem joga sozinho, por família. */
  solo: Partial<Record<InputMode, DeviceId>>;
  pair?: [DeviceId, DeviceId];
  seen: { story?: boolean; versus?: boolean };
}
const ALL: DeviceId[] = ['kb-full', 'kb-left', 'kb-right', 'pad0', 'pad1', 'touch', 'gesture', 'cpu'];
const known = (d: unknown): d is DeviceId => ALL.includes(d as DeviceId);

/** Sem armazenamento (navegador fechado para isso), vale até fechar o jogo. */
let memory: Saved | undefined;

function read(): Saved {
  if (memory) return memory;
  const out: Saved = { solo: {}, seen: {} };
  try {
    const v = JSON.parse(window.localStorage.getItem(KEY) ?? 'null') as Partial<Saved> | null;
    if (v && typeof v === 'object') {
      for (const m of ['kb', 'pad', 'touch'] as const) if (known(v.solo?.[m])) out.solo[m] = v.solo[m];
      if (Array.isArray(v.pair) && v.pair.length === 2 && v.pair.every(known)) out.pair = [v.pair[0], v.pair[1]];
      out.seen = { story: v.seen?.story === true, versus: v.seen?.versus === true };
    }
  } catch {
    /* sem armazenamento ou texto estragado: começa do zero */
  }
  return (memory = out);
}
function write(s: Saved): void {
  memory = s;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* sem armazenamento */
  }
}
/** Para os testes: esquece o que está na memória e volta a ler o navegador. */
export function forgetEntry(): void {
  memory = undefined;
}

/** Dá para jogar com este aparelho agora? */
export function deviceReady(scene: Phaser.Scene, d: DeviceId): boolean {
  const n = padOrdinal(d);
  if (n !== null) return connectedPads(scene).length > n;
  if (d === 'touch') return wantsTouchControls();
  if (d.startsWith('kb')) return hasKeyboard();
  return true;
}

/** O controle avisa que existe antes de o Phaser vê-lo; sem ele na cena, vale o que está à mão. */
function family(scene: Phaser.Scene): InputMode {
  const m = inputMode();
  const touch = wantsTouchControls();
  if (m === 'pad' && connectedPads(scene).length > 0) return 'pad';
  if (m === 'touch' && touch) return 'touch';
  return hasKeyboard() ? 'kb' : 'touch';
}

/** Aparelho de quem joga sozinho, sem perguntar. */
export function guessDevice(scene: Phaser.Scene): DeviceId {
  const f = family(scene);
  const last = read().solo[f];
  if (last && deviceReady(scene, last)) return last;
  return f === 'pad' ? 'pad0' : f === 'touch' ? 'touch' : 'kb-full';
}

/** Os dois podem jogar juntos com isto? (gestos usam a tela toda; o computador é sempre o segundo) */
export function pairOk([a, b]: [DeviceId, DeviceId]): boolean {
  if (a === 'cpu' || a === 'kb-full' || b === 'kb-full') return false;
  if (a === b) return a === 'touch';
  return !([a, b].includes('gesture') && [a, b].includes('touch'));
}

/** Dupla do versus: a última, se ainda der; senão, dois controles, a tela dividida ou o teclado dividido. */
export function guessPair(scene: Phaser.Scene): [DeviceId, DeviceId] {
  const last = read().pair;
  if (last && pairOk(last) && last.every((d) => deviceReady(scene, d))) return [...last];
  const pads = connectedPads(scene).length;
  if (pads >= 2) return ['pad0', 'pad1'];
  if (hasKeyboard() && family(scene) !== 'touch') return ['kb-left', pads ? 'pad0' : 'kb-right'];
  return ['touch', pads ? 'pad0' : 'touch'];
}

/** Guarda o que a pessoa confirmou: um aparelho (sozinho) ou dois (versus). */
export function rememberDevices(devices: DeviceId[]): void {
  const s = read();
  if (devices.length === 2) return write({ ...s, pair: [devices[0], devices[1]] });
  const d = devices[0];
  if (!d || d === 'cpu') return;
  // Gestos valem no dedo e no mouse: ficam na família em que foram escolhidos.
  const f: InputMode = padOrdinal(d) !== null ? 'pad' : d === 'touch' ? 'touch' : d === 'gesture' ? (inputMode() === 'touch' || !hasKeyboard() ? 'touch' : 'kb') : 'kb';
  write({ ...s, solo: { ...s.solo, [f]: d } });
}

/** Já viu "Como jogar" neste modo? */
export function sawHowTo(mode: 'story' | 'versus'): boolean {
  return !!read().seen[mode];
}
export function markHowTo(mode: 'story' | 'versus'): void {
  const s = read();
  write({ ...s, seen: { ...s.seen, [mode]: true } });
}
