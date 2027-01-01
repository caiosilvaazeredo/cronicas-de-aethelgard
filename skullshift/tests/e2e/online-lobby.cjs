/**
 * Teste de ponta a ponta da sala online, como um jogador faria: aba 1 cria a sala, aba 2 digita o
 * código, as duas se ligam direto (WebRTC), quem criou aperta COMEÇAR e as duas entram na mesma
 * partida. Depois a aba 2 fecha e a aba 1 tem que avisar e voltar ao menu.
 * Antes, CANCELAR de verdade: criar → cancelar → criar de novo dá outro código, e o código
 * cancelado não acha mais a sala.
 * Usa ?online=local (banco de mentira entre abas), sem Firebase.
 * Roda duas vezes (B8): VERSUS (desce para a linha "fase", troca a fase e confere que os dois jogam a fase
 * escolhida) e COOP (a linha "modo" troca para COOP; os dois entram no coop, na mesma fase). MODE=versus ou
 * MODE=coop roda só um.
 *
 * Uso (com o servidor de desenvolvimento rodando: npx vite --port 5173):
 *   node tests/e2e/online-lobby.cjs
 * BANCO=emulador: o SDK do Firebase contra os emuladores (docs/online/LIGAR.md), com uma identidade por aba
 * (MESMO=1: as duas abas do mesmo navegador, que o Firebase vê como a mesma pessoa).
 */
const { chromium } = require('playwright');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const URL = (process.env.URL || 'http://localhost:5173/') + '?lang=pt-BR&online=' + (process.env.BANCO || 'local');
const APART = process.env.BANCO === 'emulador' && !process.env.MESMO;

async function run(MODE) {
  console.log(`--- ${MODE.toUpperCase()} ---`);
  const b = await chromium.launch({ args: ['--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
  const ctx = await b.newContext();
  const pages = [await ctx.newPage(), await (APART ? await b.newContext() : ctx).newPage()];
  await pages[0].setViewportSize({ width: 1280, height: 720 });
  await pages[1].setViewportSize({ width: 1280, height: 720 });
  const errs = [];
  pages.forEach((p, i) => p.on('pageerror', (e) => errs.push(`[${i}] ${e.message} @ ${(e.stack || "").split("\n").slice(1, 4).join(" | ")}`)));
  if (process.env.LOG) pages.forEach((p, i) => p.on('console', (m) => console.log(`[${i}]`, m.text())));
  const fail = async (why) => {
    const st = await Promise.all(pages.map((p) => p.evaluate(() => window.__skullshift.scene.getScene('online')?.status?.text ?? '-').catch(() => '?')));
    console.log('FALHOU:', why, JSON.stringify(errs.slice(0, 5)), 'telas:', JSON.stringify(st));
    await pages[0].screenshot({ path: `${process.env.SHOT_DIR || require('os').tmpdir()}/lobby-fail-0.png` }).catch(() => {});
    await b.close();
    process.exit(1);
  };
  const scene = (p, key) => p.evaluate((k) => window.__skullshift.scene.isActive(k), key);
  const waitFor = async (p, fn, arg, ms, why) => {
    try {
      await p.waitForFunction(fn, arg, { timeout: ms });
    } catch {
      await fail(why);
    }
  };
  const status = (p) => p.evaluate(() => window.__skullshift.scene.getScene('online').status?.text ?? '');

  await pages[0].goto(URL);
  await pages[1].goto(URL);
  for (const p of pages) await waitFor(p, () => window.__skullshift?.scene.isActive('menu'), null, 240000, 'menu não abriu');
  await pages[0].evaluate(() => localStorage.removeItem('skullshift.netdev'));
  // NAMES=1: os dois com nome escolhido (contorna o "nome padrão vai vazio" quando ele trava a sala; R3, MPV3-01).
  if (process.env.NAMES === '1')
    for (const [i, p] of pages.entries()) await p.evaluate(async (n) => (await import('/src/game/names.ts')).setNameMode(0, 'temp', n), ['Ana', 'Bia'][i]);
  for (const p of pages) await p.evaluate(() => window.__skullshift.scene.getScene('menu').scene.start('online'));
  for (const p of pages) await waitFor(p, () => window.__skullshift.scene.isActive('online'), null, 10000, 'tela online não abriu');
  await sleep(400);

  // CANCELAR cancela mesmo: a sala some e criar de novo dá outro código.
  await pages[0].keyboard.press('c');
  await waitFor(pages[0], () => !!window.__skullshift.scene.getScene('online').room?.code, null, 10000, 'sala (a cancelar) não foi criada');
  const oldCode = await pages[0].evaluate(() => window.__skullshift.scene.getScene('online').room.code);
  await pages[0].keyboard.press('Escape');
  await waitFor(pages[0], () => { const s = window.__skullshift.scene.getScene('online'); return s.stage === 'home' && !s.room && !s.busy; }, null, 5000, 'CANCELAR não voltou ao começo');
  await pages[1].keyboard.press('e');
  await sleep(200);
  await pages[1].keyboard.type(oldCode.toLowerCase(), { delay: 40 });
  await pages[1].keyboard.press('Enter');
  await waitFor(pages[1], () => /não encontrada/.test(window.__skullshift.scene.getScene('online').status?.text ?? ''), null, 10000, 'o código cancelado ainda achou a sala');
  await pages[1].keyboard.press('Escape');
  await waitFor(pages[1], () => window.__skullshift.scene.getScene('online').stage === 'home', null, 5000, 'VOLTAR não voltou ao começo');
  await sleep(300);
  console.log('cancelar: ok (código cancelado', oldCode + ')');

  // Aba 1: CRIAR SALA (tecla C).
  await pages[0].keyboard.press('c');
  await waitFor(pages[0], () => !!window.__skullshift.scene.getScene('online').room?.code, null, 10000, 'sala não foi criada');
  const code = await pages[0].evaluate(() => window.__skullshift.scene.getScene('online').room.code);
  console.log('código da sala:', code);
  if (code === oldCode) await fail('criar de novo repetiu o código cancelado');
  // A sala abre na linha "modo" (VERSUS). Versus: desce para "fase" e troca a fase. Coop: troca o modo para COOP.
  const before = await pages[0].evaluate(() => { const s = window.__skullshift.scene.getScene('online'); return { mode: s.mode, level: s.level }; });
  if (before.mode !== 'versus') await fail('a sala não abriu em VERSUS: ' + JSON.stringify(before));
  if (MODE === 'versus') await pages[0].keyboard.press('ArrowDown');
  await pages[0].keyboard.press('ArrowRight');
  await sleep(200);
  const chosen = await pages[0].evaluate(() => { const s = window.__skullshift.scene.getScene('online'); return { mode: s.mode, level: s.level, coop: s.coopLevel }; });
  if (chosen.mode !== MODE) await fail(`a escolha não ficou em ${MODE}: ${JSON.stringify(chosen)}`);
  if (MODE === 'versus' && chosen.level === before.level) await fail('a seta não trocou a fase do Versus: ' + JSON.stringify(chosen));
  console.log('escolha da sala:', JSON.stringify(chosen));
  const shots = process.env.SHOT_DIR;
  if (shots) await pages[0].screenshot({ path: `${shots}/lobby-${MODE}-host.png` });

  if (process.env.VIA_LINK) {
    // Aba 2 abre o link de convite (?sala=CÓDIGO): entra sozinha, sem digitar.
    await pages[1].goto(URL + '&sala=' + code.toLowerCase());
  } else {
    // Aba 2: ENTRAR COM CÓDIGO (tecla E), digita em minúsculas e confirma.
    await pages[1].keyboard.press('e');
    await sleep(200);
    await pages[1].keyboard.type(code.toLowerCase(), { delay: 60 });
    if (shots) await pages[1].screenshot({ path: `${shots}/lobby-${MODE}-join.png` });
    console.log('digitado:', await pages[1].evaluate(() => window.__skullshift.scene.getScene('online').code));
    await pages[1].keyboard.press('Enter');
  }
  await waitFor(pages[0], () => /ping/.test(window.__skullshift.scene.getScene('online').status?.text ?? ''), null, 30000, 'quem criou não viu o amigo entrar');
  console.log('aba 1:', await status(pages[0]));
  await waitFor(pages[1], () => /conectado/.test(window.__skullshift.scene.getScene('online').status?.text ?? ''), null, 10000, 'quem entrou não conectou');
  console.log('aba 2:', await status(pages[1]));
  const re = MODE === 'coop' ? /COOP/ : /VERSUS/;
  await waitFor(pages[1], (src) => new RegExp(src).test(window.__skullshift.scene.getScene('online').roomText?.text ?? ''), re.source, 10000, `quem entrou não viu ${MODE.toUpperCase()} na sala`);
  console.log('aba 2 vê:', JSON.stringify(await pages[1].evaluate(() => window.__skullshift.scene.getScene('online').roomText.text)));
  if (shots) await pages[1].screenshot({ path: `${shots}/lobby-${MODE}-guest-ready.png` });
  if (shots) await pages[0].screenshot({ path: `${shots}/lobby-${MODE}-ready.png` });

  // COMEÇAR (ENTER) na aba 1; as duas entram no jogo.
  await pages[0].keyboard.press('Enter');
  for (const p of pages) await waitFor(p, () => window.__skullshift.scene.isActive('game') && !!window.__skullshift.scene.getScene('game').net, null, 60000, 'a partida não começou');
  await sleep(6000);
  const frames = await Promise.all(pages.map((p) => p.evaluate(() => window.__skullshift.scene.getScene('game').net.lock.frame)));
  const levels = await Promise.all(pages.map((p) => p.evaluate(() => { const g = window.__skullshift.scene.getScene('game'); return { mode: g.mode, level: g.levelIndex ?? null, coop: g.coopArgs?.level ?? null }; })));
  const desyncs = await Promise.all(pages.map((p) => p.evaluate(() => window.__skullshift.scene.getScene('game').net.desyncs)));
  console.log('quadros:', frames, 'fase:', levels, 'divergências:', desyncs);
  if (shots) await pages[1].screenshot({ path: `${shots}/lobby-${MODE}-game.png` });
  if (frames.some((f) => f < 120)) await fail('a partida não andou');
  if (levels.some((l) => l.mode !== MODE)) await fail(`a partida não é ${MODE}: ${JSON.stringify(levels)}`);
  if (MODE === 'versus' && levels.some((l) => l.level !== chosen.level)) await fail(`os dois não estão na fase escolhida (${chosen.level}): ${JSON.stringify(levels)}`);
  if (MODE === 'coop' && levels.some((l) => l.coop !== chosen.coop)) await fail(`os dois não estão na fase do coop escolhida (${chosen.coop}): ${JSON.stringify(levels)}`);
  if (desyncs.some((d) => d && d.length)) await fail('os jogos ficaram diferentes');

  // A aba 2 fecha: a aba 1 avisa e volta ao lugar do modo (V2 da R3): Versus → tela online ("a sala acabou"),
  // coop → mapa do coop.
  await pages[1].close();
  const dest = MODE === 'coop' ? 'coop' : 'online';
  await waitFor(pages[0], (k) => window.__skullshift.scene.isActive(k) && !window.__skullshift.scene.isActive('game'), dest, 40000, `quem ficou não voltou a '${dest}' quando o amigo saiu`);
  if (shots) await pages[0].screenshot({ path: `${shots}/lobby-${MODE}-end.png` });
  console.log('quem ficou foi para:', dest, '·', JSON.stringify(await status(pages[0]).catch(() => '')));
  if (errs.length) await fail('erros na página');
  console.log(`OK (${MODE}): sala, código, ligação direta, partida e saída`);
  await b.close();
}

(async () => {
  for (const m of process.env.MODE ? [process.env.MODE] : ['versus', 'coop']) await run(m);
})();
