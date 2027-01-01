// Volta 6: o casulo do coop_3 c2 na física de verdade, com Pico e com Bolota presos.
//   BASE=http://localhost:5231 SAIDA=<pasta> node scripts/coop/volta6-casulo.cjs
// Confere: aviso, prisão (parado e sem dano com um casulo de balanço em cima), resgate andando até a alavanca, resgate
// por golpe, abertura por tempo e por morte do parceiro. Capturas: aviso, queda, preso, volta, solto.
const L = require('./lib.cjs');
const SAIDA = process.env.SAIDA || '/tmp';
(async () => {
  let b, p;
  const errs = [];
  const entra = async () => {
    // Um navegador por papel: cada um começa na fase limpa.
    const o = await L.open();
    b = o.b; p = o.p;
    errs.push(o.errs);
    if (process.env.DALTONICO) await p.evaluate(async () => (await import('/src/game/settings.ts')).setSetting('colorblind', true));
    await L.startLevel(p, 'coop_3', 'normal', false);
  await p.evaluate(() => {
    const g = window.__skullshift;
    const s = () => g.scene.getScene('game');
    g.loop.stop();
    const dt = 1000 / 60;
    const it = { move: 0, jump: false, guard: false, attack: false, pick: false, crouch: false, jumpHeld: false, sprint: false };
    const t = (window.T = { cmd: [{ ...it }, { ...it }], it });
    t.andar = (n = 1) => { for (let i = 0; i < n; i++) { g.loop.time += dt; g.loop.now = g.loop.time; g.loop.delta = dt; g.headlessStep(g.loop.time, dt); } };
    t.ate = (fn, max) => { let i = 0; while (!fn() && i < max) { t.andar(); i++; } return i < max ? i : -1; };
    t.pinta = () => g.step(g.loop.time, 0.001);
    t.c = () => s().coop.state.cocoon;
    t.s = s;
    t.ctl = () => { s().controllers = [0, 1].map((i) => ({ read: () => ({ ...t.cmd[i] }) })); };
    // Um no alto do paredão (tile 15), o outro no fundo. Casulo e alavanca como no começo da fase.
    t.monta = (up, fundo = 6) => {
      const sc = s();
      for (const e of sc.enemies) if (e.f.alive && e.f.x > 2560) e.f.body.reset(4500, 100);
      Object.assign(t.c(), { phase: 'idle', apart: 0, left: 0, away: 0 });
      sc.puzzle.active = 'red';
      t.cmd[0] = { ...it }; t.cmd[1] = { ...it };
      for (const q of sc.players) if (!q.alive) q.respawn(2 * 1280 + 300, 472), q.setShown(true);
      for (const k of [0, 1]) if (sc.coop.state.balloons[k]) sc.coop.host.fx.balloonEnd(k, 'revive');
      sc.coop.state.balloons = [undefined, undefined]; sc.coop.state.respawn = [0, 0]; sc.coop.diedAt = [undefined, undefined];
      // Um passo para o corpo de quem renasceu alcançar o desenho antes de pôr no lugar.
      t.andar(1);
      t.chao = sc.level.groundY(2 * 1280 + 300);
      t.topo = sc.level.groundY(2 * 1280 + 15 * 64);
      const a = sc.players[up], c = sc.players[1 - up];
      a.body.reset(2 * 1280 + 15 * 64, a.sprite.y + (t.topo - a.feet) - 2);
      c.body.reset(2 * 1280 + fundo * 64 + 32, c.sprite.y + (t.chao - c.feet) - 2);
      a.facing = -1;
    };
    s().tweens.getDelta = () => dt; // os tweens contam o relógio de verdade: aqui, o passo fixo
    s().goScreen(2);
    t.andar(150);
    t.ctl();
    // As falas dos cenários pulados não contam aqui.
    s().coop.beats = s().coop.beats.filter((x) => x[0] >= 2); s().coop.beatBusy = 0;
  });
    await L.sleep(300);
  };
  const foto = async (n) => { await p.evaluate(() => { T.pinta(); T.pinta(); }); await p.screenshot({ path: `${SAIDA}/casulo-${n}.png` }); };
  const out = {};
  for (const up of [0, 1]) {
    const nome = up === 0 ? 'bolota-presa' : 'pico-preso';
    const r = (out[nome] = {});
    await entra();
    await p.evaluate((u) => T.monta(u), up);
    r.aviso = await p.evaluate(() => T.ate(() => T.c().phase === 'warn', 400));
    await p.evaluate(() => T.andar(36)); await foto(nome + '-1aviso');
    await p.evaluate(() => T.andar(18)); await foto(nome + '-2queda');
    r.prendeu = await p.evaluate(() => T.ate(() => T.c().phase === 'held', 60));
    // O preso aperta tudo e fica com o casulo de balanço do tile 6 em cima: não anda nem cai.
    r.preso = await p.evaluate((u) => {
      const q = T.s().players[1 - u]; const x = q.x, lives = T.s().coop.state.lives;
      Object.assign(T.cmd[1 - u], { move: 1, attack: true, jump: true, jumpHeld: true, reserve: true });
      T.andar(140);
      return { andou: Math.round(q.x - x), vivo: q.alive, vidas: T.s().coop.state.lives - lives, balao: !!T.s().coop.state.balloons[1 - u], visivel: q.sprite.visible };
    }, up);
    await foto(nome + '-3preso');
    // Resgate de verdade: anda para trás, pula até o galho (tiles 9–10, h4) e golpeia a alavanca.
    r.resgate = await p.evaluate((u) => {
      const s = T.s(), a = s.players[u], c = T.cmd[u]; const lx = 2 * 1280 + 9 * 64 + 32; let n = 0;
      c.move = -1;
      const tronco = s.sea.jellies.find((j) => Math.round((j.sprite.x - 2592) / 64) === 10).sprite; let yAntes = tronco.y, livre = false;
      while (T.c().phase === 'held' && n < 800) {
        // Espera na beirada o casulo de balanço do tile 10 passar do galho, descendo.
        if (!livre && a.x < 2560 + 13 * 64 + 60) { livre = tronco.y > 250 && tronco.y > yAntes; c.move = livre ? -1 : 0; }
        yAntes = tronco.y;
        const noGalho = a.feet < T.topo - 20 && a.onGround;
        c.jump = (livre && a.onGround && !noGalho && a.x < 2 * 1280 + 13 * 64 + 20) || (!a.onGround && a.body.velocity.y > 120 && a.jumps < 2 && a.x > lx + 60);
        c.jumpHeld = true;
        if (Math.abs(a.x - lx) < 40) { c.move = 0; c.attack = a.onGround && n % 20 < 3; }
        T.andar(); n++;
      }
      return { passos: n, fase: T.c().phase, alavanca: s.puzzle.active, pes: Math.round(a.feet), x: Math.round(a.x - 2560), vivo: a.alive };
    }, up);
    await p.evaluate(() => T.andar(6)); await foto(nome + '-4solto');
    await p.evaluate(() => T.andar(200)); await foto(nome + '-5agradece');
    r.depois = await p.evaluate((u) => { T.cmd[0] = { ...T.it }; T.cmd[1] = { ...T.it }; T.andar(20); const q = T.s().players[1 - u]; const x = q.x; T.cmd[1 - u].move = 1; T.andar(30); return { visivel: q.sprite.visible, andou: Math.round(q.x - x) }; }, up);
    // Golpe no casulo (marreta da Bolota, lança do Pico).
    r.golpe = await p.evaluate((u) => {
      T.monta(u, 5); T.ate(() => T.c().phase === 'held', 400);
      const s = T.s(), a = s.players[u]; const q = s.players[1 - u];
      a.body.reset(q.x + 60, a.sprite.y + (T.chao - a.feet) - 2); a.facing = -1; T.andar(10);
      const vistos = []; let n = 0; while (T.c().phase === 'held' && n < 200) { a.facing = -1; T.cmd[u].attack = n % 40 < 3; T.andar(); n++; if (n % 6 === 0) for (const o of s.projectiles) vistos.push([n, Math.round(o.sprite.x - q.x), Math.round(o.sprite.y)]); }
      return { passos: n, fase: T.c().phase, alavanca: s.puzzle.active, tiros: vistos.slice(0, 12), caixa: [q.feet, T.c().x - q.x], x: Math.round(a.x - q.x), vivo: a.alive, forma: a.def.id };
    }, up);
    r.tempo = await p.evaluate((u) => { T.monta(u, 5); T.ate(() => T.c().phase === 'held', 400); return T.ate(() => T.c().phase === 'done', 1000); }, up);
    r.morte = await p.evaluate((u) => { T.monta(u, 5); T.ate(() => T.c().phase === 'held', 400); const s = T.s(); T.andar(80); s.players[u].reviveGraceUntil = 0; s.killFighter(s.players[u], null, 'hit'); T.andar(2); return { fase: T.c().phase, presoVivo: s.players[1 - u].alive, balao: !!s.coop.state.balloons[u] }; }, up);
    await b.close();
  }
  console.log(JSON.stringify(out, null, 1));
  console.log('erros', errs.flat());
})();
