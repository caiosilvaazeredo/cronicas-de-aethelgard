// Custo e efeito REAL de cada opção. A e B são desenhados sobre o MESMO quadro parado, intercalados: o que
// muda é só a opção (a máquina pode estar ocupada). Uso: BASE=... node scripts/graficos/medir.cjs <fases,...> [saida.json]
// Por opção: objetos desenhados, desenhos pedidos à placa, % de pontos da imagem que mudam e ms por quadro
// (desenhar e esperar a placa com readPixels; aqui a "placa" é o processador, então ms vale como proporção).
const { chromium } = require('playwright');
const fs = require('fs');
const FASES = (process.argv[2] || 'shore').split(','), OUT = process.argv[3], N = +(process.env.N || 7);
const CASOS = {
  'escala 50%': { renderScale: 0 }, 'escala 75%': { renderScale: 1 }, 'escala 150%': { renderScale: 3 }, 'alta resolução não': { hires: false },
  'sombras não': { shadows: 0 }, 'sombras completas': { shadows: 2 }, 'fundo metade': { layers: 1 }, 'fundo só o céu': { layers: 0 },
  'clima não': { weather: 0 }, 'brilhos não': { glow: false }, 'texto simples': { textRes: 0 }, 'texto máximo': { textRes: 2 },
  BAIXA: 0, 'MÉDIA': 1, ULTRA: 3,
};
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 1920, height: 1080 }, locale: 'pt-BR' })).newPage();
  const errs = [], saida = {};
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto((process.env.BASE || 'http://localhost:5351') + '/?lang=pt-BR');
  await p.waitForFunction(() => window.__skullshift?.scene.isActive('menu'), null, { timeout: 240000 });
  await p.evaluate(async () => {
    const S = await import('/src/game/settings.ts'), Q = await import('/src/game/quality.ts'), L = await import('/src/game/level.ts');
    const g = window.__skullshift, gl = g.renderer.gl, dt = 1000 / 60;
    g.loop.stop();
    let calls = 0, nasc = 0, novos = 0, t = 1e6;
    for (const k of ['drawArrays', 'drawElements']) { const o = gl[k].bind(gl); gl[k] = (...a) => (calls++, o(...a)); }
    const passo = (n = 1) => { for (let i = 0; i < n; i++) { t += dt; g.loop.time = g.loop.now = t; g.loop.delta = dt; g.headlessStep(t, dt); } };
    const med = (a) => a.slice().sort((x, y) => x - y)[a.length >> 1];
    const por = (part) => S.setSettings({ ...Object.fromEntries(Q.GFX_KEYS.map((k) => [k, S.DEFAULTS[k]])), gfxAuto: false, ...(typeof part === 'number' ? Q.presetValues(part) : part) });
    let s;
    window.__fase = async (id) => {
      for (const x of g.scene.getScenes(true)) g.scene.stop(x.scene.key);
      por({});
      g.scene.start('loading', { next: 'game', data: { mode: 'story', devices: ['kb-full'], level: L.LEVELS.findIndex((l) => l.id === id) } });
      s = g.scene.getScene('game');
      for (let i = 0; i < 20000 && !(g.scene.isActive('game') && s.players?.length); i++) { passo(); await new Promise((r) => setTimeout(r, 4)); }
      passo(240);
    };
    const desenha = () => { const r = g.renderer, px = new Uint8Array(4); calls = 0; const a = performance.now(); r.preRender(); g.scene.render(r); r.postRender(); const m = performance.now(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return [m - a, performance.now() - a]; };
    const foto = () => { desenha(); const [w, h] = [g.canvas.width, g.canvas.height], o = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, o); return { w, h, o }; };
    // Objetos que chegam a ser desenhados (dentro da tela e com willRender), de todas as cenas abertas.
    const conta = () => {
      let objs = 0, letras = 0;
      for (const sc of g.scene.getScenes(true)) { const cam = sc.cameras.main; (function w(l, top) { for (const o of l) { if (o.type === 'Text') letras += o.canvas.width * o.canvas.height * 4; if (o.list) w(o.list, false); if (top && o.willRender(cam)) { const b = o.getBounds?.(), v = cam.worldView, sf = o.scrollFactorX ?? 1; if (!b || sf !== 1 || (b.right > v.x && b.x < v.right)) objs++; } } })(sc.children.list, true); }
      return { objs, letrasMB: letras / 1048576 };
    };
    window.__ab = (part, n) => {
      const A = { ms: [], cpu: [] }, B = { ms: [], cpu: [] };
      let fa, fb;
      for (let i = 0; i < n; i++) for (const [q, v] of [[{}, A], [part, B]]) { por(q); s.events.emit('postupdate'); desenha(); const [cpu, ms] = desenha(); v.ms.push(ms); v.cpu.push(cpu); v.calls = calls; if (!i) { Object.assign(v, conta(), { w: g.canvas.width, h: g.canvas.height }); if (q === part) fb = foto(); else fa = foto(); } }
      let dif = null;
      if (fa.w === fb.w && fa.h === fb.h) { let c = 0; for (let i = 0; i < fa.o.length; i += 4) if (Math.abs(fa.o[i] - fb.o[i]) + Math.abs(fa.o[i + 1] - fb.o[i + 1]) + Math.abs(fa.o[i + 2] - fb.o[i + 2]) > 6) c++; dif = (400 * c) / fa.o.length; }
      por({});
      const r = (v) => ({ ms: med(v.ms), cpu: med(v.cpu), objs: v.objs, calls: v.calls, letrasMB: v.letrasMB, tela: `${v.w}x${v.h}` });
      return { a: r(A), b: r(B), dif };
    };
    // O que só aparece andando: partículas nascidas, rastros criados e quadros de animação do enfeite.
    window.__vivo = (part) => {
      por(part); passo(60);
      nasc = novos = 0;
      let quadros = 0, clima = 0;
      const ger = s.children.list.filter((o) => o.type === 'ParticleEmitter'), add = s.add.particles, img = s.add.sprite, im2 = s.add.image;
      const vis = new Set(ger); const ligar = (e) => e.onParticleEmit(() => { e.__freq !== undefined ? clima++ : nasc++; });
      ger.forEach(ligar);
      s.add.particles = (...a) => { const e = add.apply(s.add, a); vis.add(e); ligar(e); const ex = e.explode.bind(e); return e; };
      const conta2 = () => { novos++; }; s.events.on('addedtoscene', conta2);
      const deco = s.children.list.filter((o) => !o.body && o.anims?.currentAnim && !s.players.some((q) => q === o)); const q0 = deco.map((o) => o.anims.currentFrame?.index);
      const pl = s.players[0];
      for (let i = 0; i < 120; i++) {
        if (i % 20 === 0) { s.sparks(pl.x, pl.feet - 40, 1); s.smokeBurst?.(pl.x, pl.feet - 20, 1); s.swingWind?.(pl); }
        passo();
        deco.forEach((o, k) => { const f = o.anims.currentFrame?.index; if (f !== q0[k]) { quadros++; q0[k] = f; } });
      }
      s.add.particles = add; s.events.off('addedtoscene', conta2);
      ger.forEach((e) => (e.emitCallback = undefined));
      por({});
      return { nascidas: nasc, clima, novos, quadros };
    };
  });
  for (const fase of FASES) {
    await p.evaluate((f) => window.__fase(f), fase);
    console.log('== fase', fase);
    saida[fase] = {};
    for (const [nome, part] of Object.entries(CASOS)) {
      const r = (saida[fase][nome] = await p.evaluate(([q, n]) => window.__ab(q, n), [part, N]));
      console.log(nome.padEnd(20), `tela ${r.a.tela}→${r.b.tela} | ms ${r.a.ms.toFixed(1)}→${r.b.ms.toFixed(1)} (${Math.round((100 * r.b.ms) / r.a.ms)}%) | envio ${r.a.cpu.toFixed(2)}→${r.b.cpu.toFixed(2)} | objetos ${r.a.objs}→${r.b.objs} | pedidos ${r.a.calls}→${r.b.calls} | letras ${r.a.letrasMB.toFixed(2)}→${r.b.letrasMB.toFixed(2)} MB | imagem muda ${r.dif === null ? '(outro tamanho)' : r.dif.toFixed(2) + '%'}`);
    }
    for (const [nome, part] of Object.entries({ ALTA: {}, 'partículas poucas': { particles: 0 }, 'partículas metade': { particles: 1 }, 'partículas extra': { particles: 3 }, 'clima leve': { weather: 1 }, 'clima não': { weather: 0 }, 'rastros não': { trails: false }, 'decoração parada': { decoAnim: false }, BAIXA: 0 }))
      console.log('andando', nome.padEnd(18), JSON.stringify((saida[fase]['vivo ' + nome] = await p.evaluate((q) => window.__vivo(q), part))));
  }
  console.log('erros', JSON.stringify(errs.slice(0, 3)));
  if (OUT) fs.writeFileSync(OUT, JSON.stringify(saida));
  await b.close();
})();
