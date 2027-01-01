// Onde SOMBRAS e BRILHOS aparecem: conta por fase e mede a diferença na imagem com a câmera em cima. Uso: BASE=... node scripts/graficos/enfeites.cjs <fases,...>
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 1280, height: 720 }, locale: 'pt-BR' })).newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto((process.env.BASE || 'http://localhost:5351') + '/?lang=pt-BR');
  await p.waitForFunction(() => window.__skullshift?.scene.isActive('menu'), null, { timeout: 240000 });
  for (const id of process.argv[2].split(',')) console.log(id.padEnd(12), JSON.stringify(await p.evaluate(async (id) => {
    const S = await import('/src/game/settings.ts'), L = await import('/src/game/level.ts'), g = window.__skullshift, gl = g.renderer.gl, dt = 1000 / 60;
    if (g.loop.running) { g.loop.stop(); window.__t = 1e6; }
    const passo = () => { const t = (window.__t += dt); g.loop.time = g.loop.now = t; g.loop.delta = dt; g.headlessStep(t, dt); };
    for (const x of g.scene.getScenes(true)) g.scene.stop(x.scene.key);
    S.setSettings({ shadows: 1, glow: true });
    g.scene.start('loading', { next: 'game', data: { mode: 'story', devices: ['kb-full'], level: L.LEVELS.findIndex((l) => l.id === id) } });
    const s = g.scene.getScene('game');
    for (let i = 0; i < 20000 && !(g.scene.isActive('game') && s.players?.length); i++) { passo(); await new Promise((r) => setTimeout(r, 4)); }
    for (let i = 0; i < 120; i++) passo();
    const cam = s.cameras.main, foto = () => { const r = g.renderer; r.preRender(); g.scene.render(r); r.postRender(); const o = new Uint8Array(g.canvas.width * g.canvas.height * 4); gl.readPixels(0, 0, g.canvas.width, g.canvas.height, gl.RGBA, gl.UNSIGNED_BYTE, o); return o; };
    const escondido = (o) => Object.prototype.hasOwnProperty.call(o, 'willRender');
    const antes = new Set(s.children.list.filter(escondido));
    S.setSettings({ shadows: 0 }); const som = s.children.list.filter((o) => escondido(o) && !antes.has(o)); S.setSettings({ shadows: 1 });
    const luz = s.children.list.filter((o) => o.texture?.key === 'aura' && o.blendMode === 1);
    const r = { sombras: som.length, brilhos: luz.length };
    for (const [n, l, off, on] of [['sombra', som, { shadows: 0 }, { shadows: 1 }], ['brilho', luz, { glow: false }, { glow: true }]]) {
      const o = l.find((z) => z.visible && z.alpha > 0.1); if (!o) continue;
      cam.stopFollow(); cam.removeBounds(); cam.setScroll(o.x * (o.scrollFactorX || 1) - 640, o.y - 360); cam.preRender?.();
      s.children.list.forEach((z) => z.cameraFilter && (z.cameraFilter = 0));
      const A = foto(); S.setSettings(off); const B = foto(); S.setSettings(on);
      let c = 0; for (let i = 0; i < A.length; i += 4) if (Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]) > 6) c++;
      r[n + ' muda'] = ((400 * c) / A.length).toFixed(2) + '% (' + c + ' pontos)';
    }
    return r;
  }, id)));
  console.log('erros', JSON.stringify(errs.slice(0, 3)));
  await b.close();
})();
