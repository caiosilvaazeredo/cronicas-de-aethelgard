// Volta 4 (cópia do volta3-chefe.cjs; TAP=n GAP=g: pulo duplo com dois toques de n quadros, o 2º g quadros depois de soltar o 1º)
// Volta 3 (R3): Troll do Vau vencido de verdade por dois robôs, sem mexer na vida do troll.
// Uso: NODE_PATH=/opt/node-tools/node_modules BASE=http://localhost:5177 node volta3-chefe.cjs easy|normal [perfil] [limite_s]
//
// Os robôs são "controles": trocam o `controllers[i]` da GameScene (o mesmo `read()` que o teclado dá, uma
// leitura por atualização do jogo). Assim reagem no mesmo passo que um jogador no teclado reagiria, sem o
// atraso de evento de tecla (neste contêiner carregado o jogo roda ~11 atualizações/s, 4 quadros cada).
// Perfis:
//   simples: o alvo fica a 300 px, o outro bate nas costas, quem está no caminho da investida pula no aviso
//            laranja (pulo cheio + pulo duplo no alto, na hora do troll passar), reanima quem cair.
//   forte:   o simples + foge da sombra das pedras + os dois batem quando o troll está atordoado/exposto/virando
//            + o alvo apara a pancada (ATACAR no fim do aviso) quando está no alcance.
// Nada mexe na vida do troll nem nos jogadores. Conta tentativas (fins de jogo), quedas da dupla, mortes por
// padrão, tempo real e tempo de jogo (quadros/60). Captura o aviso "+N / queda da dupla" na 1ª vez que aparece.
const L = require('./lib.cjs');
const diff = process.argv[2] || 'easy';
const profile = process.argv[3] || 'simples';
const LIMIT_S = Number(process.argv[4] || 1200);
const tag = `chefe-${diff}-${profile}${process.env.TAP ? "-toque" + process.env.TAP : ""}`;
const log = [];
const note = (m) => { log.push(m); console.log(m); };

function install(cfg) {
  const B = (window.__bot = { cfg, jumps: 0, charges: 0, slams: 0, stomps: 0, parryTry: 0, deathsBy: {}, chargeHits: [], popTexts: [], restarts: 0, upd: 0 });
  const mem = [0, 1].map(() => ({ jumpHeld: false, atkHeld: false, jt: 0, js: 0, lastX: 0, stuck: 0, pj: false }));
  let lastPhase = '', gRef = null, ctrlRef = null;
  const rd = (g, pi) => {
    const f = g.players[pi], o = g.players[1 - pi], m = mem[pi];
    const it = { move: 0, jump: false, guard: false, attack: false, pick: false, crouch: false, jumpHeld: false, sprint: false, attackHeld: false };
    const fr = g.coop?.frame ?? 0;
    if (pi === 0) B.upd++;
    let wantJump = false, attack = false, want = f.x, face = 0;
    const sim = g.coop?.boss?.sim, bs = g.coop?.state?.boss, s = g.coop?.state;
    if (!s) return it;
    if (B.testJump) { if (m.jt === 0 && pi === 0 && B.testJump === 1) { m.jt = fr; m.js = 0; B.testJump = 2; } }
    else if (g.screen === 0 || !sim || !bs) {
      // Cenário 0: andam até a borda (a câmera espera os dois), batem no gnoll e pulam se travarem.
      want = 1270 - pi * 20;
      const en = (g.enemies ?? []).find((e) => e.f.alive && Math.abs(e.f.x - f.x) < 120);
      if (en) { attack = true; face = Math.sign(en.f.x - f.x); }
      if (Math.abs(f.x - m.lastX) < 1 && Math.abs(want - f.x) > 20) m.stuck++; else m.stuck = 0;
      m.lastX = f.x;
      if (m.stuck > 4) { wantJump = true; m.stuck = 0; }
    } else {
      if (pi === 0 && sim.phase !== lastPhase) {
        if (sim.phase === 'chargeWarn') B.charges++;
        if (sim.phase === 'slamWarn') B.slams++;
        if (sim.phase === 'stompWarn') B.stomps++;
        lastPhase = sim.phase;
      }
      const fac = bs.facing ?? -1, tg = bs.target ?? 0;
      const open = bs.stun > 0 || bs.exposed > 0 || bs.turning > 0;
      if (!f.alive) { want = s.balloons[pi] ? o.x : f.x; }
      else if (!o.alive && s.balloons[1 - pi]) { want = s.balloons[1 - pi].x; attack = 'hold'; }
      else if (cfg.strong && open && sim.phase !== 'charge') { want = sim.x - fac * 85; attack = true; face = Math.sign(sim.x - f.x); }
      else if (pi === tg) want = sim.x + fac * 300;
      else { want = sim.x - fac * 90; attack = true; face = Math.sign(sim.x - f.x); }
      if (cfg.strong && f.alive && sim.phase === 'stompWarn' && sim.rocks.length) {
        const r = sim.rocks.reduce((a, x) => (Math.abs(x - f.x) < Math.abs(a - f.x) ? x : a));
        if (Math.abs(r - f.x) < 90) { let side = f.x >= r ? 1 : -1; if (r + side * 110 > 2530 || r + side * 110 < 1310) side = -side; want = r + side * 110; attack = false; face = 0; }
      }
      want = Math.max(1300, Math.min(2540, want));
      // Aparar: o alvo, no alcance da pancada, aperta ATACAR no fim do aviso (janela PARRY quadros).
      if (cfg.strong && f.alive && pi === tg && sim.phase === 'slamWarn' && sim.t <= 7) {
        const inReach = Math.sign(f.x - sim.x) === fac && Math.abs(f.x - sim.x) < 240;
        if (inReach && !m.pj) { attack = 'edge'; m.pj = true; B.parryTry++; }
      }
      if (sim.phase !== 'slamWarn') m.pj = false;
      // Investida: quem está no caminho fica parado e pula na hora do troll passar (contato ≈ distância/14,2).
      const inPath = Math.sign(f.x - sim.x) === sim.dir;
      if (f.alive && inPath && (sim.phase === 'chargeWarn' || sim.phase === 'charge')) {
        const tc = Math.max(0, (Math.abs(f.x - sim.x) - 75) / 14.2) + (sim.phase === 'chargeWarn' ? sim.t : 0);
        want = f.x;
        if (m.jt === 0 && tc <= cfg.lead) { m.jt = fr; m.js = 0; B.jumps++; }
      }
    }
    // Andar (para quando chega; vira para o alvo antes de bater).
    const dx = want - f.x;
    if (Math.abs(dx) > 14) it.move = Math.sign(dx);
    else if (attack && face && f.facing !== face) it.move = face;
    // Pulo: o da investida (cheio, solta perto do alto, 2º pulo no alto) ou o de destravar.
    let jh = false;
    if (m.jt > 0) {
      const e = fr - m.jt;
      // Solta o 1º pulo assim que vy > −230 (soltar antes disso corta o pulo) e aperta o 2º na leitura seguinte.
      if (cfg.tap) {
        if (m.js === 0) { jh = e < cfg.tap; if (!jh) { m.js = 1; m.rel = fr; } }
        else if (m.js === 1) { jh = false; if (fr - m.rel >= cfg.gap) { m.js = 5; m.dj = fr; jh = true; } }
        else if (m.js === 5) { jh = fr - m.dj < cfg.tap; if (!jh) m.js = 3; }
      } else
      if (m.js === 0) { jh = !(e > 2 && f.body.velocity.y > -230); if (!jh) m.js = 2; }
      else if (m.js === 2) { jh = true; m.js = 4; m.dj = fr; }
      else if (m.js === 4) { jh = true; if (fr - m.dj > 6 && f.body.velocity.y > 0) m.js = 3; }
      if (e > 90 || e < 0 || (m.js === 3 && f.onGround)) { m.jt = 0; m.js = 0; }
    } else if (wantJump) jh = true;
    it.jump = jh && !m.jumpHeld; it.jumpHeld = jh; m.jumpHeld = jh;
    if (B.testJump && pi === 0 && m.jt) (B.tl = B.tl || []).push([fr - m.jt, m.js, +jh, +it.jump, Math.round(f.body.velocity.y)].join(":"));
    // Ataque: 'hold' = segurar (reanimar); true = golpes seguidos; 'edge' = um aperto (aparar).
    const ah = attack === 'hold' || attack === 'edge' || (attack === true && fr % 12 < 6);
    it.attack = ah && !m.atkHeld; it.attackHeld = ah; m.atkHeld = ah;
    return it;
  };
  const watch = () => {
    const g = window.__skullshift.scene.getScene('game');
    if (g?.sys?.isActive() && g.coop && g.controllers?.length === 2 && g.controllers !== ctrlRef) {
      // Cena nova (começo ou recomeço depois do fim de jogo): troca os controles pelos robôs.
      if (ctrlRef) B.restarts++;
      g.controllers = [0, 1].map((pi) => ({ __bot: true, read: () => rd(g, pi) }));
      ctrlRef = g.controllers;
      for (const mm of mem) Object.assign(mm, { jt: 0, js: 0, jumpHeld: false, atkHeld: false });
    }
    if (g && g !== gRef && g.popText) {
      gRef = g;
      const op = g.popText.bind(g); g.popText = (x, y, t, c) => { B.popTexts.push({ t, f: g.coop?.frame }); return op(x, y, t, c); };
      const ok = g.killFighter.bind(g);
      g.killFighter = (fi, by, why) => {
        const sm = g.coop?.boss?.sim;
        if (fi?.alive && sm && g.screen === 1) {
          const k = sm.phase; B.deathsBy[k] = (B.deathsBy[k] || 0) + 1;
          const pi = g.players.indexOf(fi);
          if (k === 'charge') B.chargeHits.push({ pi, e: mem[pi].jt ? g.coop.frame - mem[pi].jt : -1, up: Math.round(sm.feet - fi.feet), dx: Math.round(fi.x - sm.x), vy: Math.round(fi.body.velocity.y) });
        }
        return ok(fi, by, why);
      };
    }
    requestAnimationFrame(watch);
  };
  requestAnimationFrame(watch);
}

(async () => {
  const { b, p, errs } = await L.open();
  await p.evaluate(() => localStorage.setItem('skullshift.coop.v1', JSON.stringify({ v: 1, done: ['coop_1', 'coop_2', 'coop_3'], diff: 'easy', seenIntro: true })));
  await p.evaluate(install, { strong: profile === 'forte', lead: Number(process.env.LEAD || 34), tap: Number(process.env.TAP || 0), gap: Number(process.env.GAP || 3) });
  if (process.env.TESTJUMP) await p.evaluate(() => { window.__bot.testJump = 3; });
  await L.startLevel(p, 'coop_boss', diff, false);
  if (process.env.TESTJUMP) {
    for (let k = 0; k < 3; k++) {
      const tr = await p.evaluate(() => new Promise((res) => { const g = window.__skullshift.scene.getScene('game'); const f = g.players[0]; const fl = f.feet; const f0 = g.coop.frame; const tr = [];
        window.__bot.testJump = 1; const h = () => { const e = g.coop.frame - f0; tr.push(e + ':' + Math.round(fl - f.feet) + ':' + Math.round(f.body.velocity.y)); if (e > 70) { g.events.off('postupdate', h); res(tr.join(' ')); } }; g.events.on('postupdate', h); }));
      const hs = tr.split(' ').map((x) => Number(x.split(':')[1])); let run = 0, best = 0; for (const h of hs) { run = h >= 160 ? run + 1 : 0; best = Math.max(best, run); } const pts = tr.split(' ').map((x) => x.split(':').map(Number)); let up = null, dn = null; for (let i = 1; i < pts.length; i++) { const [e0, h0] = pts[i - 1], [e1, h1] = pts[i]; if (up == null && h0 < 160 && h1 >= 160) up = e0 + (160 - h0) / (h1 - h0) * (e1 - e0); if (up != null && dn == null && h0 >= 160 && h1 < 160) dn = e0 + (h0 - 160) / (h0 - h1) * (e1 - e0); } console.log(`  acima de 160 px (interpolado): ${up != null && dn != null ? (dn - up).toFixed(1) : '?'} quadros (passos de ${pts[1][0] - pts[0][0]} quadros por leitura)`); console.log(`pulo TAP=${process.env.TAP || 'robô'} GAP=${process.env.GAP || '-'}: pico ${Math.max(...hs)} px, quadros seguidos ≥160: ${best}, ≥170: ${hs.filter((h) => h >= 170).length}`); if (process.env.VERB) console.log(tr); if (process.env.VERB) console.log('  leituras:', await p.evaluate(() => { const t = (window.__bot.tl || []).join(' '); window.__bot.tl = []; return t; })); await L.sleep(1500); await p.evaluate(() => { window.__bot.testJump = 3; });
    }
    await b.close(); return;
  }
  const T0 = Date.now();
  let st, won = false, minHp = 99, shotPlus = false, lastLog = 0, frames = 0, lastFrame = 0;
  while ((Date.now() - T0) / 1000 < LIMIT_S) {
    await L.sleep(200);
    const scenes = await L.active(p).catch(() => []);
    if (scenes.some((s) => s.startsWith('coop:'))) { won = true; break; }
    st = await L.state(p).catch(() => null);
    if (!st) continue;
    const fr = await p.evaluate(() => window.__skullshift.scene.getScene('game').coop?.frame ?? 0);
    frames += fr >= lastFrame ? fr - lastFrame : fr; lastFrame = fr;
    if (st.ended && st.boss && st.boss.hp <= 0) { won = true; break; }
    if (st.boss && st.screen === 1) minHp = Math.min(minHp, st.boss.hp);
    if (!shotPlus) {
      const pt = await p.evaluate(() => window.__bot.popTexts.filter((x) => /^\+\d/.test(x.t)));
      if (pt.length) { await L.sleep(150); await L.shot(p, `volta4/${tag}-aviso-mais-N`); shotPlus = true; note(`  aviso capturado: ${pt[0].t} + "queda da dupla" (troll ${st.boss?.hp}/${st.boss?.maxHp})`); }
    }
    if (Date.now() - lastLog > 30000) { lastLog = Date.now(); const r = await p.evaluate(() => window.__bot.restarts); note(`  ${((Date.now() - T0) / 1000).toFixed(0)} s (jogo ${(frames / 60).toFixed(0)} s) · tentativa ${r + 1} · troll ${st.boss?.hp}/${st.boss?.maxHp} · vidas ${st.lives} · quedas ${st.stats?.wipes} · reanimados ${st.stats?.revives}`); }
  }
  const rb = await p.evaluate(() => { const B = window.__bot; return { tentativas: B.restarts + 1, jumps: B.jumps, charges: B.charges, slams: B.slams, stomps: B.stomps, parryTry: B.parryTry, aparou: B.popTexts.filter((x) => x.t === 'APAROU!').length, deathsBy: B.deathsBy, chargeHits: B.chargeHits.slice(-6), mais: B.popTexts.filter((x) => /^\+\d/.test(x.t)).map((x) => x.t) }; });
  const secs = ((Date.now() - T0) / 1000).toFixed(0);
  note(`RESULTADO ${diff}/${profile}: ${won ? 'VENCEU' : 'não venceu'} · tentativas ${rb.tentativas} · ${secs} s reais · ${(frames / 60).toFixed(0)} s de jogo · vida mínima do troll ${minHp} · última tentativa ${JSON.stringify(st?.stats)}`);
  note(`  robô: ${JSON.stringify(rb)}`);
  if (won) {
    await L.shot(p, `volta4/${tag}-vitoria`);
    const seen = []; let shotEnd = false;
    for (let i = 0; i < 160; i++) {
      const a = JSON.stringify(await L.active(p));
      if (seen[seen.length - 1] !== a) seen.push(a);
      if (a.includes('coop:ending') && !shotEnd) { await L.sleep(800); await L.shot(p, `volta4/${tag}-final`); shotEnd = true; }
      if (a.includes('coop:map') || a.includes('menu')) break;
      if (shotEnd && i % 4 === 0) await p.keyboard.press('Enter');
      await L.sleep(250);
    }
    note(`  depois da vitória: ${seen.join(' → ')} · save ${await p.evaluate(() => localStorage.getItem('skullshift.coop.v1'))}`);
  } else await L.shot(p, `volta4/${tag}-fim`);
  note(`  erros de página: ${JSON.stringify(errs.filter((e) => !e.includes('404')))}`);
  require('fs').writeFileSync(L.OUT + `volta4/${tag}-log.txt`, log.join('\n'));
  await b.close();
})();
