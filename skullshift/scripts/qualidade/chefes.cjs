#!/usr/bin/env node
// Mede as lutas dos chefes do chão (CH5-02): começa dentro da arena e joga quadro a quadro, sem desenhar, com as regras
// de verdade (vidas do Padrão, o chefe volta ao começo da parte da barra quando o jogador cai).
//   node scripts/qualidade/chefes.cjs [--base url] [--chefes gnollking,queen,finale:3] [--robos desvia,ataca] [--sementes 3]
//                                     [--max 240] [--saida arq.json]
// ataca  = anda até o chefe e bate sem parar, sem olhar perigo (só sobe na plataforma quando a maré vem, no Tubarão).
// desvia = a cada quadro simula o próximo segundo de cada movimento (andar, agachar, pulo, pulo duplo) contra o que já
//          está à vista há 200 ms (tempo de reação) e escolhe um que não apanha; bate quando dá. Não usa a parada de mão.
// Saída por luta: venceu?, segundos de luta (sem a entrada), quedas por ataque, e a menor folga entre o começo do ataque
// e o golpe (ms). "corpo" = encostou no chefe; "capanga" = golpe de um chamado.
const { chromium } = require('playwright');
const fs = require('fs');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const BASE = arg('base', 'http://localhost:5173').replace(/\/$/, '');
const TODOS = 'volcano,queen,princes,sharkking,gnollking,gnomeking,treasury,goblinking,lizardking,finale:0,finale:4,finale:8';
const CHEFES = arg('chefes', TODOS).split(',');
const ROBOS = arg('robos', 'desvia,ataca').split(',');
const N = +arg('sementes', 3);
const MAX = +arg('max', 240);

/** Roda no navegador: uma luta inteira. */
async function luta({ id, fase, robo, semente, max }) {
  const g = window.__skullshift;
  const L = await import('/src/game/level.ts');
  const P = await import('/src/game/progress.ts');
  P.setFreePlay(false);
  await (await import('/src/game/gamechunk.ts')).prefetchGame(g);
  (await import('/src/game/music.ts')).stopMusic();
  // Sorteio com semente (o Math.random dos chefes e o RND do Phaser).
  let s0 = semente >>> 0;
  Math.random = () => { s0 = (s0 + 0x6d2b79f5) >>> 0; let t = s0; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const src = await (await fetch('/src/game/boss.ts')).text();
  const Ph = (await import(/from\s*"([^"]*phaser[^"]*)"/.exec(src)[1])).default;
  Ph.Math.RND.sow([String(semente)]);
  const li = L.LEVELS.findIndex((l) => l.id === id);
  const def = L.LEVELS[li];
  const last = L.levelFor(def, true).screens.length - 1;
  def.storyStart = [last, 3];
  g.scene.getScenes(false).forEach((s) => (s.scene.isActive() || s.scene.isPaused()) && s.scene.stop());
  g.scene.start('game', { mode: 'story', devices: ['kb-full'], level: li, finalePhase: fase });
  for (let k = 0; k < 2400 && !(g.scene.isActive('game') && g.scene.getScene('game').players?.length); k++) await new Promise((r) => setTimeout(r, 50));
  const gs = g.scene.getScene('game');
  if (!gs.players?.length) return { err: 'não abriu' };
  g.loop.stop();
  let agora = performance.now(); const d0 = Date.now() - agora;
  performance.now = () => agora; Date.now = () => d0 + agora;
  let tempo = g.loop.time;
  const canal = new MessageChannel(); let solta; canal.port1.onmessage = () => solta();
  const passo = async () => {
    agora += 1000 / 60; tempo += 1000 / 60; g.loop.time = tempo; g.loop.now = tempo; g.loop.delta = 1000 / 60;
    g.headlessStep(tempo, 1000 / 60);
    // Os ataques são funções assíncronas: deixa as promessas andarem antes do próximo quadro.
    await new Promise((r) => { solta = r; canal.port2.postMessage(0); });
  };
  const t = () => gs.time.now;
  const zero = { move: 0, jump: false, guard: false, attack: false, pick: false, crouch: false, jumpHeld: false, sprint: false };
  let it = { ...zero };
  gs.controllers[0] = { read: () => ({ ...it }) };

  // --- escuta do chefe ---
  const ATAQUES = ['charge', 'hammer', 'emberRain', 'drop', 'spit', 'ceilingSweep', 'lunge', 'harpoons', 'flop', 'leap', 'boomerang', 'howl', 'boneRain', 'logRoll', 'summon', 'dash', 'tongue', 'bolts', 'echo', 'slam', 'chains', 'worldPower', 'swoop', 'screech', 'swarm', 'gust', 'barrage', 'daggers', 'smoke', 'pouches', 'whistle', 'sale', 'rain'];
  const M = { quedas: {}, lista: [], usos: {}, folga: {}, feridas: 0 };
  let atual = '-', atualT = 0, marcas = [], gritoAt = -1e9, bossT0 = 0, linha = null, linhas = [], ocupado = false, livreAt = 0;
  const nasce = new Map();
  const liga = (b) => {
    for (const n of ATAQUES) {
      if (typeof b[n] !== 'function') continue;
      const f = b[n].bind(b);
      b[n] = (...a) => {
        atual = n; atualT = t(); M.usos[n] = (M.usos[n] ?? 0) + 1;
        if (n !== 'tongue' || b.warnLine) return f(...a);
        // A linha pontilhada que avisa a altura da língua: guarda por onde ela vai passar.
        const ag = gs.add.graphics;
        gs.add.graphics = function (...q) { const g2 = ag.apply(this, q); const fr = g2.fillRect.bind(g2); linha = { at: t(), ms: b.phase2 ? 350 : 500, y: 0, x: b.x }; g2.fillRect = (x, y, w, h) => { linha.y = y + h / 2; return fr(x, y, w, h); }; return g2; };
        const res = f(...a); gs.add.graphics = ag; if (linha) linha.dir = b.facing; return res;
      };
    }
    const pat = b.pattern.bind(b);
    b.pattern = (k, tk) => { atual = `p${k}`; atualT = t(); M.usos[atual] = (M.usos[atual] ?? 0) + 1; ocupado = true; return pat(k, tk).finally(() => { ocupado = false; livreAt = t(); }); };
    const add = b.addHazard.bind(b);
    b.addHazard = (h) => { nasce.set(h, { n: atual, t0: atualT, at: t(), x: h.x, y: h.y, vx: 0, vy: 0, ay: 0 }); return add(h); };
    const wm = b.warnMark.bind(b);
    b.warnMark = (x, ms, ...r) => { marcas.push({ x, at: t(), ms, w: r[0], n: atual, f: r[1] ?? gs.players[0].feet }); return wm(x, ms, ...r); };
    if (b.warnLine) { const wl = b.warnLine.bind(b); b.warnLine = (x1, x2, y, ms, h) => { linhas = linhas.filter((l) => t() < l.at + l.ms); linhas.push({ x1, x2, y, ms, h, at: t() }); return wl(x1, x2, y, ms, h); }; }
    const ex = b.exclaim.bind(b);
    b.exclaim = (...a) => { gritoAt = t(); return ex(...a); };
    gs.ui.choose = async () => 1;
  };
  const kf = gs.killFighter.bind(gs);
  gs.killFighter = (v, k, why) => {
    const p = gs.players[0];
    if (v !== p || !p.alive || (v.reviveGraceUntil > t())) return kf(v, k, why);
    const antes = p.alive, b = gs.boss;
    let causa = why, t0 = t();
    // Pose na queda: pés acima do chão, altura do corpo e a faixa (de, até) do golpe, em px acima do chão.
    const fl = b?.host.floor ?? 0; let pose = [Math.round(fl - p.body.bottom), Math.round(p.body.height), Math.round(p.x - (b?.x ?? 0))];
    if (k) causa = 'capanga';
    else if (why === 'hit' && b) {
      const pb = p.body;
      const h = b.hazards.find((q) => Math.abs(q.x - (pb.x + pb.width / 2)) < (q.w + pb.width) / 2 + 2 && Math.abs(q.y - (pb.y + pb.height / 2)) < (q.h + pb.height) / 2 + 2);
      const i = h && nasce.get(h);
      if (h) pose.push(Math.round(fl - h.y - h.h / 2), Math.round(fl - h.y + h.h / 2), Math.round(h.x - p.x)); causa = i ? i.n : `corpo:${atual}`; t0 = i ? i.t0 : atualT;
    }
    kf(v, k, why);
    if (antes && !p.alive) {
      const fol = Math.round(t() - t0);
      M.quedas[causa] = (M.quedas[causa] ?? 0) + 1;
      M.folga[causa] = Math.min(M.folga[causa] ?? 1e9, fol);
      M.lista.push([+((t() - bossT0) / 1000).toFixed(1), causa, fol, b ? b.stage + 1 : 0, pose.join('/')]);
    } else if (antes) M.feridas++;
  };

  // --- robôs ---
  const F = L.FLOOR_Y ?? 592;
  let puloAt = -1e9, ult = [0, 0];
  const pensa = () => {
    const p = gs.players[0], b = gs.boss;
    it = { ...zero };
    if (!p.alive || !b || gs.cutscene || !b.fighting) return;
    const x0 = b.host.x0, floor = b.host.floor, now = t();
    const px = p.x, feet = p.feet, noChao = (p.onGround || p.crouching) && now - puloAt > 60;
    const rapido = p.def.speed;
    // Maré (Tubarão): sobe na plataforma do lado quando a água vem.
    const mare = b.arena && (b.cycle === 'high' || b.warned || b.arena.waterY() < floor + 20);
    const capangas = gs.enemies.filter((e) => e.f.alive && e.f.x > x0 - 60 && !e.f.buried && !gs.allies.includes(e.f)).map((e) => e.f);
    const hb = b.hurtBox;
    const oculto = b.hidden || (b.submerged && !b.leaping);
    // Alvo: capanga colado vem antes do chefe.
    const reach = p.def.melee?.reach ?? 300;
    const bravo = capangas.filter((f) => Math.abs(f.x - px) < 170 && Math.abs(f.feet - feet) < 90).sort((a, c) => Math.abs(a.x - px) - Math.abs(c.x - px))[0];
    const meio = Math.max(70, hb.width / 2);
    const lado = px < b.x ? -1 : 1;
    let bate = false, querX, olha;
    const alcanca = (x1, x2, y1, y2) => px + (p.facing > 0 ? reach : 0) > x1 && px - (p.facing < 0 ? reach : 0) < x2 && feet + 4 > y1 && feet - 64 < y2;
    if (bravo) {
      querX = bravo.x - Math.sign(bravo.x - px || 1) * Math.min(60, reach - 15); olha = Math.sign(bravo.x - px) || 1;
      bate = alcanca(bravo.x - 15, bravo.x + 15, bravo.feet - 50, bravo.feet) && p.facing === olha;
    } else {
      querX = b.x + lado * (hb.width / 2 + Math.min(reach - 25, 45)); olha = -lado;
      bate = !oculto && !b.hurtUntil2 && alcanca(hb.x, hb.right, hb.y, hb.bottom) && p.facing === olha && now >= b.hurtUntil - 130;
    }
    if (mare) { const dir = px < b.basinMid ? -1 : 1; querX = dir < 0 ? x0 + 90 : b.host.x1 - 110; if (b.leaping === false && Math.abs(px - querX) > 60) bate = false; }
    else if (oculto) querX = px;
    const andar = (alvo) => (Math.abs(alvo - px) < 12 ? 0 : Math.sign(alvo - px));
    if (robo === 'ataca') {
      it.move = andar(querX); it.sprint = Math.abs(querX - px) > 120;
      if (!it.move && p.facing !== olha) it.move = olha;
      it.attack = bate;
      const g1 = gs.level.groundY(px + it.move * 50);
      if ((it.move && g1 !== null && g1 < feet - 10) || (!mare && hb.bottom < feet - 70 && Math.abs(px - b.x) < 140 && !oculto)) { it.jumpHeld = true; it.jump = noChao || (p.body.velocity.y > -60 && p.jumps < 2); }
      return;
    }
    // desvia: perigos à vista há 200 ms (o corpo do chefe é sempre visto).
    const R = [];
    for (const h of b.hazards) {
      const i = nasce.get(h); if (!i) continue;
      const vx = (h.x - i.x) * 60, vy = (h.y - i.y) * 60;
      i.ay = i.tem ? (vy - i.vy) * 60 : 0; i.vx = vx; i.vy = vy; i.x = h.x; i.y = h.y; i.tem = 1;
      // O que o ataque já prometeu (ondas do pouso, tora, língua) não pega de surpresa.
      if (now - i.at < (['leap', 'slam', 'logRoll', 'p0', 'tongue'].includes(i.n) ? 0 : 200)) continue;
      R.push({ x: h.x, y: h.y, w: h.w, h: h.h, vx, vy, ay: Math.abs(i.ay) < 4000 ? i.ay : 0, t1: 0, t2: (h.until - now) / 1000 });
    }
    marcas = marcas.filter((m) => now < m.at + m.ms + 500);
    for (const m of marcas) if (now - m.at > 200 && !(id === 'sharkking' && m.n === 'leap')) R.push({ x: m.x, y: floor - (/ain$|charge/i.test(m.n) ? 150 : 80), w: m.w ?? (['drop', 'swoop', 'leap', 'slam'].includes(m.n) ? 150 : 74), h: /ain$|charge/i.test(m.n) ? 300 : m.n === 'hammer' ? 90 : 170, vx: 0, vy: 0, ay: 0, t1: (m.at + m.ms - now) / 1000 - 0.05, t2: (m.at + m.ms - now) / 1000 + 0.5 });
    const bv = (b.__px !== undefined) ? [(b.x - b.__px) * 60, (b.feet - b.__pf) * 60] : [0, 0]; b.__px = b.x; b.__pf = b.feet;
    if (!oculto && b.accepted !== true && !(id === 'sharkking' && b.leaping)) {
      const cb = b.contactBox?.(); const c = cb ? { x: cb.centerX, y: cb.centerY, w: cb.width, h: cb.height } : { x: hb.centerX, y: hb.y + hb.height * 0.625, w: hb.width * 0.7, h: hb.height * 0.75 };
      // Parado, o chefe pode arrancar: depois do "!" conta a pista da frente dele.
      R.push({ ...c, vx: atual === 'flop' ? 0 : bv[0], vy: bv[1], ay: b.airborne ? 2200 : 0, corpo: 1, floor, t1: 0, t2: 9 });
    }
    // O que se aprende apanhando uma vez: depois do agachar/"!", a investida vem nesta velocidade; o salto cai onde mira
    // e solta ondas pelo chão; a língua passa na linha pontilhada.
    const fr = b.phase2 ? 1 : 0, desde = (now - atualT) / 1000;
    const INV = { charge: [[0.6, 850], [0.38, 1050]], dash: [[0.5, 600], [0.35, 720]], lunge: id === 'treasury' ? [[0.38, 760], [0.26, 900]] : [[0.48, 900], [0.3, 1100]] }[atual]?.[fr];
    if (INV && desde > 0.2 && Math.abs(bv[0]) < 50 && desde < INV[0] + 0.05) { const k = b.contactBox ? 0.5 : 0.75; R.push({ x: hb.centerX, y: hb.bottom - hb.height * k / 2, w: hb.width * 0.7, h: hb.height * k, inv: 1, vx: b.facing * INV[1], vy: 0, ay: 0, d0: Math.max(0, INV[0] - desde), t1: 0, t2: 9 }); }
    if (b.airborne && atual === 'leap') {
      const h0 = floor - b.feet, tl = (b.vy + Math.sqrt(b.vy * b.vy + 2 * 2200 * h0)) / 2200;
      const tx = b.x + b.vx * tl;
      if (!b.landPuddles && id !== 'sharkking') for (const d of [-1, 1]) R.push({ x: tx + d * (id === 'volcano' ? 90 : 0), y: floor - 20, w: 46, h: 44, vx: d * (id === 'volcano' ? [480, 620][fr] : 440), vy: 0, ay: 0, d0: tl, t1: tl, t2: 9 });
      if (b.landPuddles) for (const d of [-160, 160]) R.push({ x: tx + d, y: floor - 8, w: 90, h: 16, vx: 0, vy: 0, ay: 0, t1: tl, t2: 9 });
    }
    if (atual === 'slam' && desde > 0.3 && desde < 1.1) { const tl = Math.max(0, 1.04 - (fr ? 0.14 : 0) - desde); for (const d of [-1, 1]) R.push({ x: b.x, y: floor - 20, w: 44, h: 44, vx: d * 480, vy: 0, ay: 0, d0: tl, t1: tl, t2: 9 }); R.push({ x: b.x, y: floor - 64, w: 84, h: 128, vx: 0, vy: 0, ay: 0, t1: Math.max(0, tl - 0.2), t2: tl + 0.4 }); }
    if (atual === 'logRoll' && desde > 0.2 && desde < 0.68) R.push({ x: b.x + b.facing * 70, y: floor - 36, w: 70, h: 70, vx: b.facing * (fr ? 520 : 420), vy: 0, ay: 0, d0: Math.max(0, 0.45 - desde), t1: Math.max(0, 0.45 - desde), t2: 9 });
    if (linha && now < linha.at + linha.ms + 900 && now - linha.at > 200) { const a = (linha.at + linha.ms - now) / 1000; R.push({ x: linha.x + linha.dir * 360, y: linha.y, w: 640, h: linha.y > floor - 34 ? 22 : 16, vx: 0, vy: 0, ay: 0, t1: a, t2: a + 0.85 }); }
    if (id === 'sharkking' && atual === 'leap') for (const m of marcas) if (m.n === 'leap' && now - m.at > 200) { const a = (m.at - now) / 1000 + (fr ? 0.38 : 0.52), d = fr ? 0.9 : 1.1; R.push({ x: m.x, y: m.f - (b.constructor.ARC_UP ?? 30) - 27, w: 170, h: 98, vx: 0, vy: 0, ay: 0, t1: a + d * 0.22, t2: a + d * 0.78 }); }
    if (atual === 'flop' && desde > 0.2 && desde < 1.2) { const a = (fr ? 0.28 : 0.42) - desde; R.push({ x: b.x + b.facing * 80, y: b.feet - 50, w: 290, h: 100, vx: 0, vy: 0, ay: 0, t1: Math.max(0, a), t2: a + 0.4 }); }
    if (id === 'goblinking' && atual === 'p0' && desde > 0.2 && desde < 0.42) for (const d of [-1, 1]) R.push({ x: b.x, y: floor - 18, w: 40, h: 36, vx: d * (fr ? 520 : 440), vy: 0, ay: 0, d0: 0.42 - desde, t1: 0.42 - desde, t2: 9 });
    for (const l of linhas) if (now - l.at > 200) { const a = (l.at + l.ms - now) / 1000; if (a > -0.35) R.push({ x: (l.x1 + l.x2) / 2, y: l.y, w: Math.abs(l.x2 - l.x1), h: l.h ?? 20, vx: 0, vy: 0, ay: 0, t1: Math.max(0, a), t2: a + (atual === 'tongue' ? 0.85 : 0.45) }); }
    if (b.beeActive) R.push({ x: b.bee.x, y: b.bee.y - 5, w: 60, h: 70, vx: 0, vy: 0, ay: 0, t1: 0, t2: 9 });
    for (const f of capangas) {
      const ata = f.state === 'attack' && f.def.melee; const re = f.def.melee?.reach ?? 30;
      R.push({ x: f.x + (ata ? f.facing * re / 2 : 0), y: f.feet - 30, w: ata ? re + 24 : 20, h: 64, vx: 0, vy: 0, ay: 0, t1: 0, t2: ata ? 0.35 : 0.1 });
    }
    for (const q of gs.projectiles ?? []) {
      if (q.owner?.team === 0 || !q.sprite) continue;
      R.push({ x: q.sprite.x, y: q.sprite.y, w: 30, h: 26, vx: q.vx, vy: q.vy, ay: q.gravity ?? 0, t1: 0, t2: 2 });
      if (q.effect === 'bomb') { const h0 = floor - q.sprite.y, tl = (-q.vy + Math.sqrt(q.vy * q.vy + 2 * q.gravity * Math.max(0, h0))) / q.gravity; R.push({ x: q.sprite.x + q.vx * tl, y: floor - 40, w: 180, h: 130, vx: 0, vy: 0, ay: 0, t1: tl - 0.06, t2: tl + 0.1 }); }
    }
    const agua = b.arena ? b.arena.waterY() : 1e9;
    const sim = (mv, modo, H = 1, dl = 0) => {
      // modo: 0 no chão, 1 agachado, 2 pulo, 3 pulo duplo, 4 segundo pulo no ar, 5 golpe (parado); dl = pula daqui a dl s
      let x = px, f = feet, vx = 0, vy = noChao ? 0 : now - puloAt <= 60 ? -580 + 1500 * (now - puloAt) / 1000 : p.body.velocity.y, usados = noChao ? 0 : Math.max(1, p.jumps), chao = noChao, custo = 0;
      let pulou = modo !== 2 && modo !== 3 && modo !== 4;
      if (modo === 4 && (p.jumps >= 2 || now - puloAt < 90)) return 1e9;
      const dt = 1 / 30, preso = gs.rootedUntil > now ? (gs.rootedUntil - now) / 1000 : 0;
      for (let k = 1; k <= H / dt; k++) {
        const tt = k * dt;
        if (!pulou && tt > dl + 1e-6) { pulou = true; vy = modo === 4 ? -510 : -580; chao = false; usados = modo === 4 ? 2 : 1; }
        vx = tt < preso ? 0 : mv && Math.sign(quer2 - px) === mv && (quer2 - x) * mv < 8 ? 0 : modo === 5 && tt < 0.38 ? (tt < 0.15 ? p.facing * 130 : 0) : mv * (modo === 1 ? 120 : rapido * 1.6);
        if (modo === 3 && usados === 1 && vy > -60) { vy = -510; usados = 2; }
        const nx = Math.max(x0 + 15, Math.min(b.host.x1 - 5, x + vx * dt));
        const gn = gs.level.groundY(nx) ?? 2000;
        if (gn >= f - 2) x = nx;
        let gr = gs.level.groundY(x) ?? 2000;
        if (noChao && feet < gr - 6 && Math.abs(x - px) < 50) gr = feet;
        if (!chao) { vy += 1500 * dt; f += vy * dt; if (f >= gr) { f = gr; vy = 0; chao = true; } } else if (f < gr - 2) { chao = false; } else f = gr;
        const alto = modo === 1 ? 33 : 50;
        for (const r of R) {
          if (tt < r.t1 || tt > r.t2) continue;
          const td = Math.max(0, tt - (r.d0 ?? 0)); let ry = r.y + r.vy * td + 0.5 * r.ay * td * td; let rx = r.x + r.vx * td;
          // O corpo do chefe para na parede da arena.
          if (r.corpo || r.inv) rx = Math.max(x0 + hb.width / 2 + 10, Math.min(b.host.x1 - hb.width / 2 - 10, rx));
          if (r.corpo) ry = Math.min(ry, r.floor - r.h / 2);
          const m = r.corpo ? 10 : 5;
          if (Math.abs(rx - x) < (r.w + 30) / 2 + m && Math.abs(ry - (f - alto / 2)) < (r.h + alto) / 2 + m) { custo += 1000 * (1.15 - tt); break; }
        }
        if (f > agua + 20) custo += 800;
      }
      return custo + Math.abs(x - quer2) * 0.05 + (modo === 2 ? 3 : modo === 3 || modo === 4 ? 5 : modo === 1 ? 1 : 0) + (f < floor - 10 && !mare ? 2 : 0);
    };
        let quer2 = querX;
    // Jeito de quem já aprendeu: chega para bater quando o chefe para, e recua enquanto ele ataca.
    const grito = ocupado && now - atualT > 200 && !b.stunned && !(b.arena && !b.submerged && now - gritoAt > 1500);
    if (grito && !mare) quer2 = Math.abs(px - b.x) < 230 ? b.x + lado * 240 : px;
    quer2 = Math.max(x0 + 30, Math.min(b.host.x1 - 30, quer2));
    const janela = b.arena ? now - gritoAt > 900 : ocupado ? b.stunned : now - livreAt < (fr ? 300 : 480);
    if (bate && (bravo || janela) && (noChao || Math.abs(p.body.velocity.x) < 60)) { const c = sim(0, 5, 0.6); if (c < 200) { it.attack = true; return; } }
    const planos = [[0, 0], [-1, 0], [1, 0], ...(noChao ? [[0, 1]] : [])];
    for (const dl of [0, 0.1, 0.2, 0.35]) for (const m of noChao ? [2, 3] : [4]) for (const d of [0, -1, 1]) planos.push([d, m, 1, dl]);
    let mel = planos[0], nota = Infinity;
    for (const q of planos) { const c = sim(...q) - (q[0] === ult[0] && q[1] === ult[1] && (q[0] || q[1]) ? 4 : 0); if (c < nota) { nota = c; mel = q; } }
    ult = mel;
    it.move = mel[0]; it.sprint = true; it.jumpHeld = true;
    if (mel[1] === 1) it.crouch = true;
    if (mel[1] >= 2 && !mel[3]) { it.jump = true; puloAt = now; }
    if (mel[1] === 0 && !mel[0]) { it.move = p.facing !== olha && !grito ? olha : 0; it.sprint = false; }
  };

  let fim = 0, ligado = false;
  for (let i = 0; i < 60 * (max + 40) && !fim; i++) {
    if (gs.boss && !ligado) { ligado = true; liga(gs.boss); }
    if (gs.boss?.fighting && !bossT0) bossT0 = t();
    pensa();
    await passo();
    if (gs.ended || !gs.boss || gs.boss.dying) fim = t();
    if (bossT0 && t() - bossT0 > max * 1000) break;
  }
  const b = gs.boss;
  return { venceu: !!b?.dying, secs: +((t() - bossT0) / 1000).toFixed(1), vida: b ? +(b.hp / b.maxHp).toFixed(2) : null, quedas: M.lista.length, feridas: M.feridas, porAtaque: M.quedas, folga: M.folga, usos: M.usos, lista: M.lista };
}

(async () => {
  const nav = await chromium.launch();
  const saida = [];
  const fila = CHEFES.flatMap((c) => ROBOS.flatMap((r) => Array.from({ length: N }, (_, k) => [c, r, 11 + k * 101])));
  const um = async (chefe, robo, semente) => {
    const [id, fase] = chefe.split(':');
    const c = await nav.newContext({ viewport: { width: 640, height: 360 } });
    const p = await c.newPage();
    const erros = [];
    p.on('pageerror', (e) => erros.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
    await p.goto(`${BASE}/?lang=pt-BR`);
    await p.waitForFunction(() => window.__skullshift?.scene.isActive('menu'), null, { timeout: 180000 });
    const r = await p.evaluate(luta, { id, fase: +(fase ?? 0), robo, semente, max: MAX });
    await c.close();
    saida.push({ chefe, robo, semente, ...r, erros: [...new Set(erros)] });
    console.log(`${chefe.padEnd(11)} ${robo.padEnd(6)} ${semente} ${r.err ?? `${r.venceu ? 'VENCEU' : 'perdeu'} ${r.secs}s vida ${r.vida} quedas ${r.quedas} ${JSON.stringify(r.porAtaque)}`}${erros.length ? ' ERRO ' + erros[0] : ''}`);
  };
  await Promise.all([0, 1].map(async () => { while (fila.length) { const a = fila.shift(); await um(...a).catch((e) => { console.log('FALHOU', ...a, e.message.split('\n').slice(0, 2).join(' ')); process.exitCode = 1; }); } }));
  await nav.close();
  console.log('\nchefe       robô    vitórias  segundos (mediana)  quedas (média)  por ataque');
  for (const c of CHEFES) for (const r of ROBOS) {
    const l = saida.filter((s) => s.chefe === c && s.robo === r && !s.err);
    if (!l.length) continue;
    const med = l.map((s) => s.secs).sort((a, b) => a - b)[l.length >> 1];
    const por = {}; const fol = {};
    for (const s of l) for (const [k, n] of Object.entries(s.porAtaque)) { por[k] = (por[k] ?? 0) + n; fol[k] = Math.min(fol[k] ?? 1e9, s.folga[k]); }
    console.log(`${c.padEnd(11)} ${r.padEnd(7)} ${l.filter((s) => s.venceu).length}/${l.length}       ${String(med).padStart(6)}              ${(l.reduce((a, s) => a + s.quedas, 0) / l.length).toFixed(1).padStart(4)}          ${Object.entries(por).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n} (${fol[k]}ms)`).join(', ')}`);
  }
  // Fuga possível: de quantos usos de cada ataque o robô que desvia saiu de pé.
  console.log('\nataque: usos, sobrevividos pelo robô que desvia');
  for (const c of CHEFES) {
    const u = {}, q = {};
    for (const s of saida.filter((x) => x.chefe === c && x.robo === 'desvia' && !x.err)) {
      for (const [k, n] of Object.entries(s.usos)) u[k] = (u[k] ?? 0) + n;
      for (const [k, n] of Object.entries(s.porAtaque)) { const a = k.replace('corpo:', ''); q[a] = (q[a] ?? 0) + n; }
    }
    if (Object.keys(u).length) console.log(`${c.padEnd(11)} ${Object.entries(u).map(([k, n]) => `${k} ${n - (q[k] ?? 0)}/${n}`).join(' · ')}`);
  }
  if (arg('saida')) fs.writeFileSync(arg('saida'), JSON.stringify(saida, null, 1));
})();
