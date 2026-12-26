// e2e do coop v1: joga uma fase com dois robôs de teclado. Uso: node e2e-coop.cjs coop_1 [diff]
// Cada cenário: os dois andam para a direita (pulam quando travam, batem no que está perto). Portões com
// placa: P2 segura a placa segura, P1 passa e segura a do outro lado, P2 passa. Se travar > LIMIT ms, o
// testador ajuda (teleporte, anotado como "ajuda"). Chave: P1 pega (PEGAR) e leva à porta.
const L = require('./lib.cjs');
const level = process.argv[2] || 'coop_1';
const diff = process.argv[3] || 'normal';
const LIMIT = Number(process.env.LIMIT || 30000);
const X = L.tileX;
const GATES = { coop_1: { 4: [12, 3, 14] }, coop_2: { 0: [11, 3, 13], 3: [14, 1, 16] }, coop_3: { 4: [12, 4, 14] } };
const KEY = { coop_1: [4, 16, 18], coop_2: [4, 15, 18], coop_3: [4, 16, 18] };
const log = [];
const note = (m) => { log.push(m); console.log(m); };
const ground = (p, x) => p.evaluate((x) => window.__skullshift.scene.getScene('game').level.groundY(x), x);
async function assist(p, x, why) {
  for (const pi of [0, 1]) { const gx = x + (pi ? -40 : 0); const gy = (await ground(p, gx)) ?? 472; await L.teleport(p, pi, gx, gy - 2); }
  note(`  AJUDA: teleporte dos dois para x=${x} (${why})`);
}
async function reviveIfNeeded(p) {
  const st = await L.state(p);
  for (const pi of [0, 1]) if (!st.pl[pi].alive && st.balloons[pi] && st.pl[1 - pi].alive) {
    const r = await L.revive(p, 1 - pi);
    note(`  balão de P${pi + 1}: reanimar por P${2 - pi} → ${r.ok ? 'ok' : 'falhou'}`);
  }
}
(async () => {
  const { b, p, errs } = await L.open();
  const T0 = Date.now();
  await L.startLevel(p, level, diff);
  let st = await L.state(p);
  const nScreens = await p.evaluate(() => window.__skullshift.scene.getScene('game').level.def?.screens?.length ?? window.__skullshift.scene.getScene('game').def?.screens?.length);
  note(`${level} (${diff}) — ${nScreens} cenários, vidas ${st.lives}, P2 ${JSON.stringify(st.pl[1])}`);
  const boss = level === 'coop_boss';
  let restarts = 0;
  for (let sc = 0; sc < (nScreens || 5); sc++) {
    const t1 = Date.now();
    st = await L.state(p);
    if (st.screen !== sc) { note(`  cenário esperado ${sc}, está em ${st.screen} (fase recomeçou?)`); if (++restarts > 1) break; sc = st.screen; }
    await L.shot(p, `${level}-c${sc}-entrada`);
    const g = GATES[level]?.[sc];
    const last = sc === (nScreens - 1);
    if (g) {
      const [gate, safe, far] = g;
      let r = await L.drive(p, [X(sc, gate) - 70, X(sc, safe)], { timeout: LIMIT });
      note(`  portão t${gate}: P2 na placa segura t${safe} (${r.ok ? 'ok' : 'falhou'}, ${r.ms} ms)`);
      await L.sleep(500);
      r = await L.drive(p, [X(sc, far), X(sc, safe)], { timeout: 12000 });
      note(`  P1 passou o portão com P2 na placa: ${r.ok ? 'sim' : 'NÃO'} (x P1 ${r.st.pl[0].x}, alvo ${X(sc, far)})`);
      if (!r.ok) { await L.shot(p, `${level}-c${sc}-portao-travado`); await assist(p, X(sc, far), 'portão'); }
      r = await L.drive(p, [X(sc, far), X(sc, far) - 60], { timeout: 15000 });
      note(`  P2 passou com P1 na placa do outro lado: ${r.ok ? 'sim' : 'NÃO'} (x P2 ${r.st.pl[1].x})`);
      if (!r.ok) await assist(p, X(sc, far), 'portão (P2)');
      await L.shot(p, `${level}-c${sc}-portao-passou`);
    }
    if (last && KEY[level]) {
      const [ks, kt, dt] = KEY[level];
      let r = await L.drive(p, [X(ks, kt), X(ks, kt) - 70], { timeout: LIMIT });
      for (let i = 0; i < 6 && !(await L.state(p)).keyHeld; i++) { await L.tap(p, 0, 'pick', 120); await L.sleep(250); }
      st = await L.state(p); note(`  chave: P1 pegou? ${st.keyHeld}`);
      if (!st.keyHeld) { for (let i = 0; i < 6 && !(await L.state(p)).keyHeld; i++) { await L.drive(p, [null, X(ks, kt)], { timeout: 3000 }); await L.tap(p, 1, 'pick', 120); await L.sleep(250); } note(`  chave: P2 pegou? ${(await L.state(p)).keyHeld}`); }
      await L.shot(p, `${level}-c${sc}-chave`);
      r = await L.drive(p, [X(ks, dt) + 30, X(ks, dt) - 10], { timeout: 15000, onTick: (s) => s.ended || !s.scenes.includes('game') });
      for (let i = 0; i < 30; i++) { st = await L.state(p); if (!st || st.ended) break; await L.sleep(200); }
      note(`  porta: fim=${!st || st.ended}`);
      break;
    }
    if (boss && sc === 1) break;
    // Anda para a borda de saída; reanima quem cair; ajuda se travar.
    const edge = (sc + 1) * 1280 - 12;
    let moved = false; let deadline = Date.now() + LIMIT;
    while (Date.now() < deadline) {
      await L.drive(p, [edge, edge - 20], { timeout: 6000, onTick: (s) => s.screen !== sc || s.pl.some((x) => !x.alive) });
      st = await L.state(p);
      if (st.screen !== sc) { moved = true; break; }
      if (st.pl.some((x) => !x.alive)) await reviveIfNeeded(p);
    }
    if (!moved) {
      st = await L.state(p);
      await L.shot(p, `${level}-c${sc}-travado`);
      note(`  cenário ${sc}: travou (P1 x${st.pl[0].x} pés${st.pl[0].feet} ${st.pl[0].form}, P2 x${st.pl[1].x} pés${st.pl[1].feet} ${st.pl[1].form})`);
      await assist(p, edge - 30, `cenário ${sc}`);
      for (let i = 0; i < 40 && (await L.state(p)).screen === sc; i++) { await L.drive(p, [edge, edge - 10], { timeout: 1500 }); }
    }
    st = await L.state(p);
    note(`  cenário ${sc} → ${st.screen} em ${((Date.now() - t1) / 1000).toFixed(1)} s · vidas ${st.lives} · mortes ${st.stats.deaths} · balões estourados ${st.stats.balloonPops} · degraus ${st.stats.steps} · passes ${st.stats.passes} · puxões ${st.stats.pulls}`);
  }
  if (boss) {
    await L.sleep(2500);
    const t2 = Date.now(); let lastHp = null; let hpLog = [];
    while (Date.now() - t2 < Number(process.env.BOSS_MS || 240000)) {
      st = await L.state(p);
      if (!st || st.ended || !st.scenes.includes('game')) break;
      const bs = st.boss; const bx = await p.evaluate(() => { const g = window.__skullshift.scene.getScene('game'); const v = g.coop?.boss?.sim?.view?.(); return v ? [Math.round(v.x), g.coop.state.boss?.facing ?? -1, Math.round(v.top), g.coop.boss.sim.phase] : null; });
      if (st.screen === 0) { await L.drive(p, [1268, 1248], { timeout: 3000 }); continue; }
      if (st.pl.some((x) => !x.alive)) { await reviveIfNeeded(p); continue; }
      if (!bx) { await L.sleep(300); continue; }
      if (bs && bs.hp !== lastHp) { hpLog.push([Math.round((Date.now() - t2) / 1000), bs.hp]); lastHp = bs.hp; }
      // P1 prende a frente (defende), P2 vai às costas e bate.
      const front = bx[0] + bx[1] * 150, back = bx[0] - bx[1] * 70;
      const cl = (x) => Math.max(1300, Math.min(2540, x));
      await L.drive(p, [cl(front), cl(back)], { timeout: 900, tol: 24, attack: false });
      await L.face?.(p);
      await L.down(p, 1, 'attack'); await L.sleep(70); await L.up(p, 1, 'attack'); await L.sleep(120); await L.down(p, 1, 'attack'); await L.sleep(70); await L.up(p, 1, 'attack');
      await L.down(p, 0, 'attack'); await L.sleep(70); await L.up(p, 0, 'attack');
      if (st.pl.some((x) => !x.alive)) await reviveIfNeeded(p);
      if (hpLog.length === 2 || hpLog.length === 8) await L.shot(p, 'coop_boss-luta-' + hpLog.length);
    }
    st = await L.state(p);
    note(`  chefe: vida ao longo do tempo ${JSON.stringify(hpLog)} · fim=${!st || st.ended} · estado ${JSON.stringify(st?.boss)?.slice(0, 300)}`);
  }
  await L.sleep(3000);
  await L.shot(p, `${level}-fim`);
  note(`  cenas ao fim: ${JSON.stringify(await L.active(p))} · save: ${await p.evaluate(() => localStorage.getItem('skullshift.coop.v1'))}`);
  st = await L.state(p);
  if (st?.stats) note(`  métricas: ${JSON.stringify(st.stats)}`);
  note(`  tempo total ${((Date.now() - T0) / 1000).toFixed(0)} s · erros de página: ${JSON.stringify(errs.filter((e) => !e.includes('404')))}`);
  require('fs').writeFileSync(L.OUT + `${level}-log.txt`, log.join('\n'));
  await b.close();
})();
