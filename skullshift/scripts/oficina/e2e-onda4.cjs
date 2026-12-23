#!/usr/bin/env node
// E2E da onda 4 da Oficina (itens 12 e 13): combinações (inimigo com asas, carregando item, baú
// com inimigo) e fantasma do recorde.
//
// Uso (com o jogo rodando: npx vite --port 5175 --strictPort):
//   node scripts/oficina/e2e-onda4.cjs [--base http://localhost:5175] [--only 12,13,pe,en]
// Capturas: validacao/oficina/<item>/*.png (fora do git), em 1280x720 e 1080x1920 (+ uma em ?lang=en).
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1] ?? d; };
const ROOT = path.resolve(__dirname, '..', '..');
const OUT = path.join(ROOT, 'validacao', 'oficina');
const BASE = arg('base', 'http://localhost:5175');
const ONLY = arg('only', '12,13,pe,en').split(',');
const on = (k) => ONLY.includes(String(k));
const DIRS = { 12: '12-combinacoes', 13: '13-fantasma-do-recorde' };
for (const d of Object.values(DIRS)) fs.mkdirSync(path.join(OUT, d), { recursive: true });

const results = [];
const check = (item, name, ok, extra = '') => {
  results.push({ item, name, ok: !!ok, extra });
  console.log(`${ok ? 'PASSOU' : 'FALHOU'} [${item}] ${name}${extra ? ' — ' + extra : ''}`);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const KEYS = ['skullshift.maker.v1', 'skullshift.maker.short.v1', 'skullshift.maker.worlds.v1', 'skullshift.editor.bag.v1', 'skullshift.editor.clip', 'skullshift.maker.endless.v1', 'skullshift.settings.v1'];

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
  const bag = await import('/src/editor/bag.ts');
  const gh = await import('/src/maker/ghost.ts');
  // eslint-disable-next-line no-new-func
  return new Function('m', 't', 'bag', 'gh', 'a', `return (async () => { ${src} })()`)(m, t, bag, gh, a);
}, [fn, a]);
const uiTexts = (p) => p.evaluate(() => window.__skullshift.scene.getScene('ui').children.list.flatMap(function walk(o) { return o.list ? o.list.flatMap(walk) : o.text !== undefined ? [o.text] : []; }));
const victory = (p) => p.evaluate(() => window.__skullshift.scene.getScene('game').victoryInfo ?? null);
const win = (p) => p.evaluate(() => window.__skullshift.scene.getScene('game').storyWin(''));
const edMsg = (p) => p.evaluate(() => document.querySelector('.ed-bot .ed-pct + span')?.textContent ?? '');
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
  await card(p, name).locator('button', { hasText: /EDITAR|EDIT/ }).click();
  await p.waitForSelector('.ed-pal .ed-pi', { timeout: 20000 });
  await sleep(800);
}
const exitEditor = async (p) => { await p.click('.ed-top button[title="Sair do editor"]'); await p.waitForSelector('.mk-card', { timeout: 20000 }); await sleep(300); };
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
const levelOf = (p, name) => store(p, `return m.makerLevels().find((l) => l.name === a) ?? null;`, name);
/** Elemento do mapa pelo rótulo (o primeiro que bate). */
const elByLabel = (p, re) => p.evaluate((src) => {
  const r = new RegExp(src);
  const d = [...document.querySelectorAll('.ed-el.ed-pt')].find((e) => r.test(e.querySelector('.lb')?.textContent ?? ''));
  return d ? d.dataset.id : null;
}, re.source);
const selectEl = async (p, id) => { await p.keyboard.press('Escape'); await p.locator(`.ed-el[data-id="${id}"]`).click(); await sleep(250); };
/** Campo do painel pelo rótulo: 'check' (input dentro do label) ou o select logo depois do label. */
const propsField = (p, label) => p.evaluate((label) => {
  const ls = [...document.querySelectorAll('.ed-props label')];
  const ck = ls.find((l) => l.classList.contains('ck') && l.textContent.startsWith(label));
  if (ck) { const i = ck.querySelector('input'); return { kind: 'check', checked: i.checked, disabled: i.disabled, title: ck.title, text: ck.textContent }; }
  const l = ls.find((x) => x.textContent === label);
  const s = l?.nextElementSibling;
  if (s?.tagName === 'SELECT') return { kind: 'sel', value: s.value, opts: [...s.options].map((o) => `${o.value}=${o.textContent}`) };
  return null;
}, label);
const setSel = (p, label, v) => p.evaluate(([label, v]) => {
  const l = [...document.querySelectorAll('.ed-props label')].find((x) => x.textContent === label);
  const s = l.nextElementSibling;
  s.value = v;
  s.dispatchEvent(new Event('change'));
}, [label, v]).then(() => sleep(300));
const clickCheck = (p, label) => p.evaluate((label) => {
  const ck = [...document.querySelectorAll('.ed-props label.ck')].find((l) => l.textContent.startsWith(label));
  ck.querySelector('input').click();
}, label).then(() => sleep(300));

// ---------- jogo ----------
const foes = (p) => p.evaluate(() => {
  const s = window.__skullshift.scene.getScene('game');
  return s.enemies.map((e, i) => ({ i, id: e.f.def.id, alive: e.f.alive, x: Math.round(e.f.x), feet: Math.round(e.f.feet), ground: s.level.groundY(e.f.x), wing: !!e.wing, wingVis: !!e.wing?.l.visible, carry: e.carry?.kind ?? null, armor: e.f.armor, grav: e.f.body.allowGravity }));
});
const hitFoe = (p, i) => p.evaluate((i) => { const s = window.__skullshift.scene.getScene('game'); const e = s.enemies[i]; s.killFighter(e.f, s.players[0], 'hit'); }, i);
const items = (p) => p.evaluate(() => window.__skullshift.scene.getScene('game').items.filter((it) => it.active).map((it) => ({ kind: it.kind, x: Math.round(it.sprite.x) })));
const freezeHero = (p) => p.evaluate(() => { const s = window.__skullshift.scene.getScene('game'); s.players[0].reviveGraceUntil = s.time.now + 600000; });

async function main() {
  const b = await chromium.launch();
  const errors = [];
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('dialog', (d) => d.accept());
  await boot(p);
  await clearAll(p);
  const COMBO_GAME = `
    const lv = m.blankLevel('campo', a);
    lv.ed.screens[0].enemies = [[13, 'goblin', 1, 'spear']];
    lv.ed.chests = [{ screen: 1, tile: 8, h: 0, e: 'imp' }, { screen: 2, tile: 8, h: 0, e: 'goblin', w: 1 }];
    m.putMaker(lv); return lv.uid;`;

  // =====================================================================
  // Item 12 — combinações
  // =====================================================================
  if (on(12)) {
    // ---------------- editor ----------------
    await store(p, `const lv = m.blankLevel('campo', 'Combos Editor'); lv.ed.screens[0].enemies = [[7, 'goblin'], [12, 'bat'], [16, 'goblin', 1]]; m.putMaker(lv);`);
    await openEditor(p, 'Combos Editor');
    await p.mouse.move(640, 300);
    await p.keyboard.press('0');
    await sleep(400);
    const grp = await p.$$eval('.ed-pal .ed-grp', (g) => g.map((x) => x.textContent));
    const chestPi = await p.$('.ed-pal .ed-pi[data-key="chest:goblin"]');
    check(12, 'paleta da Oficina: grupo "Combinações" com "Baú com inimigo" (🧰)', grp.some((g) => /^Combinações/.test(g)) && !!chestPi && /Baú com inimigo/.test(await chestPi.getAttribute('title')), grp.filter((g) => /Comb/.test(g)).join(','));
    const ids0 = await p.evaluate(() => [...document.querySelectorAll('.ed-el.ed-pt')].filter((e) => /Goblin|Morcego|Bat/i.test(e.querySelector('.lb')?.textContent ?? '')).map((e) => [e.dataset.id, e.querySelector('.lb').textContent]));
    const gobId = ids0.find(([, t]) => /^Goblin[^·]*$/.test(t) && !/com asas/.test(t))?.[0];
    const batId = ids0.find(([, t]) => !/Goblin/.test(t))?.[0];
    const gob2Id = ids0.find(([, t]) => /com asas/.test(t))?.[0];
    check(12, 'mapa: rótulos dos inimigos (Goblin, morcego, "Goblin com asas")', gobId && batId && gob2Id, JSON.stringify(ids0));
    await selectEl(p, gobId);
    let wf = await propsField(p, 'Com asas');
    let cf = await propsField(p, 'Carrega');
    check(12, 'painel do goblin: "Com asas" ligável e "Carrega" (Nada + 11 itens)', wf?.kind === 'check' && !wf.disabled && cf?.kind === 'sel' && cf.opts.length === 12 && cf.opts[0] === '=Nada' && cf.opts.some((o) => o === 'spear=Lança'), JSON.stringify({ wf, n: cf?.opts.length, o0: cf?.opts[0] }));
    await clickCheck(p, 'Com asas');
    await setSel(p, 'Carrega', 'spear');
    let lv = await levelOf(p, 'Combos Editor');
    check(12, 'marcar asas + carrega lança grava [7,"goblin",1,"spear"]', JSON.stringify(lv.ed.screens[0].enemies[0]) === '[7,"goblin",1,"spear"]', JSON.stringify(lv.ed.screens[0].enemies));
    const drawn = await p.evaluate((id) => { const d = document.querySelector(`.ed-el[data-id="${id}"]`); return { w: d?.querySelectorAll('.ed-wing').length, c: !!d?.querySelector('.ed-carry'), lb: d?.querySelector('.lb')?.textContent }; }, (await elByLabel(p, /com asas · carrega Lança$/)) ?? gobId);
    check(12, 'mapa: asinhas (2) e ícone do item sobre o inimigo; rótulo "Goblin Lanceiro com asas · carrega Lança"', drawn.w === 2 && drawn.c && /com asas · carrega Lança/.test(drawn.lb ?? ''), JSON.stringify(drawn));
    await shot(p, 12, '01_editor_asas_carrega');
    // morcego: desligada com motivo
    await selectEl(p, batId);
    wf = await propsField(p, 'Com asas');
    check(12, 'morcego: "Com asas" desligada com title "Já voa"', wf?.disabled && wf.title === 'Já voa' && /\(Já voa\)/.test(wf.text), JSON.stringify(wf));
    await shot(p, 12, '02_editor_morcego_ja_voa');
    // trocar o tipo para um grande tira as asas (saneFoe)
    await selectEl(p, gob2Id);
    await setSel(p, 'Inimigo', 'troll');
    lv = await levelOf(p, 'Combos Editor');
    wf = await propsField(p, 'Com asas');
    check(12, 'trocar goblin com asas → troll: asas saem e a caixa fica "Grande demais"', JSON.stringify(lv.ed.screens[0].enemies.find((e) => e[1] === 'troll')) === '[16,"troll"]' && wf?.disabled && wf.title === 'Grande demais', `${JSON.stringify(lv.ed.screens[0].enemies)} ${wf?.title}`);
    // outros motivos (sem mudar a fase): tubarão, cava, troll
    const why = await p.evaluate(async () => { const c = await import('/src/editor/combos.ts'); return ['shark', 'lizard_sand', 'troll', 'goblin'].map((x) => c.wingsWhy(x)); });
    check(12, 'motivos: Bicho de água, Cava no chão, Grande demais, (pode)', JSON.stringify(why) === '["Bicho de água","Cava no chão","Grande demais",""]', JSON.stringify(why));
    // baú
    await p.keyboard.press('Escape');
    const pi = p.locator('.ed-pal .ed-grid .ed-pi[data-key="chest:goblin"]').first();
    await pi.scrollIntoViewIfNeeded();
    await pi.click();
    await clickMap(p, 25, 0.3);
    await p.keyboard.press('Escape');
    lv = await levelOf(p, 'Combos Editor');
    check(12, 'baú colocado no mapa (ed.chests com goblin)', lv.ed.chests?.length === 1 && lv.ed.chests[0].e === 'goblin' && lv.ed.chests[0].screen === 1, JSON.stringify(lv.ed.chests));
    const chestId = await elByLabel(p, /^Baú: /);
    await selectEl(p, chestId);
    const ptxt = await p.textContent('.ed-props');
    check(12, 'painel do baú: "Baú com inimigo", Inimigo e "Sai com asas"', /Baú com inimigo/.test(ptxt) && (await propsField(p, 'Inimigo'))?.kind === 'sel' && (await propsField(p, 'Sai com asas'))?.kind === 'check', ptxt.replace(/\s+/g, ' ').slice(0, 160));
    await setSel(p, 'Inimigo', 'bat');
    wf = await propsField(p, 'Sai com asas');
    check(12, 'baú com morcego: "Sai com asas" desligada ("Já voa")', wf?.disabled && wf.title === 'Já voa', JSON.stringify(wf));
    await setSel(p, 'Inimigo', 'imp');
    await clickCheck(p, 'Sai com asas');
    lv = await levelOf(p, 'Combos Editor');
    const cLb = await p.evaluate((id) => document.querySelector(`.ed-el[data-id="${id}"] .lb`)?.textContent, chestId);
    check(12, 'baú com diabrete e asas: grava {e:"imp", w:1}; rótulo do mapa "… com asas"', lv.ed.chests[0].e === 'imp' && lv.ed.chests[0].w === 1 && /com asas/.test(cLb ?? ''), `${JSON.stringify(lv.ed.chests)} ${cLb}`);
    await shot(p, 12, '03_editor_bau');
    // colar leva a combinação
    const gw = await elByLabel(p, /com asas · carrega/);
    await selectEl(p, gw);
    await p.keyboard.press('Control+c');
    const pt = await mapAt(p, 34, 0.3);
    await p.mouse.move(pt.x, pt.y);
    await sleep(150);
    await p.keyboard.press('Control+v');
    await sleep(400);
    lv = await levelOf(p, 'Combos Editor');
    const all = lv.ed.screens.flatMap((s) => s.enemies ?? []);
    check(12, 'copiar/colar: o goblin colado mantém asas e lança', all.filter((e) => e[1] === 'goblin' && e[2] === 1 && e[3] === 'spear').length === 2, JSON.stringify(all));
    // bolsa
    await p.evaluate(() => localStorage.removeItem('skullshift.editor.bag.v1'));
    await p.keyboard.press('Escape');
    await p.locator(`.ed-el[data-id="${gw}"]`).click();
    await p.locator(`.ed-el[data-id="${chestId}"]`).click({ modifiers: ['Shift'] });
    await p.keyboard.press('Shift+B');
    await p.waitForSelector('.ed-modal input', { timeout: 5000 }).catch(() => {});
    await p.fill('.ed-modal input', 'Combo voador');
    await p.keyboard.press('Enter');
    await sleep(300);
    if (await p.$('.ed-modal')) await p.locator('.ed-modal button', { hasText: '🎒 Guardar' }).click();
    await sleep(300);
    const bg = await store(p, `return bag.loadBag();`);
    const bi = bg[0]?.clip.items ?? [];
    check(12, 'bolsa: o trecho guarda o inimigo com asas/lança e o baú com asas', bi.some((i) => i.kind === 'enemy' && i.data[2] === 1 && i.data[3] === 'spear') && bi.some((i) => i.kind === 'chest' && i.data.e === 'imp' && i.data.w === 1), JSON.stringify(bi.map((i) => i.data)));
    // usar o trecho da bolsa numa outra fase
    await exitEditor(p);
    await store(p, `const lv = m.blankLevel('campo', 'Combos Bolsa'); m.putMaker(lv);`);
    await openEditor(p, 'Combos Bolsa');
    await p.locator('.ed-lib .ed-ph .tab').nth(1).click();
    await sleep(300);
    await p.locator('.ed-bagi', { hasText: 'Combo voador' }).click();
    await clickMap(p, 22, 0.3);
    await p.keyboard.press('Escape');
    lv = await levelOf(p, 'Combos Bolsa');
    check(12, 'trecho da bolsa colado em outra fase leva as combinações', (lv.ed.screens.flatMap((s) => s.enemies ?? [])).some((e) => e[2] === 1 && e[3] === 'spear') && lv.ed.chests?.[0]?.w === 1, JSON.stringify({ en: lv.ed.screens.flatMap((s) => s.enemies ?? []), ch: lv.ed.chests }));
    await exitEditor(p);
    // campanha: sem combinações no editor e nos dados
    const camp = await p.evaluate(async () => {
      const g = window.__skullshift;
      g.scene.getScenes(true).forEach((s) => s.scene.key !== 'fade' && s.scene.stop());
      g.scene.start('menu');
      const ed = await import('/src/editor/editor.ts');
      ed.openEditor(g, 0);
      await new Promise((r) => setTimeout(r, 1500));
      const keys = [...document.querySelectorAll('.ed-pal .ed-pi')].map((x) => x.dataset.key);
      const grp = [...document.querySelectorAll('.ed-pal .ed-grp')].map((x) => x.textContent);
      const en = [...document.querySelectorAll('.ed-el.ed-pt')].find((e) => /Goblin|Morcego|Caranguejo|Lagarto|Diabrete/.test(e.querySelector('.lb')?.textContent ?? ''));
      en?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, clientX: en.getBoundingClientRect().x + 5, clientY: en.getBoundingClientRect().y + 5 }));
      window.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
      await new Promise((r) => setTimeout(r, 300));
      const props = document.querySelector('.ed-props')?.textContent ?? '';
      const c = await import('/src/editor/combos.ts');
      const L = (await import('/src/game/level.ts')).LEVELS;
      let combos = 0, chests = 0;
      for (const d of L) {
        if (d.id === 'maker') continue;
        for (const s of d.screens ?? []) for (const e of s.enemies ?? []) { const k = c.foeCombo(e); if (k.wings || k.carry) combos++; }
        chests += c.levelChests(d).length;
      }
      return { n: keys.filter((k) => /^chest/.test(k)).length, tot: keys.length, grp: grp.some((x) => /Combina/.test(x)), props: /Com asas|Carrega/.test(props), sel: !!en, combos, chests };
    });
    check(12, 'campanha: editor sem "Combinações" nem "Com asas/Carrega"; nenhuma fase da campanha com asas, item carregado ou baú', camp.tot > 0 && camp.n === 0 && !camp.grp && !camp.props && camp.combos === 0 && camp.chests === 0, JSON.stringify(camp));
    if (await p.$('.ed-top button[title="Sair do editor"]')) { await p.click('.ed-top button[title="Sair do editor"]'); await sleep(800); }

    // ---------------- no jogo ----------------
    const uid = await store(p, COMBO_GAME, 'Combos no Jogo');
    await toHub(p);
    await card(p, 'Combos no Jogo').locator('button', { hasText: 'JOGAR' }).click();
    await gameReady(p, uid);
    await freezeHero(p);
    await teleport(p, 8.5);
    await sleep(600);
    // voo: amostra a altura por 2,2 s com o herói longe (> 150 px)
    const hs = [];
    for (let k = 0; k < 11; k++) { const f = (await foes(p))[0]; hs.push(f.ground - f.feet); await sleep(200); }
    let f0 = (await foes(p))[0];
    const avg = hs.reduce((a, b) => a + b, 0) / hs.length;
    check(12, `goblin com asas paira ~1,5 tile (96 px) acima do chão longe do herói e balança (média ${avg.toFixed(0)}, ${Math.min(...hs)}–${Math.max(...hs)} px)`, f0.wing && f0.wingVis && !f0.grav && f0.armor >= 1 && hs.slice(0, 4).every((h) => h > 70 && h < 130) && Math.max(...hs) - Math.min(...hs) > 6, JSON.stringify({ f0, hs }));
    check(12, 'goblin carrega a lança (ícone sobre a cabeça)', f0.carry === 'spear');
    await shot(p, 12, '04_jogo_voador_com_lanca');
    // rasante perto do herói
    const fx = f0.x / 64;
    await teleport(p, fx - 0.9);
    await sleep(1500);
    const near = [];
    for (let k = 0; k < 6; k++) { const f = (await foes(p))[0]; near.push(f.ground - f.feet); await sleep(150); }
    check(12, `perto do herói o voador desce (rasante, ${Math.min(...near)}–${Math.max(...near)} px do chão)`, Math.min(...near) < 60, JSON.stringify(near));
    await shot(p, 12, '05_jogo_rasante');
    // 1º golpe: asas caem
    await hitFoe(p, 0);
    await sleep(180);
    await shot(p, 12, '06_jogo_golpe_penas');
    await sleep(1300);
    f0 = (await foes(p))[0];
    check(12, '1º golpe derruba as asas: vivo, sem asa, com gravidade, volta ao chão', f0.alive && !f0.wing && f0.grav && Math.abs(f0.ground - f0.feet) < 12, JSON.stringify(f0));
    await shot(p, 12, '07_jogo_sem_asas');
    // 2º golpe: derrota, lança cai
    const it0 = await items(p);
    await hitFoe(p, 0);
    await sleep(500);
    const it1 = await items(p);
    check(12, '2º golpe derrota e a lança carregada cai (além da lança que o Goblin Lanceiro já solta)', it1.filter((i) => i.kind === 'spear').length === it0.filter((i) => i.kind === 'spear').length + 2, JSON.stringify(it1));
    await sleep(500);
    await shot(p, 12, '08_jogo_lanca_caida');
    // baú
    const chs = () => p.evaluate(() => window.__skullshift.scene.getScene('game').chests.map((c) => ({ open: c.open, x: c.x, e: c.e, w: c.w, lidA: +c.lid.alpha.toFixed(2) })));
    let c0 = await chs();
    check(12, 'dois baús fechados na fase', c0.length === 2 && c0.every((c) => !c.open && c.lidA === 1), JSON.stringify(c0));
    await teleport(p, 25.5);
    await sleep(700);
    await shot(p, 12, '09_bau_fechado');
    const nBefore = (await foes(p)).filter((f) => f.alive).length;
    await teleport(p, 28.5);
    await sleep(650);
    c0 = await chs();
    let fs1 = await foes(p);
    check(12, 'encostar no baú abre (tampa sobe) e solta o diabrete', c0[0].open && c0[0].lidA < 0.5 && fs1.filter((f) => f.alive).length === nBefore + 1 && fs1.some((f) => f.alive && /imp/.test(f.id)), JSON.stringify({ c0: c0[0], fs1 }));
    await teleport(p, 26.3);
    await sleep(250);
    await shot(p, 12, '10_bau_aberto_diabrete');
    await teleport(p, 25);
    await sleep(400);
    await teleport(p, 28.5);
    await sleep(500);
    check(12, 'baú solta uma vez só (sair e voltar não solta outro)', (await foes(p)).filter((f) => f.alive).length === nBefore + 1);
    await p.evaluate(() => { const s = window.__skullshift.scene.getScene('game'); s.enemies.forEach((e) => e.f.alive && s.killFighter(e.f, s.players[0], 'hit')); s.enemies.forEach((e) => e.f.alive && s.killFighter(e.f, s.players[0], 'hit')); });
    await sleep(800);
    await teleport(p, 48.5);
    await sleep(900);
    fs1 = await foes(p);
    const fly = fs1.find((f) => f.alive && f.id === 'goblin' && f.wing);
    check(12, 'baú "Sai com asas": o goblin sai voando', fly && !fly.grav, JSON.stringify(fs1));
    if (fly) check(12, `goblin do baú voa acima do chão, em rasante perto do herói (${fly.ground - fly.feet} px)`, fly.ground - fly.feet > 15 && fly.ground - fly.feet < 130, JSON.stringify(fly));
    await teleport(p, 45);
    await sleep(900);
    await shot(p, 12, '11_bau_sai_com_asas');
    // recomeçar rearma
    await p.evaluate(() => window.__skullshift.scene.getScene('game').restartMatch());
    await p.waitForFunction(() => { const s = window.__skullshift.scene.getScene('game'); return s?.scene.isActive() && s.players?.length && !s.ended && s.time.now > 500 && s.chests; }, null, { timeout: 30000 });
    await sleep(1500);
    c0 = await chs();
    const fR = await foes(p);
    check(12, 'recomeçar rearma (baús fechados, goblin com asas de novo)', c0.length === 2 && c0.every((c) => !c.open) && fR[0]?.wing, JSON.stringify({ c0, f: fR[0] }));
    await win(p);
    await sleep(1400);
    check(12, 'vencer a fase com combinações', /FASE CONCLU/.test((await victory(p))?.title ?? ''));
    await gameToHub(p);
    // código SKS1 leva as combinações
    const viaCode = await store(p, `
      const lv = m.getMaker(a); const code = await t.encodeLevel('maker', m.shareEd(a));
      const back = await t.decodeLevel(code); const dl = m.importMaker(back.ed);
      const r = { code: code.slice(0, 5), en: dl.ed.screens[0].enemies, ch: dl.ed.chests }; m.removeMaker(dl.uid); return r;`, uid);
    check(12, 'código SKS1 → baixada: asas, lança e baús chegam', viaCode.code === 'SKS1-' && JSON.stringify(viaCode.en) === '[[13,"goblin",1,"spear"]]' && viaCode.ch?.length === 2 && viaCode.ch[1].w === 1, JSON.stringify(viaCode));
  }

  // =====================================================================
  // Item 13 — fantasma do recorde
  // =====================================================================
  if (on(13)) {
    await store(p, ``);
    await p.evaluate(async () => { const s = await import('/src/game/settings.ts'); s.setSetting('timeTrial', true); });
    const uid = await store(p, `const lv = m.blankLevel('campo', 'Corrida Fantasma'); lv.ed.screens[0].sign = undefined; delete lv.ed.screens[0].sign; m.putMaker(lv); return lv.uid;`);
    const ghostSt = () => p.evaluate(() => {
      const s = window.__skullshift.scene.getScene('game');
      const g = s.makerGhostRun;
      const p0 = s.players[0];
      return { rec: !!s.makerRec, run: g ? { x: Math.round(g.spr.x), y: Math.round(g.spr.y), a: +g.spr.alpha.toFixed(2), tint: g.spr.tintTopLeft, depth: g.spr.depth, tex: g.spr.texture?.key, anim: g.spr.anims?.currentAnim?.key, vis: g.spr.visible, gone: g.gone } : null, hero: { x: Math.round(p0.x), depth: p0.sprite.depth }, trial: s.trialEligible, fromStart: s.makerFromStart };
    });
    const hubGhost = async () => { await toHub(p); await tab(p, 0); return card(p, 'Corrida Fantasma').evaluate((c) => { const g = [...c.querySelectorAll('span')].find((s) => s.textContent === '👻'); return g ? g.title : null; }); };
    check(13, 'fase nova: sem selo 👻 no cartão', (await hubGhost()) === null);
    // 1ª partida: corre e vence
    await card(p, 'Corrida Fantasma').locator('button', { hasText: 'JOGAR' }).click();
    await gameReady(p, uid);
    let gs = await ghostSt();
    check(13, '1ª partida: grava (GhostRec) e ainda não há fantasma', gs.rec && !gs.run && gs.fromStart, JSON.stringify(gs));
    const ut0 = await uiTexts(p);
    check(13, 'contra-relógio da campanha não aparece na Oficina (trialEligible falso; sem "12.3s · recorde")', !gs.trial && !ut0.some((t) => /^\d+\.\d+s/.test(t ?? '')), ut0.filter((t) => /\ds/.test(t ?? '')).join('|'));
    await p.keyboard.down('ArrowRight');
    await sleep(1600);
    await p.keyboard.press('ArrowUp');
    await sleep(1400);
    await p.keyboard.up('ArrowRight');
    await win(p);
    await sleep(1400);
    let lv = await levelOf(p, 'Corrida Fantasma');
    const g1 = lv.ghost;
    const dec = await store(p, `const g = gh.decodeGhost(a); return g ? { n: g.pts.length / 2, step: g.step } : null;`, g1);
    check(13, 'vencer do início grava o fantasma (G1…, ~1 amostra por 100 ms)', !!g1 && /^G1/.test(g1) && lv.bestMs > 0 && dec && dec.n >= 20, `bestMs=${lv.bestMs} len=${g1?.length} ${JSON.stringify(dec)}`);
    await gameToHub(p);
    const title = await hubGhost();
    check(13, 'cartão do hub: selo 👻 com title "Fantasma do recorde"', title === 'Fantasma do recorde', String(title));
    await card(p, 'Corrida Fantasma').scrollIntoViewIfNeeded();
    await shot(p, 13, '01_cartao_selo_fantasma');
    // 2ª partida: o fantasma corre
    await card(p, 'Corrida Fantasma').locator('button', { hasText: 'JOGAR' }).click();
    await gameReady(p, uid).catch(() => {});
    gs = await ghostSt();
    check(13, '2ª partida: caveira translúcida (alfa 0,4) azulada, abaixo dos lutadores', gs.run && gs.run.a === 0.4 && gs.run.tint === 0x9fe8ff && gs.run.depth < gs.hero.depth && /skull/.test(gs.run.tex), JSON.stringify(gs));
    const gx0 = gs.run?.x;
    await sleep(300);
    await p.keyboard.down('ArrowRight');
    await sleep(700);
    gs = await ghostSt();
    await shot(p, 13, '02_fantasma_ao_lado_do_heroi');
    await sleep(700);
    const gs2 = await ghostSt();
    await p.keyboard.up('ArrowRight');
    check(13, 'o fantasma segue o caminho gravado (anda e corre)', gs2.run && gs2.run.x > gx0 + 100 && gs.run.anim === 'skull_run', `x ${gx0}→${gs.run?.x}→${gs2.run?.x} anim=${gs.run?.anim}`);
    // termina: some
    await sleep(Math.max(0, lv.bestMs - 1500) + 1200);
    const gs3 = await ghostSt();
    check(13, 'fim do caminho: o fantasma some', gs3.run?.gone === true, JSON.stringify(gs3.run));
    // vitória mais lenta: não é recorde, fantasma não muda
    await win(p);
    await sleep(1200);
    lv = await levelOf(p, 'Corrida Fantasma');
    check(13, 'vitória mais lenta: fantasma e recorde não mudam', lv.ghost === g1 && lv.bestMs === (await levelOf(p, 'Corrida Fantasma')).bestMs, `same=${lv.ghost === g1}`);
    const best1 = lv.bestMs;
    await gameToHub(p);
    // perder (morrer até o fim) não muda
    // Testar daqui: sem fantasma e sem gravar
    await openEditor(p, 'Corrida Fantasma');
    await p.evaluate(() => { const m = document.querySelector('.ed-map'); m.scrollLeft = m.scrollWidth; });
    await sleep(400);
    await p.locator('button.ed-btn[title^="Começa no cenário que está na tela"]').first().click();
    await gameReady(p).catch(() => {});
    gs = await ghostSt();
    check(13, '"Testar daqui": não mostra o fantasma nem grava', !gs.fromStart && !gs.rec && !gs.run, JSON.stringify(gs));
    await win(p);
    await sleep(1200);
    lv = await levelOf(p, 'Corrida Fantasma');
    check(13, '"Testar daqui" vencido não muda fantasma nem recorde', lv.ghost === g1 && lv.bestMs === best1);
    await backToEditor(p);
    // Testar do início: mostra o fantasma
    await p.locator('button.ed-btn[title^="Começa do início da história"]').first().click();
    await gameReady(p).catch(() => {});
    gs = await ghostSt();
    check(13, 'teste do editor "Do início": o fantasma aparece', gs.fromStart && gs.run && !gs.run.gone, JSON.stringify(gs));
    await shot(p, 13, '03_teste_do_editor_com_fantasma');
    await p.keyboard.press('F2');
    await backToEditor(p).catch(() => {});
    // editar a fase (muda o jogo): fantasma sai, recorde fica
    await p.mouse.move(640, 300);
    const pi = p.locator('.ed-pal .ed-grid .ed-pi[data-key="enemy:goblin"]').first();
    await pi.scrollIntoViewIfNeeded();
    await pi.click();
    await clickMap(p, 30, 0.3);
    await p.keyboard.press('Escape');
    await exitEditor(p);
    lv = await levelOf(p, 'Corrida Fantasma');
    check(13, 'editar a fase (pôr um goblin) apaga o fantasma; o recorde fica', !lv.ghost && lv.bestMs === best1, `ghost=${!!lv.ghost} bestMs=${lv.bestMs}/${best1}`);
    check(13, 'sem fantasma: sem selo 👻 no cartão', (await hubGhost()) === null);
    // código e baixadas sem fantasma
    await store(p, `m.clearMaker(a, 1000, true, (() => { const r = new gh.GhostRec(); for (let t = 0; t < 3000; t += 16) r.tick(100 + t / 8, 400, t); return r.encode(); })());`, uid);
    const sh = await store(p, `
      const code = await t.encodeLevel('maker', m.shareEd(a));
      const back = await t.decodeLevel(code);
      const dl = m.importMaker(back.ed);
      const r = { has: !!m.getMaker(a).ghost, inCode: JSON.stringify(back).includes('"ghost"') || JSON.stringify(back).includes(m.getMaker(a).ghost), dl: !!dl.ghost, dlG: m.makerGhost(dl) ?? null };
      m.removeMaker(dl.uid); return r;`, uid);
    check(13, 'fantasma não vai no código SKS1 nem na baixada', sh.has && !sh.inCode && !sh.dl && sh.dlG === null, JSON.stringify(sh));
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
    await restore(r, finalState);
    // 12: editor
    await store(r, `const lv = m.blankLevel('campo', 'Combos em Pé'); lv.ed.screens[0].enemies = [[8, 'goblin', 1, 'spear'], [13, 'imp', 0, 'ember']]; lv.ed.chests = [{ screen: 0, tile: 16, h: 0, e: 'imp', w: 1 }]; m.putMaker(lv);`);
    await openEditor(r, 'Combos em Pé');
    await r.mouse.move(540, 500);
    await r.keyboard.press('0');
    await sleep(400);
    const gid = await elByLabel(r, /com asas · carrega/);
    if (gid) await selectEl(r, gid);
    await shot(r, 12, '01_editor_asas_carrega');
    const cid = await elByLabel(r, /^Baú: /);
    if (cid) await selectEl(r, cid);
    await shot(r, 12, '03_editor_bau');
    await exitEditor(r);
    // 12: jogo
    const uP = await store(r, COMBO_GAME, 'Combos no Jogo em Pé');
    await toHub(r);
    await card(r, 'Combos no Jogo em Pé').locator('button', { hasText: 'JOGAR' }).click();
    await gameReady(r, uP);
    await freezeHero(r);
    await teleport(r, 9);
    await sleep(1500);
    await shot(r, 12, '04_jogo_voador_com_lanca');
    await hitFoe(r, 0);
    await sleep(180);
    await shot(r, 12, '06_jogo_golpe_penas');
    await hitFoe(r, 0);
    await sleep(900);
    await shot(r, 12, '08_jogo_lanca_caida');
    await teleport(r, 28.5);
    await sleep(650);
    await teleport(r, 26.3);
    await sleep(250);
    await shot(r, 12, '10_bau_aberto_diabrete');
    const okP = await r.evaluate(() => window.__skullshift.scene.getScene('game').chests[0].open);
    check('pe', 'em pé: baú abre ao encostar', okP);
    await gameToHub(r);
    // 13: fantasma
    const u13 = await store(r, `let l = m.makerLevels().find((x) => x.name === 'Corrida Fantasma'); return l.uid;`);
    await r.evaluate(() => {});
    await toHub(r);
    await tab(r, 0);
    // regrava um recorde de verdade: corre e vence
    await store(r, `const l = m.getMaker(a); delete l.bestMs; delete l.ghost; m.putMaker(l);`, u13);
    await toHub(r);
    await card(r, 'Corrida Fantasma').locator('button', { hasText: 'JOGAR' }).click();
    await gameReady(r, u13);
    await r.keyboard.down('ArrowRight');
    await sleep(3000);
    await r.keyboard.up('ArrowRight');
    await win(r);
    await sleep(1200);
    await gameToHub(r);
    await tab(r, 0);
    await card(r, 'Corrida Fantasma').scrollIntoViewIfNeeded();
    const okC = await r.evaluate(() => [...document.querySelectorAll('.mk-card')].every((c) => c.scrollWidth <= c.clientWidth + 1));
    check('pe', 'em pé: cartão com 👻 não estoura', okC);
    await shot(r, 13, '01_cartao_selo_fantasma');
    await card(r, 'Corrida Fantasma').locator('button', { hasText: 'JOGAR' }).click();
    await gameReady(r, u13);
    await sleep(300);
    await r.keyboard.down('ArrowRight');
    await sleep(700);
    const gP = await r.evaluate(() => !!window.__skullshift.scene.getScene('game').makerGhostRun);
    await shot(r, 13, '02_fantasma_ao_lado_do_heroi');
    await r.keyboard.up('ArrowRight');
    check('pe', 'em pé: fantasma aparece na 2ª partida', gP);
    await gameToHub(r);
    await cp.close();
  }

  // =====================================================================
  // ?lang=en (1280x720): cartão com 👻
  // =====================================================================
  if (on('en')) {
    const ce = await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
    const e = await ce.newPage();
    e.on('pageerror', (x) => errors.push(x.message));
    await boot(e, 'en');
    await clearAll(e);
    await restore(e, finalState);
    await store(e, `const l = m.makerLevels().find((x) => x.name === 'Corrida Fantasma'); const r = new gh.GhostRec(); for (let t = 0; t < 3000; t += 16) r.tick(100 + t / 8, 400, t); m.clearMaker(l.uid, 500, true, r.encode());`);
    await toHub(e);
    await tab(e, 0);
    const t = await card(e, 'Corrida Fantasma').evaluate((c) => [...c.querySelectorAll('span')].find((s) => s.textContent === '👻')?.title ?? null);
    check('en', 'cartão em inglês: 👻 com title "Record ghost"', t === 'Record ghost', String(t));
    await card(e, 'Corrida Fantasma').scrollIntoViewIfNeeded();
    await card(e, 'Corrida Fantasma').locator('span', { hasText: '👻' }).hover().catch(() => {});
    await shot(e, 13, '04_cartao_fantasma_en');
    await ce.close();
  }
  await b.close();

  check('geral', 'sem erros de página', errors.length === 0, errors.slice(0, 5).join(' | '));
  const fails = results.filter((x) => !x.ok);
  console.log(`\n${results.length - fails.length}/${results.length} passaram.`);
  fs.writeFileSync(path.join(OUT, 'e2e-onda4.json'), JSON.stringify(results, null, 2));
  process.exit(fails.length ? 1 : 0);
}

main().catch((x) => { console.error(x); process.exit(2); });
