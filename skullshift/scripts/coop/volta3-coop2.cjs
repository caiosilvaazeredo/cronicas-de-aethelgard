// Volta 3 (R3): a fase coop_2 (O Vau da Maré) inteira com dois robôs que PASSAM A FORMA, sem teleporte.
// Uso: NODE_PATH=/opt/node-tools/node_modules BASE=http://localhost:5177 node volta3-coop2.cjs [diff] [desde_cenario]
// Os robôs são os controles de volta3-bot.cjs (cérebro 'goals'): o script dá a cada um um alvo (x), pulos marcados
// (x, simples ou duplo), PEGAR, RESERVA (passe), e espera a condição de cada passo. Reanimar é automático.
// Cenário 2 (o vau fundo): P1 mata o lagarto e pega a forma, P2 pula no 1º caixote, P1 nada até o 2º caixote e
// passa a forma (RESERVA) para P2 por cima da água; P1 (de volta goblin) pula do 2º caixote para a margem e P2
// (lagarto) nada até lá. Cenário 3: o lagarto segura a placa no fundo do vau enquanto o goblin passa o portão.
// Se um passo não fecha no prazo, o script tenta de novo (até 3 vezes) e, só então, anota AJUDA e teleporta.
const L = require('./lib.cjs');
const { installBot } = require('./volta3-bot.cjs');
const diff = process.argv[2] || 'normal';
const FROM = Number(process.argv[3] || 0);
const log = [];
const note = (m) => { log.push(m); console.log(m); };
let assists = 0;

(async () => {
  const { b, p, errs } = await L.open();
  await installBot(p, { brain: 'goals', tol: 10 });
  await L.startLevel(p, 'coop_2', diff, false);
  const T0 = Date.now();
  const goals = (a, c) => p.evaluate(([a, c]) => { window.__goals = [a, c]; }, [a, c]);
  const S = () => L.state(p);
  const extra = () => p.evaluate(() => { const g = window.__skullshift.scene.getScene('game'); return { tide: Math.round(g.level.tide), water: Math.round(g.level.waterY), crates: (g.sea?.crates ?? []).map((c) => Math.round(c.zone.y)), sw: g.players.map((f) => !!f.swimming), frame: g.coop.frame, restarts: window.__bot.restarts }; });
  const desc = (st) => st.pl.map((x, i) => `P${i + 1} ${x.form} x${x.x} pés${x.feet}${x.alive ? '' : ' (balão)'}`).join(' · ');
  async function step(name, a, c, until, ms = 30000) {
    await goals(a, c);
    const t0 = Date.now();
    let st;
    while (Date.now() - t0 < ms) {
      await L.sleep(150);
      st = await S();
      if (!st) continue;
      if (until(st)) { note(`  ok  ${name} (${((Date.now() - t0) / 1000).toFixed(1)} s) · ${desc(st)} · vidas ${st.lives}`); return true; }
    }
    note(`  NÃO ${name} em ${ms / 1000} s · ${desc(st)} · ${JSON.stringify(await extra())}`);
    return false;
  }
  async function assist(x, why) {
    assists++;
    const gy = await p.evaluate((x) => window.__skullshift.scene.getScene('game').level.groundY(x), x);
    for (const pi of [0, 1]) await L.teleport(p, pi, x - pi * 40, (gy ?? 408) - 2);
    note(`  AJUDA ${assists}: teleporte dos dois para x=${x} (${why})`);
  }
  const both = (fn) => (st) => st.pl.every((x, i) => x.alive && fn(x, i));
  const edge = async (sc) => {
    const ex = (sc + 1) * 1280 - 14;
    const ok = await step(`borda do cenário ${sc}`, { x: ex }, { x: ex - 24 }, (st) => st.screen === sc + 1, 25000);
    if (!ok) await assist(ex - 10, `borda ${sc}`);
    await L.shot(p, `volta3/coop2-c${sc + 1}-entrada`);
  };

  if (FROM > 0) {
    // Atalho do teste (anotado): começa no cenário FROM, passando as bordas por teleporte.
    for (let sc = 0; sc < FROM; sc++) {
      const ex = (sc + 1) * 1280 - 30;
      const gy = await p.evaluate((x) => window.__skullshift.scene.getScene('game').level.groundY(x), ex);
      for (const pi of [0, 1]) await L.teleport(p, pi, ex - pi * 20, gy - 2);
      await goals({ x: ex + 100 }, { x: ex + 80 });
      for (let i = 0; i < 40 && (await S()).screen === sc; i++) await L.sleep(200);
    }
    note(`  atalho: começou no cenário ${(await S()).screen}`);
  }
  // ---------------- cenário 0: o portão que um segura (placas t3/t9 antes, t13 depois) ----------------
  if (FROM <= 0) {
    await L.shot(p, 'volta3/coop2-c0-entrada');
    await step('c0: P2 na placa t3, P1 passa o portão t11 até a placa t13', { x: 864 }, { x: 224 }, (st) => st.pl[0].x > 850);
    await step('c0: P1 segura a placa t13, P2 passa', { x: 864 }, { x: 960 }, (st) => st.pl[1].x > 940);
    await edge(0);
  }
  // ---------------- cenário 1: o caixote e o paredão (lenta: escada t1 + tábuas h5) ----------------
  if (FROM <= 1) {
    // Tábuas h5: para na beira de cada tábua e pula para o meio da próxima (simples nos vãos de 1 tile, duplo no de 2).
    const hops = [[1440, 'single', 1600, 1536, 1664], [1636, 'double', 1856, 1792, 1920], [1892, 'single', 2048, 1984, 2112], [2084, 'double', 2300, 2208, 2528]];
    const planksFor = async (pi) => {
      for (const [sx, kind, tx, lo, hi] of hops) {
        const g = (o) => (pi === 0 ? [o, { x: 1320 }] : [{ x: 2330 }, o]);
        const st0 = await S();
        if (st0.pl[pi].x > hi - 10 && st0.pl[pi].feet < 200) continue;
        let ok = await step(`c1: P${pi + 1} para na beira (x${sx})`, ...g({ x: sx, stuckJump: false }), (s) => s.pl[pi].g && Math.abs(s.pl[pi].x - sx) < 12 && s.pl[pi].feet < 200, 6000);
        if (!ok) return false;
        ok = await step(`c1: P${pi + 1} pula (${kind}) para x${tx}`, ...g({ x: tx, jump: [[sx, kind]], jtol: 30, stuckJump: false }), (s) => s.pl[pi].g && s.pl[pi].x > lo && s.pl[pi].x < hi && s.pl[pi].feet < 200, 5000);
        if (!ok) return false;
      }
      return true;
    };
    let ok = false;
    for (let tr = 0; tr < 3 && !ok; tr++) {
      await step('c1: P1 sobe a escada (t1)', { x: 1376, climb: true }, { x: 1320 }, (st) => st.pl[0].feet <= 160, 15000);
      ok = await planksFor(0);
      if (!ok) { const s = await S(); if (!s.pl[0].alive) await step('c1: P2 reanima P1', { x: 1320 }, { x: 1320 }, (q) => q.pl[0].alive, 15000); }
    }
    ok = false;
    for (let tr = 0; tr < 3 && !ok; tr++) {
      await step('c1: P2 sobe a escada', { x: 2330 }, { x: 1376, climb: true }, (st) => st.pl[1].feet <= 160, 15000);
      ok = await planksFor(1);
      if (!ok) { const s = await S(); if (!s.pl[1].alive) await step('c1: P1 reanima P2', { x: 2330 }, { x: 2330 }, (q) => q.pl[1].alive, 15000); }
    }
    if (!ok) await assist(2300, 'paredão do c1');
    await step('c1: os dois no alto, batem no pirata', { x: 2480 }, { x: 2440 }, (st) => !st.en.some((e) => e.x > 2200 && e.x < 2560), 15000);
    await edge(1);
  }
  // ---------------- cenário 2: o vau fundo (passe do lagarto sobre a água) ----------------
  if (FROM <= 2) {
    const c2 = Date.now();
    const s0 = (await S()).stats;
    await step('c2: os dois descem para a margem', { x: 2680 }, { x: 2620 }, both((x) => x.feet === 408 && x.x > 2590), 12000);
    // O lagarto leva o 1º golpe, é empurrado para a água (perto do 1º caixote) e cospe de lá: quem está mais perto
    // vai até ele (na margem ou em cima do 1º caixote) e bate.
    const tk = Date.now();
    while (Date.now() - tk < 60000) {
      const s = await S();
      const lz = s.en.find((e) => e.id.includes('lizard'));
      if (!lz) break;
      const onCrate = lz.x > 2790;
      // Na margem: P1 pula por cima e bate de costas para a água (o golpe empurra o lagarto para a margem, e o
      // leque cai em terra; se ele morre na água o leque some — ver o relato).
      const gx = onCrate ? Math.max(2890, Math.min(3000, lz.x + 50)) : Math.min(2795, lz.x + 55);
      const jumps = onCrate ? [[2792, 'single']] : (s.pl[0].x < lz.x ? [[lz.x - 95, 'double']] : []);
      await goals({ x: gx, jump: jumps, jtol: 24 }, { x: 2620 });
      await L.sleep(400);
    }
    const sk = await S();
    note(`  ${sk.en.some((e) => e.id.includes('lizard')) ? 'NÃO' : 'ok '} c2: matam o lagarto da maré (${((Date.now() - tk) / 1000).toFixed(1)} s) · ${desc(sk)} · vidas ${sk.lives}`);
    if (!sk.pl[0].alive) await step('c2: P2 reanima P1', { x: 2650 }, { x: 2650 }, (q) => q.pl[0].alive, 15000);
    if (sk.pl[0].x > 2800) await step('c2: P1 volta do caixote para a margem', { x: 2700, jump: [[2900, 'double']], jtol: 30 }, { x: 2640 }, (q) => q.pl[0].x < 2790 && q.pl[0].feet === 408, 10000);
    let st = await S();
    note(`  itens no chão: ${JSON.stringify(st.items)}`);
    for (let k = 0; k < 4 && !/lizard/.test((await S()).pl[0].form); k++) {
      st = await S();
      const it = st.items.find((i) => i.kind === 'crest');
      if (!it) break;
      await step(`c2: P1 pega a forma do lagarto (x${it.x})`, { x: it.x, pick: false }, { x: 2620 }, (s) => Math.abs(s.pl[0].x - it.x) < 12, 6000);
      for (let q = 0; q < 4 && !/lizard/.test((await S()).pl[0].form); q++) { await goals({ x: it.x, pick: true }, { x: 2620 }); await L.sleep(350); await goals({ x: it.x }, { x: 2620 }); await L.sleep(250); }
    }
    st = await S();
    note(`  P1 virou: ${st.pl[0].form}`);
    await L.shot(p, 'volta3/coop2-c2-lagarto');
    const CR1 = 2944, CR2 = 3392;
    // P2 no 1º caixote (pulo simples da beira da margem).
    let ok = false;
    for (let tr = 0; tr < 4 && !ok; tr++) {
      ok = await step('c2: P2 pula no 1º caixote', { x: 2650 }, { x: CR1, jump: [[2792, 'single']], jtol: 20 }, (s) => s.pl[1].alive && Math.abs(s.pl[1].x - CR1) < 50 && s.pl[1].g && s.pl[1].feet < 485, 9000);
      if (!ok) { const s = await S(); if (!s.pl[1].alive) await step('c2: P1 reanima P2', { x: 2650 }, { x: 2650 }, (q) => q.pl[1].alive, 12000); await step('c2: P2 volta para a margem', { x: 2650 }, { x: 2700 }, (q) => q.pl[1].alive && q.pl[1].x < 2790 && q.pl[1].feet === 408, 8000); }
    }
    // P1 (lagarto) nada até o 2º caixote.
    ok = false;
    for (let tr = 0; tr < 3 && !ok; tr++) {
      ok = await step('c2: P1 (lagarto) nada até o 2º caixote', { x: CR2, jump: [[3300, 'double'], [3320, 'double'], [3350, 'double']], jtol: 22 }, { x: CR1 }, (s) => Math.abs(s.pl[0].x - CR2) < 55 && s.pl[0].g && s.pl[0].feet < 485 && Math.abs(s.pl[1].x - CR1) < 60, 20000);
    }
    st = await S();
    await L.shot(p, 'volta3/coop2-c2-antes-do-passe');
    note(`  antes do passe: ${desc(st)} · ${JSON.stringify(await extra())}`);
    // O passe: RESERVA de P1, a forma voa por cima da água até P2 no 1º caixote.
    let passed = false;
    for (let tr = 0; tr < 4 && !passed; tr++) {
      await goals({ x: CR2, reserve: true }, { x: CR1 }); await L.sleep(300); await goals({ x: CR2 }, { x: CR1 });
      for (let q = 0; q < 14; q++) { await L.sleep(200); st = await S(); if (/lizard/.test(st.pl[1].form)) break; if (q === 2) await L.shot(p, 'volta3/coop2-c2-passe-no-ar'); }
      passed = /lizard/.test(st.pl[1].form);
      note(`  passe ${tr + 1}: P1 ${st.pl[0].form} → P2 ${st.pl[1].form} · passes ${st.stats.passes} · quedas do passe ${st.stats.passDrops} · perfeitas ${st.stats.perfectCatches}`);
    }
    await L.shot(p, 'volta3/coop2-c2-passe-pego');
    // P1 (goblin) pula do 2º caixote para a margem; P2 (lagarto) nada até a margem.
    ok = false;
    for (let tr = 0; tr < 4 && !ok; tr++) {
      ok = await step('c2: P1 pula do 2º caixote para a margem', { x: 3700, jump: [[3440, 'double']], jtol: 20 }, { x: CR1 }, (s) => s.pl[0].alive && s.pl[0].x > 3610 && s.pl[0].feet === 408, 9000);
      if (!ok) {
        const s = await S();
        note(`  (P1 ${s.pl[0].alive ? 'não chegou' : 'caiu na água'}; volta pelo caminho que der)`);
        if (!s.pl[0].alive) await step('c2: P2 (lagarto) reanima P1', { x: 3392 }, { x: s.balloons[0]?.x ?? CR2 }, (q) => q.pl[0].alive, 15000);
        st = await S();
        if (st.pl[0].x < 3300) break;
      }
    }
    ok = await step('c2: P2 (lagarto) nada até a margem', { x: 3720 }, { x: 3680, jump: [[3560, 'double'], [3590, 'double']], jtol: 25 }, both((x) => x.x > 3610 && x.feet === 408), 25000);
    if (!ok) {
      st = await S();
      // O goblin que não alcançou a margem pode receber a forma de volta (passe de novo) e nadar.
      if (st.pl[0].x < 3610 && /lizard/.test(st.pl[1].form)) {
        note('  P1 ficou para trás: P2 passa a forma de volta e P1 nada');
        await goals({ x: st.pl[0].x }, { x: st.pl[1].x, reserve: true }); await L.sleep(300);
        ok = await step('c2: P1 (lagarto de novo) nada até a margem', { x: 3720, jump: [[3560, 'double'], [3590, 'double']], jtol: 25 }, { x: 3680 }, both((x) => x.x > 3610 && x.feet === 408), 25000);
      }
      if (!ok) await assist(3700, 'margem do c2');
    }
    st = await S();
    note(`  cenário 2 em ${((Date.now() - c2) / 1000).toFixed(0)} s · passes ${st.stats.passes - s0.passes} · mortes ${st.stats.deaths} · balões estourados ${st.stats.balloonPops} · quedas da dupla ${st.stats.wipes} · vidas ${st.lives}`);
    await edge(2);
  }
  // ---------------- cenário 3: a comporta (placa no fundo do vau; o lagarto segura debaixo d'água) ----------------
  if (FROM <= 3) {
    let st = await S();
    const liz = st.pl.findIndex((x) => /lizard/.test(x.form));
    const gob = liz === 1 ? 0 : 1;
    note(`  c3: lagarto = P${liz + 1}, goblin/gnomo = P${gob + 1}`);
    const G = (lizGoal, gobGoal) => (liz === 1 || liz < 0 ? [gobGoal, lizGoal] : [lizGoal, gobGoal]);
    if (liz >= 0) {
      await step('c3: o lagarto desce no fundo do vau e pisa na placa (x4512)', ...G({ x: 4512, jump: [] }, { x: 4060 }), (s) => Math.abs(s.pl[liz].x - 4512) < 20, 20000);
      let ok = await step('c3: o outro atravessa o vau na maré baixa e passa o portão t14', ...G({ x: 4512 }, { x: 4900, tide: 'low', waitX: 4070 }), (s) => s.pl[gob].x > 4880 && s.pl[gob].alive, 40000);
      if (!ok) await assist(4900, 'portão do c3');
      await step('c3: segura a placa t16 e o lagarto passa', ...G({ x: 4960 }, { x: 4896 }), (s) => s.pl[liz].x > 4940, 25000);
    } else {
      await step('c3 (sem lagarto): P2 na placa seca t1, P1 passa na maré baixa', { x: 4900, tide: 'low', waitX: 4070 }, { x: 3936 }, (s) => s.pl[0].x > 4880, 40000);
      await step('c3: P1 na placa t16, P2 passa', { x: 4896 }, { x: 4960, tide: 'low', waitX: 4070 }, (s) => s.pl[1].x > 4940, 40000);
    }
    await step('c3: batem no pirata', { x: 5060 }, { x: 5020 }, (s) => !s.en.some((e) => e.x > 4900 && e.x < 5120), 15000);
    await edge(3);
  }
  // ---------------- cenário 4: chave e porta ----------------
  {
    await step('c4: até a chave (t15)', { x: 6112 }, { x: 6040 }, (s) => Math.abs(s.pl[0].x - 6112) < 14, 15000);
    for (let k = 0; k < 6 && !(await S()).keyHeld; k++) { await goals({ x: 6112, pick: true }, { x: 6040 }); await L.sleep(300); await goals({ x: 6112 }, { x: 6040 }); await L.sleep(300); }
    note(`  chave na mão: ${(await S()).keyHeld}`);
    await L.shot(p, 'volta3/coop2-c4-chave');
    await goals({ x: 6334 }, { x: 6294 });
    for (let i = 0; i < 80; i++) { const a = await L.active(p); if (a.some((x) => x.startsWith('coop:'))) break; await L.sleep(300); }
  }
  const st = await S();
  if (st?.stats) note(`  métricas finais: ${JSON.stringify(st.stats)}`);
  await L.sleep(2500);
  await L.shot(p, 'volta3/coop2-fim');
  const rb = await p.evaluate(() => ({ jumps: window.__bot.jumps, stuck: window.__bot.stuckJumps, deaths: window.__bot.deaths, restarts: window.__bot.restarts }));
  note(`RESULTADO coop_2 (${diff}): cenas ${JSON.stringify(await L.active(p))} · ${((Date.now() - T0) / 1000).toFixed(0)} s reais · ajudas ${assists} · save ${await p.evaluate(() => localStorage.getItem('skullshift.coop.v1'))}`);
  note(`  robôs: ${JSON.stringify(rb)}`);
  note(`  erros de página: ${JSON.stringify(errs.filter((e) => !e.includes('404')))}`);
  require('fs').writeFileSync(L.OUT + `volta3/coop2-${diff}-log.txt`, log.join('\n'));
  await b.close();
})();
