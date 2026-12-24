#!/usr/bin/env node
// Grava as cenas dos trailers 1 (v4, build4.py) e 2 (trailer2.py) em PT e EN, 3 navegadores de cada vez.
// Precisa do jogo congelado no ar em BASE (padrão http://localhost:5174). Uso: node gravar_tudo.cjs [cena,...]
'use strict';
const { spawn } = require('child_process'); const fs = require('fs'); const path = require('path');
const T1 = ['world', 't_copas', 't_forja', 't_bosque', 't_ceu', 'rescue', 's_gnoll', 's_shark', 's_spider', 's_mino', 's_bat', 'x_mare', 'x_nuvem', 'x_cogumelo',
  'parry', 'reserve', 'b_spider', 'b_mino', 'b_shark', 'f_bat', 'f_bee', 'f_rota', 'loadout', 'versus', 'shop'];
const T2 = ['g_despertar', 'g_mare_alta', 'g_mastros', 'g_estouro', 'g_moinhos', 'g_pontes', 'g_lava', 'g_fuga', 'g_cogumelos', 'g_toras', 'g_desabamento',
  'g_dinamite', 'g_vitorias', 'g_ventos', 'g_castelo', 'g_rota', 'k_lagarto', 'k_goblin', 'k_gnomo', 'k_gnoll', 'g_tempestade'];
const so = process.argv[2] ? process.argv[2].split(',') : null;
const fila = [];
for (const [lang, sfx] of [['pt-BR', ''], ['en', '_en']]) {
  for (const c of T1) if (!so || so.includes(c)) fila.push(['clips.cjs', 'clips' + sfx, lang, c]);
  for (const c of T2) if (!so || so.includes(c)) fila.push(['clips2.cjs', 'clips2' + sfx, lang, c]);
}
const BASE = process.env.BASE || 'http://localhost:5174';
let feitas = 0; const total = fila.length; const falhas = [];
const um = ([script, dir, lang, c]) => new Promise((res) => {
  fs.mkdirSync(dir, { recursive: true });
  const lf = path.join(dir, `log_${c}.txt`); const out = fs.openSync(lf, 'w');
  const p = spawn(process.execPath, [script, c], { cwd: __dirname, env: { ...process.env, BASE, GAMELANG: lang, CLIPDIR: dir + '/' }, stdio: ['ignore', out, out] });
  p.on('exit', () => { fs.closeSync(out); const txt = fs.readFileSync(lf, 'utf8'); const n = fs.existsSync(path.join(dir, c)) ? fs.readdirSync(path.join(dir, c)).length : 0;
    const ruim = /FALHOU|abrir falhou|PAGEERR/.test(txt) || n === 0; if (ruim) falhas.push(`${dir}/${c}`);
    console.log(`[${++feitas}/${total}] ${dir}/${c}: ${n} quadros${ruim ? ' ATENÇÃO' : ''}`); res(); });
});
(async () => {
  const t0 = Date.now();
  await Promise.all(Array.from({ length: Number(process.env.PARALELO || 3) }, async () => { while (fila.length) await um(fila.shift()); }));
  console.log(`fim em ${Math.round((Date.now() - t0) / 60000)} min; com aviso: ${falhas.join(', ') || 'nenhuma'}`);
})();
