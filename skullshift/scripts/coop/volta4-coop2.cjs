// Volta 4 (coop v1.2): coop_2 cenário 2 refeito (lagarto no tile 2, 1º caixote no tile 5 encostado na margem,
// 2º caixote no tile 17, margem direita no tile 19; vão de 10 tiles).
// Uso: NODE_PATH=/opt/node-tools/node_modules BASE=http://localhost:5184 OUTSUB=volta4/ node volta4-coop2.cjs <modo> [diff] [rodada]
//   passe    : a dupla de robôs vence o c2 com o passe (lagarto nada ao caixote 17 e passa a forma) e segue até a porta.
//   sempasse : ninguém pega o leque; os dois tentam vencer o vão pulando (pique + pulo duplo) do caixote 5. Mede a
//              arrancada (Fighter.dashUntil) e até onde chegam.
//   perde    : P1 lagarto no caixote 17 joga a forma e P2 sai do caixote 5 (o passe cai na água): mede o leque boiar,
//              sumir e voltar na fonte [2,1,1].
// Atalho anotado: os cenários 0 e 1 são pulados por teleporte (o c0 e o c1 já passaram nas voltas 2 e 3).
const L = require('./lib.cjs');
const { installBot } = require('./volta4-bot.cjs');
const mode = process.argv[2] || 'passe';
const diff = process.argv[3] || 'normal';
const run = process.argv[4] || '1';
const tag = `coop2-${mode}-${diff}-${run}`;
const log = [];
const note = (m) => { log.push(m); console.log(m); };

(async () => {
  const { b, p, errs } = await L.open();
  await installBot(p, { brain: 'goals', tol: 10 });
  await L.startLevel(p, 'coop_2', diff, false);
  // Registro: falas (coopSpeak), itens (spawnItem), arrancada, passes.
  await p.evaluate(() => {
    const g = window.__skullshift.scene.getScene('game');
    const R = (window.__r = { says: [], items: [], dash: [0, 0], gone: [] });
    const os = g.coopSpeak.bind(g);
    g.coopSpeak = (who, text, ms) => { const s = g.coop.state; R.says.push({ who, text, f: g.coop.frame, sc: g.screen, x: g.players.map((f) => Math.round(f.x)), forms: g.players.map((f) => f.def.id), passes: s.stats.passes, t: Date.now() }); return os(who, text, ms); };
    const si = g.spawnItem.bind(g);
    g.spawnItem = (...a) => { R.items.push({ x: Math.round(a[0]), kind: a[1], ttl: a[4], f: g.coop.frame, t: Date.now() }); return si(...a); };
    const tick = () => { if (!g.sys.isActive()) return; g.players.forEach((f, i) => { if ((f.dashUntil ?? 0) > R.dash[i]) R.dash[i] = f.dashUntil; }); requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  });
  const T0 = Date.now();
  const goals = (a, c) => p.evaluate(([a, c]) => { window.__goals = [a, c]; }, [a, c]);
  const S = () => L.state(p);
  const fr = () => p.evaluate(() => window.__skullshift.scene.getScene('game').coop.frame);
  const extra = () => p.evaluate(() => { const g = window.__skullshift.scene.getScene('game'); return { tide: Math.round(g.level.tide), crates: (g.sea?.crates ?? []).map((c) => Math.round(c.zone.y)), sw: g.players.map((f) => !!f.swimming) }; });
  const desc = (st) => st.pl.map((x, i) => `P${i + 1} ${x.form} x${x.x} pés${x.feet}${x.alive ? '' : ' (balão)'}`).join(' · ');
  async function step(name, a, c, until, ms = 30000) {
    await goals(a, c);
    const t0 = Date.now(), f0 = await fr();
    let st;
    while (Date.now() - t0 < ms) {
      await L.sleep(150);
      st = await S();
      if (!st) continue;
      if (until(st)) { note(`  ok  ${name} (${((Date.now() - t0) / 1000).toFixed(1)} s, ${(((await fr()) - f0) / 60).toFixed(1)} s de jogo) · ${desc(st)} · vidas ${st.lives}`); return true; }
    }
    note(`  NÃO ${name} em ${ms / 1000} s · ${desc(st)} · ${JSON.stringify(await extra())}`);
    return false;
  }
  const both = (fn) => (st) => st.pl.every((x, i) => x.alive && fn(x, i));
  // Atalho: cenários 0 e 1 por teleporte.
  for (let sc = 0; sc < 2; sc++) {
    const ex = (sc + 1) * 1280 - 30;
    const gy = await p.evaluate((x) => window.__skullshift.scene.getScene('game').level.groundY(x), ex);
    for (const pi of [0, 1]) await L.teleport(p, pi, ex - pi * 20, gy - 2);
    await goals({ x: ex + 100 }, { x: ex + 80 });
    for (let i = 0; i < 40 && (await S()).screen === sc; i++) await L.sleep(200);
  }
  note(`MODO ${mode} · ${diff} · rodada ${run} · atalho: começou no cenário ${(await S()).screen}`);
  await L.shot(p, `volta4/${tag}-c2-entrada`);
  const CR1 = 2944, CR2 = 3712;
  const c2f = await fr();
  await step('c2: os dois descem para a margem', { x: 2620 }, { x: 2590 }, both((x) => x.feet === 408 && x.x > 2570), 12000);
  // Lagarto da maré (tile 2): bater de modo que o leque caia em terra (P1 pula por cima e bate de costas para a água).
  const tk = Date.now();
  let lizWet = false;
  while (Date.now() - tk < 60000) {
    const s = await S();
    const lz = s.en.find((e) => e.id.includes('lizard'));
    if (!lz) break;
    if (lz.feet > 420) lizWet = true;
    const onCrate = lz.x > 2870;
    const gx = onCrate ? Math.min(3000, lz.x + 50) : Math.min(2860, lz.x + 60);
    const jumps = s.pl[0].x < lz.x - 40 ? [[lz.x - 95, 'double']] : [];
    await goals({ x: gx, jump: jumps, jtol: 24 }, { x: 2590 });
    await L.sleep(350);
  }
  let st = await S();
  note(`  ${st.en.some((e) => e.id.includes('lizard')) ? 'NÃO' : 'ok '} c2: matam o lagarto (${((Date.now() - tk) / 1000).toFixed(1)} s) · ${desc(st)} · lagarto esteve na água: ${lizWet}`);
  await L.sleep(400);
  st = await S();
  note(`  itens: ${JSON.stringify(st.items)} · spawn: ${JSON.stringify((await p.evaluate(() => window.__r.items)))}`);

  if (mode === 'sempasse') {
    // Ninguém pega o leque. Cada um, do caixote 5, corre (CORRER segurado) e pula duplo para a direita.
    const tries = [];
    for (let k = 0; k < 6; k++) {
      const pi = k % 2;
      st = await S();
      for (const q of [0, 1]) if (!st.pl[q].alive) await step(`reanima P${q + 1}`, { x: 2640 }, { x: 2600 }, (s) => s.pl.every((x) => x.alive), 20000);
      const g = (o, other) => (pi === 0 ? [o, other] : [other, o]);
      await step(`P${pi + 1} vai ao caixote 5`, ...g({ x: CR1 - 50, jump: [[2860, 'single']], jtol: 20, peace: true }, { x: 2600, peace: true }), (s) => s.pl[pi].alive && Math.abs(s.pl[pi].x - (CR1 - 50)) < 30, 12000);
      const f0 = await fr();
      await goals(...g({ x: 3900, sprint: true, jump: [[3000, 'double']], jtol: 14, jafter: 40, stuckJump: false, peace: true }, { x: 2600, peace: true }));
      let maxX = 0, dead = false;
      for (let q = 0; q < 40; q++) { await L.sleep(150); const s = await S(); maxX = Math.max(maxX, s.pl[pi].x); if (!s.pl[pi].alive) { dead = true; break; } if (s.pl[pi].x > 3640 && s.pl[pi].g) break; }
      const dash = await p.evaluate(() => window.__r.dash);
      const s = await S();
      tries.push({ pi: pi + 1, maxX, caiu: dead, passou: s.pl[pi].x > 3640, dash });
      note(`  tentativa ${k + 1}: P${pi + 1} (${s.pl[pi].form}) chegou a x${maxX} (o caixote 17 começa em 3648) · ${dead ? 'caiu na água (balão)' : s.pl[pi].x > 3640 ? 'PASSOU' : 'parou'} · arrancada (dashUntil) ${JSON.stringify(dash)}`);
      if (k === 0) await L.shot(p, `volta4/${tag}-pulo`);
      await goals({ x: 2620 }, { x: 2590 });
      await L.sleep(1500);
    }
    note(`  RESUMO sem passe: ${tries.filter((t) => t.passou).length} de ${tries.length} passaram · arrancadas ${JSON.stringify(await p.evaluate(() => window.__r.dash))}`);
  } else {
    // P1 pega o leque.
    for (let k = 0; k < 5 && !/lizard/.test((await S()).pl[0].form); k++) {
      st = await S();
      const it = st.items.find((i) => i.kind === 'crest');
      if (!it) { note('  sem leque no chão'); await L.sleep(1000); continue; }
      await step(`c2: P1 vai ao leque (x${it.x})`, { x: it.x }, { x: 2590 }, (s) => Math.abs(s.pl[0].x - it.x) < 12, 6000);
      for (let q = 0; q < 4 && !/lizard/.test((await S()).pl[0].form); q++) { await goals({ x: it.x, pick: true }, { x: 2590 }); await L.sleep(350); await goals({ x: it.x }, { x: 2590 }); await L.sleep(250); }
    }
    st = await S();
    note(`  P1 virou: ${st.pl[0].form}`);
    let ok = false;
    for (let tr = 0; tr < 4 && !ok; tr++) {
      ok = await step('c2: P2 sobe no caixote 5', { x: 2700 }, { x: CR1, jump: [[2850, 'single']], jtol: 20 }, (s) => s.pl[1].alive && Math.abs(s.pl[1].x - CR1) < 50 && s.pl[1].g && s.pl[1].feet < 485, 9000);
      if (!ok) await step('c2: P2 de volta na margem', { x: 2700 }, { x: 2650 }, (q) => q.pl[1].alive && q.pl[1].x < 2870 && q.pl[1].feet === 408, 15000);
    }
    ok = false;
    for (let tr = 0; tr < 3 && !ok; tr++)
      ok = await step('c2: P1 (lagarto) nada até o caixote 17', { x: CR2, jump: [[3560, 'double'], [3590, 'double'], [3620, 'double']], jtol: 22 }, { x: CR1 }, (s) => Math.abs(s.pl[0].x - CR2) < 55 && s.pl[0].g && s.pl[0].feet < 485 && Math.abs(s.pl[1].x - CR1) < 60, 25000);
    st = await S();
    await L.shot(p, `volta4/${tag}-antes-do-passe`);
    note(`  antes do passe: ${desc(st)} · ${JSON.stringify(await extra())}`);
    if (mode === 'perde') {
      // P1 joga; P2 desce do caixote para a margem (o passe, mirado no caixote, cai na água: o caixote não é sólido para o passe).
      const r0 = (await p.evaluate(() => window.__r.items.length));
      await goals({ x: CR2, reserve: true }, { x: 2600, peace: true }); await L.sleep(300); await goals({ x: CR2, noRevive: true }, { x: 2600, peace: true });
      let dropT = 0, dropF = 0, goneT = 0, goneF = 0, backT = 0, backF = 0, it0 = null;
      for (let q = 0; q < 300; q++) {
        await L.sleep(100);
        const s = await S();
        const R = await p.evaluate(() => window.__r.items);
        const f = await fr();
        if (!dropT && R.length > r0) { dropT = Date.now(); dropF = f; it0 = R[r0]; note(`  passe caiu: item ${JSON.stringify(it0)} · passes ${s.stats.passes} · quedas do passe ${s.stats.passDrops}`); await L.shot(p, `volta4/${tag}-leque-boiando`); }
        if (dropT && !goneT && !s.items.some((i) => i.kind === 'crest')) { goneT = Date.now(); goneF = f; note(`  leque sumiu: ${((goneF - dropF) / 60).toFixed(2)} s de jogo depois da queda`); }
        if (goneT && R.length > r0 + 1) { backT = Date.now(); backF = f; note(`  leque VOLTOU: ${JSON.stringify(R[r0 + 1])} · ${((backF - goneF) / 60).toFixed(2)} s de jogo (${((backT - goneT) / 1000).toFixed(1)} s reais) depois de sumir`); await L.sleep(500); await L.shot(p, `volta4/${tag}-leque-voltou`); break; }
      }
      if (!backT) note('  NÃO: o leque não voltou em 30 s');
    } else {
      let passed = false;
      for (let tr = 0; tr < 4 && !passed; tr++) {
        await goals({ x: CR2, reserve: true }, { x: CR1 }); await L.sleep(300); await goals({ x: CR2 }, { x: CR1 });
        for (let q = 0; q < 16; q++) { await L.sleep(200); st = await S(); if (/lizard/.test(st.pl[1].form)) break; if (q === 2 && tr === 0) await L.shot(p, `volta4/${tag}-passe-no-ar`); }
        passed = /lizard/.test(st.pl[1].form);
        note(`  passe ${tr + 1}: P1 ${st.pl[0].form} → P2 ${st.pl[1].form} · passes ${st.stats.passes} · quedas do passe ${st.stats.passDrops} · perfeitas ${st.stats.perfectCatches}`);
      }
      await L.sleep(1200);
      await L.shot(p, `volta4/${tag}-passe-pego`);
      ok = false;
      for (let tr = 0; tr < 4 && !ok; tr++) {
        ok = await step('c2: P1 sai do caixote 17 para a margem', { x: 3880, jump: [[3760, 'single']], jtol: 20 }, { x: CR1 }, (s) => s.pl[0].alive && s.pl[0].x > 3790 && s.pl[0].feet === 408, 9000);
        if (!ok) { const s = await S(); if (!s.pl[0].alive) await step('c2: P2 reanima P1', { x: 3880 }, { x: CR1 }, (q) => q.pl[0].alive, 15000); }
      }
      ok = await step('c2: P2 (lagarto) nada até a margem', { x: 3900 }, { x: 3860, jump: [[3560, 'double'], [3600, 'double'], [3740, 'single']], jtol: 25 }, both((x) => x.x > 3790 && x.g), 30000);
      st = await S();
      note(`  cenário 2 em ${(((await fr()) - c2f) / 60).toFixed(0)} s de jogo · passes ${st.stats.passes} · mortes ${st.stats.deaths} · quedas da dupla ${st.stats.wipes} · vidas ${st.lives}`);
      await L.sleep(4000);
      await L.shot(p, `volta4/${tag}-margem`);
    }
  }
  const R = await p.evaluate(() => window.__r);
  note(`  mortes (robô): ${JSON.stringify(await p.evaluate(() => window.__bot.deaths || []))}`);
  note(`  falas: ${JSON.stringify(R.says.map((s) => ({ who: s.who, text: s.text.slice(0, 40), sc: s.sc, x: s.x, forms: s.forms, passes: s.passes })))}`);
  note(`  erros de página: ${JSON.stringify(errs.filter((e) => !e.includes('404')))} · ${((Date.now() - T0) / 1000).toFixed(0)} s reais`);
  require('fs').writeFileSync(L.OUT + `volta4/${tag}-log.txt`, log.join('\n'));
  await b.close();
})();
