// Volta 5: a CHAVE do coop_3 c4 (galho h3,5 no tile 7) só se pega com o degrau? Um tenta sozinho; depois, da cabeça do parceiro.
const L = require('./lib.cjs');
(async () => {
  const { b, p } = await L.open();
  await L.startLevel(p, 'coop_3', 'normal', false);
  console.log(JSON.stringify(await p.evaluate(() => {
    const g = window.__skullshift; const s = g.scene.getScene('game'); g.loop.stop(); const dt = 1000 / 60;
    const andar = () => { g.loop.time += dt; g.loop.now = g.loop.time; g.loop.delta = dt; g.headlessStep(g.loop.time, dt); };
    s.goScreen(4); for (let i = 0; i < 120; i++) andar();
    const [a, c] = s.players; const x = 4 * 1280 + 7 * 64 + 60; const chao = s.level.groundY(x - 200);
    const it = { move: 0, jump: false, guard: false, attack: false, pick: false, crouch: false, jumpHeld: false, sprint: false };
    const cmd = [{ ...it }, { ...it }]; s.controllers = [0, 1].map((i) => ({ read: () => ({ ...cmd[i] }) }));
    const poe = (q, px, feet) => q.body.reset(px, q.sprite.y + (feet - q.feet));
    const tenta = (com) => {
      poe(c, com ? x : x + 500, chao); poe(a, com ? x - 60 : x, chao - 2); for (let i = 0; i < 30; i++) andar();
      let alto = a.feet, passo = 0; const deg = s.coop.state.stats?.steps ?? 0;
      cmd[0].jump = cmd[0].jumpHeld = true; if (com) cmd[0].move = 1; andar(); cmd[0].jump = false;
      for (let i = 0; i < 200; i++) {
        if (com && Math.abs(a.x - x) < 8) cmd[0].move = 0;
        // Sozinho: 2º pulo no alto. Com degrau: 2º pulo no alto depois da mola.
        if (a.body.velocity.y > -40 && a.jumps < 2 && !a.onGround && (!com || passo)) { cmd[0].jump = true; cmd[0].jumpHeld = true; } else cmd[0].jump = false;
        const v = a.body.velocity.y; andar(); if (com && v > 0 && a.body.velocity.y < -200) passo = 1;
        alto = Math.min(alto, a.feet);
        if (a.onGround && i > 40) break;
      }
      cmd[0] = Object.assign(cmd[0], it); for (let i = 0; i < 20; i++) andar();
      return { subiu: Math.round(chao - alto), parou: Math.round(chao - a.feet), galho: 3.5 * 64, passo };
    };
    return { sozinho: tenta(false), comDegrau: tenta(true) };
  })));
  await b.close();
})();
