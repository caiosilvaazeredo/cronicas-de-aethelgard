/**
 * e2e do COOP ONLINE (rodada 2, MR2-02 / MPJ2-11; v1.2 B4 e B11), como dois jogadores fariam, pela sala de verdade,
 * a campanha inteira: coop_1 → coop_2 → coop_3 → coop_4 → coop_boss → final.
 *  1. Contexto 0 cria a sala e escolhe COOP (a fase vem a primeira não vencida do save dele: coop_1); contexto 1
 *     entra com o código e tem que VER a escolha ("COOP · FASE 1 …") antes do COMEÇAR.
 *  2. coop_1 (B4): robôs de teclado (cada contexto comanda o seu boneco); 0 diferenças de resumo; a câmera da
 *     dupla (estado do diretor e x da câmera) igual nos dois, amostrada a cada 30 quadros; e um DEGRAU: no mesmo
 *     quadro do lockstep, nos dois, o boneco 1 é posto em cima da cabeça do 0 (injeção igual nos dois lados, não
 *     quebra o determinismo) e os dois contam o mesmo degrau. Fim → PRÓXIMA FASE.
 *  3. coop_2 (caixotes): robôs, caixotes na mesma altura nos dois; queda da dupla e recomeço no mesmo quadro; fim.
 *  4. coop_3 (águas-vivas, maré) sem divergência; fim → PRÓXIMA FASE leva à coop_4, e ela ao chefe.
 *  5. coop_boss (B4): robôs, 0 diferenças; vitória no mesmo quadro → os DOIS vão sozinhos ao final do coop
 *     (cena 'coop', etapa 'ending'), com a sala desfeita.
 *  Em cada fim os dois veem o menu do fim, ninguém vê "O AMIGO SAIU", e PRÓXIMA (Enter) começa a fase seguinte
 *  na MESMA OnlineMatch.
 * Saves separados (B11): os dois jogadores ficam em CONTEXTOS diferentes do navegador, cada um com o próprio
 * localStorage (o save do coop de cada um começa diferente: dificuldade normal × difícil). O banco de mentira do
 * ?online=local passa de um para o outro por uma ponte (window.__netdevBridge → Node → window.__netdevApply, por
 * caminho; ver src/net/localstore.ts). Então "os dois salvam" é provado lendo o save de CADA contexto.
 * Rede lenta: LAG/JIT/LOSS (padrão 150 ms ± 40 ms por sentido e 2% de perda só no canal 'game', que é sem
 * reenvio; o 'ctrl' é ordenado e confiável, então só atrasa). LAG=0 desliga. A injeção é no navegador do
 * teste (RTCDataChannel.prototype.send), não no jogo.
 *
 * --devtools [fase] (B4): em vez da sala, o determinismo do coop com CPU lenta, como o online-determinism.cjs faz
 * no Versus: duas abas (mesmo contexto, BroadcastChannel), startLocalMatch({ mode: 'coop' }) com robôs; a aba 1 em
 * pé (420×860) e com o processador THROTTLE× (padrão 4) mais lento. Os resumos têm que bater quadro a quadro.
 *
 * Uso: node scripts/multiplayer/e2e-coop-online.cjs [--base http://localhost:5177] [--secs 40] [--devtools coop_1]
 *      BANCO=emulador usa o SDK do Firebase contra os emuladores (docs/online/LIGAR.md) no lugar do banco de mentira.
 *      env: LAG=150 JIT=40 LOSS=0.02 SHOT_DIR=/tmp/x THROTTLE=4
 */
const { chromium } = require('playwright');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); if (i < 0) return d; const v = process.argv[i + 1]; return v === undefined || v.startsWith('--') ? true : v; };
const BASE = arg('base', 'http://localhost:5177');
const SECS = +arg('secs', 40);
const DEVTOOLS = arg('devtools', false);
const URL = BASE.replace(/\/$/, '') + '/?lang=pt-BR&online=' + (process.env.BANCO || 'local');
const NET = { lag: +(process.env.LAG ?? 150), jit: +(process.env.JIT ?? 40), loss: +(process.env.LOSS ?? 0.02) };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const check = (name, ok, info = '') => { results.push({ name, ok, info }); console.log(`${ok ? 'OK   ' : 'FALHA'} ${name}${info ? ' — ' + info : ''}`); };
const SAVE = 'skullshift.coop.v1';
const LAUNCH = { args: ['--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] };

/** Roda em cada contexto antes do jogo: ponte do banco de mentira, rede lenta e registro das gravações do save do coop. */
function initScript(net) {
  window.__coopWrites = [];
  const set = Storage.prototype.setItem;
  Storage.prototype.setItem = function (k, v) {
    if (k === 'skullshift.coop.v1') window.__coopWrites.push(v);
    return set.call(this, k, v);
  };
  // Ponte (B11): o que este contexto escreve no banco de mentira vai ao outro pelo Node; o que vem de lá espera o
  // banco abrir (a tela online) e entra na ordem em que chegou.
  if (window.__netdevOut) {
    const q = [];
    window.__netdevBridge = (p, v) => window.__netdevOut(p, v);
    const flush = () => { while (q.length && window.__netdevApply) window.__netdevApply(...q.shift()); };
    window.__netdevIn = (p, v) => { q.push([p, v]); flush(); };
    window.__netdevReady = flush; // o banco abriu (localTabStore): entrega o que chegou antes, antes da 1ª leitura
  }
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

/**
 * Gancho no passo fixo (scene 'preupdate' só roda quando o lockstep avança): injeções e amostras (caixotes e câmera
 * da dupla a cada 30 quadros). As injeções acontecem no MESMO quadro nos dois lados, então não quebram o lockstep.
 */
function hook() {
  const g = window.__skullshift.scene.getScene('game');
  // A sessão só guarda os últimos resumos (TEC-13): aqui são comparados todos.
  if (g.net) g.net.keepAll = true;
  window.__inj = window.__inj || { at: {}, done: [], crates: {}, cams: {}, restarts: 0 };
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
      else if (a === 'step') {
        // Degrau: o boneco 1 parado 40 px acima da cabeça do 0; cai e pisa nela. Só com os dois vivos e o 0 no chão
        // (o estado é o mesmo nos dois lados, então adiar um quadro também é igual nos dois).
        const [base, top] = g.players;
        const ok = base.alive && top.alive && base.onGround && g.coop.state.stepLock[1] === 0;
        window.__inj.stepDiag = { f, ok, base: { alive: base.alive, ground: base.onGround, x: Math.round(base.x) }, top: { alive: top.alive } };
        if (!ok) window.__inj.at[f + 1] = 'step';
        else {
          top.body.reset(base.x, top.sprite.y + (base.feet - base.body.height - 40 - top.feet));
          top.body.setVelocity(0, 0);
        }
      } else if (a === 'edge') {
        // Câmera (B4): os dois vivos na borda de saída do cenário atual, no chão; a câmera da dupla avança sozinha.
        const sc = g.screen;
        g.players.forEach((p, i) => {
          if (!p.alive) return;
          // Entre a faixa de saída (EDGE_PX = 48 da borda) e a parede invisível (WALL_PX = 22).
          const x = (sc + 1) * 1280 - 26 - 16 * i;
          const gy = g.level.groundY(x) ?? p.feet;
          p.body.reset(x, p.sprite.y + (gy - 2 - p.feet));
          p.body.setVelocity(0, 0);
        });
      }
    }
    if (f % 30 === 0) {
      const lv = g.coopArgs?.level || '';
      if (g.sea && g.sea.crates?.length) window.__inj.crates[lv + ':' + f] = g.sea.crates.map((c) => Math.round(c.zone.y * 100));
      const cx = g.coop?.cameraX?.();
      if (g.coop) window.__inj.cams[lv + ':' + f] = { ...g.coop.state.cam, x: cx === undefined ? null : Math.round(cx * 100) };
    }
  };
  fn.__e2e = true;
  g.events.on('preupdate', fn);
  if (!g.__e2eShut) { g.__e2eShut = true; g.events.on('shutdown', () => window.__inj.restarts++); }
}

/** B4: determinismo do coop com CPU lenta (devtools, sem sala). */
async function devtools(level) {
  const b = await chromium.launch(LAUNCH);
  const ctx = await b.newContext();
  const pages = [await ctx.newPage(), await ctx.newPage()];
  await pages[0].setViewportSize({ width: 1280, height: 720 });
  await pages[1].setViewportSize({ width: 420, height: 860 });
  const errs = [];
  pages.forEach((p, i) => p.on('pageerror', (e) => errs.push(`[${i}] ${e.message}`)));
  await Promise.all(pages.map((p) => p.goto(URL)));
  await Promise.all(pages.map((p) => p.waitForFunction(() => window.__skullshift?.scene.isActive('menu'), null, { timeout: 300000 })));
  const cdp = await ctx.newCDPSession(pages[1]);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: +(process.env.THROTTLE || 4) });
  const room = 'e2e-coop-' + Date.now();
  await Promise.all(pages.map((p, seat) => p.evaluate(async ({ seat, room, level }) => {
    const m = await import('/src/net/devtools.ts');
    await m.startLocalMatch({ seat, room, seed: 12345, bot: true, mode: 'coop', coop: level });
  }, { seat, room, level })));
  for (const p of pages) await p.waitForFunction(() => { const g = window.__skullshift.scene.getScene('game'); return g?.sys.isActive() && !!g.net && g.mode === 'coop'; }, null, { timeout: 180000 });
  await sleep(SECS * 1000);
  const logs = await Promise.all(pages.map((p) => p.evaluate(() => ({ ...window.__netlog, level: window.__skullshift.scene.getScene('game')?.coopArgs?.level }))));
  const [a, c] = logs;
  const fr = Object.keys(a.sums).filter((f) => f in c.sums).map(Number).sort((x, y) => x - y);
  const diff = fr.filter((f) => a.sums[f] !== c.sums[f]);
  if (diff.length) console.log('1ª divergência no quadro', diff[0], JSON.stringify(a.detail[diff[0]]), JSON.stringify(c.detail[diff[0]]));
  check(`devtools ${level} (aba 1 com CPU ${process.env.THROTTLE || 4}× mais lenta, em pé): 0 diferenças de resumo`,
    diff.length === 0 && !a.desync.length && !c.desync.length && a.level === level && c.level === level && fr.length >= Math.floor(Math.min(a.frame, c.frame) / 30) - 2 && Math.min(a.frame, c.frame) > SECS * 5,
    `fase ${a.level}/${c.level}, quadros ${a.frame}/${c.frame}, resumos comparados ${fr.length}, diferentes ${diff.length}, travadas/ritmo ${JSON.stringify(a.stats)} ${JSON.stringify(c.stats)}`);
  console.log(`\nerros de página: ${JSON.stringify(errs.slice(0, 5))}`);
  const bad = results.filter((r) => !r.ok);
  console.log(bad.length || errs.length ? 'FALHOU' : 'PASSOU');
  await b.close();
  process.exit(bad.length || errs.length ? 1 : 0);
}

(async () => {
  if (DEVTOOLS) return devtools(DEVTOOLS === true ? 'coop_1' : DEVTOOLS);
  const b = await chromium.launch(LAUNCH);
  // Um contexto por jogador (B11): cada um com o próprio localStorage; o banco de mentira passa pela ponte.
  const ctxs = [await b.newContext({ viewport: { width: 1280, height: 720 } }), await b.newContext({ viewport: { width: 1280, height: 720 } })];
  const pages = [];
  const errs = [];
  const bridged = [0, 0];
  for (const [i, ctx] of ctxs.entries()) {
    await ctx.exposeFunction('__netdevOut', (p, v) => {
      bridged[i]++;
      pages[1 - i]?.evaluate(([p, v]) => window.__netdevIn(p, v), [p, v]).catch((e) => !/closed|destroyed/.test(e.message) && errs.push(`[ponte ${i}→${1 - i}] ${e.message}`));
    });
    await ctx.addInitScript(initScript, NET);
  }
  for (const ctx of ctxs) pages.push(await ctx.newPage());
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
    console.log(`\nponte do banco (escritas 0→1 / 1→0): ${bridged.join(' / ')}`);
    console.log(`erros de página: ${JSON.stringify(errs.slice(0, 5))}`);
    console.log(bad.length || errs.length ? `FALHOU (${bad.length} itens)` : `PASSOU (${results.length} itens, ${t()})`);
    await b.close();
    process.exit(code || bad.length || errs.length ? 1 : 0);
  };
  const waitFor = async (p, fn, a, ms, why) => { try { await p.waitForFunction(fn, a, { timeout: ms, polling: 250 }); } catch { await fail(why); } };
  const ev = (i, fn, a) => pages[i].evaluate(fn, a);
  const both = (fn, a) => Promise.all(pages.map((p) => p.evaluate(fn, a)));
  const frames = () => both(() => window.__skullshift.scene.getScene('game')?.net?.lock.frame ?? -1);
  const ownSave = () => both((k) => JSON.parse(localStorage.getItem(k) || 'null'), SAVE);

  await Promise.all(pages.map((p) => p.goto(URL)));
  for (const p of pages) await waitFor(p, () => window.__skullshift?.scene.isActive('menu'), null, 300000, 'menu não abriu');
  // Saves diferentes nos dois contextos: nenhuma fase vencida, sem a introdução; quem criou no Padrão, o convidado
  // no Difícil (a dificuldade da partida é a de quem criou; a do save de cada um não muda).
  await ev(0, (k) => { localStorage.setItem(k, JSON.stringify({ v: 1, done: [], diff: 'normal', seenIntro: true })); localStorage.removeItem('skullshift.desync'); }, SAVE);
  await ev(1, (k) => { localStorage.setItem(k, JSON.stringify({ v: 1, done: [], diff: 'hard', seenIntro: true })); localStorage.removeItem('skullshift.desync'); }, SAVE);
  const s0 = await ownSave();
  check('saves: cada contexto tem o próprio localStorage', s0[0].diff === 'normal' && s0[1].diff === 'hard', JSON.stringify(s0));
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
  check('sala: quem criou escolhe COOP e a fase abre em coop_1', choice.mode === 'coop' && choice.level === 'coop_1', JSON.stringify(choice));
  await pages[1].keyboard.press('e');
  await sleep(300);
  await pages[1].keyboard.type(code.toLowerCase(), { delay: 60 });
  await pages[1].keyboard.press('Enter');
  await waitFor(pages[0], () => /ping/.test(window.__skullshift.scene.getScene('online').status?.text ?? ''), null, 60000, 'quem criou não viu o amigo entrar');
  await waitFor(pages[1], () => /COOP/.test(window.__skullshift.scene.getScene('online').roomText?.text ?? ''), null, 20000, 'convidado não viu a escolha COOP da sala');
  const seen = await ev(1, () => window.__skullshift.scene.getScene('online').roomText.text);
  check('sala: convidado (outro contexto) vê "COOP · FASE 1" antes do COMEÇAR', /COOP/.test(seen) && /FASE 1/.test(seen), JSON.stringify(seen));
  if (process.env.SHOT_DIR) await pages[1].screenshot({ path: `${process.env.SHOT_DIR}/coop-online-sala-convidado.png` });

  // 2. COMEÇAR: os dois em coop_1 na mesma sessão.
  await pages[0].keyboard.press('Enter');
  for (const p of pages) await waitFor(p, () => { const g = window.__skullshift.scene.getScene('game'); return g?.sys.isActive() && !!g.net && g.players?.length === 2; }, null, 180000, 'a partida coop não começou');
  const info = await both(() => { const g = window.__skullshift.scene.getScene('game'); return { mode: g.mode, level: g.coopArgs?.level, diff: g.coopArgs?.diff, seat: g.net.seat, delay: g.net.match.delay }; });
  check('partida: os dois em coop_1 (modo coop, dificuldade de quem criou), assentos 0 e 1', info.every((x) => x.mode === 'coop' && x.level === 'coop_1' && x.diff === 'normal') && info[0].seat === 0 && info[1].seat === 1, JSON.stringify(info));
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

  /** Junta os resumos dos dois contextos (mesma NetSession) e confere: 0 diferentes, nenhum aviso de divergência. */
  const compare = async (label, minFrames) => {
    const s = await both(() => { const g = window.__skullshift.scene.getScene('game'); const n = g.net; return { f: n.lock.frame, sums: n.sums, desyncs: n.desyncs, stats: n.stats, crates: window.__inj.crates, cams: window.__inj.cams }; });
    const fr = Object.keys(s[0].sums).filter((f) => f in s[1].sums);
    const diff = fr.filter((f) => s[0].sums[f] !== s[1].sums[f]);
    const ck = Object.keys(s[0].crates).filter((f) => f in s[1].crates);
    const cdiff = ck.filter((f) => JSON.stringify(s[0].crates[f]) !== JSON.stringify(s[1].crates[f]));
    const moved = new Set(ck.map((f) => JSON.stringify(s[0].crates[f]))).size;
    check(`${label}: 0 diferenças de resumo`, diff.length === 0 && !s[0].desyncs.length && !s[1].desyncs.length && Math.min(s[0].f, s[1].f) >= minFrames,
      `quadros ${s[0].f}/${s[1].f}, resumos comparados ${fr.length}, diferentes ${diff.length}${diff.length ? ' (1º ' + diff[0] + ')' : ''}, avisos ${JSON.stringify(s[0].desyncs)}/${JSON.stringify(s[1].desyncs)}, travadas/ritmo ${JSON.stringify(s[0].stats)} ${JSON.stringify(s[1].stats)}`);
    return { s, ck, cdiff, moved };
  };
  const schedule = async (action, margin = 45) => {
    const f = Math.max(...(await frames())) + margin;
    await both(([f, a]) => { window.__inj.at[f] = a; }, [f, action]);
    return f;
  };
  const injected = (a) => both((a) => window.__inj.done.filter((d) => d[1] === a).map((d) => d[0]), a);
  const endText = () => both(() => window.__skullshift.scene.getScene('game').children.list.filter((o) => o.type === 'Text').map((o) => o.text).filter((x) => /PRÓXIMA|esperando|MAPA|saiu/.test(x)));
  const hasNext = () => window.__skullshift.scene.getScene('game').children.list.some((o) => o.type === 'Text' && /PRÓXIMA FASE/.test(o.text));
  /** TEC-12: ouvintes da sala e da sessão no meio da fase (iguais em toda fase e depois de um recomeço). */
  let ears0;
  const ears = async (label) => {
    const e = JSON.stringify(await both(async () => { const n = window.__skullshift.scene.getScene('game').net.sizes; return { ...(await import('/src/net/online.ts')).currentOnline().listeners, close: n.close, netDesync: n.desync }; }));
    ears0 ??= e;
    check(`${label}: os ouvintes do online não se acumulam`, e === ears0, e === ears0 ? e : `${ears0} → ${e}`);
  };
  /** Vitória no mesmo quadro nos dois → PRÓXIMA FASE e MAPA nos dois, os DOIS saves (cada um no seu contexto) com a fase. */
  const winLevel = async (level) => {
    await both(() => { window.__coopWrites = []; });
    const fwin = await schedule('win');
    console.log(`[${t()}] ${level}: vitória marcada no quadro ${fwin}`);
    for (const p of pages) await waitFor(p, hasNext, null, 240000, `fim de ${level}: PRÓXIMA FASE não apareceu`);
    const txt = await endText();
    check(`fim de ${level}: os dois veem PRÓXIMA FASE e MAPA`, txt.every((l) => l.some((x) => /PRÓXIMA FASE/.test(x)) && l.some((x) => /MAPA/.test(x))), JSON.stringify(txt));
    const writes = await both(() => window.__coopWrites.map((v) => JSON.parse(v).done));
    const own = await ownSave();
    check(`fim de ${level}: os DOIS gravaram ${level}, cada um no próprio save`, writes.every((w) => w.some((d) => d.includes(level))) && own.every((s) => s.done.includes(level)) && own[0].diff === 'normal' && own[1].diff === 'hard',
      `gravações ${JSON.stringify(writes)}; saves ${JSON.stringify(own)}`);
    const notLeft = await both(() => !window.__skullshift.scene.getScene('game').children.list.some((o) => o.type === 'Text' && /O AMIGO SAIU/.test(o.text)));
    check(`fim de ${level}: ninguém vê "O AMIGO SAIU"`, notLeft.every(Boolean));
  };
  /** PRÓXIMA (Enter) nos dois → `level` nos dois, na mesma OnlineMatch. */
  const nextLevel = async (level) => {
    await pages[1].keyboard.press('Enter');
    await sleep(1500);
    const wait1 = await endText();
    await pages[0].keyboard.press('Enter');
    for (const p of pages) await waitFor(p, (lv) => { const g = window.__skullshift.scene.getScene('game'); return g?.sys.isActive() && g.coopArgs?.level === lv && !!g.net && g.players?.length === 2; }, level, 240000, `PRÓXIMA FASE não começou ${level}`);
    const same = await both(async () => (await import('/src/net/online.ts')).currentOnline() === window.__m1);
    if (!same.every(Boolean)) console.log('  (sala: inicial', JSON.stringify(match1), 'atual', JSON.stringify(await both(async () => !!(await import('/src/net/online.ts')).currentOnline())), ')');
    const d = await both(() => window.__skullshift.scene.getScene('game').net.match.delay);
    check(`PRÓXIMA FASE: ${level} nos dois, na MESMA sala (OnlineMatch)`, match1.every(Boolean) && same.every(Boolean), `atraso medido de novo: ${d}; convidado enquanto esperava: ${JSON.stringify(wait1[1])}`);
    await both(() => { window.__inj.crates = {}; window.__inj.cams = {}; });
    await both(hook);
  };

  // coop_1: degrau e câmera da dupla logo no começo (os dois vivos e no chão; com os robôs um deles acaba no balão),
  // depois robôs.
  await sleep(2500);
  const st0 = await both(() => window.__skullshift.scene.getScene('game').coop.state.stats.steps);
  const fstep = await schedule('step');
  for (const p of pages) await waitFor(p, (f) => window.__skullshift.scene.getScene('game').net.lock.frame > f + 90, fstep, 60000, 'coop_1: o lockstep parou depois do degrau');
  const st1 = await both(() => window.__skullshift.scene.getScene('game').coop.state.stats.steps);
  const didStep = await injected('step');
  const diag = await both(() => window.__inj.stepDiag);
  check('coop_1: degrau no mesmo quadro nos dois (o boneco 1 pisa na cabeça do 0)', JSON.stringify(didStep[0]) === JSON.stringify(didStep[1]) && didStep[0].includes(fstep) && st1[0] > st0[0] && st1[0] === st1[1],
    `injetado em ${JSON.stringify(didStep)} (marcado ${fstep}); degraus antes ${JSON.stringify(st0)}, depois ${JSON.stringify(st1)}; ${JSON.stringify(diag)}`);
  // Câmera: os dois na borda de saída → a câmera da dupla avança um cenário, no mesmo quadro nos dois.
  const left0 = await both(() => window.__skullshift.scene.getScene('game').coop.state.cam.left);
  await schedule('edge');
  for (const p of pages) await waitFor(p, (l) => window.__skullshift.scene.getScene('game').coop.state.cam.left > l, left0[0], 60000, 'coop_1: a câmera da dupla não avançou com os dois na borda');
  const left1 = await both(() => window.__skullshift.scene.getScene('game').coop.state.cam.left);
  check('coop_1: a câmera da dupla avança com os dois na borda', left1[0] > left0[0] && left1[0] === left1[1], `left ${JSON.stringify(left0)} → ${JSON.stringify(left1)}`);
  console.log(`[${t()}] coop_1 com robôs por ${Math.max(15, SECS / 2)} s (rede: ${JSON.stringify(NET)})`);
  await runRobots(Math.max(15, SECS / 2) * 1000);
  let c = await compare('coop_1', 120);
  await ears('coop_1');
  const cams = c.s.map((x) => x.cams);
  const camK = Object.keys(cams[0]).filter((f) => f in cams[1]);
  const camDiff = camK.filter((f) => JSON.stringify(cams[0][f]) !== JSON.stringify(cams[1][f]));
  const lefts = [...new Set(camK.map((f) => cams[0][f].left))];
  const xs = new Set(camK.map((f) => cams[0][f].x)).size;
  check('coop_1: câmera da dupla igual nos dois (estado e x, a cada 30 quadros)', camK.length >= 4 && camDiff.length === 0 && xs > 1 && lefts.length > 1,
    `amostras ${camK.length}, diferentes ${camDiff.length}${camDiff.length ? ' (1ª ' + camDiff[0] + ': ' + JSON.stringify(cams[0][camDiff[0]]) + ' × ' + JSON.stringify(cams[1][camDiff[0]]) + ')' : ''}, telas (left) vistas ${JSON.stringify(lefts)}, x distintos ${xs}`);
  if (process.env.SHOT_DIR) for (const [i, p] of pages.entries()) await p.screenshot({ path: `${process.env.SHOT_DIR}/coop-online-coop1-${i}.png` });
  await winLevel('coop_1');
  await nextLevel('coop_2');

  // coop_2: caixotes, queda da dupla e recomeço.
  console.log(`[${t()}] coop_2 com robôs por ${SECS} s`);
  const info2 = await both(() => window.__skullshift.scene.getScene('game').sea?.crates?.length ?? 0);
  check('coop_2: tem caixotes no mar', info2[0] > 0 && info2[0] === info2[1], `caixotes ${info2.join('/')}`);
  await runRobots(SECS * 1000);
  c = await compare('coop_2', 60);
  check('coop_2: caixotes na mesma altura nos dois (amostra a cada 30 quadros)', c.ck.length >= 2 && c.cdiff.length === 0, `amostras ${c.ck.length}, diferentes ${c.cdiff.length}, alturas distintas vistas ${c.moved}`);
  const r0 = await both(() => window.__inj.restarts);
  const fw = await schedule('wipe');
  console.log(`[${t()}] queda da dupla marcada no quadro ${fw}`);
  const restarted = async () => { try { await Promise.all(pages.map((p, i) => p.waitForFunction((r) => window.__inj.restarts > r && window.__skullshift.scene.getScene('game')?.sys.isActive(), r0[i], { timeout: 240000, polling: 250 }))); return true; } catch { return false; } };
  const rOk = await restarted();
  const did = await injected('wipe');
  check('queda: a fase recomeçou nos dois (mesma sessão)', rOk && did[0].includes(fw) && did[1].includes(fw), `injetado em ${JSON.stringify(did)}`);
  await both(hook);
  const fAfter = Math.max(...(await frames()));
  await runRobots(Math.max(12, SECS / 2) * 1000);
  c = await compare('depois do recomeço', fAfter + 30);
  await ears('depois do recomeço');
  const sc = await both(() => { const g = window.__skullshift.scene.getScene('game'); return { lives: g.coop.state.lives, screen: g.screen, level: g.coopArgs.level }; });
  check('depois do recomeço: mesma fase e mesmas vidas nos dois', sc[0].level === 'coop_2' && JSON.stringify(sc[0]) === JSON.stringify(sc[1]), JSON.stringify(sc));
  await winLevel('coop_2');
  if (process.env.SHOT_DIR) for (const [i, p] of pages.entries()) await p.screenshot({ path: `${process.env.SHOT_DIR}/coop-online-fim-${i}.png` });
  await nextLevel('coop_3');

  // coop_3 (águas-vivas e maré).
  await runRobots(Math.max(15, SECS / 2) * 1000);
  c = await compare('coop_3', 45);
  await ears('coop_3');
  await winLevel('coop_3');
  await nextLevel('coop_4');

  // coop_4 (abismo e escuro; o escuro é só desenho, fora do resumo).
  await runRobots(Math.max(15, SECS / 2) * 1000);
  c = await compare('coop_4', 45);
  await winLevel('coop_4');
  await nextLevel('coop_boss');

  // coop_boss: os dois na borda do 1º cenário → arena; o troll entra; robôs; final nos dois.
  await sleep(2000);
  await schedule('edge');
  for (const p of pages) await waitFor(p, () => !!window.__skullshift.scene.getScene('game').coop.boss, null, 90000, 'coop_boss: o troll não entrou na arena');
  await runRobots(Math.max(15, SECS / 2) * 1000);
  c = await compare('coop_boss', 45);
  await ears('coop_boss');
  // (o estado do troll entra no resumo do lockstep, comparado acima quadro a quadro)
  const boss = await both(() => { const g = window.__skullshift.scene.getScene('game'); return { troll: !!g.coop.boss, screen: g.screen }; });
  check('coop_boss: o troll na arena nos dois', boss.every((x) => x.troll && x.screen === 1), JSON.stringify(boss));
  await both(() => { window.__coopWrites = []; });
  const fboss = await schedule('win');
  console.log(`[${t()}] coop_boss: vitória marcada no quadro ${fboss}`);
  for (const p of pages) await waitFor(p, () => { const s = window.__skullshift.scene.getScene('coop'); return s?.sys.isActive() && s.stage === 'ending'; }, null, 120000, 'depois do chefe: o final (coop:ending) não abriu');
  const end = await both(async () => { const s = window.__skullshift.scene.getScene('coop'); return { stage: s.stage, online: !!(await import('/src/net/online.ts')).currentOnline() }; });
  const ownEnd = await ownSave();
  check('depois do chefe: coop:ending nos dois, sala desfeita, cada save com coop_boss', end.every((m) => m.stage === 'ending' && !m.online) && ownEnd.every((s) => s.done.includes('coop_boss')),
    `${JSON.stringify(end)}; saves ${JSON.stringify(ownEnd.map((s) => ({ done: s.done, diff: s.diff })))}`);
  if (process.env.SHOT_DIR) for (const [i, p] of pages.entries()) await p.screenshot({ path: `${process.env.SHOT_DIR}/coop-online-final-${i}.png` });
  const sim = await both(() => window.__netsim ?? null);
  console.log('rede simulada (mandados/perdidos):', JSON.stringify(sim));
  const trace = await both(() => localStorage.getItem('skullshift.desync'));
  check('sem rastro de divergência (skullshift.desync vazio nos dois contextos)', trace.every((x) => !x), trace.map((x) => (x || '').slice(0, 200)).join(' | '));
  await summary(0);
})();
