/**
 * Ataca o anticheat no jogo de verdade: duas abas jogam um Versus inteiro com robôs (OnlineMatch + bindOnline, a
 * rede por BroadcastChannel com atraso e perda), e a aba 1 trapaceia mexendo no próprio jogo. Mede se a aba
 * honesta anulou e em quantos quadros; depois revê a prova (rever-prova.cjs), com e sem as chaves da sala, e provas FORJADAS.
 *
 *   npx vite --port 5361 ; node scripts/online/atacar.cjs [casos separados por vírgula] [--honestas N]
 * Só usa o próprio jogo, na própria máquina. A luta de brinquedo, com centenas de partidas, está em
 * src/net/anticheat.test.ts.
 */
const { chromium } = require('playwright');
const { rever } = require('./rever-prova.cjs');
const BASE = process.env.URL || 'http://localhost:5361/?lang=pt-BR';
const SHOTS = process.env.SHOT_DIR;
const opt = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const ONLY = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2].split(',') : null;
/** Coop: quantas vezes a dupla cai (e a fase recomeça no meio da sessão), e a rede. */
const CAI = +opt('quedas', 3);
const fastNet = { lag: +opt('atraso', 0), jit: +opt('atraso', 0) / 4, loss: 0.02 };
const HONEST = +opt('honestas', 2);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Roda DENTRO da aba: liga as duas pela sala de mentira e joga com robô. */
async function inPage({ seat, room, cheat, net, fast, seed, coop, wipes }) {
  const [S, M, O, D, L, C, R] = await Promise.all(['net/session', 'net/match', 'net/online', 'net/devtools', 'game/level', 'game/characters', 'net/rng'].map((m) => import(`/src/${m}.ts`)));
  const game = window.__skullshift;
  const log = (window.__ac = { cheatAt: -1, voidAt: -1, why: null, left: null, started: false, ended: false });
  let session = null;
  const note = () => log.cheatAt < 0 && (log.cheatAt = session?.lock.frame ?? 0);
  if (cheat === 'regras') C.CHARS.skull.speed *= 1.2;
  // Robô: o assento 0 corre para a direita, o 1 passeia e bate; cada um com o próprio sorteio.
  const rnd = new R.SeededRng(seed * 10 + seat);
  const free = D.botInput(seat + seed * 2);
  const attach = S.NetSession.prototype.attach;
  S.NetSession.prototype.attach = function (sc, _read, state) {
    session = this;
    log.started = true;
    const bot = () => {
      const i = free(this.lock.frame);
      if (seat === 0) Object.assign(i, { move: 1, guard: false, crouch: false, jump: rnd.next() < 0.06, jumpHeld: true });
      return i;
    };
    const g = this.guard;
    window.__net = this;
    this.keepAll = true;
    // O coop recomeça a fase com a mesma sessão: o robô entra de novo, a vigia já está ligada.
    if (g.__ligada) return void attach.call(this, sc, bot, state);
    g.__ligada = true;
    g.onVoid((s) => ((log.voidAt = this.lock.frame), (log.why = s)));
    const step = g.step.bind(g);
    g.step = (f, a, b) => {
      step(f, a, b);
      if (sc.winner) log.ended = true;
      // A dupla cai no mesmo quadro nos dois (o estado é igual): a fase recomeça no meio da sessão.
      if (wipes?.includes(f)) { sc.coop.state.lives = 1; for (const p of sc.players) if (p.alive) sc.killFighter(p, null, 'fall'); }
      const me = sc.players[1];
      if (!cheat || f < 200 || !me) return;
      if (cheat === 'recarga' && me.cooldown > 0) (me.cooldown = 0), note();
      if (cheat === 'pulo' && me.jumps > 0) (me.jumps = 0), note();
      if (cheat === 'velocidade' && me.def.speed < 400) (me.def = { ...me.def, speed: me.def.speed * 1.4 }), note();
      if (cheat === 'alcance' && me.def.melee.reach < 200) (me.def = { ...me.def, melee: { ...me.def.melee, reach: 220 } }), note();
      if (cheat === 'teleporte' && f === 300) (me.sprite.x -= 300), note();
      if (cheat === 'item' && f === 300) (sc.reserves[1] = 'harpoon'), note();
    };
    if (cheat === 'vida') {
      const kill = sc.killFighter;
      sc.killFighter = function (v, ...r) {
        if (v === this.players[1] && !v.invulnerable) return void note();
        return kill.call(this, v, ...r);
      };
    }
    attach.call(this, sc, bot, state);
  };
  // A ligação: 'game' perde e troca a ordem; 'ctrl' é em ordem e confiável.
  const ch = new BroadcastChannel(room);
  const subs = [];
  const closers = [];
  const early = [];
  ch.onmessage = (e) => e.data.from !== seat && (subs.length ? subs.forEach((s) => s(e.data.d)) : early.push(e.data.d));
  let at = 0;
  const out = (d, ctrl) => {
    if (cheat === 'resultado' && d.includes('"t":"result"')) { const m = JSON.parse(d); m.w = 1 - m.w; log.forged = true; d = JSON.stringify(m); }
    if (cheat === 'resumo' && session && session.lock.frame > 300 && !ctrl && d.includes('"sums":[[')) { const m = JSON.parse(d); m.sums = m.sums.map(([f, h]) => [f, h ^ 1]); note(); d = JSON.stringify(m); }
    if (!ctrl && Math.random() < net.loss) return;
    let t = performance.now() + net.lag + (Math.random() * 2 - 1) * net.jit;
    if (ctrl) t = at = Math.max(at, t);
    const dt = t - performance.now();
    const go = () => ch.postMessage({ from: seat, d });
    if (dt > 1) setTimeout(go, dt); else go();
  };
  // Os dois canais abertos antes do primeiro 'oi'.
  await new Promise((r) => setTimeout(r, 1500));
  const m = new M.OnlineMatch({ send: (d) => out(d, false), sendCtrl: (d) => out(d, true), onMessage: (c) => (subs.push(c), early.splice(0).forEach((d) => setTimeout(() => c(d)))), onClose: (c) => closers.push(c), close: () => closers.forEach((c) => c()) }, seat, seat ? 'Bia' : 'Ana');
  window.__m = m;
  if (cheat === 'resultado') {
    // O anúncio falso vai assinado: um trapaceiro que só trocasse o texto seria ignorado pela assinatura.
    const sign = m.signer.sign.bind(m.signer);
    m.signer.sign = (t) => sign(t.replace(/\|([01])$/, (_a, w) => `|${1 - w}`));
  }
  m.onPeerLeft(() => (log.left = m.leftReason));
  O.bindOnline(game, m);
  window.__start = () => coop ? m.start(-1, M.delayFor(net.lag * 2, net.jit * 2), { mode: 'coop', coop: { level: coop, diff: 'normal' } }) : m.start(L.versusLevels()[seed % 3], M.delayFor(net.lag * 2, net.jit * 2));
  if (fast) {
    const loop = game.loop;
    const iv = setInterval(() => {
      if (!session || session.lock.frame < 1) return;
      clearInterval(iv);
      loop.stop();
      let t = loop.time;
      const go = () => { if (window.__halt) return; game.headlessStep((t += 1000 / 7.5), 1000 / 7.5); mc.port2.postMessage(0); };
      const mc = new MessageChannel();
      mc.port1.onmessage = go;
      go();
    }, 50);
  }
}

async function match(b, o) {
  const ctx = await b.newContext();
  const pages = [await ctx.newPage(), await ctx.newPage()];
  await pages[0].setViewportSize(process.env.EMPE ? { width: 420, height: 860 } : { width: 1280, height: 720 });
  await pages[1].setViewportSize(o.portrait ? { width: 420, height: 860 } : { width: 1280, height: 720 });
  const errs = [];
  pages.forEach((p, i) => p.on('pageerror', (e) => errs.push(`[${i}] ${e.message}`)));
  await Promise.all(pages.map((p) => p.goto(BASE)));
  await Promise.all(pages.map((p) => p.waitForFunction(() => window.__skullshift?.scene.isActive('menu'), null, { timeout: 240000 })));
  if (o.cpu) await (await ctx.newCDPSession(pages[1])).send('Emulation.setCPUThrottlingRate', { rate: o.cpu });
  const room = 'ac-' + Math.random();
  const run = (i) => pages[i].evaluate(`(${inPage})(${JSON.stringify({ seat: i, room, cheat: i === 1 ? o.cheat : undefined, net: { lag: 0, jit: 0, loss: 0, ...o.net }, fast: !!o.fast, seed: o.seed ?? 1, coop: o.coop, wipes: o.wipes })})`);
  await Promise.all([run(0), run(1)]);
  await sleep(1200);
  await pages[0].evaluate(() => window.__start());
  const end = Date.now() + (o.secs ?? 90) * 1000;
  let acted = false;
  for (;;) {
    await sleep(400);
    const h = await pages[0].evaluate(() => ({ ...window.__ac, frame: window.__m.guard?.evidence().frames ?? 0, conf: window.__m.guard?.confirmed }));
    if (o.during && !acted && h.frame > 200) { acted = true; await o.during(pages, ctx); }
    if (h.voidAt >= 0 || h.left || h.conf === 'ok' || (o.frames && h.frame > o.frames) || Date.now() > end) break;
    // Arquivo mudado com o vite no ar: o jogo e o teste pegam duas cópias do módulo e o robô não entra.
    if (h.frame > 30 && !h.started) throw new Error('reinicie o vite: o módulo da sessão está duplicado');
  }
  if (SHOTS && o.shot) {
    // No modo rápido nada é desenhado: devolve o relógio ao jogo antes da captura.
    if (o.fast) await pages[0].evaluate(() => { window.__halt = true; const g = window.__skullshift; g.loop.start(g.step.bind(g)); });
    await sleep(900);
    await pages[0].screenshot({ path: `${SHOTS}/${o.shot}.png` });
  }
  await sleep(300);
  const read = (p) => p.evaluate(async () => ({ ...window.__ac, conf: window.__m.guard?.confirmed, prova: window.__m.guard ? (await import('/src/net/evidence.ts')).packEvidence(window.__m.evidence()) : null, key: window.__m.peerKey, slow: window.__m.guard?.pace.slow }));
  const [h, c] = await Promise.all(pages.map(read));
  let diff = null;
  if (o.coop) {
    const d = await Promise.all(pages.map((p) => p.evaluate(() => ({ s: window.__net.sums, d: window.__net.detail }))));
    const f = Object.keys(d[0].s).map(Number).find((k) => k in d[1].s && d[0].s[k] !== d[1].s[k]);
    if (f !== undefined) {
      const [a, b2] = d.map((x) => x.d[f]);
      diff = { f, parts: ['players', 'enemies', 'items', 'misc'].flatMap((k) => (JSON.stringify(a[k]) === JSON.stringify(b2[k]) ? [] : [[k, ...[a[k]].flat(2).map((v, i) => [i, v, [b2[k]].flat(2)[i]]).filter(([, x, y]) => x !== y).slice(0, 8)]])) };
    }
  }
  await ctx.close();
  // As chaves como a sala as teria guardado: cada um mandou a sua.
  return { h, c, keys: [c.key, h.key], errs, diff };
}

const short = (r) => `${r.verdict} (${r.why[0]})`;
(async () => {
  const b = await chromium.launch({ args: ['--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
  const rows = [];
  const say = (...c) => { rows.push(c.join(' | ')); console.log(c.join(' | ')); };
  const want = (k) => !ONLY || ONLY.includes(k);
  let sample = null;

  for (let i = 0; want('honesta') && i < HONEST; i++) {
    const r = await match(b, { fast: true, seed: i + 1, secs: 120, portrait: i % 2 === 1 });
    const e = r.h.prova && JSON.parse(r.h.prova);
    say(`honesta ${i + 1} (${e?.level})`, `${e?.frames} quadros`, `prova ${r.h.prova?.length} letras`, `anulada: ${r.h.voidAt >= 0 ? JSON.stringify(r.h.why) : 'não'}`, `resultado ${r.h.conf}`, `suspeitas ${JSON.stringify(e?.suspicions)}`, r.errs.slice(0, 2).join(';'));
    if (e?.frames) {
      say('  revista', short(await rever(b, r.h.prova, { registered: r.keys, base: BASE })));
      if (!sample || e.result) sample = r;
    }
  }
  for (const level of ['coop_1', 'coop_2', 'coop_3', 'coop_4', 'coop_boss'])
    if (want('coop') || want(level)) {
      const r = await match(b, { fast: true, coop: level, wipes: Array.from({ length: CAI }, (_, i) => 300 + i * 350), frames: 350 * CAI + 400, seed: +opt('semente', 3), secs: 260, net: fastNet });
      const e = r.h.prova && JSON.parse(r.h.prova);
      say(`honesta ${level}, a dupla cai ${CAI} vezes`, `${e?.frames} quadros`, `prova ${r.h.prova?.length} letras`, `anulada: ${r.h.voidAt >= 0 ? JSON.stringify(r.h.why) : 'não'}`, `diferença ${JSON.stringify(r.diff)}`, r.errs.slice(0, 2).join(';'));
      // A queda é posta pelo teste, não pelos comandos: só sem quedas a partida refeita pode bater.
      if (e?.frames && !CAI) say('  revista', short(await rever(b, r.h.prova, { registered: r.keys, base: BASE })));
    }
  const slow = {
    'honesta: 110 ms, perda 5%, em pé, processador 2x mais lento': { net: { lag: 110, jit: 30, loss: 0.05 }, portrait: true, cpu: 2, secs: 100 },
    'honesta: gira a tela 3 vezes': { net: { lag: 40, jit: 10, loss: 0.02 }, secs: 70, during: async (p) => { for (let i = 0; i < 3; i++) { await p[1].setViewportSize({ width: 420, height: 860 }); await sleep(700); await p[1].setViewportSize({ width: 860, height: 420 }); await sleep(700); } } },
    'honesta: trava 5 s (como aba em segundo plano)': { net: { lag: 40, jit: 10, loss: 0.02 }, secs: 70, during: async (p) => { await p[1].evaluate(() => { window.__m.away(true, 'tab'); const l = window.__skullshift.loop; l.sleep(); setTimeout(() => { l.wake(); window.__m.away(false, 'tab'); }, 5000); }); } },
  };
  for (const [k, o] of Object.entries(slow))
    if (want('rede')) {
      const r = await match(b, { ...o, seed: 2, shot: 'rede-' + k.slice(9, 15).trim() });
      const e = r.h.prova && JSON.parse(r.h.prova);
      say(k, `${e?.frames} quadros`, `anulada: ${r.h.voidAt >= 0 ? JSON.stringify(r.h.why) : 'não'}`, `suspeitas ${JSON.stringify(e?.suspicions)}`, r.errs.slice(0, 2).join(';'));
    }
  for (const cheat of ['vida', 'recarga', 'pulo', 'velocidade', 'alcance', 'teleporte', 'item', 'resumo', 'resultado', 'regras']) {
    if (!want(cheat)) continue;
    const r = await match(b, { fast: true, cheat, seed: 1, secs: 120, shot: 'ataque-' + cheat });
    if (cheat === 'regras') { say(cheat, `começou: ${r.h.started}`, `saída: ${r.h.left}`); continue; }
    const at = r.c.cheatAt;
    say(cheat, `detectou: ${r.h.voidAt >= 0 ? `${r.h.why.kind} em ${at >= 0 ? r.h.voidAt - at : '-'} quadros` : 'NÃO'}`, `trapaça no quadro ${at}`, r.errs.slice(0, 2).join(';'));
    if (!r.h.prova) continue;
    say('  com as chaves da sala', short(await rever(b, r.h.prova, { registered: r.keys, base: BASE })));
    if (cheat === 'vida' || cheat === 'resultado') {
      say('  sem chaves', short(await rever(b, r.h.prova, { base: BASE })));
      say('  com a prova do outro lado', short(await rever(b, r.h.prova, { other: r.c.prova, base: BASE })));
      say('  o TRAPACEIRO denuncia o honesto', short(await rever(b, r.c.prova, { registered: r.keys, base: BASE })));
    }
  }
  if (sample && want('forjada')) {
    const ev = JSON.parse(sample.h.prova);
    const forge = async (name, f, o = {}) => { const e = structuredClone(ev); f(e); say(`forjada: ${name}`, short(await rever(b, JSON.stringify(e), { registered: sample.keys, base: BASE, ...o }))); };
    await forge('resumo do outro trocado', (e) => { const s = e.sums[e.sums.length >> 1]; s[2] ^= 5; s[2] >>>= 0; e.suspicions = [{ kind: 'desync', frame: s[0], hard: true }]; });
    await forge('idem, e o outro manda a prova dele', (e) => { const s = e.sums[e.sums.length >> 1]; s[2] ^= 5; s[2] >>>= 0; }, { other: sample.c.prova });
    await forge('comandos do outro trocados', (e) => { const r = e.inputs[1]; for (let i = 8; i < r.length; i += 6) r[i] ^= 16; });
    await forge('semente trocada', (e) => (e.seed = (e.seed + 1) >>> 0));
    await forge('diz que o outro anunciou vitória', (e) => { if (e.result) e.result.peer = { f: e.result.f, w: 1 - e.result.w }; });
  }
  await b.close();
})();
