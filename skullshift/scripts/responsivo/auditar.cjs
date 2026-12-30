/*
 * Auditor de responsividade: abre cada tela em cada aparelho, fotografa e mede.
 *   node scripts/responsivo/auditar.cjs --base http://localhost:5174 --saida validacao/responsivo/rodada-1
 *     [--familias menus,hud] [--telas pausa,mundo] [--aparelhos cel-deitado] [--idiomas pt-BR,de,ja] [--giro] [--p 4]
 * Mede em px de CSS (o que o olho e o dedo veem), não em px do canvas:
 *   letra    texto menor que 11 px no toque, 10 no computador (grave abaixo de 9)
 *   dedo     alvo de toque com lado menor que 36 px (grave abaixo de 28)
 *   cortado  texto ou botão que sai da tela
 *   colisao  dois textos, ou texto e botão alheio, um por cima do outro
 *   estouro  texto maior que o botão onde está
 *   erro     erro de página ou tela que não abriu
 * Saída: medidas.json (tudo), resumo.md (contagem) e capturas/<tela>__<aparelho>__<idioma>.jpg.
 * Achado automático é indício: janela por cima de outra coisa conta como colisão. Confira na foto.
 */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const { TELAS, APARELHOS } = require('./telas.cjs');
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : true; };
const BASE = arg('base', 'http://localhost:5174'), OUT = arg('saida', 'validacao/responsivo/solta'), PAR = Number(arg('p', 4)), GIRO = !!arg('giro', false);
const lista = (n) => { const v = arg(n, ''); return v ? String(v).split(',') : null; };
const fams = lista('familias'), telas = lista('telas'), aps = lista('aparelhos'), langs = lista('idiomas') ?? ['pt-BR'];
const FOTOS = path.join(OUT, 'capturas');
fs.mkdirSync(FOTOS, { recursive: true });

/** Roda na página: mede tudo o que está visível em todas as cenas e no DOM. */
function medir(toque) {
  const g = window.__skullshift, out = [], VW = innerWidth, VH = innerHeight;
  const rc = g.canvas.getBoundingClientRect(), k = rc.width / g.scale.baseSize.width;
  const MINL = toque ? 11 : 10, ITENS = [];
  const curto = (t) => String(t).replace(/\s+/g, ' ').slice(0, 48);
  const add = (tipo, grave, alvo, v) => out.push({ tipo, grave, alvo, v });
  for (const s of g.scene.getScenes(true)) {
    if (s.scene.key === 'fade') continue;
    const cams = s.cameras.cameras.filter((c) => c.visible);
    const tela = (o, l, t, r, b) => {
      // Caixa em px do mundo -> px de CSS, pela última câmera que desenha o objeto.
      let root = o; while (root.parentContainer) root = root.parentContainer;
      for (let i = cams.length - 1; i >= 0; i--) {
        const c = cams[i]; if (root.cameraFilter & c.id) continue;
        const px = (x) => (c.x + (x - c.scrollX * root.scrollFactorX - c.width * c.originX) * c.zoomX + c.width * c.originX) * k + rc.left;
        const py = (y) => (c.y + (y - c.scrollY * root.scrollFactorY - c.height * c.originY) * c.zoomY + c.height * c.originY) * k + rc.top;
        return { l: px(l), t: py(t), r: px(r), b: py(b), z: c.zoomX * k, mundo: root.scrollFactorX !== 0 && (c.zoomX !== 1 || c.scrollX !== 0 || ['game', 'village', 'minigame'].includes(s.scene.key)) };
      }
      return null;
    };
    const anda = (list, a, mask, topo) => list.forEach((o, i) => {
      const al = a * (o.alpha ?? 1); if (!o.visible || al < 0.15) return;
      const m = mask || !!o.mask, ordem = topo ?? i;
      const alvo = o.input?.enabled && o.input.hitArea;
      let caixa = null;
      if (alvo) {
        const mt = o.getWorldTransformMatrix(), h = o.input.hitArea, ox = o.displayOriginX ?? 0, oy = o.displayOriginY ?? 0;
        const w = h.width ?? h.radius * 2, hh = h.height ?? h.radius * 2;
        const x0 = (h.radius ? h.x - h.radius : h.x) - ox, y0 = (h.radius ? h.y - h.radius : h.y) - oy;
        const p = [[x0, y0], [x0 + w, y0 + hh]].map(([x, y]) => ({ x: mt.a * x + mt.c * y + mt.e, y: mt.b * x + mt.d * y + mt.f }));
        caixa = tela(o, Math.min(p[0].x, p[1].x), Math.min(p[0].y, p[1].y), Math.max(p[0].x, p[1].x), Math.max(p[0].y, p[1].y));
        const txt = (function f(n) { return n.text ?? (n.list ?? []).map(f).find(Boolean) ?? n.texture?.key ?? n.type; })(o);
        if (caixa) ITENS.push({ c: 'alvo', o, nome: curto(txt), ...caixa, m, cena: s.scene.key });
      }
      if (o.type === 'Text' && o.text.trim()) {
        const b = o.getBounds(), q = tela(o, b.left, b.top, b.right, b.bottom);
        const mt = o.getWorldTransformMatrix();
        if (q) ITENS.push({ c: 'texto', o, nome: curto(o.text), ...q, px: parseFloat(o.style.fontSize) * Math.hypot(mt.b, mt.d) * q.z, m, cena: s.scene.key });
      }
      if (o.list) anda(o.list, al, m, ordem);
    });
    anda(s.children.list, 1, false);
  }
  const area = (q) => Math.max(0, q.r - q.l) * Math.max(0, q.b - q.t);
  const inter = (a, b) => Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l)) * Math.max(0, Math.min(a.b, b.b) - Math.max(a.t, b.t));
  const vis = ITENS.filter((q) => q.r > 0 && q.l < VW && q.b > 0 && q.t < VH && area(q) > 1);
  const pai = (o, p) => { for (let n = o; n; n = n.parentContainer) if (n === p) return true; return false; };
  for (const q of vis) {
    if (q.c === 'texto') {
      if (q.px < MINL) add('letra', q.px < 9, q.nome, +q.px.toFixed(1));
      if (!q.mundo && !q.m && (q.l < rc.left - 2 || q.r > rc.right + 2 || q.t < rc.top - 2 || q.b > rc.bottom + 2)) add('cortado', true, q.nome, [q.l, q.t, q.r, q.b].map(Math.round));
      const dono = vis.find((a) => a.c === 'alvo' && a.o !== q.o && pai(q.o, a.o));
      // Só vale se o texto está DENTRO do botão (nome embaixo do nó do mapa não conta).
      const meio = (q.t + q.b) / 2;
      if (dono && meio > dono.t && meio < dono.b && q.r - q.l > dono.r - dono.l + 3) add('estouro', true, q.nome, `${Math.round(q.r - q.l)}>${Math.round(dono.r - dono.l)}`);
    } else {
      const lado = Math.min(q.r - q.l, q.b - q.t);
      if (toque && lado < 36) add('dedo', lado < 28, q.nome, Math.round(lado));
      if (!q.mundo && !q.m && area(q) < VW * VH * 0.6 && (q.l < -4 || q.r > VW + 4 || q.t < -4 || q.b > VH + 4)) add('cortado', true, 'botão ' + q.nome, [q.l, q.t, q.r, q.b].map(Math.round));
    }
  }
  const T = vis.filter((q) => q.c === 'texto' && !q.m);
  T.forEach((a, i) => {
    for (const b of T.slice(i + 1)) if (a.nome !== b.nome && inter(a, b) > 0.12 * Math.min(area(a), area(b))) add('colisao', false, `${a.nome} × ${b.nome}`, `${a.cena}/${b.cena}`);
    for (const b of vis) if (b.c === 'alvo' && !b.m && area(b) < VW * VH * 0.25 && a.o !== b.o && !pai(a.o, b.o) && !b.nome.includes(a.nome) && inter(a, b) > 0.15 * area(a) && !(a.l >= b.l - 2 && a.r <= b.r + 2 && a.t >= b.t - 2 && a.b <= b.b + 2)) add('colisao', false, `${a.nome} × [${b.nome}]`, `${a.cena}/${b.cena}`);
  });
  // DOM (Oficina, editor, avisos).
  const fundo = document.documentElement;
  if (document.querySelector('.mk,.ed')) {
    if (fundo.scrollWidth > VW + 2) add('cortado', true, 'página mais larga que a tela', fundo.scrollWidth);
    const modal = [...document.querySelectorAll('.mk-modal,.ed-modal')].filter((m) => m.offsetParent !== null || getComputedStyle(m).position === 'fixed').pop();
    const raiz = modal ?? document.querySelector('.mk,.ed');
    for (const e of raiz.querySelectorAll('*')) {
      const r = e.getBoundingClientRect(), st = getComputedStyle(e);
      if (!r.width || !r.height || st.visibility === 'hidden' || +st.opacity < 0.15) continue;
      const nome = curto(e.innerText || e.title || e.className || e.tagName);
      const clica = e.matches('button,select,input,textarea,a,[role=button]');
      const proprio = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      if (r.bottom < 0 || r.top > VH) continue;
      if (proprio && parseFloat(st.fontSize) < MINL) add('letra', parseFloat(st.fontSize) < 9, 'dom ' + nome, parseFloat(st.fontSize));
      if (toque && clica && Math.min(r.width, r.height) < 36) add('dedo', Math.min(r.width, r.height) < 28, 'dom ' + nome, Math.round(Math.min(r.width, r.height)));
      if ((proprio || clica) && (r.left < -2 || r.right > VW + 2)) { let rola = false; for (let n = e.parentElement; n; n = n.parentElement) if (/auto|scroll/.test(getComputedStyle(n).overflowX)) rola = true; if (!rola) add('cortado', true, 'dom ' + nome, [Math.round(r.left), Math.round(r.right)]); }
      if (proprio && e.scrollWidth > e.clientWidth + 2 && st.overflowX === 'hidden' && st.textOverflow !== 'ellipsis') add('estouro', true, 'dom ' + nome, e.scrollWidth);
    }
  }
  const vistos = new Set();
  return { k: +k.toFixed(3), achados: out.filter((a) => { const c = a.tipo + a.alvo; if (vistos.has(c)) return false; vistos.add(c); return true; }) };
}

async function abrir(b, [, w, h, toque, dpr], lang) {
  const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: toque, isMobile: toque, deviceScaleFactor: dpr });
  const p = await c.newPage(); p.erros = []; await p.addInitScript(() => { performance.setResourceTimingBufferSize(9000); window.__real = (q) => performance.getEntriesByType('resource').map((e) => e.name).filter((n) => new URL(n).pathname === q).pop() ?? q; });
  p.on('pageerror', (e) => p.erros.push(e.message.slice(0, 160)));
  await p.goto(`${BASE}/?lang=${lang}`);
  await p.waitForFunction(() => window.__skullshift?.scene.isActive('menu'), null, { timeout: 120000 });
  await p.evaluate(async () => { (await import(window.__real('/src/game/progress.ts'))).setFreePlay(true); (await import(window.__real('/src/game/music.ts'))).stopMusic?.(); window.__L = (await import(window.__real('/src/game/level.ts'))).LEVELS;
    // Sem placa de vídeo o desenho é o que custa: só 1 quadro em 12, e todos na hora da foto.
    const m = window.__skullshift.scene, r0 = m.render; let n = 0; window.__cada = 12;
    m.render = function (r) { if (++n % window.__cada === 0) r0.call(this, r); else this.isProcessing = false; }; });
  return p;
}
async function mostrar(p, [, cena, dados, depois, espera = 2000]) {
  await p.evaluate(([cena, dados]) => {
    const g = window.__skullshift, d = { ...dados };
    // No aparelho de toque, quem joga usa os botões na tela (placas e HUD mudam com isso).
    if (navigator.maxTouchPoints > 0 && cena !== 'howto' && d.devices) d.devices = d.devices.map(() => 'touch');
    document.querySelectorAll('.ed,.ed-modal,.mk-modal').forEach((e) => e.remove());
    if (d.fase) { d.level = d.fase === '@placa' ? window.__L.findIndex((l) => l.screens?.[0]?.sign) : d.fase === '@0' ? 0 : window.__L.findIndex((l) => l.id === d.fase); delete d.fase; }
    g.scene.getScenes(false).forEach((s) => (s.scene.isActive() || s.scene.isPaused()) && !['fade', cena].includes(s.scene.key) && s.scene.stop());
    if (cena === 'dungeon') return import(window.__real('/src/game/dungeon.ts')).then((m) => { if (!m.getRun()) m.startRun('mare', 'map', false); g.scene.start(cena, d); });
    if (cena === 'EDITOR') return import(window.__real('/src/editor/editor.ts')).then((m) => m.openEditor(g, 0));
    g.scene.start(cena, d);
  }, [cena, dados]);
  await p.waitForTimeout(espera);
  if (depois) { await p.evaluate(([cena, js]) => { const g = window.__skullshift; new Function('g', 's', js)(g, g.scene.getScene(cena)); }, [cena, depois]); await p.waitForTimeout(1100); }
}

(async () => {
  const T0 = Date.now(), tudo = [], fila = [];
  const quais = Object.entries(TELAS).filter(([f]) => !fams || fams.includes(f)).flatMap(([f, l]) => l.map((t) => [f, t])).filter(([, t]) => !telas || telas.includes(t[0]));
  for (const lang of langs) for (const ap of APARELHOS.filter((a) => !aps || aps.includes(a[0]))) for (let i = 0; i < quais.length; i += 14) fila.push([lang, ap, quais.slice(i, i + 14)]);
  await Promise.all(Array.from({ length: Math.min(PAR, fila.length) }, async () => {
    while (fila.length) {
      const [lang, ap, grupo] = fila.shift(); const b = await chromium.launch(); let p;
      for (const [fam, t] of grupo) {
        const foto = `${t[0]}__${ap[0]}__${lang}.jpg`, r = { familia: fam, tela: t[0], aparelho: ap[0], lang, foto, achados: [] };
        try {
          p ??= await abrir(b, ap, lang); p.erros.length = 0;
          await mostrar(p, t);
          if (GIRO) {
            // Gira o aparelho com a tela aberta e mede depois de girar.
            await p.setViewportSize({ width: ap[2], height: ap[1] }); await p.waitForTimeout(1800);
          }
          Object.assign(r, await p.evaluate(medir, ap[3]));
          await p.evaluate(() => new Promise((ok) => { window.__cada = 1; requestAnimationFrame(() => requestAnimationFrame(ok)); }));
          await p.screenshot({ path: path.join(FOTOS, GIRO ? 'giro__' + foto : foto), type: 'jpeg', quality: 72 });
          await p.evaluate(() => { window.__cada = 12; });
          if (GIRO) { await p.setViewportSize({ width: ap[1], height: ap[2] }); await p.waitForTimeout(700); }
          for (const e of p.erros) r.achados.push({ tipo: 'erro', grave: true, alvo: e });
        } catch (e) { r.achados.push({ tipo: 'erro', grave: true, alvo: e.message.split('\n')[0].slice(0, 200) }); await p?.context().close().catch(() => {}); p = undefined; }
        tudo.push(r);
      }
      await b.close();
    }
  }));
  // Medida parcial (só algumas telas): junta com o que a pasta já tinha.
  const arq = path.join(OUT, (GIRO ? 'giro-' : '') + 'medidas.json'), id = (r) => [r.tela, r.aparelho, r.lang].join(), novos = new Set(tudo.map(id));
  if (fs.existsSync(arq)) tudo.push(...JSON.parse(fs.readFileSync(arq, 'utf8')).filter((r) => !novos.has(id(r))));
  tudo.sort((a, b) => (a.familia + a.tela + a.aparelho + a.lang).localeCompare(b.familia + b.tela + b.aparelho + b.lang));
  const pre = GIRO ? 'giro-' : '';
  fs.writeFileSync(path.join(OUT, pre + 'medidas.json'), JSON.stringify(tudo, null, 1));
  const tipos = ['letra', 'dedo', 'cortado', 'colisao', 'estouro', 'erro'], n = (l, t, gr) => l.flatMap((r) => r.achados).filter((a) => a.tipo === t && (!gr || a.grave)).length;
  const linha = (nome, l) => `| ${nome} | ${tipos.map((t) => `${n(l, t)}${n(l, t, true) ? ` (${n(l, t, true)})` : ''}`).join(' | ')} |`;
  const tab = (tit, ch) => [`\n## Por ${tit}\n`, `| ${tit} | ${tipos.join(' | ')} |`, `|${'---|'.repeat(7)}`, ...[...new Set(tudo.map((r) => r[ch]))].map((v) => linha(v, tudo.filter((r) => r[ch] === v)))].join('\n');
  fs.writeFileSync(path.join(OUT, pre + 'resumo.md'), `# Auditoria${GIRO ? ' (girando)' : ''}: ${tudo.length} telas medidas\n\nEntre parênteses, os graves.\n${tab('aparelho', 'aparelho')}\n${tab('tela', 'tela')}\n${new Set(tudo.map((r) => r.lang)).size > 1 ? tab('idioma', 'lang') : ''}\n`);
  console.log(`${novos.size} medidas novas (${tudo.length} na pasta) em ${Math.round((Date.now() - T0) / 1000)} s`); console.log(linha('TOTAL', tudo));
})();
