// Caça às falhas no navegador, do relato ao prêmio, com chave EFÊMERA (criada numa pasta temporária e apagada).
//   npx vite --port 5381   e   BASE=http://localhost:5381 node scripts/bounty/e2e.cjs
// Nada sai da máquina: o GitHub é atendido aqui mesmo e qualquer outro endereço de fora é recusado.
// Capturas em validacao/bounty/ (fora do git).
const { chromium, devices } = require('playwright');
const { execFileSync, spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const BASE = process.env.BASE || 'http://localhost:5381';
const OUT = path.join(process.env.OUT || path.join(__dirname, '..', '..', 'validacao', 'bounty'), '/');
fs.mkdirSync(OUT, { recursive: true });
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bounty-e2e-'));
const raiz = path.join(dir, 'repo');
const env = { ...process.env, BOUNTY_RAIZ: raiz, SKULLSHIFT_BOUNTY_CHAVE: path.join(dir, 'fora', 'k.pem') };
const dev = (s, ...a) => {
  const r = spawnSync(process.execPath, [path.join(__dirname, s), ...a], { env, encoding: 'utf8' });
  if (r.status) throw new Error(`${s} ${a.join(' ')}: ${r.stderr}`);
  return r.stdout;
};
const git = (...a) => execFileSync('git', ['-C', raiz, '-c', 'user.name=t', '-c', 'user.email=t@t', ...a], { encoding: 'utf8' }).trim();
let bad = 0;
const check = (name, ok, info = '') => { if (!ok) bad++; console.log(`${ok ? 'OK   ' : 'FALHA'} ${name}${info ? ` — ${info}` : ''}`); };

(async () => {
  fs.mkdirSync(raiz, { recursive: true });
  git('init', '-q');
  fs.writeFileSync(path.join(raiz, 'a'), '1');
  git('add', 'a');
  git('commit', '-qm', 'conserto');
  dev('chave.cjs');
  const pub = fs.readFileSync(path.join(raiz, 'src/data/bountykey.json'), 'utf8');

  const b = await chromium.launch();
  const errs = [];
  const outside = [];
  let key = 'null';
  let lista = null;
  const page = async (ctxOpts) => {
    const ctx = await b.newContext({ locale: 'pt-BR', acceptDownloads: true, serviceWorkers: 'block', ...ctxOpts });
    await ctx.route((u) => u.hostname !== 'localhost', (r) => {
      const u = r.request().url();
      if (u.includes('raw.githubusercontent.com') && u.includes('premios.json')) return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ v: 1, lista }) });
      // A busca das fases editadas já existia (editor/github.ts): recusada também, mas não é daqui.
      if (!u.includes('leveledits.json')) outside.push(u.slice(0, 90));
      return r.abort();
    });
    await ctx.route('**/src/data/bountykey.json*', (r) => r.fulfill({ contentType: 'text/javascript', body: `export default ${key}` }));
    await ctx.addInitScript(() => { window.__open = []; window.open = (...a) => (window.__open.push(a), null); });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errs.push(e.message));
    return p;
  };
  const menu = async (p) => {
    await p.goto(`${BASE}/?lang=pt-BR`);
    await p.waitForFunction(() => window.__skullshift?.scene.isActive('menu'), null, { timeout: 180000 });
    await p.waitForTimeout(600);
  };
  const byBug = async (p) => { await p.keyboard.press('b'); await p.waitForSelector('.bt', { timeout: 15000 }); await p.waitForTimeout(700); };
  const btn = (p, t) => p.locator('.bt-b', { hasText: new RegExp(`^${t}$`) }).first();
  const on = (p) => p.evaluate(async () => (await import('/src/game/ossianskin.ts')).skinOn());

  // 1. Sem chave: em breve, e o relato já funciona.
  let p = await page({ viewport: { width: 1280, height: 720 } });
  await menu(p);
  await p.screenshot({ path: `${OUT}01-menu.png` });
  await byBug(p);
  await p.screenshot({ path: `${OUT}02-relato.png` });
  const open = btn(p, 'ABRIR NO GITHUB');
  check('sem descrição não abre a página', await open.isDisabled());
  await p.fill('.bt textarea', 'A porta da fase 2 não abre.\nEntrei pela esquerda. WASD e espaço digitados aqui.');
  const labels = await p.locator('.bt-p b').allTextContents();
  check('a pessoa vê as partes', ['Versão do jogo', 'Aparelho', 'Idioma', 'Código do jogador', 'Foto da tela'].every((l) => labels.includes(l)), labels.join(', '));
  await p.locator('.bt-p', { hasText: 'Aparelho' }).locator('input').uncheck();
  await open.click();
  const opened = await p.evaluate(() => window.__open);
  const body = new URL(opened[0][0]).searchParams.get('body');
  check('issue preenchida, sem a parte tirada', /github\.com\/.+\/issues\/new/.test(opened[0][0]) && body.includes('A porta da fase 2') && !body.includes('Mozilla'), opened[0][0].slice(0, 80));
  const [d] = await Promise.all([p.waitForEvent('download'), btn(p, 'BAIXAR').click()]);
  check('baixar entrega o mesmo texto', fs.readFileSync(await d.path(), 'utf8') === body, d.suggestedFilename());
  await p.locator('.bt-k', { hasText: 'segurança' }).click();
  check('segurança: sem issue pública, texto mantido', (await open.count()) === 0 && (await p.inputValue('.bt textarea')).includes('porta'));
  await p.screenshot({ path: `${OUT}03-seguranca.png` });
  await btn(p, 'AVISAR EM PARTICULAR').click();
  const second = (await p.evaluate(() => window.__open))[1][0];
  check('segurança: aviso particular, sem o relato no endereço', second.endsWith('/security/advisories/new'), second);
  await btn(p, 'MEU PRÊMIO').click();
  await p.waitForTimeout(500);
  await p.screenshot({ path: `${OUT}04-em-breve.png` });
  check('sem chave: em breve', (await p.locator('.bt').innerText()).includes('Em breve') && (await btn(p, 'CONFERIR').isDisabled()));
  const code = (await p.locator('.bt-code').innerText()).trim();
  await p.keyboard.press('Escape');
  await p.waitForTimeout(900);
  check('ESC volta ao menu', await p.evaluate(() => window.__skullshift.scene.isActive('menu') && !document.querySelector('.bt')));

  // 2. O dev: registra, reconhece, corrige, premia. 3. Cola o prêmio.
  dev('falhas.cjs', 'nova', 'Porta da fase 2', '--gravidade', 'alta', '--jogador', code);
  dev('falhas.cjs', 'reconhecer', 'F-0001');
  dev('falhas.cjs', 'corrigir', 'F-0001', '--commit', git('rev-parse', 'HEAD'));
  const token = /SKB1\.\S+/.exec(dev('premiar.cjs', 'F-0001', '--jogador', code))[0];
  key = pub;
  await menu(p);
  check('com chave e sem prêmio: sem roupa', !(await on(p)));
  await byBug(p);
  await btn(p, 'MEU PRÊMIO').click();
  check('código continua o mesmo ao reabrir', (await p.locator('.bt-code').innerText()).trim() === code);
  const conf = async (t) => { await p.fill('.bt textarea', t); await btn(p, 'CONFERIR').click(); await p.waitForSelector('[role=status]'); await p.waitForTimeout(250); return p.locator('[role=status]').innerText(); };
  check('alterado: recusado', (await conf(token.replace(/.$/, '').replace('SKB1.e', 'SKB1.f'))).includes('não é um prêmio válido') && !(await on(p)));
  const ok = await conf(token);
  check('certo: aceito e vestido', ok.includes('Prêmio conferido') && (await on(p)), ok);
  check('de novo: repetido', (await conf(token)).includes('já está com você'));
  await p.waitForTimeout(600);
  await p.screenshot({ path: `${OUT}05-premio.png` });
  await p.locator('[data-k=wear]').click();
  check('tirar a roupa', !(await on(p)));
  await p.locator('[data-k=wear]').click();
  check('vestir de novo', await on(p));
  const achs = await p.evaluate(async () => { const a = await import('/src/game/achievements.ts'); a.checkAchievements(); return a.shownAchievements().filter((x) => x.signed).map((x) => [x.id, a.achOn(x)]); });
  check('conquistas', JSON.stringify(achs) === '[["bug1",true],["bug3",false],["bugbig",true]]', JSON.stringify(achs));

  // 4. Da pausa, com fase aberta.
  await menu(p);
  check('vestida ao abrir de novo', await on(p));
  await p.evaluate(() => { const g = window.__skullshift; g.scene.getScene('menu').scene.start('game', { mode: 'story', devices: ['kb-left'], level: 1 }); });
  await p.waitForFunction(() => window.__skullshift.scene.getScene('game')?.players?.length, null, { timeout: 90000 });
  await p.waitForTimeout(2500);
  await p.evaluate(() => window.__skullshift.scene.getScene('ui').openPause());
  await p.waitForTimeout(500);
  await p.screenshot({ path: `${OUT}06-pausa.png` });
  await p.evaluate(() => window.__skullshift.scene.getScene('ui').pauseRows.find((r) => r.label === 'ACHEI UMA FALHA').act());
  await p.waitForSelector('.bt');
  await p.waitForTimeout(700);
  const txt = await p.locator('.bt').innerText();
  check('da pausa: fase e posição juntas', /Fase/.test(txt) && /cenário \d+, x \d+/.test(txt), /cenário.*/.exec(txt)?.[0]);
  const shot = await p.evaluate(() => { const i = document.querySelector('.bt-p img'); return i ? [i.naturalWidth, i.naturalHeight] : null; });
  check('foto da tela', !!shot && shot[0] > 300, JSON.stringify(shot));
  await p.screenshot({ path: `${OUT}07-da-pausa.png` });
  await btn(p, 'VOLTAR').click();
  await p.waitForTimeout(400);
  check('volta para a pausa', await p.evaluate(() => { const u = window.__skullshift.scene.getScene('ui'); return u.sys.isActive() && u.paused && window.__skullshift.scene.isPaused('game'); }));

  // 5. Revogado na lista publicada: some sozinho ao abrir.
  dev('premiar.cjs', '--revogar', 'F-0001');
  lista = JSON.parse(fs.readFileSync(path.join(raiz, 'src/data/premios.json'), 'utf8')).lista;
  await menu(p);
  await p.waitForTimeout(1500);
  check('revogado: a roupa sai', !(await on(p)));
  // 6. Restaurado: volta pela lista, sem colar nada; save editado não ajuda quem não ganhou.
  dev('premiar.cjs', '--restaurar', 'F-0001');
  lista = JSON.parse(fs.readFileSync(path.join(raiz, 'src/data/premios.json'), 'utf8')).lista;
  await menu(p);
  await p.waitForTimeout(1500);
  check('restaurado: volta sozinho pela lista', await on(p));
  await p.context().close();

  // 7. Outra pessoa, em pé no celular, com o save editado à mão e o prêmio alheio.
  p = await page({ ...devices['iPhone 13'] });
  await menu(p);
  await p.screenshot({ path: `${OUT}08-menu-celular.png` });
  await p.evaluate(async () => void (await import('/src/scenes/BountyScene.ts')).openBounty(window.__skullshift.scene.getScene('menu'), 'title'));
  await p.waitForSelector('.bt');
  await p.waitForTimeout(900);
  await p.screenshot({ path: `${OUT}09-relato-celular.png`, fullPage: false });
  await btn(p, 'MEU PRÊMIO').click();
  await p.waitForTimeout(400);
  await p.screenshot({ path: `${OUT}10-premio-celular.png` });
  check('sem rolagem para o lado', await p.evaluate(() => document.querySelector('.bt').scrollWidth <= window.innerWidth));
  check('prêmio alheio: recusado', (await conf(token)).includes('outro código de jogador'));
  await p.evaluate((t) => { for (const k of ['skullshift.bounty.v1', 'skullshift.bounty.bak.v1']) { const s = JSON.parse(localStorage.getItem(k) || 'null'); if (s) localStorage.setItem(k, JSON.stringify({ ...s, wear: true, prizes: [t], valid: [{ f: 'F-0001' }] })); } }, token);
  await menu(p);
  await p.waitForTimeout(1200);
  check('save editado: sem roupa', !(await on(p)));

  check('nada foi para fora', outside.length === 0, outside.join(' '));
  check('sem erros na página', errs.length === 0, errs.slice(0, 3).join(' | '));
  await b.close();
  console.log(bad ? `FALHOU (${bad})` : 'PASSOU');
  process.exitCode = bad ? 1 : 0;
})()
  .catch((e) => { console.error(e); process.exitCode = 1; })
  .finally(() => { fs.rmSync(dir, { recursive: true, force: true }); if (process.exitCode) process.exit(1); });
