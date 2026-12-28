/**
 * e2e do COOP ONLINE (rodada 2, MR2-02 / MPJ2-11), como dois jogadores fariam, pela sala de verdade:
 *  1. Aba 0 cria a sala, escolhe COOP (a fase vem a primeira não vencida do save dela: coop_2, com caixotes);
 *     aba 1 entra com o código e tem que VER a escolha ("COOP · FASE 2 …") antes do COMEÇAR.
 *  2. coop_2 roda com dois robôs de teclado (cada aba comanda o seu boneco); 0 diferenças de resumo e os
 *     caixotes (chão que se pisa) na mesma altura nos dois, quadro a quadro amostrado.
 *  3. Queda/recomeço: no MESMO quadro do lockstep, nas duas abas, a dupla fica com 1 vida e os dois caem
 *     (injeção do testador, igual nos dois lados, então não quebra o determinismo); a fase recomeça com a
 *     mesma sessão e continua sem divergência.
 *  4. Fim: no mesmo quadro, nas duas abas, o diretor recebe `win()` (o resto é o caminho normal: finish →
 *     markCoopDone → coopWin → done/onPeerDone). Os dois têm que mostrar "PRÓXIMA FASE", os DOIS gravarem
 *     coop_2 no save (cada aba registra as próprias gravações), e PRÓXIMA (Enter) nos dois começa coop_3
 *     na MESMA OnlineMatch.
 *  5. coop_3 (águas-vivas, maré) roda sem divergência; fim de novo; MAPA (Esc) nos dois leva ao mapa do coop
 *     com coop_3 salvo nos dois e a ligação desfeita.
 * Rede lenta: LAG/JIT/LOSS (padrão 150 ms ± 40 ms por sentido e 2% de perda só no canal 'game', que é sem
 * reenvio; o 'ctrl' é ordenado e confiável, então só atrasa). LAG=0 desliga. A injeção é no navegador do
 * teste (RTCDataChannel.prototype.send), não no jogo.
 * As duas abas ficam no mesmo navegador (?online=local precisa disso) e por isso dividem o localStorage: a
 * prova de que "os dois salvam" é a gravação feita por cada aba (Storage.setItem visto em cada uma).
 *
 * Uso: node scripts/multiplayer/e2e-coop-online.cjs [--base http://localhost:5177] [--secs 40]
 *      env: LAG=150 JIT=40 LOSS=0.02 SHOT_DIR=/tmp/x
 */
const { chromium } = require('playwright');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1] ?? d; };
const BASE = arg('base', 'http://localhost:5177');
const SECS = +arg('secs', 40);
const URL = BASE.replace(/\/$/, '') + '/?lang=pt-BR&online=local';
const NET = { lag: +(process.env.LAG ?? 150), jit: +(process.env.JIT ?? 40), loss: +(process.env.LOSS ?? 0.02) };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const check = (name, ok, info = '') => { results.push({ name, ok, info }); console.log(`${ok ? 'OK   ' : 'FALHA'} ${name}${info ? ' — ' + info : ''}`); };

/** Roda em cada aba antes do jogo: rede lenta e registro das gravações do save do coop desta aba. */
function initScript(net) {
  window.__coopWrites = [];
  const set = Storage.prototype.setItem;
  Storage.prototype.setItem = function (k, v) {
    if (k === 'skullshift.coop.v1') window.__coopWrites.push(v);
    return set.call(this, k, v);
  };
  if (!net.lag && !net.loss) return;
  const R = Math.random; // o jogo não troca o Math.random (sorteio com semente é rand() de net/random.ts)
  const send = RTCDataChannel.prototype.send;
  const lastAt = new WeakMap();
  window.__netsim = { sent: 0, dropped: 0 };
  RTCDataChannel.prototype.send = function (d) {
    const ch = this;
    window.__netsim.sent++;
    if (!ch.ordered && R() < net.loss) return void window.__netsim.dropped++;
    let at = performance.now() + Math.max(0, net.lag + (R() * 2 - 1) * net.jit);
    if (ch.ordered) { at = Math.max(at, lastAt.get(ch) || 0); lastAt.set(ch, at); }
    setTimeout(() => { if (ch.readyState === 'open') try { send.call(ch, d); } catch { /* fechou */ } }, at - performance.now());
  };
}

/** Gancho no passo fixo (scene 'preupdate' só roda quando o lockstep avança): injeções e amostra dos caixotes. */
function hook() {
  const g = window.__skullshift.scene.getScene('game');
  window.__inj = window.__inj || { at: {}, done: [], crates: {}, restarts: 0 };
  if (g.events.listeners('preupdate').some((l) => l.__e2e)) return;
  const fn = () => {
    const net = g.net;
    if (!net) return;
    const f = net.lock.frame;
    const a = window.__inj.at[f];
    if (a) {
      delete window.__inj.at[f];
      window.__inj.done.push([f, a]);
      if (a === 'wipe') {
        g.coop.state.lives = 1;
        for (const p of g.players) if (p.alive) g.killFighter(p, null, 'fall');
      } else if (a === 'win') g.coop.win();
    }
    if (f % 30 === 0 && g.sea && g.sea.crates?.length) window.__inj.crates[(g.coopArgs?.level || '') + ':' + f] = g.sea.crates.map((c) => Math.round(c.zone.y * 100));
  };
  fn.__e2e = true;
  g.events.on('preupdate', fn);
  if (!g.__e2eShut) { g.__e2eShut = true; g.events.on('shutdown', () => window.__inj.restarts++); }
}

(async () => {
  const b = await chromium.launch({ args: ['--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 } });
  await ctx.addInitScript(initScript, NET);
  const pages = [await ctx.newPage(), await ctx.newPage()];
  const errs = [];
  pages.forEach((p, i) => p.on('pageerror', (e) => errs.push(`[${i}] ${e.message}`)));
  const T0 = Date.now();
  const t = () => ((Date.now() - T0) / 1000).toFixed(0) + 's';
  const fail = async (why) => {
    const st = await Promise.all(pages.map((p) => p.evaluate(() => { const s = window.__skullshift.scene.getScene('online'); return s?.sys.isActive() ? { stage: s.stage, code: s.code, status: s.status?.text } : window.__skullshift.scene.getScenes(true).map((x) => x.scene.key); }).catch(() => '?')));
    check(why, false, 'telas: ' + JSON.stringify(st));
    if (process.env.SHOT_DIR) for (const [i, p] of pages.entries()) await p.screenshot({ path: `${process.env.SHOT_DIR}/coop-online-fail-${i}.png` }).catch(() => {});
    await summary(1);
  };
  const summary = async (code) => {
    const bad = results.filter((r) => !r.ok);
    console.log(`\nerros de página: ${JSON.stringify(errs.slice(0, 5))}`);
    console.log(bad.length || errs.length ? `FALHOU (${bad.length} itens)` : `PASSOU (${results.length} itens, ${t()})`);
    await b.close();
    process.exit(code || bad.length || errs.length ? 1 : 0);
  };
  const waitFor = async (p, fn, a, ms, why) => { try { await p.waitForFunction(fn, a, { timeout: ms, polling: 250 }); } catch { await fail(why); } };
  const ev = (i, fn, a) => pages[i].evaluate(fn, a);
  const both = (fn, a) => Promise.all(pages.map((p) => p.evaluate(fn, a)));
  const frames = () => both(() => window.__skullshift.scene.getScene('game')?.net?.lock.frame ?? -1);

  await Promise.all(pages.map((p) => p.goto(URL)));
  for (const p of pages) await waitFor(p, () => window.__skullshift?.scene.isActive('menu'), null, 300000, 'menu não abriu');
  // Save do coop (dividido entre as abas): coop_1 vencida, sem a introdução. A sala de quem criou abre em coop_2.
  await ev(0, () => { localStorage.setItem('skullshift.coop.v1', JSON.stringify({ v: 1, done: ['coop_1'], diff: 'normal', seenIntro: true })); localStorage.removeItem('skullshift.desync'); });
  await both(() => { window.__coopWrites = []; });
  for (const p of pages) await p.evaluate(() => window.__skullshift.scene.getScene('menu').scene.start('online'));
  for (const p of pages) await waitFor(p, () => window.__skullshift.scene.isActive('online'), null, 20000, 'tela online não abriu');
  await sleep(800);

  // 1. Sala: COOP escolhido por quem criou; o convidado vê a escolha.
  await pages[0].keyboard.press('c');
  await waitFor(pages[0], () => !!window.__skullshift.scene.getScene('online').room?.code, null, 20000, 'sala não foi criada');
  const code = await ev(0, () => window.__skullshift.scene.getScene('online').room.code);
  await pages[0].keyboard.press('ArrowRight'); // linha "modo": VERSUS → COOP
  await sleep(400);
  const choice = await ev(0, () => { const s = window.__skullshift.scene.getScene('online'); return { mode: s.mode, level: s.coopLevel, diff: s.diff }; });
  check('sala: quem criou escolhe COOP e a fase abre em coop_2', choice.mode === 'coop' && choice.level === 'coop_2', JSON.stringify(choice));
  await pages[1].keyboard.press('e');
  await sleep(300);
  await pages[1].keyboard.type(code.toLowerCase(), { delay: 60 });
  await pages[1].keyboard.press('Enter');
  await waitFor(pages[0], () => /ping/.test(window.__skullshift.scene.getScene('online').status?.text ?? ''), null, 60000, 'quem criou não viu o amigo entrar');
  await waitFor(pages[1], () => /COOP/.test(window.__skullshift.scene.getScene('online').roomText?.text ?? ''), null, 20000, 'convidado não viu a escolha COOP da sala');
  const seen = await ev(1, () => window.__skullshift.scene.getScene('online').roomText.text);
  check('sala: convidado vê "COOP · FASE 2" antes do COMEÇAR', /COOP/.test(seen) && /FASE 2/.test(seen), JSON.stringify(seen));
  if (process.env.SHOT_DIR) await pages[1].screenshot({ path: `${process.env.SHOT_DIR}/coop-online-sala-convidado.png` });

  // 2. COMEÇAR: os dois em coop_2 na mesma sessão.
  await pages[0].keyboard.press('Enter');
  for (const p of pages) await waitFor(p, () => { const g = window.__skullshift.scene.getScene('game'); return g?.sys.isActive() && !!g.net && g.players?.length === 2; }, null, 180000, 'a partida coop não começou');
  const info = await both(() => { const g = window.__skullshift.scene.getScene('game'); return { mode: g.mode, level: g.coopArgs?.level, seat: g.net.seat, delay: g.net.match.delay, crates: g.sea?.crates?.length ?? 0 }; });
  check('partida: os dois em coop_2 (modo coop), assentos 0 e 1', info.every((x) => x.mode === 'coop' && x.level === 'coop_2') && info[0].seat === 0 && info[1].seat === 1, JSON.stringify(info));
  check('partida: coop_2 tem caixotes no mar', info[0].crates > 0 && info[0].crates === info[1].crates, `caixotes ${info[0].crates}/${info[1].crates}, atraso ${info[0].delay}`);
  await both(hook);
  const match1 = await both(async () => { const m = (await import('/src/net/online.ts')).currentOnline(); window.__m1 = m; return !!m; });

  // Robôs de teclado: cada aba anda para a direita, pula e bate num ritmo próprio (fixo).
  let robots = true;
  const robot = async (i) => {
    const p = pages[i];
    let k = 0;
    await p.keyboard.down('d');
    while (robots) {
      k++;
      if (k % (i ? 5 : 4) === 0) { await p.keyboard.down('w'); await sleep(200); await p.keyboard.up('w'); }
      if (k % (i ? 3 : 7) === 0) await p.keyboard.press('f');
      if (k % 23 === 0) { await p.keyboard.up('d'); await p.keyboard.down('a'); await sleep(500); await p.keyboard.up('a'); await p.keyboard.down('d'); }
      await sleep(250);
    }
    for (const key of ['d', 'a', 'w']) await p.keyboard.up(key);
  };
  const runRobots = async (ms) => { robots = true; const r = [robot(0), robot(1)]; await sleep(ms); robots = false; await Promise.all(r); };

  /** Junta os resumos das duas abas (mesma NetSession) e confere: 0 diferentes, nenhum aviso de divergência. */
  const compare = async (label, minFrames) => {
    const s = await both(() => { const g = window.__skullshift.scene.getScene('game'); const n = g.net; return { f: n.lock.frame, sums: n.sums, desyncs: n.desyncs, stats: n.stats, crates: window.__inj.crates }; });
    const fr = Object.keys(s[0].sums).filter((f) => f in s[1].sums);
    const diff = fr.filter((f) => s[0].sums[f] !== s[1].sums[f]);
    const ck = Object.keys(s[0].crates).filter((f) => f in s[1].crates);
    const cdiff = ck.filter((f) => JSON.stringify(s[0].crates[f]) !== JSON.stringify(s[1].crates[f]));
    const moved = new Set(ck.map((f) => JSON.stringify(s[0].crates[f]))).size;
    check(`${label}: 0 diferenças de resumo`, diff.length === 0 && !s[0].desyncs.length && !s[1].desyncs.length && Math.min(s[0].f, s[1].f) >= minFrames,
      `quadros ${s[0].f}/${s[1].f}, resumos comparados ${fr.length}, diferentes ${diff.length}${diff.length ? ' (1º ' + diff[0] + ')' : ''}, avisos ${JSON.stringify(s[0].desyncs)}/${JSON.stringify(s[1].desyncs)}, travadas/ritmo ${JSON.stringify(s[0].stats)} ${JSON.stringify(s[1].stats)}`);
    return { s, ck, cdiff, moved };
  };

  console.log(`[${t()}] coop_2 com robôs por ${SECS} s (rede: ${JSON.stringify(NET)})`);
  await runRobots(SECS * 1000);
  let c = await compare('coop_2', 60);
  check('coop_2: caixotes na mesma altura nos dois (amostra a cada 30 quadros)', c.ck.length >= 2 && c.cdiff.length === 0, `amostras ${c.ck.length}, diferentes ${c.cdiff.length}, alturas distintas vistas ${c.moved}`);

  // 3. Queda da dupla e recomeço, no mesmo quadro nos dois.
  const schedule = async (action, margin = 45) => {
    const f = Math.max(...(await frames())) + margin;
    await both(([f, a]) => { window.__inj.at[f] = a; }, [f, action]);
    return f;
  };
  const r0 = await both(() => window.__inj.restarts);
  const fw = await schedule('wipe');
  console.log(`[${t()}] queda da dupla marcada no quadro ${fw}`);
  const restarted = async () => { try { await Promise.all(pages.map((p, i) => p.waitForFunction((r) => window.__inj.restarts > r && window.__skullshift.scene.getScene('game')?.sys.isActive(), r0[i], { timeout: 240000, polling: 250 }))); return true; } catch { return false; } };
  const rOk = await restarted();
  const did = await both(() => window.__inj.done.filter((d) => d[1] === 'wipe').map((d) => d[0]));
  check('queda: a fase recomeçou nos dois (mesma sessão)', rOk && did[0].includes(fw) && did[1].includes(fw), `injetado em ${JSON.stringify(did)}`);
  await both(hook);
  const fAfter = Math.max(...(await frames()));
  await runRobots(Math.max(12, SECS / 2) * 1000);
  c = await compare('depois do recomeço', fAfter + 30);
  const sc = await both(() => { const g = window.__skullshift.scene.getScene('game'); return { lives: g.coop.state.lives, screen: g.screen, level: g.coopArgs.level }; });
  check('depois do recomeço: mesma fase e mesmas vidas nos dois', sc[0].level === 'coop_2' && JSON.stringify(sc[0]) === JSON.stringify(sc[1]), JSON.stringify(sc));

  // 4. Fim da fase no mesmo quadro: PRÓXIMA FASE nos dois e os dois salvam.
  await both(() => { window.__coopWrites = []; });
  const fwin = await schedule('win');
  console.log(`[${t()}] vitória marcada no quadro ${fwin}`);
  const endText = () => both(() => window.__skullshift.scene.getScene('game').children.list.filter((o) => o.type === 'Text').map((o) => o.text).filter((x) => /PRÓXIMA|esperando|MAPA|saiu/.test(x)));
  for (const p of pages) await waitFor(p, () => window.__skullshift.scene.getScene('game').children.list.some((o) => o.type === 'Text' && /PRÓXIMA FASE/.test(o.text)), null, 240000, 'fim de coop_2: PRÓXIMA FASE não apareceu');
  const txt = await endText();
  check('fim de coop_2: os dois veem PRÓXIMA FASE e MAPA', txt.every((l) => l.some((x) => /PRÓXIMA FASE/.test(x)) && l.some((x) => /MAPA/.test(x))), JSON.stringify(txt));
  const saved = await both(() => window.__coopWrites.map((v) => JSON.parse(v).done));
  check('fim de coop_2: as DUAS abas gravaram coop_2 no save do coop', saved.every((w) => w.some((d) => d.includes('coop_2'))), JSON.stringify(saved));
  const notLeft = await both(() => !window.__skullshift.scene.getScene('game').children.list.some((o) => o.type === 'Text' && /O AMIGO SAIU/.test(o.text)));
  check('fim de coop_2: ninguém vê "O AMIGO SAIU"', notLeft.every(Boolean));
  if (process.env.SHOT_DIR) for (const [i, p] of pages.entries()) await p.screenshot({ path: `${process.env.SHOT_DIR}/coop-online-fim-${i}.png` });

  // PRÓXIMA (Enter) nos dois → coop_3 na mesma OnlineMatch.
  await pages[1].keyboard.press('Enter');
  await sleep(1500);
  const wait1 = await endText();
  await pages[0].keyboard.press('Enter');
  for (const p of pages) await waitFor(p, () => { const g = window.__skullshift.scene.getScene('game'); return g?.sys.isActive() && g.coopArgs?.level === 'coop_3' && !!g.net && g.players?.length === 2; }, null, 240000, 'PRÓXIMA FASE não começou coop_3');
  const same = await both(async () => (await import('/src/net/online.ts')).currentOnline() === window.__m1);
  const d3 = await both(() => window.__skullshift.scene.getScene('game').net.match.delay);
  check('PRÓXIMA FASE: coop_3 nos dois, na MESMA sala (OnlineMatch)', match1.every(Boolean) && same.every(Boolean), `atraso medido de novo: ${d3}; convidado enquanto esperava: ${JSON.stringify(wait1[1])}`);
  await both(() => { window.__inj.crates = {}; });
  await both(hook);

  // 5. coop_3 (águas-vivas e maré) sem divergência; fim → MAPA nos dois.
  await runRobots(Math.max(15, SECS / 2) * 1000);
  c = await compare('coop_3', 45);
  await both(() => { window.__coopWrites = []; });
  await schedule('win');
  for (const p of pages) await waitFor(p, () => window.__skullshift.scene.getScene('game').children.list.some((o) => o.type === 'Text' && /PRÓXIMA FASE/.test(o.text)), null, 240000, 'fim de coop_3: menu do fim não apareceu');
  const saved3 = await both(() => window.__coopWrites.map((v) => JSON.parse(v).done));
  check('fim de coop_3: as DUAS abas gravaram coop_3', saved3.every((w) => w.some((d) => d.includes('coop_3'))), JSON.stringify(saved3));
  for (const p of pages) await p.keyboard.press('Escape');
  for (const p of pages) await waitFor(p, () => window.__skullshift.scene.isActive('coop'), null, 60000, 'MAPA não levou ao mapa do coop');
  const map = await both(async () => { const s = window.__skullshift.scene.getScene('coop'); return { stage: s.stage, online: !!(await import('/src/net/online.ts')).currentOnline(), done: JSON.parse(localStorage.getItem('skullshift.coop.v1')).done }; });
  check('fim: MAPA leva os dois ao mapa do coop, sala desfeita', map.every((m) => m.stage === 'map' && !m.online && m.done.includes('coop_3')), JSON.stringify(map));
  const sim = await both(() => window.__netsim ?? null);
  console.log('rede simulada (mandados/perdidos):', JSON.stringify(sim));
  const trace = await ev(0, () => localStorage.getItem('skullshift.desync'));
  check('sem rastro de divergência (skullshift.desync vazio)', !trace, trace ? trace.slice(0, 200) : '');
  await summary(0);
})();
