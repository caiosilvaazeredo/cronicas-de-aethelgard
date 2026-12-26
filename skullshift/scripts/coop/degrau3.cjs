const L = require('./lib.cjs');
(async () => {
  const { b, p } = await L.open();
  await L.startLevel(p, 'coop_1');
  const out = [];
  for (const [lead, wait2] of [[300, 300], [300, 380], [300, 420], [300, 300], [300, 380], [300, 420], [300, 350], [300, 400], [300, 380], [300, 420]]) {
    await L.drive(p, [250, 352], { timeout: 5000, tol: 5, attack: false }); await L.sleep(350);
    const s0 = (await L.state(p)).stats.steps;
    await L.down(p, 0, 'jump'); await L.down(p, 0, 'right'); await L.sleep(230); await L.up(p, 0, 'jump'); await L.sleep(lead - 230); await L.up(p, 0, 'right');
    let stepped = false, minF = 999, onFloat = false, vys = [];
    for (let t = Date.now(); Date.now() - t < 1600;) {
      const s = await L.state(p);
      if (!stepped && s.stats.steps > s0) { stepped = true; vys.push(s.pl[0].vy); setTimeout(async () => { await L.down(p, 0, 'jump'); await L.sleep(260); await L.up(p, 0, 'jump'); }, wait2); }
      minF = Math.min(minF, s.pl[0].feet); if (s.pl[0].g && s.pl[0].feet < 230) onFloat = true; await L.sleep(8);
    }
    out.push({ lead, wait2, stepped, vy: vys[0], sobe: 472 - minF, onFloat }); if (onFloat) await L.shot(p, '10-degrau-no-galho-h4');
  }
  console.log(JSON.stringify(out));
  await b.close();
})();
