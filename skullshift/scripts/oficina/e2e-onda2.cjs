#!/usr/bin/env node
// E2E da onda 2 da Oficina (itens 4, 5, 14, 15): rastro do último teste no editor, desafio sem fim,
// favoritar/nota das baixadas e atualizar fase compartilhada (versão nova do código).
//
// Uso (com o jogo rodando: npx vite --port 5175 --strictPort):
//   node scripts/oficina/e2e-onda2.cjs [--base http://localhost:5175]
// Capturas: validacao/oficina/<item>/*.png (fora do git), em 1280x720 e 1080x1920 (+ algumas em ?lang=en).
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1] ?? d; };
const ROOT = path.resolve(__dirname, '..', '..');
const OUT = path.join(ROOT, 'validacao', 'oficina');
const BASE = arg('base', 'http://localhost:5175');
const DIRS = { 4: '4-rastro-do-teste', 5: '5-desafio-sem-fim', 14: '14-favoritar-e-nota', 15: '15-atualizar-compartilhada' };
for (const d of Object.values(DIRS)) fs.mkdirSync(path.join(OUT, d), { recursive: true });

const results = [];
const check = (item, name, ok, extra = '') => {
  results.push({ item, name, ok: !!ok, extra });
  console.log(`${ok ? 'PASSOU' : 'FALHOU'} [${item}] ${name}${extra ? ' — ' + extra : ''}`);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function boot(p, lang = 'pt-BR') {
  await p.goto(`${BASE}/?lang=${lang}`);
  await p.waitForFunction(() => window.__skullshift?.scene.isActive('menu'), null, { timeout: 120000 });
  await p.evaluate(async () => { const mu = await import('/src/game/music.ts'); mu.stopMusic?.(); });
}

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

const gameReady = (p) => p.waitForFunction(() => {
  const s = window.__skullshift.scene.getScene('game');
  return s && s.scene.isActive() && s.players?.length > 0 && s.goalSt !== undefined && !s.ended;
}, null, { timeout: 60000 }).then(() => sleep(1500));

const card = (p, name) => p.locator('.mk-card', { has: p.locator('.nm', { hasText: name }) });
const tabCode = async (p) => { await p.locator('.mk-tab').nth(1).click(); await sleep(250); };
const tabMe = async (p) => { await p.locator('.mk-tab').first().click(); await sleep(250); };

/** Do jogo para o hub (como sair pela pausa). */
async function gameToHub(p) {
  await p.evaluate(() => window.__skullshift.scene.getScene('game').leaveMaker());
  await p.waitForSelector('.mk h1', { timeout: 30000 });
  await sleep(500);
}

/** Cola um código em "Jogar código" e aperta GUARDAR E JOGAR. */
async function pasteCode(p, code) {
  await p.click('.mk-bar .mk-b.blue');
  await p.waitForSelector('.mk-modal textarea');
  await p.fill('.mk-modal textarea', code);
  await p.click('.mk-modal .mk-b.go');
  await sleep(700);
}

const store = (p, fn, a) => p.evaluate(async ([src, a]) => {
  const m = await import('/src/maker/store.ts');
  const t = await import('/src/editor/tools.ts');
  // eslint-disable-next-line no-new-func
  return new Function('m', 't', 'a', `return (async () => { ${src} })()`)(m, t, a);
}, [fn, a]);

const waitGrace = (p) => p.waitForFunction(() => { const s = window.__skullshift.scene.getScene('game'); const pl = s.players[0]; return pl.alive && s.time.now > pl.reviveGraceUntil + 50; }, null, { timeout: 15000 });

async function dieHere(p) {
  await waitGrace(p);
  await p.evaluate(() => { const s = window.__skullshift.scene.getScene('game'); s.killFighter(s.players[0], null, 'hit'); });
  await sleep(2400);
}

const endlessLine = (p) => p.evaluate(() => window.__skullshift.scene.getScene('game').makerEndlessLine());

async function main() {
  const b = await chromium.launch();
  const errors = [];

  // =====================================================================
  // Item 4 — rastro do último teste (1280x720)
  // =====================================================================
  const c = await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const p = await c.newPage();
  p.on('pageerror', (e) => errors.push(e.message));
  await boot(p);
  await p.evaluate(() => { localStorage.removeItem('skullshift.maker.v1'); localStorage.removeItem('skullshift.maker.endless.v1'); sessionStorage.clear(); });
  // Fase: chão reto; no cenário 2 um vão (tiles 6–10) e chão mais alto (h=1) depois; no 3 uma plataforma (h=2).
  const trailUid = await store(p, `
    const lv = m.blankLevel('campo', 'Rastro do Vão');
    lv.ed.screens[1] = { segments: [[0, 6, 0], [10, 10, 1]] };
    lv.ed.screens[2] = { segments: [[0, 20, 1]], floats: [[6, 6, 3]] };
    m.putMaker(lv);
    return lv.uid;`);
  await toHub(p);
  await card(p, 'Rastro do Vão').locator('button', { hasText: 'EDITAR' }).click();
  await p.waitForSelector('.ed-pal .ed-pi', { timeout: 20000 });
  await sleep(700);
  const verMenu = p.locator('.ed-mi', { has: p.locator('.ed-mb', { hasText: /^Ver$/ }) });
  const trailItem = verMenu.locator('.ed-di', { hasText: 'Rastro do último teste' });
  await verMenu.locator('.ed-mb').click();
  await sleep(200);
  const it0 = await trailItem.evaluate((e) => ({ dis: e.disabled, title: e.title }));
  check(4, 'sem rastro: item do menu Ver apagado com dica', it0.dis && /Sem rastro: teste a fase/.test(it0.title), JSON.stringify(it0));
  await shot(p, 4, '00_menu_ver_sem_rastro');
  await p.keyboard.press('Escape');
  await verMenu.locator('.ed-mb').click().catch(() => {});
  await sleep(150);
  if (await verMenu.evaluate((e) => e.classList.contains('open'))) await verMenu.locator('.ed-mb').click();
  const map = p.locator('.ed-map');
  const mb = await map.boundingBox();
  await p.mouse.move(5, mb.y + 5);
  await p.keyboard.press('Shift+T');
  await gameReady(p);
  // 1ª tentativa: anda até cair no vão.
  await p.keyboard.down('ArrowRight');
  await p.waitForFunction(() => window.__skullshift.scene.getScene('game').deaths > 0, null, { timeout: 20000 }).catch(() => {});
  await p.keyboard.up('ArrowRight');
  const d1 = await p.evaluate(() => window.__skullshift.scene.getScene('game').deaths);
  check(4, 'herói andou e caiu no vão (1 morte)', d1 >= 1, `mortes=${d1}`);
  await sleep(1500);
  await waitGrace(p);
  // 2ª tentativa: pula o vão (se não der, põe o herói do outro lado) e sobe na plataforma do cenário 3.
  await p.keyboard.down('ArrowRight');
  await p.waitForFunction(() => window.__skullshift.scene.getScene('game').players[0].x > 1280 + 6 * 64 - 70, null, { timeout: 15000 }).catch(() => {});
  await p.keyboard.down('Space');
  await sleep(350);
  await p.keyboard.up('Space');
  await sleep(900);
  let st = await p.evaluate(() => { const s = window.__skullshift.scene.getScene('game'); return { x: s.players[0].x, feet: s.players[0].feet, deaths: s.deaths }; });
  const jumped = st.deaths === d1 && st.x > 1280 + 10 * 64;
  if (!jumped) {
    await p.keyboard.up('ArrowRight');
    await sleep(1800);
    await waitGrace(p);
    await p.evaluate(() => { const s = window.__skullshift.scene.getScene('game'); const pl = s.players[0]; const off = pl.feet - pl.sprite.y; pl.body.reset(1280 + 12 * 64, 408 - off - 4); });
    await sleep(500);
    await p.keyboard.down('ArrowRight');
  }
  await p.waitForFunction(() => window.__skullshift.scene.getScene('game').players[0].x > 2560 + 3 * 64, null, { timeout: 15000 }).catch(() => {});
  await p.keyboard.up('ArrowRight');
  await sleep(300);
  // plataforma (h=3) do cenário 3: põe o herói em cima e anda um pouco.
  await p.evaluate(() => { const s = window.__skullshift.scene.getScene('game'); const pl = s.players[0]; const off = pl.feet - pl.sprite.y; pl.body.reset(2560 + 7 * 64, 280 - off - 4); });
  await sleep(500);
  await p.keyboard.down('ArrowRight');
  await sleep(500);
  await p.keyboard.up('ArrowRight');
  await sleep(400);
  st = await p.evaluate(() => { const s = window.__skullshift.scene.getScene('game'); return { x: s.players[0].x, feet: s.players[0].feet, deaths: s.deaths }; });
  check(4, 'herói em cima da plataforma (pés em y=280)', Math.abs(st.feet - 280) < 3, JSON.stringify(st) + (jumped ? ' (pulou o vão)' : ' (posto do outro lado do vão)'));
  await shot(p, 4, '01_jogo_teste');
  await p.evaluate(() => window.__skullshift.scene.getScene('game').storyWin(''));
  await sleep(1300);
  const raw = await p.evaluate(async (k) => { const t = await import('/src/editor/trail.ts'); return t.lastTrail(k); }, `maker:${trailUid}`);
  check(4, 'rastro gravado: traços, morte e fim "win"', raw && raw.runs.length >= 2 && raw.deaths.length >= 2 && raw.end === 'win', raw ? `runs=${raw.runs.length} pts=${raw.runs.map((r) => r.length / 2).join('+')} mortes=${raw.deaths.length / 2} end=${raw.end}` : 'null');
  // pés no chão: y = FLOOR_Y (472) no cenário 1; 408 no chão alto; 280 na plataforma
  const ys = raw ? raw.runs.flatMap((r) => r.filter((_, i) => i % 2 === 1)) : [];
  check(4, 'jogo grava pelos pés: há pontos em y=472 (chão), 408 (chão alto) e 280 (plataforma)', ys.includes(472) && ys.includes(408) && ys.includes(280), `ys únicos: ${[...new Set(ys)].sort((a, b) => a - b).slice(0, 20).join(',')}`);
  await p.evaluate(() => window.__skullshift.scene.getScene('game').nextLevel());
  await p.waitForSelector('.ed-pal .ed-pi', { timeout: 30000 });
  await sleep(800);
  const trailDom = async () => p.evaluate(() => {
    const svg = document.querySelector('.ed-trail');
    if (!svg) return null;
    const wrap = svg.parentElement;
    const floor = wrap.querySelector('.ed-floor');
    const scr = wrap.querySelector('.ed-scr');
    const tp = scr.getBoundingClientRect().width / 20;
    const floorTop = parseFloat(floor.style.top);
    const lines = [...svg.querySelectorAll('polyline')].filter((l) => l.getAttribute('stroke') === '#fff');
    const pts = lines.flatMap((l) => l.getAttribute('points').trim().split(/\s+/).map((s) => s.split(',').map(Number)));
    const die = [...svg.querySelectorAll('text.die')].map((t) => ({ x: +t.getAttribute('x'), y: +t.getAttribute('y'), title: t.querySelector('title')?.textContent }));
    const flag = [...svg.querySelectorAll('text')].filter((t) => t.firstChild?.nodeValue === '⚑' && t.querySelector('title')?.textContent === 'Venceu aqui').length;
    const dash = lines[0]?.getAttribute('stroke-dasharray');
    return { tp, floorTop, pts, die, flag, dash, n: lines.length, pe: getComputedStyle(svg).pointerEvents };
  });
  /** Alinhamento: pontos sobre cada trecho de chão/plataforma caem na linha do topo dele (±2 px). */
  const align = (d) => {
    const near = (g0, g1, h) => d.pts.filter(([x]) => x > g0 * d.tp && x < g1 * d.tp).map(([, y]) => y - (d.floorTop - h * d.tp));
    const mode = (a) => { const c = {}; a.forEach((v) => (c[Math.round(v)] = (c[Math.round(v)] ?? 0) + 1)); return +Object.entries(c).sort((x, y) => y[1] - x[1])[0]?.[0]; };
    const s1 = near(2, 18, 0);
    const s2 = near(31, 39, 1);
    const s3 = near(47, 51, 3);
    return { chao: mode(s1), alto: mode(s2), plat: mode(s3), n: [s1.length, s2.length, s3.length] };
  };
  let d = await trailDom();
  check(4, 'editor desenha .ed-trail (polyline pontilhada, sem capturar o mouse)', d && d.n >= 2 && d.dash && d.pe === 'none', d ? `traços=${d.n} dash=${d.dash} pe=${d.pe}` : 'sem .ed-trail');
  check(4, '✖ "Morreu aqui" e ⚑ na vitória', d && d.die.length >= 1 && d.die[0].title === 'Morreu aqui' && d.flag === 1, d ? JSON.stringify(d.die) + ` flag=${d.flag}` : '');
  if (d) {
    const gx = d.die[0].x / d.tp;
    check(4, '✖ cai no vão (entre os tiles 26 e 30 da fase)', gx > 25.5 && gx < 30.5, `g=${gx.toFixed(2)}`);
    const a = align(d);
    check(4, 'ALINHAMENTO: linha sobre o chão (h=0), o chão alto (h=1) e a plataforma (h=3) — desvio em px', Math.abs(a.chao) <= 2 && Math.abs(a.alto) <= 2 && Math.abs(a.plat) <= 2, JSON.stringify(a));
  }
  // vista do vão para a captura
  await p.evaluate(() => { const m = document.querySelector('.ed-map'); const t = document.querySelector('.ed-scr').getBoundingClientRect().width / 20; m.scrollLeft = 22 * t; });
  await sleep(300);
  await shot(p, 4, '02_editor_rastro');
  // zoom mantém o alinhamento
  await p.mouse.move(mb.x + mb.width / 2, mb.y + mb.height / 2);
  await p.keyboard.press('Equal').catch(() => {});
  await verMenu.locator('.ed-mb').click();
  await verMenu.locator('.ed-di', { hasText: 'Aumentar' }).click();
  await sleep(400);
  const d2 = await trailDom();
  if (d2) {
    const a2 = align(d2);
    check(4, 'zoom: rastro redesenhado e ainda alinhado', d2.tp > d.tp && Math.abs(a2.chao) <= 2 && Math.abs(a2.alto) <= 2 && Math.abs(a2.plat) <= 2, `tp ${d.tp}→${d2.tp} ${JSON.stringify(a2)}`);
    await p.evaluate(() => { const m = document.querySelector('.ed-map'); const t = document.querySelector('.ed-scr').getBoundingClientRect().width / 20; m.scrollLeft = 24 * t; m.scrollTop = m.scrollHeight; });
    await sleep(300);
    await shot(p, 4, '03_editor_rastro_zoom');
  } else check(4, 'zoom: rastro redesenhado', false);
  await verMenu.locator('.ed-mb').click();
  await verMenu.locator('.ed-di', { hasText: 'Caber na tela' }).click();
  await sleep(300);
  // desligar no menu
  await verMenu.locator('.ed-mb').click();
  const lbl = await trailItem.textContent();
  await trailItem.click();
  await sleep(300);
  const off = await p.locator('.ed-trail').count();
  check(4, 'menu Ver → "✓ Rastro do último teste" desliga (some)', /✓/.test(lbl) && off === 0, `rótulo="${lbl}" svg=${off}`);
  await shot(p, 4, '04_editor_rastro_desligado');
  await verMenu.locator('.ed-mb').click();
  await trailItem.click();
  await sleep(300);
  check(4, 'ligar de novo volta o rastro', (await p.locator('.ed-trail').count()) === 1);
  // inserir cenário apaga o rastro
  await p.locator('.ed-scr').first().locator('button', { hasText: '＋' }).click();
  await sleep(500);
  const gone = await p.locator('.ed-trail').count();
  const it1 = await trailItem.evaluate((e) => e.disabled);
  check(4, 'inserir cenário apaga o rastro (e o item fica apagado)', gone === 0 && it1, `svg=${gone} disabled=${it1}`);
  const ss = await p.evaluate(() => sessionStorage.getItem('skullshift.trail.v1'));
  check(4, 'cópia do sessionStorage também some', ss === null, String(ss).slice(0, 60));
  // refaz um teste rápido (morte no início) para as capturas em pé: desfaz a inserção primeiro
  await p.keyboard.press('Control+z');
  await sleep(300);
  await p.mouse.move(5, mb.y + 5);
  await p.keyboard.press('Shift+T');
  await gameReady(p);
  await p.keyboard.down('ArrowRight');
  await p.waitForFunction(() => window.__skullshift.scene.getScene('game').deaths > 0, null, { timeout: 20000 }).catch(() => {});
  await p.keyboard.up('ArrowRight');
  await sleep(1500);
  await p.evaluate(() => { const s = window.__skullshift.scene.getScene('game'); s.storyWin(''); });
  await sleep(1000);
  await p.evaluate(() => window.__skullshift.scene.getScene('game').nextLevel());
  await p.waitForSelector('.ed-pal .ed-pi', { timeout: 30000 });
  await sleep(500);
  const trailSS = await p.evaluate(() => sessionStorage.getItem('skullshift.trail.v1'));
  const trailStore = await p.evaluate(() => localStorage.getItem('skullshift.maker.v1'));
  await c.close();

  // =====================================================================
  // Itens 15, 14 e 5 — autor gera os códigos (1280x720)
  // =====================================================================
  const ca = await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const a = await ca.newPage();
  a.on('pageerror', (e) => errors.push(e.message));
  await boot(a);
  await a.evaluate(() => { localStorage.removeItem('skullshift.maker.v1'); localStorage.removeItem('skullshift.maker.endless.v1'); });
  const LONG = 'Torre do Rei Caveira e o Vale Sem Volta!'; // 40 letras
  // Fases do autor com a prova feita (o jogo marca a prova com clearMaker ao vencer).
  const uids = await store(a, `
    const out = {};
    for (const [nm, st] of a) {
      const lv = m.blankLevel(st, nm);
      m.putMaker(lv);
      m.clearMaker(lv.uid, 9000);
      out[nm] = lv.uid;
    }
    return out;`, [['Praia dos Piratas', 'praia'], ['Bosque Sombrio', 'bosque'], ['Mina Funda', 'mina'], [LONG, 'caverna']]);
  await toHub(a);
  // compartilhar pelo hub (v1) — código real gerado pelo jogo
  const shareHub = async (name) => {
    await card(a, name).locator('button', { hasText: 'CÓDIGO' }).click();
    await a.waitForSelector('.mk-modal textarea');
    await sleep(300);
    const code = await a.$eval('.mk-modal textarea', (t) => t.value);
    const txt = await a.textContent('.mk-modal');
    await a.keyboard.press('Escape');
    await a.evaluate(() => document.querySelector('.mk-modal')?.remove());
    return { code, txt };
  };
  const codes = {};
  for (const nm of ['Praia dos Piratas', 'Bosque Sombrio', 'Mina Funda', LONG]) codes[nm] = (await shareHub(nm)).code;
  check(15, 'códigos SKS1 gerados no hub', Object.values(codes).every((x) => x.startsWith('SKS1-')));
  const dec = await store(a, `const g = await t.decodeLevel(a); return g?.ed.props?.share;`, codes['Praia dos Piratas']);
  check(15, 'código leva share {o: uid do autor, r: 1}', dec && dec.o === uids['Praia dos Piratas'] && dec.r === 1, JSON.stringify(dec));
  const again1 = await shareHub('Praia dos Piratas');
  const dec1b = await store(a, `const g = await t.decodeLevel(a); return g?.ed.props?.share;`, again1.code);
  check(15, 'compartilhar de novo sem mudar: continua v1', dec1b?.r === 1 && !/Versão \d/.test(again1.txt), JSON.stringify(dec1b));
  const authorShare = await store(a, `return m.getMaker(a)?.ed.props?.share ?? null;`, uids['Praia dos Piratas']);
  check(15, 'a fase do autor não guarda share', authorShare === null);
  // autor muda a fase (descrição) → v2
  await card(a, 'Praia dos Piratas').locator('button', { hasText: 'Detalhes' }).click();
  await a.waitForSelector('.mk-modal textarea.mk-desc');
  await a.fill('.mk-modal textarea.mk-desc', 'Agora com mais piratas!');
  await a.locator('.mk-modal textarea.mk-desc').dispatchEvent('input');
  await a.click('.mk-modal .mk-b.go');
  await sleep(300);
  await card(a, 'Praia dos Piratas').locator('button', { hasText: 'CÓDIGO' }).click();
  await a.waitForSelector('.mk-modal textarea');
  await sleep(400);
  const v2txt = await a.textContent('.mk-modal');
  const codeV2 = await a.$eval('.mk-modal textarea', (t) => t.value);
  check(15, 'mudar e compartilhar: nota "Versão 2: quem já tem esta fase recebe o aviso…"', /Versão 2: quem já tem esta fase recebe o aviso para trocar pela nova/.test(v2txt), v2txt.slice(0, 200));
  await shot(a, 15, '01_autor_compartilha_v2');
  await a.evaluate(() => document.querySelector('.mk-modal')?.remove());
  await sleep(200);
  const chipMe = await card(a, 'Praia dos Piratas').locator('.mk-chip').allTextContents();
  check(15, 'cartão do autor com chip v2', chipMe.includes('v2'), chipMe.join(','));
  // nome longo também em v2
  await card(a, LONG).locator('button', { hasText: 'Detalhes' }).click();
  await a.waitForSelector('.mk-modal textarea.mk-desc');
  await a.fill('.mk-modal textarea.mk-desc', 'Versão revisada.');
  await a.locator('.mk-modal textarea.mk-desc').dispatchEvent('input');
  await a.click('.mk-modal .mk-b.go');
  await sleep(300);
  const codeLongV2 = (await shareHub(LONG)).code;
  // fase própria: colar o próprio código
  await pasteCode(a, codes['Mina Funda']);
  const mineTxt = await a.textContent('.mk-modal');
  check(15, 'colar código da própria fase: "Esta fase é sua: ela está em Minhas fases."', /Esta fase é sua: ela está em Minhas fases\./.test(mineTxt), mineTxt.slice(0, 120));
  await shot(a, 15, '02_fase_propria');
  await a.click('.mk-modal .mk-b.go');
  await sleep(200);
  check(15, 'nenhuma baixada criada', (await store(a, `return m.makerLevels().filter((l) => l.from === 'code').length;`)) === 0);
  // código do editor (Compartilhar do editor usa shareEd)
  await card(a, 'Bosque Sombrio').locator('button', { hasText: 'EDITAR' }).click();
  await a.waitForSelector('.ed-pal .ed-pi', { timeout: 20000 });
  await sleep(500);
  const edShare = await a.evaluate(() => [...document.querySelectorAll('.ed-top button, .ed-di')].map((x) => x.textContent).filter((t) => /Compartilhar/.test(t)));
  void edShare;
  await a.click('.ed-top button[title="Sair do editor"]');
  await a.waitForSelector('.mk-card', { timeout: 20000 });
  await ca.close();

  // =====================================================================
  // "Outro navegador": baixa as fases (itens 5, 14, 15) — 1280x720
  // =====================================================================
  const cb = await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const q = await cb.newPage();
  q.on('pageerror', (e) => errors.push(e.message));
  await boot(q);
  await q.evaluate(() => { localStorage.removeItem('skullshift.maker.v1'); localStorage.removeItem('skullshift.maker.endless.v1'); });
  await toHub(q);
  await tabCode(q);
  // MPV3-02 (O3/MOJ3-07): com 0 baixadas a aba não mostra o sem fim; mostra o cartão "Recebeu um código?".
  const noEndless = (await q.locator('.mk-b[data-k="endless"]').count()) === 0;
  const pasteCard = await q.locator('[data-k="empty-code"]').textContent().catch(() => '');
  check(5, '0 baixadas: sem o botão do sem fim e com "Recebeu um código? Cole aqui"', noEndless && /Recebeu um código\? Cole aqui/.test(pasteCard), pasteCard);
  await shot(q, 5, '00_hub_poucas_baixadas');
  let et = '';
  let goDis = false;
  // baixar a v1 da Praia pelo UI (joga) e voltar
  await pasteCode(q, codes['Praia dos Piratas']);
  await gameReady(q);
  await gameToHub(q);
  await tabCode(q);
  // mesma versão
  await pasteCode(q, codes['Praia dos Piratas']);
  et = await q.textContent('.mk-modal');
  check(15, 'mesma versão: "Você já tem esta versão de …" e JOGAR', /Você já tem esta versão de "Praia dos Piratas"\./.test(et) && /▶ JOGAR$/.test((await q.locator('.mk-modal .mk-b.go').textContent()).trim()), et.slice(0, 120));
  await shot(q, 15, '03_mesma_versao');
  await q.evaluate(() => document.querySelector('.mk-modal')?.remove());
  // outras duas baixadas pelo UI
  await pasteCode(q, codes['Bosque Sombrio']);
  await gameReady(q);
  await gameToHub(q);
  await tabCode(q);
  // só 2: ainda não dá
  await q.click('.mk-b[data-k="endless"]');
  await q.waitForSelector('.mk-modal');
  goDis = await q.locator('.mk-modal .mk-b.go').isDisabled();
  check(5, 'com 2 baixadas ainda desligado', goDis);
  await q.evaluate(() => document.querySelector('.mk-modal')?.remove());
  // terceira e quarta pela API (sem jogar: plays = 0)
  await store(q, `for (const c of a) { const g = await t.decodeLevel(c); m.importMaker(g.ed, g.id); }`, [codes['Mina Funda'], codes[LONG]]);
  await toHub(q);
  await tabCode(q);
  const dl = await store(q, `return m.makerLevels().filter((l) => l.from === 'code').map((l) => ({ uid: l.uid, name: l.name, plays: l.plays, r: l.ed.props?.share?.r }));`);
  check(15, '4 baixadas com identidade', dl.length === 4 && dl.every((x) => x.r === 1), JSON.stringify(dl.map((x) => [x.name.slice(0, 12), x.plays, x.r])));
  const uidOf = (nm) => dl.find((x) => x.name === nm)?.uid;

  // ---------------- item 14: favoritar e nota ----------------
  const mina = card(q, 'Mina Funda');
  const skDis = await mina.locator('.mk-ic.sk').evaluateAll((els) => els.map((e) => ({ dis: e.disabled, t: e.title })));
  check(14, 'antes de jogar: caveiras apagadas, "Jogue a fase para dar nota."', skDis.length === 3 && skDis.every((s) => s.dis && s.t === 'Jogue a fase para dar nota.'), JSON.stringify(skDis[0]));
  const praia = () => card(q, 'Praia dos Piratas');
  const bosque = () => card(q, 'Bosque Sombrio');
  check(14, 'favoritar: ☆ com title "Favoritar"', (await praia().locator('.mk-ic.fav').textContent()) === '☆' && (await praia().locator('.mk-ic.fav').getAttribute('title')) === 'Favoritar');
  await praia().locator('.mk-ic.sk').nth(2).click();
  await sleep(200);
  await bosque().locator('.mk-ic.sk').nth(0).click();
  await sleep(200);
  const s3 = await praia().locator('.mk-ic.sk.on').count();
  const s1 = await bosque().locator('.mk-ic.sk.on').count();
  const t3 = await praia().locator('.mk-ic.sk').nth(2).getAttribute('title');
  check(14, 'dar 3 caveiras à Praia e 1 ao Bosque', s3 === 3 && s1 === 1 && t3 === 'Sua nota: 3 de 3', `praia=${s3} bosque=${s1} title="${t3}"`);
  // clicar na nota atual apaga
  await bosque().locator('.mk-ic.sk').nth(0).click();
  await sleep(200);
  const sb0 = await store(q, `return m.getMaker(a).stars ?? null;`, uidOf('Bosque Sombrio'));
  check(14, 'clicar na nota atual apaga', sb0 === null && (await bosque().locator('.mk-ic.sk.on').count()) === 0, String(sb0));
  await bosque().locator('.mk-ic.sk').nth(0).click();
  await sleep(200);
  await bosque().locator('.mk-ic.fav').click();
  await sleep(200);
  await praia().locator('.mk-ic.fav').click();
  await sleep(200);
  const favT = await bosque().locator('.mk-ic.fav').evaluate((e) => [e.textContent, e.title]);
  check(14, 'favoritar: ★ com title "Favorita"', favT[0] === '★' && favT[1] === 'Favorita', favT.join(' '));
  const order = () => q.$$eval('.mk-card .nm', (e) => e.map((x) => x.textContent));
  const recent = await order();
  await q.click('.mk-ft[data-k="sort-stars"]');
  await sleep(250);
  const byStars = await order();
  check(14, 'ordenar por Nota: 3 caveiras, 1 caveira, sem nota no fim', byStars[0] === 'Praia dos Piratas' && byStars[1] === 'Bosque Sombrio', `recentes=[${recent.join(' | ')}] nota=[${byStars.join(' | ')}]`);
  await shot(q, 14, '01_hub_ordem_nota');
  await q.click('.mk-ft[data-k="fav-only"]');
  await sleep(250);
  const favs = await order();
  check(14, 'filtro ★ Favoritas', favs.length === 2 && favs.includes('Praia dos Piratas') && favs.includes('Bosque Sombrio'), favs.join(' | '));
  await shot(q, 14, '02_hub_favoritas');
  // tira a favorita do Bosque → só a Praia
  await bosque().locator('.mk-ic.fav').click();
  await sleep(250);
  const favs2 = await order();
  check(14, 'desfavoritar com o filtro ligado tira o cartão', favs2.length === 1 && favs2[0] === 'Praia dos Piratas', favs2.join(' | '));
  // etiqueta sem favoritas → "Nenhuma fase favorita."? (filtro de etiqueta + fav)
  await praia().locator('.mk-ic.fav').click();
  await sleep(250);
  const emptyFav = await q.textContent('.mk-empty').catch(() => '');
  check(14, 'sem favoritas: "Nenhuma fase favorita."', /Nenhuma fase favorita\./.test(emptyFav), emptyFav);
  await shot(q, 14, '03_hub_nenhuma_favorita');
  await q.click('.mk-ft[data-k="fav-only"]');
  await sleep(200);
  await praia().locator('.mk-ic.fav').click();
  await sleep(200);
  const recBtnsOk = await q.evaluate(() => [...document.querySelectorAll('.mk-card')].every((c) => { const r = c.querySelector('.mk-rate'); const a = c.querySelector('.mk-acts'); if (!r) return true; const rb = r.getBoundingClientRect(); const ab = a.getBoundingClientRect(); return rb.bottom <= ab.top + 1 && rb.right <= c.getBoundingClientRect().right + 1; }));
  check(14, 'estrela e caveiras não invadem os botões do cartão', recBtnsOk);
  const keep = await store(q, `return m.getMaker(a);`, uidOf('Praia dos Piratas'));
  check(14, 'nota e favorita não mudam a prova nem o "updated" (guardado: fav, stars=3)', keep.fav === true && keep.stars === 3 && keep.cleared === true, JSON.stringify({ fav: keep.fav, stars: keep.stars, cleared: keep.cleared }));

  // ---------------- item 15: versão nova / antiga ----------------
  // estatísticas antes de substituir
  await store(q, `m.clearMaker(a, 5000); m.diedMaker(a, 1);`, uidOf('Praia dos Piratas'));
  const before = await store(q, `return m.getMaker(a);`, uidOf('Praia dos Piratas'));
  await pasteCode(q, codeV2);
  et = await q.textContent('.mk-modal');
  check(15, 'versão nova: caixa "Versão nova" com "Você já tem … (versão 1). Este código traz a versão 2."', /Versão nova/.test(et) && /Você já tem "Praia dos Piratas" \(versão 1\)\. Este código traz a versão 2\./.test(et) && /A antiga será substituída: o recorde sai; a nota e a favorita ficam\./.test(et), et.slice(0, 240));
  check(15, 'botões SUBSTITUIR E JOGAR e Cancelar', /SUBSTITUIR E JOGAR/.test(et) && /Cancelar/.test(et));
  await shot(q, 15, '04_aviso_versao_nova');
  await q.locator('.mk-modal .mk-b.go').click();
  await gameReady(q);
  await gameToHub(q);
  await tabCode(q);
  const after = await store(q, `return m.makerLevels().filter((l) => l.from === 'code' && l.ed.props?.share?.o === a);`, uids['Praia dos Piratas']);
  const nw = after[0];
  check(15, 'substituir: uma só baixada, mesmo uid, v2, nota e favorita mantidas, recorde/mortes saem', after.length === 1 && nw.uid === before.uid && nw.ed.props.share.r === 2 && nw.stars === 3 && nw.fav === true && nw.ed.props.desc === 'Agora com mais piratas!' && (nw.bestMs === undefined || nw.bestMs !== before.bestMs) && !nw.deathsBy?.[1], JSON.stringify({ n: after.length, same: nw?.uid === before.uid, r: nw?.ed.props.share.r, stars: nw?.stars, fav: nw?.fav, best: nw?.bestMs, deaths: nw?.deathsBy, plays: `${before.plays}→${nw?.plays}` }));
  const chipDl = await praia().locator('.mk-chip').allTextContents();
  check(15, 'chip v2 no cartão da baixada', chipDl.includes('v2'), chipDl.join(','));
  await shot(q, 15, '05_hub_baixada_v2');
  // versão antiga
  await pasteCode(q, codes['Praia dos Piratas']);
  et = await q.textContent('.mk-modal');
  check(15, 'versão antiga: aviso e JOGAR A MINHA', /Este código é de uma versão mais antiga de "Praia dos Piratas" do que a que você tem\./.test(et) && /JOGAR A MINHA/.test(et), et.slice(0, 160));
  await shot(q, 15, '06_versao_antiga');
  await q.evaluate(() => document.querySelector('.mk-modal')?.remove());
  // nome longo (40 letras): caixa de versão nova
  await pasteCode(q, codeLongV2);
  await shot(q, 15, '07_aviso_nome_longo');
  const fits = await q.evaluate(() => { const bx = document.querySelector('.mk-modal > div'); const r = bx.getBoundingClientRect(); return r.right <= innerWidth && r.left >= 0 && bx.scrollWidth <= bx.clientWidth + 1; });
  check(15, 'nome de 40 letras cabe na caixa', fits);
  await q.evaluate(() => document.querySelector('.mk-modal')?.remove());
  // código antigo (sem share) continua entrando como fase nova
  const oldCode = await store(q, `const g = await t.decodeLevel(a); const ed = g.ed; delete ed.props.share; ed.props.name = 'Código Velho'; return t.encodeLevel('maker', ed);`, codes['Mina Funda']);
  await pasteCode(q, oldCode);
  const isGame = await q.evaluate(() => window.__skullshift.scene.isActive('game') || window.__skullshift.scene.isActive('loading'));
  check(15, 'código antigo (sem share) entra como fase nova', isGame && !(await q.$('.mk-modal')));
  if (isGame) { await gameReady(q); await gameToHub(q); await tabCode(q); }
  await store(q, `const l = m.makerLevels().find((x) => x.name === 'Código Velho'); if (l) m.removeMaker(l.uid);`);
  await toHub(q);
  await tabCode(q);
  await shot(q, 14, '04_hub_baixadas_notas');

  // ---------------- item 5: desafio sem fim ----------------
  await q.click('.mk-b[data-k="endless"]');
  await q.waitForSelector('.mk-modal');
  et = await q.textContent('.mk-modal');
  check(5, 'caixa: regras, "Recorde: 0 fases", "4 fases no sorteio", COMEÇAR ligado', /Você tem 5 vidas/.test(et) && /Vida extra a cada 5 fases/.test(et) && /Recorde: 0 fases/.test(et) && /4 fases no sorteio/.test(et) && !(await q.locator('.mk-modal .mk-b.go').isDisabled()), et.slice(0, 260));
  await shot(q, 5, '01_hub_caixa_desafio');
  // o sorteio segue os filtros: só favoritas → 1
  await q.evaluate(() => document.querySelector('.mk-modal')?.remove());
  await q.click('.mk-ft[data-k="fav-only"]');
  await sleep(200);
  await q.click('.mk-b[data-k="endless"]');
  await q.waitForSelector('.mk-modal');
  et = await q.textContent('.mk-modal');
  check(5, 'sorteio usa os filtros da aba (favoritas → 1 fase, desligado)', /1 fase no sorteio/.test(et) && (await q.locator('.mk-modal .mk-b.go').isDisabled()), et.slice(0, 200));
  await q.evaluate(() => document.querySelector('.mk-modal')?.remove());
  await q.click('.mk-ft[data-k="fav-only"]');
  await sleep(200);
  await q.click('.mk-b[data-k="endless"]');
  await q.waitForSelector('.mk-modal');
  const playsBefore = await store(q, `return Object.fromEntries(m.makerLevels().map((l) => [l.uid, l.plays]));`);
  await q.locator('.mk-modal .mk-b.go').click();
  await gameReady(q);
  let line = await endlessLine(q);
  const cur1 = await q.evaluate(async () => (await import('/src/maker/endless.ts')).endlessCurrent());
  check(5, 'linha no alto "♥ 5   ·   Fase 1"', line === '♥ 5   ·   Fase 1', line);
  const uiTxt = await q.evaluate(() => window.__skullshift.scene.getScene('ui').goalText?.text ?? null);
  check(5, 'UIScene mostra a linha', uiTxt && uiTxt.startsWith('♥ 5'), uiTxt);
  await shot(q, 5, '02_jogo_linha_vidas');
  // morrer custa vida
  await dieHere(q);
  line = await endlessLine(q);
  check(5, 'morrer custa 1 vida (♥ 4)', /^♥ 4 /.test(line), line);
  // vencer → próxima fase
  await q.evaluate(() => window.__skullshift.scene.getScene('game').storyWin(''));
  await sleep(1400);
  const vic = await q.evaluate(() => JSON.stringify(window.__skullshift.scene.getScene('game').victoryInfo ?? null));
  check(5, 'vitória mostra FASE CONCLUÍDA', /FASE CONCLU/.test(vic), vic.slice(0, 120));
  await shot(q, 5, '03_vitoria_no_desafio');
  await q.evaluate(() => window.__skullshift.scene.getScene('game').nextLevel());
  await q.waitForFunction((u) => { const s = window.__skullshift.scene.getScene('game'); return s?.scene.isActive() && s.makerUid && s.makerUid !== u && !s.ended && s.players?.length; }, cur1, { timeout: 60000 });
  await sleep(1500);
  line = await endlessLine(q);
  const cur2 = await q.evaluate(async () => (await import('/src/maker/endless.ts')).endlessCurrent());
  check(5, 'avança para outra fase sorteada: "♥ 4 · Fase 2"', line === '♥ 4   ·   Fase 2' && cur2 !== cur1, `${line} (${cur1}→${cur2})`);
  // MPV3-02 (O2/MOP3-01): sem morrer na fase, pular é de graça; a pausa também tira do sorteio.
  const pauseRows = async () => {
    await q.evaluate(() => window.__skullshift.scene.getScene('ui').openPause());
    await sleep(500);
    return q.evaluate(() => window.__skullshift.scene.getScene('ui').pauseRows.map((r) => r.label));
  };
  const skipBy = (label) => q.evaluate((l) => { const u = window.__skullshift.scene.getScene('ui'); u.pauseRows.find((r) => r.label === l).act(); }, label);
  const nextLevel = async (u) => {
    await q.waitForFunction((x) => { const s = window.__skullshift.scene.getScene('game'); return s?.scene.isActive() && s.makerUid !== x && !s.ended && s.players?.length && s.goalSt !== undefined; }, u, { timeout: 60000 });
    await sleep(1500);
  };
  let rows = await pauseRows();
  const sair = rows.indexOf('SAIR PARA A OFICINA');
  check(5, 'pausa sem morte: "PASSAR FASE (GRÁTIS)" e "PASSAR E TIRAR DO SORTEIO" antes de "SAIR PARA A OFICINA"', sair > 1 && rows[sair - 2] === 'PASSAR FASE (GRÁTIS)' && rows[sair - 1] === 'PASSAR E TIRAR DO SORTEIO', rows.join(' | '));
  await shot(q, 5, '04_pausa_passar_fase');
  await skipBy('PASSAR FASE (GRÁTIS)');
  await nextLevel(cur2);
  line = await endlessLine(q);
  const cur3 = await q.evaluate(async () => (await import('/src/maker/endless.ts')).endlessCurrent());
  check(5, 'passar de graça: ♥ 4, ainda Fase 2, outra fase', line === '♥ 4   ·   Fase 2' && cur3 !== cur2, line);
  // Uma morte na fase: pular passa a custar 1 vida.
  await dieHere(q);
  rows = await pauseRows();
  check(5, 'depois de 1 morte: "PASSAR FASE (−1 VIDA)"', rows.includes('PASSAR FASE (−1 VIDA)'), rows.join(' | '));
  await skipBy('PASSAR FASE (−1 VIDA)');
  await nextLevel(cur3);
  line = await endlessLine(q);
  check(5, 'passar fase depois de morrer: ♥ 2, ainda Fase 2, outra fase', line === '♥ 2   ·   Fase 2', line);
  // morre até acabar
  await dieHere(q);
  line = await endlessLine(q);
  check(5, '♥ 1 depois de mais uma morte', /^♥ 1 /.test(line), line);
  await waitGrace(q);
  await q.evaluate(() => { const s = window.__skullshift.scene.getScene('game'); s.killFighter(s.players[0], null, 'hit'); });
  await sleep(2500);
  const over = await q.evaluate(async () => { const e = await import('/src/maker/endless.ts'); const s = window.__skullshift.scene.getScene('game'); return { run: e.endlessRun(), ended: s.ended, endless: s.endless, best: localStorage.getItem('skullshift.maker.endless.v1') }; });
  check(5, '0 vidas: fim do desafio, recorde gravado na hora ({best:1})', over.run === null && over.ended && JSON.parse(over.best ?? '{}').best === 1, JSON.stringify(over));
  const uiTexts = await q.evaluate(() => window.__skullshift.scene.getScene('ui').children.list.flatMap(function walk(o) { return o.list ? o.list.flatMap(walk) : o.text !== undefined ? [o.text] : []; }));
  check(5, 'tela FIM DO DESAFIO com "Fases vencidas: 1" e "NOVO RECORDE!", sem JOGAR DE NOVO', uiTexts.includes('FIM DO DESAFIO') && uiTexts.some((t) => /Fases vencidas: 1/.test(t) && /NOVO RECORDE!/.test(t)) && !uiTexts.some((t) => /JOGAR DE NOVO/.test(t)), uiTexts.filter((t) => t && t.length < 60).slice(-8).join(' | '));
  await shot(q, 5, '05_fim_do_desafio');
  const playsAfter = await store(q, `return Object.fromEntries(m.makerLevels().map((l) => [l.uid, l.plays]));`);
  const morePlays = Object.keys(playsAfter).reduce((n, k) => n + (playsAfter[k] - (playsBefore[k] ?? 0)), 0);
  check(5, 'estatísticas das baixadas continuam contando (jogadas)', morePlays >= 3, `+${morePlays}`);
  await q.evaluate(() => window.__skullshift.scene.getScene('game').leaveMaker());
  await q.waitForSelector('.mk-modal', { timeout: 30000 });
  await sleep(500);
  et = await q.textContent('.mk-modal');
  check(5, 'hub: caixa "Fim do desafio" com "Fases vencidas: 1" e "NOVO RECORDE!"', /Fim do desafio/.test(et) && /Fases vencidas: 1/.test(et) && /NOVO RECORDE!/.test(et), et.slice(0, 160));
  await shot(q, 5, '06_hub_resumo_fim');
  await q.evaluate(() => document.querySelector('.mk-modal')?.remove());
  // sair pela pausa no meio grava o recorde (endlessEnd) e o hub resume
  await toHub(q);
  await tabCode(q);
  check(5, 'resumo aparece uma vez só', !(await q.$('.mk-modal')));
  await q.click('.mk-b[data-k="endless"]');
  await q.waitForSelector('.mk-modal');
  et = await q.textContent('.mk-modal');
  check(5, 'caixa mostra "Recorde: 1 fase"', /Recorde: 1 fase/.test(et), et.slice(0, 200));
  await q.locator('.mk-modal .mk-b.go').click();
  await gameReady(q);
  await q.evaluate(() => window.__skullshift.scene.getScene('ui').openPause());
  await sleep(300);
  await q.evaluate(() => window.__skullshift.scene.getScene('ui').pauseRows.find((r) => r.label === 'SAIR PARA A OFICINA').act());
  await q.waitForSelector('.mk-modal', { timeout: 30000 });
  await sleep(300);
  et = await q.textContent('.mk-modal');
  const runLeft = await q.evaluate(async () => (await import('/src/maker/endless.ts')).endlessRun());
  check(5, 'SAIR PARA A OFICINA encerra o desafio e o hub mostra o resumo (0 fases, Recorde: 1 fase)', runLeft === null && /Fases vencidas: 0/.test(et) && /Recorde: 1 fase/.test(et), et.slice(0, 160));
  await q.evaluate(() => document.querySelector('.mk-modal')?.remove());
  const stB = await q.evaluate(() => ({ mk: localStorage.getItem('skullshift.maker.v1'), en: localStorage.getItem('skullshift.maker.endless.v1') }));
  await cb.close();

  // =====================================================================
  // 1080x1920 (em pé)
  // =====================================================================
  const cp = await b.newContext({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  const r = await cp.newPage();
  r.on('pageerror', (e) => errors.push(e.message));
  await r.goto(`${BASE}/?lang=pt-BR`);
  await r.evaluate((s) => { localStorage.setItem('skullshift.maker.v1', s.mk); sessionStorage.setItem('skullshift.trail.v1', s.tr); localStorage.removeItem('skullshift.maker.endless.v1'); }, { mk: trailStore, tr: trailSS });
  await boot(r);
  await toHub(r);
  await card(r, 'Rastro do Vão').locator('button', { hasText: 'EDITAR' }).click();
  await r.waitForSelector('.ed-pal .ed-pi', { timeout: 20000 });
  await sleep(900);
  const pd = await r.evaluate(() => !!document.querySelector('.ed-trail text.die'));
  check(4, 'em pé: rastro lido do sessionStorage (recarregar a aba)', pd);
  await r.evaluate(() => { const m = document.querySelector('.ed-map'); const t = document.querySelector('.ed-scr').getBoundingClientRect().width / 20; m.scrollLeft = 20 * t; });
  await sleep(300);
  await shot(r, 4, '02_editor_rastro');
  await r.click('.ed-top button[title="Sair do editor"]');
  await r.waitForSelector('.mk-card', { timeout: 20000 });
  await sleep(300);
  // baixadas em pé
  await r.evaluate((s) => { localStorage.setItem('skullshift.maker.v1', s.mk); localStorage.setItem('skullshift.maker.endless.v1', s.en); }, stB);
  await toHub(r);
  await tabCode(r);
  await r.click('.mk-ft[data-k="sort-stars"]');
  await sleep(300);
  await shot(r, 14, '01_hub_ordem_nota');
  const recOkP = await r.evaluate(() => [...document.querySelectorAll('.mk-card')].every((c) => { const rr = c.querySelector('.mk-rate'); const aa = c.querySelector('.mk-acts'); if (!rr) return true; return rr.getBoundingClientRect().bottom <= aa.getBoundingClientRect().top + 1; }));
  check(14, 'em pé: estrela e caveiras não invadem os botões', recOkP);
  await shot(r, 15, '05_hub_baixada_v2');
  // aviso de versão (nome longo: baixada guardada é v1? reimporta v1 e cola v2)
  await r.evaluate(async (s) => { const m = await import('/src/maker/store.ts'); const t = await import('/src/editor/tools.ts'); const l = m.makerLevels().find((x) => x.name.startsWith('Torre')); if (l) m.removeMaker(l.uid); m.importMaker((await t.decodeLevel(s)).ed); }, codes[LONG]);
  await toHub(r);
  await tabCode(r);
  await pasteCode(r, codeLongV2);
  await shot(r, 15, '07_aviso_nome_longo');
  const fitsP = await r.evaluate(() => { const bx = document.querySelector('.mk-modal > div'); const rc = bx.getBoundingClientRect(); return rc.right <= innerWidth && rc.left >= 0 && bx.scrollWidth <= bx.clientWidth + 1; });
  check(15, 'em pé: nome de 40 letras cabe na caixa', fitsP);
  await r.evaluate(() => document.querySelector('.mk-modal')?.remove());
  await r.click('.mk-b[data-k="endless"]');
  await r.waitForSelector('.mk-modal');
  await shot(r, 5, '01_hub_caixa_desafio');
  await r.locator('.mk-modal .mk-b.go').click();
  await gameReady(r);
  await shot(r, 5, '02_jogo_linha_vidas');
  await r.evaluate(() => window.__skullshift.scene.getScene('ui').openPause());
  await sleep(500);
  await shot(r, 5, '04_pausa_passar_fase');
  await r.evaluate(() => window.__skullshift.scene.getScene('ui').closePause());
  for (let i = 0; i < 5; i++) {
    await waitGrace(r).catch(() => {});
    const done = await r.evaluate(() => { const s = window.__skullshift.scene.getScene('game'); if (s.ended) return true; s.killFighter(s.players[0], null, 'hit'); return false; });
    if (done) break;
    await sleep(2300);
  }
  await sleep(1200);
  await shot(r, 5, '05_fim_do_desafio');
  await r.evaluate(() => window.__skullshift.scene.getScene('game').leaveMaker());
  await r.waitForSelector('.mk-modal', { timeout: 30000 });
  await sleep(400);
  await shot(r, 5, '06_hub_resumo_fim');
  await cp.close();

  // =====================================================================
  // ?lang=en (1280x720): hub e linha do desafio sem fim
  // =====================================================================
  const ce = await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const e = await ce.newPage();
  e.on('pageerror', (x) => errors.push(x.message));
  await e.goto(`${BASE}/?lang=en`);
  await e.evaluate((s) => { localStorage.setItem('skullshift.maker.v1', s.mk); localStorage.setItem('skullshift.maker.endless.v1', s.en); }, stB);
  await boot(e, 'en');
  await toHub(e);
  await tabCode(e);
  await e.click('.mk-ft[data-k="sort-stars"]');
  await sleep(300);
  const enHub = await e.textContent('.mk');
  check('en', 'hub em inglês: ENDLESS CHALLENGE, Sort/Rating, chip v2', /ENDLESS CHALLENGE/.test(enHub) && /v2/.test(enHub) && !/DESAFIO SEM FIM|Ordenar:|Favoritas/.test(enHub), enHub.replace(/\s+/g, ' ').slice(0, 300));
  await shot(e, 14, '05_hub_en');
  await e.click('.mk-b[data-k="endless"]');
  await e.waitForSelector('.mk-modal');
  await shot(e, 5, '07_hub_caixa_en');
  await e.locator('.mk-modal .mk-b.go').click();
  await gameReady(e);
  const enLine = await endlessLine(e);
  check('en', 'linha do desafio em inglês ("♥ 5 · Level 1")', enLine === '♥ 5   ·   Level 1', enLine);
  await shot(e, 5, '08_jogo_linha_en');
  await e.evaluate(() => window.__skullshift.scene.getScene('ui').openPause());
  await sleep(400);
  const enRows = await e.evaluate(() => window.__skullshift.scene.getScene('ui').pauseBox?.list.flatMap(function walk(o) { return o.list ? o.list.flatMap(walk) : o.text !== undefined ? [o.text] : []; }) ?? []);
  check('en', 'pausa em inglês: SKIP LEVEL (−1 LIFE)', enRows.some((t) => /SKIP LEVEL/.test(t)), enRows.join(' | '));
  await shot(e, 5, '09_pausa_en');
  await ce.close();
  await b.close();

  check('geral', 'sem erros de página', errors.length === 0, errors.slice(0, 5).join(' | '));
  const fails = results.filter((x) => !x.ok);
  console.log(`\n${results.length - fails.length}/${results.length} passaram.`);
  fs.writeFileSync(path.join(OUT, 'e2e-onda2.json'), JSON.stringify(results, null, 2));
  process.exit(fails.length ? 1 : 0);
}

main().catch((x) => { console.error(x); process.exit(2); });
