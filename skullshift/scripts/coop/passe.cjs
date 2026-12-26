// Passe de forma: P1 vira aranha (matando a aranha saltadora do cenário 1) ou, se não der, por ajuda; RESERVA (R) passa para P2.
const L = require('./lib.cjs');
(async () => {
  const { b, p, errs } = await L.open();
  await L.startLevel(p, 'coop_1');
  await L.drive(p, [1268, 1248], { timeout: 9000 });
  await L.sleep(1500);
  // tenta matar a aranha e pegar a forma
  let st;
  for (let i = 0; i < 20; i++) {
    st = await L.state(p);
    const sp = st.en.find((e) => e.id.includes('spider'));
    if (!sp) break;
    await L.drive(p, [sp.x - 60, sp.x - 140], { timeout: 1500, attack: true });
  }
  await L.sleep(400); st = await L.state(p);
  console.log('itens no chão', JSON.stringify(st.items));
  const it = st.items[0];
  if (it) { await L.drive(p, [it.x, null], { timeout: 3000, attack: false, tol: 6 }); for (let i = 0; i < 4; i++) { await L.tap(p, 0, 'pick', 120); await L.sleep(300); } }
  st = await L.state(p);
  let viaAjuda = false;
  if (st.pl[0].form === 'goblin') { viaAjuda = true; await p.evaluate(() => { const g = window.__skullshift.scene.getScene('game'); g.transform(0, 'spider'); }); await L.sleep(800); }
  st = await L.state(p); console.log('P1 forma', st.pl[0].form, viaAjuda ? '(AJUDA)' : '(pegou do chão)');
  const res = [];
  for (const dx of [-120, -300, -460]) {
    await L.drive(p, [1700, 1700 + dx], { timeout: 4000, attack: false, tol: 10 });
    await L.sleep(400);
    st = await L.state(p);
    const holder = st.pl[0].form !== 'goblin' ? 0 : 1;
    const before = JSON.stringify(st.pl.map((x) => x.form));
    const s0 = st.stats;
    await L.tap(p, holder, 'reserve', 100);
    await L.sleep(1600);
    st = await L.state(p);
    res.push({ dist: Math.abs(dx), de: 'P' + (holder + 1), antes: before, depois: st.pl.map((x) => x.form), passes: st.stats.passes, quedas: st.stats.passDrops, perfeitas: st.stats.perfectCatches, itens: st.items.length });
    if (res.length === 1) await L.shot(p, '14-passe-pego');
  }
  console.log(JSON.stringify(res, null, 0));
  // passe com o parceiro em balão: deve ser negado
  console.log('erros', errs.filter((e) => !e.includes('404')));
  await b.close();
})();
