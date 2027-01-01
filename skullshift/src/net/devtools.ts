import { emptyIntentPure, type NetIntent } from './input';
import { SeededRng } from './rng';
import { NetSession, type Transport } from './session';
import { coopSeatArgs } from './match';
import type { CoopLevelId } from '../data/coop';
import type { CoopDifficulty } from '../game/coop';

/**
 * Ferramentas de desenvolvimento do online (usadas pelo teste tests/e2e/online-determinism.cjs):
 * uma partida entre duas abas do mesmo navegador, sem Firebase, por BroadcastChannel; e um robô que
 * aperta botões numa sequência fixa (a mesma em toda execução).
 */
function broadcastTransport(room: string, seat: 0 | 1): Transport {
  const ch = new BroadcastChannel(room);
  const subs: Array<(d: string) => void> = [];
  ch.onmessage = (e) => {
    const m = e.data as { from: number; d: string };
    if (m.from !== seat) subs.forEach((s) => s(m.d));
  };
  return {
    send: (d) => ch.postMessage({ from: seat, d }),
    onMessage: (cb) => subs.push(cb),
    close: () => ch.close(),
  };
}

/** Robô: muda de ideia a cada 6–30 quadros (anda, pula, ataca, defende, pega item). */
export function botInput(seat: number): (frame: number) => NetIntent {
  const r = new SeededRng(1000 + seat);
  let until = 0;
  let cur = emptyIntentPure();
  return (frame) => {
    if (frame >= until) {
      until = frame + r.between(6, 30);
      cur = { ...emptyIntentPure(), move: r.pick([-1, -1, 0, 1, 1, 0.5]), guard: r.next() < 0.1, crouch: r.next() < 0.05, sprint: r.next() < 0.2 };
    }
    return { ...cur, jump: r.next() < 0.04, jumpHeld: r.next() < 0.3, attack: r.next() < 0.08, pick: r.next() < 0.03 };
  };
}

/**
 * Partida entre duas abas (BroadcastChannel). `mode: 'coop'` (B4): a fase do coop pelo id (`coop`, padrão coop_1) e
 * a dificuldade (`diff`, padrão normal), com a semente da partida no diretor, como no online de verdade
 * (coopSeatArgs), mas sem gravar o save (`save: false`: o teste não mexe no progresso de ninguém).
 */
export async function startLocalMatch(o: {
  seat: 0 | 1;
  room: string;
  seed: number;
  level?: number;
  bot?: boolean;
  delay?: number;
  debugEvery?: number;
  pacing?: boolean;
  mode?: 'versus' | 'coop';
  coop?: CoopLevelId;
  diff?: CoopDifficulty;
}): Promise<void> {
  const { versusLevels } = await import('../game/level');
  const coop = o.mode === 'coop' ? { level: o.coop ?? ('coop_1' as CoopLevelId), diff: o.diff ?? ('normal' as CoopDifficulty) } : undefined;
  const level = coop ? (await import('../game/coopslot')).coopIndex(coop.level) : o.level ?? versusLevels()[0];
  const net = new NetSession({ seat: o.seat, seed: o.seed, level, loadouts: [[], []], delay: o.delay ?? 4, debugEvery: o.debugEvery }, broadcastTransport(o.room, o.seat));
  // O teste compara todos os resumos da partida, não só os últimos.
  net.keepAll = true;
  const w = window as unknown as { __skullshift: Phaser.Game; __netlog?: unknown };
  const log = { frame: 0, sums: net.sums, detail: net.detail, applied: net.applied, desync: net.desyncs, events: [] as string[] };
  if (o.pacing === false) net.pacing = false;
  w.__netlog = log;
  Object.assign(log, { stats: net.stats });
  const tick = setInterval(() => (log.frame = net.lock.frame), 200);
  net.onClose(() => clearInterval(tick));
  const bot = o.bot ? botInput(o.seat) : undefined;
  const game = w.__skullshift;
  const from = game.scene.getScenes(true)[0];
  const netLocal = bot ? () => bot(net.lock.frame) : undefined;
  if (coop) {
    const data = { mode: 'coop', devices: ['kb-full', 'kb-full'], level, net, netLocal, netEvents: log.events, coop: { ...coopSeatArgs(o.seat, coop, o.seed), save: false } };
    // Como no online: a cena de carga traz o que a fase do coop usa antes do jogo.
    from.scene.start('loading', { next: 'game', data });
    return;
  }
  from.scene.start('game', { mode: 'versus', devices: ['kb-full', 'kb-full'], level, loadouts: [[], []], net, netLocal, netEvents: log.events });
}
