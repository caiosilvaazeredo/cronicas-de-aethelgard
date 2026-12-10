/**
 * Base comum dos testes de navegador (Playwright).
 *
 * - Sobe o jogo em http://localhost:5173 (ou URL=...).
 * - Imagens que faltam em public/assets (os sprites do Tiny Swords nao vao para o git) viram
 *   imagens de reserva geradas na hora, no tamanho certo de quadro e com o numero certo de
 *   quadros. Assim o jogo abre inteiro numa maquina sem os sprites (CI, nuvem). Com os sprites
 *   importados, nada muda: so o que da 404 e trocado. STUB=0 desliga.
 * - Bloqueia a busca das fases editadas no GitHub (o teste nao depende da internet). NET=1 libera.
 * - Junta erros da pagina, erros do console e texturas que faltaram.
 */
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const ROOT = path.resolve(__dirname, '../..');
const URL = process.env.URL || 'http://localhost:5173/';

// ---------- PNG minimo (RGBA, sem dependencias) ----------
const CRC = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
/** Quadros com contorno escuro, miolo colorido e faixa transparente embaixo (como os sprites reais). */
function stubPng(w, h, fw, fh, seed) {
  const rgb = [(seed * 97) % 200 + 40, (seed * 57) % 200 + 40, (seed * 31) % 200 + 40];
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    const row = y * (w * 4 + 1);
    raw[row] = 0;
    for (let x = 0; x < w; x++) {
      const fx = x % fw, fy = y % fh;
      // Figura ocupa o meio do quadro (deixa margem transparente como a arte original).
      const mx = fw * 0.25, my = fh * 0.2, bx = fw * 0.75, by = fh * 0.8;
      let a = 0, r = 0, g = 0, b = 0;
      if (fx >= mx && fx < bx && fy >= my && fy < by) {
        const edge = fx < mx + 2 || fx >= bx - 2 || fy < my + 2 || fy >= by - 2;
        [r, g, b] = edge ? [0x1d, 0x1a, 0x2b] : rgb;
        a = 255;
      }
      const o = row + 1 + x * 4;
      raw[o] = r; raw[o + 1] = g; raw[o + 2] = b; raw[o + 3] = a;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

// ---------- Tamanhos: lidos do codigo do jogo ----------
let CHARS = null;
/** frame e numero de quadros de cada folha de personagem, lidos de src/game/characters.ts. */
function charSheets() {
  if (CHARS) return CHARS;
  CHARS = {};
  const src = fs.readFileSync(path.join(ROOT, 'src/game/characters.ts'), 'utf8');
  const re = /^ {2}([a-z][a-z0-9_]*): \{\n([\s\S]*?)^ {2}\},?$/gm;
  let m;
  while ((m = re.exec(src))) {
    const body = m[2];
    const frame = Number((/\bframe: (\d+)/.exec(body) || [])[1] || 192);
    const parts = {};
    for (const p of ['idle', 'run', 'attack', 'guard', 'dead', 'hit']) {
      const pm = new RegExp(`\\b${p}: \\{ n: (\\d+)`).exec(body);
      if (pm) parts[p] = Number(pm[1]);
    }
    const sheets = /attackSheets: \[([\s\S]*?)\]/.exec(body);
    if (sheets) for (const s of sheets[1].matchAll(/key: '([^']+)', n: (\d+)/g)) parts[`@${s[1]}`] = Number(s[2]);
    CHARS[m[1]] = { frame, parts };
  }
  return CHARS;
}
const FX = { fx_dust1: [40, 8], fx_dust2: [66, 10], fx_boom1: [74, 8], fx_boom2: [154, 10], fx_fire1: [66, 8], fx_fire2: [66, 10], fx_fire3: [66, 12], fx_splash: [100, 9] };
/** [largura, altura, quadroL, quadroA] da reserva para um caminho em assets/. */
function stubSize(rel) {
  const base = path.basename(rel, '.png');
  const dir = rel.split('/').slice(-2, -1)[0];
  if (dir === 'chars') {
    if (base.endsWith('_avatar')) return [256, 256, 256, 256];
    const C = charSheets();
    for (const [id, d] of Object.entries(C)) {
      const n = d.parts[`@${base}`];
      if (n) return [d.frame * n, d.frame, d.frame, d.frame];
      if (base.startsWith(`${id}_`)) {
        const part = base.slice(id.length + 1).replace(/^raw_/, '');
        const n2 = d.parts[part] || 8;
        return [d.frame * n2, d.frame, d.frame, d.frame];
      }
    }
    if (base === 'bone' || base === 'acorn') return [64 * 8, 64, 64, 64];
    if (base === 'harpoon') return [64, 16, 64, 16];
    if (base === 'shaman_idle' || base === 'shaman_attack') return [192 * 8, 192, 192, 192];
    return [192 * 8, 192, 192, 192];
  }
  if (dir === 'fx') {
    if (FX[base]) return [FX[base][0] * FX[base][1], FX[base][0], FX[base][0], FX[base][0]];
    if (base === 'dust') return [64 * 8, 64, 64, 64];
    return [192 * 8, 192, 192, 192];
  }
  if (dir === 'terrain') {
    if (base === 'tilemap' || base.startsWith('tiles_')) return [576, 384, 64, 64];
    if (base.startsWith('water_rocks')) return [64 * 16, 64, 64, 64];
    if (base.startsWith('bush')) return [128 * 8, 128, 128, 128];
    if (base.startsWith('tree')) return [192 * 8, 256, 192, 256];
    if (base === 'water_foam') return [192 * 16, 192, 192, 192];
    if (base.startsWith('cloud')) return [256, 128, 256, 128];
    return [64, 64, 64, 64];
  }
  if (dir === 'res') {
    if (base.startsWith('sheep')) return [128 * 8, 128, 128, 128];
    if (base === 'tree') return [192 * 8, 192, 192, 192];
    return [64, 64, 64, 64];
  }
  if (dir === 'extra') {
    if (base === 'goblin_hut') return [768 * 4, 256, 768, 256];
    if (base === 'fish_hut' || base === 'cave_mouth') return [192 * 8, 192, 192, 192];
    return [192, 256, 192, 256];
  }
  if (dir === 'bld') return [192, 256, 192, 256];
  return [128, 128, 128, 128];
}

const cache = new Map();
function stubFor(rel) {
  if (!cache.has(rel)) {
    const [w, h, fw, fh] = stubSize(rel);
    let seed = 7;
    for (const ch of rel) seed = (seed * 31 + ch.charCodeAt(0)) % 9973;
    cache.set(rel, stubPng(w, h, fw, fh, seed));
  }
  return cache.get(rel);
}

/**
 * Prepara uma pagina: reserva de imagens, bloqueio do GitHub e coleta de erros.
 * Devolve { errors, stubbed } (listas que vao enchendo).
 */
async function prepare(page, opts = {}) {
  const errors = [];
  const stubbed = new Set();
  const ignore = opts.ignore || [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message} @ ${(e.stack || '').split('\n').slice(1, 3).join(' | ')}`));
  page.on('console', (m) => {
    if (m.type() !== 'error') return;
    const t = m.text();
    if (/Failed to load resource|404|ERR_FAILED|net::/.test(t)) return; // arquivos que faltam: conferidos a parte
    if (ignore.some((r) => r.test(t))) return;
    errors.push(`console: ${t.slice(0, 300)}`);
  });
  if (process.env.NET !== '1') {
    await page.route(/raw\.githubusercontent\.com|api\.github\.com|firebase|googleapis/, (r) => r.fulfill({ status: 404, body: '' }));
  }
  if (process.env.STUB !== '0') {
    await page.route(/\/assets\/.*\.png(\?.*)?$/, async (route) => {
      const u = new URL(route.request().url());
      const rel = decodeURIComponent(u.pathname).replace(/^.*?\/assets\//, 'assets/');
      const onDisk = path.join(ROOT, 'public', rel);
      if (fs.existsSync(onDisk)) return route.continue();
      stubbed.add(rel);
      return route.fulfill({ status: 200, contentType: 'image/png', body: stubFor(rel) });
    });
  }
  return { errors, stubbed };
}

/** Abre o jogo e espera o menu. */
async function openGame(page, query = '', timeout = 240000) {
  await page.goto(URL + (query ? (query.startsWith('?') ? query : `?${query}`) : ''));
  await page.waitForFunction(() => window.__skullshift?.scene?.isActive('menu'), null, { timeout });
}

/** Chaves de textura pedidas e que nao existiam (o Phaser usa __MISSING). */
async function watchMissing(page) {
  await page.evaluate(() => {
    if (window.__missing) return;
    window.__missing = new Set();
    const tm = window.__skullshift.textures;
    const orig = tm.get.bind(tm);
    tm.get = (k) => {
      if (k != null && typeof k === 'string' && k !== '__MISSING' && k !== '__DEFAULT' && k !== '__WHITE' && !tm.exists(k)) window.__missing.add(k);
      return orig(k);
    };
  });
}
const missing = (page) => page.evaluate(() => [...(window.__missing || [])]);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const LAUNCH = { args: ['--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] };

module.exports = { prepare, openGame, watchMissing, missing, sleep, LAUNCH, URL, ROOT, stubSize, stubPng };
