import { vi } from 'vitest';
import { hashValues } from '../net/hash';
import { emptyIntentPure, type NetIntent } from '../net/input';
import { delayFor, OnlineMatch, type StartedMatch } from '../net/match';
import type { Link } from '../net/peer';
import { SeededRng } from '../net/rng';
import { NetSession } from '../net/session';
import type { MatchGuard } from '../net/anticheat';

/**
 * Laboratório do anticheat: partidas inteiras (OnlineMatch + NetSession + MatchGuard de verdade) entre dois aparelhos
 * de mentira, com relógio de mentira e rede ruim. Só a luta é de brinquedo (vida, dano, velocidade, recarga, sorteio).
 * O jogo de verdade, no navegador, é com scripts/online/atacar.cjs.
 */
export interface Net { lag: number; jit: number; loss: number }
export interface Device {
  /** ms entre quadros de tela. */
  tick: number;
  /** Aba em segundo plano: [começo, duração] em ms. */
  hidden?: Array<[number, number]>;
  /** Engasgos (girar a tela, carregar): [quando, quanto]. */
  hitch?: Array<[number, number]>;
}
export interface Lab { net?: Partial<Net>; devs?: [Partial<Device>, Partial<Device>]; seed?: number; secs?: number; cheat?: Cheat; replayAfterEnd?: boolean }
interface Sim { f: number; x: [number, number]; hp: [number, number]; cool: [number, number]; rng: SeededRng; won: number; wonAt: number }

/** O que um cliente trapaceiro (sempre o assento 1, salvo `seat`) muda. */
export interface Cheat {
  seat?: 0 | 1;
  /** Muda a própria simulação depois do passo; devolve true no quadro em que fez diferença. */
  sim?: (s: Sim, before: Sim) => boolean;
  /** Mexe no que sai pelo fio (null: não manda). */
  wire?: (d: string, lab: { frame: number; note: () => void }) => string | null;
  /** Mexe na sessão dele, já criada. */
  session?: (net: NetSession, note: () => void) => void;
  /** Roda a cada quadro de tela dele. */
  tick?: (m: OnlineMatch, net: NetSession, s: Sim, note: () => void) => void;
  /** Velocidade do relógio do jogo dele (câmera lenta: 0,5). */
  clock?: number;
}
export interface Outcome {
  started: [boolean, boolean];
  guards: [MatchGuard | null, MatchGuard | null];
  matches: [OnlineMatch, OnlineMatch];
  starts: [StartedMatch | null, StartedMatch | null];
  sims: [Sim | null, Sim | null];
  /** Quadro em que a trapaça fez diferença pela primeira vez (-1: nunca). */
  cheatAt: number;
  /** Quadro do aparelho honesto quando a partida foi anulada (-1: não foi). */
  voidAt: number;
  frames: number;
}

/** Com 16 de vida a luta de brinquedo dura ~40 s, como um Versus curto. */
const HP = 16;
const copy = (s: Sim): Sim => ({ ...s, x: [...s.x], hp: [...s.hp], cool: [...s.cool], rng: Object.assign(new SeededRng(1), { state: s.rng.state }) });
const newSim = (seed: number): Sim => ({ f: 0, x: [0, 600], hp: [HP, HP], cool: [0, 0], rng: new SeededRng(seed), won: -1, wonAt: -1 });
function stepSim(s: Sim, inp: NetIntent[]): void {
  s.f++;
  const r = s.rng.next();
  for (const i of [0, 1] as const) {
    s.x[i] = Math.max(0, Math.min(600, s.x[i] + inp[i].move * (inp[i].sprint ? 6 : 4) + (r - 0.5)));
    s.cool[i] = Math.max(0, s.cool[i] - 1);
    if (inp[i].attack && s.cool[i] === 0) {
      s.cool[i] = 30;
      if (Math.abs(s.x[0] - s.x[1]) < 60 && !inp[1 - i].guard && s.won < 0 && --s.hp[1 - i] === 0) (s.won = i), (s.wonAt = s.f);
    }
  }
}
const hashSim = (s: Sim) => hashValues([...s.x, ...s.hp, ...s.cool, s.rng.state, s.won]);

/** Joga parecido com uma pessoa: vai atrás do outro e aperta os botões de vez em quando. */
function human(seat: 0 | 1, seed: number, sim: () => Sim): () => NetIntent {
  const r = new SeededRng(seed * 2 + seat);
  let until = 0;
  let cur = emptyIntentPure();
  return () => {
    const s = sim();
    if (s.f >= until) {
      until = s.f + r.between(8, 40);
      const to = Math.sign(s.x[1 - seat] - s.x[seat]);
      cur = { ...emptyIntentPure(), move: r.next() < 0.7 ? to : -to, guard: r.next() < 0.1, sprint: r.next() < 0.3 };
    }
    return { ...cur, attack: r.next() < 0.05 };
  };
}
const flush = () => new Promise<void>((r) => setImmediate(r));

/** Uma partida inteira. Precisa de `vi.useFakeTimers` com performance e timers de mentira (ver anticheat.test.ts). */
export async function play(o: Lab): Promise<Outcome> {
  const net: Net = { lag: 30, jit: 5, loss: 0, ...o.net };
  const rnd = new SeededRng((o.seed ?? 1) * 7919);
  const bad = o.cheat?.seat ?? 1;
  const subs: Array<Array<(d: string) => void>> = [[], []];
  const closers: Array<Array<() => void>> = [[], []];
  let open = true;
  const ctrlAt = [0, 0];
  let cheatAt = -1;
  const note = () => cheatAt < 0 && (cheatAt = nets[1 - bad]?.lock.frame ?? 0);
  const link = (me: 0 | 1): Link => {
    const out = (d: string, ctrl: boolean) => {
      const w = me === bad && o.cheat?.wire ? o.cheat.wire(d, { frame: nets[me]?.lock.frame ?? -1, note }) : d;
      if (w === null || !open || (!ctrl && rnd.next() < net.loss)) return;
      let at = performance.now() + net.lag + (rnd.next() * 2 - 1) * net.jit + (ctrl && rnd.next() < net.loss ? net.lag * 2 + 20 : 0);
      if (ctrl) at = ctrlAt[me] = Math.max(ctrlAt[me], at);
      setTimeout(() => open && subs[1 - me].forEach((s) => s(w)), Math.max(0, at - performance.now()));
    };
    return {
      send: (d) => out(d, false),
      sendCtrl: (d) => out(d, true),
      onMessage: (cb) => subs[me].push(cb),
      onClose: (cb) => closers[me].push(cb),
      close: () => open && ((open = false), closers.forEach((c) => c.forEach((f) => f()))),
    };
  };
  const nets: Array<NetSession | null> = [null, null];
  const sims: Array<Sim | null> = [null, null];
  const starts: Array<StartedMatch | null> = [null, null];
  const steps: Array<((dt: number) => void) | null> = [null, null];
  let voidAt = -1;
  let voidT = 0;
  const ms = ([0, 1] as const).map((seat) => {
    const m = new OnlineMatch(link(seat), seat, seat ? 'Bia' : 'Ana');
    m.onStart((st) => {
      starts[seat] = st;
      const ses = new NetSession(st, m.transport());
      ses.guard = m.guard ?? undefined;
      ses.peerAway = () => m.peerAway;
      ses.rtt = () => m.rttNow;
      const sim = (sims[seat] = newSim(st.seed));
      nets[seat] = ses;
      if (seat !== bad || !o.cheat) m.guard?.onVoid(() => voidAt < 0 && (voidAt = ses.lock.frame));
      const cheat = seat === bad ? o.cheat : undefined;
      cheat?.session?.(ses, note);
      const scene = {
        sys: {
          step: () => {
            const before = copy(sim);
            const was = sim.won;
            stepSim(sim, ses.inputs);
            if (cheat?.sim?.(sim, before)) note();
            // Depois do fim, um dos dois abre o REPLAY: a cena dele muda, e isso não pode virar prova.
            if (o.replayAfterEnd && seat === 0 && sim.won >= 0 && sim.f > sim.wonAt + 75) sim.x[0] = 77;
            if (was < 0 && sim.won >= 0) m.guard?.result(ses.lock.frame, sim.won, hashSim(sim));
          },
        },
        time: { now: 0 },
        tweens: { getDelta: () => 0 },
        events: { once: () => undefined },
      };
      ses.attach(scene as never, human(seat, o.seed ?? 1, () => sim), () => ({ hash: hashSim(sim) }));
      steps[seat] = (dt) => {
        (scene.sys.step as unknown as (t: number, d: number) => void)(0, dt * (cheat?.clock ?? 1));
        cheat?.tick?.(m, ses, sim, note);
      };
    });
    return m;
  }) as [OnlineMatch, OnlineMatch];
  const devs = [0, 1].map((i) => ({ tick: 1000 / 60, ...o.devs?.[i] })) as [Device, Device];
  const next = [0, 7];
  const last = [0, 0];
  const t0 = performance.now();
  const away = [false, false];
  let begun = false;
  const end = (o.secs ?? 60) * 1000;
  for (let t = 0; t < end; t += 4) {
    vi.advanceTimersByTime(4);
    if (t % 100 === 0) await flush();
    if (!begun && t >= 800) (begun = true), ms[0].start(1, delayFor(net.lag * 2, net.jit * 2));
    for (const i of [0, 1] as const) {
      const now = performance.now() - t0;
      if (now < next[i]) continue;
      const d = devs[i];
      const hid = d.hidden?.find(([a, n]) => now >= a && now < a + n);
      if (!!hid !== away[i]) ms[i].away((away[i] = !!hid), 'tab');
      // Aba escondida: o navegador roda no máximo 1 quadro por segundo. Engasgo: um quadro comprido.
      const hit = d.hitch?.find(([a]) => now >= a && now < a + d.tick * 2);
      next[i] = now + (hid ? 1000 : hit ? hit[1] : d.tick);
      // O Phaser limita o passo do relógio depois de uma parada.
      steps[i]?.(Math.min(now - last[i], 200));
      last[i] = now;
    }
    const both = sims.every((s) => s && s.won >= 0 && s.f > s.wonAt + 150);
    if (voidAt >= 0 && !voidT) voidT = t;
    // Anulada: o jogo ainda mostra o aviso por alguns segundos (é quando o último selo chega).
    if (both || (voidT && t > voidT + 1500) || ms.some((m) => m.peerLeft)) break;
  }
  await flush();
  vi.advanceTimersByTime(600);
  await flush();
  await new Promise<void>((r) => setImmediate(() => setImmediate(r)));
  const honest = nets[1 - bad];
  ms.forEach((m) => m.leave());
  return { started: [!!starts[0], !!starts[1]], guards: [ms[0].guard, ms[1].guard], matches: ms, starts: [starts[0], starts[1]], sims: [sims[0], sims[1]], cheatAt, voidAt, frames: honest?.lock.frame ?? 0 };
}
