// Volta 2: porta da dupla (coop_1 cenário 4), aranha no portão, e volta da queda da dupla no poço (cenário 3).
const L = require('./lib.cjs');
const X = L.tileX;
const go = (p, n) => p.evaluate((n) => { const g = window.__skullshift.scene.getScene('game'); g.goScreen(n); }, n);
(async () => {
  const { b, p, errs } = await L.open();
  await L.startLevel(p, 'coop_1', 'normal', false);
  // ---- poço: os dois caem juntos ----
  await go(p, 3); await L.sleep(1500);
  await L.teleport(p, 0, X(3, 2), 472); await L.teleport(p, 1, X(3, 3), 472); await L.sleep(1500);
  const cp = await p.evaluate(() => { const g = window.__skullshift.scene.getScene('game'); return [g.checkpointX, g.coop?.checkpointCandidate?.()]; });
  await L.teleport(p, 0, X(3, 5) + 30, 470); await L.teleport(p, 1, X(3, 6), 470);
  const evs = [];
  for (let t = Date.now(); Date.now() - t < 9000;) { const s = await L.state(p); evs.push([s.pl[0].alive, s.pl[0].x, s.pl[0].feet, s.pl[1].alive, s.pl[1].x, s.pl[1].feet, s.lives, s.stats.wipes].join(',')); await L.sleep(500); }
  const gy = await p.evaluate(() => { const g = window.__skullshift.scene.getScene('game'); return g.players.map((f) => g.level.groundY(f.x)); });
  console.log('poço: checkpoint antes', JSON.stringify(cp), '\n ', evs.join('\n  '), '\n  chão sob os dois depois:', JSON.stringify(gy));
  // ---- porta da dupla ----
  await go(p, 4); await L.sleep(1500);
  await L.teleport(p, 0, X(4, 8), 472); await L.teleport(p, 1, X(4, 7), 472); await L.sleep(800);
  let r = await L.drive(p, [X(4, 14), null], { timeout: 6000 });
  console.log('portão sem ninguém na placa: P1 passou?', r.st.pl[0].x > X(4, 12), 'x', r.st.pl[0].x);
  await p.evaluate(() => { const g = window.__skullshift.scene.getScene('game'); g.transform(0, 'spider'); }); await L.sleep(700);
  r = await L.drive(p, [X(4, 14), null], { timeout: 7000 });
  await L.shot(p, 'v2-aranha-no-portao');
  console.log('aranha no portão sem placa: passou?', r.st.pl[0].x > X(4, 12), 'x', r.st.pl[0].x, 'pés', r.st.pl[0].feet);
  r = await L.drive(p, [X(4, 11), X(4, 3)], { timeout: 9000 });
  r = await L.drive(p, [X(4, 14), X(4, 3)], { timeout: 7000 });
  console.log('com P2 na placa segura t3: P1 passou?', r.st.pl[0].x > X(4, 12), 'x', r.st.pl[0].x);
  r = await L.drive(p, [X(4, 14), X(4, 15)], { timeout: 12000 });
  console.log('com P1 na placa t14: P2 passou?', r.st.pl[1].x > X(4, 12), 'x', r.st.pl[1].x);
  await L.shot(p, 'v2-portao-passou');
  console.log('erros', errs.filter((e) => !e.includes('404')));
  await b.close();
})();
