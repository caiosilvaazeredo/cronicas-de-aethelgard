// Volta 4: quem fica parado em cima do caixote do coop_2 c1 (tile 11) enquanto a maré sobe cai na água?
// Teleporte anotado: os dois no caixote na maré baixa; registra pés, y do caixote e vivo a cada ~100 ms.
const L = require('./lib.cjs');
const { installBot } = require('./volta4-bot.cjs');
(async () => {
  const { b, p, errs } = await L.open();
  await installBot(p, { brain: 'goals', tol: 8 });
  await L.startLevel(p, 'coop_2', 'normal', false);
  const gy = await p.evaluate(() => window.__skullshift.scene.getScene('game').level.groundY(1250));
  for (const pi of [0, 1]) await L.teleport(p, pi, 1250 - pi * 20, gy - 2);
  await p.evaluate(() => { window.__goals = [{ x: 1400 }, { x: 1380 }]; });
  for (let i = 0; i < 40 && (await L.state(p)).screen === 0; i++) await L.sleep(200);
  const cr = () => p.evaluate(() => { const g = window.__skullshift.scene.getScene('game'); return g.sea.crates.map((c) => Math.round(c.zone.y)); });
  for (let i = 0; i < 300 && (await cr())[1] < 450; i++) await L.sleep(200);
  for (let run = 0; run < 2; run++) {
    const y = (await cr())[1];
    for (const pi of [0, 1]) await L.teleport(p, pi, 2010 + pi * 80, y - 2);
    await p.evaluate(() => { window.__goals = [{ x: 2010, peace: true, stuckJump: false, noRevive: true }, { x: 2090, peace: true, stuckJump: false, noRevive: true }]; });
    const tr = [];
    for (let i = 0; i < 120; i++) { await L.sleep(100); const s = await L.state(p); const c = (await cr())[1]; tr.push(`${c}:${s.pl.map((x) => x.feet + (x.alive ? '' : 'B')).join('/')}`); if (c < 402 || s.pl.some((x) => !x.alive)) { if (s.pl.some((x) => !x.alive)) await L.shot(p, 'volta4/coop2-c1-caixote-sobe-cai'); if (c < 402) break; } }
    console.log(`rodada ${run + 1} (caixote y: pés P1/P2, B = balão): ${tr.join(' ')}`);
    for (let i = 0; i < 300 && (await cr())[1] < 450; i++) await L.sleep(200);
  }
  console.log('erros', JSON.stringify(errs));
  await b.close();
})();
