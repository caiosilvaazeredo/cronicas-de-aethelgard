// A mesma partida (mesma semente, mesmas teclas, mesmos passos de 1/60 s) em cada qualidade gráfica: o
// resumo da simulação tem que ser igual quadro a quadro. Uso: BASE=... node scripts/graficos/determinismo.cjs <fase> [segundos=20]
const { chromium } = require('playwright');
const FASE = process.argv[2] || 'shore', SEG = +(process.argv[3] || 20);
const CASOS = { 'ALTA (controle)': 2, BAIXA: 0, 'MÉDIA': 1, ULTRA: 3, 'BAIXA + 30 quadros': [0, 1], 'ULTRA + 30 quadros': [3, 1] };
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 1280, height: 720 }, locale: 'pt-BR' })).newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto((process.env.BASE || 'http://localhost:5351') + '/?lang=pt-BR');
  await p.waitForFunction(() => window.__skullshift?.scene.isActive('menu'), null, { timeout: 240000 });
  const rodar = (caso) => p.evaluate(async ({ caso, FASE, SEG }) => {
    const S = await import('/src/game/settings.ts'), Q = await import('/src/game/quality.ts'), R = await import('/src/net/random.ts'), L = await import('/src/game/level.ts');
    const g = window.__skullshift, [pre, cap] = [].concat(caso), dt = 1000 / 60, T0 = 1e6;
    if (g.loop.running) g.loop.stop();
    for (const s of g.scene.getScenes(true)) g.scene.stop(s.scene.key);
    S.setSettings({ ...S.DEFAULTS, ...Q.presetValues(pre), fpsCap: cap ?? 0 });
    // Offline a fase também usa Math.random: cada passo começa com a semente dele, para as rodadas serem comparáveis.
    let n = 1; const velho = Math.random;
    Math.random = () => { n = (n + 0x6d2b79f5) | 0; let z = Math.imul(n ^ (n >>> 15), 1 | n); z = (z + Math.imul(z ^ (z >>> 7), 61 | z)) ^ z; return ((z ^ (z >>> 14)) >>> 0) / 4294967296; };
    const passo = (t) => { n = Math.round(t * 7); g.loop.time = g.loop.now = t; g.loop.delta = dt; g.step(t, dt); };
    R.useSeed(777);
    g.scene.start('loading', { next: 'game', data: { mode: 'story', devices: ['kb-full'], level: L.LEVELS.findIndex((l) => l.id === FASE) } });
    const s = g.scene.getScene('game');
    for (let i = 0; i < 20000 && !(g.scene.isActive('game') && s.players?.length); i++) { passo(T0); await new Promise((r) => setTimeout(r, 4)); }
    R.useSeed(777);
    let draws = 0; const rd = g.scene.render; g.scene.render = function (r) { draws++; return rd.call(this, r); };
    const tecla = (tipo, code, kc) => { const e = new KeyboardEvent(tipo, { code, key: code, keyCode: kc, which: kc, bubbles: true }); window.dispatchEvent(e); };
    const TE = [['KeyD', 68], ['KeyW', 87], ['KeyA', 65], ['KeyJ', 74], ['KeyF', 70], ['Space', 32], ['ArrowRight', 39], ['ArrowUp', 38]];
    const baixa = new Set(), sums = []; let semente = 99, h = 0;
    const sorte = () => (semente = (semente * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
    for (let i = 0; i < SEG * 60; i++) {
      if (i % 10 === 0) { const k = TE[Math.floor(sorte() * TE.length)]; if (sorte() < 0.35 && k[0] !== 'KeyA' && k[0] !== 'KeyD') {} if (baixa.has(k[0])) { tecla('keyup', ...k); baixa.delete(k[0]); } else { tecla('keydown', ...k); baixa.add(k[0]); } }
      passo(T0 + (i + 1) * dt);
      if (i % 60 === 0) await new Promise((r) => setTimeout(r, 0));
      const mix = (v) => { h = (Math.imul(h, 31) + Math.round(v * 1000)) | 0; };
      for (const bd of s.physics.world.bodies.entries ? [...s.physics.world.bodies.entries] : [...s.physics.world.bodies]) { mix(bd.x); mix(bd.y); mix(bd.velocity.x); mix(bd.velocity.y); }
      for (const q of s.players) { mix(q.x); mix(q.feet); mix(q.alive ? 1 : 0); }
      mix(R.randState() % 1e6);
      sums.push(h);
    }
    for (const k of TE) tecla('keyup', ...k);
    g.scene.render = rd; R.useSeed(null); Math.random = velho;
    return { sums, draws, x: s.players[0].x, y: s.players[0].feet, corpos: s.physics.world.bodies.size, ativa: g.scene.isActive('game') };
  }, { caso, FASE, SEG });
  // A primeira partida da vida do navegador mostra o que só aparece uma vez (dicas): não serve de referência.
  await rodar(2);
  const ref = await rodar(2);
  let ok = true;
  console.log('fase', FASE, '| passos', ref.sums.length, '| corpos', ref.corpos, '| fim em', ref.x.toFixed(2), ref.y.toFixed(2), '| ativa', ref.ativa);
  for (const [nome, c] of Object.entries(CASOS)) {
    const r = await rodar(c);
    const i = r.sums.findIndex((v, k) => v !== ref.sums[k]);
    if (i >= 0) ok = false;
    console.log(nome.padEnd(20), i < 0 ? 'IGUAL em todos os passos' : 'DIFERENTE no passo ' + i, '| desenhos', r.draws, '| fim', r.x.toFixed(2), r.y.toFixed(2));
  }
  console.log('erros', JSON.stringify(errs.slice(0, 3)), ok && !errs.length ? 'PASSOU' : 'FALHOU');
  await b.close();
  process.exit(ok ? 0 : 1);
})();
