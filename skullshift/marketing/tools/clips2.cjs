// Cenas do trailer de gameplay (trailer2.py): mais fases, dinâmicas de cada mundo e lutas de chefe longas.
// Uso: BASE=http://localhost:5174 GAMELANG=pt-BR CLIPDIR=clips2/ node clips2.cjs nome...   (PREVIEW=1 para ensaio)
const R = require('./rec.cjs');
const which = process.argv.slice(2);
const game = (r, lv, extra = {}) => r.start('game', { mode: 'story', devices: ['kb-full'], level: lv, ...extra });
const C = {};

// O Despertar: a caveira acorda (abre o trailer no escuro)
C.g_despertar = async (r) => { await game(r, 106); await r.skip(20); await r.rec('g_despertar', 360, async (i) => { if (i > 150) await r.fighter(i - 150, { hop: 60 }); }); };

// Passeio por fase: corre, pula e bate (dinâmica de cada mundo)
const TOUR = {
  g_mare_alta: 25, g_mastros: 30, g_estouro: 34, g_moinhos: 39, g_pontes: 41, g_lava: 47, g_fuga: 8,
  g_cogumelos: 54, g_toras: 56, g_desabamento: 62, g_galeria: 63, g_dinamite: 65, g_vitorias: 71,
  g_ventos: 83, g_castelo: 84, g_rota: 88,
};
for (const [name, lv] of Object.entries(TOUR))
  C[name] = async (r) => { await game(r, lv); await r.skip(170); let st; await r.rec(name, 260, async (i) => { st = await r.fighter(i, { hop: 40 }); }); console.log(name, JSON.stringify(st)); };

// Chefes: anda até o chefe acordar, luta por um bom tempo e no fim o derruba (vida 1 perto do fim)
const BOSS = { k_mino: [7, 840], k_gnoll: [40, 600], k_lagarto: [79, 600], k_goblin: [69, 600], k_gnomo: [60, 600], k_tubarao: [32, 600] };
for (const [name, [lv, n]] of Object.entries(BOSS))
  C[name] = async (r) => {
    await game(r, lv); await r.skip(60);
    let st;
    for (let i = 0; i < 1500; i++) { await r.ev(() => { const s = window.__skullshift.scene.getScene('game'); for (const e of s.enemies) if (e.f.alive && e.f.team !== s.players[0].team) e.f.kill('hit', 1); }); st = await r.runner(i); await r.skip(1); if (st?.boss?.f) break; }
    console.log(name, 'pre', JSON.stringify(st));
    await r.rec(name, n, async (i) => {
      if (i === n - 200) await r.ev(() => { const s = window.__skullshift.scene.getScene('game'); if (s.boss) s.boss.hp = 1; });
      st = await r.fighter(i, { kill: false, reach: 130, rate: 14 });
    });
    console.log(name, JSON.stringify(st));
  };

// Voo na tempestade (tiro)
C.g_tempestade = async (r) => {
  await r.ev(async () => { (await import('/src/game/progress.ts')).setPact('bat'); });
  await game(r, 90); await r.skip(5);
  // Sem a plaquinha de instruções do voo: ficava embaixo da etiqueta do trailer no canto de cima.
  await r.ev(() => { const s = window.__skullshift.scene.getScene('game'); if (s.shmup) s.shmup.showHint = () => {}; });
  await r.skip(195);
  await r.ev(() => { const s = window.__skullshift.scene.getScene('game'); if (s.shmup) s.shmup.hits = () => false; });
  await r.p.keyboard.down('j');
  await r.rec('g_tempestade', 300, async (i) => { const k = Math.floor(i / 30) % 4; if (i % 30 === 0) { await r.p.keyboard.up('w'); await r.p.keyboard.up('s'); if (k === 0) await r.p.keyboard.down('w'); if (k === 2) await r.p.keyboard.down('s'); } if (i % 80 === 50) await r.tap('k'); });
};

(async () => {
  for (const n of which) {
    if (!C[n]) { console.log(n, 'FALHOU cena desconhecida'); continue; }
    for (let t = 0; t < 3; t++) {
      let r;
      try { r = await R.open(); } catch (e) { console.log(n, 'abrir falhou', t); continue; }
      let ok = true;
      try { await C[n](r); } catch (e) { ok = false; console.log(n, 'FALHOU', e.message.split('\n')[0]); }
      await r.keysUp().catch(() => {}); await r.close().catch(() => {});
      if (ok) break;
    }
  }
  process.exit(0);
})();
