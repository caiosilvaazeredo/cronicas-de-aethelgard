const R = require('./rec.cjs');
const which = process.argv.slice(2);
const G = "window.__skullshift.scene.getScene('game')";
const game = (r, lv, extra = {}) => r.start('game', { mode: 'story', devices: ['kb-full'], level: lv, ...extra });
const C = {
  async menu(r) { await r.start('menu'); await r.skip(20); await r.rec('menu', 420); },
  async world(r) { await r.start('world'); await r.skip(40); await r.rec('world', 200); },
};
// passeio pelos mundos (bloco 2)
for (const [name, lv, ch] of [['t_mare', 27, 'skull'], ['t_forja', 48, 'skull'], ['t_bosque', 59, 'skull'], ['t_ceu', 81, 'skull']])
  C[name] = async (r) => { await game(r, lv); await r.skip(170); let st; await r.rec(name, 220, async (i) => { st = await r.fighter(i, { hop: 45 }); }); console.log(name, JSON.stringify(st)); };
// transformações (bloco 3)
for (const [name, lv, item, fly] of [['s_gnoll', 33, 'bone'], ['s_shark', 31, 'harpoon'], ['s_spider', 3, 'web'], ['s_mino', 46, 'horn'], ['s_bat', 87, 'wing', true]])
  C[name] = async (r) => {
    await game(r, lv); await r.skip(260);
    // Longe da placa do começo (tile 1–3), para o balão da transformação não ficar por cima dela.
    await jump(r, 0, 5);
    await pick(r, item, 80);
    let st, picked = -1;
    await hush(r);
    await r.rec(name, 260, async (i) => {
      await hush(r);
      if (picked < 0) { st = await r.hero(); if (i === 0) await r.p.keyboard.down('d'); if (i === 28) { await r.p.keyboard.up('d'); await r.p.keyboard.down('e'); } if (st.char !== 'skull') { picked = i; await r.p.keyboard.up('e'); } return; }
      if (i < picked + 70) { st = await r.hero(); return; }
      st = await r.fighter(i, { hop: fly ? 0 : 50 });
      if (fly && i % 6 === 0) await r.tap('w');
    });
    console.log(name, JSON.stringify(st));
  };
// Transformações novas (trailer v4): começa depois da frase de abertura da fase (some em ~3,6 s) e
// longe das placas, para nenhum texto ficar por cima de outro.
const tileX = (r, sc, t) => r.ev(([sc, t]) => window.__skullshift.scene.getScene('game').level.tileX(sc, t), [sc, t]);
// Pula para outro cenário: derruba os inimigos dos cenários anteriores (a barreira "limpe a área" cai)
// e põe o herói no chão firme mais perto do tile pedido.
const jump = async (r, sc, t) => {
  await r.ev((sc) => { const s = window.__skullshift.scene.getScene('game'); const pl = s.players[0]; for (const e of s.enemies ?? []) if (e.f.alive && e.f.team !== pl.team && s.level.screenOf(e.f.x) <= sc) e.f.kill?.('hit', 1); }, sc);
  await r.skip(40);
  await r.ev(([sc, t]) => { const s = window.__skullshift.scene.getScene('game'); const pl = s.players[0]; const x = s.level.tileX(sc, t);
    const firme = (xx) => { const v = s.level.groundY?.(xx); return v != null && s.level.groundY?.(xx - 24) === v && s.level.groundY?.(xx + 24) === v ? v : null; };
    let gx = x, gy = null; for (const d of [0, 32, -32, 64, -64, 128, -128, 192, -192, 256, -256]) { const v = firme(x + d); if (v != null && firme(x + d + 100) === v) { gx = x + d; gy = v; break; } }
    pl.body.reset(gx, (gy ?? 300) - 60); pl.protect(300); }, [sc, t]);
  await r.skip(150); // a câmera chega
  await hush(r);
};
// Sem falas da história nem dicas por cima da cena (as frases de cada bloco já contam o que é).
const hush = (r) => r.ev(() => { const s = window.__skullshift.scene.getScene('game'); s.beatQueue = []; s.beatBusyUntil = 1e12; if (s.quip) { s.quip.close(); s.quip = undefined; } });
const pick = async (r, item, dx = 130) => r.ev(([item, dx]) => { const s = window.__skullshift.scene.getScene('game'); const pl = s.players[0]; s.spawnItem(pl.x + dx, item, false, 0, undefined, dx === 0 ? pl.feet : undefined); }, [item, dx]);
const shiftIn = (name, lv, item, at, frames, after, dx = 80) => async (r) => {
  await game(r, lv); await r.skip(260);
  if (at) await jump(r, at[0], at[1]);
  let st, picked = -1;
  await hush(r);
  await r.rec(name, frames, async (i) => {
    await hush(r);
    // O item nasce já com o herói onde ele está (na Maré Alta ele pode ter renascido no alto do pilar).
    if (i === 0) await pick(r, item, dx);
    if (picked < 0) { st = await r.hero(); if (i === 0 && dx > 0) await r.p.keyboard.down('d'); if (i === 0 && dx === 0) await r.p.keyboard.down('e'); if (i === 28) { await r.p.keyboard.up('d'); await r.p.keyboard.down('e'); } if (st.char !== 'skull') { picked = i; await r.p.keyboard.up('e'); } return; }
    if (i < picked + 70) { st = await r.hero(); return; }
    st = after ? await after(r, i - picked - 70, st) : await r.fighter(i, { hop: 50 });
  });
  console.log(name, JSON.stringify(st));
};
// Maré Alta (cenários 3 e 4): vira tubarão e encara a maré
// Maré Alta (cenários 3 e 4): pega o arpão da própria fase (no tablado alto) e vira tubarão com a maré subindo
C.x_mare = async (r) => {
  await game(r, 25); await r.skip(260);
  await r.ev(() => { const s = window.__skullshift.scene.getScene('game'); const pl = s.players[0]; for (const e of s.enemies) if (e.f.alive && s.level.screenOf(e.f.x) < 2) e.f.kill('hit', 1); });
  await r.skip(40);
  // Fica um pouco à esquerda do arpão, no mesmo tablado.
  await r.ev(() => { const s = window.__skullshift.scene.getScene('game'); const pl = s.players[0]; const it = s.items.find((i) => i.active && i.kind === 'harpoon'); pl.body.reset(it.sprite.x - 70, it.floor - 60); pl.protect(300); });
  await r.skip(150); await hush(r);
  let st, picked = -1;
  await r.rec('x_mare', 300, async (i) => {
    await hush(r);
    if (picked < 0) { st = await r.hero(); if (i === 0) await r.p.keyboard.down('d'); if (i === 12) { await r.p.keyboard.up('d'); await r.p.keyboard.down('e'); } if (st.char !== 'skull') { picked = i; await r.p.keyboard.up('e'); } return; }
    if (i < picked + 70) { st = await r.hero(); return; }
    st = await r.fighter(i, { hop: 50 });
  });
  console.log('x_mare', JSON.stringify(st));
};
// Cogumelos Saltitantes (cenário 2): gnomo pula no cogumelo e sobe a parede
C.x_cogumelo = shiftIn('x_cogumelo', 54, 'acorn', [1, 1], 280, async (r, k) => { if (k === 0) { await r.p.keyboard.down('d'); } return r.hero(); });
// Castelo nas Nuvens (cenários 5 e 6): asas para atravessar o abismo e aranha para escalar a muralha
C.x_nuvem = async (r) => {
  await game(r, 84); await r.skip(260);
  await jump(r, 4, 1);
  const log = []; let st; let phase = 0;
  await r.rec('x_nuvem', 480, async (i) => {
    await hush(r);
    st = await r.hero();
    const kb = r.p.keyboard;
    if (phase === 0) { // anda até as asas (tile 4) e pega
      if (i === 0) { await pick(r, 'wing', 70); await kb.down('d'); }
      if (i === 10) { await kb.up('d'); await kb.down('e'); }
      if (st.char !== 'skull') { await kb.up('e'); phase = 1; r._t = i; }
    } else if (phase === 1) { // morcego: corre e voa por cima do abismo
      if (i === r._t + 50) { await kb.down('d'); await kb.down('Shift'); }
      // Só sai do chão na beira do abismo (tile 5): o voo dura pouco.
      if (i > r._t + 50 && !r._w && st.x > (await tileX(r, 4, 5)) - 20) { await kb.down('w'); r._w = true; }
      if (st.screen >= 5 && st.on && st.x > (await tileX(r, 5, 2))) { await kb.up('w'); await kb.up('d'); await kb.up('Shift'); phase = 2; r._t = i; }
    } else if (phase === 2) { // pega a teia (tile 5 do cenário 5)
      if (i === r._t + 4) { await pick(r, 'web', 70); await kb.down('d'); }
      if (i === r._t + 14) { await kb.up('d'); await kb.down('e'); }
      if (st.char === 'spider') { await kb.up('e'); phase = 3; r._t = i; }
    } else if (i === r._t + 40) await kb.down('d'); // aranha: escala a muralha
    if (i % 20 === 0) log.push([i, phase, st.char, Math.round(st.x), Math.round(st.feet), st.screen]);
  });
  console.log('x_nuvem', JSON.stringify(log));
};
// voo na Rota dos Céus
C.f_rota = async (r) => {
  await r.ev(async () => { (await import('/src/game/progress.ts')).setPact('bat'); });
  await game(r, 88); await r.skip(5);
  // Sem a plaquinha de instruções do voo: ficava embaixo da etiqueta do trailer no canto de cima.
  await r.ev(() => { const s = window.__skullshift.scene.getScene('game'); if (s.shmup) s.shmup.showHint = () => {}; });
  await r.skip(195);
  await r.ev(() => { const s = window.__skullshift.scene.getScene('game'); if (s.shmup) s.shmup.hits = () => false; });
  await r.p.keyboard.down('j');
  await r.rec('f_rota', 300, async (i) => { const k = Math.floor(i / 40) % 4; if (i % 40 === 0) { await r.p.keyboard.up('w'); await r.p.keyboard.up('s'); if (k === 0) await r.p.keyboard.down('w'); if (k === 2) await r.p.keyboard.down('s'); } if (i % 90 === 60) await r.tap('k'); });
};
// Copas das Árvores no lugar do navio (bloco 2 da v4)
C.t_copas = async (r) => { await game(r, 55); await r.skip(170); let st; await r.rec('t_copas', 220, async (i) => { st = await r.fighter(i, { hop: 45 }); }); console.log('t_copas', JSON.stringify(st)); };
// Oficina de fases (modo de criação): fases de exemplo guardadas no navegador, no idioma da gravação.
const EN = (process.env.GAMELANG || 'pt-BR') === 'en';
const seedMaker = (r) => r.ev(async (en) => {
  const m = await import('/src/maker/store.ts');
  for (const l of m.makerLevels()) m.removeMaker(l.uid);
  const mk = (name, style, f) => { const lv = m.blankLevel(style, name); delete lv.ed.screens[0].sign; f(lv); m.putMaker(lv); return lv; };
  const a = mk(en ? 'Winged Goblin Bridge' : 'Ponte do Goblin Alado', 'campo', (lv) => {
    lv.ed.screens[0].enemies = [[9, 'goblin', 1, 'spear'], [16, 'goblin']];
    lv.ed.screens[1].enemies = [[8, 'goblin', 1], [14, 'imp']];
    lv.ed.screens[0].sign = [2, en ? 'Watch the sky!' : 'Olhe para o céu!'];
    lv.ed.chests = [{ screen: 0, tile: 13, h: 0, e: 'imp', w: 1 }];
    lv.ed.props.goal = { k: 'kills', n: 4 }; lv.ed.props.light = 'dusk';
    lv.ed.props.desc = en ? 'Flying goblins and a chest full of surprises.' : 'Goblins voadores e um baú cheio de surpresa.';
    lv.ed.props.tags = ['combate', 'curta']; lv.cleared = true; lv.plays = 12; lv.clears = 7; lv.bestMs = 41200;
  });
  mk(en ? 'Night on the Rooftops' : 'Noite nos Telhados', 'campo', (lv) => { lv.ed.props.light = 'night'; lv.ed.props.goal = { k: 'nojump' }; lv.ed.props.tags = ['enigma']; lv.cleared = true; lv.plays = 5; lv.clears = 2; lv.bestMs = 63800; });
  mk(en ? 'Mushroom Tower' : 'Torre dos Cogumelos', 'bosque', (lv) => { lv.ed.props.goal = { k: 'nodeath' }; lv.ed.props.tags = ['plataforma', 'dificil']; lv.cleared = true; lv.plays = 21; lv.clears = 4; lv.bestMs = 88100; });
  mk(en ? 'Ember Sprint' : 'Corrida de Brasa', 'vulcao', (lv) => { lv.ed.props.goal = { k: 'time', n: 60 }; lv.ed.props.tags = ['curta']; lv.plays = 3; lv.clears = 0; });
  // Um mundo com as quatro fases, duas já vencidas (mapa com ✓ ▶ 🔒)
  const w = await import('/src/maker/worlds.ts');
  const ids = m.makerLevels().map((l) => l.uid);
  const add = w.worldAdd([], en ? 'Skull Valley' : 'Vale da Caveira');
  let list = w.worldSetLevels(add.list, add.world.id, ids);
  list = list.map((x) => ({ ...x, won: 2 }));
  w.writeWorlds(list);
  return a.uid;
}, EN);
C.o_hub = async (r) => {
  await seedMaker(r);
  await r.start('maker'); await r.skip(40);
  await r.rec('o_hub', 240, async (i) => {
    if (i === 120) await r.p.evaluate(() => document.querySelectorAll('.mk-tab')[2]?.click()); // Mundos
  });
};
C.o_editor = async (r) => {
  const uid = await seedMaker(r);
  await r.ev(async (uid) => { const m = await import('/src/maker/store.ts'); const sl = await import('/src/maker/slot.ts'); const lv = m.getMaker(uid);
    const idx = sl.mountMaker(lv.uid, lv.ed, lv.name); const ed = await import('/src/editor/editor.ts');
    window.__skullshift.scene.getScenes(true).forEach((s) => s.scene.key !== 'fade' && s.scene.stop()); ed.openEditor(window.__skullshift, idx, { maker: uid }); }, uid);
  await r.skip(60);
  const at = (g, h) => r.p.evaluate(([g, h]) => { const s0 = document.querySelector('.ed-scr'); const tp = s0.getBoundingClientRect().width / 20; const fy = document.querySelector('.ed-floor').getBoundingClientRect().y; return { x: s0.getBoundingClientRect().x + (g + 0.5) * tp, y: fy - (h + 0.5) * tp }; }, [g, h]);
  const put = async (key, g, h) => { const el = await r.p.$(`.ed-pal .ed-pi[data-key="${key}"]`); if (!el) return; await el.click(); const pt = await at(g, h); await r.p.mouse.move(pt.x, pt.y, { steps: 6 }); await r.p.mouse.click(pt.x, pt.y); };
  const plan = { 30: ['enemy:goblin', 5, 0], 75: ['enemy:bat', 11, 3], 120: ['enemy:sgnome', 18, 0], 165: ['deco:tree', 7, 0] };
  await r.rec('o_editor', 240, async (i) => { if (plan[i]) await put(...plan[i]); });
};
C.o_jogo = async (r) => {
  const uid = await seedMaker(r);
  const idx = await r.ev(async (uid) => { const m = await import('/src/maker/store.ts'); const sl = await import('/src/maker/slot.ts'); const lv = m.getMaker(uid); sl.setMakerReturn(null); return sl.mountMaker(lv.uid, lv.ed, lv.name); }, uid);
  await game(r, idx); await r.skip(240); await hush(r);
  let st;
  await r.rec('o_jogo', 300, async (i) => { await hush(r); st = await r.fighter(i, { hop: 0, reach: 110, rate: 12 }); });
  console.log('o_jogo', JSON.stringify(st));
};
// Cadeia de formas: a caveira derrota um gnoll, pega o osso e vira gnoll; o gnoll derrota um
// tubarão-arpão, pega o arpão e vira tubarão; o tubarão derrota um goblin e vira goblin lanceiro.
// Fase montada só para a cena (no espaço da Oficina), sem placa nem desafio.
C.x_cadeia = async (r) => {
  const idx = await r.ev(async () => {
    const m = await import('/src/maker/store.ts'); const sl = await import('/src/maker/slot.ts');
    const lv = m.blankLevel('campo', 'Cadeia'); delete lv.ed.screens[0].sign;
    lv.ed.screens[0].enemies = [[8, 'gnoll'], [17, 'shark']]; lv.ed.screens[1].enemies = [[8, 'goblin']]; lv.ed.screens[1].deco = [[3, 'tree'], [16, 'tree']];
    sl.setMakerReturn(null); return sl.mountMaker(lv.uid, lv.ed, lv.name);
  });
  await game(r, idx); await r.skip(240); await hush(r);
  // Um golpe derruba cada um (a cena é sobre a troca de forma, não sobre a luta).
  await r.ev(() => { const s = window.__skullshift.scene.getScene('game'); for (const e of s.enemies) e.f.armor = 0; });
  const log = []; let st; let lastChar = 'skull';
  await r.rec('x_cadeia', 1300, async (i) => {
    await hush(r);
    const w = await r.ev(() => { const s = window.__skullshift.scene.getScene('game'); const pl = s.players[0]; pl.protect(300);
      for (const e of s.enemies) if (e.f.alive) e.f.armor = 0;
      const want = ({ skull: 'bone', gnoll: 'harpoon', shark: 'spear' })[pl.def.id];
      const it = (s.items || []).filter((x) => x.active && x.kind === want).sort((a, b) => Math.abs(a.sprite.x - pl.x) - Math.abs(b.sprite.x - pl.x))[0];
      return { x: pl.x, feet: pl.feet, char: pl.def.id, it: it ? { x: it.sprite.x, kind: it.kind, floor: it.floor } : null }; });
    if (i % 30 === 0) log.push(['w', i, Math.round(w.x), w.char, w.it && [w.it.kind, Math.round(w.it.x), w.it.floor]]);
    if (w.char !== lastChar) { log.push([i, w.char]); lastChar = w.char; r._busy = i + 70; } // deixa a transformação aparecer
    if (r._busy && i < r._busy) { await r.keysUp(); r._dir0 = undefined; return; }
    if (w.it && Math.abs(w.it.x - w.x) < 400) {
      const dx = w.it.x - w.x; const kb = r.p.keyboard;
      if (Math.abs(dx) > 18) { await kb.up(dx > 0 ? 'a' : 'd'); await kb.down(dx > 0 ? 'd' : 'a'); }
      else { await kb.up('a'); await kb.up('d'); if (i % 6 === 0) await r.tap('e'); }
      r._dir0 = undefined; return;
    }
    st = await r.fighter(i, { kill: false, reach: 95, rate: 11 });
  });
  console.log('x_cadeia', JSON.stringify(log), JSON.stringify(st));
};
// contra + reserva (bloco 4)
C.parry = async (r) => {
  await game(r, 33); await r.skip(170);
  let log = [];
  await r.rec('parry', 420, async (i) => {
    const st = await r.ev(() => { const s = window.__skullshift.scene.getScene('game'); const pl = s.players[0]; let d = 9999, vx = 0; for (const pr of s.projectiles) if (pr.owner !== pl && pr.owner?.team !== pl.team) { const dx = pr.sprite.x - pl.x; if (Math.abs(dx) < Math.abs(d)) { d = dx; vx = pr.vx; } } let near = 9999; for (const e of s.enemies) if (e.f.alive) { const dx = e.f.x - pl.x; if (Math.abs(dx) < Math.abs(near)) near = dx; } return { d, vx, near, x: pl.x, alive: pl.alive, n: s.projectiles.length }; });
    if (i === 0) await r.p.keyboard.down('d');
    // Depois do contra ela fica onde está (antes andava até cair no vão da direita).
    if (Math.abs(st.near) < 380 || r._pc) await r.p.keyboard.up('d'); else if (i % 20 === 0) await r.p.keyboard.down('d');
    // Contra: toque novo de ATAQUE até 170 ms antes do golpe (Fighter.parries). Aperta quando o
    // projétil que vem na direção da caveira está a menos de ~0,1 s dela.
    const vem = st.vx !== 0 && Math.sign(st.vx) === -Math.sign(st.d);
    const tempo = vem ? (Math.abs(st.d) - 30) / Math.abs(st.vx) : 9;
    if (tempo < 0.1 && i > (r._pc ?? 0)) { await r.p.keyboard.up('d'); await r.tap('j', 3); r._pc = i + 30; log.push([i, Math.round(st.d)]); }
    await r.ev(() => window.__skullshift.scene.getScene('game').players[0].protect(0));
    if (i % 30 === 0) log.push(['st', i, Math.round(st.near), st.n, st.alive]);
  });
  console.log('parry', JSON.stringify(log));
};
C.reserve = async (r) => {
  await game(r, 46); await r.skip(260); // a frase de abertura da fase já saiu
  await r.ev(() => { const s = window.__skullshift.scene.getScene('game'); s.setReserve(0, 'horn'); });
  await hush(r);
  let st;
  await r.rec('reserve', 260, async (i) => {
    if (i === 20) await r.tap('r');
    if (i < 150) { st = await r.hero(); if (i > 60 && i % 6 === 0) await r.tap('e'); return; }
    st = await r.fighter(i);
  });
  console.log('reserve', JSON.stringify(st));
};
// chefes (bloco 5)
for (const [name, lv] of [['b_spider', 4], ['b_mino', 7], ['b_shark', 32]])
  C[name] = async (r) => {
    await game(r, lv); await r.skip(60);
    const w = await r.ev(() => { const s = window.__skullshift.scene.getScene('game'); return [s.level.width, s.level.screenCount]; });
    let st;
    for (let i = 0; i < 1500; i++) { await r.ev(() => { const s = window.__skullshift.scene.getScene('game'); for (const e of s.enemies) if (e.f.alive && e.f.team !== s.players[0].team) e.f.kill('hit', 1); }); st = await r.runner(i); await r.skip(1); if (st?.boss?.f) break; }
    console.log(name, 'pre', JSON.stringify(st));
    await r.rec(name, 360, async (i) => { st = await r.fighter(i, { kill: false, reach: 130, rate: 16 }); });
    console.log(name, JSON.stringify(st));
  };
// voo (bloco 6)
for (const [name, lv, pact] of [['f_bat', 11, 'bat'], ['f_bee', 15, 'bee']])
  C[name] = async (r) => {
    await r.ev(async (pact) => { (await import('/src/game/progress.ts')).setPact(pact); }, pact);
    await game(r, lv); await r.skip(5);
    await r.ev(() => { const s = window.__skullshift.scene.getScene('game'); if (s.shmup) s.shmup.showHint = () => {}; });
    await r.skip(195);
    await r.ev(() => { const s = window.__skullshift.scene.getScene('game'); s.shmup.hits = () => false; });
    await r.p.keyboard.down('j');
    await r.rec(name, 300, async (i) => { const k = Math.floor(i / 35) % 4; if (i % 35 === 0) { await r.p.keyboard.up('w'); await r.p.keyboard.up('s'); if (k === 0) await r.p.keyboard.down('w'); if (k === 2) await r.p.keyboard.down('s'); } if (i % 90 === 60) await r.tap('k'); });
  };
// versus (bloco 7)
C.loadout = async (r) => { await r.start('loadout', { devices: ['kb-left', 'kb-right'] }); await r.skip(30); await r.rec('loadout', 150, async (i) => { if (i % 30 === 15) await r.tap('s'); if (i % 30 === 0 && i) await r.tap('ArrowDown'); }); };
C.versus = async (r) => {
  await r.start('game', { mode: 'versus', devices: ['kb-left', 'kb-right'], loadouts: [['deflect', 'stubborn', 'reflex'], ['deflect', 'cloak']] });
  await r.skip(150);
  const K0 = { l: 'a', r: 'd', j: 'w', a: 'f', s: null }, K1 = { l: 'ArrowLeft', r: 'ArrowRight', j: 'ArrowUp', a: 'Enter', s: null };
  let st;
  await r.rec('versus', 660, async (i) => {
    if (i === 30) await r.ev(() => { const s = window.__skullshift.scene.getScene('game'); s.dropItem('horn'); s.dropItem('bone'); });
    if (i === 200) await r.ev(() => { const s = window.__skullshift.scene.getScene('game'); s.dropAssist(); s.dropItem('web'); });
    if (i === 330) await r.ev(() => { const s = window.__skullshift.scene.getScene('game'); s.chaos.nextEvent = 0; });
    if (i === 420) await r.ev(() => { const s = window.__skullshift.scene.getScene('game'); s.summonAssist(0); });
    st = await r.fighter(i, { pi: 0, keys: K0, kill: false, noprot: true, rate: 22, hop: 70 });
    await r.fighter(i + 11, { pi: 1, keys: K1, kill: false, noprot: true, rate: 26, hop: 90 });
    if (i % 12 === 0) { await r.tap('e'); await r.tap('.'); }
  });
  console.log('versus', JSON.stringify(st));
};
// o Xamã busca a caveira na nuvem (amigo e guia)
C.rescue = async (r) => {
  await game(r, 0); await r.skip(170);
  await r.p.keyboard.down('d');
  let log = [];
  await r.rec('rescue', 420, async (i) => { if (i % 30 === 0) { const st = await r.hero(0, false, true); log.push([i, Math.round(st.x), st.alive]); } });
  console.log('rescue', JSON.stringify(log));
};
// empório (bloco 8)
C.shop = async (r) => { await r.start('shop', { devices: ['kb-full'] }); await r.skip(40); await r.rec('shop', 300, async (i) => { if (i % 50 === 40) await r.tap('d'); }); };
// luta final (bloco 9)
C.finale = async (r) => {
  await game(r, 23, { finalePhase: 4 }); let st;
  for (let i = 0; i < 2500; i++) { st = await r.fighter(i, { kill: false }); await r.skip(1); if (st?.boss?.f) break; }
  console.log('finale pre', JSON.stringify(st)); await r.skip(120);
  await r.rec('finale', 360, async (i) => { st = await r.fighter(i, { kill: false, reach: 110 }); });
  console.log('finale', JSON.stringify(st));
};
(async () => {
  for (const n of which) {
    for (let t = 0; t < 4; t++) {
      let r;
      try { r = await R.open(); } catch (e) { console.log(n, 'abrir falhou', t); continue; }
      let ok = true;
      try { await C[n](r); } catch (e) { ok = false; console.log(n, 'FALHOU', e.message.split('\n')[0]); }
      await r.keysUp().catch(() => {}); await r.close().catch(() => {});
      if (ok) break;
    }
  }
})();
