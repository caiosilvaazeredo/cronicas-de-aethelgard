// Volta 3: COOP ONLINE de ponta a ponta, duas abas do mesmo navegador ligadas pela sala (?online=local, o banco
// "de mentira" de src/net/localstore.ts, igual a tests/e2e/online-lobby.cjs) e WebRTC de verdade entre as abas.
// O ?online=local só funciona entre abas do MESMO contexto (localStorage + evento 'storage'); dois contextos não
// se enxergam. Por isso o save do coop é um só para as duas abas (ver o relato).
//
// Uso: NODE_PATH=/opt/node-tools/node_modules BASE=http://localhost:5177 node volta3-online.cjs <cenario> [orient]
//   cenario: sala  — só a sala (anfitrião escolhe COOP/fase/dificuldade, o convidado vê; troca e o convidado vê de novo)
//            hold  — sala + coop_boss no Difícil com robôs parados: a dupla cai até o fim de jogo e a fase recomeça
//                    (net.hold) nos dois; confere quadros e divergências
//            fim   — sala + coop_boss no Fácil com o robô forte (cada aba comanda o seu assento): vence, e os dois vão
//                    para o coop (anfitrião: final → mapa; convidado: mapa)
//   orient: paisagem (1280×720, padrão) | retrato (720×1280)
const { chromium } = require('playwright');
const { installBot } = require('./volta3-bot.cjs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const BASE = process.env.BASE || 'http://localhost:5177';
const URL = BASE + '/?lang=pt-BR&online=local';
const scen = process.argv[2] || 'sala';
const orient = process.argv[3] || 'paisagem';
const OUT = __dirname + '/../../validacao/coop/v1/volta3/';
const tag = `online-${scen}-${orient}`;
const log = [];
const note = (m) => { log.push(m); console.log(m); };
const WANT = { sala: ['coop_2', 'normal'], hold: ['coop_boss', 'hard'], fim: ['coop_boss', 'easy'] }[scen];

(async () => {
  const b = await chromium.launch({ args: ['--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
  const vp = orient === 'retrato' ? { width: 720, height: 1280 } : { width: 1280, height: 720 };
  const ctx = await b.newContext({ viewport: vp, locale: 'pt-BR' });
  const pages = [await ctx.newPage(), await ctx.newPage()];
  const errs = [];
  pages.forEach((p, i) => p.on('pageerror', (e) => errs.push(`[${i}] ${e.message}`)));
  pages.forEach((p, i) => p.on('console', (m) => { if (m.type() === 'error' && !/404|Texture key/.test(m.text())) errs.push(`[${i}] console: ${m.text().slice(0, 160)}`); }));
  const shot = (i, n) => pages[i].screenshot({ path: OUT + `${tag}-${n}.png` });
  const ev = (i, fn, a) => pages[i].evaluate(fn, a);
  const online = (i) => ev(i, () => { const s = window.__skullshift.scene.getScene('online'); return { stage: s.stage, status: s.status?.text, room: s.roomText?.text, mode: s.mode, level: s.coopLevel, diff: s.diff, row: s.row, code: s.room?.code }; });
  const scenes = (i) => ev(i, () => window.__skullshift.scene.getScenes(true).map((s) => s.scene.key + (s.stage ? ':' + s.stage : '')));
  const fail = async (why) => { note('FALHOU: ' + why + ' · ' + JSON.stringify(errs.slice(0, 5))); await shot(0, 'falhou-0').catch(() => {}); await shot(1, 'falhou-1').catch(() => {}); end(1); };
  const end = (code = 0) => { require('fs').writeFileSync(OUT + `${tag}-log.txt`, log.join('\n')); b.close().then(() => process.exit(code)); };
  const waitFor = async (i, fn, arg, ms, why) => { try { await pages[i].waitForFunction(fn, arg, { timeout: ms }); } catch { await fail(why); } };

  for (const p of pages) await p.goto(URL);
  for (let i = 0; i < 2; i++) await waitFor(i, () => window.__skullshift?.scene.isActive('menu'), null, 240000, 'menu não abriu');
  // Save do coop do anfitrião (o mesmo nas duas abas: mesmo contexto): fases 1–3 feitas, chefe liberado.
  await ev(0, () => { localStorage.removeItem('skullshift.netdev'); localStorage.setItem('skullshift.coop.v1', JSON.stringify({ v: 1, done: ['coop_1', 'coop_2', 'coop_3'], diff: 'easy', seenIntro: true })); });
  for (let i = 0; i < 2; i++) await ev(i, () => window.__skullshift.scene.getScene('menu').scene.start('online'));
  for (let i = 0; i < 2; i++) await waitFor(i, () => window.__skullshift.scene.isActive('online'), null, 10000, 'tela online não abriu');
  await sleep(500);
  if (scen === 'sala') await shot(0, '0-inicio');

  // Anfitrião: CRIAR SALA (C), COOP (→ na linha do modo), fase e dificuldade (↓ e ◀ ▶).
  await pages[0].keyboard.press('c');
  await waitFor(0, () => !!window.__skullshift.scene.getScene('online').room?.code, null, 15000, 'sala não foi criada');
  let o0 = await online(0);
  note(`sala ${o0.code} · modo inicial ${o0.mode} · linha ${o0.row}`);
  await pages[0].keyboard.press('ArrowRight');
  o0 = await online(0);
  note(`→ na linha do modo: ${o0.mode} (fase ${o0.level}, ${o0.diff})`);
  if (o0.mode !== 'coop') await fail('o anfitrião não trocou para COOP');
  await pages[0].keyboard.press('ArrowDown');
  for (let k = 0; k < 6 && (await online(0)).level !== WANT[0]; k++) { await pages[0].keyboard.press('ArrowRight'); await sleep(120); }
  await pages[0].keyboard.press('ArrowDown');
  for (let k = 0; k < 4 && (await online(0)).diff !== WANT[1]; k++) { await pages[0].keyboard.press('ArrowRight'); await sleep(120); }
  o0 = await online(0);
  note(`anfitrião escolheu: ${o0.mode} · ${o0.level} · ${o0.diff} (linha ${o0.row})`);
  if (o0.level !== WANT[0] || o0.diff !== WANT[1]) await fail('a escolha do anfitrião não ficou ' + WANT.join('/'));
  await shot(0, '1-anfitriao-escolhendo');

  // Convidado: ENTRAR COM CÓDIGO (E), digita e confirma.
  await pages[1].keyboard.press('e');
  await sleep(300);
  await pages[1].keyboard.type(o0.code.toLowerCase(), { delay: 50 });
  await pages[1].keyboard.press('Enter');
  await waitFor(0, () => /ping/.test(window.__skullshift.scene.getScene('online').status?.text ?? ''), null, 60000, 'quem criou não viu o amigo entrar (WebRTC entre as abas?)');
  await waitFor(1, () => /COOP/.test(window.__skullshift.scene.getScene('online').roomText?.text ?? ''), null, 15000, 'o convidado não viu a escolha COOP');
  const o1 = await online(1);
  o0 = await online(0);
  note(`anfitrião: "${o0.status}" · convidado: "${o1.status}" · convidado vê: ${JSON.stringify(o1.room)}`);
  await sleep(600);
  await shot(0, '2-anfitriao-pronto');
  await shot(1, '2-convidado-ve-escolha');
  if (scen === 'sala') {
    // Troca a dificuldade depois que o convidado entrou: ele tem que ver a nova.
    await pages[0].keyboard.press('ArrowRight');
    await sleep(800);
    const n0 = await online(0), n1 = await online(1);
    note(`troca depois de ligado: anfitrião ${n0.diff} · convidado vê ${JSON.stringify(n1.room)}`);
    await shot(1, '3-convidado-ve-troca');
    // Volta para VERSUS: o convidado vê VERSUS.
    await pages[0].keyboard.press('ArrowUp'); await pages[0].keyboard.press('ArrowUp'); await pages[0].keyboard.press('ArrowRight');
    await sleep(800);
    note(`anfitrião volta para ${(await online(0)).mode} · convidado vê ${JSON.stringify((await online(1)).room)}`);
    await shot(0, '4-anfitriao-versus'); await shot(1, '4-convidado-versus');
    note(`erros de página: ${JSON.stringify(errs)}`);
    return end(0);
  }

  // COMEÇAR (ENTER) no anfitrião: as duas abas entram no coop.
  if (scen === 'fim') await Promise.all(pages.map((p) => installBot(p, { brain: 'boss', strong: true, lead: 34 })));
  if (scen === 'hold') await Promise.all(pages.map((p) => installBot(p, { brain: 'passive' })));
  await pages[0].keyboard.press('Enter');
  for (let i = 0; i < 2; i++) await waitFor(i, () => { const g = window.__skullshift.scene.getScene('game'); return g?.sys.isActive() && !!g.net && !!g.coop; }, null, 90000, 'a fase coop não começou nas duas');
  const info = (i) => ev(i, () => { const g = window.__skullshift.scene.getScene('game'); const n = g.net; const s = g.coop?.state;
    return { seat: n?.seat, frame: n?.lock.frame, delay: n?.lock.delay, desyncs: n?.desyncs.length, mode: g.mode, level: g.coopArgs?.level, diff: g.coopArgs?.diff, seed: g.coopArgs?.seed, screen: g.screen, lives: s?.lives, wipes: s?.stats.wipes, hp: s?.boss?.hp, chars: g.players.map((f) => f.def.id), banner: g.ui?.bannerText?.text ?? null, ended: g.ended, cf: g.coop?.frame }; });
  await sleep(3000);
  let a = await info(0), c = await info(1);
  note(`começou: anfitrião ${JSON.stringify(a)}`);
  note(`         convidado ${JSON.stringify(c)}`);
  if (a.level !== WANT[0] || c.level !== WANT[0] || a.diff !== c.diff || a.seed !== c.seed) await fail('as duas abas não estão na mesma fase/dificuldade/semente');
  await shot(0, '5-jogo-anfitriao'); await shot(1, '5-jogo-convidado');

  const T0 = Date.now();
  const LIM = Number(process.env.LIM || (scen === 'hold' ? 900 : 1500)) * 1000;
  let restarted = false, lastWipes = 0, lastLog = 0, sawCaiu = false, won = false;
  const seen = [[], []];
  while (Date.now() - T0 < LIM) {
    await sleep(400);
    const sc = await Promise.all([0, 1].map(scenes));
    for (const i of [0, 1]) { const k = JSON.stringify(sc[i]); if (seen[i][seen[i].length - 1] !== k) seen[i].push(k); }
    if (scen === 'fim' && sc.every((x) => x.some((k) => k.startsWith('coop:')))) { won = true; break; }
    if (scen === 'fim' && sc.some((x) => x.some((k) => k.startsWith('coop:') || k.startsWith('menu')))) { if (!won) note(`  uma aba saiu do jogo: ${JSON.stringify(sc)}`); won = true; await sleep(4000); break; }
    if (!sc.every((x) => x.includes('game'))) continue;
    a = await info(0).catch(() => a); c = await info(1).catch(() => c);
    if (a.desyncs || c.desyncs) { note(`DIVERGÊNCIA: ${JSON.stringify([a, c])}`); await shot(0, 'divergiu-0'); await shot(1, 'divergiu-1'); break; }
    if (a.wipes > lastWipes) { lastWipes = a.wipes; note(`  queda da dupla ${a.wipes} · vidas ${a.lives} (convidado: ${c.wipes} quedas, ${c.lives} vidas) · quadro ${a.frame}/${c.frame}`); if (a.wipes === 1) { await shot(0, '6-queda-anfitriao'); await shot(1, '6-queda-convidado'); } }
    const bt = await Promise.all([0, 1].map((i) => ev(i, () => (window.__bot.banners || []).filter((x) => /dupla caiu/i.test(x.t)).length)));
    if (!sawCaiu && bt[0] > 0) { sawCaiu = true; await shot(0, '7-dupla-caiu-anfitriao'); await shot(1, '7-dupla-caiu-convidado'); note(`  fim de jogo ("A dupla caiu") nas abas: ${bt} · quadro ${a.frame}/${c.frame}`); }
    if (scen === 'hold' && sawCaiu && a.cf < 400 && c.cf < 400 && a.lives === 4 && c.lives === 4) {
      restarted = true;
      note(`  recomeçou (logo depois): anfitrião ${JSON.stringify(a)}`);
      note(`                           convidado ${JSON.stringify(c)}`);
      await sleep(3000);
      await shot(0, '8-recomecou-anfitriao'); await shot(1, '8-recomecou-convidado');
      // Depois do recomeço, os robôs passam a lutar de verdade por um tempo (a sessão continua a mesma).
      await Promise.all(pages.map((p) => installBot(p, { brain: 'boss', strong: true, lead: 34 })));
      await sleep(60000);
      a = await info(0); c = await info(1);
      note(`  60 s depois do recomeço: anfitrião quadro ${a.frame} divergências ${a.desyncs} troll ${a.hp} tela ${a.screen} · convidado quadro ${c.frame} divergências ${c.desyncs} troll ${c.hp} tela ${c.screen}`);
      await shot(0, '9-luta-depois-anfitriao'); await shot(1, '9-luta-depois-convidado');
      break;
    }
    if (Date.now() - lastLog > 30000) { lastLog = Date.now(); note(`  ${((Date.now() - T0) / 1000).toFixed(0)} s · quadro ${a.frame}/${c.frame} · tela ${a.screen}/${c.screen} · vidas ${a.lives}/${c.lives} · troll ${a.hp}/${c.hp} · divergências ${a.desyncs}/${c.desyncs} · "dupla caiu" ${bt}`); }
  }
  note(`cenas (anfitrião): ${seen[0].join(' → ')}`);
  note(`cenas (convidado): ${seen[1].join(' → ')}`);
  if (scen === 'fim') {
    // Anfitrião: final (COOP_ENDING) → mapa; convidado: mapa. Avança as falas do final no anfitrião.
    for (let k = 0; k < 80; k++) {
      const s0 = await scenes(0), s1 = await scenes(1);
      if (k === 2) { await shot(0, '9-fim-anfitriao'); await shot(1, '9-fim-convidado'); }
      if (s0.includes('coop:map') && s1.includes('coop:map')) break;
      if (s0.includes('coop:ending') && k > 4 && k % 3 === 0) await pages[0].keyboard.press('Enter');
      await sleep(500);
    }
    const s0 = await scenes(0), s1 = await scenes(1);
    note(`no fim: anfitrião ${JSON.stringify(s0)} · convidado ${JSON.stringify(s1)} · save ${await ev(0, () => localStorage.getItem('skullshift.coop.v1'))}`);
    await shot(0, '10-mapa-anfitriao'); await shot(1, '10-mapa-convidado');
    const tx = await Promise.all([0, 1].map((i) => ev(i, () => window.__bot.popTexts.map((x) => x.t).filter((t) => /APAROU|queda|^\+/.test(t)).length)));
    note(`resultado: ${won ? 'venceu' : 'não venceu'} em ${((Date.now() - T0) / 1000).toFixed(0)} s · avisos ${tx}`);
  }
  if (scen === 'hold') note(`resultado: recomeço ${restarted ? 'OK' : 'NÃO visto'}`);
  note(`erros de página: ${JSON.stringify(errs)}`);
  end(0);
})();
