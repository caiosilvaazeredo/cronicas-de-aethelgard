// Volta 4 (cópia do volta3-bot.cjs + go.sprint = segurar CORRER): robôs do coop como "controles" (trocam o read() do PlayerController da página, o mesmo que o teclado
// usa). Servem no coop local (os dois jogadores na mesma página) e no online (cada página só comanda o seu assento:
// o read() do controle local é o que vai para a rede, com o atraso do lockstep).
//
// installBot(page, cfg) — cfg.brain:
//   'boss'    : o robô do chefe (ver volta3-chefe.cjs): alvo a 300 px, o outro nas costas, pula a investida,
//               reanima; cfg.strong = foge das pedras, bate nas aberturas, apara.
//   'passive' : anda até a arena e fica parado na frente do troll (sem pular, bater nem reanimar), para a dupla cair.
//   'goals'   : segue window.__goals[pi] = { x, jump?: [x...], climb?, attack?, pick?, reserve?, hold? } (fase comum).
// Também registra textos de aviso (popText) e mortes por padrão do troll em window.__bot.

async function installBot(page, cfg) {
  await page.evaluate(async (cfg) => {
    const { PlayerController } = await import('/src/game/controls.ts');
    const B = (window.__bot = Object.assign(window.__bot || {}, { cfg, jumps: 0, charges: 0, slams: 0, stomps: 0, parryTry: 0, deathsBy: {}, chargeHits: [], popTexts: [], restarts: 0, reads: 0 }));
    window.__goals = window.__goals || [null, null];
    const mem = [0, 1].map(() => ({ jumpHeld: false, atkHeld: false, jt: 0, js: 0, lastX: 0, stuck: 0, pj: false, pickHeld: false, resHeld: false, upHeld: false }));
    B.mem = mem;
    let lastPhase = '', gRef = null;
    const brain = (g, pi) => {
      const f = g.players[pi], o = g.players[1 - pi], m = mem[pi];
      const it = { move: 0, jump: false, guard: false, attack: false, pick: false, crouch: false, jumpHeld: false, sprint: false, attackHeld: false };
      const s = g.coop?.state;
      if (!s || !f || !o) return it;
      B.reads++;
      const fr = g.coop.frame;
      const D = g.net ? (g.net.lock?.delay ?? 0) : 0;
      let wantJump = false, attack = false, want = f.x, face = 0, pick = false, reserve = false, climb = false;
      const sim = g.coop.boss?.sim, bs = s.boss;
      if (B.cfg.brain === 'goals') {
        const go = window.__goals[pi];
        if (go) {
          if (go.x != null) want = go.x;
          // Pulos marcados: [x, 'single' | 'double'] quando passa por x indo para o alvo (no chão ou nadando).
          for (const [jx, kind] of go.jump || []) {
            if (m.jt === 0 && f.alive && (f.onGround || f.swimming) && Math.abs(f.x - jx) < (Math.sign(f.x - jx) === Math.sign(want - f.x) ? (go.jafter ?? go.jtol ?? 18) : (go.jtol ?? 18)) && Math.abs(want - f.x) > 30 && m.lastJx !== jx + ':' + Math.round(f.feet / 20)) {
              m.jt = fr; m.js = 0; m.noDj = kind === 'single'; m.lastJx = jx + ':' + Math.round(f.feet / 20); B.jumps++;
            }
          }
          if (go.attack) attack = true;
          if (go.hold) attack = 'hold';
          pick = !!go.pick; reserve = !!go.reserve; climb = !!go.climb; m.sprint = !!go.sprint;
          if (go.dj) m.forceDj = true;
        }
        if (!f.alive && s.balloons[pi]) want = o.x;
        else if (f.alive && !o.alive && s.balloons[1 - pi] && !(go && go.noRevive)) { want = s.balloons[1 - pi].x; attack = 'hold'; }
        const en = (g.enemies ?? []).find((e) => e.f.alive && Math.abs(e.f.x - f.x) < 110 && Math.abs(e.f.feet - f.feet) < 90);
        if (en && attack !== 'hold' && !(go && go.peace)) { attack = true; face = Math.sign(en.f.x - f.x); }
        if (go && go.stuckJump !== false) {
          if (Math.abs(f.x - m.lastX) < 1 && Math.abs(want - f.x) > 24 && f.alive) m.stuck++; else m.stuck = 0;
          m.lastX = f.x;
          if (m.stuck > 6 && m.jt === 0) { m.jt = fr; m.js = 0; m.noDj = false; m.stuck = 0; B.stuckJumps = (B.stuckJumps || 0) + 1; }
        }
        if (go && go.tide != null && f.alive) { const low = (g.level.tide ?? 0) < 6; if ((go.tide === 'low') !== low) want = go.waitX ?? f.x; }
      } else if (g.screen === 0 || !sim || !bs) {
        // Cenário 0 do chefe: andam até a borda (a câmera espera os dois), batem no gnoll, pulam se travarem.
        want = 1270 - pi * 20;
        const en = (g.enemies ?? []).find((e) => e.f.alive && Math.abs(e.f.x - f.x) < 120);
        if (en) { attack = true; face = Math.sign(en.f.x - f.x); }
        if (Math.abs(f.x - m.lastX) < 1 && Math.abs(want - f.x) > 20) m.stuck++; else m.stuck = 0;
        m.lastX = f.x;
        if (m.stuck > 6) { wantJump = true; m.stuck = 0; }
      } else if (B.cfg.brain === 'passive') {
        want = Math.max(1300, Math.min(2540, sim.x + (bs.facing ?? -1) * 120));
      } else {
        if (sim.phase !== lastPhase) {
          if (sim.phase === 'chargeWarn') B.charges++;
          if (sim.phase === 'slamWarn') B.slams++;
          if (sim.phase === 'stompWarn') B.stomps++;
          lastPhase = sim.phase;
        }
        const strong = B.cfg.strong;
        const fac = bs.facing ?? -1, tg = bs.target ?? 0;
        const open = bs.stun > 0 || bs.exposed > 0 || bs.turning > 0;
        if (!f.alive) { want = s.balloons[pi] ? o.x : f.x; }
        else if (!o.alive && s.balloons[1 - pi]) { want = s.balloons[1 - pi].x; attack = 'hold'; }
        else if (strong && open && sim.phase !== 'charge') { want = sim.x - fac * 85; attack = true; face = Math.sign(sim.x - f.x); }
        else if (pi === tg) want = sim.x + fac * 300;
        else { want = sim.x - fac * 90; attack = true; face = Math.sign(sim.x - f.x); }
        if (strong && f.alive && sim.phase === 'stompWarn' && sim.rocks.length) {
          const r = sim.rocks.reduce((a, x) => (Math.abs(x - f.x) < Math.abs(a - f.x) ? x : a));
          if (Math.abs(r - f.x) < 90) { let side = f.x >= r ? 1 : -1; if (r + side * 110 > 2530 || r + side * 110 < 1310) side = -side; want = r + side * 110; attack = false; face = 0; }
        }
        want = Math.max(1300, Math.min(2540, want));
        if (strong && f.alive && pi === tg && sim.phase === 'slamWarn' && sim.t <= 7 + D) {
          const inReach = Math.sign(f.x - sim.x) === fac && Math.abs(f.x - sim.x) < 240;
          if (inReach && !m.pj) { attack = 'edge'; m.pj = true; B.parryTry++; }
        }
        if (sim.phase !== 'slamWarn') m.pj = false;
        const inPath = Math.sign(f.x - sim.x) === sim.dir;
        if (f.alive && inPath && (sim.phase === 'chargeWarn' || sim.phase === 'charge')) {
          const tc = Math.max(0, (Math.abs(f.x - sim.x) - 75) / 14.2) + (sim.phase === 'chargeWarn' ? sim.t : 0);
          want = f.x;
          if (m.jt === 0 && tc <= (B.cfg.lead ?? 34) + D) { m.jt = fr; m.js = 0; B.jumps++; }
        }
      }
      if (m.forceDj && m.jt === 0 && wantJump) { m.jt = fr; m.js = 0; }
      m.forceDj = false;
      const dx = want - f.x;
      if (Math.abs(dx) > (B.cfg.tol ?? 14)) it.move = Math.sign(dx);
      else if (attack && face && f.facing !== face) it.move = face;
      // Pulo cheio + 2º pulo perto do alto (soltar abaixo de −230 cortaria o 1º pulo).
      let jh = false;
      if (m.jt > 0) {
        const e = fr - m.jt;
        const vy = f.body.velocity.y;
        if (m.js === 0) { jh = true; if (e > 2 + D && vy > -230) m.js = 1; }
        else if (m.js === 1) { jh = false; if (m.noDj) m.js = 3; else if (vy > -40) m.js = 2; }
        else if (m.js === 2) { jh = true; m.js = 4; m.dj = fr; }
        else if (m.js === 4) { jh = true; if (fr - m.dj > 6 + D && vy > 0) m.js = 3; }
        if (e > 100 || e < 0 || (m.js === 3 && f.onGround && e > 6)) { m.jt = 0; m.js = 0; }
      } else if (wantJump) jh = true;
      it.jump = jh && !m.jumpHeld; it.jumpHeld = jh; m.jumpHeld = jh;
      const ah = attack === 'hold' || attack === 'edge' || (attack === true && fr % 12 < 6);
      it.attack = ah && !m.atkHeld; it.attackHeld = ah; m.atkHeld = ah;
      it.pick = pick && !m.pickHeld; m.pickHeld = pick;
      it.reserve = reserve && !m.resHeld; m.resHeld = reserve;
      if (climb) { it.climb = true; it.up = true; }
      if (m.sprint) it.sprint = true;
      return it;
    };
    if (!PlayerController.prototype.__origRead) PlayerController.prototype.__origRead = PlayerController.prototype.read;
    PlayerController.prototype.read = function () {
      const g = window.__skullshift.scene.getScene('game');
      if (window.__bot?.cfg && g?.sys?.isActive() && g.coop) {
        const pi = g.net ? g.net.seat : g.controllers.indexOf(this);
        if (pi === 0 || pi === 1) { if (!(window.__bot.only != null && window.__bot.only !== pi)) return brain(g, pi); }
      }
      return this.__origRead();
    };
    const watch = () => {
      const g = window.__skullshift.scene.getScene('game');
      if (g && g !== gRef && g.popText) {
        gRef = g;
        const op = g.popText.bind(g); g.popText = (x, y, t, c) => { B.popTexts.push({ t, f: g.coop?.frame }); return op(x, y, t, c); };
        const ok = g.killFighter.bind(g);
        g.killFighter = (fi, by, why) => {
          const sm = g.coop?.boss?.sim;
          if (fi?.alive && sm && g.screen === 1) { const k = sm.phase; B.deathsBy[k] = (B.deathsBy[k] || 0) + 1; }
          if (fi?.alive) (B.deaths = B.deaths || []).push({ pi: g.players.indexOf(fi), why, x: Math.round(fi.x), screen: g.screen, f: g.coop?.frame });
          return ok(fi, by, why);
        };
      }
      if (g?.ui && !g.ui.__w && g.ui.banner) {
        g.ui.__w = true;
        const ob = g.ui.banner.bind(g.ui); g.ui.banner = (t, ms, sub) => { (B.banners = B.banners || []).push({ t, sub, f: g.coop?.frame, at: Date.now() }); return ob(t, ms, sub); };
      }
      requestAnimationFrame(watch);
    };
    requestAnimationFrame(watch);
  }, cfg);
}
module.exports = { installBot };
