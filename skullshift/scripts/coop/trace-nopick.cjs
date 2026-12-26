// Rastreia um trecho: os dois andam para a direita e cada 250 ms grava posição, câmera e eventos.
const L = require('./lib.cjs');
(async () => {
  const { b, p, errs } = await L.open();
  await L.startLevel(p, process.argv[2] || 'coop_1');
  await p.evaluate(async () => {
    const D = await import('/src/game/coopscene.ts');
    const o = D.CoopDirector.prototype.step;
    window.__ev = [];
    D.CoopDirector.prototype.step = function () { const ev = o.call(this); for (const e of ev) if (e.k !== 'camWait') window.__ev.push(Math.round(performance.now() / 100) / 10 + ' ' + JSON.stringify(e)); return ev; };
    const M = await import('/src/scenes/GameScene.ts');
    const C = Object.values(M).find((v) => typeof v === 'function' && v.prototype?.killFighter);
    for (const k of ['restartMatch', 'restart']) if (C.prototype[k]) { const r = C.prototype[k]; C.prototype[k] = function (...a) { window.__ev.push('RESTART via ' + k + ' ' + new Error().stack.split('\n').slice(2, 5).join(' / ')); return r.apply(this, a); }; }
  });
  if (process.env.NOPICK) await p.evaluate(() => window.__skullshift.scene.getScene('game').players.forEach((f) => f.abilities.delete('pickaxe')));
  const until = Number(process.argv[3] || 4);
  const t0 = Date.now(); let lastS = -1;
  while (Date.now() - t0 < 60000) {
    const st = await L.state(p);
    if (!st) { await L.sleep(200); continue; }
    if (st.screen >= until) break;
    const edge = (st.screen + 1) * 1280 - 12;
    await L.drive(p, [edge, edge - 20], { timeout: 1500 });
    const s = await L.state(p);
    if (!s) continue;
    console.log(((Date.now() - t0) / 1000).toFixed(1), 'tela', s.screen, 'P1', s.pl[0].x, s.pl[0].feet, s.pl[0].alive, s.pl[0].form, '| P2', s.pl[1].x, s.pl[1].feet, s.pl[1].alive, s.pl[1].form, '| cam', JSON.stringify(s.cam), 'vidas', s.lives);
    const ev = await p.evaluate(() => window.__ev.splice(0)); if (ev.length) console.log('   ev', ev.join(' ; ').slice(0, 900));
    if (s.screen !== lastS) { lastS = s.screen; }
  }
  console.log(errs.filter((e) => !e.includes('404')));
  await b.close();
})();
