#!/usr/bin/env node
// Uma captura por cenário de cada fase do coop, mais mapa, capítulo e derrota do troll (jogo no ar em --base).
//   node scripts/coop/capturar.cjs --saida <pasta> [--base http://localhost:5174] [--fases coop_1,coop_3]
const path = require('path'); const fs = require('fs');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
process.env.BASE = arg('base', process.env.BASE || 'http://localhost:5174');
const L = require('./lib.cjs');
const OUT = path.resolve(arg('saida', 'validacao/coop/telas')); fs.mkdirSync(OUT, { recursive: true });
const FASES = arg('fases', 'coop_1,coop_2,coop_3,coop_4,coop_boss').split(',');
(async () => {
  const erros = [];
  await Promise.all([FASES.filter((_, i) => i % 2 === 0), FASES.filter((_, i) => i % 2)].map(async (lista, w) => {
    if (!lista.length) return;
    const { b, p, errs } = await L.open();
    const foto = (n) => p.screenshot({ path: path.join(OUT, `${n}.jpg`), type: 'jpeg', quality: 85 });
    if (w === 0) {
      const cena = async (data, n) => { await p.evaluate((d) => { const s = window.__skullshift.scene.getScenes(true)[0]; s.scene.start('coop', d); }, data); await L.sleep(2500); await foto(n); };
      await p.evaluate(async () => (await import('/src/game/coopsave.ts')).saveCoop({ v: 1, done: ['coop_1'], diff: 'normal', seenIntro: true, best: { coop_1: 84.2 }, gifts: { coop_1: [0, 2] } }));
      await cena({ stage: 'map', level: 'coop_1' }, 'mapa');
      await cena({ stage: 'chapter', level: 'coop_3' }, 'capitulo');
    }
    for (const f of lista) {
      await L.startLevel(p, f, 'normal', false);
      const n = await p.evaluate(() => window.__skullshift.scene.getScene('game').level.screenCount);
      for (let i = 0; i < n; i++) {
        // Se a dupla caiu e a fase está recomeçando, espera a cena voltar.
        await p.waitForFunction(() => { const g = window.__skullshift.scene.getScene('game'); return g.sys.isActive() && g.players?.length === 2 && g.players.every((q) => q.body); }, null, { timeout: 60000 });
        if (i) {
          await p.evaluate((i) => {
            const g = window.__skullshift.scene.getScene('game'); g.goScreen(i); g.enemies.forEach((e) => Math.abs(e.f.x - i * 1280 - 640) < 640 && e.f.body?.reset(i * 1280 + 1180, e.f.sprite.y));
            g.players.forEach((q, k) => { const x = g.level.nearestGround(i * 1280 + 120 + k * 70, 1); q.body.reset(x, q.sprite.y + ((g.level.groundY(x) ?? 476) - q.feet)); });
          }, i);
          await L.sleep(2200);
        }
        await foto(`${f}_${i}`);
      }
      if (f === 'coop_boss') {
        await L.sleep(3500); await foto('troll_luta');
        await p.evaluate(() => { const b = window.__skullshift.scene.getScene('game').coop.state.boss; b.hp = 1; b.stun = 200; });
        for (let i = 0; i < 30 && (await p.evaluate(() => (window.__skullshift.scene.getScene('game')?.coop?.state.boss?.hp ?? 0) > 0)); i++) {
          await p.evaluate(() => { const g = window.__skullshift.scene.getScene('game'); const c = g.coop.boss; const q = g.players[0]; if (c && q.alive) { q.body.reset(c.x - 70, q.sprite.y); q.facing = 1; } });
          await L.tap(p, 0, 'attack', 80); await L.sleep(200);
        }
        await L.sleep(700); await foto('troll_cai'); await L.sleep(1800); await foto('troll_sai');
      }
    }
    erros.push(...errs.filter((e) => !e.includes('404')));
    await b.close();
  }));
  console.log(`capturas: ${fs.readdirSync(OUT).length} em ${OUT}`);
  if (erros.length) { console.log('ERROS\n' + [...new Set(erros)].join('\n')); process.exitCode = 1; }
})();
