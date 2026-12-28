// Robô jogador: node bot.cjs <perfil> [segundos por fase]
// Perfis: agressivo, cauteloso, explorador, caotico, retrato (celular em pé)
const { chromium, devices } = require('playwright');
const fs = require('fs');
const profile = process.argv[2] || 'agressivo';
const SECS = Number(process.argv[3] || 9);
const OFFSET = Number(process.argv[4] || 0);
const COUNT = Number(process.argv[5] || 0);
const TAG = process.argv[6] || profile;
const rnd = (a) => a[Math.floor(Math.random() * a.length)];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// Pulo segurado (~0,26 s): com o pulo variável, um toque rápido dá só um pulinho.
let hop;

(async () => {
  const b = await chromium.launch();
  const ctx = profile === 'retrato' ? { ...devices['iPhone 13'] } : { viewport: { width: 1280, height: 720 } };
  const c = await b.newContext(ctx);
  const p = await c.newPage();
  let errs = [];
  p.on('pageerror', (e) => errs.push(e.message + ' | ' + (e.stack || '').split('\n').slice(1, 3).join(' / ')));
  await p.goto(process.env.BASE || 'http://localhost:5173');
  await p.waitForFunction(() => window.__skullshift?.scene.isActive('menu'), null, { timeout: 180000 });
  await p.evaluate(async () => { const m = await import('/src/game/progress.ts'); m.setFreePlay(true); });
  const total = await p.evaluate(async () => (await import('/src/game/level.ts')).LEVELS.length);
  const kb = p.keyboard;
  hop = async () => { await kb.down('w'); await sleep(260); await kb.up('w'); };
  const state = () =>
    p.evaluate(() => {
      const s = window.__skullshift.scene.getScene('game');
      const pl = s?.players?.[0];
      if (!pl || !s.level) return null;
      // near: o inimigo mais perto À FRENTE (dx positivo). Ignora quem está muito acima ou abaixo
      // (|Δpés| > 120) e as aranhas ainda penduradas no teto (antes, o robô defendia o ar para sempre).
      let near = 9999;
      const hanging = (f) => (s.hangers ?? []).some((h) => h.f === f && h.state !== 'free');
      for (const e of s.enemies ?? []) {
        if (!e.f.alive || e.f.team === pl.team || hanging(e.f)) continue;
        if (Math.abs((e.f.feet ?? e.f.y) - (pl.feet ?? pl.y)) > 120) continue;
        const dx = e.f.x - pl.x;
        if (dx >= 0) near = Math.min(near, dx);
      }
      const ground = typeof s.level.isGround === 'function' ? (x) => s.level.isGround(x) : () => true;
      // gap: vão logo à frente (o robô pula andando em vez de pular parado e cair na água).
      const gap = !ground(pl.x + 70);
      // gapIn: distância até o 1º buraco entre x+32 e x+224 (passo 16); 9999 se não houver.
      // No pique, uma leitura por turno anda 135–200 px: só olhar x+70 chegava tarde.
      let gapIn = 9999;
      for (let d = 32; d <= 224; d += 16) if (!ground(pl.x + d)) { gapIn = d; break; }
      // Voo: a caveira fica escondida e quem anda é a câmera do ShmupSystem (só leitura).
      const sh = s.shmup;
      const x = sh ? sh.camX : pl.x;
      const alive = sh ? !!sh.alive : pl.alive;
      return { x, w: s.level.width, alive, deaths: s.deaths, ended: !!s.ended, char: pl.def.id, near, cut: !!s.cutscene, boss: !!s.boss, gap, gapIn, shmup: !!sh };
    });

  // Um "turno" de cada perfil (~0,25–0,5 s de entradas).
  const turns = {
    async agressivo(st) {
      await kb.down('d'); await kb.down('Shift');
      // Vão à frente: pula segurando a direita (os 30% ao acaso continuam).
      if (st && st.gapIn < 150) await hop();
      await kb.press('j'); await sleep(120); await kb.press('j');
      if (Math.random() < 0.3) await hop();
      await sleep(150);
    },
    async cauteloso(st) {
      if (st?.shmup) {
        // Voo: segura o tiro e avança um pouco (no voo não há inimigos em s.enemies).
        await kb.down('j'); await kb.down('d'); await sleep(260); await kb.up('d');
        await sleep(80);
        return;
      }
      // Defendendo 6 turnos seguidos sem o inimigo mudar de lugar: dá um passo à frente.
      const same = st && Math.abs(st.near) < 170 && Math.abs(st.near - guardNear) < 4;
      guardTurns = same ? guardTurns + 1 : 0;
      if (st) guardNear = st.near;
      if (st && Math.abs(st.near) < 170 && guardTurns < 6) {
        // Inimigo perto: defende um pouco e tenta o CONTRA (um toque isolado de ataque na hora do golpe).
        await kb.up('d');
        await kb.down('q'); await sleep(220); await kb.up('q');
        await sleep(120);
        await kb.press('j');
        await sleep(320);
      } else if (st?.gap) {
        // Vão à frente: pulo segurando a direita, como uma pessoa faria.
        await kb.down('d'); await hop(); await sleep(120); await kb.up('d');
      } else {
        if (guardTurns >= 6) guardTurns = 0;
        await kb.down('d'); await sleep(260); await kb.up('d');
        if (Math.random() < 0.25) await hop();
      }
      await sleep(80);
    },
    async explorador() {
      await kb.down('d');
      await kb.down('w'); await sleep(200); await kb.up('w'); await sleep(40); await hop(); // pulo duplo
      if (Math.random() < 0.4) await kb.press('e');
      if (Math.random() < 0.2) { await kb.down('s'); await kb.press('e'); await kb.up('s'); } // guardar item
      if (Math.random() < 0.15) await kb.press('r'); // soltar reserva
      if (Math.random() < 0.2) { await kb.down('w'); await sleep(250); await kb.up('w'); } // escadas / voo
      await sleep(120);
    },
    async caotico() {
      const keys = ['a', 'd', 'w', 's', 'j', 'k', 'q', 'e', 'r', 'Shift', 'Space', 'ArrowUp', 'ArrowDown'];
      for (let i = 0; i < 4; i++) {
        const k = rnd(keys);
        if (Math.random() < 0.5) await kb.press(k);
        else { await kb.down(k); await sleep(Math.random() * 200); await kb.up(k); }
      }
      await sleep(60);
    },
    async retrato() {
      await kb.down('d'); await kb.press('j');
      if (Math.random() < 0.35) await hop();
      await sleep(250);
    },
  };
  const turn = turns[profile] ?? turns.agressivo;
  // Estado do cauteloso: turnos seguidos defendendo com o mesmo "near".
  let guardTurns = 0, guardNear = 9999;
  // As fases coop_* pedem dupla (passe, degrau): ficam fora da varredura solo e são medidas
  // pelos robôs de dupla de scripts/coop (o coletor escreve a linha no resumo).
  const ids = await p.evaluate(async () => (await import('/src/game/level.ts')).LEVELS.map((l) => l.id));

  const report = [];
  for (let n = 0; n < (COUNT || total); n++) {
    const lv = (n + OFFSET) % total;
    if (String(ids[lv]).startsWith('coop_')) continue;
    errs = [];
    guardTurns = 0; guardNear = 9999;
    await p.evaluate((lv) => (window.__skullshift.scene.getScenes(false).forEach(s => s.scene.key !== 'game' && s.scene.isActive() && s.scene.stop()), window.__skullshift.scene.start('game', { mode: 'story', devices: ['kb-full'], level: lv })), lv);
    await sleep(1300);
    const t0 = Date.now();
    let maxX = 0, startX = null, lastX = null, stuckFor = 0, maxStuck = 0, st = null;
    while (Date.now() - t0 < SECS * 1000) {
      st = await state().catch(() => null);
      if (st) {
        if (startX === null) startX = st.x;
        maxX = Math.max(maxX, st.x);
        if (!st.cut && st.alive && lastX !== null && Math.abs(st.x - lastX) < 2) stuckFor += 1; else stuckFor = 0;
        maxStuck = Math.max(maxStuck, stuckFor);
        lastX = st.x;
        if (st.cut) await kb.press('j'); // passa as falas
      }
      await turn(st);
    }
    for (const k of ['d', 'a', 'Shift', 'q', 's', 'w', 'j']) await kb.up(k).catch(() => {});
    const fin = (await state().catch(() => null)) ?? st ?? {};
    const id = await p.evaluate(() => window.__skullshift.scene.getScene('game').level?.def.id).catch(() => '?');
    // Causa e lugar das mortes da fase (mapa de mortes do jogo, se existir).
    const causas = await p.evaluate((id) => { const r = window.__skullshiftDeaths?.() ?? []; return r.find((x) => x.level === id) ?? null; }, id).catch(() => null);
    report.push({
      lv, id, causas,
      progresso: fin.w ? Math.min(100, Math.round(((maxX - (startX ?? 0)) / fin.w) * 100)) : 0,
      mortes: fin.deaths ?? 0,
      terminou: !!fin.ended,
      travadoMax: maxStuck, // turnos seguidos sem sair do lugar
      forma: fin.char,
      erros: [...new Set(errs)].slice(0, 3),
    });
    fs.writeFileSync(`rel_${TAG}.json`, JSON.stringify(report, null, 1));
  }
  await b.close();
  console.log('fim', profile, report.length);
})();
