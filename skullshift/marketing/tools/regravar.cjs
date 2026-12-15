#!/usr/bin/env node
// Regrava as cenas do trailer v2 com o jogo atual e monta o trailer em PT e EN.
// Roda em Windows, macOS ou Linux. Precisa de: Node 18+, ffmpeg e Python 3 no PATH,
// sprites importados (scripts/import-assets.sh) e fontes geradas (scripts/build-font.py).
//
// Uso (dentro de skullshift/marketing/tools):
//   node regravar.cjs                 grava tudo (cenas PT e EN, cartelas, música) e monta
//   node regravar.cjs --so-montar     só monta de novo com o que já foi gravado
//   node regravar.cjs --cenas parry,versus   regrava só essas cenas e monta
//   node regravar.cjs --contra 120    quadro em que começa o contra-ataque na cena "parry" (padrão 105)
//   node regravar.cjs --paralelo 2    quantos navegadores gravam ao mesmo tempo (padrão 3)
//
// Resultado: out/skullshift_trailer_v2_{pt,en}_1080p60.mp4 (cheio) e
// ../trailer/skullshift_trailer_v3_{pt,en}_1080p60_leve.mp4 (comprimido), mais out/relatorio.txt.
'use strict';
const { spawn, spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const TOOLS = __dirname;
const ROOT = path.resolve(TOOLS, '..', '..'); // skullshift/
const WIN = process.platform === 'win32';
const PORT = 5174;
const BASE = `http://localhost:${PORT}`;

// Cenas que a v2 usa (build2.py). "menu" e "finale" ficam de fora: a v2 não tem tela inicial nem luta final.
const CENAS = ['world', 't_mare', 't_forja', 't_bosque', 't_ceu', 'rescue', 's_gnoll', 's_shark', 's_spider', 's_mino', 's_bat',
  'parry', 'reserve', 'b_spider', 'b_mino', 'b_shark', 'f_bat', 'f_bee', 'loadout', 'versus', 'shop'];
const LANGS = [{ id: 'pt', game: 'pt-BR', dir: 'clips' }, { id: 'en', game: 'en', dir: 'clips_en' }];

const arg = (name) => { const i = process.argv.indexOf(name); return i < 0 ? undefined : process.argv[i + 1]; };
const flag = (name) => process.argv.includes(name);
const SO_MONTAR = flag('--so-montar');
const SO_CENAS = arg('--cenas') ? arg('--cenas').split(',').map((s) => s.trim()).filter(Boolean) : null;
const CONTRA = Number(arg('--contra') ?? 105);
const PARALELO = Math.max(1, Number(arg('--paralelo') ?? 3));

const rel = [];
const log = (s) => { console.log(s); rel.push(s); };
const fim = (msg, code = 1) => { log(msg); salvarRelatorio(); process.exit(code); };
function salvarRelatorio() { fs.mkdirSync(path.join(TOOLS, 'out'), { recursive: true }); fs.writeFileSync(path.join(TOOLS, 'out', 'relatorio.txt'), rel.join('\n') + '\n'); }

const run = (cmd, args, opts = {}) => spawnSync(cmd, args, { stdio: 'inherit', shell: WIN, ...opts });
const ok = (cmd, args) => { try { return spawnSync(cmd, args, { stdio: 'ignore', shell: WIN }).status === 0; } catch { return false; } };
const npx = WIN ? 'npx.cmd' : 'npx';
const npm = WIN ? 'npm.cmd' : 'npm';

function checar() {
  const [maj] = process.versions.node.split('.').map(Number);
  if (maj < 18) fim(`Node ${process.versions.node} é antigo: instale o Node 18 ou mais novo.`);
  if (!ok('ffmpeg', ['-version'])) fim('Não achei o ffmpeg no PATH. Instale (https://ffmpeg.org/download.html) e rode de novo.');
  const py = ['python3', 'python', 'py'].find((p) => ok(p, ['--version']));
  if (!py) fim('Não achei o Python 3 no PATH. Instale e rode de novo.');
  if (!fs.existsSync(path.join(ROOT, 'public', 'assets', 'chars'))) fim('Faltam os sprites do Tiny Swords: rode scripts/import-assets.sh antes.');
  if (!fs.existsSync(path.join(ROOT, 'public', 'fonts', 'anak-manja-pt.ttf'))) fim('Faltam as fontes: rode python3 scripts/build-font.py antes.');
  if (!fs.existsSync(path.join(ROOT, 'node_modules', 'phaser'))) {
    log('Instalando as dependências do jogo (npm ci)...');
    if (run(npm, ['ci'], { cwd: ROOT }).status !== 0) fim('npm ci falhou.');
  }
  if (!SO_MONTAR) {
    let temPw = true; try { require.resolve('playwright', { paths: [TOOLS] }); } catch { temPw = false; }
    if (!temPw) {
      log('Instalando o Playwright no projeto, sem mexer no package.json (npm i --no-save playwright)...');
      if (run(npm, ['i', '--no-save', 'playwright'], { cwd: ROOT }).status !== 0) fim('Não consegui instalar o Playwright.');
    }
    log('Baixando o Chromium do Playwright (só na primeira vez)...');
    if (run(npx, ['playwright', 'install', 'chromium'], { cwd: ROOT }).status !== 0) fim('Não consegui baixar o Chromium.');
  }
  return py;
}

// Cópia congelada do jogo: o servidor de desenvolvimento recarrega a página quando um arquivo muda,
// então as gravações usam uma cópia que ninguém mexe enquanto grava.
let vite = null; let copia = null;
async function subirServidor() {
  copia = fs.mkdtempSync(path.join(os.tmpdir(), 'skullshift-congelado-'));
  const fora = new Set(['node_modules', 'marketing', 'dist', 'desktop', '.git']);
  for (const nome of fs.readdirSync(ROOT)) {
    if (fora.has(nome)) continue;
    fs.cpSync(path.join(ROOT, nome), path.join(copia, nome), { recursive: true });
  }
  fs.symlinkSync(path.join(ROOT, 'node_modules'), path.join(copia, 'node_modules'), 'junction');
  log(`Cópia congelada do jogo em ${copia}`);
  vite = spawn(npx, ['vite', '--port', String(PORT), '--strictPort'], { cwd: copia, shell: WIN, stdio: ['ignore', 'pipe', 'pipe'] });
  let saida = ''; vite.stdout.on('data', (d) => (saida += d)); vite.stderr.on('data', (d) => (saida += d));
  for (let t = 0; t < 120; t++) {
    try { const r = await fetch(BASE); if (r.ok) { log(`Jogo no ar em ${BASE}`); return; } } catch {}
    if (vite.exitCode !== null) break;
    await new Promise((r) => setTimeout(r, 1000));
  }
  fim(`O servidor do jogo não subiu na porta ${PORT}. Feche o que estiver usando essa porta e rode de novo.\n${saida.slice(-2000)}`);
}
function derrubarServidor() {
  if (vite && vite.exitCode === null) { if (WIN) spawnSync('taskkill', ['/pid', String(vite.pid), '/T', '/F'], { stdio: 'ignore' }); else vite.kill(); }
  if (copia) { try { fs.unlinkSync(path.join(copia, 'node_modules')); } catch {} try { fs.rmSync(copia, { recursive: true, force: true }); } catch {} }
}
process.on('exit', derrubarServidor);
process.on('SIGINT', () => process.exit(130));

function node(script, args, env, logFile) {
  return new Promise((res) => {
    const out = logFile ? fs.openSync(logFile, 'w') : 'inherit';
    const p = spawn(process.execPath, [script, ...args], { cwd: TOOLS, env: { ...process.env, BASE, ...env }, stdio: ['ignore', out, out] });
    p.on('exit', (code) => { if (logFile) fs.closeSync(out); res(code); });
  });
}

async function gravarCenas() {
  const cenas = SO_CENAS ?? CENAS;
  const fila = [];
  for (const L of LANGS) { fs.mkdirSync(path.join(TOOLS, L.dir), { recursive: true }); for (const c of cenas) fila.push([L, c]); }
  log(`Gravando ${fila.length} cenas (${cenas.length} por idioma), ${PARALELO} de cada vez...`);
  const falhas = []; let feitas = 0;
  const trabalhador = async () => {
    while (fila.length) {
      const [L, c] = fila.shift();
      const lf = path.join(TOOLS, L.dir, `log_${c}.txt`);
      await node('clips.cjs', [c], { GAMELANG: L.game, CLIPDIR: L.dir + '/' }, lf);
      const txt = fs.readFileSync(lf, 'utf8');
      const quadros = fs.existsSync(path.join(TOOLS, L.dir, c)) ? fs.readdirSync(path.join(TOOLS, L.dir, c)).length : 0;
      const falhou = /FALHOU|abrir falhou|PAGEERR/.test(txt) || quadros === 0;
      feitas++;
      log(`  [${feitas}] ${L.id} ${c}: ${quadros} quadros${falhou ? ' (ATENÇÃO: veja ' + path.relative(TOOLS, lf) + ')' : ''}`);
      if (falhou) falhas.push(`${L.id} ${c}`);
    }
  };
  await Promise.all(Array.from({ length: PARALELO }, trabalhador));
  return falhas;
}

async function gravarMusica() {
  log('Gravando a música do jogo (toca em tempo real, cerca de 1 minuto)...');
  if (await node('audio2.cjs', [], {}, path.join(TOOLS, 'out', 'log_musica.txt')) !== 0 || !fs.existsSync(path.join(TOOLS, 'music2.webm')))
    return log('  A música não gravou (veja out/log_musica.txt). O trailer sai sem som novo.');
  run('ffmpeg', ['-loglevel', 'error', '-y', '-i', 'music2.webm', '-ar', '48000', 'music2.wav'], { cwd: TOOLS });
  log('  música ok (music2.wav)');
}

async function gerarCartelas() {
  log('Gerando as cartelas de título e avatar (PT e EN)...');
  for (const s of ['cards.cjs', 'cards_guide.cjs']) if (await node(s, [], {}, path.join(TOOLS, 'out', `log_${s}.txt`)) !== 0) fim(`${s} falhou: veja out/log_${s}.txt`);
  log('  cartelas ok');
}

function montar(py) {
  for (const L of LANGS) {
    log(`Montando o trailer ${L.id.toUpperCase()} (contra-ataque a partir do quadro ${CONTRA})...`);
    if (run(py, ['build2.py', L.id, String(CONTRA)], { cwd: TOOLS }).status !== 0) fim(`A montagem em ${L.id} falhou. Alguma cena saiu curta: veja os avisos acima.`);
    const cheio = path.join(TOOLS, 'out', `skullshift_trailer_v2_${L.id}_1080p60.mp4`);
    const leve = path.resolve(TOOLS, '..', 'trailer', `skullshift_trailer_v3_${L.id}_1080p60_leve.mp4`);
    run('ffmpeg', ['-loglevel', 'error', '-y', '-i', cheio, '-c:v', 'libx264', '-preset', 'slow', '-crf', '20', '-maxrate', '6M', '-bufsize', '12M',
      '-pix_fmt', 'yuv420p', '-c:a', 'copy', '-movflags', '+faststart', leve], { cwd: TOOLS });
    log(`  ${path.relative(TOOLS, cheio)} e ${path.relative(TOOLS, leve)}`);
  }
}

(async () => {
  const t0 = Date.now();
  log(`Regravação do trailer v2, ${new Date().toISOString()}`);
  const py = checar();
  fs.mkdirSync(path.join(TOOLS, 'out'), { recursive: true });
  let falhas = [];
  if (!SO_MONTAR) {
    await subirServidor();
    if (!SO_CENAS) await gravarMusica();
    falhas = await gravarCenas();
    derrubarServidor(); vite = null; copia = null;
    if (!SO_CENAS) await gerarCartelas();
  }
  if (falhas.length) log(`Cenas com aviso: ${falhas.join(', ')}. Elas podem ter saído diferentes do ensaio.`);
  montar(py);
  log(`Pronto em ${Math.round((Date.now() - t0) / 60000)} min.`);
  log('Para revisão, mande os dois arquivos ../trailer/skullshift_trailer_v3_*_leve.mp4 e out/relatorio.txt.');
  salvarRelatorio();
})().catch((e) => fim('Erro: ' + (e.stack || e)));
