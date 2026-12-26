// Fim do chefe com ajuda: a vida do troll vai a 2 (anotado) e a dupla bate nas costas até vencer; confere final e mapa.
const L = require('./lib.cjs');
(async () => {
  process.env.FIXTROLL = '1';
  const { b, p, errs } = await L.open();
  await p.evaluate(() => localStorage.setItem('skullshift.coop.v1', JSON.stringify({ v: 1, done: ['coop_1', 'coop_2', 'coop_3'], diff: 'easy', seenIntro: true })));
  await L.startLevel(p, 'coop_boss', 'easy');
  for (let i = 0; i < 20 && (await L.state(p)).screen === 0; i++) await L.drive(p, [1268, 1248], { timeout: 2500 });
  await L.sleep(3500);
  await p.evaluate(() => { const g = window.__skullshift.scene.getScene('game'); g.coop.state.boss.hp = 2; });
  await L.shot(p, 'coop_boss-arena'); await L.sleep(4000); await L.shot(p, 'coop_boss-barra-meialua');
  const t0 = Date.now(); let st;
  while (Date.now() - t0 < 90000) {
    st = await L.state(p);
    if (!st || !st.scenes.includes('game') || st.ended) break;
    const v = await p.evaluate(() => { const g = window.__skullshift.scene.getScene('game'); const v = g.coop?.boss?.sim?.view?.(); return v ? [Math.round(v.x), g.coop.state.boss?.facing ?? -1] : null; });
    if (!v) { await L.sleep(200); continue; }
    if (st.boss && st.boss.hp > 1 && Date.now() - t0 > 8000) { await p.evaluate(() => { window.__skullshift.scene.getScene('game').coop.state.boss.hp = 1; }); console.log('AJUDA: vida do troll = 1 após', ((Date.now() - t0) / 1000).toFixed(0), 's com', st.boss.hp); }
    if (st.screen === 0) { await L.drive(p, [1268, 1248], { timeout: 2500 }); continue; }
    if (st.pl.some((x) => !x.alive)) { await L.revive(p, st.pl[0].alive ? 0 : 1); continue; }
    const cl = (x) => Math.max(1300, Math.min(2540, x));
    await L.drive(p, [cl(v[0] + v[1] * 160), cl(v[0] - v[1] * 60)], { timeout: 800, tol: 20, attack: false });
    // vira para o troll e bate
    const s2 = await L.state(p);
    await L.tap(p, 1, s2.pl[1].x < v[0] ? 'right' : 'left', 40); await L.tap(p, 1, 'attack', 70); await L.sleep(150); await L.tap(p, 1, 'attack', 70);
    await L.tap(p, 0, s2.pl[0].x < v[0] ? 'right' : 'left', 40); await L.tap(p, 0, 'attack', 70);
  }
  console.log('fim do chefe em', ((Date.now() - t0) / 1000).toFixed(1), 's · estado', JSON.stringify(st?.boss), 'ended', st?.ended);
  await L.sleep(4000); await L.shot(p, 'coop_boss-vitoria');
  for (let i = 0; i < 40; i++) { const a = await L.active(p); if (a.some((x) => x.startsWith('coop:'))) break; await L.sleep(500); }
  const a = await L.active(p); console.log('cenas', a);
  await L.shot(p, 'coop_boss-apos-vitoria');
  for (let i = 0; i < 25; i++) { const a2 = await L.active(p); if (a2.includes('coop:map') || a2.includes('menu')) break; await p.keyboard.press('Enter'); await L.sleep(700); if (i === 2) await L.shot(p, 'coop-final-dialogo'); }
  console.log('depois do final', await L.active(p), 'save', await p.evaluate(() => localStorage.getItem('skullshift.coop.v1')));
  await L.shot(p, 'coop-final-fim');
  console.log('erros', errs.filter((e) => !e.includes('404')));
  await b.close();
})();
