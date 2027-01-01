// A roupa de Caça-Falhas em cada lugar em que o Ossian aparece (capturas em validacao/bounty/roupa/), ligada à força:
// SO=1: só o diálogo. Aqui se vê o desenho; o prêmio se testa em e2e.cjs.   BASE=http://localhost:5381 node scripts/bounty/roupa.cjs
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const BASE = process.env.BASE || 'http://localhost:5381';
const OUT = path.join(__dirname, '..', '..', 'validacao', 'bounty', 'roupa', '/');
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch();
  const errs = [];
  for (const [nome, viewport] of [['d', { width: 1280, height: 720 }], ['p', { width: 420, height: 860 }]]) {
    const ctx = await b.newContext({ locale: 'pt-BR', viewport, serviceWorkers: 'block' });
    await ctx.route((u) => u.hostname !== 'localhost', (r) => r.abort());
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(`${BASE}/?lang=pt-BR`);
    await p.waitForFunction(() => window.__skullshift?.scene.isActive('menu'), null, { timeout: 180000 });
    await p.evaluate(async () => {
      (await import('/src/game/ossianskin.ts')).setSkin(true);
      const P = await import('/src/game/progress.ts');
      P.newSlot?.(1, 'normal');
      P.setFreePlay?.(true);
      window.__L = (await import('/src/game/level.ts')).LEVELS;
      window.__go = (k, d) => { const g = window.__skullshift; const s = g.scene.getScenes(true).find((x) => !['ui', 'fade'].includes(x.sys.settings.key)); s.scene.start(k, d); };
    });
    const snap = async (n) => { await p.screenshot({ path: `${OUT}${nome}-${n}.png` }); };
    const go = async (key, data, n, wait = 2500) => {
      await p.evaluate(([k, d]) => window.__go(k, d), [key, data]);
      await p.waitForFunction((k) => window.__skullshift.scene.isActive(k), key, { timeout: 60000 }).catch(() => console.log('não abriu', key));
      await p.waitForTimeout(wait);
      if (n) await snap(n);
    };
    await p.waitForTimeout(800);
    await snap('menu');
    const ids = await p.evaluate(() => window.__L.map((l) => [l.id, !!l.shmup]));
    const voo = ids.findIndex((x) => x[1]);
    if (nome === 'd' && !process.env.SO) {
      for (const i of [0, 1, 4, 8]) await go('game', { mode: 'story', devices: ['kb-left'], level: i }, `fase-${ids[i][0]}`, 3500);
      // Poses: correr, atacar, defender, agachar, transformar.
      await go('game', { mode: 'story', devices: ['kb-left'], level: 0 }, null, 3500);
      for (const [k, n] of [['d', 'correr'], ['f', 'atacar'], ['q', 'defender'], ['s', 'agachar']]) {
        await p.keyboard.down(k); await p.waitForTimeout(k === 'f' ? 130 : 450); await snap(`pose-${n}`); await p.keyboard.up(k); await p.waitForTimeout(400);
      }
      await p.evaluate(() => window.__skullshift.scene.getScene('game').players[0].applyChar('gnoll'));
      await p.waitForTimeout(900);
      await snap('transformado');
      await go('game', { mode: 'versus', devices: ['kb-left', 'kb-right'], level: undefined }, 'versus', 4500);
    }
    if (!process.env.SO) {
    await go('game', { mode: 'story', devices: ['kb-left'], level: voo }, 'voo', 4500);
    await go('map', { devices: ['kb-left'], level: 1 }, 'mapa');
    await go('world', { devices: ['kb-left'] }, 'mundo');
    await go('village', {}, 'vila');
    await go('slots', {}, 'saves');
    await go('howto', {}, 'como-jogar');
    }
    // Uma conversa em que o Ossian fala (o retrato dele entra na primeira fala).
    const cap = await p.evaluate(async () => { const { chapterFor } = await import('/src/data/lore.ts'); return window.__L.findIndex((_, i) => chapterFor(i)?.lines?.some((l) => l.who === 'skull')); });
    await go('vn', { level: cap, devices: ['kb-left'] }, null, 2500);
    for (let i = 0; i < 12 && !(await p.evaluate(() => Object.values(window.__skullshift.scene.getScene('vn').slots).some((s) => s.who === 'skull'))); i++) { await p.keyboard.press('Enter'); await p.waitForTimeout(500); }
    await p.waitForTimeout(900);
    await snap('dialogo');
    await ctx.close();
  }
  console.log('erros:', errs.length, errs.slice(0, 5).join(' | '));
  await b.close();
})();
