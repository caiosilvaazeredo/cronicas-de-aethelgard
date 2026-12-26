// Menu → COOP → dupla → mapa no computador e no celular (em pé e deitado); história e versus rápidos.
const L = require('./lib.cjs');
async function flow(tag, opts) {
  const { b, p, errs } = await L.open(opts);
  const kb = p.keyboard; const out = { tag };
  const tapMid = async () => { const v = p.viewportSize(); await p.mouse.click(v.width / 2, v.height / 2); };
  // título → modos
  if (opts.mobile) await tapMid(); else await kb.press('Enter');
  await L.sleep(900);
  await L.shot(p, `${tag}-menu-modos`);
  // escolhe COOP: pelo jogo (índice 2 da lista)
  await p.evaluate(() => { const m = window.__skullshift.scene.getScene('menu'); m.start(2); });
  await L.sleep(1500); out.after = await L.active(p);
  for (let i = 0; i < 30; i++) { const a = await L.active(p); if (a.includes('coop:team')) break; if (opts.mobile) await tapMid(); else await kb.press('Enter'); await L.sleep(450); if (i === 1) await L.shot(p, `${tag}-abertura`); }
  out.team = await L.active(p);
  const cs = () => p.evaluate(() => { const c = window.__skullshift.scene.getScene('coop'); return { devices: c.devices, diff: c.diff, texts: c.children.list.filter((o) => o.text).map((o) => o.text).join(' | ').slice(0, 600) }; });
  out.teamInfo = await cs();
  await L.shot(p, `${tag}-dupla`);
  await p.evaluate(() => window.__skullshift.scene.getScene('coop').confirmTeam());
  await L.sleep(1200); out.map = await L.active(p); out.mapInfo = (await cs()).texts;
  await L.shot(p, `${tag}-mapa`);
  if (opts.mobile) {
    await p.evaluate(() => window.__skullshift.scene.getScene('coop').enter());
    await L.sleep(1000);
    for (let i = 0; i < 25; i++) { const a = await L.active(p); if (a.includes('game')) break; await tapMid(); await L.sleep(450); }
    await L.sleep(4000); out.game = await L.active(p);
    await L.shot(p, `${tag}-fase`);
    out.ctrl = await p.evaluate(() => { const g = window.__skullshift.scene.getScene('game'); return g?.devices; });
  }
  out.errs = errs.filter((e) => !e.includes('404'));
  await b.close();
  return out;
}
async function story() {
  const { b, p, errs } = await L.open({ clear: false });
  await p.evaluate(async () => { const m = await import('/src/game/progress.ts'); m.setFreePlay?.(true); window.__skullshift.scene.getScene('menu').scene.start('loading', { next: 'game', data: { mode: 'story', devices: ['kb-full'], level: 1 } }); });
  await p.waitForFunction(() => window.__skullshift.scene.getScene('game')?.players?.length >= 1, null, { timeout: 90000 });
  await L.sleep(3000);
  const kb = p.keyboard; await kb.down('d');
  for (let i = 0; i < 30; i++) { await kb.press('j'); await L.sleep(200); if (i % 6 === 0) { await kb.down('w'); await L.sleep(250); await kb.up('w'); } }
  await kb.up('d');
  const r = await p.evaluate(() => { const g = window.__skullshift.scene.getScene('game'); return { mode: g.mode, n: g.players.length, coop: !!g.coop, x: Math.round(g.players[0].x), char: g.players[0].def.id, screen: g.screen, reserveOn: g.reserveOn }; });
  await L.shot(p, 'historia-fase1');
  await b.close();
  return { ...r, errs: errs.filter((e) => !e.includes('404')) };
}
async function versus() {
  const { b, p, errs } = await L.open({ clear: false });
  await p.evaluate(() => window.__skullshift.scene.getScene('menu').scene.start('loading', { next: 'game', data: { mode: 'versus', devices: ['kb-left', 'kb-right'], level: 0 } }));
  await p.waitForFunction(() => window.__skullshift.scene.getScene('game')?.players?.length === 2, null, { timeout: 90000 });
  await L.sleep(3000);
  for (let i = 0; i < 25; i++) { await L.tap(p, 0, 'right', 150); await L.tap(p, 0, 'attack', 60); await L.tap(p, 1, 'left', 150); await L.tap(p, 1, 'attack', 60); }
  const r = await p.evaluate(() => { const g = window.__skullshift.scene.getScene('game'); return { mode: g.mode, coop: !!g.coop, chars: g.players.map((f) => f.def.id), feet: g.players.map((f) => Math.round(f.feet)), alive: g.players.map((f) => f.alive), reserveOn: g.reserveOn, chaos: !!g.chaos }; });
  await L.shot(p, 'versus-partida');
  await b.close();
  return { ...r, errs: errs.filter((e) => !e.includes('404')) };
}
(async () => {
  const which = process.argv[2] || 'all';
  if (which === 'all' || which === 'pc') console.log(JSON.stringify(await flow('pc', {})));
  if (which === 'all' || which === 'em-pe') console.log(JSON.stringify(await flow('cel-em-pe', { mobile: true })));
  if (which === 'all' || which === 'deitado') console.log(JSON.stringify(await flow('cel-deitado', { mobile: true, landscape: true })));
  if (which === 'all' || which === 'historia') console.log('historia', JSON.stringify(await story()));
  if (which === 'all' || which === 'versus') console.log('versus', JSON.stringify(await versus()));
})();
