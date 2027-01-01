#!/usr/bin/env node
// Volta 6: a coop_4 (A Fenda sem Lua) do começo ao fim com dois robôs, quadro a quadro (headlessStep), nos dois papéis
// (quem voa primeiro) e pela alternativa lenta. Depois, as réguas: o abismo não se pula e um morcego sozinho não passa a porta.
//   BASE=http://localhost:5221 node scripts/coop/volta6-fase4.cjs [--saida <pasta>] [--so rapido0,rapido1,queda0,queda1,lento,reguas]  (queda = alguém cai no cenário 3 e a dupla chega sem tocha)
const path = require('path'); const fs = require('fs');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const L = require('./lib.cjs');
const OUT = arg('saida', ''); if (OUT) fs.mkdirSync(OUT, { recursive: true });
const SO = arg('so', 'rapido0,rapido1,queda0,queda1,lento,reguas').split(',');

/** Comandos dos robôs, dentro da página. Posições em tiles do cenário atual (t = centro do tile). */
function instala() {
  const g = window.__skullshift; const s = g.scene.getScene('game'); g.loop.stop();
  const dt = 1000 / 60; const zero = { move: 0, jump: false, jumpHeld: false, guard: false, attack: false, attackHeld: false, pick: false, crouch: false, sprint: false, reserve: false };
  const cmd = [{ ...zero }, { ...zero }]; s.controllers = [0, 1].map((i) => ({ read: () => ({ ...cmd[i] }) }));
  // O escuro é só desenho (lento sem placa de vídeo): desligado nas contas, ligado na hora da captura.
  s.haunt.dark.setActive(false);
  const R = { f: 0, mortes: [], vivo: [true, true], s };
  // Os tweens (a passagem de câmera) leem Date.now: o relógio anda com os quadros dos robôs.
  const t0 = Date.now(); Date.now = () => t0 + R.f * dt;
  const X = (t) => s.screen * 1280 + t * 64 + 32;
  const P = (p) => s.players[p];
  const forma = (p) => P(p).def.id;
  const solta = () => { for (const p of [0, 1]) Object.assign(cmd[p], zero); };
  /** Um quadro; quem está livre bate no bicho que encosta. */
  const mata = s.killFighter.bind(s); s.killFighter = (f, by, how) => { R.por = `${by?.def?.id ?? by ?? ''}/${how ?? ''} h${((472 - f.feet) / 64).toFixed(1)}`; return mata(f, by, how); };
  const passo = () => {
    for (const p of [0, 1]) {
      const q = P(p); if (!q) continue;
      const e = s.enemies.find((e) => e.f.alive && Math.abs(e.f.x - q.x) < 105 && Math.abs(e.f.feet - q.feet) < 90);
      cmd[p].attack = !!e && R.f % 24 === p * 8; if (e && !cmd[p].voa) q.facing = e.f.x > q.x ? 1 : -1;
      if (!q.alive && R.vivo[p]) R.mortes.push(`c${s.screen} P${p + 1} t${((q.x % 1280) / 64).toFixed(1)} (${R.por})`);
      R.vivo[p] = q.alive;
    }
    g.loop.time += dt; g.loop.now = g.loop.time; g.loop.delta = dt; g.headlessStep(g.loop.time, dt); R.f++;
    for (const p of [0, 1]) { cmd[p].jump = false; cmd[p].reserve = false; cmd[p].pick = false; }
  };
  const ate = (fn, max, oque) => { for (let i = 0; i < max; i++) { if (fn(i)) return true; passo(); } solta(); throw new Error(`${oque} (c${s.screen}; ${[0, 1].map((p) => `P${p + 1} t${((P(p).x - s.screen * 1280) / 64).toFixed(1)} h${((472 - P(p).feet) / 64).toFixed(1)} ${forma(p)} ${P(p).alive ? '' : 'caído'}`).join(' | ')})`); };
  R.espera = (n) => { for (let i = 0; i < n; i++) passo(); };
  /** Anda até o tile; na beirada ou na parede pula (e pula de novo no alto). `pique` corre. */
  R.anda = (p, t, o = {}) => {
    const x = X(t); let px = 0, parado = 0;
    ate(() => {
      const q = P(p); const c = cmd[p]; if (!q.alive) return false;
      const d = x - q.x; if (Math.abs(d) < 10 && q.onGround) { c.move = 0; c.jumpHeld = false; return true; }
      c.move = Math.abs(d) < 10 ? 0 : Math.sign(d); c.sprint = !!o.pique;
      parado = Math.abs(q.x - px) < 1 ? parado + 1 : 0; px = q.x;
      const chao = s.level.groundY(q.x + c.move * 30);
      if (q.onGround && q.body.velocity.y >= 0 && !(o.reto) && ((chao === null || chao > q.feet + 40) || parado > 6)) { c.jump = c.jumpHeld = true; }
      else if (!q.onGround && q.body.velocity.y > -40 && q.jumps < 2 && c.jumpHeld && Math.abs(d) > 20 && q.def.fly === undefined) c.jump = true;
      return false;
    }, o.max ?? 900, `P${p + 1} não chegou ao tile ${t}`);
  };
  /** Voa até pousar no tile t, na altura h. */
  R.voa = (p, t, h = 0, max = 420) => {
    const x = X(t); const y = 472 - h * 64; cmd[p].jump = cmd[p].jumpHeld = true;
    ate((i) => {
      const q = P(p); const c = cmd[p]; const d = x - q.x; c.move = Math.abs(d) < 12 ? 0 : Math.sign(d);
      if (i > 8 && q.onGround && Math.abs(d) < 40 && Math.abs(q.feet - y) < 8) { c.move = 0; c.jumpHeld = false; return true; }
      if (i > 20) c.jumpHeld = Math.abs(d) > 40 && q.feet > y - 90;
      return false;
    }, max, `P${p + 1} não voou ao tile ${t}`);
    R.espera(6);
  };
  R.passa = (p) => {
    const f = forma(p); ate(() => !(s.coop.state.passCooldown[p] > 0) && P(1 - p).alive, 200, 'recarga'); cmd[p].reserve = true; passo();
    ate(() => forma(1 - p) === f, 120, `P${2 - p} não pegou ${f}`); R.espera(4);
  };
  /** Busca a forma: bate no bicho que a solta, ou pega o item do chão. */
  R.pega = (p, kind, char, max = 1500) => ate(() => {
    const q = P(p); if (forma(p) === char) { cmd[p].move = 0; return true; } if (forma(1 - p) === char) return true;
    const a = s.screen * 1280; const perto = (l) => l.filter((o) => o.x >= a && o.x < a + 1280).sort((m, n) => Math.abs(m.x - q.x) - Math.abs(n.x - q.x))[0];
    const it = perto(s.items.filter((i) => i.active && i.kind === kind).map((i) => i.sprite)) ?? perto(s.enemies.filter((e) => e.f.alive && e.f.def.drops === kind).map((e) => e.f));
    const d = it ? it.x - q.x : 0; const alvo = it ? it.x : q.x; if (it && q.onGround && q.body.velocity.y >= 0 && Math.abs(d) > 90 && s.level.groundY(q.x + Math.sign(d) * 30) !== q.feet) cmd[p].jump = cmd[p].jumpHeld = true; const chao = s.level.groundY(q.x + Math.sign(d) * 40);
    cmd[p].move = q.alive && Math.abs(d) > 24 && (chao !== null || !q.onGround || cmd[p].jump) && Math.abs(alvo - q.x) > (it && it.def ? 80 : 20) ? Math.sign(d) : 0;
    // Quicando na cabeça do parceiro parado: sai de cima dele (uma pessoa andaria para o lado).
    const o = P(1 - p); if (o.alive && !q.onGround && q.feet < o.feet - 30 && Math.abs(q.x - o.x) < 60) cmd[p].move = q.x >= o.x ? 1 : -1;
    if (it && !it.def && Math.abs(d) < 40 && R.f % 8 === 0) cmd[p].pick = true;
    return false;
  }, max, `P${p + 1} não pegou ${kind}`);
  R.bate = (p) => { cmd[p].attack = true; g.loop.time += dt; g.loop.now = g.loop.time; g.loop.delta = dt; g.headlessStep(g.loop.time, dt); R.f++; cmd[p].attack = false; R.espera(12); };
  R.pegaChave = (p) => { ate((i) => { if (i % 10 === 0) cmd[p].pick = true; return !!s.puzzle.held; }, 120, 'chave'); R.espera(4); };
  /** Os dois na borda de saída: espera a câmera mudar de cenário. */
  R.sai = (o = {}) => {
    const n = s.screen; ate(() => {
      for (const p of [0, 1]) { const q = P(p); const c = cmd[p]; c.move = 1; const chao = s.level.groundY(q.x + 36); if (q.onGround && q.body.velocity.y >= 0 && (chao === null || chao > q.feet + 40)) c.jump = c.jumpHeld = true; else if (!q.onGround && q.body.velocity.y > -40 && q.jumps < 2 && c.jumpHeld && !q.def.fly) c.jump = true; }
      return s.screen > n && !s.transitioning;
    }, o.max ?? 1500, 'não saiu do cenário'); solta(); R.espera(10);
  };
  R.fim = (p) => ate(() => { const q = P(p); cmd[p].move = Math.abs(X(18) - q.x) > 8 ? Math.sign(X(18) - q.x) : 0; const o = P(1 - p); cmd[1 - p].move = Math.abs(X(17) - o.x) > 8 ? Math.sign(X(17) - o.x) : 0; return s.ended || s.coop.ended; }, 900, 'a porta não abriu');
  R.estado = () => ({ c: s.screen, t: +(R.f / 60).toFixed(1), formas: [0, 1].map(forma), mortes: R.mortes, passes: s.coop.state.stats?.passes, vidas: s.coop.state.lives });
  R.forma = forma; R.X = X; R.cmd = cmd; R.passo = passo; R.P = P; R.ate = ate;
  window.__r = R;
}

/** Cada cena do roteiro: nome da captura + o que fazer. `a` voa primeiro, `b` recebe; `lento` = sem nenhum passe. */
const ROTEIRO = [
  ['0-asas', (r, { a }) => { r.pega(a, 'wing', 'bat'); }],
  ['0-fim', (r) => { r.sai(); }],
  ['1-abismo', (r, { a, b }) => { r.pega(a, 'wing', 'bat'); const v = r.forma(a) === 'bat' ? a : b; r.v = v; r.anda(1 - v, 3); r.anda(v, 4.1, { reto: true }); r.voa(v, 16); }],
  ['1-volta', (r, { lento }) => {
    const v = r.v; const o = 1 - v;
    if (lento) { r.anda(v, 17.5); r.P(v).facing = 1; r.bate(v); for (const t of [7, 10, 13, 16]) r.anda(o, t); } else { r.passa(v); r.anda(v, 18); r.anda(o, 4.1, { reto: true }); r.voa(o, 16); }
  }],
  ['1-fim', (r) => { r.sai(); }],
  ['2-breu', (r, { a, lento }) => { if (lento) r.espera(60); else { r.pega(a, 'torch', 'torchgob'); const v = r.forma(a) === 'torchgob' ? a : 1 - a; r.v = v; r.anda(v, 10); r.anda(1 - v, 8); r.anda(1 - v, 13.5); } }],
  ['2-passe', (r, { lento }) => { if (!lento) { r.passa(r.v); r.anda(1 - r.v, 17.5); r.anda(r.v, 13.5); } }],
  ['2-fim', (r) => { r.sai(); }],
  ['3-grade', (r, { b, lento }) => {
    // Quem chegou com a tocha segura a placa; no lento, a placa do fundo.
    const q = [0, 1].find((p) => r.forma(p) === 'torchgob') ?? b; r.q = q;
    r.anda(q, lento ? 3 : 8); r.anda(1 - q, 11.7, { reto: true });
  }],
  ['3-luz', (r, { lento, queda }) => { const q = r.q; if (!lento && r.forma(q) === 'torchgob') r.passa(q); r.anda(1 - q, 16); if (queda) { r.s.killFighter(r.P(1 - q), null, 'hit'); r.passo(); } }],
  // Se o bicho de lá derrubou quem foi na frente, a dupla repete a passagem.
  ['3-fim', (r) => { const q = r.q; for (let i = 0; i < 3 && r.P(q).x < r.X(11); i++) { r.ate(() => r.P(1 - q).alive, 900, 'volta'); if (r.P(1 - q).x < r.X(10)) r.anda(q, 8); r.anda(1 - q, 16); try { r.anda(q, 12, { max: 300 }); } catch { r.espera(200); } } r.sai(); }],
  ['4-beira', (r, { a, lento }) => {
    // Cada um com uma forma: quem tem a tocha fica na beira; o outro pega as asas.
    let v = r.forma(a) === 'torchgob' ? 1 - a : a; r.v = v;
    if (!lento && r.forma(1 - v) !== 'torchgob') r.pega(1 - v, 'torch', 'torchgob');
    r.pega(v, 'wing', 'bat'); r.v = v = r.forma(v) === 'bat' ? v : 1 - v;
    r.anda(1 - v, 4); r.anda(v, 4.2, { reto: true });
  }],
  ['4-chave', (r) => { r.voa(r.v, 8); r.pegaChave(r.v); }],
  ['4-alto', (r) => { const v = r.v; r.voa(v, 13, 3.5); r.passa(v); r.anda(v, 14); }],
  ['4-porta', (r) => { const v = r.v; const o = 1 - v; r.anda(o, 4.2, { reto: true }); r.voa(o, 12, 3.5); r.anda(o, 13); r.anda(v, 16); }],
  ['4-fim', (r) => { const v = r.v; const o = 1 - v; r.anda(o, 17); r.fim(v); }],
];

(async () => {
  let b, p; const erros = []; let mau = 0;
  const foto = async (n) => { if (!OUT) return; // Um quadro desenhado no mesmo relógio (ligar o laço de novo voltaria o tempo).
    await p.evaluate(() => new Promise((ok) => requestAnimationFrame(() => { const g = window.__skullshift; const dt = 1000 / 60; const d = window.__r.s.haunt?.dark; d?.setActive(true); g.loop.time += dt; g.loop.now = g.loop.time; g.loop.delta = dt; for (const k of [dt, 0, 0]) g.step(g.loop.time, k); d?.setActive(false); requestAnimationFrame(ok); }))); await p.screenshot({ path: path.join(OUT, n + '.jpg'), type: 'jpeg', quality: 85 }); };
  // Navegador novo a cada volta: fase nova, sem sobra da anterior.
  const comeca = async () => { if (b) await b.close(); const o = await L.open(); b = o.b; p = o.p; o.errs.length = 0; erros.push(o.errs); await L.startLevel(p, 'coop_4', 'normal', false); await p.evaluate(instala); };
  for (const [nome, op] of [['rapido0', { a: 0, b: 1 }], ['rapido1', { a: 1, b: 0 }], ['queda0', { a: 0, b: 1, queda: true }], ['queda1', { a: 1, b: 0, queda: true }], ['lento', { a: 0, b: 1, lento: true }]]) {
    if (!SO.includes(nome)) continue;
    await comeca();
    for (const [cena, fn] of ROTEIRO) {
      const r = await p.evaluate(([src, op]) => { try { (0, eval)('(' + src + ')')(window.__r, op); return { ok: true, ...window.__r.estado() }; } catch (e) { return { ok: false, erro: e.message, ...window.__r.estado() }; } }, [fn.toString(), op]);
      if (!cena.endsWith('fim') || !r.ok) await foto(`${nome}-${cena}`);
      if (!r.ok || cena.endsWith('fim')) console.log(nome, cena, JSON.stringify(r));
      if (!r.ok) { mau++; break; }
    }
  }
  if (SO.includes('reguas')) {
    await comeca();
    const r = await p.evaluate(() => {
      const r = window.__r; const s = r.s; const g = (c) => { s.goScreen(c); r.espera(150); s.enemies.forEach((e) => e.f.alive && e.f.body && s.killFighter(e.f, null, 'hit')); };
      const out = {};
      // Cada base corre e pula duas vezes sobre o vão: até onde chega na altura do outro lado?
      const salto = (p, de, ate, h) => {
        const q = r.P(p); r.P(1 - p).respawn(r.X(1), 472); q.respawn(r.X(h ? de : de - 2.5), 472); r.espera(20); const c = r.cmd[p]; const borda = r.X(de) + 32 + 10; let max = 0, alto = 0;
        c.move = 1; c.sprint = true;
        for (let i = 0; i < 200; i++) { if (q.onGround && q.body.velocity.y >= 0 && q.x > borda - 8) c.jump = c.jumpHeld = true; else if (!q.onGround && q.jumps < 2 && q.body.velocity.y > -40) c.jump = true; r.passo(); if (!q.alive) break; max = Math.max(max, q.x); alto = Math.max(alto, 472 - q.feet); if (q.onGround && q.x > r.X(ate)) break; }
        c.move = 0; c.sprint = c.jumpHeld = false; return { passou: q.alive && q.onGround && q.x > r.X(ate) - 30, andou: Math.round(max - borda), subiu: Math.round(alto) };
      };
      // Os 3 presentes, voando (o morcego do cenário 0 pode ser levado adiante).
      const pegos = [];
      for (const [sc, t, de] of [[0, 5, 3], [1, 10, 4], [2, 13, 10]]) {
        if (sc) g(sc); const q = r.P(0), c = r.cmd[0]; r.P(1).respawn(r.X(1), 472); q.respawn(r.X(de), 472); r.espera(20); s.coop.host.transform(0, 'bat', true); r.espera(10);
        c.jump = c.jumpHeld = true; for (let i = 0; i < 200 && !s.puzzle.gifts[sc].got; i++) { r.passo(); c.move = 472 - q.feet > 250 || sc === 1 ? Math.sign(r.X(t) - q.x) : 0; }
        c.move = 0; c.jumpHeld = false; pegos.push(s.puzzle.gifts[sc].got); r.espera(700);
      }
      out.presentes = { pegos, passou: pegos.includes(false) };
      g(1); for (const p of [0, 1]) { out['abismo P' + (p + 1)] = salto(p, 4, 15, 0); r.espera(700); }
      g(4); for (const p of [0, 1]) { out['pilar->alto P' + (p + 1)] = salto(p, 8, 12, 3.5); r.espera(700); }
      // Um morcego sozinho por cima do portão do fim.
      r.P(0).respawn(r.X(13), 248); r.P(1).respawn(r.X(1), 472); r.espera(20); s.coop.host.transform(0, 'bat', true); r.espera(20);
      const q = r.P(0); const c = r.cmd[0]; c.jump = c.jumpHeld = true; for (let i = 0; i < 50; i++) r.passo(); c.move = 1; for (let i = 0; i < 300; i++) r.passo();
      out.morcegoNaPorta = { x: +((q.x - 4 * 1280) / 64).toFixed(1), forma: q.def.id, passou: q.x > r.X(15) || q.def.id === 'bat' };
      return out;
    });
    console.log('réguas', JSON.stringify(r, null, 1));
    if (r.morcegoNaPorta.passou || Object.values(r).some((q) => q.passou)) mau++;
  }
  const errs = erros.flat();
  if (errs.length) { console.log('ERROS\n' + [...new Set(errs)].join('\n')); }
  await b.close(); process.exitCode = mau ? 1 : 0;
})();
