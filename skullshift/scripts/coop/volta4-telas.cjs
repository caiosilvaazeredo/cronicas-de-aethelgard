// Volta 4: tela da dupla e mapa do coop em pé (720×1280), pelo menu (teclado) e também com toque (hasTouch).
const { chromium } = require('playwright');
const L = require('./lib.cjs');
(async () => {
  for (const touch of [false, true]) {
    const b = await chromium.launch();
    const ctx = await b.newContext({ viewport: { width: 720, height: 1280 }, locale: 'pt-BR', hasTouch: touch, isMobile: touch });
    const p = await ctx.newPage();
    const errs = [];
    p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(L.BASE || process.env.BASE);
    await p.waitForFunction(() => window.__skullshift?.scene.isActive('menu'), null, { timeout: 180000 });
    await p.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.includes('coop')) localStorage.removeItem(k); localStorage.setItem('skullshift.coop.v1', JSON.stringify({ v: 1, done: ['coop_1', 'coop_2'], diff: 'normal', seenIntro: true })); });
    const tag = touch ? 'em-pe-toque' : 'em-pe';
    await p.keyboard.press('Enter'); await L.sleep(900);
    await p.evaluate(() => window.__skullshift.scene.getScene('menu').start(2));
    for (let i = 0; i < 30; i++) { const a = await L.active(p); if (a.includes('coop:team')) break; await p.keyboard.press('Enter'); await L.sleep(450); }
    await L.sleep(800);
    const team = await L.active(p);
    await p.screenshot({ path: L.OUT + `volta4/${tag}-dupla.png` });
    await p.evaluate(() => window.__skullshift.scene.getScene('coop').confirmTeam());
    await L.sleep(1500);
    const map = await L.active(p);
    await p.screenshot({ path: L.OUT + `volta4/${tag}-mapa.png` });
    console.log(tag, JSON.stringify({ team, map, errs }));
    await b.close();
  }
})();
