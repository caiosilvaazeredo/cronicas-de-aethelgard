import type Phaser from 'phaser';
import type { DeviceId } from '../game/controls';
import { LEVELS, versusLevels } from '../game/level';
import { coopIndex } from '../game/coopslot';
import { COOP_LEVEL_IDS } from '../data/coop';
import { inputMode } from '../ui/hotkey';
import { hashValues } from './hash';
import { coopSeatArgs, type LevelSig, type OnlineMatch } from './match';
import { seatNames } from './invite';
import { NetSession } from './session';

/**
 * A partida online ativa (amigável, entre duas pessoas): liga o "começar" da sala/revanche à cena
 * do jogo, e a saída ao menu.
 */
let active: OnlineMatch | null = null;

export const currentOnline = (): OnlineMatch | null => active;

/** Controle deste jogador: o que ele estiver usando agora. */
export function localDevice(): DeviceId {
  const m = inputMode();
  return m === 'pad' ? 'pad0' : m === 'touch' ? 'touch' : 'kb-full';
}

function topScene(game: Phaser.Game): Phaser.Scene {
  const list = game.scene.getScenes(true).filter((s) => !['ui', 'fade', 'settings'].includes(s.sys.settings.key));
  return list[0] ?? game.scene.getScenes(true)[0];
}

/** Avisa o amigo quando este jogo sai da tela (o navegador pausa a aba e a partida para). */
let stopAway: (() => void) | null = null;
function watchAway(match: OnlineMatch): void {
  stopAway?.();
  stopAway = null;
  if (typeof document === 'undefined') return;
  const onVis = () => match.away(document.visibilityState === 'hidden');
  document.addEventListener('visibilitychange', onVis);
  stopAway = () => document.removeEventListener('visibilitychange', onVis);
  match.onPeerLeft(() => stopAway?.());
}

/**
 * Assinatura da fase (V6): a fase inteira em JSON, resumida. Os dois conferem antes de começar; uma fase mexida
 * no editor (ou um jogo desatualizado) daria partidas diferentes e um desync no meio. No coop vale o id.
 */
export const levelSig: LevelSig = (s) => {
  const i = s.mode === 'coop' ? (s.coop && COOP_LEVEL_IDS.includes(s.coop.level) ? coopIndex(s.coop.level) : -1) : s.level;
  const def = LEVELS[i];
  return def ? hashValues([JSON.stringify(def)]) : undefined;
};

export function bindOnline(game: Phaser.Game, match: OnlineMatch): void {
  active = match;
  match.sigOf = levelSig;
  watchAway(match);
  match.onStart((m) => {
    if (active !== match) return;
    const coop = m.mode === 'coop' ? m.coop : undefined;
    // Fase que este jogo não tem (versões diferentes): sai da sala em vez de travar a cena do jogo.
    // Coop: vale o id (o índice que veio no 'start' é só desta carga e é ignorado; ver ARQUITETURA §6).
    if (m.mode === 'coop' ? !coop || !COOP_LEVEL_IDS.includes(coop.level) : !versusLevels().includes(m.level)) return leaveOnline(topScene(game));
    const level = coop ? coopIndex(coop.level) : m.level;
    const net = new NetSession({ ...m, level }, match.transport());
    const mine = localDevice();
    // O outro jogador é comandado pela rede; o controle dele aqui só serve para os rótulos.
    const other: DeviceId = mine === 'touch' ? 'kb-right' : mine;
    const devices: DeviceId[] = m.seat === 0 ? [mine, other] : [other, mine];
    const names = seatNames(m.seat, match.name, match.peerName);
    // Coop: Pico é o assento 0 (quem criou a sala), Bolota o 1; semente da sala no diretor; os dois salvam (V3).
    const data = coop
      ? { mode: 'coop', devices, level, net, names, coop: coopSeatArgs(m.seat, coop, m.seed) }
      : { mode: 'versus', devices, level, loadouts: m.loadouts, net, names };
    topScene(game).scene.start('loading', { next: 'game', data });
  });
}

/** Desfaz a ligação de uma partida que não chegou a começar (o jogador cancelou na sala). */
export function unbindOnline(match: OnlineMatch): void {
  if (active !== match) return;
  active = null;
  stopAway?.();
  stopAway = null;
}

/** Sai da partida online (avisa o amigo) e volta ao menu. */
export function leaveOnline(scene: Phaser.Scene, to: { key: string; data?: object } = { key: 'menu', data: { stage: 'modes' } }): void {
  active?.leave();
  active = null;
  stopAway?.();
  stopAway = null;
  scene.scene.start(to.key, to.data);
}
