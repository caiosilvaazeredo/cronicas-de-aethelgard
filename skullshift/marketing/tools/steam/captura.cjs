// Captura telas limpas do jogo em 3840x2160 (sem HUD) para as artes da Steam.
// Uso: BASE=http://localhost:5175 node steam/captura.cjs [nome...]   (saída em steam/cap/<nome>.png)
const { chromium } = require('playwright');
const fs = require('fs'); const path = require('path');
const OUT = path.join(__dirname, 'cap'); fs.mkdirSync(OUT, { recursive: true });
const BASE = process.env.BASE || 'http://localhost:5174';
// nome: [fase, quadros antes da foto, { heroi: mostra a caveira, x: posição da câmera (fração da fase), boss: espera o chefe }]
const SHOTS = {
  mare: [27, 200, { x: 0.05 }], mare2: [27, 200, { x: 0.45 }],
  forja: [48, 200, { x: 0.08 }], forja2: [48, 200, { x: 0.5 }],
  bosque: [59, 200, { x: 0.1 }], bosque2: [59, 200, { x: 0.55 }],
  ceu: [81, 200, { x: 0.1 }], ceu2: [81, 200, { x: 0.5 }],
  teias: [3, 200, { x: 0.1 }], teias2: [3, 200, { x: 0.5 }],
  pradaria: [33, 200, { x: 0.1 }], pradaria2: [33, 200, { x: 0.5 }],
  vulcao: [46, 200, { x: 0.1 }], asas: [87, 200, { x: 0.3 }],
  aranha: [4, 60, { boss: true }], minotauro: [7, 60, { boss: true }], tubarao: [32, 60, { boss: true }],
};
const only = process.argv.slice(2);
(async () => {
  const b = await chromium.launch();
  for (const [name, [lv, skip, o]] of Object.entries(SHOTS)) {
    if (only.length && !only.includes(name)) continue;
    const c = await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 3 });
    const p = await c.newPage();
    p.on('pageerror', (e) => console.log(name, 'PAGEERR', e.message));
    await p.goto(BASE + '/?lang=pt-BR');
    await p.waitForFunction(() => window.__skullshift?.scene.isActive('menu'), null, { timeout: 90000 });
    await p.evaluate(async () => { (await import('/src/game/progress.ts')).setFreePlay(true); (await import('/src/game/music.ts')).stopMusic?.(); });
    await p.clock.install(); await p.clock.pauseAt(new Date(Date.now() + 500));
    await p.evaluate(([lv]) => { const g = window.__skullshift; g.scene.getScenes(false).forEach((s) => s.scene.key !== 'game' && s.scene.isActive() && s.scene.stop()); g.scene.start('game', { mode: 'story', devices: ['kb-full'], level: lv }); }, [lv]);
    for (let i = 0; i < skip; i++) await p.clock.runFor(16);
    if (o.boss) {
      // anda até o chefe acordar, limpando o caminho
      await p.keyboard.down('d');
      for (let i = 0; i < 1500; i++) {
        const f = await p.evaluate(() => { const s = window.__skullshift.scene.getScene('game'); const pl = s.players[0]; pl.protect(300); for (const e of s.enemies) if (e.f.alive && e.f.team !== pl.team) e.f.kill('hit', 1); const g = (x) => s.level.groundY(x); return { f: !!(s.boss && s.bossStarted && s.boss.fighting), gap: g(pl.x + 70) == null, on: pl.onGround }; });
        if (f.f) break;
        if (f.gap && f.on) { await p.keyboard.down('w'); await p.clock.runFor(16); await p.keyboard.up('w'); }
        await p.clock.runFor(16);
      }
      await p.keyboard.up('d');
      for (let i = 0; i < 90; i++) await p.clock.runFor(16);
    }
    await p.evaluate(([o]) => {
      const g = window.__skullshift; const s = g.scene.getScene('game');
      for (const k of ['ui', 'touch']) if (g.scene.isActive(k)) g.scene.stop(k);
      const pl = s.players[0];
      if (!o.boss) {
        // esconde a caveira e o rótulo dela; a câmera para onde pedirem
        pl.sprite?.setVisible(false); pl.label?.setVisible?.(false);
        for (const ch of s.children.list) if (ch.type === 'Text' && /^P\d/.test(ch.text || '')) ch.setVisible(false);
        const cam = s.cameras.main; cam.stopFollow(); cam.scrollX = Math.max(0, s.level.width * o.x - cam.width / 2);
      }
      for (const ch of s.children.list) if (ch.type === 'Text' && ch.scrollFactorX === 0) ch.setVisible(false);
    }, [o]);
    for (let i = 0; i < 6; i++) await p.clock.runFor(16);
    await p.screenshot({ path: path.join(OUT, name + '.png') });
    console.log(name, 'ok');
    await c.close();
  }
  await b.close();
})();
