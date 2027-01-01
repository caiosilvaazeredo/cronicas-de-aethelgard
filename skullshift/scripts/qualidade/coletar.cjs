#!/usr/bin/env node
// Coletor de evidências do sistema de qualidade (ver docs/qualidade/PLANO.md §4 e a skill qualidade-jogo).
// Junta dados do jogo, medidas de game feel, relatórios dos robôs jogadores e capturas de menus e fases,
// para os 15 testadores lerem sem abrir o navegador.
//
// Uso (com o jogo rodando, de preferência uma cópia congelada):
//   node scripts/qualidade/coletar.cjs --base http://localhost:5175 --saida validacao/qualidade/rodada-1
//   [--so dados,sensacao,telas,fases,robos] [--fases id1,id2] [--segundos 6] [--repeticoes 3]
//   [--anterior validacao/qualidade/rodada-N]  (R5-03: compara as fases paradas com a coleta anterior)
//   Só a comparação, sobre uma coleta pronta: --so comparar --anterior rodada-4 --saida validacao/qualidade/rodada-5
// Saída (fora do git): dados.json, sensacao.json, capturas/, robos/, erros.txt, resumo.md
'use strict';
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1] ?? d; };
const ROOT = path.resolve(__dirname, '..', '..');
const BASE = arg('base', 'http://localhost:5173');
const OUT = path.resolve(ROOT, arg('saida', 'validacao/qualidade/rodada-1'));
const SO = arg('so', 'dados,sensacao,telas,fases,robos').split(',');
// 20 s por fase: com 6 s os robôs só viam o começo de cada fase (rodada 1).
const SECS = Number(arg('segundos', 20));
const FASES = arg('fases', null);
// R5-03: coleta anterior (caminho a partir da raiz, ou só "rodada-N" dentro de validacao/qualidade).
const ANTERIOR = (() => {
  const a = arg('anterior', null);
  if (!a) return null;
  const d = path.resolve(ROOT, a);
  return fs.existsSync(d) ? d : path.resolve(ROOT, 'validacao/qualidade', a);
})();
fs.mkdirSync(OUT, { recursive: true });
const erros = [];
const log = (s) => { console.log(s); fs.appendFileSync(path.join(OUT, 'resumo.md'), s + '\n'); };

async function abrir(viewport = { width: 1280, height: 720 }, fake = false) {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport, deviceScaleFactor: 1 })).newPage();
  p.on('pageerror', (e) => erros.push(`[pageerror] ${e.message}`));
  p.on('console', (m) => m.type() === 'error' && erros.push(`[console] ${m.text()}`));
  await p.goto(`${BASE}/?lang=pt-BR`);
  await p.waitForFunction(() => window.__skullshift?.scene.isActive('menu'), null, { timeout: 180000 });
  await p.evaluate(async () => { const m = await import('/src/game/progress.ts'); m.setFreePlay(true); const mu = await import('/src/game/music.ts'); mu.stopMusic?.(); });
  if (fake) { await p.clock.install(); await p.clock.pauseAt(new Date(Date.now() + 500)); }
  return { b, p };
}
const passo = (p, n) => p.clock.runFor(16 * n);

// ---------- dados do jogo ----------
async function dados() {
  const { b, p } = await abrir();
  const d = await p.evaluate(async () => {
    const cfg = await import('/src/config.ts');
    const ch = await import('/src/game/characters.ts');
    const lv = await import('/src/game/level.ts');
    const ar = await import('/src/game/areas.ts');
    const up = await import('/src/game/upgrades.ts');
    const pr = await import('/src/game/progress.ts');
    const bt = await import('/src/data/beats.ts');
    const pick = (o, ks) => Object.fromEntries(ks.filter((k) => o[k] !== undefined).map((k) => [k, o[k]]));
    const formas = Object.fromEntries(Object.entries(ch.ITEM_TO_CHAR).map(([item, id]) => {
      const c = ch.CHARS[id] ?? {}; return [id, { item, ...pick(c, ['speed', 'hp', 'head', 'scale', 'jump', 'ranged', 'swim', 'fly', 'climb']), melee: c.melee, attack: c.attack, ability: c.ability }];
    }));
    const MECH = ['sea', 'field', 'puzzle', 'haunt', 'winds', 'shmup', 'boss', 'swamp', 'ember', 'undersea', 'dungeon', 'trial', 'secret', 'bonus', 'clearToAdvance', 'triggers', 'chests'];
    const fases = lv.LEVELS.map((l, i) => {
      const inim = {}; const itens = [];
      (l.screens || []).forEach((s, k) => { for (const e of s.enemies || []) inim[e[1]] = (inim[e[1]] || 0) + 1; for (const it of s.storyItems || []) itens.push(`${k}:${it[1]}`); });
      const falas = (bt.BEATS[l.id] || []);
      return { i, id: l.id, nome: l.name, cenarios: (l.screens || []).length, mecanismos: MECH.filter((m) => l[m]), inimigos: inim, itens, placas: (l.screens || []).filter((s) => s.sign).length, falas: falas.length, falaMaior: Math.max(0, ...falas.map((f) => String(f[2] || '').length)), intro: (l.intro || '').length };
    });
    const areas = (ar.AREAS || []).map((a) => pick(a, ['id', 'name', 'levels', 'king', 'boss', 'unlock']));
    const xp = Array.from({ length: 20 }, (_, k) => pr.xpForLevel?.(k + 1));
    return { config: pick(cfg, ['GRAVITY', 'JUMP_V', 'GUARD_WALK_SPEED', 'INVULN_TIME', 'TILE', 'W', 'H', 'FLOOR_Y']), formas, fases, areas, empório: up.UPGRADES.map((u) => pick(u, ['id', 'name', 'price', 'desc', 'kind'])), xp };
  }).catch((e) => ({ erro: e.message }));
  fs.writeFileSync(path.join(OUT, 'dados.json'), JSON.stringify(d, null, 1));
  log(`- dados.json: ${d.fases ? d.fases.length + ' fases, ' + Object.keys(d.formas).length + ' formas' : 'ERRO ' + d.erro}`);
  await b.close();
}

// ---------- medidas de game feel (relógio falso, quadros de 16 ms) ----------
async function sensacao() {
  const { b, p } = await abrir({ width: 1280, height: 720 }, true);
  const out = {};
  // Fase plana da Oficina, sem inimigos: só o lutador.
  const idx = await p.evaluate(async () => {
    const m = await import('/src/maker/store.ts'); const sl = await import('/src/maker/slot.ts');
    const lv = m.blankLevel('campo', 'Medidas'); delete lv.ed.screens[0].sign; sl.setMakerReturn(null);
    return sl.mountMaker(lv.uid, lv.ed, lv.name);
  });
  const start = async (extra = {}) => {
    await p.evaluate(([idx, extra]) => { const g = window.__skullshift; g.scene.getScenes(false).forEach((s) => s.scene.key !== 'game' && s.scene.isActive() && s.scene.stop()); g.scene.start('game', { mode: 'story', devices: ['kb-full'], level: idx, ...extra }); }, [idx, extra]);
    await passo(p, 260);
    await p.evaluate(() => { const s = window.__skullshift.scene.getScene('game'); s.players[0].invulnUntil = 1e12; s.beatQueue = []; s.beatBusyUntil = 1e12; });
  };
  const st = () => p.evaluate(() => { const s = window.__skullshift.scene.getScene('game'); const pl = s.players[0]; return { x: pl.x, feet: pl.feet, vx: pl.body.velocity.x, vy: pl.body.velocity.y, on: pl.onGround, char: pl.def.id }; });
  const amostra = async (n, fn) => { const r = []; for (let i = 0; i < n; i++) { if (fn) await fn(i); await passo(p, 1); r.push(await st()); } return r; };
  try {
    await start();
    // Pulo: toque curto e segurado.
    for (const [nome, segura] of [['pulo_curto', 2], ['pulo_segurado', 40]]) {
      await passo(p, 30); const s0 = await st();
      const r = await amostra(90, async (i) => { if (i === 0) await p.keyboard.down('w'); if (i === segura) await p.keyboard.up('w'); });
      const ap = r.reduce((m, x, i) => (x.feet < r[m].feet ? i : m), 0);
      const pousa = r.findIndex((x, i) => i > ap && x.on);
      out[nome] = { altura_px: Math.round(s0.feet - r[ap].feet), apice_s: +((ap + 1) * 0.016).toFixed(3), queda_s: pousa > 0 ? +((pousa - ap) * 0.016).toFixed(3) : null, total_s: pousa > 0 ? +((pousa + 1) * 0.016).toFixed(3) : null };
      await p.keyboard.up('w'); await passo(p, 30);
    }
    // Pulo duplo.
    { const s0 = await st(); const r = await amostra(100, async (i) => { if (i === 0 || i === 18) await p.keyboard.down('w'); if (i === 3 || i === 40) await p.keyboard.up('w'); });
      out.pulo_duplo = { altura_px: Math.round(s0.feet - Math.min(...r.map((x) => x.feet))) }; await passo(p, 30); }
    // Corrida, pique, aceleração e freio.
    for (const [nome, sh] of [['corrida', false], ['pique', true]]) {
      if (sh) await p.keyboard.down('Shift');
      const r = await amostra(50, async (i) => { if (i === 0) await p.keyboard.down('d'); });
      const top = Math.max(...r.map((x) => Math.abs(x.vx)));
      const ate = r.findIndex((x) => Math.abs(x.vx) >= top * 0.9);
      await p.keyboard.up('d'); const f = await amostra(30);
      const para = f.findIndex((x) => Math.abs(x.vx) < 5);
      out[nome] = { vel_px_s: Math.round(top), aceleracao_s: +((ate + 1) * 0.016).toFixed(3), freio_s: +((para + 1) * 0.016).toFixed(3) };
      if (sh) await p.keyboard.up('Shift');
      await p.evaluate(() => { const s = window.__skullshift.scene.getScene('game'); s.players[0].body.reset(300, 400); }); await passo(p, 30);
    }
    // Coyote time: anda para fora de um degrau e tenta pular logo depois de sair do chão.
    out.coyote_codigo = await p.evaluate(async () => { const src = await (await fetch('/src/game/Fighter.ts')).text(); const m = src.match(/coyote[^\n]{0,80}/i); return m ? m[0] : 'não encontrado no Fighter.ts'; });
    out.buffer_codigo = await p.evaluate(async () => { const src = await (await fetch('/src/game/Fighter.ts')).text(); const m = src.match(/(jumpBuffer|bufferJump|buffer)[^\n]{0,80}/i); return m ? m[0] : 'não encontrado no Fighter.ts'; });
    // Golpe: quadros do aperto até o golpe acertar um alvo parado.
    await p.evaluate(() => { const s = window.__skullshift.scene.getScene('game'); const pl = s.players[0]; pl.body.reset(400, 400); });
    await passo(p, 30);
    const alvo = await p.evaluate(() => { const s = window.__skullshift.scene.getScene('game'); const pl = s.players[0]; const f = s.spawnEnemy('goblin', pl.x + 70, pl.feet); f.armor = 5; const ai = s.enemies[s.enemies.length - 1].ai; const o = ai.read.bind(ai); ai.read = (...a) => ({ ...o(...a), move: 0, attack: false, jump: false, guard: false }); return true; }).catch((e) => e.message);
    if (alvo === true) {
      await passo(p, 20);
      const a0 = await p.evaluate(() => window.__skullshift.scene.getScene('game').enemies.at(-1).f.armor);
      await p.keyboard.down('j'); let q = -1;
      for (let i = 0; i < 40; i++) { await passo(p, 1); if (i === 2) await p.keyboard.up('j'); const a = await p.evaluate(() => window.__skullshift.scene.getScene('game').enemies.at(-1).f.armor); if (a < a0) { q = i + 1; break; } }
      out.golpe_ate_acertar = q > 0 ? { quadros: q, s: +(q * 0.016).toFixed(3) } : 'não acertou em 40 quadros';
    } else out.golpe_ate_acertar = `não deu para criar alvo: ${alvo}`;
    out.contra_janela_ms = await p.evaluate(async () => { const src = await (await fetch('/src/game/Fighter.ts')).text(); const m = src.match(/PARRY_MS = (\d+)/); return m ? Number(m[1]) : null; });
    // Transformação: do aperto até a forma nova poder agir.
    await p.evaluate(() => { const s = window.__skullshift.scene.getScene('game'); for (const e of s.enemies) e.f.kill?.('hit', 1); const pl = s.players[0]; s.spawnItem(pl.x, 'bone', false, 0, undefined, pl.feet); });
    await passo(p, 10); await p.keyboard.down('e');
    let t = -1, livre = -1;
    for (let i = 0; i < 200; i++) { await passo(p, 1); if (i === 3) await p.keyboard.up('e'); const s = await p.evaluate(() => { const g = window.__skullshift.scene.getScene('game'); return { c: g.players[0].def.id, cut: !!g.cutscene, frozen: !g.physics.world.isPaused ? false : true }; }); if (t < 0 && s.c !== 'skull') t = i + 1; if (t > 0 && !s.cut && !s.frozen) { livre = i + 1; break; } }
    out.transformacao = { troca_quadros: t, controle_volta_quadros: livre, controle_volta_s: livre > 0 ? +(livre * 0.016).toFixed(3) : null };
  } catch (e) { out.erro = e.message; }
  fs.writeFileSync(path.join(OUT, 'sensacao.json'), JSON.stringify(out, null, 1));
  log(`- sensacao.json: ${Object.keys(out).join(', ')}`);
  await b.close();
}

// ---------- telas de menus e modos (1280x720 e 1080x1920) ----------
async function telas() {
  const dir = path.join(OUT, 'capturas', 'telas'); fs.mkdirSync(dir, { recursive: true });
  // [nome do arquivo, cena, dados, pausa?]. Pausa: abre uma fase e o menu de pausa por cima.
  const TELAS = [['menu', 'menu', {}], ['menu_modos', 'menu', { stage: 'modes' }], ['slots', 'slots', {}], ['world', 'world', {}], ['map', 'map', { area: 'mare' }], ['shop', 'shop', { devices: ['kb-full'] }], ['journal', 'journal', {}], ['settings', 'settings', {}], ['remap', 'remap', {}], ['controls', 'controls', {}], ['howto', 'howto', { mode: 'versus', devices: ['kb-left', 'kb-right'] }], ['loadout', 'loadout', { devices: ['kb-left', 'kb-right'] }], ['maker', 'maker', {}], ['village', 'village', {}], ['online', 'online', {}],
    ['coop_dupla', 'coop', { stage: 'team', devices: ['kb-left', 'kb-right'] }], ['coop_mapa', 'coop', { stage: 'map', devices: ['kb-left', 'kb-right'] }], ['pausa', 'game', { mode: 'story', devices: ['kb-full'], level: 0 }, true]];
  for (const [vw, vh, tag] of [[1280, 720, 'paisagem'], [1080, 1920, 'retrato']]) {
    const { b, p } = await abrir({ width: vw, height: vh });
    for (const [nome, key, data, pausa] of TELAS) {
      try {
        await p.evaluate(([key, data]) => { const g = window.__skullshift; // Não para a própria cena que vai abrir: parar e iniciar no mesmo quadro deixa a tela vazia (menu preto).
        g.scene.getScenes(false).forEach((s) => (s.scene.isActive() || s.scene.isPaused()) && s.scene.key !== 'fade' && s.scene.key !== key && s.scene.stop()); g.scene.start(key, data); }, [key, data]);
        // O menu demora mais (vila animada, título): espera mais nele.
        await p.waitForTimeout(key === 'menu' ? 6000 : key === 'game' ? 4000 : 2200);
        if (pausa) {
          await p.evaluate(() => { window.__skullshift.scene.getScene('ui')?.openPause?.(); });
          await p.waitForTimeout(800);
        }
        await p.screenshot({ path: path.join(dir, `${nome}_${tag}.jpg`), type: 'jpeg', quality: 80 });
      } catch (e) { erros.push(`[tela ${nome} ${tag}] ${e.message.split('\n')[0]}`); }
    }
    await b.close();
  }
  log(`- capturas/telas: ${fs.readdirSync(dir).length} imagens`);
}

// ---------- fases: uma por mundo, chefes e voo (usa o capturador da validação) ----------
function rodar(cmd, args, opts = {}) { return new Promise((res) => { const pr = spawn(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'], ...opts }); let o = ''; pr.stdout.on('data', (d) => (o += d)); pr.stderr.on('data', (d) => (o += d)); pr.on('exit', (c) => res({ c, o })); }); }
async function fases() {
  const lista = FASES || 'p_vila,shore,hightide,road,windmill,lilypads,webbridge,lavatide,mushrooms,darkmine,emberclouds,wingsgate,queen,volcano,sharkking,gnollking,lizardking,goblinking,plane,stormflight,finale';
  const r = await rodar(process.execPath, [path.join(ROOT, 'scripts/validar/capturar.cjs'), '--fases', lista, '--base', BASE, '--saida', path.relative(ROOT, path.join(OUT, 'fases'))], { cwd: ROOT });
  fs.writeFileSync(path.join(OUT, 'fases_log.txt'), r.o);
  log(`- fases (capturador): saída ${r.c}, ${lista.split(',').length} fases em fases/`);
  // Voo: o capturador comum teleporta um corpo que o voo não usa. Estes dois mostram tiro, tropa e chefe, e medem
  // os toques de um robô parado e de um que desvia (voo/medidas.txt).
  if (!FASES) {
    const voo = path.join(OUT, 'voo');
    const [f, m] = await Promise.all([
      rodar(process.execPath, [path.join(ROOT, 'scripts/voo/capturar.cjs'), '--base', BASE, '--saida', voo, '--so', 'fase,chefe'], { cwd: ROOT }),
      rodar(process.execPath, [path.join(ROOT, 'scripts/voo/medir.cjs'), '--base', BASE, '--saida', path.join(OUT, 'voo.json')], { cwd: ROOT }),
    ]);
    fs.writeFileSync(path.join(voo, 'medidas.txt'), m.o + (f.c ? '\nCAPTURAS: ' + f.o : ''));
    log(`- voo: capturas (saída ${f.c}) e medidas (saída ${m.c}) em voo/ e voo.json`);
  }
}

// ---------- robôs jogadores em todas as fases ----------
// R4-12: a varredura toda é a rodada 0 (semente fase × 7919 + 0). As fases abaixo ganham as rodadas 1 e 2,
// e o aceite delas vale pela mediana das 3 (robos/mediana.json e mediana.txt).
const REPETE = [
  // mundos 1–2 (Maré e Pradaria)
  'shore', 'crabs', 'hightide', 'wreck', 'deck', 'undersea', 'floodgates', 'masts', 'reef', 'sharkking',
  'road', 'key1', 'stampede', 'gun1', 'boneyard', 'farm', 'tallgrass', 'caravan', 'windmill', 'gnollking',
  // citadas nos aceites da rodada 4 (R4-02 a R4-06, R4-11)
  'woods', 'mineentry', 'swampedge', 'gnomeking', 'goblinking', 'lizardking',
  'forgegate', 'chase', 'key3', 'lavatide', 'geysers', 'forgegun', 'obsidian', 'anvil', 'magma', 'volcano',
  'moss', 'cloudcastle',
  // R5-03: as fases da picareta e as paradas novas da rodada 5
  'key2', 'key4', 'key5', 'mushrooms',
  // R5-05 (a Pradaria comparada com a Lagoa), R5-06 e R5-07 (arenas "limpe a área")
  'lilypads', 'swamptide', 'poisonmarsh', 'fisherman', 'deeplagoon', 'swampgun', 'mangrove', 'lizardvillage',
  'treetops', 'treasury', 'wingcastle', 'gnomevillage',
];
const REPS = Number(arg('repeticoes', 3));
const mediana = (a) => { const o = [...a].sort((x, y) => x - y); const n = o.length; return n ? (n % 2 ? o[(n - 1) / 2] : (o[n / 2 - 1] + o[n / 2]) / 2) : null; };
/** Junta rel_<perfil>.json (rodada 0) e rel_<perfil>_r<k>.json por fase: mediana, máximo e causas. */
function juntarRepeticoes(dir, perfis) {
  const out = {};
  for (const pf of perfis) {
    const runs = [];
    for (let k = 0; k < REPS; k++) {
      const f = path.join(dir, k ? `rel_${pf}_r${k}.json` : `rel_${pf}.json`);
      if (fs.existsSync(f)) runs.push(JSON.parse(fs.readFileSync(f, 'utf8')));
    }
    const porFase = {};
    for (const run of runs) for (const r of run) (porFase[r.id] ??= []).push(r);
    out[pf] = Object.fromEntries(Object.entries(porFase).map(([id, rs]) => {
      const mortes = rs.map((r) => r.mortes);
      // Causas por rodada, somadas e em mediana (hazard separado de hit, R4-02).
      const nomes = [...new Set(rs.flatMap((r) => Object.keys(r.causas?.causes ?? {})))];
      const causas = Object.fromEntries(nomes.map((c) => [c, mediana(rs.map((r) => r.causas?.causes?.[c] ?? 0))]));
      const hot = {};
      for (const r of rs) for (const h of r.causas?.hot ?? []) hot[h.from] = [...(hot[h.from] ?? []), h.n];
      const vidas = rs.map((r) => r.vidasNaArena).filter((v) => v !== null && v !== undefined);
      return [id, {
        // Mortes (o aceite conta só estas) e feridas do mar (R4-02: tiram vida, não matam), em colunas à parte.
        n: rs.length, mortes, mortesMed: mediana(mortes), mortesMax: Math.max(...mortes),
        feridas: rs.map((r) => r.feridas ?? 0), feridasMed: mediana(rs.map((r) => r.feridas ?? 0)),
        // R5-09: vidas gastas (mortes + feridas) por rodada, e onde cada ferida aconteceu.
        vidasMed: mediana(rs.map((r) => r.mortes + (r.feridas ?? 0))),
        listaFeridas: rs.map((r) => r.listaFeridas ?? []),
        progressoMed: mediana(rs.map((r) => r.progresso)), causasMed: causas,
        // Trechos de 320 px: mediana de mortes em cada um (0 nas rodadas em que não apareceu).
        hotMed: Object.fromEntries(Object.entries(hot).map(([x, ns]) => [x, mediana([...ns, ...Array(rs.length - ns.length).fill(0)])]).filter(([, n]) => n > 0)),
        vidasNaArena: vidas.length ? vidas : undefined,
      }];
    }));
  }
  fs.writeFileSync(path.join(dir, 'mediana.json'), JSON.stringify(out, null, 1));
  const linhas = ['perfil       fase            n  mortes(med/max)  feridas(med)  vidas(med)  progresso  causas(med)            vidasNaArena'];
  for (const [pf, fases] of Object.entries(out))
    for (const [id, r] of Object.entries(fases)) if (r.n > 1)
      linhas.push(`${pf.padEnd(12)} ${id.padEnd(15)} ${r.n}  ${String(r.mortesMed).padStart(5)}/${String(r.mortesMax).padEnd(9)} ${String(r.feridasMed).padStart(12)}  ${String(r.vidasMed).padStart(10)}  ${String(r.progressoMed).padStart(8)}%  ${JSON.stringify(r.causasMed).padEnd(22)} ${r.vidasNaArena ? r.vidasNaArena.join(',') : ''}`);
  fs.writeFileSync(path.join(dir, 'mediana.txt'), linhas.join('\n') + '\n');
  return out;
}
// ---------- R5-03: fases novas paradas e quedas grandes, contra a coleta anterior ----------
const PARADO = (r) => r.travadoMax >= 8 && r.progresso < 15; // a mesma regra do resumo.py
const lerJson = (f) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null);
/** Progresso por perfil e fase: a mediana das repetições, se houver, senão a rodada 0. */
function progressos(dir, perfis) {
  const med = lerJson(path.join(dir, 'mediana.json')) ?? {};
  const out = {};
  for (const pf of perfis) {
    out[pf] = {};
    for (const r of lerJson(path.join(dir, `rel_${pf}.json`)) ?? []) out[pf][r.id] = r.progresso;
    for (const [id, m] of Object.entries(med[pf] ?? {})) if (m.n > 1) out[pf][id] = m.progressoMed;
  }
  return out;
}
/** Fases paradas de uma coleta: pelo rel_<perfil>.json (rodada 0) ou, sem ele, pelo resumo.txt. */
function paradas(dir, perfis) {
  const st = {};
  let achou = false;
  for (const pf of perfis) {
    const rel = lerJson(path.join(dir, `rel_${pf}.json`));
    if (!rel) continue;
    achou = true;
    for (const r of rel) if (PARADO(r)) (st[r.id] ??= []).push(pf);
  }
  if (achou) return st;
  const txt = fs.existsSync(path.join(dir, 'resumo.txt')) ? fs.readFileSync(path.join(dir, 'resumo.txt'), 'utf8') : '';
  const bloco = txt.split('POUCO PROGRESSO E PARADO')[1] ?? '';
  for (const m of bloco.matchAll(/^- (\S+) \[(.*)\]$/gm)) st[m[1]] = m[2].split(',').map((x) => x.trim().replace(/'/g, ''));
  return st;
}
function comparar(dir, perfis) {
  if (!ANTERIOR) return;
  const ant = path.join(ANTERIOR, 'robos');
  const agora = paradas(dir, perfis);
  const antes = paradas(ant, perfis);
  const novas = Object.entries(agora).filter(([id]) => !antes[id]).map(([id, ps]) => `${id} [${ps.join(', ')}]`);
  const pa = progressos(ant, perfis);
  const pn = progressos(dir, perfis);
  const quedas = [];
  for (const pf of perfis) for (const [id, v] of Object.entries(pn[pf])) {
    const v0 = pa[pf]?.[id];
    if (v0 !== undefined && v0 - v >= 40) quedas.push(`${id} ${pf} ${v0}→${v}`);
  }
  const topo = [`FASES NOVAS PARADAS: ${novas.length ? novas.join('; ') : 'nenhuma'}`,
    `QUEDA GRANDE: ${quedas.length ? quedas.join('; ') : 'nenhuma'}`,
    `(comparado com ${path.relative(ROOT, ANTERIOR)})`, ''];
  const f = path.join(dir, 'resumo.txt');
  // Rodar de novo troca o topo antigo, sem empilhar.
  const resto = (fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '').split('\n');
  while (resto.length && /^(FASES NOVAS PARADAS:|QUEDA GRANDE:|\(comparado com )/.test(resto[0])) resto.shift();
  while (resto.length && resto[0] === '') resto.shift();
  fs.writeFileSync(f, topo.join('\n') + '\n' + resto.join('\n'));
  log(`- comparar: ${topo[0]} | ${quedas.length} quedas grandes (contra ${path.relative(ROOT, ANTERIOR)})`);
}
async function compararPronto() { comparar(path.join(OUT, 'robos'), ['agressivo', 'cauteloso', 'explorador']); }

async function robos() {
  const dir = path.join(OUT, 'robos'); fs.mkdirSync(dir, { recursive: true });
  const perfis = ['agressivo', 'cauteloso', 'explorador'];
  // Com --fases, os robôs só jogam essas (as mesmas nas 3 rodadas).
  const env = { ...process.env, BASE, ...(FASES ? { FASES } : {}) };
  await Promise.all(perfis.map((pf) => rodar(process.execPath, [path.join(ROOT, 'scripts/bots/bot.cjs'), pf, String(SECS), '0', '0', pf, '0'], { cwd: dir, env })
    .then((r) => fs.writeFileSync(path.join(dir, `log_${pf}.txt`), r.o))));
  const r = await rodar('python3', [path.join(ROOT, 'scripts/bots/resumo.py')], { cwd: dir });
  // As fases coop_* não entram na varredura solo do bot.cjs (pedem dupla).
  fs.writeFileSync(path.join(dir, 'resumo.txt'), r.o + '\ncoop: medido por scripts/coop (robôs de dupla; ver docs/coop/TESTES-v1.md)\n');
  // Rodadas 1..REPS-1, só nas fases de REPETE (ou nas de --fases). O resumo.py lê só a rodada 0 acima.
  const rep = { ...env, FASES: FASES || REPETE.join(',') };
  for (let k = 1; k < REPS; k++)
    await Promise.all(perfis.map((pf) => rodar(process.execPath, [path.join(ROOT, 'scripts/bots/bot.cjs'), pf, String(SECS), '0', '0', `${pf}_r${k}`, String(k)], { cwd: dir, env: rep })
      .then((r) => fs.writeFileSync(path.join(dir, `log_${pf}_r${k}.txt`), r.o))));
  juntarRepeticoes(dir, perfis);
  comparar(dir, perfis);
  log(`- robos: ${perfis.join(', ')} (${SECS} s por fase, ${REPS} rodadas com semente); resumo em robos/resumo.txt, mediana em robos/mediana.txt`);
}

(async () => {
  // Só a comparação (--so comparar) não apaga o resumo.md da coleta pronta.
  if (SO.join() === 'comparar') { await compararPronto(); return; }
  fs.writeFileSync(path.join(OUT, 'resumo.md'), `# Evidências da rodada (${new Date().toISOString()})\n\nBase: ${BASE}\n\n`);
  for (const [k, fn] of [['dados', dados], ['sensacao', sensacao], ['telas', telas], ['fases', fases], ['robos', robos]]) {
    if (!SO.includes(k)) continue;
    const t0 = Date.now();
    try { await fn(); } catch (e) { erros.push(`[${k}] ${e.message}`); log(`- ${k}: ERRO ${e.message.split('\n')[0]}`); }
    log(`  (${k}: ${Math.round((Date.now() - t0) / 1000)} s)`);
  }
  fs.writeFileSync(path.join(OUT, 'erros.txt'), [...new Set(erros)].join('\n') + '\n');
  log(`- erros.txt: ${new Set(erros).size} erros distintos`);
})();
