/**
 * Teste de ponta a ponta do online: duas abas jogam a MESMA partida de Versus pela rede local
 * (BroadcastChannel, sem Firebase), com comandos programados. Uma aba é deitada e rápida; a outra
 * é em pé (outro tamanho de tela) e com o processador 4× mais lento (outros tempos de quadro).
 * As duas têm que chegar ao mesmo estado, quadro a quadro.
 *
 * Uso (com o servidor de desenvolvimento rodando: npx vite --port 5173):
 *   node tests/e2e/online-determinism.cjs [segundos=45] [fase]
 */
const { chromium } = require('playwright');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const URL = process.env.URL || 'http://localhost:5173/?lang=pt-BR';
const SECS = +(process.argv[2] || 45);
const LEVEL = process.argv[3];
/** GRAFICOS=1: uma aba em BAIXA com limite de 30 quadros, a outra em ULTRA (a qualidade não pode mudar a partida).
 * A escala fica em 50% nas duas: sem placa de vídeo, a tela grande deixaria 3 quadros por segundo e pouca partida para comparar. */
const GRAFICOS = process.env.GRAFICOS ? [[0, 1], [3, 0]] : undefined;
/** MODO=coop: a mesma prova numa fase do coop. */
/** DEBUG=1: compara o resumo a cada quadro e mostra os comandos aplicados perto da divergência. */
const DEBUG = process.env.DEBUG ? 1 : undefined;

(async () => {
  // As duas abas ficam no mesmo navegador (BroadcastChannel); sem isto a aba de trás congelaria.
  const b = await chromium.launch({ args: ['--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
  const ctx = await b.newContext();
  const pages = [await ctx.newPage(), await ctx.newPage()];
  await pages[0].setViewportSize({ width: 1280, height: 720 });
  await pages[1].setViewportSize({ width: 420, height: 860 });
  const errs = [];
  pages.forEach((p, i) => p.on('pageerror', (e) => errs.push(`[${i}] ${e.message}`)));
  await Promise.all(pages.map((p) => p.goto(URL)));
  await Promise.all(pages.map((p) => p.waitForFunction(() => window.__skullshift?.scene.isActive('menu'), null, { timeout: 240000 })));
  const cdp = await ctx.newCDPSession(pages[1]);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: +(process.env.THROTTLE || 4) });
  const room = 'e2e-' + Date.now();
  await Promise.all(
    pages.map((p, seat) =>
      p.evaluate(
        async ({ seat, room, level, process_debug, process_delay, process_pacing, grafico, modo }) => {
          if (grafico) {
            const q = await import('/src/game/quality.ts');
            (await import('/src/game/settings.ts')).setSettings({ ...q.presetValues(grafico[0]), fpsCap: grafico[1], renderScale: 0, hires: false });
          }
          const m = await import('/src/net/devtools.ts');
          await m.startLocalMatch({ mode: modo, seat, room, seed: 12345, level: level === undefined ? undefined : +level, bot: true, debugEvery: process_debug, delay: +(process_delay || 4), pacing: process_pacing });
        },
        { seat, room, level: LEVEL, process_debug: DEBUG, process_delay: process.env.DELAY, process_pacing: process.env.PACING !== '0', grafico: GRAFICOS?.[seat], modo: process.env.MODO },
      ),
    ),
  );
  await sleep(SECS * 1000);
  const logs = await Promise.all(pages.map((p) => p.evaluate(() => window.__netlog ?? null)));
  if (!logs[0] || !logs[1]) {
    console.log('FALHOU: a partida online não começou', JSON.stringify(errs.slice(0, 5)));
    process.exit(1);
  }
  const [a, b2] = logs;
  const frames = Object.keys(a.sums).filter((f) => f in b2.sums).map(Number).sort((x, y) => x - y);
  const diff = frames.filter((f) => a.sums[f] !== b2.sums[f]);
  console.log(`quadros simulados: ${a.frame} / ${b2.frame}; resumos comparados: ${frames.length}; diferentes: ${diff.length}`);
  if (diff.length) {
    const f = diff[0];
    console.log('primeira divergência no quadro', f);
    console.log(' aba 0:', JSON.stringify(a.detail[f]));
    console.log(' aba 1:', JSON.stringify(b2.detail[f]));
    if (DEBUG) {
      const prev = frames.filter((x) => x < f).pop();
      console.log(' último igual:', prev, JSON.stringify(a.detail[prev]));
      const ins = [];
      for (let k = Math.max(0, f - 6); k <= f; k++) ins.push(k + ':' + JSON.stringify(a.applied[k]) + '/' + JSON.stringify(b2.applied[k]));
      console.log(' comandos:', ins.join(' '));
    }
  }
  console.log('avisos de divergência:', JSON.stringify(a.desync), JSON.stringify(b2.desync));
  console.log('eventos do caos vistos:', JSON.stringify(a.events));
  console.log('travadas (esperando o outro) / ritmo:', JSON.stringify(a.stats), JSON.stringify(b2.stats));
  console.log('erros:', JSON.stringify(errs.slice(0, 5)));
  // Um resumo a cada 30 quadros: todos os quadros simulados pelos dois têm que ter sido comparados.
  const ok = frames.length >= Math.floor(Math.min(a.frame, b2.frame) / 30) - 2 && diff.length === 0 && errs.length === 0 && a.frame > SECS * 5;
  console.log(ok ? 'PASSOU' : 'FALHOU');
  await b.close();
  process.exit(ok ? 0 : 1);
})();
