import type Phaser from 'phaser';
import { VIEW } from '../config';
import { transitioning } from './transition';

/**
 * Celular girou ou a janela mudou: cada tela se refaz no tamanho novo, sem perder onde a pessoa
 * estava. A regra vale para TODA cena; tela nova já nasce coberta. Quem precisa de mais do que
 * recomeçar com os dados de entrada implementa keep() ou relayout().
 */
export interface Turns {
  lastData?: object;
  /** O que a pessoa tinha escolhido, somado aos dados de entrada; null = agora não. */
  keep?(): object | null;
  /** Refaz no lugar, sem reiniciar. */
  relayout?(): void;
}
type Turning = Phaser.Scene & Turns;

/** Carregamento inicial, cortina, e a interface da fase (quem a refaz é a `game`). */
const SKIP = new Set(['preload', 'boot', 'fade', 'ui']);
/** Reiniciar estragaria (fecha a sala, a partida ou apaga o texto digitado): só com relayout(). */
const NEVER_RESTART = new Set(['game', 'online', 'maker']);
// Phaser.Scenes.RUNNING e PAUSED (números: este arquivo é testado sem o Phaser).
const RUNNING = 5;
const PAUSED = 6;
const RETRY = 300;

/** Cenas pausadas por baixo de outra coisa, com o tamanho em que foram montadas. */
const asleep = new WeakMap<Turning, string>();
const sizeKey = () => `${VIEW.portrait}:${VIEW.h}`;

/** Vale refazer? Orientação, altura (120 px do jogo) ou escala (8%). A barra do navegador, sozinha, não. */
export function viewChanged(a: { portrait: boolean; h: number; k: number }, b: { portrait: boolean; h: number; k: number }): boolean {
  return a.portrait !== b.portrait || Math.abs(a.h - b.h) > 120 || Math.abs(b.k / a.k - 1) > 0.08;
}

function redo(s: Turning, kept: object | undefined): void {
  if (s.relayout) return s.relayout();
  const settings = s.sys.settings;
  if (NEVER_RESTART.has(settings.key)) return;
  const before = settings.data;
  const data: { turned?: boolean } = { ...s.lastData, ...kept, turned: true };
  s.events.once('create', () => {
    // `turned` vale só para esta montagem: nem o próximo giro nem a próxima visita podem herdá-lo.
    delete data.turned;
    delete (s.lastData as { turned?: boolean } | undefined)?.turned;
    // Aberta de novo sem dados, a cena recebe os de antes do giro, e não o que foi guardado agora.
    settings.data = before;
  });
  s.scene.restart(data);
}

/** Cena que acordou: refaz agora ou, se ela pedir, daqui a pouco. */
function wake(s: Turning): void {
  if (s.sys.settings.status !== RUNNING) return;
  const kept = s.keep?.();
  if (kept === null) return void setTimeout(() => wake(s), RETRY);
  redo(s, kept);
}

/** Pausada (menu ou Oficina embaixo do editor): reiniciar agora a acordaria. Fica para quando voltar. */
function onWake(s: Turning, was: string): void {
  if (asleep.has(s)) return;
  asleep.set(s, was);
  const done = () => {
    s.events.off('resume', back);
    s.events.off('shutdown', done);
    asleep.delete(s);
  };
  const back = () => {
    const born = asleep.get(s);
    done();
    if (born !== sizeKey()) wake(s);
  };
  s.events.once('resume', back);
  s.events.once('shutdown', done);
}

/** A própria tela está escurecendo para sair: refazê-la cancelaria a saída. */
function leaving(s: Turning): boolean {
  const fade = s.cameras?.main?.fadeEffect;
  return !!fade?.isRunning && !!fade.direction;
}

/**
 * Troca o formato (`apply`: VIEW e tamanho do canvas) e refaz todas as telas abertas.
 * false = agora não dá (troca de tela em andamento, ou keep() devolveu null): nada mudou, o jogo
 * segue inteiro no formato antigo e quem chamou tenta de novo em 300 ms.
 *
 * Cena ainda carregando não precisa de nada: o create() dela roda depois e já usa o tamanho novo.
 */
export function relayoutAll(game: Phaser.Game, apply: () => void): boolean {
  if (transitioning()) return false;
  const open = (game.scene.getScenes(false) as Turning[]).filter((s) => !SKIP.has(s.sys.settings.key));
  const running = open.filter((s) => s.sys.settings.status === RUNNING);
  const paused = open.filter((s) => s.sys.settings.status === PAUSED);
  // A fase pausada (menu de pausa, ajustes por cima) se refaz já: ela não reinicia.
  const now = [...running, ...paused.filter((s) => s.sys.settings.key === 'game')];
  if (running.some((s) => s.sys.settings.key !== 'game' && leaving(s))) return false;
  const kept = new Map<Turning, object | undefined>();
  for (const s of now) {
    const k = s.keep?.();
    if (k === null) return false;
    kept.set(s, k);
  }
  const was = sizeKey();
  for (const s of paused) if (!now.includes(s)) onWake(s, was);
  apply();
  for (const s of now) redo(s, kept.get(s));
  return true;
}
