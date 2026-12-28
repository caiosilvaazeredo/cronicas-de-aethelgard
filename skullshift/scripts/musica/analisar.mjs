#!/usr/bin/env node
// Analisa e grava as músicas escritas em src/game/themes/ (quem compõe aqui não ouve: mede e olha).
//
//   node scripts/musica/analisar.mjs mare                 tema + todas as fases dele (resumo e avisos)
//   node scripts/musica/analisar.mjs mare shore --notas   uma fase, com cada compasso escrito
//   node scripts/musica/analisar.mjs mare shore --wav a.wav   grava o áudio com as amostras do jogo
//                                                         (2 voltas) e mede o volume por seção
// Avisos (!) são pontos a conferir com o ouvido de músico, não proibições.
import { execFileSync } from 'child_process';
import { mkdtempSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import { createRequire } from 'module';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const esbuild = createRequire(path.join(ROOT, 'package.json'))('esbuild');
const args = process.argv.slice(2);
const flag = (f) => args.includes(f);
const wavAt = args.indexOf('--wav');
const [track, level] = args.filter((a, i) => !a.startsWith('--') && (wavAt < 0 || i !== wavAt + 1));
if (!track) { console.error('Diga o tema: node scripts/musica/analisar.mjs <tema> [fase] [--notas] [--wav arquivo.wav]'); process.exit(1); }

const dir = mkdtempSync(path.join(tmpdir(), 'musica-'));
const G = path.join(ROOT, 'src/game');
const out = path.join(dir, 'm.mjs');
esbuild.buildSync({
  stdin: { contents: `export * from './score'; export { COVER } from './themes/niveis'; import * as t from './themes/${track}'; export const M = t;`, resolveDir: G, loader: 'ts' },
  bundle: true, format: 'esm', outfile: out, logLevel: 'error',
});
const m = await import(pathToFileURL(out));
const theme = Object.values(m.M).find((x) => x && x.sections);
const NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const nn = (x) => NAMES[x % 12] + (Math.floor(x / 12) - 1);

function stats(bars) {
  const on = bars.flatMap((b) => b.events.filter((e) => !e.layer));
  const lead = bars.flatMap((b, i) => b.events.filter((e) => e.lead).map((e) => ({ ...e, bar: i, abs: i * b.size + e.at, pcs: b.chordPcs, size: b.size })));
  const real = lead.filter((e) => e.len > 0.18);
  const strong = real.filter((e) => e.at < 0.1);
  let leap = 0;
  for (let i = 1; i < real.length; i++) leap = Math.max(leap, Math.abs(real[i].midi - real[i - 1].midi));
  const n = bars.length || 1;
  return {
    notas: on.length / n, forca: on.reduce((s, e) => s + (e.vel / 100) ** 2 * (e.inst === 'golpe' ? 0.6 : 1), 0) / n,
    leadBar: real.length / n, lo: Math.min(...real.map((e) => e.midi)), hi: Math.max(...real.map((e) => e.midi)),
    media: real.reduce((s, e) => s + e.midi * e.len, 0) / (real.reduce((s, e) => s + e.len, 0) || 1),
    forte: strong.length ? strong.filter((e) => e.pcs.includes(e.midi % 12)).length / strong.length : 1, leap, vazio: !real.length,
  };
}
const f1 = (x) => x.toFixed(1);
function show(id) {
  const th = m.themeFor(theme, id);
  const c = m.compile(theme, id);
  const secs = (bars) => bars.length * th.meter * 60 / c.bpm;
  console.log(`\n=== ${track}${id ? ':' + id : ' (tema)'}  tom ${NAMES[c.root % 12]}${c.minor ? 'm' : ''}  ${th.meter}/4  ${c.bpm} bpm  volta ${c.stages.map((s) => Math.round(secs(s)) + 's').join(' / ')}${id && !theme.levels?.[id] ? '  ! SEM jeito próprio' : ''}`);
  const forms = th.stages?.length ? th.stages : [th.form];
  if (th.intro) console.log(`  intro: ${th.intro.join(' ')}`);
  forms.forEach((f, i) => console.log(`  ${th.stages?.length ? `etapa ${i}` : 'forma'}: ${f.join(' ')}`));
  const used = [...new Set([...(th.intro ?? []), ...forms.flat()])];
  for (const s of used) {
    const all = [...c.intro, ...c.stages.flat()].filter((b) => b.section === s);
    const st = stats(all);
    const g = [th.sections[s].groove].flat().join('+');
    const w = [];
    if (!st.vazio) {
      if (st.hi > 77) w.push(`! melodia sobe a ${nn(st.hi)} (perto do estridente)`);
      if (st.hi > m.OCA_HI || st.lo < m.OCA_LO) w.push('! FORA da região da ocarina');
      if (st.leap > 12) w.push(`! salto de ${st.leap} semitons`);
      if (st.forte < 0.7) w.push(`! só ${Math.round(st.forte * 100)}% dos 1os tempos em nota do acorde`);
    }
    console.log(`  [${s}] ${g} dyn ${th.sections[s].dyn}  força ${f1(st.forca)}  notas/comp ${f1(st.notas)}  ${st.vazio ? 'sem melodia' : `melodia ${nn(st.lo)}..${nn(st.hi)} média ${nn(Math.round(st.media))} ${f1(st.leadBar)}/comp`}  ${w.join(' ')}`);
  }
  if (th.stages?.length) console.log(`  energia por etapa: ${c.stages.map((b) => f1(stats(b).forca)).join(' → ')}`);
  if (flag('--notas')) {
    for (const s of used) {
      const sec = th.sections[s];
      const bars = [...c.intro, ...c.stages.flat()];
      const at = bars.findIndex((b) => b.section === s);
      const cs = sec.chords.trim().split(/\s+/);
      console.log(`  -- ${s}`);
      cs.forEach((ch, i) => {
        const b = bars[at + i];
        const ld = b.events.filter((e) => e.lead).map((e) => `${nn(e.midi)}:${+e.len.toFixed(2)}@${+e.at.toFixed(1)}`).join(' ');
        const gu = b.events.filter((e) => e.inst === 'guitar' && !e.layer).map((e) => nn(e.midi)).join(' ');
        console.log(`   ${String(i + 1).padStart(2)} ${ch.padEnd(5)} (${b.chordPcs.map((p) => NAMES[p]).join('-')})  ocarina: ${ld || '-'}\n        violão: ${gu}`);
      });
    }
  }
  return { c, th };
}

if (level || !theme.levels) show(level);
else { show(undefined); for (const id of new Set([...Object.keys(theme.levels), ...(m.COVER[track] ?? [])])) show(id); }

if (wavAt >= 0) {
  const { c } = { c: m.compile(theme, level) };
  const seq = [...c.intro, ...c.stages.flatMap((b, i) => (c.stages.length > 1 ? b : [...b, ...c.alts[i]]))];
  const e8 = 60 / c.bpm / 2;
  let t = 0.1;
  const ev = [];
  const marks = [];
  for (const b of seq) {
    if (marks.at(-1)?.s !== b.section) marks.push({ s: b.section, t });
    for (const e of b.events) if (!e.layer) ev.push([e.inst, t + e.at * e8, e.midi, e.len * e8, e.vel]);
    t += b.size * e8;
  }
  const js = path.join(dir, 'ev.json');
  writeFileSync(js, JSON.stringify({ ev, marks, total: t + 1.5, lp: c.lp ?? 3600 }));
  execFileSync('python3', [path.join(ROOT, 'scripts/musica/gravar.py'), js, path.resolve(args[wavAt + 1]), path.join(ROOT, 'public/assets/sf')], { stdio: 'inherit' });
}
