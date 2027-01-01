import type Phaser from 'phaser';
import { MatchGuard, rulesHash } from './anticheat';
import { expandRuns, unpackEvidence, type MatchEvidence } from './evidence';
import { review, type Replay, type Review } from './review';
import { NetSession } from './session';
import { GAME_BUILD } from './version';
import type { CoopLevelId } from '../data/coop';
import type { CoopDifficulty } from '../game/coop';

/**
 * Refaz uma partida online a partir da prova, na cena de verdade e sem ninguém jogando: a mesma NetSession, com os
 * comandos lidos da prova em vez da rede. Roda depressa e sem tela (scripts/online/rever-prova.cjs abre um navegador
 * invisível). Ferramenta de quem faz o jogo: nenhuma tela do jogo importa este arquivo.
 */
export async function replayEvidence(game: Phaser.Game, ev: MatchEvidence): Promise<{ replay: Replay; sig?: number }> {
  const { LEVELS } = await import('../game/level');
  const { coopIndex } = await import('../game/coopslot');
  const { levelSig } = await import('./online');
  const level = ev.mode === 'coop' ? coopIndex(ev.level as CoopLevelId) : LEVELS.findIndex((l) => l.id === ev.level);
  if (level < 0) throw new Error(`fase desconhecida: ${ev.level}`);
  const coop = ev.mode === 'coop' ? { level: ev.level as CoopLevelId, diff: (ev.setup.diff ?? 'normal') as CoopDifficulty } : undefined;
  const sig = levelSig(coop ? { level: -1, mode: 'coop', coop } : { level });
  const net = new NetSession({ seat: ev.me, seed: ev.seed, level, loadouts: ev.setup.loadouts, delay: ev.setup.delay, mode: ev.mode }, { send: () => undefined, onMessage: () => undefined });
  const [a, b] = ev.inputs.map(expandRuns);
  const lock = net.lock;
  lock.canPush = () => false;
  lock.canAdvance = () => lock.frame < a.length;
  lock.advance = () => {
    const f = lock.frame++;
    return [a[f], b[f]];
  };
  lock.flush = () => undefined;
  net.keepAll = true;
  const guard = (net.guard = new MatchGuard({ seat: ev.me, build: GAME_BUILD, proto: ev.proto, mode: ev.mode, level: ev.level, seed: ev.seed, setup: ev.setup }));
  const data = { mode: ev.mode, devices: ['kb-full', 'kb-full'], level, net, loadouts: ev.setup.loadouts, ...(coop ? { coop: { ...coop, seed: ev.seed, save: false } } : {}) };
  game.scene.getScenes(true)[0].scene.start('loading', { next: 'game', data });
  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
  // A carga usa o relógio normal; com a partida andando, o relógio passa a ser este laço.
  const t0 = Date.now();
  while (lock.frame < 1) {
    if (Date.now() - t0 > 120000) throw new Error('a fase não abriu');
    await wait(50);
  }
  const loop = game.loop;
  loop.stop();
  let t = loop.time;
  let stuck = 0;
  while (lock.frame < a.length && stuck < 600) {
    const was = lock.frame;
    for (let i = 0; i < 20; i++) game.headlessStep((t += 1000 / 7.5), 1000 / 7.5);
    stuck = lock.frame === was ? stuck + 1 : 0;
    await wait(stuck ? 20 : 0);
  }
  const r = guard.evidence().result;
  return { replay: { sums: { ...net.sums }, frames: lock.frame, ...(r ? { result: { f: r.f, w: r.w } } : {}) }, sig };
}

/** O script chama isto: prova (e a do outro lado, se houver) em texto → veredito. */
export async function reviewText(game: Phaser.Game, text: string, o: { other?: string; registered?: [string, string] } = {}): Promise<Review & { frames: number }> {
  const ev = unpackEvidence(text);
  if (!ev) return { verdict: 'inconclusivo', why: ['o arquivo não é uma prova válida'], signedTo: -1, frames: 0 };
  const other = o.other ? (unpackEvidence(o.other) ?? undefined) : undefined;
  let done: Awaited<ReturnType<typeof replayEvidence>>;
  try {
    done = await replayEvidence(game, ev);
  } catch (e) {
    return { verdict: 'inconclusivo', why: [`não deu para refazer: ${e instanceof Error ? e.message : String(e)}`], signedTo: -1, frames: 0 };
  }
  const r = await review({ ev, replay: done.replay, here: { build: GAME_BUILD, rules: rulesHash(), sig: done.sig }, registered: o.registered, other });
  return { ...r, frames: done.replay.frames };
}
