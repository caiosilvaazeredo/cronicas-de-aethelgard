#!/usr/bin/env node
// Grava uma música em WAV com o MESMO tocador do jogo (src/game/band.ts) e mede o volume por seção.
//
//   node scripts/musica/gravar.cjs <tema> <fase|-> <saida.wav> [--tenso] [--calmo] [--segundos 60] [--seco]
//
// Toca a introdução e duas voltas (com etapas: cada etapa uma vez). Precisa do Playwright (NODE_PATH).
const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const esbuild = require(require.resolve('esbuild', { paths: [ROOT] }));
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }

const args = process.argv.slice(2);
const opt = (f) => { const i = args.indexOf(f); return i < 0 ? undefined : args[i + 1]; };
const [track, level, out] = args;
if (!out) { console.error('Uso: gravar.cjs <tema> <fase|-> <saida.wav> [--tenso|--calmo] [--segundos N] [--seco]'); process.exit(1); }
const mood = args.includes('--tenso') ? 'tense' : args.includes('--calmo') ? 'calm' : 'normal';
const max = Number(opt('--segundos') ?? 0);

const entry = `
import { Band, loadBank } from './band';
import { THEMES, spaceOf } from './music';
import { compile } from './score';
import { menuSong } from './themes/menu';
window.render = async ({ track, level, mood, max, dry }) => {
  const c = track === 'menu' ? menuSong() : compile(THEMES[track], level);
  const seq = [...c.intro, ...c.stages.flatMap((b, i) => (c.stages.length > 1 ? b : [...b, ...c.alts[i]]))];
  const e8 = 60 / (c.bpm * (mood === 'tense' ? 1.08 : 1)) / 2;
  const sr = 44100;
  let total = seq.reduce((s, b) => s + b.size * e8, 0.1);
  if (max) total = Math.min(total, max);
  const ctx = new OfflineAudioContext(2, Math.ceil((total + 2.5) * sr), sr);
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass'; lp.frequency.value = c.lp ?? 3600; lp.Q.value = 0.4; lp.connect(ctx.destination);
  const band = new Band(ctx, await loadBank(ctx), lp, dry ? 0 : spaceOf(track));
  const marks = [];
  let t = 0.1;
  for (const b of seq) {
    if (t > total - 0.05) break;
    if (marks.at(-1)?.s !== b.section) marks.push({ s: b.section, t });
    for (const e of b.events) {
      const on = mood === 'calm' ? e.layer === 'calm' : e.layer !== 'calm' && (e.layer !== 'tense' || mood === 'tense');
      if (on) band.play({ inst: e.inst, midi: e.midi, time: t + e.at * e8, dur: e.len * e8, vel: mood === 'tense' && e.inst !== 'ocarina' ? Math.min(127, Math.round(e.vel * 1.15)) : e.vel, lead: e.lead });
    }
    t += b.size * e8;
  }
  const buf = await ctx.startRendering();
  const [L, R] = [buf.getChannelData(0), buf.getChannelData(1)];
  let peak = 0;
  for (let i = 0; i < L.length; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
  const k = 1 / Math.max(1, peak);
  const pcm = new Int16Array(L.length * 2);
  for (let i = 0; i < L.length; i++) { pcm[2 * i] = L[i] * k * 32000; pcm[2 * i + 1] = R[i] * k * 32000; }
  const db = marks.map((m, i) => {
    const a = Math.floor(m.t * sr), z = Math.floor(Math.min(marks[i + 1]?.t ?? t, total) * sr);
    let s = 0;
    for (let j = a; j < z; j++) s += L[j] * L[j] + R[j] * R[j];
    return { ...m, db: 10 * Math.log10(s / Math.max(1, 2 * (z - a)) + 1e-12) };
  });
  const bytes = new Uint8Array(pcm.buffer);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 32768) bin += String.fromCharCode(...bytes.subarray(i, i + 32768));
  return { peak, db, b64: btoa(bin) };
};`;

(async () => {
  const js = (await esbuild.build({
    stdin: { contents: entry, resolveDir: path.join(ROOT, 'src/game'), loader: 'ts' },
    bundle: true, format: 'iife', write: false, logLevel: 'error',
    // As configurações do jogo puxam telas e idiomas: aqui basta um volume fixo.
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
    const p = await b.newPage();
    p.on('pageerror', (e) => console.error('erro na página:', e.message));
    await p.goto(`http://127.0.0.1:${srv.address().port}/`);
    const r = await p.evaluate((o) => window.render(o), { track, level: level === '-' ? undefined : level, mood, max, dry: args.includes('--seco') });
    const pcm = Buffer.from(r.b64, 'base64');
    const h = Buffer.alloc(44);
    h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22);
    h.writeUInt32LE(44100, 24); h.writeUInt32LE(176400, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
    fs.writeFileSync(out, Buffer.concat([h, pcm]));
    console.log(`pico ${r.peak.toFixed(2)} (acima de 1,0 satura no jogo com volume no máximo)`);
    for (const m of r.db) console.log(`  ${m.t.toFixed(1).padStart(6)}s ${m.s.padEnd(12)} ${(m.db - r.db[0].db).toFixed(1).padStart(5)} dB  ${'#'.repeat(Math.max(1, Math.round(20 + 2 * (m.db - r.db[0].db))))}`);
  } finally {
    await b.close();
    srv.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
