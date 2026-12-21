#!/usr/bin/env node
// E2E da onda 1 da Oficina (itens 1, 16, 2, 11, 7): condição de vitória, prova com condição,
// descrição/etiquetas/filtro, paleta com favoritas/recentes e estatísticas por fase.
//
// Uso (com o jogo rodando: npx vite --port 5175 --strictPort):
//   node scripts/oficina/e2e-onda1.cjs [--base http://localhost:5175]
// Capturas: validacao/oficina/<item>/*.png (fora do git), em 1280x720 e 1080x1920.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1] ?? d; };
const ROOT = path.resolve(__dirname, '..', '..');
const OUT = path.join(ROOT, 'validacao', 'oficina');
const BASE = arg('base', 'http://localhost:5175');
const DIRS = { 1: '1-condicoes-de-vitoria', 16: '16-prova-com-condicao', 2: '2-descricao-e-etiquetas', 11: '11-paleta-recentes-favoritas', 7: '7-estatisticas' };
for (const d of Object.values(DIRS)) fs.mkdirSync(path.join(OUT, d), { recursive: true });

const results = [];
const check = (item, name, ok, extra = '') => {
  results.push({ item, name, ok: !!ok, extra });
  console.log(`${ok ? 'PASSOU' : 'FALHOU'} [${item}] ${name}${extra ? ' — ' + extra : ''}`);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function boot(p) {
  await p.goto(`${BASE}/?lang=pt-BR`);
  await p.waitForFunction(() => window.__skullshift?.scene.isActive('menu'), null, { timeout: 120000 });
  await p.evaluate(async () => { const mu = await import('/src/game/music.ts'); mu.stopMusic?.(); });
}

async function toHub(p) {
  await p.evaluate(() => {
    const g = window.__skullshift;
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

const gameReady = (p) => p.waitForFunction(() => {
  const s = window.__skullshift.scene.getScene('game');
  return s && s.scene.isActive() && s.players?.length > 0 && s.goalSt !== undefined;
}, null, { timeout: 60000 }).then(() => sleep(1500));

/** Card do hub pelo nome. */
const card = (p, name) => p.locator('.mk-card', { has: p.locator('.nm', { hasText: name }) });

async function createLevel(p, name) {
  await p.click('.mk-bar .mk-b.go');
  await p.waitForSelector('.mk-modal input');
  await p.fill('.mk-modal input', name);
  await p.click('.mk-modal .mk-b.go');
  await p.waitForSelector('.ed-pal .ed-pi', { timeout: 20000 });
  await sleep(600);
}

/** Painel de propriedades da fase: escolhe a condição (valor do select) e o número. */
async function setGoal(p, k, n) {
  await p.keyboard.press('Escape');
  const sel = p.locator('.ed-props label', { hasText: 'Condição de vitória' }).locator('xpath=following-sibling::select[1]');
  await sel.selectOption(k);
  await sleep(300);
  if (n !== undefined) {
    const num = p.locator('.ed-props label', { hasText: /Inimigos a derrotar|Moedas a pegar|Tempo limite/ }).locator('xpath=following-sibling::input[1]');
    await num.fill(String(n));
    await num.dispatchEvent('change');
    await sleep(300);
  }
}

const getLv = (p, name) => p.evaluate(async (name) => {
  const m = await import('/src/maker/store.ts');
  const lv = m.makerLevels().find((l) => l.name === name);
  return lv ? { ...lv, stats: m.makerStats(lv) } : null;
}, name);

/** Na cena do jogo: derrota N inimigos pela caveira (spawna se faltar). */
const killEnemies = (p, n) => p.evaluate((n) => {
  const s = window.__skullshift.scene.getScene('game');
  let done = 0;
  for (const e of s.enemies) {
    if (done >= n) break;
    if (!e.f.alive && e.f.alive !== undefined) continue;
    s.killFighter(e.f, s.players[0], 'hit');
    done++;
  }
  return done;
}, n);

const win = (p) => p.evaluate(() => window.__skullshift.scene.getScene('game').storyWin(''));

/** Morte da caveira no cenário 2 (espera a imunidade de quem acabou de nascer). */
async function dieOnScreen2(p) {
  await p.waitForFunction(() => { const s = window.__skullshift.scene.getScene('game'); const pl = s.players[0]; return pl.alive && s.time.now > pl.reviveGraceUntil + 50; }, null, { timeout: 15000 });
  await p.evaluate(() => { const s = window.__skullshift.scene.getScene('game'); const pl = s.players[0]; pl.body.reset(1280 * 1.5, pl.sprite.y); s.killFighter(pl, null, 'hit'); });
  await sleep(2600);
}

/** Do jogo (teste da Oficina) de volta ao editor: botão "Voltar ao editor" ou o fluxo do fim da fase. */
async function backToEditor(p) {
  if (!(await p.$('.ed-pal'))) {
    if (await p.$('.ed-back')) await p.click('.ed-back');
    else await p.evaluate(() => window.__skullshift.scene.getScene('game').nextLevel());
  }
  await p.waitForSelector('.ed-pal .ed-pi', { timeout: 30000 });
  await sleep(700);
}

async function main() {
  const b = await chromium.launch();
  const errors = [];

  // ===================== 1280x720 =====================
  const c = await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const p = await c.newPage();
  p.on('pageerror', (e) => errors.push(e.message));
  await boot(p);
  await p.evaluate(() => { localStorage.removeItem('skullshift.maker.v1'); localStorage.removeItem('skullshift.editor.palette.v1'); });
  await toHub(p);
  await shot(p, 2, '00_hub_vazio');

  // ---- criar fase e paleta (item 11) ----
  await createLevel(p, 'Arena dos Goblins');
  await shot(p, 11, '01_editor_paleta_inicial');
  check(11, 'sem favoritas/recentes no começo, faixa do topo vazia', (await p.locator('.ed-pal .ed-fav .ed-pi').count()) === 0);
  // escolher uma peça (clique) → fica "armada"
  const pi = (key) => p.locator(`.ed-pal .ed-grid:not(.ed-top .ed-grid) .ed-pi[data-key="${key}"]`).first();
  const keys = await p.$$eval('.ed-pal > .ed-grid .ed-pi', (els) => els.map((e) => e.dataset.key));
  const enemyKeys = keys.filter((k) => k.startsWith('enemy:'));
  const decoKey = keys.find((k) => k.startsWith('deco:'));
  const goblin = enemyKeys.find((k) => /goblin/.test(k)) ?? enemyKeys[0];
  const map = p.locator('.ed-map');
  const mb = await map.boundingBox();
  const at = (fx, fy) => ({ x: mb.x + mb.width * fx, y: mb.y + mb.height * fy });
  await pi(goblin).scrollIntoViewIfNeeded();
  await pi(goblin).click();
  check(11, 'clicar na peça a seleciona (classe armed)', await pi(goblin).evaluate((e) => e.classList.contains('armed')));
  await shot(p, 11, '02_peca_escolhida');
  await p.keyboard.press('Escape');
  check(11, 'Esc cancela a peça escolhida', (await p.locator('.ed-pal .ed-pi.armed').count()) === 0);
  const countEls = () => p.evaluate(async () => { const m = await import('/src/maker/store.ts'); const lv = m.makerLevels()[0]; return lv.ed.screens.reduce((a, s) => a + (s.enemies?.length ?? 0) + (s.deco?.length ?? 0), 0); });
  const n0 = await countEls();
  // coloca 3 inimigos e um enfeite (clique na paleta e depois no mapa)
  const place = async (key, fx, fy) => {
    await pi(key).scrollIntoViewIfNeeded();
    await pi(key).click();
    const pt = at(fx, fy);
    await p.mouse.move(pt.x, pt.y);
    await p.mouse.down();
    await p.mouse.up();
    await sleep(250);
  };
  // Com a peça escolhida, clicar em cima de uma peça do fundo (nuvem) deveria colocar a peça.
  const bdHit = await p.evaluate(([x, y]) => !!document.elementFromPoint(x, y)?.closest('.ed-bd'), [at(0.35, 0.55).x, at(0.35, 0.55).y]);
  if (bdHit) {
    await place(goblin, 0.35, 0.55);
    const nb = await countEls();
    check(11, 'peça escolhida + clique sobre peça do fundo (nuvem) coloca a peça', nb - n0 === 1, `${n0} → ${nb}; ${await p.textContent('.ed-bot')}`);
    await shot(p, 11, '02b_clique_sobre_nuvem_seleciona_fundo');
    await p.keyboard.press('Escape');
    await p.keyboard.press('Escape');
  }
  const n0b = await countEls();
  await place(goblin, 0.45, 0.72);
  await place(enemyKeys[1], 0.55, 0.72);
  await place(enemyKeys[2], 0.65, 0.72);
  await place(decoKey, 0.75, 0.72);
  const n1 = await countEls();
  check(11, 'clique na paleta + clique no mapa (fora do fundo) coloca a peça', n1 - n0b === 4, `${n0b} → ${n1}`);
  const top = () => p.$$eval('.ed-pal .ed-fav .ed-pi', (els) => els.map((e) => e.dataset.key));
  let t = await top();
  check(11, 'recentes no topo em ordem (última primeiro)', t[0] === decoKey && t[1] === enemyKeys[2] && t[2] === enemyKeys[1] && t[3] === goblin, t.join(','));
  // fixar (clique direito) o goblin → vai para o primeiro lugar
  await p.locator(`.ed-pal .ed-fav .ed-pi[data-key="${goblin}"]`).click({ button: 'right' });
  await sleep(250);
  t = await top();
  check(11, 'fixar (clique direito) põe a peça em primeiro', t[0] === goblin, t.join(','));
  check(11, 'estrela acesa na favorita', await p.locator(`.ed-pal .ed-fav .ed-pi[data-key="${goblin}"] .star.on`).count() === 1);
  await shot(p, 11, '03_favoritas_recentes');
  // Shift+2 escolhe a segunda (mouse fora do mapa)
  await p.mouse.move(5, mb.y + 5);
  await p.keyboard.press('Shift+Digit2');
  await sleep(150);
  const armed = await p.$eval('.ed-pal .ed-fav .ed-pi.armed', (e) => e.dataset.key).catch(() => null);
  check(11, 'Shift+2 escolhe a 2ª peça do topo', armed === t[1], `armada=${armed} esperada=${t[1]}`);
  await p.keyboard.press('Escape');
  // "3" continua mudando a altura do pincel
  const brushH = () => p.evaluate(() => document.querySelector('.ed-tools')?.textContent ?? '');
  await p.keyboard.press('3');
  await sleep(150);
  const paintH = await p.evaluate(() => { const ed = [...document.querySelectorAll('.ed-tools input,.ed-tools select')].map((x) => x.value); return ed.join('|'); });
  check(11, 'tecla 3 continua sendo altura do pincel (não escolhe peça)', (await p.locator('.ed-pal .ed-pi.armed').count()) === 0, `ferramentas: ${paintH}`);
  void brushH;
  const pal = await p.evaluate(() => localStorage.getItem('skullshift.editor.palette.v1'));
  check(11, 'preferência guardada em skullshift.editor.palette.v1', !!pal && JSON.parse(pal).fav[0] === goblin, pal);

  // ---- condição de vitória (item 1) ----
  await setGoal(p, 'kills', 3);
  await shot(p, 1, '01_editor_condicao_derrote3');
  let lv = await getLv(p, 'Arena dos Goblins');
  check(1, 'condição gravada na fase (kills, n=3)', lv?.ed.props?.goal?.k === 'kills' && lv.ed.props.goal.n === 3, JSON.stringify(lv?.ed.props?.goal));
  // limites do número
  await setGoal(p, 'kills', 500);
  lv = await getLv(p, 'Arena dos Goblins');
  check(1, 'número acima do máximo fica em 99', lv?.ed.props?.goal?.n === 99, String(lv?.ed.props?.goal?.n));
  await setGoal(p, 'kills', 3);
  const opts = await p.locator('.ed-props label', { hasText: 'Condição de vitória' }).locator('xpath=following-sibling::select[1]').evaluate((s) => [...s.options].map((o) => o.textContent));
  check(1, 'seletor com "Sem condição" e as 5 condições', opts.length === 6 && /Sem condição/.test(opts[0]), opts.join(' | '));

  // ---- testar do início (Shift+T): HUD e falha na chegada (item 1 / 16) ----
  await p.mouse.move(5, mb.y + 5);
  await p.keyboard.press('Shift+T');
  await gameReady(p);
  const hud = await p.evaluate(() => window.__skullshift.scene.getScene('game').makerGoalLine());
  check(1, 'HUD mostra "Desafio: Derrote 3 inimigos 0/3"', /Derrote 3 inimigos/.test(hud) && /0\/3/.test(hud), hud);
  await shot(p, 1, '02_jogo_hud_desafio');
  const nk = await killEnemies(p, 1);
  await sleep(300);
  const hud1 = await p.evaluate(() => window.__skullshift.scene.getScene('game').makerGoalLine());
  check(1, 'progresso sobe para 1/3 ao derrotar um inimigo', nk === 1 && /1\/3/.test(hud1), hud1);
  // morte no cenário 2 (para as estatísticas, item 7)
  await dieOnScreen2(p);
  await win(p);
  await sleep(1200);
  await shot(p, 16, '01_desafio_nao_cumprido');
  lv = await getLv(p, 'Arena dos Goblins');
  check(16, 'chegar ao fim com 1/3 não conta vitória nem prova', lv.cleared === false && lv.clears === 0 && lv.bestMs === undefined, `cleared=${lv.cleared} clears=${lv.clears}`);
  const vinfo = await p.evaluate(() => !!window.__skullshift.scene.getScene('game').victoryInfo);
  check(16, 'tela de falha (não é vitória)', !vinfo);
  check(7, 'morte no cenário 2 registrada (deathsBy[1]=1)', lv.deathsBy?.[1] === 1, JSON.stringify(lv.deathsBy));

  // repetir e cumprir
  await p.evaluate(() => window.__skullshift.scene.getScene('game').restartMatch());
  await gameReady(p);
  await dieOnScreen2(p);
  const k3 = await killEnemies(p, 3);
  await sleep(300);
  await win(p);
  await sleep(1500);
  await shot(p, 16, '02_prova_feita_com_desafio');
  lv = await getLv(p, 'Arena dos Goblins');
  check(16, 'com 3/3 vale vitória e prova', k3 === 3 && lv.cleared === true && lv.clears === 1 && lv.bestMs > 0, `k=${k3} cleared=${lv.cleared} clears=${lv.clears} best=${lv.bestMs}`);
  const sub = await p.evaluate(() => JSON.stringify(window.__skullshift.scene.getScene('game').victoryInfo ?? null));
  check(16, 'selo de prova com "Desafio: ..." embaixo', /Prova de conclusão feita/.test(sub) && /Desafio: Derrote 3 inimigos/.test(sub), sub.slice(0, 200));
  check(7, 'jogadas contadas (2) e mortes do cenário 2 = 2', lv.plays === 2 && lv.deathsBy?.[1] === 2, `plays=${lv.plays} deathsBy=${JSON.stringify(lv.deathsBy)}`);

  // volta ao editor (makerReturn) e depois ao hub
  await backToEditor(p);
  // "Testar daqui" do meio não vale prova (item 16)
  await p.evaluate(() => { const m = document.querySelector('.ed-map'); m.scrollLeft = m.scrollWidth; });
  await sleep(200);
  await p.mouse.move(5, mb.y + 5);
  await p.keyboard.press('t');
  await gameReady(p);
  await killEnemies(p, 3);
  await win(p);
  await sleep(1200);
  const subMid = await p.evaluate(() => JSON.stringify(window.__skullshift.scene.getScene('game').victoryInfo ?? null));
  lv = await getLv(p, 'Arena dos Goblins');
  check(16, '"Testar daqui" (do meio) avisa que não vale prova e não soma vitória', /Começou no meio/.test(subMid) && lv.clears === 1, `clears=${lv.clears} ${subMid.slice(0, 120)}`);
  await shot(p, 16, '03_testar_daqui_nao_vale');
  await backToEditor(p);
  await p.click('.ed-top button[title="Sair do editor"]');
  await p.waitForSelector('.mk-card', { timeout: 20000 });
  await sleep(500);

  // ---- hub: cartão (itens 1, 7) ----
  const ctext = await card(p, 'Arena dos Goblins').innerText();
  check(1, 'cartão mostra a condição', /Derrote 3 inimigos/.test(ctext), ctext.replace(/\n/g, ' / '));
  check(7, 'cartão: Jogadas 2 (o "Testar daqui" não conta), Vitórias 50%, Vitórias %, Recorde e Mais mortes', /Jogadas: 2/.test(ctext) && /Vitórias: 50%/.test(ctext) && /Recorde: [\d.]+s/.test(ctext) && /Mais mortes: cenário 2 \(2\)/.test(ctext), ctext.replace(/\n/g, ' / '));
  check(16, 'cartão "Concluída" após a prova', /Concluída/.test(ctext));
  await shot(p, 7, '01_hub_cartao_estatisticas');

  // ---- Detalhes: descrição e etiquetas (item 2) ----
  await card(p, 'Arena dos Goblins').locator('button', { hasText: 'Detalhes' }).click();
  await p.waitForSelector('.mk-modal textarea.mk-desc');
  const longDesc = 'Uma arena cheia de goblins raivosos: derrote três deles antes de chegar à bandeira e prove que é o rei da caveira, sem medo nenhum de cair!! E mais um pouco para passar.';
  await p.fill('.mk-modal textarea.mk-desc', longDesc);
  await p.locator('.mk-modal textarea.mk-desc').dispatchEvent('input');
  const cnt = await p.textContent('.mk-modal .mk-cnt');
  const taLen = await p.$eval('.mk-modal textarea.mk-desc', (t) => Array.from(t.value).length);
  check(2, 'descrição presa em 140 letras e contador 140/140', taLen === 140 && /140\/140/.test(cnt), `len=${taLen} cnt=${cnt}`);
  const tagBtn = (txt) => p.locator('.mk-modal .mk-ft', { hasText: new RegExp(`^${txt}$`) });
  await tagBtn('Combate').click();
  await tagBtn('Curta').click();
  const third = await tagBtn('Voo').isDisabled();
  check(2, 'terceira etiqueta fica bloqueada (até 2)', third);
  await shot(p, 2, '01_dialogo_detalhes');
  await p.click('.mk-modal .mk-b.go');
  await sleep(300);
  lv = await getLv(p, 'Arena dos Goblins');
  check(2, 'salvar grava desc e etiquetas sem perder a prova', Array.from(lv.ed.props.desc).length === 140 && JSON.stringify(lv.ed.props.tags) === '["curta","combate"]' && lv.cleared, `tags=${JSON.stringify(lv.ed.props.tags)} desc=${Array.from(lv.ed.props.desc ?? '').length} cleared=${lv.cleared} "${lv.ed.props.desc}"`);
  const ct2 = await card(p, 'Arena dos Goblins').innerText();
  check(2, 'cartão mostra as etiquetas', /# Curta/.test(ct2) && /# Combate/.test(ct2), ct2.replace(/\n/g, ' / '));
  const dsBox = await card(p, 'Arena dos Goblins').locator('.ds').evaluate((e) => ({ h: e.clientHeight, sh: e.scrollHeight, lh: parseFloat(getComputedStyle(e).lineHeight) }));
  check(2, 'descrição longa limitada a 2 linhas no cartão', dsBox.h <= dsBox.lh * 2 + 2, JSON.stringify(dsBox));

  // segunda fase (sem etiquetas) para o filtro, com "Vença sem pular"
  await createLevel(p, 'Sem Pulos');
  await setGoal(p, 'nojump');
  await p.mouse.move(5, mb.y + 5);
  await p.keyboard.press('Shift+T');
  await gameReady(p);
  await p.keyboard.down('Space');
  await sleep(200);
  await p.keyboard.up('Space');
  await sleep(500);
  await shot(p, 1, '03_desafio_perdido_pulou');
  const failBanner = await p.evaluate(() => window.__skullshift.scene.getScene('game').ended);
  check(1, '"Vença sem pular": pular → desafio perdido', failBanner === true);
  await sleep(3500);
  const restarted = await p.evaluate(() => { const s = window.__skullshift.scene.getScene('game'); return s.scene.isActive() && !s.ended; });
  check(1, 'fase recomeça sozinha em ~2 s', restarted);
  await backToEditor(p);
  // paleta persiste entre fases
  t = await top();
  check(11, 'favoritas/recentes persistem em outra fase', t[0] === goblin, t.join(','));
  await p.click('.ed-top button[title="Sair do editor"]');
  await p.waitForSelector('.mk-card', { timeout: 20000 });
  await sleep(400);
  await shot(p, 2, '02_hub_duas_fases');

  // filtro
  await p.locator('.mk-filter .mk-ft', { hasText: /^Combate$/ }).click();
  await sleep(200);
  const names = await p.$$eval('.mk-card .nm', (e) => e.map((x) => x.textContent));
  check(2, 'filtro "Combate" mostra só a fase com a etiqueta', names.length === 1 && names[0] === 'Arena dos Goblins', names.join(','));
  await shot(p, 2, '03_hub_filtro_combate');
  await p.locator('.mk-filter .mk-ft', { hasText: /^Voo$/ }).click();
  await sleep(200);
  const empty = await p.textContent('.mk-empty').catch(() => '');
  check(2, 'filtro sem fases mostra aviso', /Nenhuma fase com esta etiqueta/.test(empty), empty);
  await shot(p, 2, '04_hub_filtro_vazio');
  await p.locator('.mk-filter .mk-ft', { hasText: /^Todas$/ }).click();
  await sleep(200);

  // ---- compartilhar, baixar e jogar ----
  await card(p, 'Arena dos Goblins').locator('button', { hasText: 'CÓDIGO' }).click();
  await p.waitForSelector('.mk-modal textarea');
  await sleep(300);
  const code = await p.$eval('.mk-modal textarea', (t) => t.value);
  check(16, 'fase com prova gera código SKS1', code.startsWith('SKS1-'));
  await p.keyboard.press('Escape');
  await card(p, 'Sem Pulos').locator('button', { hasText: 'CÓDIGO' }).click();
  await p.waitForSelector('.mk-modal');
  const askProof = await p.textContent('.mk-modal');
  check(16, 'fase sem prova pede a prova em vez do código', /FAZER A PROVA/.test(askProof));
  await p.keyboard.press('Escape');
  // Onda 2 (item 15): o próprio código, no navegador do autor, não vira baixada ("Esta fase é sua").
  await p.click('.mk-bar .mk-b.blue');
  await p.fill('.mk-modal textarea', code);
  await p.click('.mk-modal .mk-b.go');
  await sleep(600);
  check(15, 'colar o próprio código avisa "Esta fase é sua"', /Esta fase é sua/.test(await p.textContent('.mk-modal').catch(() => '')));
  await p.evaluate(() => document.querySelector('.mk-modal')?.remove());
  // Para baixar aqui mesmo, o código sem a identidade (como um código de antes da onda 2).
  const oldCode = await p.evaluate(async (c) => { const t = await import('/src/editor/tools.ts'); const g = await t.decodeLevel(c); delete g.ed.props.share; return t.encodeLevel('maker', g.ed); }, code);
  await p.click('.mk-bar .mk-b.blue');
  await p.fill('.mk-modal textarea', oldCode);
  await p.click('.mk-modal .mk-b.go');
  await gameReady(p);
  const hudDl = await p.evaluate(() => window.__skullshift.scene.getScene('game').makerGoalLine());
  check(1, 'fase baixada mantém a condição no jogo', /Derrote 3 inimigos/.test(hudDl), hudDl);
  await p.evaluate(() => { window.__skullshift.scene.getScene('game').scene.start('maker'); });
  await p.waitForSelector('.mk-card', { timeout: 20000 });
  await sleep(400);
  const dl = await p.locator('.mk-card').first().innerText();
  check(2, 'aba Baixadas: cartão com etiquetas e condição', /# Curta/.test(dl) && /# Combate/.test(dl) && /Derrote 3 inimigos/.test(dl) && /Baixada/.test(dl), dl.replace(/\n/g, ' / '));
  await shot(p, 2, '05_hub_baixadas');
  await p.locator('.mk-tab').first().click();
  await sleep(300);

  // ---- mudar a condição pede nova prova (item 16) ----
  await card(p, 'Arena dos Goblins').locator('button', { hasText: 'EDITAR' }).click();
  await p.waitForSelector('.ed-pal .ed-pi', { timeout: 20000 });
  await sleep(600);
  await setGoal(p, 'coins', 5);
  await p.click('.ed-top button[title="Sair do editor"]');
  await p.waitForSelector('.mk-card', { timeout: 20000 });
  await sleep(300);
  lv = await getLv(p, 'Arena dos Goblins');
  const ct3 = await card(p, 'Arena dos Goblins').innerText();
  check(16, 'mudar a condição zera a prova (cartão "Falta vencer")', lv.cleared === false && /Falta vencer/.test(ct3) && /Pegue 5 moedas/.test(ct3), ct3.replace(/\n/g, ' / '));
  check(2, 'editar a fase mantém descrição e etiquetas', JSON.stringify(lv.ed.props.tags) === '["curta","combate"]' && !!lv.ed.props.desc);
  await shot(p, 16, '04_hub_condicao_mudou_pede_prova');
  const store = await p.evaluate(() => ({ mk: localStorage.getItem('skullshift.maker.v1'), pal: localStorage.getItem('skullshift.editor.palette.v1') }));
  // volta a condição "Derrote 3" para as capturas em pé
  await c.close();

  // ===================== 1080x1920 (em pé) =====================
  const c2 = await b.newContext({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  const q = await c2.newPage();
  q.on('pageerror', (e) => errors.push(e.message));
  await q.goto(`${BASE}/?lang=pt-BR`);
  await q.evaluate((st) => { localStorage.setItem('skullshift.maker.v1', st.mk); localStorage.setItem('skullshift.editor.palette.v1', st.pal); }, store);
  await boot(q);
  await toHub(q);
  await shot(q, 7, '01_hub_cartao_estatisticas');
  await shot(q, 2, '02_hub_duas_fases');
  await card(q, 'Arena dos Goblins').locator('button', { hasText: 'Detalhes' }).click();
  await q.waitForSelector('.mk-modal textarea.mk-desc');
  await shot(q, 2, '01_dialogo_detalhes');
  await q.keyboard.press('Escape');
  await q.locator('.mk-filter .mk-ft', { hasText: /^Combate$/ }).click();
  await sleep(200);
  await shot(q, 2, '03_hub_filtro_combate');
  await q.locator('.mk-filter .mk-ft', { hasText: /^Todas$/ }).click();
  await q.locator('.mk-tab').nth(1).click();
  await sleep(200);
  await shot(q, 2, '05_hub_baixadas');
  await q.locator('.mk-tab').first().click();
  await sleep(200);
  await shot(q, 16, '04_hub_condicao_mudou_pede_prova');
  // editor em pé: paleta e condição
  await card(q, 'Arena dos Goblins').locator('button', { hasText: 'EDITAR' }).click();
  await q.waitForSelector('.ed-pal .ed-pi', { timeout: 20000 });
  await sleep(800);
  await shot(q, 11, '03_favoritas_recentes');
  await setGoal(q, 'kills', 3);
  await shot(q, 1, '01_editor_condicao_derrote3');
  await q.keyboard.press('Shift+T');
  await gameReady(q);
  await shot(q, 1, '02_jogo_hud_desafio');
  await killEnemies(q, 1);
  await win(q);
  await sleep(1200);
  await shot(q, 16, '01_desafio_nao_cumprido');
  await q.evaluate(() => window.__skullshift.scene.getScene('game').restartMatch());
  await gameReady(q);
  await killEnemies(q, 3);
  await win(q);
  await sleep(1500);
  await shot(q, 16, '02_prova_feita_com_desafio');
  await c2.close();
  await b.close();

  check('geral', 'sem erros de página', errors.length === 0, errors.slice(0, 5).join(' | '));
  const fails = results.filter((r) => !r.ok);
  console.log(`\n${results.length - fails.length}/${results.length} passaram.`);
  fs.writeFileSync(path.join(OUT, 'e2e-onda1.json'), JSON.stringify(results, null, 2));
  process.exit(fails.length ? 1 : 0);
}

main().catch((e) => { console.error(e); process.exit(2); });
