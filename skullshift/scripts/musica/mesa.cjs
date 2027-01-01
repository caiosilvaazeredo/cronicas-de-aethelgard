#!/usr/bin/env node
// Mesa de som: mede o equilíbrio da trilha inteira com o mesmo tocador do jogo.
//
//   node scripts/musica/mesa.cjs instrumentos     cada instrumento sozinho, na mesma frase (para acertar os ganhos)
//   node scripts/musica/mesa.cjs [tema ...]       cada música, no trecho forte e no calmo: volume total e o de cada papel
//
//   node scripts/musica/mesa.cjs --volumes [tema ...]  grava em src/game/volumes.ts o acerto de volume entre as músicas
//
//   --tenso: como na luta e na fuga (percussão a mais e todos mais fortes)
//
// Volume em LUFS aproximado (filtro K). "canto" é quanto a melodia fica acima do resto somado: abaixo de -3 ela some.
const fs = require('fs');
const http = require('http');
const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const esbuild = require(require.resolve('esbuild', { paths: [ROOT] }));
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }

const entry = `
import { Band, loadInst, glue } from './band';
import { THEMES, songFor, instrumentsFor, spaceOf, strength } from './music';
import { INSTRUMENTS, infoOf, isDrum } from './instruments';
import { ensembleOf } from './ensembles';
const sr = 22050, bank = {};
const need = (l) => Promise.all(l.map(async (i) => (bank[i] ??= await loadInst(new OfflineAudioContext(1, 1, 44100), i))));
const lufs = async (secs, play, lpHz, wet, cola) => {
  const ctx = new OfflineAudioContext(2, Math.ceil(secs * sr), sr);
  const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 60; hp.Q.value = 0.5;
  const sh = ctx.createBiquadFilter(); sh.type = 'highshelf'; sh.frequency.value = 1700; sh.gain.value = 4;
  hp.connect(sh).connect(ctx.destination);
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = lpHz; lp.Q.value = 0.4;
  lp.connect(cola ? glue(ctx, hp) : hp);
  play(new Band(ctx, bank, lp, wet));
  const b = await ctx.startRendering();
  const win = Math.floor(0.4 * sr), L = b.getChannelData(0), R = b.getChannelData(1), v = [];
  for (let i = 0; i + win <= L.length; i += win / 2) { let s = 0; for (let j = i; j < i + win; j++) s += L[j] * L[j] + R[j] * R[j]; v.push(s / win); }
  const gate = v.filter((x) => x > 1e-7), m = gate.reduce((a, x) => a + x, 0) / Math.max(1, gate.length);
  const ok = gate.filter((x) => x > m / 10);
  return ok.length ? -0.7 + 10 * Math.log10(ok.reduce((a, x) => a + x, 0) / ok.length) : -99;
};
window.lista = () => Object.entries(THEMES).flatMap(([t, th]) => [null, ...Object.keys(th.levels ?? {})].map((v) => [t, v]));
window.inst = async () => {
  const out = [];
  for (const i of ['ocarina', 'guitar', ...Object.keys(INSTRUMENTS)]) {
    await need([i]);
    const f = infoOf(i), low = i.startsWith('baixo'), heavy = f?.wide;
    if (isDrum(i)) { for (const s of bank[i]) out.push([i + ':' + s.midi, await lufs(1.2, (b) => b.play({ inst: i, midi: s.midi, time: 0.05, dur: 0.5, vel: 90 }), 5000, 0)]); continue; }
    const long = !f ? i === 'ocarina' : f.kind === 'solo' || f.kind === 'naipe';
    const notes = low || heavy ? [40, 43, 45, 47, 45, 43] : long ? [67, 69, 72, 74, 71, 67] : [55, 60, 64, 67, 72, 64];
    const lo = f?.lo ?? 53, hi = f?.hi ?? 79, step = long ? 0.5 : 0.25;
    const fix = (m) => { while (m > hi) m -= 12; while (m < lo) m += 12; return m - (low ? 0 : 0); };
    out.push([i, await lufs(4, (b) => { for (let k = 0; k * step < 3.4; k++) b.play({ inst: i, midi: low ? notes[k % 6] - 12 : fix(notes[k % 6]), time: 0.05 + k * step, dur: step * 0.95, vel: 90, lead: long }); }, 5000, 0)]);
  }
  return out;
};
window.mix = async ([t, v, tenso]) => {
  const c = songFor(t, v ?? undefined), e = ensembleOf(t, v ?? undefined);
  await need(['ocarina', 'guitar', ...instrumentsFor(t, v ?? undefined)]);
  const bars = [...c.stages.flat()].filter((b) => b.events.some((x) => x.lead));
  const sets = { forte: [...bars].sort((a, b) => b.dyn - a.dyn).slice(0, 4), calmo: [...bars].sort((a, b) => a.dyn - b.dyn).slice(0, 4) };
  const e8 = 30 / c.bpm, r = { k: v ? t + ':' + v : t, lead: e?.lead ?? 'duo' };
  // Segunda voz e dobra reforçam o canto; a resposta escrita conduz onde ninguém canta.
  for (const b of c.stages.flat()) if (!b.events.some((x) => x.lead)) for (const x of b.events) if (x.solo) x.voz = true;
  for (const b of bars) for (const x of b.events) if (x.solo && !b.events.some((l) => l.lead && l.at < x.at + x.len && l.at + l.len > x.at)) x.voz = true;
  for (const [n, set] of Object.entries(sets)) {
    const secs = set.reduce((s, b) => s + b.size * e8, 0.4);
    const run = (only, cola) => lufs(secs, (band) => { let at = 0.05; for (const b of set) { for (const x of b.events) if ((!x.layer || (tenso && x.layer === 'tense')) && only(x)) band.play({ inst: x.inst, midi: x.midi, time: at + x.at * e8, dur: x.len * e8, vel: strength(x, tenso), lead: x.lead }); at += b.size * e8; } }, c.lp ?? 3600, spaceOf(t), cola);
    const role = (x) => (x.lead ? 'canto' : isDrum(x.inst) ? 'bateria' : x.inst.startsWith('guitarra_a') || x.inst === 'guitarra_base' ? 'peso' : x.inst === e?.bass ? 'baixo' : x.inst === e?.pad?.by ? 'cama' : 'acomp');
    r[n] = { total: await run(() => true, true), canto: await run((x) => x.lead || x.voz), resto: await run((x) => !x.lead && !x.voz) };
    for (const q of ['acomp', 'baixo', 'cama', 'peso', 'bateria']) if (set.some((b) => b.events.some((x) => !x.layer && !x.lead && !x.voz && role(x) === q))) r[n][q] = await run((x) => !x.lead && !x.voz && role(x) === q);
  }
  return r;
};`;

(async () => {
  const js = (await esbuild.build({
    stdin: { contents: entry, resolveDir: path.join(ROOT, 'src/game'), loader: 'ts' }, bundle: true, format: 'iife', write: false, logLevel: 'error',
    plugins: [{ name: 'sem-jogo', setup(b) {
      b.onResolve({ filter: /\/settings$/ }, () => ({ path: 'settings', namespace: 'falso' }));
      b.onLoad({ filter: /.*/, namespace: 'falso' }, () => ({ contents: 'export const audio = () => null; export const settings = () => ({ master: 10, music: 10, sfx: 10 });' }));
    } }],
  })).outputFiles[0].text;
  const srv = http.createServer((q, r) => {
    const u = q.url.split('?')[0];
    if (u === '/') return r.end('<!doctype html><script src="/m.js"></script>');
    if (u === '/m.js') return r.writeHead(200, { 'content-type': 'text/javascript' }), r.end(js);
    const f = path.join(ROOT, 'public', path.normalize(u));
    if (!fs.existsSync(f)) return r.writeHead(404), r.end();
    fs.createReadStream(f).pipe(r);
  }).listen(0, '127.0.0.1');
  await new Promise((ok) => srv.once('listening', ok));
  const b = await chromium.launch();
  try {
    const open = async () => { const p = await b.newPage(); p.on('pageerror', (e) => console.error('erro:', e.message)); await p.goto(`http://127.0.0.1:${srv.address().port}/`); return p; };
    const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
    const tenso = process.argv.includes('--tenso');
    const grava = process.argv.includes('--volumes');
    const p0 = await open();
    if (args[0] === 'instrumentos') {
      for (const [i, v] of await p0.evaluate(() => window.inst())) console.log(i.padEnd(20), v.toFixed(1));
      return;
    }
    const jobs = (await p0.evaluate(() => window.lista())).filter(([t, v]) => !args.length || args.includes(t) || args.includes(`${t}:${v}`));
    const out = [];
    await Promise.all([p0, await open(), await open()].map(async (p) => { for (let j; (j = jobs.shift()); ) out.push(await p.evaluate((x) => window.mix(x), [...j, tenso])); }));
    if (grava) {
      // Metade da diferença até -24: a fase calma continua mais calma que a luta, só que sem obrigar a mexer no volume.
      const f = path.join(ROOT, 'src/game/volumes.ts');
      const old = Object.fromEntries([...fs.readFileSync(f, 'utf8').matchAll(/'([^']+)': ([\d.]+)/g)].map((m) => [m[1], +m[2]]));
      for (const r of out) if (r.lead !== 'duo') old[r.k] = +((old[r.k] ?? 1) * 10 ** (((-24 - r.forte.total) * 0.5) / 40)).toFixed(3);
      for (const k of Object.keys(old)) old[k] = Math.max(0.85, Math.min(1.3, old[k]));
      fs.writeFileSync(f, `/** Acerto de volume entre as músicas (multiplica a força das notas). Feito por scripts/musica/mesa.cjs --volumes. */\nexport const VOLUMES: Record<string, number> = {\n${Object.entries(old).sort().map(([k, v]) => `  '${k}': ${v},`).join('\n')}\n};\n`);
    }
    const n = (x) => (x === undefined ? '   . ' : x.toFixed(1).padStart(5));
    console.log('música'.padEnd(24), 'cantor'.padEnd(14), '| forte: total canto-resto  acomp baixo cama peso bateria (contra o canto) | calmo: total canto-resto');
    for (const r of out.sort((a, z) => a.k.localeCompare(z.k))) {
      const f = r.forte, q = r.calmo, d = (x) => n(x === undefined ? x : x - f.canto);
      console.log(r.k.padEnd(24), r.lead.padEnd(14), '|', n(f.total), n(f.canto - f.resto), ' ', d(f.acomp), d(f.baixo), d(f.cama), d(f.peso), d(f.bateria), '|', n(q.total), n(q.canto - q.resto));
    }
  } finally { await b.close(); srv.close(); }
})().catch((e) => { console.error(e); process.exit(1); });
