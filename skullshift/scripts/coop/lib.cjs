// Utilitários do testador do coop: navegador, estado do jogo e dois "robôs" de teclado (P1 = WASD+F, P2 = setas+Enter).
const { chromium, devices } = require('playwright');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const BASE = process.env.BASE || 'http://localhost:5177';
const OUT = __dirname + '/../../validacao/coop/v1/' + (process.env.OUTSUB || '');
const KEYS = [
  { left: 'a', right: 'd', jump: 'w', attack: 'f', pick: 'e', down: 's', reserve: 'r', guard: 'q' },
  { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', attack: 'Enter', pick: 'Period', down: 'ArrowDown', reserve: 'Comma', guard: 'Shift' },
];

async function open(opts = {}) {
  const b = await chromium.launch();
  const ctxOpts = opts.mobile ? { ...devices['iPhone 13'], locale: 'pt-BR', ...(opts.landscape ? { viewport: { width: 844, height: 390 } } : {}) } : { viewport: process.env.SMALL ? { width: 640, height: 360 } : { width: 1280, height: 720 }, locale: 'pt-BR' };
  const ctx = await b.newContext(ctxOpts);
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message + ' | ' + (e.stack || '').split('\n').slice(1, 3).join(' / ')));
  p.on('console', (m) => { if (m.type() === 'error' && !m.text().includes('Texture key already in use')) errs.push('console: ' + m.text().slice(0, 200)); });
  await p.goto(BASE);
  await p.waitForFunction(() => window.__skullshift?.scene.isActive('menu'), null, { timeout: 180000 });
  if (opts.clear !== false) await p.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.includes('coop')) localStorage.removeItem(k); });
  return { b, ctx, p, errs };
}

const active = (p) => p.evaluate(() => window.__skullshift.scene.getScenes(true).map((s) => s.scene.key + (s.stage ? ':' + s.stage : '')));
const shot = (p, name) => p.screenshot({ path: OUT + name + '.png' });

const state = (p) =>
  p.evaluate(() => {
    const g = window.__skullshift.scene.getScene('game');
    if (!g || !g.sys.isActive() || !g.players?.length) return null;
    const c = g.coop;
    const pl = g.players.map((f) => ({ x: Math.round(f.x), feet: Math.round(f.feet), alive: f.alive, form: f.def.id, vy: Math.round(f.body.velocity.y), g: !!f.onGround, bh: f.body.height, bw: f.body.width, hp: f.hp, gapR: g.level.groundY(f.x + 56) == null || g.level.groundY(f.x + 56) > f.feet + 40, gapL: g.level.groundY(f.x - 56) == null || g.level.groundY(f.x - 56) > f.feet + 40 }));
    const en = (g.enemies ?? []).filter((e) => e.f.alive).map((e) => ({ x: Math.round(e.f.x), feet: Math.round(e.f.feet), id: e.f.def.id }));
    const s = c?.state;
    return {
      screen: g.screen, pl, en, ended: !!g.ended, lvl: g.levelIndex,
      lives: s?.lives, balloons: s?.balloons?.map((b) => (b ? { x: Math.round(b.x), y: Math.round(b.y), left: b.left, revive: b.revive } : null)),
      pass: s?.pass ? { ...s.pass } : null, cam: s ? { ...s.cam } : null, stats: s ? JSON.parse(JSON.stringify(s.stats)) : null,
      boss: s?.boss ? JSON.parse(JSON.stringify(s.boss)) : null,
      items: (g.items ?? []).map((i) => ({ x: Math.round(i.sprite?.x ?? i.x), kind: i.kind })),
      keyHeld: !!g.puzzle?.held, scenes: window.__skullshift.scene.getScenes(true).map((x) => x.scene.key),
    };
  });

// Teclas por jogador.
const down = (p, pi, k) => p.keyboard.down(KEYS[pi][k]);
const up = (p, pi, k) => p.keyboard.up(KEYS[pi][k]);
async function tap(p, pi, k, ms = 90) { await down(p, pi, k); await sleep(ms); await up(p, pi, k); }
async function releaseAll(p) { for (const ks of KEYS) for (const k of Object.values(ks)) await p.keyboard.up(k); }

/**
 * Leva os dois até os alvos tx[pi] (px do mundo; null = parado). Pula quando trava, pula duplo, ataca
 * inimigo à frente. Devolve { ok, ms, stuck[] }.
 */
async function drive(p, tx, { timeout = 15000, tol = 14, attack = true, onTick } = {}) {
  const t0 = Date.now();
  const last = [null, null];
  const held = [null, null];
  const jumpAt = [0, 0];
  const stuck = [0, 0];
  let st;
  while (Date.now() - t0 < timeout) {
    st = await state(p);
    if (!st) { await sleep(100); continue; }
    if (onTick && (await onTick(st)) === true) break;
    let done = true;
    for (const pi of [0, 1]) {
      const me = st.pl[pi];
      const goal = typeof tx[pi] === 'function' ? tx[pi](st) : tx[pi];
      if (goal == null || !me.alive) { if (held[pi]) { await up(p, pi, held[pi]); held[pi] = null; } continue; }
      const dx = goal - me.x;
      const want = Math.abs(dx) <= tol ? null : dx > 0 ? 'right' : 'left';
      if (want) done = false;
      if (held[pi] !== want) { if (held[pi]) await up(p, pi, held[pi]); if (want) await down(p, pi, want); held[pi] = want; }
      // Travado: sem progresso em ~400 ms → pulo (segurado) e, no ar, segundo pulo.
      const now = Date.now();
      if (want && last[pi] && Math.abs(me.x - last[pi].x) < 3 && now - last[pi].t > 380) {
        stuck[pi]++;
        if (now - jumpAt[pi] > 700) {
          jumpAt[pi] = now;
          (async () => { await down(p, pi, 'jump'); await sleep(240); await up(p, pi, 'jump'); await sleep(140); await down(p, pi, 'jump'); await sleep(240); await up(p, pi, 'jump'); })();
        }
        last[pi] = { x: me.x, t: now };
      } else if (!last[pi] || Math.abs(me.x - last[pi].x) >= 3) last[pi] = { x: me.x, t: now };
      if (want && me.g && (want === 'right' ? me.gapR : me.gapL) && now - jumpAt[pi] > 500) {
        jumpAt[pi] = now;
        (async () => { await down(p, pi, 'jump'); await sleep(250); await up(p, pi, 'jump'); await sleep(120); await down(p, pi, 'jump'); await sleep(250); await up(p, pi, 'jump'); })();
      }
      if (attack && st.en.some((e) => Math.abs(e.x - me.x) < 110 && Math.abs(e.feet - me.feet) < 90)) tap(p, pi, 'attack', 60);
    }
    if (done) break;
    await sleep(60);
  }
  for (const pi of [0, 1]) if (held[pi]) await up(p, pi, held[pi]);
  const st2 = await state(p);
  return { ok: st2 && [0, 1].every((pi) => { const g = typeof tx[pi] === 'function' ? tx[pi](st2) : tx[pi]; return g == null || Math.abs(st2.pl[pi].x - g) <= tol + 10; }), ms: Date.now() - t0, stuck, st: st2 };
}

/** Ajuda do testador (anotada): põe o jogador pi em (x, pés). */
const teleport = (p, pi, x, feet) => p.evaluate(([pi, x, feet]) => { const g = window.__skullshift.scene.getScene('game'); g.players[pi].respawn(x, feet); }, [pi, x, feet]);

module.exports = { open, active, shot, state, down, up, tap, releaseAll, drive, teleport, sleep, KEYS, OUT };

/** Começa uma fase do coop direto (atalho do testador; o caminho pelo menu é testado à parte). */
async function startLevel(p, level, diff = 'normal', fixGnome = process.env.FIXGNOME !== '0') {
  if (fixGnome) await gnomeFix(p);
  await p.evaluate(([level, diff]) => {
    const any = window.__skullshift.scene.getScenes(true)[0];
    any.scene.start('loading', { next: 'game', data: { mode: 'coop', devices: ['kb-left', 'kb-right'], coop: { level, diff } } });
  }, [level, diff]);
  await p.waitForFunction(() => window.__skullshift.scene.getScene('game')?.players?.length === 2, null, { timeout: 90000 });
  await sleep(2600);
}
/**
 * CONTORNO DO TESTADOR (bug S1): o preload da GameScene só baixa os "bichos preguiçosos" citados na fase
 * (lazytex BEASTS inclui 'gnome'); o coop não cita o gnomo da Bolota → textura faltando (32×32), corpo
 * 7 px dentro do chão, Bolota cai no vazio ao nascer e a cada volta.
 */
async function gnomeFix(p) {
  await p.evaluate(async (extra) => {
    const { LEVELS } = await import('/src/game/level.ts');
    await import('/src/game/coopslot.ts');
    for (const d of LEVELS) if (String(d.id).startsWith('coop_')) d.__testChars = ['gnome', ...extra];
    window.__gnomeFix = true;
  }, (process.env.FIXTROLL === '1') ? ['troll'] : []);
}
module.exports.gnomeFix = (p) => gnomeFix(p);
/** Reanima o caído: o vivo anda até o balão e segura ATACAR. */
async function revive(p, by) {
  const t0 = Date.now();
  const other = 1 - by;
  let st = await state(p);
  if (!st?.balloons?.[other]) return { ok: false, why: 'sem balão' };
  await drive(p, by === 0 ? [st.balloons[other].x - 20, null] : [null, st.balloons[other].x - 20], { timeout: 6000, attack: false });
  await down(p, by, 'attack');
  for (let i = 0; i < 40; i++) { st = await state(p); if (st.pl[other].alive) break; await sleep(100); }
  await up(p, by, 'attack');
  return { ok: st.pl[other].alive, ms: Date.now() - t0, revives: st.stats.revives };
}
module.exports.startLevel = startLevel;
module.exports.revive = revive;
module.exports.tileX = (sc, t) => sc * 1280 + t * 64 + 32;
