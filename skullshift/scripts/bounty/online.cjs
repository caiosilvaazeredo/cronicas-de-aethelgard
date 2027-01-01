// Prova de que a roupa não entra na simulação: a MESMA partida online em duas abas (rede local do navegador, sem
// Firebase), a aba 0 com a roupa e a aba 1 sem. Os resumos têm de bater em todos os quadros comparados.
//   BASE=http://localhost:5381 node scripts/bounty/online.cjs [quadros=900] [versus|coop]
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const BASE = process.env.BASE || 'http://localhost:5381';
const FRAMES = +(process.argv[2] || 900);
const OUT = path.join(__dirname, '..', '..', 'validacao', 'bounty', 'roupa', '/');
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch({ args: ['--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
  let bad = 0;
  for (const mode of process.argv[3] ? [process.argv[3]] : ['versus', 'coop']) {
    const ctx = await b.newContext({ serviceWorkers: 'block', viewport: { width: 1280, height: 720 } });
    await ctx.route((u) => u.hostname !== 'localhost', (r) => r.abort());
    const pages = [await ctx.newPage(), await ctx.newPage()];
    const errs = [];
    pages.forEach((p) => p.on('pageerror', (e) => errs.push(e.message)));
    await Promise.all(pages.map((p) => p.goto(`${BASE}/?lang=pt-BR`)));
    await Promise.all(pages.map((p) => p.waitForFunction(() => window.__skullshift?.scene.isActive('menu'), null, { timeout: 240000 })));
    const room = `roupa-${mode}-${Date.now()}`;
    await Promise.all(pages.map((p, seat) => p.evaluate(async ({ seat, room, mode }) => {
      const S = await import('/src/game/ossianskin.ts');
      S.setSkin(seat === 0);
      // Quantos quadros saíram de fato vestidos nesta aba (sem isto a prova poderia estar comparando nada).
      window.__vestidos = 0;
      window.__skullshift.events.on('postrender', () => {
        const g = window.__skullshift.scene.getScene('game');
        if (g?.players?.some((f) => f.sprite?.__caca && S.dressedFrame(f.sprite))) window.__vestidos++;
      });
      const m = await import('/src/net/devtools.ts');
      await m.startLocalMatch({ seat, room, seed: 777, bot: true, delay: 4, pacing: true, ...(mode === 'coop' ? { mode: 'coop' } : {}) });
    }, { seat, room, mode })));
    const until = (n, ms) => Promise.all(pages.map((p) => p.waitForFunction((k) => (window.__netlog?.frame ?? 0) >= k, n, { timeout: ms }).catch(() => undefined)));
    await until(200, 120000);
    await pages[0].screenshot({ path: `${OUT}online-${mode}-com.png` });
    await pages[1].screenshot({ path: `${OUT}online-${mode}-sem.png` });
    await until(FRAMES, 150000);
    const [a, c] = await Promise.all(pages.map((p) => p.evaluate(() => ({ log: window.__netlog ?? null, vestidos: window.__vestidos }))));
    if (!a.log || !c.log) { bad++; console.log(`FALHA ${mode}: não começou`, errs.slice(0, 3)); await ctx.close(); continue; }
    const fr = Object.keys(a.log.sums).filter((f) => f in c.log.sums);
    const diff = fr.filter((f) => a.log.sums[f] !== c.log.sums[f]);
    const dressed = mode === 'versus' ? a.vestidos > 0 : a.vestidos === 0;
    const ok = fr.length >= FRAMES / 30 - 2 && !diff.length && !errs.length && dressed && c.vestidos === 0;
    if (!ok) bad++;
    console.log(`${ok ? 'OK   ' : 'FALHA'} ${mode}: ${a.log.frame}/${c.log.frame} quadros, ${fr.length} resumos comparados, ${diff.length} diferentes; desenhos vestidos: ${a.vestidos} com, ${c.vestidos} sem${errs.length ? `; erros ${errs.slice(0, 2)}` : ''}`);
    await ctx.close();
  }
  await b.close();
  console.log(bad ? 'FALHOU' : 'PASSOU');
  process.exit(bad ? 1 : 0);
})();
