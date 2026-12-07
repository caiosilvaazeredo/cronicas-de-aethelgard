import { emptyIntentPure, type NetIntent } from './input';
import { SeededRng } from './rng';
import { NetSession, type Transport } from './session';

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

export async function startLocalMatch(o: { seat: 0 | 1; room: string; seed: number; level?: number; bot?: boolean; delay?: number; debugEvery?: number; pacing?: boolean }): Promise<void> {
  const { versusLevels } = await import('../game/level');
  const level = o.level ?? versusLevels()[0];
  const net = new NetSession({ seat: o.seat, seed: o.seed, level, loadouts: [[], []], delay: o.delay ?? 4, debugEvery: o.debugEvery }, broadcastTransport(o.room, o.seat));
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
  from.scene.start('game', { mode: 'versus', devices: ['kb-full', 'kb-full'], level, loadouts: [[], []], net, netLocal: bot ? () => bot(net.lock.frame) : undefined, netEvents: log.events });
}
