#!/usr/bin/env node
// E2E da onda 3 da Oficina (itens 3, 6, 8, 9, 10): código curto, mundos do criador, música e luz,
// bolsa de trechos e gatilho de área.
//
// Uso (com o jogo rodando: npx vite --port 5175 --strictPort):
//   node scripts/oficina/e2e-onda3.cjs [--base http://localhost:5175] [--only 3,6,8,9,10,pe,en]
// Capturas: validacao/oficina/<item>/*.png (fora do git), em 1280x720 e 1080x1920 (+ duas em ?lang=en).
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1] ?? d; };
const ROOT = path.resolve(__dirname, '..', '..');
const OUT = path.join(ROOT, 'validacao', 'oficina');
const BASE = arg('base', 'http://localhost:5175');
const ONLY = arg('only', '3,6,8,9,10,pe,en').split(',');
const on = (k) => ONLY.includes(String(k));
const DIRS = { 3: '3-codigo-curto', 6: '6-mundos-do-criador', 8: '8-musica-e-luz', 9: '9-bolsa-de-trechos', 10: '10-gatilho-de-area' };
for (const d of Object.values(DIRS)) fs.mkdirSync(path.join(OUT, d), { recursive: true });

const results = [];
const check = (item, name, ok, extra = '') => {
  results.push({ item, name, ok: !!ok, extra });
  console.log(`${ok ? 'PASSOU' : 'FALHOU'} [${item}] ${name}${extra ? ' — ' + extra : ''}`);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const KEYS = ['skullshift.maker.v1', 'skullshift.maker.short.v1', 'skullshift.maker.worlds.v1', 'skullshift.editor.bag.v1', 'skullshift.editor.clip', 'skullshift.maker.endless.v1'];

async function boot(p, lang = 'pt-BR') {
  await p.goto(`${BASE}/?lang=${lang}`);
  await p.waitForFunction(() => window.__skullshift?.scene.isActive('menu'), null, { timeout: 120000 });
  await p.evaluate(async () => { const mu = await import('/src/game/music.ts'); mu.stopMusic?.(); });
}
const clearAll = (p) => p.evaluate((ks) => { ks.forEach((k) => localStorage.removeItem(k)); sessionStorage.clear(); }, KEYS);
const dump = (p) => p.evaluate((ks) => Object.fromEntries(ks.map((k) => [k, localStorage.getItem(k)])), KEYS);
const restore = (p, st) => p.evaluate((st) => { for (const [k, v] of Object.entries(st)) v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); }, st);

async function toHub(p) {
  await p.evaluate(() => {
    const g = window.__skullshift;
    if (g.scene.isActive('maker')) return g.scene.getScene('maker').scene.restart();
    g.scene.getScenes(true).forEach((s) => s.scene.key !== 'fade' && s.scene.stop());
    g.scene.start('maker');
  });
  await p.waitForSelector('.mk h1', { timeout: 20000 });
  await sleep(400);
}

const shot = async (p, item, name) => {
  const vp = p.viewportSize();
  const f = path.join(OUT, DIRS[item], `${name}_${vp.width}x${vp.height}.png`);
  await p.screenshot({ path: f });
  return f;
};

const gameReady = (p, uid) => p.waitForFunction((uid) => {
  const s = window.__skullshift.scene.getScene('game');
  return s && s.scene.isActive() && s.players?.length > 0 && s.goalSt !== undefined && !s.ended && (!uid || s.makerUid === uid);
}, uid, { timeout: 60000 }).then(() => sleep(1500));

const card = (p, name) => p.locator('.mk-card', { has: p.locator('.nm', { hasText: name }) });
const tab = async (p, i) => { await p.locator('.mk-tab').nth(i).click(); await sleep(300); };

async function gameToHub(p) {
  await p.evaluate(() => window.__skullshift.scene.getScene('game').leaveMaker());
  await p.waitForSelector('.mk h1', { timeout: 30000 });
  await sleep(600);
}

/** Do teste da Oficina de volta ao editor. */
async function backToEditor(p) {
  if (!(await p.$('.ed-pal'))) {
    if (await p.$('.ed-back')) await p.click('.ed-back');
    else await p.evaluate(() => window.__skullshift.scene.getScene('game').nextLevel());
  }
  await p.waitForSelector('.ed-pal .ed-pi', { timeout: 30000 });
  await sleep(700);
}

const store = (p, fn, a) => p.evaluate(async ([src, a]) => {
  const m = await import('/src/maker/store.ts');
  const t = await import('/src/editor/tools.ts');
  const w = await import('/src/maker/worlds.ts');
  const sc = await import('/src/maker/shortcode.ts');
  const bag = await import('/src/editor/bag.ts');
  // eslint-disable-next-line no-new-func
  return new Function('m', 't', 'w', 'sc', 'bag', 'a', `return (async () => { ${src} })()`)(m, t, w, sc, bag, a);
}, [fn, a]);

/** Textos da UIScene (vitória, faixas, botões). */
const uiTexts = (p) => p.evaluate(() => window.__skullshift.scene.getScene('ui').children.list.flatMap(function walk(o) { return o.list ? o.list.flatMap(walk) : o.text !== undefined ? [o.text] : []; }));
const victory = (p) => p.evaluate(() => window.__skullshift.scene.getScene('game').victoryInfo ?? null);
const win = (p) => p.evaluate(() => window.__skullshift.scene.getScene('game').storyWin(''));
const edMsg = (p) => p.evaluate(() => document.querySelector('.ed-bot .ed-pct + span')?.textContent ?? '');
const waitGrace = (p) => p.waitForFunction(() => { const s = window.__skullshift.scene.getScene('game'); const pl = s.players[0]; return pl.alive && s.time.now > pl.reviveGraceUntil + 50; }, null, { timeout: 15000 });
/** Põe o herói com os pés no tile global g (fracionário), altura h. */
const teleport = (p, g, h = 0) => p.evaluate(([g, h]) => {
  const s = window.__skullshift.scene.getScene('game');
  const pl = s.players[0];
  const off = pl.feet - pl.sprite.y;
  pl.body.reset(g * 64, 472 - h * 64 - off - 4);
  pl.body.setVelocity(0, 0);
}, [g, h]);

async function openEditor(p, name) {
  await toHub(p);
  await tab(p, 0);
  await card(p, name).locator('button', { hasText: 'EDITAR' }).click();
  await p.waitForSelector('.ed-pal .ed-pi', { timeout: 20000 });
  await sleep(800);
}
const exitEditor = async (p) => { await p.click('.ed-top button[title="Sair do editor"]'); await p.waitForSelector('.mk-card', { timeout: 20000 }); await sleep(300); };
/** Ponto na tela do tile global g e altura h no mapa do editor (rola até ele). */
const mapAt = (p, g, h) => p.evaluate(([g, h]) => {
  const m = document.querySelector('.ed-map');
  const s0 = document.querySelector('.ed-scr');
  const tp = s0.getBoundingClientRect().width / 20;
  const mr = m.getBoundingClientRect();
  let x = s0.getBoundingClientRect().x + (g + 0.5) * tp;
  if (x < mr.x + 20 || x > mr.right - 20) { m.scrollLeft += x - (mr.x + mr.width / 2); x = document.querySelector('.ed-scr').getBoundingClientRect().x + (g + 0.5) * tp; }
  const fy = document.querySelector('.ed-floor').getBoundingClientRect().y;
  return { x, y: fy - (h + 0.5) * tp, tp };
}, [g, h]);
async function clickMap(p, g, h) {
  const pt = await mapAt(p, g, h);
  await p.mouse.move(pt.x, pt.y);
  await p.mouse.down();
  await p.mouse.up();
  await sleep(300);
}
/** Primeiro ponto (g, h) do mapa sem nada por cima (nem peça do fundo). */
async function freeSpot(p, gs, hs) {
  for (const g of gs) for (const h of hs) {
    const pt = await mapAt(p, g, h);
    const free = await p.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return !!e && !e.closest('.ed-bd,.ed-el,.ed-trail,.ed-veil'); }, [pt.x, pt.y]);
    if (free) return { g, h };
  }
  console.log('AVISO: sem ponto livre', gs, hs);
  return { g: gs[0], h: hs[0] };
}
const levelOf = (p, name) => store(p, `return m.makerLevels().find((l) => l.name === a) ?? null;`, name);

async function main() {
  const b = await chromium.launch();
  const errors = [];
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('dialog', (d) => d.accept());
  await boot(p);
  await clearAll(p);
  let shortCode = null;
  let worldState = null;

  // =====================================================================
  // Item 3 — código curto
  // =====================================================================
  if (on(3)) {
    const uid = await store(p, `const lv = m.blankLevel('campo', 'Ponte Curta'); m.putMaker(lv); m.clearMaker(lv.uid, 9000); return lv.uid;`);
    await toHub(p);
    await card(p, 'Ponte Curta').locator('button', { hasText: 'CÓDIGO' }).click();
    // MPV3-02 (O1): o código curto fica recolhido em "Só neste navegador ▸".
    await p.waitForSelector('.mk-modal details summary', { timeout: 10000 });
    check(3, 'código curto recolhido em "Só neste navegador ▸" (fechado de início)', !(await p.$eval('.mk-modal details', (d) => d.open)) && /Só neste navegador/.test(await p.textContent('.mk-modal details summary')));
    await p.click('.mk-modal details summary');
    await p.waitForSelector('.mk-modal .mk-short .mk-big', { timeout: 10000 }).catch(() => {});
    const sh = await p.evaluate(() => ({ big: document.querySelector('.mk-modal .mk-short .mk-big')?.textContent, txt: document.querySelector('.mk-modal')?.textContent ?? '', long: document.querySelector('.mk-modal textarea')?.value, copy: [...document.querySelectorAll('.mk-modal .mk-short button')].map((x) => x.textContent) }));
    shortCode = sh.big;
    check(3, 'compartilhar mostra o código curto XXX-XXX-XXX (sem 0/O/1/I) e o longo SKS1', /^[A-HJ-NP-Z2-9]{3}-[A-HJ-NP-Z2-9]{3}-[A-HJ-NP-Z2-9]{3}$/.test(sh.big ?? '') && sh.long?.startsWith('SKS1-'), sh.big);
    check(3, 'botão "Copiar código curto" próprio e aviso "só funciona neste navegador"', sh.copy.some((c) => /Copiar código curto/.test(c)) && /Este código curto só funciona neste navegador\. Para levar a fase a outro computador, use o código longo\./.test(sh.txt), sh.copy.join(','));
    await shot(p, 3, '01_compartilhar');
    await p.evaluate(() => document.querySelector('.mk-modal')?.remove());
    await toHub(p);
    const ct = await card(p, 'Ponte Curta').textContent();
    // MPV3-02 (O1): o cartão não mostra mais o código curto (ele não viaja).
    check(3, `cartão sem o #${shortCode}`, !ct.includes(`#${shortCode}`) && !ct.includes(shortCode), ct.replace(/\s+/g, ' ').slice(0, 200));
    const chipFits = await card(p, 'Ponte Curta').evaluate((c) => c.scrollWidth <= c.clientWidth + 1);
    check(3, 'chip cabe no cartão', chipFits);
    await shot(p, 3, '02_cartao_chip');
    // de novo: mesmo código, mesmo depois de editar
    await store(p, `const l = m.getMaker(a); l.ed.screens[1].segments = [[0, 10, 1]]; m.putMaker(l);`, uid);
    await card(p, 'Ponte Curta').locator('button', { hasText: 'CÓDIGO' }).click();
    await sleep(800);
    await p.click('.mk-modal details summary').catch(() => {});
    const again = await p.evaluate(() => document.querySelector('.mk-modal .mk-short .mk-big')?.textContent ?? document.querySelector('.mk-modal')?.textContent);
    check(3, 'pedir de novo (depois de editar) devolve o mesmo código curto', again === shortCode || /prova/.test(again ?? ''), `${again}`.slice(0, 80));
    await p.evaluate(() => document.querySelector('.mk-modal')?.remove());
    // Jogar código: texto novo e placeholder
    await p.click('.mk-bar .mk-b.blue');
    await p.waitForSelector('.mk-modal textarea');
    const cd = await p.evaluate(() => ({ note: document.querySelector('.mk-modal .mk-note')?.textContent, ph: document.querySelector('.mk-modal textarea')?.placeholder }));
    check(3, 'Jogar código: "Cole o código de um amigo (SKS1-…) ou digite um código curto deste navegador." e placeholder', cd.note === 'Cole o código de um amigo (SKS1-…) ou digite um código curto deste navegador.' && /SKS1-… ou ABC-DEF-GHJ/.test(cd.ph), JSON.stringify(cd));
    await p.fill('.mk-modal textarea', shortCode.toLowerCase().replace(/-/g, ' '));
    await p.click('.mk-modal .mk-b.go');
    const played = await gameReady(p, uid).then(() => true).catch(() => false);
    check(3, '"Jogar código" com o curto em minúsculas joga a fase', played);
    const nDl = await store(p, `return m.makerLevels().length;`);
    check(3, 'não cria cópia (continua 1 fase guardada)', nDl === 1, String(nDl));
    if (played) await gameToHub(p);
    await p.click('.mk-bar .mk-b.blue');
    await p.waitForSelector('.mk-modal textarea');
    await p.fill('.mk-modal textarea', 'ZZZ-ZZZ-ZZZ');
    await p.click('.mk-modal .mk-b.go');
    await sleep(500);
    const err = await p.textContent('.mk-modal .mk-note');
    check(3, 'código curto inventado: "Código curto não encontrado neste navegador…"', err === 'Código curto não encontrado neste navegador. Ele só vale onde foi criado; de outro computador, use o código longo (SKS1-).', err);
    await shot(p, 3, '03_erro_curto');
    await p.evaluate(() => document.querySelector('.mk-modal')?.remove());
    // outro navegador: o curto não existe
    const c2 = await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
    const q = await c2.newPage();
    q.on('pageerror', (e) => errors.push(e.message));
    await boot(q);
    await clearAll(q);
    await toHub(q);
    await q.click('.mk-bar .mk-b.blue');
    await q.waitForSelector('.mk-modal textarea');
    await q.fill('.mk-modal textarea', shortCode);
    await q.click('.mk-modal .mk-b.go');
    await sleep(500);
    check(3, 'em outro navegador o mesmo curto dá o erro (só índice local)', /Código curto não encontrado/.test(await q.textContent('.mk-modal .mk-note')));
    await c2.close();
  }

  // =====================================================================
  // Item 6 — mundos do criador
  // =====================================================================
  if (on(6)) {
    const U = await store(p, `const o = {}; for (const [n, s] of a) { const lv = m.blankLevel(s, n); lv.cleared = true; m.putMaker(lv); o[n] = lv.uid; } return o;`, [['Mundo Um', 'campo'], ['Mundo Dois', 'bosque'], ['Mundo Tres', 'mina'], ['Mundo Quatro', 'praia']]);
    const [u1, u2, u3, u4] = ['Mundo Um', 'Mundo Dois', 'Mundo Tres', 'Mundo Quatro'].map((n) => U[n]);
    const unproven = await store(p, `const lv = m.blankLevel('campo', 'Sem Prova Mundo'); m.putMaker(lv); return lv.uid;`);
    await toHub(p);
    const tabs = await p.$$eval('.mk-tab', (t) => t.map((x) => x.textContent));
    check(6, 'terceira aba "Mundos (0)"', tabs[2] === 'Mundos (0)', tabs.join(' | '));
    await tab(p, 2);
    const empty = await p.textContent('.mk');
    check(6, 'vazio: "Nenhum mundo ainda…" e "Mundos ficam só neste navegador."', /Nenhum mundo ainda\. Junte até 5 fases numa campanha\./.test(empty) && /Mundos ficam só neste navegador\./.test(empty));
    await shot(p, 6, '01_mundos_vazio');
    await p.click('[data-k="world-new"]');
    await p.waitForSelector('.mk-modal');
    const dlg = await p.textContent('.mk-modal');
    // MPV3-02 (O3/MOP3-06): fase sem prova não entra (＋ desligado com a dica).
    const offAdd = await p.locator(`.mk-modal [data-k="add-${unproven}"]`).evaluate((x) => ({ dis: x.disabled, t: x.title }));
    check(6, 'fase sem prova: ＋ desligado com "Vença a fase antes de pôr no mundo."', offAdd.dis && offAdd.t === 'Vença a fase antes de pôr no mundo.', JSON.stringify(offAdd));
    check(6, 'NOVO MUNDO abre "Fases do mundo: Mundo 1" com "Escolha até 5 fases…"', /Fases do mundo: Mundo 1/.test(dlg) && /Escolha até 5 fases, na ordem em que serão jogadas\./.test(dlg), dlg.slice(0, 120));
    for (const u of [u1, u2, u3]) { await p.click(`.mk-modal [data-k="add-${u}"]`); await sleep(120); }
    await shot(p, 6, '02_dialogo_fases');
    await p.locator('.mk-modal .mk-b.go').click();
    await sleep(400);
    await store(p, `m.removeMaker(a);`, unproven);
    const marks = () => p.$$eval('.mk-card .mk-map', (ms) => ms.map((m) => [...m.querySelectorAll('.mk-mk')].map((x) => `${x.className.replace('mk-mk ', '')}:${x.querySelector('i')?.textContent}:${x.disabled ? 'off' : 'on'}`)));
    let mk = await marks();
    check(6, 'mapa do mundo: ▶ 🔒 🔒 (a 2ª fechada)', JSON.stringify(mk[0]) === JSON.stringify(['open:▶:on', 'lock:🔒:off', 'lock:🔒:off']), JSON.stringify(mk));
    await p.click('[data-k="world-new"]');
    await p.waitForSelector('.mk-modal');
    await p.click(`.mk-modal [data-k="add-${u4}"]`);
    await p.locator('.mk-modal .mk-b.go').click();
    await sleep(400);
    check(6, 'dois mundos na aba', (await p.locator('.mk-card').count()) === 2 && /Mundos \(2\)/.test(await p.locator('.mk-tab').nth(2).textContent()));
    await shot(p, 6, '03_mundos_dois');
    // jogar
    await p.click('[data-k="wp-w1"]');
    await gameReady(p, u1);
    let line = await p.evaluate(() => window.__skullshift.scene.getScene('game').makerWorldLine());
    const goal = await p.evaluate(() => window.__skullshift.scene.getScene('ui').goalText?.text ?? '');
    check(6, 'linha no alto "Mundo 1   ·   Fase 1 de 3"', line === 'Mundo 1   ·   Fase 1 de 3' && goal.includes('Fase 1 de 3'), `${line} | ui="${goal}"`);
    await shot(p, 6, '04_jogo_linha');
    await win(p);
    await sleep(1800);
    let ut = await uiTexts(p);
    check(6, 'vitória com botão PRÓXIMA FASE', ut.includes('PRÓXIMA FASE'), ut.filter((t) => t && t.length < 40).slice(-6).join(' | '));
    await shot(p, 6, '05_vitoria_proxima');
    await p.keyboard.press('r');
    await sleep(1200);
    const afterR = await p.evaluate(async () => { const w = await import('/src/maker/worlds.ts'); const s = window.__skullshift.scene.getScene('game'); return { run: !!w.worldRun(), ended: s.ended, worldRun: s.worldRun, next: s.worldNext }; });
    check(6, 'R depois de vencer não tira do mundo (nem recomeça)', afterR.run && afterR.ended && afterR.worldRun && afterR.next === u2, JSON.stringify(afterR));
    await p.evaluate(() => window.__skullshift.scene.getScene('game').nextLevel());
    await gameReady(p, u2);
    line = await p.evaluate(() => window.__skullshift.scene.getScene('game').makerWorldLine());
    check(6, 'PRÓXIMA FASE leva à 2ª: "Fase 2 de 3"', line === 'Mundo 1   ·   Fase 2 de 3', line);
    await gameToHub(p);
    await p.waitForSelector('.mk-modal', { timeout: 5000 }).catch(() => {});
    let sm = await p.textContent('.mk-modal').catch(() => '');
    check(6, 'resumo ao voltar: "Você chegou à fase 2 de 3." na aba Mundos', /Você chegou à fase 2 de 3\./.test(sm) && (await p.locator('.mk-tab.on').textContent()).startsWith('Mundos'), sm);
    await shot(p, 6, '06_resumo_hub');
    await p.locator('.mk-modal .mk-b.go').click();
    await sleep(300);
    mk = await marks();
    const chip1 = await p.locator('.mk-card').first().locator('.mk-chip').textContent();
    check(6, 'mapa ✓ ▶ 🔒 e chip "1/3 vencidas"', JSON.stringify(mk[0]) === JSON.stringify(['won:✓:on', 'open:▶:on', 'lock:🔒:off']) && chip1 === '1/3 vencidas', `${JSON.stringify(mk[0])} ${chip1}`);
    await shot(p, 6, '07_mapa_progresso');
    worldState = await dump(p);
    // marco aberto → 2ª, vence → 3ª, vence → MUNDO COMPLETO
    await p.click('[data-k="wm-w1-1"]');
    await gameReady(p, u2);
    await win(p);
    await sleep(1500);
    await p.evaluate(() => window.__skullshift.scene.getScene('game').nextLevel());
    await gameReady(p, u3);
    await win(p);
    await sleep(1800);
    const v3 = await victory(p);
    ut = await uiTexts(p);
    check(6, 'última fase: "MUNDO COMPLETO!" na vitória e botão CONTINUAR (sem próxima)', /MUNDO COMPLETO!/.test(v3?.sub ?? '') && ut.includes('CONTINUAR') && !ut.includes('PRÓXIMA FASE'), (v3?.sub ?? '').replace(/\n/g, ' / '));
    await shot(p, 6, '08_vitoria_mundo_completo');
    await p.evaluate(() => window.__skullshift.scene.getScene('game').nextLevel());
    await p.waitForSelector('.mk-modal', { timeout: 30000 }).catch(() => {});
    await sleep(400);
    sm = await p.textContent('.mk-modal').catch(() => '');
    check(6, 'hub: caixa "MUNDO COMPLETO!"', /MUNDO COMPLETO!/.test(sm), sm);
    await shot(p, 6, '09_resumo_completo');
    await p.locator('.mk-modal .mk-b.go').click();
    await sleep(300);
    const chipDone = await p.locator('.mk-card').first().locator('.mk-chip').textContent();
    check(6, 'chip "✓ MUNDO COMPLETO!" e todos ✓', chipDone === '✓ MUNDO COMPLETO!' && (await marks())[0].every((x) => x.startsWith('won')), chipDone);
    const st = await store(p, `return w.readWorlds();`);
    check(6, 'progresso gravado (won 3) e estatísticas normais (jogadas)', st[0].won === 3 && (await store(p, `return m.getMaker(a).plays;`, u1)) >= 1, JSON.stringify(st[0]));
    // aviso ao reordenar vencidas
    await p.click('[data-k="wl-w1"]');
    await p.waitForSelector('.mk-modal');
    const w0 = await p.textContent('.mk-modal .mk-warn');
    await p.click(`.mk-modal [data-k="up-${u2}"]`);
    await sleep(200);
    const w1 = await p.textContent('.mk-modal .mk-warn');
    check(6, 'reordenar vencidas: "Mudar a ordem das fases já vencidas apaga o progresso do mundo."', !w0 && w1 === 'Mudar a ordem das fases já vencidas apaga o progresso do mundo.', w1);
    await shot(p, 6, '10_aviso_reordenar');
    await p.locator('.mk-modal button', { hasText: 'Cancelar' }).click();
    await sleep(200);
    // renomear
    await p.click('[data-k="wr-w1"]');
    await p.waitForSelector('.mk-modal input');
    await p.fill('.mk-modal input', 'Ilha da Caveira');
    await p.keyboard.press('Enter');
    await sleep(400);
    const afterEnter = await p.evaluate(() => document.querySelector('.mk-modal h2')?.textContent ?? null);
    check(6, 'renomear com Enter fecha a caixa (sem abrir outra)', afterEnter === null, `caixa aberta depois do Enter: ${afterEnter}`);
    await p.evaluate(() => document.querySelector('.mk-modal')?.remove());
    check(6, 'renomear o mundo', (await p.locator('.mk-card .nm').first().textContent()) === 'Ilha da Caveira');
    // apagar mundo 2
    await card(p, 'Mundo 2').locator('button[title="Apagar"]').click();
    await p.waitForSelector('.mk-modal');
    const dt = await p.textContent('.mk-modal');
    check(6, 'apagar: "Apagar mundo?" e "\\"Mundo 2\\" some deste navegador. As fases continuam guardadas."', /Apagar mundo\?/.test(dt) && /"Mundo 2" some deste navegador\. As fases continuam guardadas\./.test(dt), dt.slice(0, 120));
    await shot(p, 6, '11_apagar_mundo');
    await p.locator('.mk-modal .mk-b.red').click();
    await sleep(300);
    check(6, 'mundo apagado, fases continuam', (await p.locator('.mk-card').count()) === 1 && !!(await store(p, `return !!m.getMaker(a);`, u4)));
    // máximo 4
    for (let i = 0; i < 3; i++) {
      await p.click('[data-k="world-new"]');
      await p.waitForSelector('.mk-modal');
      await p.locator('.mk-modal button', { hasText: 'Cancelar' }).click();
      await sleep(200);
    }
    const dis = await p.locator('[data-k="world-new"]').isDisabled();
    const emptyW = await p.locator('.mk-card', { hasText: 'Este mundo ainda não tem fases.' }).count();
    const playOff = await p.locator('.mk-card', { hasText: 'Este mundo ainda não tem fases.' }).first().locator('button', { hasText: 'JOGAR' }).isDisabled().catch(() => false);
    check(6, 'com 4 mundos NOVO MUNDO desliga; mundo sem fases com JOGAR desligado', dis && emptyW === 3 && playOff, `dis=${dis} vazios=${emptyW} jogarOff=${playOff}`);
    await shot(p, 6, '12_quatro_mundos');
    // fase apagada sai do mundo
    await store(p, `m.removeMaker(a);`, u3);
    await toHub(p);
    await tab(p, 2);
    mk = await marks();
    check(6, 'apagar fase tira do mundo (2 marcos)', mk[0]?.length === 2, JSON.stringify(mk[0]));
  }

  // =====================================================================
  // Item 8 — música e luz
  // =====================================================================
  let devices = null;
  if (on(8)) {
    await store(p, `const lv = m.blankLevel('campo', 'Noite na Forja'); m.putMaker(lv);`);
    await openEditor(p, 'Noite na Forja');
    await p.keyboard.press('Escape');
    const mus = p.locator('.ed-props select:has(option[value="forja"])');
    const lig = p.locator('.ed-props select:has(option[value="night"])');
    const opts = await mus.evaluate((s) => [...s.options].map((o) => o.textContent));
    check(8, 'seletor Música: "Da área (padrão)" + 10 trilhas', opts[0] === 'Da área (padrão)' && opts.length === 11 && opts.includes('Forja Vulcânica'), opts.join(','));
    check(8, 'seletor Luz: Dia/Entardecer/Noite', JSON.stringify(await lig.evaluate((s) => [...s.options].map((o) => o.textContent))) === '["Dia","Entardecer","Noite"]');
    await mus.selectOption('forja');
    await sleep(300);
    await p.locator('.ed-props select:has(option[value="night"])').selectOption('night');
    await sleep(400);
    let lv = await levelOf(p, 'Noite na Forja');
    check(8, 'grava props.music=forja e props.light=night', lv.ed.props.music === 'forja' && lv.ed.props.light === 'night', JSON.stringify({ music: lv.ed.props.music, light: lv.ed.props.light }));
    const veil = await p.evaluate(() => { const v = document.querySelector('.ed-veil'); return v ? { bg: v.style.background || getComputedStyle(v).backgroundColor, stars: v.children.length } : null; });
    check(8, 'véu da noite na prévia do editor (com estrelas)', veil && /11, 16, 48, 0\.5/.test(veil.bg) && veil.stars > 0, JSON.stringify(veil));
    await shot(p, 8, '01_editor_noite');
    // ouvir
    const hear = p.locator('.ed-props .ed-row button').first();
    await hear.click();
    await sleep(300);
    const tr1 = await p.evaluate(async () => (await import('/src/game/music.ts')).currentTrack());
    check(8, 'botão ▶ ouvir toca a trilha escolhida', tr1 === 'forja', String(tr1));
    await hear.click();
    await sleep(200);
    // ocultar prévia some com o véu
    const verMenu = p.locator('.ed-mi', { has: p.locator('.ed-mb', { hasText: /^Ver$/ }) });
    await verMenu.locator('.ed-mb').click();
    await verMenu.locator('.ed-di', { hasText: 'Mostrar/ocultar prévia' }).click();
    await sleep(300);
    const veilOff = await p.locator('.ed-veil').count();
    await verMenu.locator('.ed-mb').click();
    await verMenu.locator('.ed-di', { hasText: 'Mostrar/ocultar prévia' }).click();
    await sleep(300);
    check(8, 'véu desliga junto com a prévia', veilOff === 0 && (await p.locator('.ed-veil').count()) === 1, `off=${veilOff}`);
    const lightState = () => p.evaluate(() => {
      const s = window.__skullshift.scene.getScene('game');
      const rects = s.children.list.filter((o) => o.type === 'Rectangle' && o.scrollFactorX === 0 && o.width > 5000);
      const stars = s.children.list.filter((o) => o.type === 'Image' && o.texture?.key === 'spark' && o.scrollFactorX === 0).length;
      const g = window.__skullshift.scene;
      return { veil: rects.map((r) => [r.fillColor.toString(16), +r.fillAlpha.toFixed(2), r.depth]), stars, uiAbove: g.getIndex('ui') > g.getIndex('game') };
    });
    const testHere = async () => {
      const mb = await p.locator('.ed-map').boundingBox();
      await p.mouse.move(5, mb.y + 5);
      await p.keyboard.press('Shift+T');
      await gameReady(p);
    };
    await testHere();
    let ls = await lightState();
    const trk = await p.evaluate(async () => (await import('/src/game/music.ts')).currentTrack());
    check(8, 'jogo: trilha escolhida (forja)', trk === 'forja', String(trk));
    check(8, 'jogo: véu 0x0b1030 a 0,5 cobrindo a tela + estrelas; HUD (cena ui) por cima', ls.veil.length === 1 && ls.veil[0][0] === 'b1030' && ls.veil[0][1] === 0.5 && ls.stars >= 40 && ls.uiAbove, JSON.stringify(ls));
    devices = await p.evaluate(() => window.__skullshift.scene.getScene('game').devices);
    await shot(p, 8, '02_jogo_noite');
    await backToEditor(p);
    await p.keyboard.press('Escape');
    await p.locator('.ed-props select:has(option[value="night"])').selectOption('dusk');
    await sleep(400);
    await shot(p, 8, '05_editor_entardecer');
    await testHere();
    ls = await lightState();
    check(8, 'entardecer: véu 0xff7a3a a 0,2, sem estrelas', ls.veil.length === 1 && ls.veil[0][0] === 'ff7a3a' && ls.veil[0][1] === 0.2 && ls.stars === 0, JSON.stringify(ls));
    await shot(p, 8, '03_jogo_entardecer');
    await backToEditor(p);
    await p.keyboard.press('Escape');
    await p.locator('.ed-props select:has(option[value="night"])').selectOption('day');
    await p.locator('.ed-props select:has(option[value="forja"])').selectOption('');
    await sleep(400);
    lv = await levelOf(p, 'Noite na Forja');
    check(8, 'Dia e "Da área" não ficam guardados', !('light' in lv.ed.props) && !('music' in lv.ed.props), JSON.stringify(lv.ed.props));
    await testHere();
    ls = await lightState();
    const trDay = await p.evaluate(async () => (await import('/src/game/music.ts')).currentTrack());
    check(8, 'dia: sem véu e trilha de sempre (mare)', ls.veil.length === 0 && trDay === 'mare', JSON.stringify(ls) + ' ' + trDay);
    await shot(p, 8, '04_jogo_dia');
    await backToEditor(p);
    await exitEditor(p);
    // campanha sem os campos: igual
    const camp = await p.evaluate(async (dev) => {
      const { LEVELS } = await import('/src/game/level.ts');
      const i = LEVELS.findIndex((l) => !l.shmup && !l.village && !l.dungeon && !l.boss && !l.prologue && !l.trial && l.id !== 'maker' && !l.finale);
      const g = window.__skullshift;
      g.scene.getScenes(true).forEach((s) => s.scene.key !== 'fade' && s.scene.stop());
      g.scene.start('game', { mode: 'story', devices: dev, level: i });
      return { i, id: LEVELS[i].id, music: LEVELS[i].music, light: LEVELS[i].light };
    }, devices).catch((e) => ({ err: String(e) }));
    if (camp.err) check(8, 'fase da campanha abre', false, camp.err);
    else {
      await p.waitForFunction(() => { const s = window.__skullshift.scene.getScene('game'); return s?.scene.isActive() && s.players?.length; }, null, { timeout: 60000 });
      await sleep(2000);
      ls = await lightState();
      const trC = await p.evaluate(async () => (await import('/src/game/music.ts')).currentTrack());
      check(8, `campanha (${camp.id}) sem os campos: sem véu, trilha da área`, camp.music === undefined && camp.light === undefined && ls.veil.length === 0 && trC && trC !== 'forja', `${JSON.stringify(ls)} trilha=${trC}`);
      await shot(p, 8, '06_campanha_igual');
    }
  }

  // =====================================================================
  // Item 9 — bolsa de trechos
  // =====================================================================
  let bagState = null;
  if (on(9)) {
    await store(p, `
      const a1 = m.blankLevel('campo', 'Bolsa Fonte'); a1.ed.screens[0].enemies = [[8, 'goblin'], [10, 'goblin'], [12, 'goblin']]; m.putMaker(a1);
      const a2 = m.blankLevel('bosque', 'Bolsa Destino'); m.putMaker(a2);`);
    await p.evaluate(() => { localStorage.removeItem('skullshift.editor.bag.v1'); });
    await openEditor(p, 'Bolsa Fonte');
    const bagTab = p.locator('.ed-lib .ed-ph .tab').nth(1);
    check(9, 'aba "🎒 Bolsa" na paleta', (await bagTab.textContent()) === '🎒 Bolsa');
    await bagTab.click();
    await sleep(300);
    let pal = await p.textContent('.ed-pal');
    check(9, 'bolsa vazia: "Bolsa de trechos (0/12)" e dica', /Bolsa de trechos \(0\/12\)/.test(pal) && /A bolsa está vazia/.test(pal) && (await p.locator('.ed-pal button', { hasText: 'Guardar na bolsa' }).isDisabled()), pal.slice(0, 120));
    await shot(p, 9, '01_bolsa_vazia');
    const enemyIds = await p.evaluate(() => [...document.querySelectorAll('.ed-el.ed-pt')].filter((e) => e.getBoundingClientRect().width > 45).map((e) => e.dataset.id));
    const pick = async (ids) => {
      await p.keyboard.press('Escape');
      await p.locator(`.ed-el[data-id="${ids[0]}"]`).click();
      for (const id of ids.slice(1)) await p.locator(`.ed-el[data-id="${id}"]`).click({ modifiers: ['Shift'] });
      await sleep(200);
    };
    await pick(enemyIds);
    // B continua o pincel de chão
    await p.mouse.move(640, 300);
    await p.keyboard.press('b');
    await sleep(150);
    const paint = await p.locator('.ed-map.paint').count();
    await p.keyboard.press('v');
    await sleep(150);
    check(9, 'B (sem Shift) continua o pincel de chão', paint === 1 && !(await p.$('.ed-modal')));
    await pick(enemyIds);
    await p.keyboard.press('Shift+B');
    await p.waitForSelector('.ed-modal input', { timeout: 5000 }).catch(() => {});
    const mt = await p.textContent('.ed-modal h3').catch(() => '');
    check(9, 'Shift+B pede o nome ("Guardar na bolsa")', mt === 'Guardar na bolsa', mt);
    await p.fill('.ed-modal input', 'Três goblins');
    await p.locator('.ed-modal button', { hasText: '🎒 Guardar' }).click();
    await sleep(300);
    const m1 = await edMsg(p);
    const bg = await store(p, `return bag.loadBag();`);
    check(9, 'guardou: "Trecho guardado na bolsa." e 3 peças no trecho', /Trecho guardado na bolsa\./.test(m1) && bg.length === 1 && bg[0].clip.items.length === 3 && bg[0].name === 'Três goblins', `${m1} | ${bg.map((x) => `${x.name}:${x.clip.items.length}`)}`);
    await pick(enemyIds.slice(0, 1));
    await p.keyboard.press('Shift+B');
    await p.waitForSelector('.ed-modal input');
    await p.fill('.ed-modal input', 'Um goblin');
    await p.keyboard.press('Enter');
    await sleep(300);
    if (await p.$('.ed-modal')) await p.locator('.ed-modal button', { hasText: '🎒 Guardar' }).click();
    // terceiro: placa + chão do cenário 2
    await pick(await p.evaluate(() => [...document.querySelectorAll('.ed-el.ed-seg')].slice(1, 2).map((e) => e.dataset.id)));
    await p.locator('.ed-pal button', { hasText: 'Guardar na bolsa' }).click();
    await p.waitForSelector('.ed-modal input');
    await p.fill('.ed-modal input', 'Chão longo');
    await p.locator('.ed-modal button', { hasText: '🎒 Guardar' }).click();
    await sleep(400);
    pal = await p.textContent('.ed-pal');
    const rows = await p.$$eval('.ed-bagi', (r) => r.map((x) => x.querySelector('.nm')?.textContent));
    check(9, 'aba Bolsa com 3 trechos (nome e nº de peças, mais novo no topo)', /Bolsa de trechos \(3\/12\)/.test(pal) && rows.length === 3 && /Chão longo1 peça/.test(rows[0]) && rows.some((r) => /Três goblins3 peça\(s\)/.test(r)) && (await p.locator('.ed-bagi canvas').count()) === 3, rows.join(' | '));
    await shot(p, 9, '02_bolsa_tres');
    // renomear / apagar
    await p.locator('.ed-bagi', { hasText: 'Três goblins' }).locator('button[title="Renomear"]').click();
    await p.waitForSelector('.ed-modal input');
    await p.fill('.ed-modal input', 'Goblins x3');
    await p.locator('.ed-modal button', { hasText: 'Renomear' }).click();
    await sleep(300);
    check(9, 'renomear trecho', (await store(p, `return bag.loadBag().map((x) => x.name);`)).includes('Goblins x3') && /Trecho renomeado\./.test(await edMsg(p)));
    await p.locator('.ed-bagi', { hasText: 'Chão longo' }).locator('button[title="Apagar da bolsa"]').click();
    await sleep(300);
    check(9, 'apagar trecho (confirma)', (await store(p, `return bag.loadBag().length;`)) === 2 && /Trecho apagado da bolsa\./.test(await edMsg(p)));
    await exitEditor(p);
    // colar em outra fase
    await openEditor(p, 'Bolsa Destino');
    await p.locator('.ed-lib .ed-ph .tab').nth(1).click();
    await sleep(300);
    await p.locator('.ed-bagi', { hasText: 'Goblins x3' }).click();
    await sleep(200);
    const armed = await p.locator('.ed-bagi.armed').count();
    const m2 = await edMsg(p);
    await clickMap(p, 24, 1);
    const m3 = await edMsg(p);
    const dst = await levelOf(p, 'Bolsa Destino');
    const nEn = dst.ed.screens.reduce((n, s) => n + (s.enemies?.length ?? 0), 0);
    check(9, 'clicar no trecho e no mapa cola em outra fase: "3 peça(s) coladas." e 3 inimigos', armed === 1 && /clique no mapa para colar/.test(m2) && /^3 peça\(s\) coladas\./.test(m3) && nEn === 3, `${m2} → ${m3} inimigos=${nEn}`);
    await shot(p, 9, '03_colado_outra_fase');
    // Esc cancela trecho escolhido
    await p.locator('.ed-bagi', { hasText: 'Um goblin' }).click();
    await p.keyboard.press('Escape');
    check(9, 'Esc cancela o trecho escolhido', (await p.locator('.ed-bagi.armed').count()) === 0);
    // Ctrl+V avisa "{n} peça(s) coladas."
    const ids = await p.evaluate(() => [...document.querySelectorAll('.ed-el.sel')].map((e) => e.dataset.id));
    await p.keyboard.press('Escape');
    await p.locator(`.ed-el[data-id="${ids[0]}"]`).click();
    await p.keyboard.press('Control+c');
    const pt = await mapAt(p, 44, 2);
    await p.mouse.move(pt.x, pt.y);
    await p.keyboard.press('Control+v');
    await sleep(300);
    const m4 = await edMsg(p);
    check(9, 'Ctrl+V avisa "1 peça(s) coladas."', /^1 peça\(s\) coladas\./.test(m4), m4);
    bagState = await dump(p);
    await exitEditor(p);
    // cheia (12)
    await store(p, `let B = bag.loadBag(); const c = B[0].clip; for (let i = B.length; i < 12; i++) B = bag.bagAdd(B, 'Extra ' + i, c, 1000 + i).bag; bag.saveBag(B);`);
    await openEditor(p, 'Bolsa Fonte');
    await pick(enemyIds.slice(0, 1));
    await p.keyboard.press('Shift+B');
    await sleep(300);
    const full = await edMsg(p);
    check(9, 'bolsa cheia: "A bolsa está cheia (12). Apague um trecho."', /A bolsa está cheia \(12\)\. Apague um trecho\./.test(full) && !(await p.$('.ed-modal')), full);
    await exitEditor(p);
  }

  // =====================================================================
  // Item 10 — gatilho de área
  // =====================================================================
  let trigUid = null;
  if (on(10)) {
    await store(p, `const lv = m.blankLevel('campo', 'Gatilhos Editor'); m.putMaker(lv);`);
    await openEditor(p, 'Gatilhos Editor');
    const grp = await p.$$eval('.ed-pal .ed-grp', (g) => g.map((x) => x.textContent));
    const tk = await p.$$eval('.ed-pal .ed-pi', (e) => e.map((x) => x.dataset.key).filter((k) => /^trigger/.test(k)));
    check(10, 'paleta da Oficina: grupo "Gatilhos (4)" com as 4 ações', grp.includes('Gatilhos (4)') && tk.length >= 4, `${grp.filter((g) => /Gatilho/.test(g))} ${tk.join(',')}`);
    await p.mouse.move(640, 300);
    await p.keyboard.press('0');
    await sleep(400);
    const place = async (key, g, h) => {
      const it = p.locator(`.ed-pal .ed-grid .ed-pi[data-key="${key}"]`).first();
      await it.scrollIntoViewIfNeeded();
      await it.click();
      await clickMap(p, g, h);
      await p.keyboard.press('Escape');
    };
    await place('trigger:gate', 5, 1.5);
    await place('trigger:bridge', 13, 1.5);
    await place('trigger:foes', 24, 1.5);
    await place('trigger:sign', 33, 1.5);
    await p.keyboard.press('Escape');
    await sleep(300);
    const dom = await p.evaluate(() => ({ z: document.querySelectorAll('.ed-trig').length, g: document.querySelectorAll('.ed-tgt').length, l: document.querySelectorAll('.ed-tline').length, labels: [...document.querySelectorAll('.ed-trig .tz')].map((x) => x.textContent) }));
    let tl = (await levelOf(p, 'Gatilhos Editor')).ed.triggers ?? [];
    check(10, '4 gatilhos: zonas tracejadas, 3 fantasmas de alvo e 3 linhas (placa sem alvo)', dom.z === 4 && dom.g === 3 && dom.l === 3 && tl.length === 4, `${JSON.stringify(dom)} guardados=${tl.map((t) => t.a)}`);
    await shot(p, 10, '01_editor_quatro_acoes');
    // painel do portão
    await p.locator('.ed-trig').first().click({ position: { x: 4, y: 4 } });
    await sleep(300);
    const props = await p.textContent('.ed-props');
    check(10, 'painel do gatilho: Ação, Altura do portão (2–6), 🎯 Escolher alvo, "Dispara uma vez"', /Ação/i.test(props) && /Altura do portão \(2–6\)/i.test(props) && /Escolher alvo/.test(props) && /Dispara uma vez por partida/.test(props), props.replace(/\s+/g, ' ').slice(0, 220));
    await shot(p, 10, '02_painel_gatilho');
    const gate0 = tl.find((t) => t.a === 'gate');
    const g0 = gate0.screen * 20 + gate0.tile;
    // escolher alvo (Esc cancela)
    await p.locator('.ed-props button', { hasText: 'Escolher alvo' }).click();
    await p.keyboard.press('Escape');
    check(10, 'Esc cancela a escolha do alvo', /Escolha do alvo cancelada\./.test(await edMsg(p)));
    await p.locator('.ed-props button', { hasText: 'Escolher alvo' }).click();
    const askMsg = await edMsg(p);
    const fs6 = await freeSpot(p, [g0 + 6, g0 + 7, g0 + 5], [0.3, 1.3, 2.3, 3.3, 4.3, 5.3, 6.3]);
    await clickMap(p, fs6.g, fs6.h);
    tl = (await levelOf(p, 'Gatilhos Editor')).ed.triggers;
    let gt = tl.find((t) => t.a === 'gate');
    check(10, `🎯 Escolher alvo: próximo clique define o alvo (dx=${fs6.g - g0}, th=${Math.floor(fs6.h)})`, /Clique no mapa onde fica o alvo/.test(askMsg) && /Alvo do gatilho escolhido\./.test(await edMsg(p)) && gt.dx === fs6.g - g0 && gt.th === Math.floor(fs6.h), `${askMsg} dx=${gt.dx} th=${gt.th}`);
    // clique por cima de uma peça do fundo (nuvem/arbusto) durante a escolha do alvo
    const bd = await p.evaluate(() => { const mr = document.querySelector('.ed-map').getBoundingClientRect(); for (const d of document.querySelectorAll('.ed-bd')) { const r = d.getBoundingClientRect(); const x = r.x + r.width / 2, y = r.y + r.height / 2; if (x > mr.x + 10 && x < mr.right - 10 && y > mr.y + 10 && y < mr.bottom - 10 && document.elementFromPoint(x, y)?.closest('.ed-bd') === d) return { x, y }; } return null; });
    if (bd) {
      await p.locator('.ed-props button', { hasText: 'Escolher alvo' }).click();
      await p.mouse.move(bd.x, bd.y);
      await p.mouse.down();
      await p.mouse.up();
      await sleep(300);
      const gtb = (await levelOf(p, 'Gatilhos Editor')).ed.triggers.find((t) => t.a === 'gate');
      const mb2 = await edMsg(p);
      check(10, 'Escolher alvo com o clique por cima de uma peça do fundo (nuvem) também define o alvo', /Alvo do gatilho escolhido/.test(mb2) && gtb.dx !== gt.dx, `msg="${mb2}" dx ${gt.dx}→${gtb.dx}`);
      await p.keyboard.press('Escape');
      await p.keyboard.press('Escape');
      await p.locator('.ed-trig').first().click({ position: { x: 4, y: 4 } });
      await sleep(300);
    }
    // alvo antes da zona → aviso
    await p.locator('.ed-props button', { hasText: 'Escolher alvo' }).click();
    const fsB = await freeSpot(p, [g0 - 3, g0 - 2, g0 - 4, g0 - 1], [0.3, 1.3, 2.3, 3.3, 4.3, 5.3, 6.3]);
    await clickMap(p, fsB.g, fsB.h);
    await sleep(300);
    const probs = await p.evaluate(() => document.body.innerText);
    check(10, 'check: "Portão fecha o caminho sem gatilho antes dele"', /Portão fecha o caminho sem gatilho antes dele/.test(probs), (await p.textContent('.ed-top')).match(/⚠[^✓]*?aviso\(s\)/)?.[0] ?? '');
    await shot(p, 10, '03_aviso_portao');
    // arrastar o fantasma do alvo
    await p.locator('.ed-props button', { hasText: 'Escolher alvo' }).click();
    const fsC = await freeSpot(p, [g0 + 4, g0 + 3], [0.3, 1.3, 2.3, 3.3, 4.3, 5.3, 6.3]);
    await clickMap(p, fsC.g, fsC.h);
    const gh = await p.locator('.ed-tgt.gate').boundingBox();
    const dst = await mapAt(p, g0 + 8, 0.5);
    await p.mouse.move(gh.x + gh.width / 2, gh.y + gh.height - 4);
    await p.mouse.down();
    await p.mouse.move((gh.x + dst.x) / 2, gh.y + gh.height - 4, { steps: 4 });
    await p.mouse.move(dst.x, gh.y + gh.height - 4, { steps: 4 });
    await p.mouse.up();
    await sleep(300);
    gt = (await levelOf(p, 'Gatilhos Editor')).ed.triggers.find((t) => t.a === 'gate');
    check(10, 'arrastar o fantasma muda o alvo (dx)', gt.dx >= 7 && gt.dx <= 9, `dx=${gt.dx}`);
    await exitEditor(p);
    // alvo fora da fase
    await store(p, `const lv = m.blankLevel('campo', 'Gatilho Fora'); lv.ed.triggers = [{ screen: 0, tile: 2, h: 0, n: 2, a: 'bridge', dx: -10, th: 0, w: 4 }]; m.putMaker(lv);`);
    await openEditor(p, 'Gatilho Fora');
    await p.keyboard.press('Escape');
    const fora = await p.evaluate(() => document.body.innerText);
    check(10, 'check: "Gatilho com alvo fora da fase"', /Gatilho com alvo fora da fase/.test(fora));
    await shot(p, 10, '03b_aviso_fora_da_fase');
    await exitEditor(p);
    // só na Oficina: editor de uma fase da campanha não oferece gatilhos
    const campTrig = await p.evaluate(async () => {
      const g = window.__skullshift;
      g.scene.getScenes(true).forEach((s) => s.scene.key !== 'fade' && s.scene.stop());
      g.scene.start('menu');
      const ed = await import('/src/editor/editor.ts');
      ed.openEditor(g, 0);
      await new Promise((r) => setTimeout(r, 1500));
      const n = [...document.querySelectorAll('.ed-pal .ed-pi')].filter((x) => /^trigger/.test(x.dataset.key)).length;
      const tot = document.querySelectorAll('.ed-pal .ed-pi').length;
      return { n, tot };
    });
    check(10, 'gatilho só na Oficina (fase da campanha sem o grupo)', campTrig.tot > 0 && campTrig.n === 0, JSON.stringify(campTrig));
    if (await p.$('.ed-top button[title="Sair do editor"]')) { await p.click('.ed-top button[title="Sair do editor"]'); await sleep(800); }

    // ---------------- no jogo ----------------
    trigUid = await store(p, `
      const lv = m.blankLevel('campo', 'Gatilhos no Jogo');
      lv.ed.screens[1] = { segments: [[0, 8, 0], [14, 6, 0]] };
      lv.ed.triggers = [
        { screen: 0, tile: 6, h: 0, n: 2, a: 'gate', dx: 5, th: 0, w: 3 },
        { screen: 1, tile: 4, h: 0, n: 2, a: 'bridge', dx: 4, th: 0, w: 6 },
        { screen: 2, tile: 2, h: 0, n: 2, a: 'foes', dx: 7, th: 0, e: ['goblin', 'goblin'] },
        { screen: 2, tile: 12, h: 0, n: 2, a: 'sign', t: 'Olá, herói! O fim está perto.' },
      ];
      m.putMaker(lv); return lv.uid;`);
    await toHub(p);
    await card(p, 'Gatilhos no Jogo').locator('button', { hasText: 'JOGAR' }).click();
    await gameReady(p, trigUid);
    const ts = () => p.evaluate(() => {
      const s = window.__skullshift.scene.getScene('game');
      const L = s.areaTriggers?.list ?? [];
      return { n: L.length, fired: L.map((a) => a.fired), gate: L[0]?.gate ? { on: L[0].gate.zone.body.enable, vis: L[0].gate.img.visible, sy: +L[0].gate.img.scaleY.toFixed(2) } : null, br: L[1]?.bridge ? { on: L[1].bridge.zone.body.enable, a: +L[1].bridge.imgs[0].alpha.toFixed(2) } : null, en: s.enemies.filter((e) => e.f.alive).length, x: s.players[0].x, deaths: s.deaths };
    });
    let t0 = await ts();
    check(10, 'portão fechado desde o começo (corpo sólido) e ponte apagada (sem corpo, alfa 0,25)', t0.n === 4 && t0.gate?.on && t0.gate.vis && t0.br && !t0.br.on && t0.br.a === 0.25, JSON.stringify(t0));
    await shot(p, 10, '04_jogo_portao_fechado');
    // anda até a zona: o portão abre e o herói passa
    await p.keyboard.down('ArrowRight');
    await p.waitForFunction(() => window.__skullshift.scene.getScene('game').areaTriggers.list[0].fired, null, { timeout: 10000 }).catch(() => {});
    await sleep(450);
    await shot(p, 10, '05_jogo_portao_abrindo');
    await p.waitForFunction(() => window.__skullshift.scene.getScene('game').players[0].x > 12.5 * 64, null, { timeout: 8000 }).catch(() => {});
    await p.keyboard.up('ArrowRight');
    t0 = await ts();
    check(10, 'andar até a zona: portão abre (corpo some) e o herói passa', t0.fired[0] && !t0.gate.on && t0.x > 12.5 * 64, JSON.stringify({ fired: t0.fired, gate: t0.gate, x: Math.round(t0.x) }));
    await shot(p, 10, '05b_jogo_portao_aberto');
    // ponte
    await teleport(p, 21.5);
    await sleep(900);
    await shot(p, 10, '06_ponte_apagada');
    await p.keyboard.down('ArrowRight');
    await p.waitForFunction(() => window.__skullshift.scene.getScene('game').areaTriggers.list[1].fired, null, { timeout: 8000 }).catch(() => {});
    await sleep(500);
    t0 = await ts();
    await shot(p, 10, '07_ponte_acesa');
    await p.waitForFunction(() => window.__skullshift.scene.getScene('game').players[0].x > 20 * 64 + 14.5 * 64, null, { timeout: 10000 }).catch(() => {});
    await p.keyboard.up('ArrowRight');
    const t1 = await ts();
    check(10, 'ponte aparece sólida (alfa 1) e o herói atravessa o vão sem morrer', t0.fired[1] && t0.br.on && t1.br.a === 1 && t1.x > 34 * 64 && t1.deaths === 0, JSON.stringify({ br: t1.br, x: Math.round(t1.x), deaths: t1.deaths }));
    // inimigos
    const enBefore = (await ts()).en;
    await teleport(p, 42.5);
    await sleep(900);
    t0 = await ts();
    check(10, 'inimigos surgem (2) ao entrar na zona', t0.fired[2] && t0.en === enBefore + 2, `${enBefore} → ${t0.en}`);
    await shot(p, 10, '08_inimigos_surgem');
    await teleport(p, 41);
    await sleep(300);
    await teleport(p, 42.5);
    await sleep(600);
    check(10, 'dispara uma vez (sair e voltar não solta mais)', (await ts()).en === enBefore + 2);
    await p.evaluate(() => { const s = window.__skullshift.scene.getScene('game'); s.enemies.forEach((e) => e.f.alive && s.killFighter(e.f, s.players[0], 'hit')); });
    await sleep(600);
    // placa
    await teleport(p, 52.5);
    await sleep(700);
    const ut = await uiTexts(p);
    check(10, 'placa: texto do criador no alto da tela', (await ts()).fired[3] && ut.some((t) => t === 'Olá, herói! O fim está perto.'), ut.filter((t) => /herói/.test(t ?? '')).join('|'));
    await shot(p, 10, '09_placa');
    // morrer não rearma
    await waitGrace(p);
    await p.evaluate(() => { const s = window.__skullshift.scene.getScene('game'); s.killFighter(s.players[0], null, 'hit'); });
    await sleep(2600);
    await waitGrace(p).catch(() => {});
    const enD = (await ts()).en;
    await teleport(p, 42.5);
    await sleep(700);
    const tD = await ts();
    check(10, 'morrer e voltar não rearma', tD.fired.every(Boolean) && tD.en === enD, JSON.stringify({ fired: tD.fired, en: `${enD}→${tD.en}` }));
    // recomeçar rearma
    await p.evaluate(() => window.__skullshift.scene.getScene('game').restartMatch());
    await p.waitForFunction(() => { const s = window.__skullshift.scene.getScene('game'); return s?.scene.isActive() && s.players?.length && s.areaTriggers && !s.ended && s.time.now > 500; }, null, { timeout: 30000 });
    await sleep(1500);
    const tR = await ts();
    check(10, 'recomeçar a fase rearma (tudo fechado de novo)', tR.n === 4 && tR.fired.every((f) => !f) && tR.gate.on && !tR.br.on, JSON.stringify(tR));
    await win(p);
    await sleep(1400);
    check(10, 'vencer a fase com gatilhos', /FASE CONCLU/.test((await victory(p))?.title ?? ''));
    await gameToHub(p);
  }
  const finalState = await dump(p);
  await ctx.close();

  // =====================================================================
  // 1080x1920 (em pé)
  // =====================================================================
  if (on('pe')) {
    const cp = await b.newContext({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
    const r = await cp.newPage();
    r.on('pageerror', (e) => errors.push(e.message));
    r.on('dialog', (d) => d.accept());
    await boot(r);
    await clearAll(r);
    await restore(r, worldState ?? finalState);
    // item 3
    const u3 = await store(r, `let l = m.makerLevels().find((x) => x.name === 'Ponte Curta'); if (!l) { l = m.blankLevel('campo', 'Ponte Curta'); m.putMaker(l); } m.clearMaker(l.uid, 9000); return l.uid;`);
    void u3;
    await toHub(r);
    await card(r, 'Ponte Curta').locator('button', { hasText: 'CÓDIGO' }).click();
    await r.waitForSelector('.mk-modal .mk-short .mk-big', { timeout: 10000 }).catch(() => {});
    const fitP = await r.evaluate(() => { const bx = document.querySelector('.mk-modal > div'); const s = document.querySelector('.mk-modal .mk-short'); return !!s && bx.getBoundingClientRect().right <= innerWidth && s.scrollWidth <= s.clientWidth + 1; });
    check('pe', 'em pé: código curto cabe no diálogo de compartilhar', fitP);
    await shot(r, 3, '01_compartilhar');
    await r.evaluate(() => document.querySelector('.mk-modal')?.remove());
    await toHub(r);
    const okChip = await r.evaluate(() => [...document.querySelectorAll('.mk-card')].every((c) => c.scrollWidth <= c.clientWidth + 1));
    check('pe', 'em pé: cartões com o chip # não estouram', okChip);
    await shot(r, 3, '02_cartao_chip');
    await r.click('.mk-bar .mk-b.blue');
    await r.waitForSelector('.mk-modal textarea');
    await r.fill('.mk-modal textarea', 'ZZZ-ZZZ-ZZZ');
    await r.click('.mk-modal .mk-b.go');
    await sleep(400);
    await shot(r, 3, '03_erro_curto');
    await r.evaluate(() => document.querySelector('.mk-modal')?.remove());
    // item 6
    if (worldState) {
      await tab(r, 2);
      await shot(r, 6, '07_mapa_progresso');
      const wOk = await r.evaluate(() => [...document.querySelectorAll('.mk-card')].every((c) => c.scrollWidth <= c.clientWidth + 1));
      check('pe', 'em pé: cartão do mundo (mapa) cabe', wOk);
      await r.click('[data-k="wl-w1"]');
      await r.waitForSelector('.mk-modal');
      await shot(r, 6, '02_dialogo_fases');
      await r.locator('.mk-modal button', { hasText: 'Cancelar' }).click();
      await r.click('[data-k="wp-w1"]');
      await gameReady(r);
      const ln = await r.evaluate(() => window.__skullshift.scene.getScene('ui').goalText?.text ?? '');
      check('pe', 'em pé: linha "Mundo 1 · Fase 2 de 3"', /Fase 2 de 3/.test(ln), ln);
      await shot(r, 6, '04_jogo_linha');
      await win(r);
      await sleep(1800);
      await shot(r, 6, '05_vitoria_proxima');
      await gameToHub(r);
      await r.waitForSelector('.mk-modal', { timeout: 5000 }).catch(() => {});
      await shot(r, 6, '06_resumo_hub');
      await r.evaluate(() => document.querySelector('.mk-modal')?.remove());
    }
    // item 8
    await store(r, `const lv = m.blankLevel('campo', 'Noite em Pé'); lv.ed.props.music = 'forja'; lv.ed.props.light = 'night'; lv.ed.screens[0].enemies = [[10, 'goblin']]; m.putMaker(lv);
                    const l2 = m.blankLevel('campo', 'Tarde em Pé'); l2.ed.props.light = 'dusk'; m.putMaker(l2);`);
    await toHub(r);
    await tab(r, 0);
    await card(r, 'Noite em Pé').locator('button', { hasText: 'JOGAR' }).click();
    await gameReady(r);
    const lsP = await r.evaluate(() => { const s = window.__skullshift.scene.getScene('game'); return s.children.list.filter((o) => o.type === 'Rectangle' && o.scrollFactorX === 0 && o.width > 5000).length; });
    check('pe', 'em pé: véu da noite cobre a câmera', lsP === 1);
    await shot(r, 8, '02_jogo_noite');
    await gameToHub(r);
    await card(r, 'Tarde em Pé').locator('button', { hasText: 'JOGAR' }).click();
    await gameReady(r);
    await shot(r, 8, '03_jogo_entardecer');
    await gameToHub(r);
    await card(r, 'Noite em Pé').locator('button', { hasText: 'EDITAR' }).click();
    await r.waitForSelector('.ed-pal .ed-pi', { timeout: 20000 });
    await sleep(800);
    await shot(r, 8, '01_editor_noite');
    // item 9 (bolsa com trechos)
    if (bagState) await r.evaluate((v) => v && localStorage.setItem('skullshift.editor.bag.v1', v), bagState['skullshift.editor.bag.v1']);
    await exitEditor(r);
    await card(r, 'Noite em Pé').locator('button', { hasText: 'EDITAR' }).click();
    await r.waitForSelector('.ed-pal .ed-pi', { timeout: 20000 });
    await sleep(600);
    await r.locator('.ed-lib .ed-ph .tab').nth(1).click().catch(() => {});
    await sleep(300);
    await shot(r, 9, '02_bolsa_tres');
    await exitEditor(r);
    // item 10
    await store(r, `const lv = m.blankLevel('campo', 'Gatilhos em Pé');
      lv.ed.screens[1] = { segments: [[0, 8, 0], [14, 6, 0]] };
      lv.ed.triggers = [
        { screen: 0, tile: 6, h: 0, n: 2, a: 'gate', dx: 5, th: 0, w: 3 },
        { screen: 1, tile: 4, h: 0, n: 2, a: 'bridge', dx: 4, th: 0, w: 6 },
        { screen: 2, tile: 2, h: 0, n: 2, a: 'foes', dx: 7, th: 0, e: ['goblin', 'goblin'] },
        { screen: 2, tile: 12, h: 0, n: 2, a: 'sign', t: 'Olá, herói! O fim está perto.' },
      ]; m.putMaker(lv);`);
    await toHub(r);
    await card(r, 'Gatilhos em Pé').locator('button', { hasText: 'EDITAR' }).click();
    await r.waitForSelector('.ed-pal .ed-pi', { timeout: 20000 });
    await sleep(800);
    await shot(r, 10, '01_editor_quatro_acoes');
    await exitEditor(r);
    await card(r, 'Gatilhos em Pé').locator('button', { hasText: 'JOGAR' }).click();
    await gameReady(r);
    await teleport(r, 4);
    await sleep(800);
    await shot(r, 10, '04_jogo_portao_fechado');
    await teleport(r, 6.5);
    await sleep(700);
    await shot(r, 10, '05_jogo_portao_abrindo');
    await teleport(r, 22);
    await sleep(900);
    await shot(r, 10, '06_ponte_apagada');
    await teleport(r, 24.5);
    await sleep(900);
    await shot(r, 10, '07_ponte_acesa');
    await teleport(r, 42.5);
    await sleep(900);
    await shot(r, 10, '08_inimigos_surgem');
    await r.evaluate(() => { const s = window.__skullshift.scene.getScene('game'); s.enemies.forEach((e) => e.f.alive && s.killFighter(e.f, s.players[0], 'hit')); });
    await teleport(r, 52.5);
    await sleep(700);
    await shot(r, 10, '09_placa');
    await cp.close();
  }

  // =====================================================================
  // ?lang=en (1280x720): aba Mundos e código curto
  // =====================================================================
  if (on('en')) {
    const ce = await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
    const e = await ce.newPage();
    e.on('pageerror', (x) => errors.push(x.message));
    await boot(e, 'en');
    await clearAll(e);
    await restore(e, worldState ?? finalState);
    await store(e, `let l = m.makerLevels().find((x) => x.name === 'Ponte Curta'); if (!l) { l = m.blankLevel('campo', 'Ponte Curta'); m.putMaker(l); } m.clearMaker(l.uid, 9000);`);
    await toHub(e);
    await tab(e, 2);
    const enW = await e.textContent('.mk');
    check('en', 'aba Mundos em inglês (sem "Mundos"/"NOVO MUNDO"/"vencidas")', !/Mundos|NOVO MUNDO|vencidas|Mundos ficam/.test(enW), enW.replace(/\s+/g, ' ').slice(0, 260));
    await shot(e, 6, '13_mundos_en');
    await tab(e, 0);
    await card(e, 'Ponte Curta').locator('button', { hasText: /CODE|CÓDIGO/ }).click();
    await e.click('.mk-modal details summary').catch(() => {});
    await e.waitForSelector('.mk-modal .mk-short .mk-big', { timeout: 10000 }).catch(() => {});
    const enS = await e.textContent('.mk-modal');
    check('en', 'código curto em inglês (sem "Código curto"/"Este código curto")', !/Código curto|Este código curto|navegador/.test(enS), enS.replace(/\s+/g, ' ').slice(-260));
    await shot(e, 3, '04_compartilhar_en');
    await ce.close();
  }
  await b.close();

  check('geral', 'sem erros de página', errors.length === 0, errors.slice(0, 5).join(' | '));
  const fails = results.filter((x) => !x.ok);
  console.log(`\n${results.length - fails.length}/${results.length} passaram.`);
  fs.writeFileSync(path.join(OUT, 'e2e-onda3.json'), JSON.stringify(results, null, 2));
  process.exit(fails.length ? 1 : 0);
}

main().catch((x) => { console.error(x); process.exit(2); });
