// Gera as 50 artes candidatas para a biblioteca e a página da Steam, já em ordem de recomendação.
// Antes: python3 steam/sprites.py e BASE=... node steam/captura.cjs (cenários limpos em steam/cap).
// Uso: node steam/gerar.cjs [numero...]   -> ../steam/biblioteca/NN_<tipo>_<LxA>_<ideia>.png
const { chromium } = require('playwright');
const fs = require('fs'); const path = require('path');
const OUT = path.resolve(__dirname, '..', '..', 'steam', 'biblioteca'); fs.mkdirSync(OUT, { recursive: true });

// Tamanhos pedidos pela Steam (Steamworks > Artes da loja e da biblioteca)
const F = {
  capa: [600, 900, 'capa-biblioteca'], hero: [3840, 1240, 'hero-biblioteca'], logo: [1280, 720, 'logo-biblioteca'],
  header: [920, 430, 'header'], main: [1232, 706, 'capsula-principal'], small: [462, 174, 'capsula-pequena'],
  vert: [748, 896, 'capsula-vertical'], fundo: [1438, 810, 'fundo-da-pagina'],
};
const AZUL = '#2f6fd0', ROXO = '#8a5cf0', VERM = '#d03a3a', OURO = '#e0a020', VERDE = '#3aa060';
const fade = (a, b = 'transparent', dir = '180deg') => `linear-gradient(${dir},${a},${b})`;
const vinh = (c = 'rgba(16,34,58,.75)') => `radial-gradient(ellipse at 50% 45%,transparent 45%,${c} 100%)`;
const halo = (x, y, c = 'rgba(185,140,255,.55)', r = 40) => `radial-gradient(circle at ${x}% ${y}%,${c},transparent ${r}%)`;
const listra = 'repeating-linear-gradient(-35deg,rgba(255,255,255,.06) 0 40px,transparent 40px 80px)';
// Leque de transformações: avatares em arco em volta de (cx, cy)
const leque = (cx, cy, r, d, ids, a0 = 200, a1 = 340) => ids.map((s, i) => { const a = (a0 + (a1 - a0) * (ids.length === 1 ? .5 : i / (ids.length - 1))) * Math.PI / 180; return { s, d, x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r, c: [AZUL, OURO, VERDE, VERM, ROXO, '#3a8ab0'][i % 6] }; });
const fila = (cx, y, gap, d, ids) => ids.map((s, i) => ({ s, d, x: cx + (i - (ids.length - 1) / 2) * gap, y, c: [AZUL, OURO, VERDE, VERM, ROXO, '#3a8ab0'][i % 6] }));
const FORMAS = ['shark', 'gnoll', 'spider', 'minotaur', 'bat', 'bee'];

// [tipo, ideia, descrição]  (a ordem é a recomendação: o primeiro é o melhor)
const A = [
  ['capa', 'caveira-e-formas', { bg: { src: 'vulcao.png', fx: .62, fy: .55, bright: .75 }, lay: [halo(50, 52, 'rgba(185,140,255,.6)', 45), fade('rgba(16,34,58,.0) 55%', 'rgba(16,34,58,.92)')], av: leque(300, 420, 240, 108, ['shark', 'gnoll', 'spider', 'minotaur', 'bat'], 195, 345), spr: [{ s: 'skull', k: 4, x: 300, y: 560, glow: 'rgba(185,140,255,.9)' }], logo: { x: 300, y: 655, size: 118, stack: true } }],
  ['hero', 'tres-mundos', { bg: { src: 'mare.png', fx: .85, fy: .62 }, spr: [{ s: 'skull_run', k: 6, x: 2000, y: 1010 }, { s: 'gnoll', k: 6, x: 3150, y: 1010, flip: true }, { s: 'shark', k: 6, x: 700, y: 1010 }], split: [['vulcao.png', 33.5, 66.5, .55], ['ceu.png', 66.5, 100, .4]] }],
  ['logo', 'horizontal', { logo: { x: 640, y: 255, size: 205 }, transparent: true }],
  ['header', 'caveira-e-formas', { bg: { src: 'ceu.png', fx: .5, fy: .6, bright: .85 }, lay: [halo(50, 40, 'rgba(185,140,255,.45)', 55), fade('transparent 45%', 'rgba(16,34,58,.85)')], av: [...fila(460, 140, 135, 88, ['shark', 'gnoll']).map((a) => ({ ...a, x: a.x - 220 })), ...fila(460, 140, 135, 88, ['minotaur', 'bat']).map((a) => ({ ...a, x: a.x + 220 }))], spr: [{ s: 'skull', k: 3, x: 460, y: 255, glow: 'rgba(185,140,255,.9)' }], logo: { x: 460, y: 280, size: 112 } }],
  ['main', 'chefe-minotauro', { bg: { src: 'acao_b_mino_120.jpg', fx: .45, fy: .6, zoom: 1.1 }, lay: [fade('transparent 50%', 'rgba(16,34,58,.9)'), vinh()], logo: { x: 616, y: 520, size: 150 } }],
  ['capa', 'chefe-aranha', { bg: { src: 'acao_b_spider_250.jpg', fx: .78, fy: .5, zoom: 1 }, lay: [fade('rgba(16,34,58,.85)', 'transparent 40%'), fade('transparent 70%', 'rgba(16,34,58,.9)')], logo: { x: 300, y: 50, size: 120, stack: true } }],
  ['hero', 'vulcao-panorama', { bg: { src: 'vulcao.png', fx: .5, fy: .55 }, spr: [{ s: 'skull_atk', k: 6, x: 1500, y: 1060 }, { s: 'minotaur', k: 4, x: 2350, y: 1060, flip: true }] }],
  ['small', 'logo-e-caveira', { bg: { src: 'mare.png', fx: .3, fy: .55, blur: 3, bright: .7 }, lay: [halo(18, 50, 'rgba(185,140,255,.6)', 30)], spr: [{ s: 'skull', k: 2, x: 75, y: 155 }], logo: { x: 295, y: 52, size: 70, max: .6 } }],
  ['vert', 'caveira-e-formas', { bg: { src: 'bosque.png', fx: .5, fy: .55, bright: .8 }, lay: [halo(50, 50, 'rgba(185,140,255,.55)', 45), fade('transparent 55%', 'rgba(16,34,58,.9)')], av: leque(374, 420, 285, 122, ['shark', 'gnoll', 'spider', 'minotaur', 'bat'], 195, 345), spr: [{ s: 'skull', k: 5, x: 374, y: 590, glow: 'rgba(185,140,255,.9)' }], logo: { x: 374, y: 650, size: 112 } }],
  ['fundo', 'asas-suave', { bg: { src: 'asas.png', fx: .5, fy: .5, blur: 6, bright: .55, smooth: true }, lay: [vinh('rgba(16,34,58,.9)')] }],
  ['capa', 'xama-e-caveira', { bg: { src: 'ceu.png', fx: .4, fy: .55, bright: .85 }, lay: [halo(50, 45, 'rgba(185,140,255,.6)', 40), fade('transparent 55%', 'rgba(16,34,58,.92)')], spr: [{ s: 'shaman_atk', k: 3, x: 165, y: 600, glow: 'rgba(185,140,255,.8)' }, { s: 'skull', k: 4, x: 440, y: 600, flip: true }], logo: { x: 300, y: 660, size: 118, stack: true } }],
  ['header', 'chefe-minotauro', { bg: { src: 'acao_b_mino_300.jpg', fx: .75, fy: .55 }, lay: [fade('rgba(16,34,58,.92) 0%', 'transparent 60%', '90deg')], logo: { x: 250, y: 120, size: 92, stack: true } }],
  ['hero', 'noite-voo', { bg: { src: 'acao_f_bat_120.jpg', fx: .5, fy: .5 } }],
  ['main', 'caveira-e-formas', { bg: { src: 'forja.png', fx: .55, fy: .55, bright: .75 }, lay: [halo(50, 45, 'rgba(185,140,255,.55)', 50), fade('transparent 55%', 'rgba(16,34,58,.9)')], av: [...fila(616, 250, 150, 110, ['shark', 'gnoll', 'spider']).map((a) => ({ ...a, x: a.x - 340 })), ...fila(616, 250, 150, 110, ['minotaur', 'bat', 'bee']).map((a) => ({ ...a, x: a.x + 340 }))], spr: [{ s: 'skull', k: 4, x: 616, y: 420, glow: 'rgba(185,140,255,.9)' }], logo: { x: 616, y: 480, size: 150 } }],
  ['logo', 'empilhado', { logo: { x: 640, y: 150, size: 210, stack: true }, transparent: true }],
  ['capa', 'chefe-minotauro', { bg: { src: 'acao_b_mino_120.jpg', fx: .45, fy: .6 }, lay: [fade('rgba(16,34,58,.88)', 'transparent 38%'), fade('transparent 72%', 'rgba(16,34,58,.9)')], logo: { x: 300, y: 50, size: 120, stack: true } }],
  ['header', 'tres-mundos', { bg: { src: 'mare.png', fx: .85, fy: .6, bright: .9 }, split: [['vulcao.png', 33.5, 66.5, .55], ['teias.png', 66.5, 100, .5]], lay: [fade('transparent 50%', 'rgba(16,34,58,.85)')], logo: { x: 460, y: 290, size: 108 } }],
  ['hero', 'teias', { bg: { src: 'teias.png', fx: 1, fy: .7, zoom: 1.3 }, spr: [{ s: 'spider', k: 4, x: 1650, y: 372 }, { s: 'skull_guard', k: 6, x: 560, y: 632 }] }],
  ['vert', 'chefe-aranha', { bg: { src: 'acao_b_spider_250.jpg', fx: .8, fy: .5 }, lay: [fade('rgba(16,34,58,.85)', 'transparent 35%'), fade('transparent 75%', 'rgba(16,34,58,.9)')], logo: { x: 374, y: 50, size: 120, stack: true } }],
  ['small', 'so-logo', { lay: [`linear-gradient(160deg,#3a1a6a,#10223a)`, listra], logo: { x: 231, y: 48, size: 76 } }],
  ['capa', 'minimalista', { lay: [`linear-gradient(170deg,#3a1a6a,#10223a)`, listra, halo(50, 42, 'rgba(185,140,255,.5)', 45)], spr: [{ s: 'skull', k: 7, x: 300, y: 560, glow: 'rgba(185,140,255,.9)' }], logo: { x: 300, y: 620, size: 120, stack: true } }],
  ['main', 'tres-mundos', { bg: { src: 'pradaria.png', fx: .5, fy: .6 }, split: [['forja.png', 33.5, 66.5, .55], ['ceu.png', 66.5, 100, .4]], lay: [fade('transparent 50%', 'rgba(16,34,58,.88)')], logo: { x: 616, y: 500, size: 140 } }],
  ['fundo', 'vulcao-suave', { bg: { src: 'vulcao.png', fx: .5, fy: .5, blur: 6, bright: .5, smooth: true }, lay: [vinh('rgba(16,34,58,.92)')] }],
  ['hero', 'pradaria-fila', { bg: { src: 'pradaria.png', fx: .5, fy: .62 }, spr: [{ s: 'skull_run', k: 5, x: 900, y: 1035 }, { s: 'shark', k: 5, x: 1300, y: 1035 }, { s: 'gnoll', k: 5, x: 1700, y: 1035 }, { s: 'spider', k: 5, x: 2100, y: 1035 }, { s: 'minotaur', k: 3, x: 2550, y: 1035 }, { s: 'bat', k: 5, x: 2950, y: 960 }] }],
  ['header', 'xama-e-caveira', { bg: { src: 'ceu.png', fx: .4, fy: .55 }, lay: [fade('transparent 40%', 'rgba(16,34,58,.85)', '90deg')], spr: [{ s: 'shaman_atk', k: 2, x: 120, y: 400, glow: 'rgba(185,140,255,.8)' }, { s: 'skull', k: 3, x: 345, y: 400, flip: true }], logo: { x: 665, y: 130, size: 92, stack: true } }],
  ['capa', 'asas-morcego', { bg: { src: 'asas.png', fx: .5, fy: .5, bright: .8 }, lay: [halo(50, 40, 'rgba(255,240,200,.35)', 40), fade('transparent 55%', 'rgba(16,34,58,.92)')], spr: [{ s: 'bat', k: 3, x: 300, y: 330 }, { s: 'skull', k: 4, x: 300, y: 620 }], logo: { x: 300, y: 660, size: 118, stack: true } }],
  ['vert', 'xama-e-caveira', { bg: { src: 'ceu.png', fx: .4, fy: .55, bright: .85 }, lay: [halo(50, 45, 'rgba(185,140,255,.6)', 40), fade('transparent 55%', 'rgba(16,34,58,.92)')], spr: [{ s: 'shaman_atk', k: 3, x: 200, y: 600, glow: 'rgba(185,140,255,.8)' }, { s: 'skull', k: 4, x: 545, y: 600, flip: true }], logo: { x: 374, y: 650, size: 112 } }],
  ['main', 'voo-abelha', { bg: { src: 'acao_f_bee_200.jpg', fx: .4, fy: .5 }, lay: [fade('transparent 55%', 'rgba(16,34,58,.88)')], logo: { x: 616, y: 520, size: 140 } }],
  ['logo', 'com-caveira', { spr: [{ s: 'skull', k: 4, x: 640, y: 330 }], logo: { x: 640, y: 330, size: 180 }, transparent: true }],
  ['capa', 'tubarao-mare', { bg: { src: 'mare.png', fx: .62, fy: .6, bright: .9 }, lay: [fade('transparent 55%', 'rgba(16,34,58,.92)')], spr: [{ s: 'shark_atk', k: 4, x: 300, y: 615 }], logo: { x: 300, y: 660, size: 118, stack: true } }],
  ['hero', 'ceu', { bg: { src: 'ceu.png', fx: .5, fy: .6 }, spr: [{ s: 'bee', k: 6, x: 2300, y: 820 }, { s: 'skull_run', k: 6, x: 1500, y: 1060 }] }],
  ['header', 'logo-roxo', { lay: [`linear-gradient(160deg,#3a1a6a,#10223a)`, listra, halo(50, 50, 'rgba(185,140,255,.45)', 50)], logo: { x: 460, y: 150, size: 128 } }],
  ['small', 'chefe-minotauro', { bg: { src: 'acao_b_mino_120.jpg', fx: .45, fy: .45, bright: .75 }, lay: [fade('rgba(16,34,58,.2)', 'rgba(16,34,58,.6)')], logo: { x: 231, y: 52, size: 68 } }],
  ['capa', 'teias-aranha', { bg: { src: 'teias.png', fx: .5, fy: .6 }, lay: [fade('transparent 55%', 'rgba(16,34,58,.92)')], spr: [{ s: 'spider_atk', k: 3, x: 300, y: 610 }], logo: { x: 300, y: 660, size: 118, stack: true } }],
  ['main', 'xama-e-caveira', { bg: { src: 'ceu.png', fx: .4, fy: .55 }, lay: [halo(30, 55, 'rgba(185,140,255,.5)', 35), fade('transparent 55%', 'rgba(16,34,58,.88)')], spr: [{ s: 'shaman_atk', k: 3, x: 220, y: 560, glow: 'rgba(185,140,255,.8)' }, { s: 'skull', k: 4, x: 540, y: 560, flip: true }], logo: { x: 860, y: 230, size: 130, stack: true } }],
  ['vert', 'minimalista', { lay: [`linear-gradient(170deg,#3a1a6a,#10223a)`, listra, halo(50, 42, 'rgba(185,140,255,.5)', 45)], spr: [{ s: 'skull', k: 7, x: 374, y: 560, glow: 'rgba(185,140,255,.9)' }], logo: { x: 374, y: 620, size: 120, stack: true } }],
  ['fundo', 'mare-suave', { bg: { src: 'mare.png', fx: .4, fy: .5, blur: 6, bright: .55, smooth: true }, lay: [vinh('rgba(16,34,58,.9)')] }],
  ['capa', 'gnoll-pradaria', { bg: { src: 'pradaria.png', fx: .55, fy: .6 }, lay: [fade('transparent 55%', 'rgba(16,34,58,.92)')], spr: [{ s: 'gnoll_atk', k: 3, x: 300, y: 610 }], logo: { x: 300, y: 660, size: 118, stack: true } }],
  ['hero', 'forja', { bg: { src: 'forja.png', fx: .5, fy: .6 }, spr: [{ s: 'skull_atk', k: 6, x: 1700, y: 1050 }] }],
  ['header', 'chefe-aranha', { bg: { src: 'acao_b_spider_250.jpg', fx: .75, fy: .5 }, lay: [fade('rgba(16,34,58,.92) 0%', 'transparent 60%', '90deg')], logo: { x: 250, y: 120, size: 92, stack: true } }],
  ['main', 'minimalista', { lay: [`linear-gradient(160deg,#3a1a6a,#10223a)`, listra, halo(28, 50, 'rgba(185,140,255,.5)', 40)], spr: [{ s: 'skull', k: 6, x: 340, y: 560, glow: 'rgba(185,140,255,.9)' }], logo: { x: 820, y: 230, size: 150, stack: true } }],
  ['capa', 'frase-pt', { bg: { src: 'forja.png', fx: .55, fy: .55, bright: .7 }, lay: [halo(50, 45, 'rgba(185,140,255,.5)', 45), fade('transparent 50%', 'rgba(16,34,58,.92)')], spr: [{ s: 'skull', k: 5, x: 300, y: 520, glow: 'rgba(185,140,255,.9)' }], logo: { x: 300, y: 570, size: 118, stack: true }, txt: [{ t: 'UMA CAVEIRA. MIL FORMAS.', x: 300, y: 820, size: 38 }] }],
  ['capa', 'frase-en', { bg: { src: 'forja.png', fx: .55, fy: .55, bright: .7 }, lay: [halo(50, 45, 'rgba(185,140,255,.5)', 45), fade('transparent 50%', 'rgba(16,34,58,.92)')], spr: [{ s: 'skull', k: 5, x: 300, y: 520, glow: 'rgba(185,140,255,.9)' }], logo: { x: 300, y: 570, size: 118, stack: true }, txt: [{ t: 'ONE SKULL. ENDLESS SHAPES.', x: 300, y: 820, size: 36 }] }],
  ['small', 'tres-mundos', { bg: { src: 'mare.png', fx: .85, fy: .6, bright: .8 }, split: [['vulcao.png', 33.5, 66.5, .55], ['teias.png', 66.5, 100, .5]], logo: { x: 231, y: 52, size: 68 } }],
  ['vert', 'asas-morcego', { bg: { src: 'asas.png', fx: .5, fy: .5, bright: .8 }, lay: [halo(50, 40, 'rgba(255,240,200,.35)', 40), fade('transparent 55%', 'rgba(16,34,58,.92)')], spr: [{ s: 'bat', k: 3, x: 374, y: 320 }, { s: 'skull', k: 5, x: 374, y: 620 }], logo: { x: 374, y: 650, size: 112 } }],
  ['logo', 'com-formas', { av: leque(640, 300, 230, 100, ['shark', 'gnoll', 'skull', 'minotaur', 'bat'], 200, 340), logo: { x: 640, y: 330, size: 175 }, transparent: true }],
  ['header', 'frase-pt', { bg: { src: 'vulcao.png', fx: .5, fy: .55, bright: .75 }, lay: [fade('transparent 30%', 'rgba(16,34,58,.9)')], logo: { x: 460, y: 140, size: 120 }, txt: [{ t: 'UMA CAVEIRA. MIL FORMAS.', x: 460, y: 330, size: 40 }] }],
  ['capa', 'versus', { lay: [`linear-gradient(115deg,#2f6fd0 50%,#d03a3a 50%)`, listra], spr: [{ s: 'skull', k: 4, x: 150, y: 560 }, { s: 'skull', k: 4, x: 450, y: 560, flip: true }], txt: [{ t: 'VS', x: 300, y: 180, size: 110, c: '#ffe066' }], logo: { x: 300, y: 620, size: 118, stack: true } }],
  ['fundo', 'ceu-suave', { bg: { src: 'ceu.png', fx: .5, fy: .5, blur: 6, bright: .6, smooth: true }, lay: [vinh('rgba(16,34,58,.88)')] }],
  ['main', 'frase-en', { bg: { src: 'vulcao.png', fx: .5, fy: .55, bright: .75 }, lay: [fade('transparent 40%', 'rgba(16,34,58,.9)')], logo: { x: 616, y: 300, size: 160 }, txt: [{ t: 'ONE SKULL. ENDLESS SHAPES.', x: 616, y: 580, size: 52 }] }],
];
if (A.length !== 50) throw new Error('precisa de 50 artes, tem ' + A.length);

(async () => {
  const only = process.argv.slice(2).map(Number);
  const b = await chromium.launch(); const p = await b.newPage();
  await p.goto('file://' + path.join(__dirname, 'arte.html'));
  await p.evaluate(() => Promise.all([document.fonts.load('10px AM'), document.fonts.load('10px MS')]));
  for (let i = 0; i < A.length; i++) {
    if (only.length && !only.includes(i + 1)) continue;
    const [tipo, ideia, o] = A[i]; const [w, h, nome] = F[tipo];
    await p.setViewportSize({ width: w, height: h });
    await p.evaluate((o) => window.render(o), { ...o, w, h });
    // faixas de outros cenários (montagem em três mundos), por cima do fundo
    if (o.split) await p.evaluate((sp) => {
      const bg = root.querySelector('.bg'); let html = '';
      const poly = (a, z, e) => `polygon(${a + 3 - e}% 0,${z + 3 + e}% 0,${z - 3 + e}% 100%,${a - 3 - e}% 100%)`;
      for (const [src, a, z, fx] of sp) html += `<div class="lay" style="background:#10223a;clip-path:${poly(a, z, .5)}"></div><div class="bg" style="background-image:url(cap/${src});background-size:cover;background-position:${fx * 100}% 60%;clip-path:${poly(a, z, 0)}"></div>`;
      bg.insertAdjacentHTML('afterend', html);
    }, o.split);
    await p.waitForTimeout(80);
    const file = path.join(OUT, `${String(i + 1).padStart(2, '0')}_${nome}_${w}x${h}_${ideia}.png`);
    await p.screenshot({ path: file, omitBackground: !!o.transparent });
    console.log(path.basename(file));
  }
  await b.close();
})();
