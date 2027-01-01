// Uso real da tela de CONFIGURAÇÕES: teclado, mouse, controle, toque, pausa, teste de 15 s, restaurar e ajustes antigos.
// Uso: BASE=http://localhost:5351 node scripts/graficos/interacao.cjs
const { chromium } = require('playwright');
const BASE = (process.env.BASE || 'http://localhost:5351') + '/?lang=pt-BR';
let falhas = 0;
const ver = (nome, ok, extra = '') => { if (!ok) falhas++; console.log(ok ? 'ok    ' : 'FALHOU', nome, extra); };
const S = (p, f, a) => p.evaluate(f, a);
const conf = (p) => S(p, () => JSON.parse(localStorage.getItem('skullshift.settings.v1') ?? 'null') ?? {});
const st = (p) => S(p, () => { const s = window.__skullshift.scene.getScene('settings'); return { tab: s.tab, row: s.row, off: s.off, nome: s.rows[s.row]?.label, n: s.rows.length, shown: s.shown, ask: !!s.ask, ativa: window.__skullshift.scene.isActive('settings') }; });
const abrir = async (p, from = 'title') => { await S(p, (f) => window.__skullshift.scene.getScenes(true)[0].scene.start('settings', { from: f }), from); await p.waitForFunction(() => window.__skullshift.scene.isActive('settings')); await p.waitForTimeout(900); };
/** Centro na tela (px da página) do controle: linha n à mostra, lado -1, 0 ou 1 do controle. */
const ponto = (p, label, lado) => S(p, ({ label, lado }) => {
  const g = window.__skullshift, s = g.scene.getScene('settings'), i = s.rows.findIndex((r) => r.label === label), L = s.list, rh = s.rowH;
  const more = s.rows.length > s.shown, inner = L.w - (more ? 26 : 12), pe = s.scale.height > s.scale.width, cw = Math.round(inner * (pe ? 0.46 : 0.47));
  const b = Math.min(rh - 10, pe ? 130 : 78), x0 = L.x + inner - cw - 8;
  const x = lado < 0 ? x0 + b / 2 : lado > 0 ? x0 + cw - b / 2 : x0 + cw / 2, y = L.y + 8 + (i - s.off + 0.5) * rh;
  const r = g.canvas.getBoundingClientRect(), cam = s.cameras.main;
  return { x: r.left + ((x - cam.scrollX) * r.width) / s.scale.width, y: r.top + ((y - cam.scrollY) * r.height) / s.scale.height };
}, { label, lado });
const clicar = async (p, label, lado) => { const q = await ponto(p, label, lado); await p.mouse.move(q.x, q.y); await p.waitForTimeout(80); await p.mouse.down(); await p.waitForTimeout(60); await p.mouse.up(); await p.waitForTimeout(150); };
const tecla = async (p, k, n = 1) => { for (let i = 0; i < n; i++) { await p.keyboard.press(k, { delay: 40 }); await p.waitForTimeout(70); } };
(async () => {
  const b = await chromium.launch();
  const errs = [];
  const nova = async (o, antes) => { const c = await b.newContext({ locale: 'pt-BR', ...o }); if (antes) await c.addInitScript(antes); const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message)); await p.goto(BASE); await p.waitForFunction(() => window.__skullshift?.scene.isActive('menu'), null, { timeout: 240000 }); return p; };
  // ---- computador ----
  let p = await nova({ viewport: { width: 1280, height: 720 } }, () => {
    if (!localStorage.getItem('skullshift.settings.v1')) localStorage.setItem('skullshift.settings.v1', JSON.stringify({ music: 3, brightness: 12, hires: true, vibrate: false }));
    const e = { mode: 0, frameless: false, vsync: true, monitors: [{ w: 1920, h: 1080, hz: 60 }, { w: 2560, h: 1440, hz: 144 }] };
    window.__pedidos = []; window.skullshiftSteam = { setWindow: (w) => window.__pedidos.push(w), windowState: () => e, relaunch: () => window.__pedidos.push('reabrir') };
  });
  await abrir(p);
  let c = await S(p, async () => { const m = await import('/src/game/settings.ts'), q = await import('/src/game/quality.ts'); return { s: m.settings(), d: m.DEFAULTS, pre: q.presetOf(m.settings()) }; });
  ver('ajustes antigos: guardados iguais e qualidade ALTA', c.s.music === 3 && c.s.brightness === 12 && c.s.vibrate === false && c.pre === 2 && Object.keys(c.d).every((k) => ['music', 'brightness', 'vibrate'].includes(k) || JSON.stringify(c.s[k]) === JSON.stringify(c.d[k])), JSON.stringify([c.pre, Object.keys(c.d).filter((k) => JSON.stringify(c.s[k]) !== JSON.stringify(c.d[k])).map((k) => [k, c.s[k]]), await S(p, () => localStorage.getItem('skullshift.settings.v1'))]));
  await tecla(p, 'ArrowDown', 3);
  ver('teclado: ▼ anda e rola', (await st(p)).row === 3);
  await tecla(p, 'ArrowLeft');
  ver('teclado: ◀ muda a opção', (await conf(p)).particles === 1);
  await tecla(p, 'ArrowUp', 4);
  let q = await st(p);
  ver('teclado: ▲ dá a volta até a última e rola', q.row === q.n - 1 && q.off === q.n - q.shown, JSON.stringify(q));
  await tecla(p, 'r');
  ver('R restaura só a categoria', await conf(p).then((v) => v.particles === 2 && v.music === 3));
  await tecla(p, 'e');
  ver('E troca de categoria', (await st(p)).tab === 1);
  await tecla(p, 'q');
  await clicar(p, 'Camadas do fundo', -1);
  ver('mouse: ◀', (await conf(p)).layers === 1);
  await p.mouse.wheel(0, 100); await p.waitForTimeout(200);
  ver('mouse: roda rola', (await st(p)).off === 1);
  const ini = await ponto(p, 'Camadas do fundo', -1); ini.x -= 200;
  await p.mouse.move(ini.x, ini.y); await p.mouse.down(); await p.mouse.move(ini.x, ini.y + 60, { steps: 4 }); await p.mouse.move(ini.x, ini.y + 110, { steps: 4 }); await p.mouse.up(); await p.waitForTimeout(150);
  ver('mouse: arrasto rola de volta', (await st(p)).off === 0);
  await S(p, () => window.__skullshift.scene.getScene('settings').setTab(2));
  await clicar(p, 'Efeitos: golpes', 0);
  ver('mouse: clicar no meio da barra', Math.abs((await conf(p)).sfxHits - 5) <= 1, 'valor ' + (await conf(p)).sfxHits);
  // ---- teste de 15 s ----
  await S(p, () => window.__skullshift.scene.getScene('settings').setTab(1));
  await clicar(p, 'Resolução da janela', 1);
  q = await st(p);
  ver('resolução: pergunta aparece', q.ask && (await conf(p)).resolution === 1);
  await tecla(p, 'ArrowDown');
  ver('pergunta aberta: a lista não anda', (await st(p)).row === q.row);
  await p.waitForTimeout(15600);
  ver('15 s sem resposta: volta', !(await st(p)).ask && (await conf(p)).resolution === 0, JSON.stringify((await S(p, () => window.__pedidos)).slice(-1)[0]));
  await clicar(p, 'Resolução da janela', 1); await tecla(p, 'Enter');
  ver('MANTER guarda', !(await st(p)).ask && (await conf(p)).resolution === 1);
  await clicar(p, 'Resolução da janela', 1); await tecla(p, 'Escape');
  q = await st(p);
  ver('Esc desfaz e continua na tela', !q.ask && q.ativa && (await conf(p)).resolution === 1);
  await clicar(p, 'Sincronia vertical', 0);
  ver('sincronia desligada: aparece ABRIR DE NOVO', await S(p, () => window.__skullshift.scene.getScene('settings').rows.some((r) => r.label === 'Abrir o jogo de novo')));
  await clicar(p, 'Abrir o jogo de novo', 0);
  ver('reabrir pede ao programa', (await S(p, () => window.__pedidos)).includes('reabrir'));
  // ---- teclas: volta para a mesma linha ----
  await S(p, () => { const s = window.__skullshift.scene.getScene('settings'); s.setTab(4); s.row = 4; s.draw(); });
  await tecla(p, 'Enter'); await p.waitForFunction(() => window.__skullshift.scene.isActive('remap')); await p.waitForTimeout(700);
  await tecla(p, 'Escape'); await p.waitForFunction(() => window.__skullshift.scene.isActive('settings'), null, { timeout: 8000 }).catch(() => {}); await p.waitForTimeout(500);
  q = await st(p);
  ver('TROCAR BOTÕES volta para a mesma linha', q.ativa && q.tab === 4 && q.row === 4, JSON.stringify(q));
  // ---- controle ----
  await S(p, () => {
    const bt = () => ({ pressed: false, touched: false, value: 0 });
    const pad = { id: 'Teste', index: 0, connected: true, mapping: 'standard', timestamp: performance.now(), axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, bt) };
    window.__pad = pad; navigator.getGamepads = () => [pad];
    const e = new Event('gamepadconnected'); e.gamepad = pad; window.dispatchEvent(e);
  });
  const bot = async (i) => { await S(p, (k) => { const x = window.__pad; x.buttons[k] = { pressed: true, touched: true, value: 1 }; x.timestamp = performance.now(); }, i); await p.waitForTimeout(120); await S(p, (k) => { const x = window.__pad; x.buttons[k] = { pressed: false, touched: false, value: 0 }; x.timestamp = performance.now(); }, i); await p.waitForTimeout(120); };
  await bot(5); ver('controle: RB troca de categoria', (await st(p)).tab === 5);
  await bot(13); await bot(0); ver('controle: ▼ e A', (await st(p)).row === 1 && (await conf(p)).flashes === false);
  await bot(3); ver('controle: Y restaura a categoria', (await conf(p)).flashes === true);
  await bot(1); await p.waitForTimeout(600); ver('controle: B volta ao menu', await S(p, () => window.__skullshift.scene.isActive('menu')));
  // ---- pausa ----
  await S(p, () => window.__skullshift.scene.getScene('menu').scene.start('loading', { next: 'game', data: { mode: 'story', devices: ['kb-full'], level: 0 } }));
  await p.waitForFunction(() => window.__skullshift.scene.isActive('game') && window.__skullshift.scene.isActive('ui'), null, { timeout: 240000 }); await p.waitForTimeout(2500);
  await S(p, () => { const u = window.__skullshift.scene.getScene('ui'); window.__skullshift.scene.pause('game'); u.scene.pause(); u.scene.launch('settings', { from: 'pause' }); });
  await p.waitForFunction(() => window.__skullshift.scene.isActive('settings')); await p.waitForTimeout(800);
  ver('na pausa: sem Idioma nem reabrir', await S(p, () => { const s = window.__skullshift.scene.getScene('settings'); s.setTab(3); return !s.rows.some((r) => r.label === 'Idioma'); }));
  await S(p, () => { const s = window.__skullshift.scene.getScene('settings'); s.setTab(0); });
  await tecla(p, 'r'); await tecla(p, 'ArrowLeft', 2);
  await p.waitForTimeout(1500); // a fase atrás desenha devagar sem placa de vídeo
  const x = (await conf(p)).layers;
  ver('na pausa: BAIXA vale na fase aberta', await S(p, () => { const s = window.__skullshift.scene.getScene('game'); return s.children.list.filter((o) => Object.prototype.hasOwnProperty.call(o, 'willRender')).length; }).then((n) => (console.log('       enfeites escondidos:', n, 'camadas', x), n > 0)));
  await tecla(p, 'Escape'); await p.waitForTimeout(400);
  ver('volta para a pausa', !(await st(p)).ativa && (await S(p, () => window.__skullshift.scene.isActive('ui'))));
  await p.context().close();
  // ---- celular em pé, com toque ----
  p = await nova({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  await abrir(p);
  q = await ponto(p, 'Partículas', -1); await p.touchscreen.tap(q.x, q.y); await p.waitForTimeout(250);
  ver('toque: ◀', (await conf(p)).particles === 1);
  ver('toque: Alta resolução não aparece no celular', await S(p, () => !window.__skullshift.scene.getScene('settings').rows.some((r) => r.label === 'Alta resolução')));
  const cd = await p.context().newCDPSession(p), de = await ponto(p, 'Camadas do fundo', 0);
  const n0 = await st(p);
  await cd.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: de.x, y: de.y }] });
  for (let i = 1; i <= 8; i++) { await cd.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: de.x, y: de.y - i * 18 }] }); await p.waitForTimeout(25); }
  await cd.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(200);
  q = await st(p);
  ver('toque: arrastar rola e não muda nada', q.off > 0 && ((await conf(p)).layers ?? 2) === 2, `linhas ${n0.n}, à mostra ${n0.shown}, rolou ${q.off}`);
  console.log('erros da página:', JSON.stringify(errs.slice(0, 5)), falhas || errs.length ? 'FALHOU ' + falhas : 'PASSOU');
  await b.close();
  process.exit(falhas || errs.length ? 1 : 0);
})();
