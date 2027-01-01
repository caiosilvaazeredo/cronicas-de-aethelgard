/**
 * Denúncia de ponta a ponta nos emuladores do Firebase (docs/online/LIGAR.md): dois jogadores começam uma partida, um
 * sai, o outro denuncia; o dono confere, tenta suspender com uma denúncia só (não pode), chega a segunda, suspende;
 * o suspenso vê o motivo, contesta e volta quando o dono retira. Depois, o bloqueio.
 * Uso: URL=http://localhost:5173/ SHOT_DIR=/tmp/x node scripts/online/e2e-denuncia.cjs
 *      REVER=http://localhost:5173/?lang=pt-BR: para depois da 1ª denúncia e refaz a partida da prova (rever-prova.cjs)
 */
const { chromium } = require('playwright');
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const URL_ = (process.env.URL || 'http://localhost:5173/') + '?lang=pt-BR&online=emulador';
const DIR = process.env.SHOT_DIR;
const DB = process.env.EMU_DB || 'http://127.0.0.1:9000';
const results = [];
const ok = (name, v, more = '') => (results.push(!!v), console.log(`${v ? 'OK   ' : 'FALHA'} ${name}${v ? '' : ' — ' + more}`));
const dev = (...a) => {
  const p = spawnSync(process.execPath, [path.join(__dirname, 'denuncias.cjs'), ...a, '--emulador'], { encoding: 'utf8' });
  return { code: p.status, out: p.stdout + p.stderr };
};
const db = async (p, method = 'GET') => (await fetch(`${DB}/${p}.json?ns=demo-skullshift-default-rtdb`, { method, headers: { Authorization: 'Bearer owner' } })).json();

(async () => {
  for (const n of ['rooms', 'met', 'keys', 'reports', 'reportRate', 'bans', 'appeals']) await db(n, 'DELETE');
  const b = await chromium.launch({ args: ['--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
  const errs = [];
  const open = async (name) => {
    const p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
    p.who = name;
    p.on('pageerror', (e) => errs.push(`${name}: ${e.message}`));
    await p.goto(URL_);
    await p.waitForFunction(() => window.__skullshift?.scene.isActive('menu'), null, { timeout: 240000 });
    await p.evaluate(async (n) => {
      (await import('/src/game/names.ts')).setNameMode(0, 'temp', n);
      window.__skullshift.scene.getScene('menu').scene.start('online');
    }, name);
    await p.waitForFunction(() => window.__skullshift.scene.isActive('online'), null, { timeout: 15000 });
    await sleep(500);
    return p;
  };
  const wait = async (p, fn, arg, why, ms = 30000) => {
    try {
      await p.waitForFunction(fn, arg, { timeout: ms });
      return true;
    } catch {
      console.log('tela:', await p.evaluate(() => window.__skullshift.scene.getScenes(true).map((s) => s.sys.settings.key + ':' + (s.status?.text ?? ''))).catch(() => '?'));
      if (DIR) await p.screenshot({ path: `${DIR}/falha.png` }).catch(() => {});
      throw new Error(`${p.who}: ${why}`);
    }
  };
  const shot = (p, n) => (DIR ? p.screenshot({ path: `${DIR}/${n}.png` }) : null);
  const on = (p, key) => wait(p, (k) => window.__skullshift.scene.isActive(k), key, `tela ${key} não abriu`);
  const panel = (p) => p.evaluate(() => window.__skullshift.scene.getScene('report').children.list.filter((o) => o.type === 'Text').map((t) => t.text).join(' | '));
  /** Escolhe uma linha do painel pelo começo do rótulo, com as setas e o ENTER. */
  const pick = async (p, label) => {
    await on(p, 'report');
    const i = await p.evaluate((l) => window.__skullshift.scene.getScene('report').rows.findIndex((r) => r.label.startsWith(l)), label);
    if (i < 0) throw new Error(`${p.who}: sem a linha ${label} em ${await panel(p)}`);
    const at = await p.evaluate(() => window.__skullshift.scene.getScene('report').sel);
    for (let k = at; k < i; k++) await p.keyboard.press('ArrowDown');
    for (let k = at; k > i; k--) await p.keyboard.press('ArrowUp');
    await sleep(80);
    await p.keyboard.press('Enter');
    await sleep(250);
  };
  const write = async (p, label, text) => {
    await pick(p, label);
    await p.waitForSelector('input');
    await sleep(80);
    await p.keyboard.type(text);
    await p.keyboard.press('Enter');
    await sleep(400);
  };
  const host = async (p) => {
    await p.keyboard.press('c');
    await wait(p, () => !!window.__skullshift.scene.getScene('online').room?.code, null, 'não criou a sala');
    return p.evaluate(() => window.__skullshift.scene.getScene('online').room.code);
  };
  const join = async (p, code) => {
    await p.keyboard.press('e');
    await sleep(250);
    await p.keyboard.type(code.toLowerCase(), { delay: 40 });
  };
  const status = (p) => p.evaluate(() => window.__skullshift.scene.getScene('online').status?.text ?? '');

  const [ana, bia] = [await open('Ana'), await open('Bia')];
  console.log('— partida, pausa e fim');
  await join(bia, await host(ana));
  await wait(ana, () => /ping/.test(window.__skullshift.scene.getScene('online').status?.text ?? ''), null, 'não ligou');
  await wait(bia, () => /conectado/.test(window.__skullshift.scene.getScene('online').status?.text ?? ''), null, 'não conectou');
  await ana.keyboard.press('Enter');
  for (const p of [ana, bia]) await wait(p, () => window.__skullshift.scene.isActive('game') && window.__skullshift.scene.getScene('game').net?.lock.frame > 120, null, 'a partida não andou', 90000);
  await ana.keyboard.press('Escape');
  await sleep(300);
  await shot(ana, '1-pausa');
  await ana.keyboard.press('ArrowDown');
  await ana.keyboard.press('ArrowDown');
  await ana.keyboard.press('Enter');
  await on(ana, 'report');
  await sleep(300);
  await shot(ana, '2-motivos');
  ok('a pausa abre a denúncia com o nome do outro', /DENUNCIAR BIA/i.test(await panel(ana)), await panel(ana));
  const f0 = await ana.evaluate(() => window.__skullshift.scene.getScene('game').net.lock.frame);
  await sleep(1200);
  ok('a partida não para com o painel aberto', (await ana.evaluate(() => window.__skullshift.scene.getScene('game').net.lock.frame)) > f0 + 20);
  await ana.keyboard.press('Escape');
  await sleep(300);
  ok('ESC fecha só o painel, não a pausa', await ana.evaluate(() => !window.__skullshift.scene.isActive('report') && !!window.__skullshift.scene.getScene('ui').pauseBox));
  await ana.keyboard.press('Escape');
  // A tela do fim, só para ver o botão (a partida de verdade acaba com a saída da Bia).
  await bia.close();
  await wait(ana, () => window.__skullshift.scene.getScene('game').ended, null, 'não viu a saída', 40000);
  await sleep(900);
  await shot(ana, '3-saiu');
  await ana.keyboard.press('d');
  await on(ana, 'report');
  await sleep(3500);
  ok('o painel segura a saída automática da partida', await ana.evaluate(() => window.__skullshift.scene.isActive('report') && window.__skullshift.scene.isActive('game')));
  await pick(ana, 'SAIU DE PROPÓSITO');
  await write(ana, 'ESCREVER', 'saiu perdendo');
  await shot(ana, '4-conferir');
  const seen = await panel(ana);
  ok('mostra o que vai: comentário, prova e código', /saiu perdendo/.test(seen) && /KB/.test(seen) && !/Ana/.test(seen), seen);
  await pick(ana, 'ENVIAR');
  await wait(ana, () => window.__skullshift.scene.getScene('report').step === 'done', null, 'não enviou');
  await shot(ana, '5-recebida');
  await pick(ana, 'FECHAR');
  await on(ana, 'online');
  await sleep(500);
  await shot(ana, '6-online');
  await ana.keyboard.press('d');
  await on(ana, 'report');
  await sleep(200);
  ok('a segunda na mesma sala não é oferecida', /já denunciou/.test(await panel(ana)) && !/TRAPAÇA/.test(await panel(ana)));
  await ana.keyboard.press('Escape');
  await sleep(200);

  console.log('— o dono');
  const reports = await db('reports');
  const from = Object.keys(reports)[0];
  const against = Object.keys(reports[from])[0];
  const body = Object.values(reports[from][against])[0];
  ok('no banco só há o que foi mostrado', JSON.stringify(Object.keys(body).sort()) === JSON.stringify(['at', 'build', 'left', 'mode', 'note', 'proof', 'reason', 'v']), Object.keys(body).join());
  ok('sem nomes dentro da prova', !/Ana|Bia/.test(body.proof));
  console.log(`      prova: ${body.proof.length} letras`);
  const list = dev('listar');
  const id = /^ {2}([0-9a-f]{8}) /m.exec(list.out)?.[1];
  ok('listar mostra a denúncia', !!id && /saiu perdendo/.test(list.out), list.out);
  const see = dev('ver', id);
  console.log(see.out.replace(/^/gm, '      '));
  ok('ver: os dois confirmaram a sala e a chave confere', /confirmaram a sala: sim/.test(see.out) && /é a que ele mesmo guardou/.test(see.out));
  ok('suspender antes de decidir: não', /está aberta/.test(dev('suspender', id, '--dias', '3').out));
  dev('procedente', id);
  const solo = dev('suspender', id, '--dias', '3');
  ok('uma denúncia sozinha não suspende', solo.code === 1 && /sozinha não suspende/.test(solo.out) && !(await db('bans')), solo.out);
  if (process.env.REVER) {
    // Só até aqui: a revisão abre o próprio navegador, e este fecha antes.
    await b.close();
    const rv = dev('rever', id, '--base', process.env.REVER);
    console.log(rv.out.replace(/^/gm, '      '));
    ok('rever: refez a partida e anotou', /Anotado/.test(rv.out));
    ok('uma prova sem trapaça não libera a suspensão', dev('suspender', id, '--dias', '3').code === 1);
    process.exit(results.includes(false) ? 1 : 0);
  }

  console.log('— a mesma pessoa volta, outra a denuncia');
  const caio = await open('Caio');
  // A Bia fechou a aba mas não limpou o navegador: o mesmo login. Abre de novo no mesmo contexto.
  const bia2 = await bia.context().newPage();
  bia2.who = 'Bia';
  await bia2.goto(URL_);
  await bia2.waitForFunction(() => window.__skullshift?.scene.isActive('menu'), null, { timeout: 120000 });
  await bia2.evaluate(() => window.__skullshift.scene.getScene('menu').scene.start('online'));
  await on(bia2, 'online');
  await sleep(500);
  await join(bia2, await host(caio));
  await wait(caio, () => /ping/.test(window.__skullshift.scene.getScene('online').status?.text ?? ''), null, 'não ligou');
  await caio.keyboard.press('Escape');
  await sleep(500);
  await caio.keyboard.press('d');
  await pick(caio, 'TRAPAÇA');
  ok('sem partida, diz que não há prova', /não começou/.test(await panel(caio)), await panel(caio));
  await pick(caio, 'ENVIAR');
  await wait(caio, () => window.__skullshift.scene.getScene('report').step === 'done', null, 'não enviou');
  const id2 = /^ {2}([0-9a-f]{8}) /m.exec(dev('listar').out)?.[1];
  dev('procedente', id2);
  const ban = dev('suspender', id, '--dias', '3', '--motivo', 'quit');
  console.log(ban.out.replace(/^/gm, '      '));
  ok('com duas procedentes de identidades diferentes, suspende', ban.code === 0 && !!(await db('bans'))?.[against], ban.out);

  console.log('— a suspensão no jogo');
  await sleep(500);
  await bia2.keyboard.press('Escape');
  await sleep(400);
  await bia2.keyboard.press('c');
  await on(bia2, 'report');
  await sleep(300);
  await shot(bia2, '7-suspensa');
  const txt = await panel(bia2);
  ok('mostra prazo, motivo e caso', /até \d/.test(txt) && /SAIU DE PROPÓSITO/.test(txt) && /Caso [0-9a-f]{8}/.test(txt), txt);
  await write(bia2, 'CONTESTAR', 'caiu a internet');
  ok('contestação enviada', /Contestação enviada/.test(await panel(bia2)), await panel(bia2));
  const sus = dev('suspensos');
  ok('o dono lê a contestação', /caiu a internet/.test(sus.out), sus.out);
  dev('retirar', against);
  await bia2.keyboard.press('Escape');
  await sleep(300);
  const code = await host(bia2);
  ok('retirada, ela volta a criar sala', /^\w{5}$/.test(code));

  console.log('— bloqueio');
  await bia2.keyboard.press('Escape');
  await sleep(300);
  await caio.keyboard.press('ArrowDown');
  await pick(caio, 'BLOQUEAR');
  await shot(caio, '8-bloqueou');
  await caio.keyboard.press('Escape');
  await sleep(300);
  const c2 = await host(bia2);
  await join(caio, c2);
  await wait(caio, () => /Você bloqueou/.test(window.__skullshift.scene.getScene('online').status?.text ?? ''), null, 'entrou na sala de quem bloqueou');
  ok('não entra na sala de quem bloqueou', true);
  await bia2.keyboard.press('Escape');
  await caio.keyboard.press('Escape');
  await sleep(400);
  const c3 = await host(caio);
  await join(bia2, c3);
  await wait(caio, () => /ficou de fora/.test(window.__skullshift.scene.getScene('online').status?.text ?? ''), null, 'não tirou o bloqueado');
  await sleep(1500);
  ok('o bloqueado fica de fora e a sala continua esperando', (await db(`rooms/${c3}/info`))?.guest === undefined);
  await wait(bia2, () => /não respondeu|não abriu/.test(window.__skullshift.scene.getScene('online').status?.text ?? ''), null, 'o bloqueado não saiu da espera', 40000);
  console.log('      o bloqueado lê:', await status(bia2));
  await caio.keyboard.press('Escape');
  await sleep(400);
  await shot(caio, '9-inicio');
  await caio.keyboard.press('b');
  await on(caio, 'report');
  await sleep(200);
  await shot(caio, '10-bloqueados');
  await pick(caio, 'Jogador 2');
  ok('desbloqueou', /Ninguém bloqueado/.test(await panel(caio)), await panel(caio));

  console.log('— prazos');
  const now = Date.now();
  const age = await db('reports');
  for (const [f, x] of Object.entries(age)) for (const [t, y] of Object.entries(x)) for (const c of Object.keys(y)) await fetch(`${DB}/reports/${f}/${t}/${c}/at.json?ns=demo-skullshift-default-rtdb`, { method: 'PUT', headers: { Authorization: 'Bearer owner' }, body: String(now - 91 * 86400000) });
  ok('limpar só mostra', /2 denúncias.*Nada foi apagado/.test(dev('limpar').out) && !!(await db('reports')));
  dev('limpar', '--valer');
  ok('limpar --valer apaga as de mais de 90 dias', (await db('reports')) === null);
  ok('sem erros na página', !errs.length, errs.join(' · '));
  await b.close();
  const bad = results.filter((x) => !x).length;
  console.log(bad ? `\n${bad} de ${results.length} FALHARAM` : `\nOK: ${results.length} conferências`);
  process.exit(bad ? 1 : 0);
})().catch((e) => {
  console.error('FALHOU:', e.message);
  process.exit(1);
});
