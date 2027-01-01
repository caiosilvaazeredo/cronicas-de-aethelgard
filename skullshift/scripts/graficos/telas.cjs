// Fotos da tela de CONFIGURAÇÕES em cada categoria e aparelho. Uso: BASE=http://localhost:5351 node scripts/graficos/telas.cjs <pasta>
// PONTE=1 finge ser a versão de computador (janela, monitores) para ver as opções só dela.
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = process.argv[2] || 'validacao/graficos';
const so = process.argv[3]?.split(',');
const AP = {
  pc: { viewport: { width: 1280, height: 720 } },
  pe: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true },
  peq: { viewport: { width: 360, height: 640 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true },
  deitado: { viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true },
};
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch();
  for (const [nome, o] of Object.entries(AP)) {
    if (so && !so.includes(nome)) continue;
    const ctx = await b.newContext({ ...o, locale: 'pt-BR' });
    if (process.env.PONTE) await ctx.addInitScript(() => { const st = { mode: 0, frameless: false, vsync: true, monitors: [{ w: 1920, h: 1080, hz: 60 }, { w: 2560, h: 1440, hz: 144 }] }; window.__pedidos = []; window.skullshiftSteam = { setWindow: (w) => window.__pedidos.push(w), windowState: () => st, relaunch: () => window.__pedidos.push('reabrir') }; });
    const p = await ctx.newPage();
    const errs = [];
    p.on('pageerror', (e) => errs.push(e.message));
    await p.goto((process.env.BASE || 'http://localhost:5351') + '/?lang=' + (process.env.LANG2 || 'pt-BR'));
    await p.waitForFunction(() => window.__skullshift?.scene.isActive('menu'), null, { timeout: 180000 });
    await p.evaluate(() => { const g = window.__skullshift; g.scene.getScene('menu').scene.start('settings', { from: 'title' }); });
    await p.waitForFunction(() => window.__skullshift.scene.isActive('settings'), null, { timeout: 30000 });
    await p.waitForTimeout(900);
    const n = await p.evaluate(() => window.__skullshift.scene.getScene('settings').tabs.length);
    for (let i = 0; i < n; i++) {
      await p.evaluate((k) => window.__skullshift.scene.getScene('settings').setTab(k), i);
      await p.waitForTimeout(250);
      await p.screenshot({ path: `${OUT}/${nome}-${i}.png` });
    }
    console.log(nome, 'erros', JSON.stringify(errs.slice(0, 3)));
    await ctx.close();
  }
  await b.close();
})();
