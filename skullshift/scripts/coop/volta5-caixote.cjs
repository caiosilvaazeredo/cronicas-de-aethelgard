// Volta 5 (D3): quem está parado no caixote da maré fica no topo dele, subindo e descendo, mesmo com quadros lentos?
// Só simulação (sem desenhar): anda o jogo à mão com quadros de 16,7 / 50 / 100 ms e mede pés − topo.
const L = require('./lib.cjs');
(async () => {
  const { b, p, errs } = await L.open();
  for (const dt of [1000 / 60, 50, 100]) {
    await L.startLevel(p, 'coop_2', 'normal', false);
    const r = await p.evaluate((dt) => {
      const g = window.__skullshift; const s = g.scene.getScene('game'); g.loop.stop();
      const andar = () => { g.loop.time += dt; g.loop.now = g.loop.time; g.loop.delta = dt; g.headlessStep(g.loop.time, dt); };
      const c = s.sea.crates[0]; const tela = Math.floor(c.x / 1280);
      if (s.screen < tela) s.goScreen(tela);
      for (let i = 0; i < 4000 / dt; i++) andar();
      const poe = () => s.players.forEach((f, k) => { f.body.reset(c.x + (k ? 14 : -14), f.sprite.y + (c.top - 2 - f.feet)); });
      poe();
      const out = { sobe: [0, 0], desce: [0, 0], caiu: 0, voltas: 0, n: 0 }; let antes = c.top;
      for (let i = 0; i < 40000 / dt; i++) {
        andar();
        const dir = c.top < antes ? 'sobe' : c.top > antes ? 'desce' : null; antes = c.top;
        for (const f of s.players) {
          if (!f.alive || f.feet > c.top + 40) { out.caiu++; continue; }
          if (!dir || i < 20) continue;
          const d = f.feet - c.top; out[dir][0] = Math.min(out[dir][0], d); out[dir][1] = Math.max(out[dir][1], d); out.n++;
        }
      }
      return { ...out, screen: s.screen };
    }, dt);
    console.log(`quadro ${dt.toFixed(1)} ms: pés−topo subindo ${r.sobe.map((x) => x.toFixed(1))} · descendo ${r.desce.map((x) => x.toFixed(1))} · quadros caído ${r.caiu} (amostras ${r.n}, tela ${r.screen})`);
    await p.reload(); await p.waitForFunction(() => window.__skullshift?.scene.isActive('menu'), null, { timeout: 120000 });
  }
  console.log('erros', JSON.stringify([...new Set(errs)].slice(0, 3)));
  await b.close();
})();
