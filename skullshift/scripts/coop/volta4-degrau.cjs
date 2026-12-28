// Volta 4: (A) degrau em 10 pulos seguidos (coop_1 c0, chão liso: P2 parado, P1 pula de 100 px ao lado e para em cima
// da cabeça); (B) o caminho rápido do coop_2 c1 (maré alta: P2 no caixote do tile 11, P1 degrau na cabeça dele até o
// paredão h4,75, golpeia a alavanca do tile 17, e P2 sobe pela escada azul). Robôs = volta4-bot.cjs (cérebro 'goals').
// Uso: NODE_PATH=/opt/node-tools/node_modules BASE=http://localhost:5184 OUTSUB=volta4/ node volta4-degrau.cjs <A|B> [rodada]
const L = require('./lib.cjs');
const { installBot } = require('./volta4-bot.cjs');
const part = process.argv[2] || 'A';
const run = process.argv[3] || '1';
const log = [];
const note = (m) => { log.push(m); console.log(m); };

(async () => {
  const { b, p, errs } = await L.open();
  await installBot(p, { brain: 'goals', tol: 8 });
  const goals = (a, c) => p.evaluate(([a, c]) => { window.__goals = [a, c]; }, [a, c]);
  const S = () => L.state(p);
  const fr = () => p.evaluate(() => window.__skullshift.scene.getScene('game').coop.frame);
  const desc = (st) => st.pl.map((x, i) => `P${i + 1} ${x.form} x${x.x} pés${x.feet}${x.alive ? '' : ' (balão)'}`).join(' · ');
  async function step(name, a, c, until, ms = 20000) {
    await goals(a, c);
    const t0 = Date.now();
    let st;
    while (Date.now() - t0 < ms) { await L.sleep(120); st = await S(); if (st && until(st)) { note(`  ok  ${name} (${((Date.now() - t0) / 1000).toFixed(1)} s) · ${desc(st)}`); return true; } }
    note(`  NÃO ${name} · ${desc(st)}`);
    return false;
  }
  if (part === 'A') {
    await L.startLevel(p, 'coop_1', 'normal', false);
    const res = [];
    for (let k = 0; k < 10; k++) {
      await step('posição', { x: 250, peace: true, stuckJump: false }, { x: 352, peace: true, stuckJump: false }, (s) => Math.abs(s.pl[0].x - 250) < 10 && Math.abs(s.pl[1].x - 352) < 10 && s.pl[0].g && s.pl[1].g, 8000);
      await L.sleep(300);
      const s0 = (await S()).stats.steps;
      const bx = (await S()).pl[1].x;
      await goals({ x: bx, jump: [[250 + k / 10, 'single']], jtol: 12, peace: true, stuckJump: false }, { x: 352, peace: true, stuckJump: false });
      let minF = 999, stepped = false;
      for (let q = 0; q < 25; q++) { await L.sleep(80); const s = await S(); minF = Math.min(minF, s.pl[0].feet); if (s.stats.steps > s0) stepped = true; if (stepped && s.pl[0].g && q > 6) break; }
      await goals({ x: 200, peace: true, stuckJump: false }, { x: 352, peace: true, stuckJump: false });
      res.push({ stepped, sobe: 472 - minF });
      note(`  pulo ${k + 1}: degrau ${stepped ? 'SIM' : 'não'} · subiu ${472 - minF} px`);
      if (k === 0 && stepped) await L.shot(p, 'volta4/degrau-10-pulos');
      await L.sleep(500);
    }
    note(`RESUMO degrau: ${res.filter((r) => r.stepped).length} de 10 · steps ${(await S()).stats.steps}`);
  } else {
    await L.startLevel(p, 'coop_2', 'normal', false);
    // Atalho anotado: o c0 por teleporte.
    const gy = await p.evaluate(() => window.__skullshift.scene.getScene('game').level.groundY(1250));
    for (const pi of [0, 1]) await L.teleport(p, pi, 1250 - pi * 20, gy - 2);
    await goals({ x: 1400 }, { x: 1380 });
    for (let i = 0; i < 40 && (await S()).screen === 0; i++) await L.sleep(200);
    const T0 = Date.now(), F0 = await fr();
    const tide = () => p.evaluate(() => Math.round(window.__skullshift.scene.getScene('game').level.tide));
    const crY = () => p.evaluate(() => Math.round(window.__skullshift.scene.getScene('game').sea.crates[1].zone.y));
    note(`  cenário ${(await S()).screen}; maré ${await tide()}`);
    let up = false;
    for (let tr = 0; tr < 6 && !up; tr++) {
      // Espera a maré alta (≥ 70) com os dois perto do caixote do tile 11 (x 2048).
      await goals({ x: 1590, peace: true }, { x: 1620, peace: true });
      for (let i = 0; i < 300 && (await crY()) < 440; i++) await L.sleep(200);
      note(`  caixote 11 baixo: y${await crY()}`);
      let ok = await step('P2 no caixote 8', { x: 1590 }, { x: 1856, jump: [[1630 + tr / 10, 'single']], jtol: 20, stuckJump: false }, (s) => s.pl[1].g && Math.abs(s.pl[1].x - 1856) < 40 && s.pl[1].feet < 480, 8000);
      if (ok) ok = await step('P2 no caixote 11', { x: 1590 }, { x: 2080, jump: [[1880 + tr / 10, 'single']], jtol: 20, stuckJump: false }, (s) => s.pl[1].g && s.pl[1].x > 2000 && s.pl[1].x < 2112 && s.pl[1].feet < 480, 8000);
      if (ok) ok = await step('P1 no caixote 8', { x: 1856, jump: [[1630 + tr / 10, 'single']], jtol: 20, stuckJump: false }, { x: 2080 }, (s) => s.pl[0].g && Math.abs(s.pl[0].x - 1856) < 40 && s.pl[0].feet < 480, 8000);
      if (ok) ok = await step('P1 no caixote 11', { x: 2010, jump: [[1880 + tr / 10, 'single']], jtol: 20, stuckJump: false }, { x: 2080 }, (s) => s.pl[0].g && s.pl[0].x > 1990 && s.pl[0].feet < 480, 8000);
      if (!ok) { await step('os dois vivos na margem', { x: 1590 }, { x: 1620 }, (s) => s.pl.every((x) => x.alive && x.feet === 408 && x.x < 1660), 30000); continue; }
      await goals({ x: 2000 }, { x: 2090 });
      for (let i = 0; i < 400 && (await crY()) > 402; i++) await L.sleep(100);
      const s0 = (await S()).stats.steps;
      const bx = (await S()).pl[1].x;
      note(`  antes do degrau: caixote y${await crY()} · ${desc(await S())}`);
      await goals({ x: bx, jump: [[2020 + tr / 10, 'single']], jtol: 14 }, { x: bx });
      let st;
      for (let q = 0; q < 20; q++) { await L.sleep(80); st = await S(); if (st.stats.steps > s0) break; }
      const stepped = st.stats.steps > s0;
      if (stepped) { await p.evaluate(() => { const g = window.__skullshift.scene.getScene('game'); Object.assign(window.__bot.mem[0], { jt: g.coop.frame, js: 1, noDj: false }); }); await goals({ x: 2260, stuckJump: false }, { x: bx }); await L.sleep(1800); }
      st = await S();
      up = st.pl[0].x > 2176 && st.pl[0].feet < 140 && st.pl[0].g;
      note(`  tentativa ${tr + 1}: degrau ${stepped ? 'sim' : 'não'} · caixote y${await crY()} · ${desc(st)} · ${up ? 'P1 NO PAREDÃO' : 'não subiu'}`);
      if (!up) await step('volta à margem', { x: 1590, jump: [[1810, 'single'], [1990, 'single']], jtol: 30 }, { x: 1620, jump: [[1810, 'single'], [1990, 'single']], jtol: 30 }, (s) => s.pl.every((x) => x.alive && x.feet === 408 && x.x < 1660), 30000);
    }
    if (up) {
      await L.shot(p, 'volta4/coop2-c1-rapido-paredao');
      // Alavanca no tile 17 (x 2400): P1 bate nela; a escada azul acende; P2 sobe.
      const lev0 = await p.evaluate(() => JSON.stringify(window.__skullshift.scene.getScene('game').puzzle?.levers?.map?.((l) => l.on) ?? null));
      await goals({ x: 2400, attack: true }, { x: 2090 }); await L.sleep(2500);
      const lev1 = await p.evaluate(() => JSON.stringify(window.__skullshift.scene.getScene('game').puzzle?.levers?.map?.((l) => l.on) ?? null));
      note(`  alavanca: ${lev0} → ${lev1}`);
      await L.shot(p, 'volta4/coop2-c1-rapido-alavanca');
      // P2 procura a escada: tenta subir entre o caixote e o paredão.
      const ok = await step('P2 sobe pela escada azul', { x: 2300 }, { x: 2150, climb: true }, (s) => s.pl[1].feet < 140 && s.pl[1].x > 2150, 20000);
      note(`  caminho rápido do c1: ${ok ? 'ok' : 'P2 não subiu'} em ${(((await fr()) - F0) / 60).toFixed(1)} s de jogo (${((Date.now() - T0) / 1000).toFixed(0)} s reais)`);
      await L.shot(p, 'volta4/coop2-c1-rapido-fim');
    }
  }
  note(`  erros de página: ${JSON.stringify(errs.filter((e) => !e.includes('404')))}`);
  require('fs').writeFileSync(L.OUT + `volta4/degrau-${part}-${run}-log.txt`, log.join('\n'));
  await b.close();
})();
