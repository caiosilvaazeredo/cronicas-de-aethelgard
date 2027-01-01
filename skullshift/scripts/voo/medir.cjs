#!/usr/bin/env node
// Mede as fases de voo com um robô (jogo rodando em --base): roda só a simulação, sem desenhar.
//   node scripts/voo/medir.cjs [--base url] [--fases plane,flight] [--pactos bat,bee] [--perfis parado,desvia] [--retrato] [--saida arq.json]
// parado = fica onde nasce, atirando sem parar; desvia = foge do que vem na direção dele e volta à altura do alvo.
// A morte vira contador (com o tempo real de renascer) para a fase ir até o fim. "toques" = vidas que iriam embora.
const { chromium } = require('playwright');
const fs = require('fs');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const BASE = arg('base', 'http://localhost:5173');
const EM_PE = process.argv.includes('--retrato');
const lista = (k, d) => arg(k, d).split(',');

(async () => {
  const b = await chromium.launch();
  const saida = [];
  const um = async (fase, pacto, perfil) => {
    const c = await b.newContext({ viewport: EM_PE ? { width: 390, height: 844 } : { width: 1280, height: 720 } });
    const p = await c.newPage();
    const erros = [];
    p.on('pageerror', (e) => erros.push(e.message));
    await p.goto(`${BASE}/?lang=pt-BR`);
    await p.waitForFunction(() => window.__skullshift?.scene.isActive('menu'), null, { timeout: 120000 });
    await p.evaluate(async (pacto) => {
      const m = await import('/src/game/progress.ts'); m.setFreePlay(true); m.setPact(pacto);
      (await import('/src/game/music.ts')).stopMusic();
      (await import('/src/game/settings.ts')).settings().autoFire = true;
    }, pacto);
    await p.evaluate(async (id) => {
      const L = await import('/src/game/level.ts');
      const g = window.__skullshift;
      g.scene.getScenes(false).forEach((s) => s.scene.key !== 'game' && (s.scene.isActive() || s.scene.isPaused()) && s.scene.stop());
      g.scene.start('game', { mode: 'story', devices: ['kb-full'], level: L.LEVELS.findIndex((l) => l.id === id) });
    }, fase);
    await p.waitForFunction(() => { const s = window.__skullshift.scene.getScene('game'); return s?.shmup && s.sys.isActive(); }, null, { timeout: 120000 });
    await p.evaluate((perfil) => {
      const s = window.__skullshift.scene.getScene('game'); const sh = s.shmup;
      const M = (window.__voo = { toques: [], escudo: 0, esq: 0, inim: 0, max: 0, fim: 0, t0: s.time.now, chefe0: 0, chefeMax: 0, gritos: 0 });
      const t = () => (s.time.now - M.t0) / 1000;
      sh.die = (time) => { M.toques.push(+t().toFixed(1)); sh.invulnUntil = time + 3600; if (sh.mount.shield) sh.shieldUp = true; };
      const hits = sh.hits.bind(sh);
      sh.hits = (...a) => { const up = sh.shieldUp; const n = M.toques.length; const r = hits(...a); if (up && !sh.shieldUp && n === M.toques.length) M.escudo++; return r; };
      const on = sh.squad.onSquad; sh.squad.onSquad = (...a) => { M.esq++; on?.(...a); };
      const vistos = new WeakSet();
      sh.host.win = () => { M.fim = t(); };
      const intent = sh.host.intent; let pica = 0;
      sh.host.intent = () => {
        const it = { ...intent(), move: 0, up: false, crouch: false, jump: false, jumpHeld: false, pick: false, guard: false };
        if (sh.boss && !M.chefe0) { M.chefe0 = t(); M.chefeMax = sh.boss.state.max; }
        for (const f of sh.squad.foes) if (!vistos.has(f)) { vistos.add(f); M.inim++; }
        M.max = Math.max(M.max, sh.squad.foes.filter((f) => f.hp > 0).length);
        if (perfil !== 'desvia') return it;
        // Soma o perigo de cada altura num futuro curto e vai para a menos perigosa, perto do alvo.
        const px = sh.x, py = sh.y - 14;
        const amea = [...sh.shots.filter((q) => q.enemy && q.r > 0).map((q) => ({ x: q.obj.x, y: q.obj.y, vx: q.vx, vy: q.vy, r: q.r })), ...sh.squad.foes.filter((f) => f.hp > 0 && f.r > 0).map((f) => ({ x: f.sprite.x, y: f.sprite.y, vx: -300, vy: 0, r: f.r }))];
        const alvo = sh.boss?.state.alive ? sh.boss.state.sprite.y : (sh.squad.foes.filter((f) => f.r > 0 && f.sprite.x > px + 80).sort((a, c) => a.sprite.x - c.sprite.x)[0]?.sprite.y ?? 315);
        let melhor = py, nota = Infinity;
        for (let y = 130; y <= 520; y += 26) {
          let n = Math.abs(y - alvo) / 120 + Math.abs(y - py) / 200;
          for (const a of amea) for (let k = 0.1; k <= 0.9; k += 0.1) { const yy = py + Math.sign(y - py) * Math.min(Math.abs(y - py), 300 * k); if (Math.hypot(a.x + a.vx * k - px, a.y + a.vy * k - yy) < a.r + 34) n += 6 * (1.1 - k); }
          if (n < nota) { nota = n; melhor = y; }
        }
        if (melhor < py - 10) it.up = true; else if (melhor > py + 10) it.crouch = true;
        // Grita quando há bastante tiro por perto.
        if (sh.mount.screech && s.time.now >= sh.screechReady && amea.filter((a) => Math.hypot(a.x - px, a.y - py) < 300).length >= 3 && ++pica % 2) { it.pick = true; M.gritos++; }
        return it;
      };
    }, perfil);
    // Para o laço do navegador e anda o jogo à mão, no passo fixo de 60 por segundo (tweens usam Date.now).
    const m = await p.evaluate(() => {
      const g = window.__skullshift; const M = window.__voo;
      g.loop.stop();
      let agora = performance.now(); const d0 = Date.now() - agora;
      performance.now = () => agora; Date.now = () => d0 + agora;
      let tempo = g.loop.time;
      for (let i = 0; i < 60 * 150 && !M.fim; i++) { agora += 1000 / 60; tempo += 1000 / 60; g.loop.time = tempo; g.loop.now = tempo; g.loop.delta = 1000 / 60; g.headlessStep(tempo, 1000 / 60); }
      return M;
    });
    const r = { fase, pacto, perfil, toques: m.toques.length, escudo: m.escudo, fim: +(+m.fim).toFixed(1), chefe: m.chefe0 ? +(m.fim - m.chefe0).toFixed(1) : null, inim: m.inim, max: m.max, esq: m.esq, gritos: m.gritos, quando: m.toques, erros: [...new Set(erros)] };
    saida.push(r);
    console.log(`${fase.padEnd(12)} ${pacto} ${perfil.padEnd(7)} toques ${String(r.toques).padStart(2)} (+${r.escudo}) fim ${r.fim}s chefe ${r.chefe ?? '-'} inim ${r.inim}/${r.max} esq ${r.esq} [${m.toques.join(' ')}]${erros.length ? ' ERRO ' + erros[0] : ''}`);
    await c.close();
  };
  const fila = lista('fases', 'plane,skyroute,stormflight,duskflight,flight').flatMap((f) => lista('pactos', 'bat,bee').flatMap((q) => lista('perfis', 'parado,desvia').map((k) => [f, q, k])));
  await Promise.all([0, 1, 2].map(async () => { while (fila.length) { const a = fila.shift(); await um(...a).catch((e) => { console.log('FALHOU', ...a, e.message.split('\n')[0]); process.exitCode = 1; }); } }));
  await b.close();
  if (arg('saida')) fs.writeFileSync(arg('saida'), JSON.stringify(saida, null, 1));
})();
