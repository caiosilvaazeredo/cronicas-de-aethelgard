// Volta 2: texturas, kit, reanimar de pé, degrau (galho h3,5 e presente h4,5), aranha no portão, passe obrigatório.
const L = require('./lib.cjs');
const kill = (p, pi) => p.evaluate((pi) => { const g = window.__skullshift.scene.getScene('game'); g.killFighter(g.players[pi], null, 'hit'); }, pi);
(async () => {
  const { b, p, errs } = await L.open();
  await L.startLevel(p, 'coop_1', 'normal', false);
  let st = await L.state(p);
  const info = await p.evaluate(() => { const g = window.__skullshift.scene.getScene('game'); return g.players.map((f) => ({ id: f.def.id, frame: f.sprite.frame.height, ab: [...f.abilities] })); });
  console.log('nascer', JSON.stringify(st.pl.map((x) => [x.x, x.feet, x.alive])), 'balões', JSON.stringify(st.balloons), JSON.stringify(info));
  // ---- reanimar de pé ----
  await L.drive(p, [300, 360], { timeout: 6000, tol: 6, attack: false });
  await kill(p, 1); await L.sleep(2600);
  st = await L.state(p); const bal = st.balloons[1];
  await L.drive(p, [bal.x - 30, null], { timeout: 3000, tol: 6, attack: false });
  await L.down(p, 0, 'attack'); let ok = false; const t0 = Date.now();
  for (; Date.now() - t0 < 2500;) { st = await L.state(p); if (st.pl[1].alive) { ok = true; break; } await L.sleep(30); }
  await L.up(p, 0, 'attack');
  console.log('reanimar de pé (balão', JSON.stringify(bal), '):', ok, 'em', Date.now() - t0, 'ms, revives', st.stats.revives, 'vidas', st.lives);
  await L.shot(p, 'v2-reanimar-de-pe');
  // reanimar depois de cair na água/vão? (cenário 0 não tem vão; testado no e2e)
  // ---- degrau: galho h3,5 (pés 248) nos tiles 4–6 ----
  const tries = [];
  for (let i = 0; i < 10; i++) {
    await L.drive(p, [250, 352], { timeout: 5000, tol: 5, attack: false }); await L.sleep(350);
    const s0 = (await L.state(p)).stats.steps;
    await L.down(p, 0, 'jump'); await L.down(p, 0, 'right'); await L.sleep(230); await L.up(p, 0, 'jump'); await L.sleep(70); await L.up(p, 0, 'right');
    let stepped = false, minF = 999, onFloat = false;
    for (let t = Date.now(); Date.now() - t < 1600;) {
      const s = await L.state(p);
      if (!stepped && s.stats.steps > s0) { stepped = true; setTimeout(async () => { await L.down(p, 0, 'jump'); await L.sleep(260); await L.up(p, 0, 'jump'); }, i % 2 ? 380 : 150); }
      minF = Math.min(minF, s.pl[0].feet); if (s.pl[0].g && s.pl[0].feet < 260) onFloat = true; await L.sleep(8);
    }
    tries.push([stepped ? 1 : 0, 472 - minF, onFloat ? 1 : 0]);
    if (onFloat) { await L.shot(p, 'v2-degrau-galho'); await L.drive(p, [200, 352], { timeout: 3000 }); }
  }
  console.log('degrau [acionou, subiu, no galho h3,5]', JSON.stringify(tries));
  console.log('erros', errs.filter((e) => !e.includes('404')));
  await b.close();
})();
