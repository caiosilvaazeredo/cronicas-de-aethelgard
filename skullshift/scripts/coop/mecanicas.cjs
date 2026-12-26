// Testes de mecânica no coop_1 cenário 0: degrau (altura), reanimar (de pé e pulando), câmera da dupla.
const L = require('./lib.cjs');
const kill = (p, pi) => p.evaluate((pi) => { const g = window.__skullshift.scene.getScene('game'); g.killFighter(g.players[pi], null, 'hit'); }, pi);
(async () => {
  const { b, p, errs } = await L.open();
  await L.startLevel(p, 'coop_1');
  let st;
  // ---- Degrau: queda direta na cabeça ----
  await L.drive(p, [200, 352], { timeout: 5000, tol: 4, attack: false }); await L.sleep(400);
  st = await L.state(p); console.log('P2 parado', JSON.stringify(st.pl[1]));
  for (const dx of [0, 12]) {
    const s0 = (await L.state(p)).stats.steps;
    await L.teleport(p, 0, st.pl[1].x + dx, 330);
    let minF = 999, vy;
    for (let t = Date.now(); Date.now() - t < 1400;) { const s = await L.state(p); if (s.stats.steps > s0 && vy == null) vy = s.pl[0].vy; minF = Math.min(minF, s.pl[0].feet); await L.sleep(8); }
    const s = await L.state(p); console.log('queda direta dx', dx, 'degraus', s.stats.steps - s0, 'vy após', vy, 'pés mín após', minF);
  }
  // ---- Degrau com teclas: pulo, cai na cabeça, 2º pulo; alcança o galho h4 (pés 216, tiles 4–6)? ----
  const tries = [];
  for (const lead of [90, 120, 150, 180, 210, 240, 270, 300]) {
    await L.drive(p, [250, 352], { timeout: 5000, tol: 5, attack: false }); await L.sleep(350);
    const s0 = (await L.state(p)).stats.steps;
    await L.down(p, 0, 'jump'); await L.down(p, 0, 'right'); await L.sleep(lead); await L.up(p, 0, 'right'); await L.sleep(Math.max(0, 250 - lead)); await L.up(p, 0, 'jump');
    let stepped = false, minF = 999, onFloat = false;
    for (let t = Date.now(); Date.now() - t < 1600;) {
      const s = await L.state(p);
      if (!stepped && s.stats.steps > s0) { stepped = true; await L.down(p, 0, 'jump'); setTimeout(() => L.up(p, 0, 'jump'), 260); }
      minF = Math.min(minF, s.pl[0].feet); if (s.pl[0].g && s.pl[0].feet < 230) onFloat = true; await L.sleep(8);
    }
    tries.push({ lead, stepped, sobe: 472 - minF, onFloat }); if (onFloat) { await L.shot(p, '10-degrau-no-galho-h4'); break; }
  }
  console.log('degrau por teclas', JSON.stringify(tries));
  if (!tries.some((t) => t.onFloat)) await L.shot(p, '10-degrau-tentativa');
  // ---- Reanimar ----
  await L.drive(p, [300, 360], { timeout: 6000, tol: 6, attack: false });
  await kill(p, 1); await L.sleep(3400); // balão já subiu (96 px)
  st = await L.state(p); console.log('balão', JSON.stringify(st.balloons[1]), 'P1', st.pl[0].x, st.pl[0].feet);
  await L.drive(p, [st.balloons[1].x, null], { timeout: 3000, tol: 6, attack: false });
  await L.shot(p, '11-balao-reanimar');
  await L.down(p, 0, 'attack'); let maxR = 0;
  for (let t = Date.now(); Date.now() - t < 2000;) { const s = await L.state(p); maxR = Math.max(maxR, s.balloons[1]?.revive ?? 0); await L.sleep(30); }
  st = await L.state(p); console.log('de pé segurando F 2 s: revive máx', maxR, 'vivo', st.pl[1].alive);
  maxR = 0;
  for (let t = Date.now(); Date.now() - t < 3500 && !(await L.state(p)).pl[1].alive;) { await L.tap(p, 0, 'jump', 250); await L.sleep(80); await L.tap(p, 0, 'jump', 250); const s = await L.state(p); maxR = Math.max(maxR, s.balloons[1]?.revive ?? 0); await L.sleep(250); }
  await L.up(p, 0, 'attack');
  st = await L.state(p); console.log('pulando segurando F: revive máx', maxR, 'vivo', st.pl[1].alive, 'revives', st.stats.revives, 'pops', st.stats.balloonPops, 'vidas', st.lives);
  for (let i = 0; i < 60 && !(await L.state(p)).pl[1].alive; i++) await L.sleep(200);
  st = await L.state(p); console.log('depois:', JSON.stringify(st.pl[1]), 'vidas', st.lives, 'pops', st.stats.balloonPops);
  // Balão guiado para baixo? (direcional só mexe em x)
  // ---- Câmera da dupla ----
  await L.drive(p, [600, 640], { timeout: 6000, attack: true });
  const evs = [];
  const t0 = Date.now();
  await L.drive(p, [1262, null], { timeout: 9000, tol: 6, onTick: (s) => { evs.push([Date.now() - t0, s.screen, s.cam.waitFor, s.cam.pull, s.stats.pulls.join('/')]); } });
  for (let t = Date.now(); Date.now() - t < 5500;) { const s = await L.state(p); evs.push([Date.now() - t0, s.screen, s.cam.waitFor, s.cam.pull, s.stats.pulls.join('/'), s.pl[1].x]); if (Date.now() - t0 > 2500 && evs.length % 10 === 0) {} await L.sleep(120); if (evs.length === 30) await L.shot(p, '12-camera-esperando'); }
  st = await L.state(p);
  console.log('câmera', JSON.stringify(evs.filter((_, i) => i % 6 === 0)));
  console.log('após espera: tela', st.screen, 'P1', st.pl[0].x, 'P2', st.pl[1].x, st.pl[1].alive, 'pulls', st.stats.pulls);
  await L.shot(p, '13-camera-apos-puxao');
  console.log('erros', errs.filter((e) => !e.includes('404')));
  await b.close();
})();
