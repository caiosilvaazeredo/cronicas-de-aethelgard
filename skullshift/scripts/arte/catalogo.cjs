#!/usr/bin/env node
// Catálogo da arte feita em código (skill arte-jogo): visita telas e fases para o jogo gerar as texturas,
// exporta toda textura que NÃO é um arquivo original do Tiny Swords (desenhos em Px, recolors, bakes) e
// monta pranchas por família, com as referências originais ao lado, para os validadores de arte.
//
// Uso (com o jogo no ar, de preferência uma cópia congelada):
//   node scripts/arte/catalogo.cjs --base http://localhost:5174 --saida validacao/arte/rodada-1
// Saída (fora do git): texturas/<familia>/<chave>.png, pranchas/<familia>-N.png, referencias.png, catalogo.json
'use strict';
const { chromium } = require('playwright');
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1] ?? d; };
const ROOT = path.resolve(__dirname, '..', '..');
const BASE = arg('base', 'http://localhost:5173');
const OUT = path.resolve(ROOT, arg('saida', 'validacao/arte/rodada-1'));
fs.mkdirSync(OUT, { recursive: true });

// Família de cada textura pelo nome (mesma divisão dos agentes arte-*).
const FAMILIAS = [
  ['efeitos', /^(fx_|spark|smoke|dust|guard|shift|ring|beam|bolt|shot|bullet|fireball|honey|ember_b|web_shot|bone_shot|proj|flash|glow|trail|feather|leaf|bubble|splash|star|shadow|arc|wave_b|explo|puff|crumb|confetti)/i],
  ['interface', /^(hud|ui_|btn|icon|ico_|key_|pill|badge|panel|frame|chip|heart|coin|gold$|gold_|skull_life|reserve|shop|board|chalk|map_|pin|flag_map|cursor|arrow|bar_|tab_|medal|trophy|lock)/i],
  ['mundos', /^(sky|cloud|bd_|backdrop|mount|hill|far_|mid_|sea_|water|wave|tiles_|tilemap_|ground|lava|ember_isle|island|haze|horizon|moon|sun|aurora|cave_bg|forest_bg|swamp_bg|volcano|world|vila_bg|menu_bg)/i],
  ['personagens', /(_idle|_run|_attack|_hit|_death|_walk|_jump|_avatar|_swim|_fly|_dash|^ally_|^king|^boss|minion|^shaman|^merchant|^thief|helm|crown|hat_|acc_|^combo_wing|_elite|_tint)/i],
  ['cenario', /./],
];
// Exceções que o nome engana (vêm antes das regras gerais): peças do coop por família, peças de fase
// com nome de interface/mundo e símbolos. Rótulos UUID (bakes sem chave própria) ficam fora do catálogo.
const EXCECOES = [
  ['efeitos', /^coop_(balloon|formbone|trail|link|target)/],
  ['efeitos', /^(aura|light_px|film_grain|iris_skull|boom|streak|troll_(warn|shadow|dead)|dn_(disc|ring|floor)|gift_ring|vsmoke_|ash_px)/],
  ['interface', /^(coop_mark_|coop_lives|coop_bones|coop_node_|sym_|icon_|ring_p\d|tag_p\d|life_skull|hud_|heart_)/],
  ['personagens', /^(pico|bolota|king|prince|boss)_/],
  ['mundos', /^(coop_vision|haunt_bg)$/],
  ['cenario', /^(coop_cocoon_bolota|lock_gate|lock_item|key_item|cloud_plank|ladder_|chest_|gate)/],
];
const familia = (k) => (EXCECOES.find(([, re]) => re.test(k)) || FAMILIAS.find(([, re]) => re.test(k)))[0];

(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 })).newPage();
  const erros = [];
  p.on('pageerror', (e) => erros.push(e.message));
  await p.goto(`${BASE}/?lang=pt-BR`);
  await p.waitForFunction(() => window.__skullshift?.scene.isActive('menu'), null, { timeout: 180000 });
  await p.evaluate(async () => { const m = await import('/src/game/progress.ts'); m.setFreePlay(true); const mu = await import('/src/game/music.ts'); mu.stopMusic?.(); });
  const ir = async (key, data, ms = 2500) => {
    await p.evaluate(([key, data]) => { const g = window.__skullshift; g.scene.getScenes(false).forEach((s) => (s.scene.isActive() || s.scene.isPaused()) && s.scene.key !== 'fade' && s.scene.key !== key && s.scene.stop()); g.scene.start(key, data); }, [key, data]).catch((e) => erros.push(`${key}: ${e.message}`));
    await p.waitForTimeout(ms);
  };
  // Telas fora da fase.
  for (const [k, d] of [['world', {}], ['map', { area: 'mare' }], ['map', { area: 'forja' }], ['shop', { devices: ['kb-full'] }], ['village', {}], ['journal', {}], ['maker', {}], ['loadout', { devices: ['kb-left', 'kb-right'] }]]) await ir(k, d);
  // Uma fase por mundo, chefes, voo e o final (gera recolors, enfeites, fundos e efeitos).
  const fases = ['p_vila', 'shore', 'hightide', 'deck', 'road', 'windmill', 'lilypads', 'swampedge', 'webbridge', 'darkcave', 'lavatide', 'volcano', 'mushrooms', 'gnomevillage', 'darkmine', 'treasury', 'emberclouds', 'cloudcastle', 'wingsgate', 'queen', 'sharkking', 'gnollking', 'lizardking', 'goblinking', 'gnomeking', 'plane', 'flight', 'stormflight', 'finale', 'library', 'retro'];
  const idx = await p.evaluate(async (ids) => { const { LEVELS } = await import('/src/game/level.ts'); return ids.map((id) => LEVELS.findIndex((l) => l.id === id)).filter((i) => i >= 0); }, fases);
  for (const i of idx) {
    await ir('game', { mode: 'story', devices: ['kb-full'], level: i }, 1800);
    // Anda um pouco para gerar o que aparece só mais adiante.
    await p.evaluate(() => { const s = window.__skullshift.scene.getScene('game'); const pl = s?.players?.[0]; if (pl) { pl.invulnUntil = 1e12; pl.body.reset(Math.min(s.level.width - 200, 2600), 300); } }).catch(() => {});
    await p.waitForTimeout(1200);
  }
  await ir('game', { mode: 'versus', devices: ['kb-left', 'kb-right'], loadouts: [[], []] }, 2500);
  // Coop: uma fase da dupla (porta com cadeado `lock_item`, HUD com `coop_bones`) e o mapa do coop, que
  // baixa a folha do gnomo (Bolota) e gera os ícones do mapa (`icon_lock`, `icon_check`) e as peles.
  await ir('game', { mode: 'coop', devices: ['kb-left', 'kb-right'], coop: { level: 'coop_1', diff: 'normal' } }, 3000);
  await ir('coop', { stage: 'map', devices: ['kb-left', 'kb-right'] }, 3000);

  // Arte gerada sob demanda que nenhuma visita acima garante: peças do coop, escadas de cada mundo,
  // fundos preguiçosos (lazytex) e o baú/asa do combo. Feito logo antes de listar, porque a troca de
  // fase libera o que a fase nova não usa.
  const faltou = await p.evaluate(async () => {
    const g = window.__skullshift; const sc = g.scene.getScene('coop') || g.scene.getScenes(true)[0];
    const REIS = ['boss_spider_idle', 'king_bat_idle', ...['shark', 'gnoll', 'gnome', 'torchgob', 'lizard'].map((n) => `king_${n}_idle`)];
    const falhas = [];
    const tenta = async (nome, fn) => { try { await fn(); } catch (e) { falhas.push(`${nome}: ${e.message}`); } };
    // Folhas baixadas sob demanda (gnomo da Bolota, aranha e morcego dos chefes): baixa e espera antes de gerar.
    await tenta('folhas', async () => {
      const lz = await import('/src/game/lazytex.ts'); const ids = ['gnome', 'spider', 'bat', 'troll'];
      lz.queueBeasts(sc, ids);
      if (sc.load.list.size > 0 || sc.load.totalToLoad > 0) await new Promise((res) => { sc.load.once('complete', res); sc.load.start(); });
      lz.finishBeasts(ids);
    });
    await tenta('coopart', async () => { const m = await import('/src/game/coopart.ts'); m.makeCoopArt(sc); });
    await tenta('marcadores', async () => { const m = await import('/src/game/coopart.ts'); if (typeof m.makeMarkerArt === 'function') m.makeMarkerArt(sc); });
    await tenta('coophud', async () => { const m = await import('/src/ui/coophud.ts'); m.makeCoopBones(sc); });
    await tenta('escadas', async () => {
      const { ladderPalette } = await import('/src/game/secrets.ts'); const { makeLadder } = await import('/src/ui/pixelart.ts');
      for (const t of ['tilemap', 'tiles_forest', 'tiles_cave', 'tiles_mine', 'tiles_prairie', 'tiles_sand', 'tiles_ship', 'tiles_sky', 'tiles_swamp', 'tiles_volcano']) makeLadder(sc, ladderPalette(t));
    });
    await tenta('combo', async () => { const m = await import('/src/game/propart.ts'); m.makeComboArt(sc); });
    await tenta('lazytex', async () => { const m = await import('/src/game/lazytex.ts'); for (const k of ['volcano_bg', 'cave_bg', 'sky_high', 'haunt_bg', 'sky', ...REIS]) m.makeLazy(k); });
    const cart = await import('/src/game/coopart.ts').catch(() => ({ COOP_TEXTURES: [] }));
    const { COOP_TEXTURES } = cart;
    const marcas = typeof cart.makeMarkerArt === 'function' ? ['ring_p1', 'ring_p2', 'tag_p1', 'tag_p2'] : [];
    const quer = [...COOP_TEXTURES, ...marcas, 'volcano_bg', 'cave_bg', 'sky_high', 'haunt_bg', 'combo_wing', 'chest_base', 'chest_lid', 'gate', 'gate_top', 'lock_item', 'coop_bones', 'coop_bones_p', 'icon_lock', 'icon_check', ...REIS];
    for (const k of quer) if (!g.textures.exists(k)) falhas.push(`textura ausente: ${k}`);
    return falhas;
  }).catch((e) => [`sob demanda: ${e.message}`]);
  erros.push(...faltou);

  // Exporta as texturas geradas (canvas) e as que não vieram de um arquivo de imagem.
  const lista = await p.evaluate(() => {
    const T = window.__skullshift.textures; const out = [];
    for (const key of T.getTextureKeys()) {
      const t = T.get(key); const src = t.source?.[0]; const img = src?.image;
      if (!img) continue;
      if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(key)) continue;
      // Só o que foi desenhado em código (canvas): recolors, Px, bakes. Imagens carregadas são os originais do Tiny Swords.
      if (!(img instanceof HTMLCanvasElement)) continue;
      out.push({ key, w: src.width, h: src.height, frames: Object.keys(t.frames).length - 1, tipo: img instanceof HTMLCanvasElement ? 'canvas' : (img.constructor?.name || '?') });
    }
    return out;
  });
  const dirT = path.join(OUT, 'texturas');
  for (const it of lista) {
    it.familia = familia(it.key);
    const url = await p.evaluate((key) => {
      const t = window.__skullshift.textures.get(key); const img = t.source[0].image;
      try { if (img instanceof HTMLCanvasElement) return img.toDataURL('image/png'); const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; c.getContext('2d').drawImage(img, 0, 0); return c.toDataURL('image/png'); } catch (e) { return null; }
    }, it.key).catch(() => null);
    if (!url) continue;
    fs.mkdirSync(path.join(dirT, it.familia), { recursive: true });
    const f = path.join(dirT, it.familia, it.key.replace(/[^\w.-]+/g, '_') + '.png');
    fs.writeFileSync(f, Buffer.from(url.split(',')[1], 'base64'));
    it.arquivo = path.relative(OUT, f);
  }
  fs.writeFileSync(path.join(OUT, 'catalogo.json'), JSON.stringify({ base: BASE, data: new Date().toISOString(), erros, texturas: lista }, null, 1));
  await b.close();

  // Pranchas por família e referências do Tiny Swords (Python + PIL).
  const py = spawnSync('python3', ['-I', path.join(__dirname, 'pranchas.py'), OUT, path.join(ROOT, 'public/assets')], { encoding: 'utf8' });
  console.log(py.stdout || '', py.stderr || '');
  const porFam = lista.reduce((m, t) => ((m[t.familia] = (m[t.familia] || 0) + 1), m), {});
  console.log(`texturas geradas: ${lista.length}`, JSON.stringify(porFam), `erros: ${erros.length}`);
})();
