import type Phaser from 'phaser';
import type { DeviceId } from '../game/controls';
import { LEVELS, versusLevels } from '../game/level';
import { coopIndex } from '../game/coopslot';
import { COOP_LEVEL_IDS } from '../data/coop';
import { inputMode } from '../ui/hotkey';
import { gameplayJSON, hashValues, levelSigOf } from './hash';
import { loadEdits } from '../editor/store';
import { coopSeatArgs, type LevelSig, type MatchMode, type OnlineMatch } from './match';
import { seatNames } from './invite';
import { NetSession } from './session';
import { setRules } from './anticheat';
import type { MatchEvidence } from './evidence';
import { CHARS, ITEM_TO_CHAR, playerDef, type CharId } from '../game/characters';
import * as coopRules from '../game/coop';

/**
 * A partida online ativa (amigável, entre duas pessoas): liga o "começar" da sala/revanche à cena
 * do jogo, e a saída ao menu.
 */
let active: OnlineMatch | null = null;
/** A sala da partida ativa (V4): fica aberta para a sinalização do reinício do ICE e sai com a partida. */
let activeRoom: { close(): Promise<void> } | null = null;
/** Fechar a aba ou o navegador avisa o amigo na hora ('bye'), em vez de 30 s de espera (V3). */
let stopHide: (() => void) | null = null;

/** A última partida online desta sessão (a prova continua disponível depois de sair; ver lastEvidence). */
let last: OnlineMatch | null = null;

/**
 * RULES_HASH (AC-10): o resumo do que decide uma luta (fichas dos personagens, formas, itens e constantes do coop).
 * Vai no 'hello'; se for diferente nos dois, a sala diz "versões diferentes" em vez de a partida ser anulada no
 * meio. As fases ficam de fora: cada uma tem a própria assinatura (levelSig), com um aviso que fala do editor.
 */
export function computeRules(): number {
  const consts = Object.entries(coopRules).filter(([, v]) => typeof v !== 'function');
  return hashValues([gameplayJSON({ CHARS, player: (Object.keys(CHARS) as CharId[]).map((id) => playerDef(id)), ITEM_TO_CHAR, consts: Object.fromEntries(consts) })]);
}
setRules(computeRules);

/** Prova da partida online de agora ou da última (até fechar o jogo); null se nenhuma começou. */
export const lastEvidence = (): MatchEvidence | null => (active ?? last)?.evidence() ?? last?.evidence() ?? null;

export const currentOnline = (): OnlineMatch | null => active;

/** Nome do amigo como o placar mostra (MPJ3-01: o padrão vira "Jogador N" do lugar dele); '' sem partida. */
export function onlinePeerName(m: OnlineMatch | null = active): string {
  return m ? seatNames(m.seat, m.name, m.peerName)[1 - m.seat] : '';
}

/** Controle deste jogador: o que ele estiver usando agora. */
export function localDevice(): DeviceId {
  const m = inputMode();
  return m === 'pad' ? 'pad0' : m === 'touch' ? 'touch' : 'kb-full';
}

function topScene(game: Phaser.Game): Phaser.Scene {
  const list = game.scene.getScenes(true).filter((s) => !['ui', 'fade', 'settings', 'report'].includes(s.sys.settings.key));
  return list[0] ?? game.scene.getScenes(true)[0];
}

/** Avisa o amigo quando este jogo sai da tela (o navegador pausa a aba e a partida para). */
let stopAway: (() => void) | null = null;
function watchAway(match: OnlineMatch): void {
  stopAway?.();
  stopAway = null;
  if (typeof document === 'undefined') return;
  const onVis = () => match.away(document.visibilityState === 'hidden', 'tab');
  document.addEventListener('visibilitychange', onVis);
  stopAway = () => document.removeEventListener('visibilitychange', onVis);
  match.onPeerLeft(() => stopAway?.());
}

const levelOf = (s: Parameters<LevelSig>[0]) => {
  const i = s.mode === 'coop' ? (s.coop && COOP_LEVEL_IDS.includes(s.coop.level) ? coopIndex(s.coop.level) : -1) : s.level;
  return LEVELS[i];
};

/**
 * Assinatura da fase (V6, V9): a fase em JSON com as chaves em ordem e sem os textos (a regra do `gameplayKey`),
 * resumida. Os dois conferem antes de começar; uma fase mexida no editor (ou um jogo desatualizado) daria partidas
 * diferentes e um desync no meio; uma placa traduzida, não. No coop vale o id.
 */
export const levelSig: LevelSig = (s) => {
  const def = levelOf(s);
  return def ? levelSigOf(def) : undefined;
};

/** Este aparelho tem um rascunho do editor para a fase? (o 'nope' leva `edit`, OR3-06) */
const editedHere = (s: Parameters<LevelSig>[0]): boolean => {
  const def = levelOf(s) as { id?: string } | undefined;
  try {
    return !!def?.id && !!loadEdits()[def.id];
  } catch {
    return false;
  }
};

function watchHide(match: OnlineMatch): void {
  stopHide?.();
  stopHide = null;
  if (typeof window === 'undefined') return;
  const onHide = () => match.leave();
  window.addEventListener('pagehide', onHide);
  stopHide = () => window.removeEventListener('pagehide', onHide);
}

/** Para onde a saída leva sem destino escolhido (V2): coop → mapa do coop; Versus → a tela do online ("a sala acabou"). */
export function leaveTarget(mode: MatchMode | null): { key: string; data?: object } {
  if (mode === 'coop') return { key: 'coop', data: { stage: 'map' } };
  if (mode === 'versus') return { key: 'online', data: { ended: true } };
  return { key: 'menu', data: { stage: 'modes' } };
}

/** `room`: a sala, que fica aberta até a partida acabar (a reconexão combina o caminho novo por ela, V4). */
export function bindOnline(game: Phaser.Game, match: OnlineMatch, room?: { close(): Promise<void> }): void {
  active = match;
  activeRoom = room ?? null;
  match.sigOf = levelSig;
  match.editedOf = editedHere;
  match.levelIdOf = (s) => (levelOf(s) as { id?: string } | undefined)?.id ?? String(s.level);
  watchAway(match);
  watchHide(match);
  match.onPeerLeft(() => closeRoom());
  match.onStart((m) => {
    if (active !== match) return;
    const coop = m.mode === 'coop' ? m.coop : undefined;
    // Fase que este jogo não tem (versões diferentes): sai da sala em vez de travar a cena do jogo.
    // Coop: vale o id (o índice que veio no 'start' é só desta carga e é ignorado; ver ARQUITETURA §6).
    if (m.mode === 'coop' ? !coop || !COOP_LEVEL_IDS.includes(coop.level) : !versusLevels().includes(m.level)) return leaveOnline(topScene(game));
    const level = coop ? coopIndex(coop.level) : m.level;
    const net = new NetSession({ ...m, level }, match.transport());
    net.peerAway = () => match.peerAway;
    net.rtt = () => match.rttNow;
    net.guard = match.guard ?? undefined;
    last = match;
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
  unwatch();
  closeRoom();
}

function unwatch(): void {
  stopAway?.();
  stopAway = null;
  stopHide?.();
  stopHide = null;
}

function closeRoom(): void {
  const r = activeRoom;
  activeRoom = null;
  void r?.close().catch(() => {});
}

/**
 * Sai da partida online (avisa o amigo). Sem destino, vai pelo modo da partida (V2): o coop ao mapa do coop, o
 * Versus à tela do online ("a sala acabou"); sem partida, ao menu.
 */
export function leaveOnline(scene: Phaser.Scene, to?: { key: string; data?: object }): void {
  const dest = to ?? leaveTarget(active ? active.mode : null);
  active?.leave();
  active = null;
  unwatch();
  closeRoom();
  scene.scene.start(dest.key, dest.data);
}
