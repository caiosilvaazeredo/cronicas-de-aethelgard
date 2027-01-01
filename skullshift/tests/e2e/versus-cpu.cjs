/**
 * Versus CPU × CPU com semente (MP R3, V8 / MVP3-01): mede o equilíbrio das partidas sem ninguém no controle.
 * Para cada fase e semente, liga o sorteio com semente (net/random useSeed), começa um Versus com os dois lados
 * na CPU e simula o jogo em passos fixos de 1/60 s, SEM desenhar (game.loop dorme e o teste chama
 * game.scene.update), o que torna a partida repetível e bem mais rápida que o tempo real.
 *
 * As fases são índices de LEVELS e precisam existir no Versus (versusLevels): a 2 é de chave e não é oferecida a ninguém.
 *
 * Mede: vencedor, duração (s de jogo), mortes, mortes "do caos" (morte com um evento do caos ativo ou com um osso
 * caindo a menos de 1 s), trocas da vez feitas pela CPU (window.__versusLog, só no DEV).
 * Metas do MVP3-01: P1 vence 45–55%, rodadas de 45–120 s, ≤ 15% das mortes no caos; NORMAL: a CPU retoma a vez
 * em ≥ 1 de cada 3 passagens. Repetibilidade (V8): a 1ª semente de cada fase roda duas vezes e tem que dar o
 * mesmo vencedor e a mesma duração.
 *
 * Uso (jogo rodando): node tests/e2e/versus-cpu.cjs [--base http://localhost:5173] [--seeds 20] [--levels 0,1,12]
 *                     [--skill normal] [--max 240]   (max: segundos de jogo por partida antes de desistir)
 */
const { chromium } = require('playwright');
const arg = (k, d) => {
  const i = process.argv.indexOf('--' + k);
  return i < 0 ? d : process.argv[i + 1] ?? d;
};
const BASE = arg('base', process.env.URL || 'http://localhost:5173');
const SEEDS = +arg('seeds', 20);
const LEVELS = arg('levels', '0,1,12').split(',').map(Number);
const SKILL = arg('skill', 'normal');
const MAX_S = +arg('max', 240);

async function play(page, level, seed) {
  return page.evaluate(
    async ({ level, seed, skill, maxS }) => {
      const g = window.__skullshift;
      const rnd = await import('/src/net/random.ts');
      const cpu = await import('/src/game/cpu.ts');
      if (!(await import('/src/game/level.ts')).versusLevels().includes(level)) return { err: `a fase ${level} não existe no Versus` };
      cpu.setCpuSkill(skill);
      // A fase fica num arquivo à parte (gamechunk): baixa antes de parar o laço do jogo.
      await (await import('/src/game/gamechunk.ts')).prefetchGame(g);
      for (const k of ['game', 'ui', 'loading']) if (g.scene.isActive(k)) g.scene.stop(k);
      window.__versusLog = { frames: 0, takes: [], deaths: [] };
      rnd.useSeed(seed);
      g.loop.sleep();
      // O gerenciador de tweens do Phaser mede o tempo com Date.now: no passo fixo, o relógio é o do teste.
      const realNow = (window.__vcRealNow ??= Date.now);
      const DT = 1000 / 60;
      const realSetTimeout = (window.__vcRealST ??= window.setTimeout);
      const timers = [];
      const Phaser_LOADING = 3;
      let t = (window.__vcT ??= 100000);
      const step = (n) => {
        for (let k = 0; k < n; k++) {
          t += DT;
          g.scene.update(t, DT);
          // Os window.setTimeout do jogo (ex.: a câmera lenta do sentido aranha) correm no relógio do teste.
          for (let j = 0; j < timers.length; j++) if (timers[j].at <= t) timers.splice(j--, 1)[0].fn();
        }
        window.__vcT = t;
      };
      Date.now = () => t;
      const active = g.scene.getScenes(true).map((s) => s.sys.settings.key);
      for (const k of active) if (k !== 'game') g.scene.stop(k);
      g.scene.start('game', { mode: 'versus', devices: ['cpu', 'cpu'], level });
      // Espera a cena do jogo ficar ativa (o carregamento usa os mesmos passos).
      // A cena pode estar carregando imagens (preload): espera em tempo real, com o laço parado.
      // Sem passos a mais enquanto espera: um passo a mais seria um sorteio a mais e a semente deixaria de repetir.
      for (let k = 0; k < 10 && (g.scene.getScene('game')?.sys.settings.status ?? 0) < Phaser_LOADING; k++) step(1);
      for (let k = 0; k < 400 && !(g.scene.isActive('game') && g.scene.getScene('game').players?.length === 2); k++) await new Promise((r) => setTimeout(r, 50));
      const gs = g.scene.getScene('game');
      if (!gs || gs.players?.length !== 2) return { err: 'o jogo não começou' };
      window.setTimeout = (fn, ms = 0, ...a) => (timers.push({ at: t + ms, fn: () => fn(...a) }), -1);
      const t0 = gs.time.now;
      const alive = gs.players.map((p) => p.alive);
      const deaths = [];
      let leadChanges = 0;
      let lastLead = gs.leader;
      let frames = 0;
      const maxF = maxS * 60;
      while (!gs.ended && frames < maxF) {
        step(1);
        frames++;
        if (!g.scene.isActive('game')) break;
        gs.players.forEach((p, i) => {
          if (alive[i] && !p.alive) {
            const c = gs.chaos;
            const bone = (c.hazards ?? []).some((h) => Math.abs(h.x - p.x) < 60);
            deaths.push({ who: i, f: frames, chaos: !!(c.event && c.event !== 'items' && c.event !== 'assist') || bone, ev: c.event ?? null });
          }
          alive[i] = p.alive;
        });
        if (gs.leader !== lastLead) {
          if (gs.leader >= 0) leadChanges++;
          lastLead = gs.leader;
        }
      }
      const winner = gs.ended && gs.winner ? gs.players.indexOf(gs.winner) : -1;
      const out = { level, seed, winner, secs: Math.round((frames / 60) * 10) / 10, clock: Math.round(((gs.time.now - t0) / 1000) * 10) / 10, frames, deaths, leadChanges, takes: window.__versusLog.takes.length, randState: rnd.randState() };
      g.scene.stop('game');
      g.scene.stop('ui');
      rnd.useSeed(null);
      Date.now = realNow;
      window.setTimeout = realSetTimeout;
      g.loop.wake();
      g.scene.start('menu');
      return out;
    },
    { level, seed, skill: SKILL, maxS: MAX_S },
  );
}

(async () => {
  const b = await chromium.launch();
  const page = await b.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message + ' @ ' + (e.stack || '').split('\n').slice(1, 3).join(' | ')));
  await page.goto(BASE.replace(/\/$/, '') + '/?lang=pt-BR');
  await page.waitForFunction(() => window.__skullshift?.scene.isActive('menu'), null, { timeout: 240000 });
  const rows = [];
  const t0 = Date.now();
  let repeatOk = true;
  for (const level of LEVELS) {
    for (let s = 0; s < SEEDS; s++) {
      const seed = 1000 + s * 7919;
      const r = await play(page, level, seed);
      if (r.err) {
        console.log('FALHOU:', r.err, JSON.stringify(errs.slice(0, 3)));
        process.exit(1);
      }
      rows.push(r);
      console.log(`fase ${level} semente ${seed}: vencedor ${r.winner < 0 ? '-' : 'P' + (r.winner + 1)} · ${r.secs}s · mortes ${r.deaths.length} (caos ${r.deaths.filter((d) => d.chaos).length}) · vez trocou ${r.leadChanges} · CPU tomou ${r.takes}`);
      if (s === 0) {
        const r2 = await play(page, level, seed);
        const sig = (x) => JSON.stringify(x.deaths.map((d) => [d.who, d.f]));
        const same = r2.winner === r.winner && r2.frames === r.frames && sig(r2) === sig(r);
        if (!same) repeatOk = false;
        console.log(`  repetição da semente ${seed}: ${same ? 'igual' : 'DIFERENTE'} (${r2.winner}/${r2.secs}s/${r2.frames}q/${sig(r2)}/sorteio ${r2.randState} × ${r.winner}/${r.secs}s/${r.frames}q/${sig(r)}/sorteio ${r.randState})`);
      }
    }
  }
  const done = rows.filter((r) => r.winner >= 0);
  const p1 = done.filter((r) => r.winner === 0).length;
  const secs = done.map((r) => r.secs).sort((a, b) => a - b);
  const inRange = done.filter((r) => r.secs >= 45 && r.secs <= 120).length;
  const allDeaths = rows.flatMap((r) => r.deaths);
  const chaosD = allDeaths.filter((d) => d.chaos).length;
  const passes = rows.reduce((a, r) => a + r.leadChanges, 0);
  const takes = rows.reduce((a, r) => a + r.takes, 0);
  const pct = (a, n) => (n ? Math.round((100 * a) / n) : 0);
  console.log('---');
  console.log(`partidas: ${rows.length} (${done.length} com vencedor, ${rows.length - done.length} sem fim em ${MAX_S}s) · ${Math.round((Date.now() - t0) / 1000)}s de teste`);
  console.log(`P1 venceu: ${p1}/${done.length} = ${pct(p1, done.length)}% (meta 45–55%)`);
  console.log(`duração: mediana ${secs[secs.length >> 1] ?? '-'}s, min ${secs[0] ?? '-'}s, max ${secs[secs.length - 1] ?? '-'}s; em 45–120 s: ${inRange}/${done.length} = ${pct(inRange, done.length)}%`);
  console.log(`mortes: ${allDeaths.length}, no caos: ${chaosD} = ${pct(chaosD, allDeaths.length)}% (meta ≤ 15%)`);
  console.log(`trocas da vez: ${passes}; tomadas pela CPU (registro): ${takes}`);
  console.log(`repetição com a mesma semente: ${repeatOk ? 'igual' : 'DIFERENTE'}`);
  console.log('erros:', JSON.stringify(errs.slice(0, 5)));
  await b.close();
  process.exit(repeatOk && errs.length === 0 && done.length > 0 ? 0 : 1);
})();
