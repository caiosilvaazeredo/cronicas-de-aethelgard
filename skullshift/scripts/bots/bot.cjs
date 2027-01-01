// Robô jogador: node bot.cjs <perfil> [segundos por fase]
// Perfis: agressivo, cauteloso, explorador, caotico, retrato (celular em pé)
// Argumentos: <perfil> [segundos] [início] [quantas] [etiqueta] [rodada]. FASES=id1,id2 (ambiente) limita a lista.
// R4-12: o acaso do robô (e o Math.random/RND da página) sai de mulberry32(fase × 7919 + rodada): a mesma
// rodada repete as mesmas escolhas, e rodadas 0, 1 e 2 dão as 3 repetições do aceite pela mediana.
const { chromium, devices } = require('playwright');
const fs = require('fs');
const profile = process.argv[2] || 'agressivo';
const SECS = Number(process.argv[3] || 9);
// Rodada 6 (R5-04): nas fases de rei, mortes e progresso fecham em SECS, mas o robô segue até a arena (ou até
// SECS_REI): o cauteloso anda 1/3 da fase em 20 s, e a arena começa em 2/3 dela.
const SECS_REI = Number(process.env.SECS_REI || 60);
const OFFSET = Number(process.argv[4] || 0);
const COUNT = Number(process.argv[5] || 0);
const TAG = process.argv[6] || profile;
const RODADA = Number(process.argv[7] || process.env.RODADA || 0);
const SO = process.env.FASES ? process.env.FASES.split(',') : null;
// Gerador pequeno com semente (mulberry32), o mesmo nos dois lados (robô e página).
const mulberry32 = (a) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
let rand = mulberry32(RODADA);
const rnd = (a) => a[Math.floor(rand() * a.length)];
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
      // drop: aranha do teto caindo perto (dx com sinal; 9999 se não houver). A defesa não segura ataque
      // de cima: quem para embaixo é esmagado. above: aranha ainda no teto (ou avisando) logo à frente; o
      // aviso dura só 350 ms, menos que um turno do robô, então ele passa correndo por baixo, sem parar.
      let drop = 9999, above = 9999;
      for (const h of s.hangers ?? []) {
        if (!h.f.alive || h.state === 'free') continue;
        const dx = h.f.x - pl.x;
        if (h.state === 'drop') { if (Math.abs(dx) < 140 && Math.abs(dx) < Math.abs(drop)) drop = dx; }
        else if (dx > -60 && dx < 240) above = Math.min(above, dx);
      }
      const ground = typeof s.level.isGround === 'function' ? (x) => s.level.isGround(x) : () => true;
      // gap: vão logo à frente (o robô pula andando em vez de pular parado e cair na água).
      const gap = !ground(pl.x + 70);
      // gapIn: distância até o 1º buraco entre x+32 e x+224 (passo 16); 9999 se não houver.
      // No pique, uma leitura por turno anda 135–200 px: só olhar x+70 chegava tarde.
      let gapIn = 9999;
      for (let d = 32; d <= 224; d += 16) if (!ground(pl.x + d)) { gapIn = d; break; }
      // hazIn: distância até o 1º coral de fogo à frente (até 200 px), na altura dos pés (só leitura do
      // SeaSystem). Quem joga vê o coral e pula; sem isso o cauteloso andava para dentro dele.
      let hazIn = 9999;
      for (const c of s.sea?.corals ?? []) {
        const dx = c.x - pl.x;
        // No ar (pés acima do coral) também conta: o robô vê o coral onde vai pousar.
        const dy = c.top - (pl.feet ?? pl.y);
        if (dx > -10 && dx < 200 && dy > -40 && dy < 160) hazIn = Math.min(hazIn, Math.max(0, dx));
      }
      // rockIn: distância até a rocha rolando (FieldSystem) que vem na direção da caveira, até 480 px à
      // frente e até 4 degraus acima ou abaixo (só leitura). Como o coral: quem joga vê a rocha e pula ou golpeia.
      let rockIn = 9999;
      for (const b of s.field?.boulders ?? []) {
        if (b.dead) continue;
        const dx = b.img.x - pl.x;
        const dy = b.img.y - ((pl.feet ?? pl.y) - 30);
        if (dx > -20 && dx < 480 && b.vx < 0 && Math.abs(dy) < 260) rockIn = Math.min(rockIn, Math.max(0, dx));
      }
      // tiro: osso, bolota etc. vindo de frente (até 320 px), ou quem atira já armando o golpe (até 460 px), na
      // altura do corpo (rodada 6, R5-05). Quem atira mantém 200 px ou mais de distância: só olhar o inimigo a
      // menos de 170 fazia o cauteloso baixar a defesa e andar para dentro do osso.
      let tiro = false;
      const pes = pl.feet ?? pl.y;
      for (const q of s.projectiles ?? []) {
        if (!q.sprite?.active || q.owner?.isPlayer) continue;
        const dx = q.sprite.x - pl.x;
        if (dx > 0 && dx < 320 && q.vx < 0 && q.sprite.y > pes - 110 && q.sprite.y < pes + 20) tiro = true;
      }
      for (const e of s.enemies ?? []) {
        const dx = e.f.x - pl.x;
        if (e.f.alive && e.f.def.projectile && e.f.state === 'attack' && dx > 0 && dx < 460 && Math.abs((e.f.feet ?? e.f.y) - pes) < 50) tiro = true;
      }
      // Rodada 6 (R5-07): portão trancado ("limpe a área") e a caveira encostada nele. alvo: o inimigo vivo mais
      // perto na tela, para qualquer lado (dx com sinal; null se não houver).
      const trava = (s.lockedScreen ?? -1) >= 0 && pl.x > (s.lockedScreen + 1) * 1280 - 120;
      let alvo = null;
      if (trava) for (const e of s.enemies ?? []) {
        if (!e.f.alive || e.f.team === pl.team || hanging(e.f) || s.level.screenOf(e.f.x) !== s.lockedScreen) continue;
        const dx = e.f.x - pl.x;
        if (alvo === null || Math.abs(dx) < Math.abs(alvo)) alvo = dx;
      }
      // Voo: a caveira fica escondida e quem anda é a câmera do ShmupSystem (só leitura).
      const sh = s.shmup;
      const x = sh ? sh.camX : pl.x;
      const alive = sh ? !!sh.alive : pl.alive;
      return { x, y: Math.round(pl.feet ?? pl.y), w: s.level.width, alive, deaths: s.deaths, wounds: typeof s.wounds === 'number' ? s.wounds : null, ended: !!s.ended, char: pl.def.id, near, drop, above, cut: !!s.cutscene, boss: !!s.boss, arena: !!s.bossStarted, gap, gapIn, hazIn, rockIn, shmup: !!sh, trava, alvo, tiro, gun: !!s.level.def.gun };
    });

  // Um "turno" de cada perfil (~0,25–0,5 s de entradas).
  // Rodada 6 (R5-07): encostado no portão trancado, quem só segura a direita morre de costas para o inimigo, e quem
  // nunca ataca não passa. A placa manda derrotar todos: vira para o alvo, anda até ele e golpeia (sem defender).
  const portao = async (st) => {
    if (!st?.trava || st.alvo === null) return false;
    const lado = st.alvo < 0 ? 'a' : 'd';
    await kb.up('Shift'); await kb.up(lado === 'a' ? 'd' : 'a');
    await kb.down(lado); await sleep(Math.abs(st.alvo) > 90 ? 220 : 50); await kb.up(lado);
    await kb.press('j'); await sleep(120); await kb.press('j');
    await sleep(120);
    return true;
  };
  const turns = {
    async agressivo(st) {
      if (await portao(st)) return;
      await kb.down('d'); await kb.down('Shift');
      // Vão à frente: pula segurando a direita (os 30% ao acaso continuam).
      if (st && st.gapIn < 150) await hop();
      await kb.press('j'); await sleep(120); await kb.press('j');
      if (rand() < 0.3) await hop();
      await sleep(150);
    },
    async cauteloso(st) {
      if (st?.shmup) {
        // Voo: segura o tiro e avança um pouco (no voo não há inimigos em s.enemies).
        await kb.down('j'); await kb.down('d'); await sleep(260); await kb.up('d');
        await sleep(80);
        return;
      }
      // Rodada 6 (LD5-08): corrida e tiro. A intro e a placa mandam SEGURAR atacar; com toques soltos o cauteloso
      // só chegava a golpear colado. Com inimigo a < 300 px, para e atira; senão, segue (e pula o vão) atirando.
      if (st?.gun) {
        await kb.down('j');
        guardTurns = st.near < 300 ? guardTurns + 1 : 0;
        if (guardTurns > 0 && guardTurns < 7) { await kb.up('d'); await sleep(340); return; }
        guardTurns = 0;
      }
      // Rocha rolando para cá: para e pula por cima, para a frente, quando ela está a ~190 px (a rocha anda
      // 230 px/s e um turno do robô atrasa; golpear na hora certa errava quase sempre).
      if (st && st.rockIn < 480) {
        guardTurns = 0;
        await kb.up('d');
        await sleep(Math.max(0, Math.min(1800, ((st.rockIn - 190) / 230) * 1000)));
        await kb.down('d'); await hop(); await sleep(200); await kb.up('d');
        await sleep(80);
        return;
      }
      // Aranha do teto caindo perto: não para embaixo dela. À frente, recua; em cima ou atrás, corre.
      if (st && Math.abs(st.drop) < 140) {
        guardTurns = 0;
        if (st.drop > 40) { await kb.up('d'); await kb.down('a'); await sleep(300); await kb.up('a'); }
        else { await kb.down('Shift'); await kb.down('d'); if (st.gapIn < 150) await hop(); else await sleep(320); await kb.up('d'); await kb.up('Shift'); }
        await sleep(60);
        return;
      }
      // Aranha no teto logo à frente e nenhum inimigo no chão em alcance: passa por baixo no pique
      // ("olhe para cima, e não pare de andar"), pulando o vão se houver. O aviso dura 350 ms, menos
      // que um turno do robô: parar para ver a aranha cair custa mais mortes do que passar.
      if (st && st.above < 240 && st.near > 130) {
        guardTurns = 0;
        await kb.down('Shift'); await kb.down('d');
        if (st.gapIn < 150) await hop(); else await sleep(420);
        await kb.up('d'); await kb.up('Shift');
        await sleep(40);
        return;
      }
      // Tiro vindo (ou sendo armado) e ninguém colado: para e segura a defesa até ele bater nela.
      if (st?.tiro && st.near >= 80) {
        guardTurns += 1;
        await kb.up('d');
        await kb.down('q'); await sleep(420); await kb.up('q');
        await sleep(40);
        return;
      }
      // Inimigo no chão à frente:
      // - em alcance do golpe (< 80 px): defende, contra-ataca e emenda um 2º golpe;
      // - de 80 a 170 px: defende parado e tenta o CONTRA (um toque isolado de ataque na hora do golpe);
      //   se ele não vem em 3 turnos, anda DEFENDENDO até ele (andar com a defesa erguida, sem entrar
      //   desprotegido no golpe);
      // - 7 turnos assim sem resolver: pulo para a frente.
      const close = st && st.near < 170;
      guardTurns = close ? guardTurns + 1 : 0;
      if (close && guardTurns >= 7) {
        // 7 turnos e o inimigo segue ali (do outro lado de um vão, num degrau, tonto fora do alcance):
        // pula para a frente, como uma pessoa faria para destravar.
        guardTurns = 0;
        await kb.down('d'); await hop(); await sleep(160); await kb.up('d');
      } else if (close && st.near < 80) {
        await kb.up('d');
        await kb.down('q'); await sleep(240); await kb.up('q');
        await kb.press('j'); await sleep(110); await kb.press('j');
        await sleep(120);
        await kb.down('q'); await sleep(160); await kb.up('q');
      } else if (close && guardTurns <= 3) {
        await kb.up('d');
        await kb.down('q'); await sleep(320); await kb.up('q');
        await kb.press('j');
        await sleep(160);
        await kb.down('q'); await sleep(140); await kb.up('q');
      } else if (close && st.gapIn < 80) {
        // Andar defendendo levaria para dentro do vão: pula.
        await kb.down('d'); await hop(); await sleep(120); await kb.up('d');
      } else if (close) {
        await kb.down('q'); await kb.down('d'); await sleep(320); await kb.up('d'); await kb.up('q');
      } else if (st && st.hazIn < 130) {
        // Coral à frente: anda até ~45 px dele e pula por cima, segurando a direita.
        await kb.down('d'); await sleep(Math.max(0, (st.hazIn - 45) * 4)); await hop(); await sleep(160); await kb.up('d');
      } else if (st?.gap) {
        // Vão à frente: pulo segurando a direita, como uma pessoa faria.
        await kb.down('d'); await hop(); await sleep(120); await kb.up('d');
      } else if (st && st.gapIn < 150) {
        // Vão chegando: anda até perto da borda (~250 px/s) e pula dali, em vez de só ver o vão
        // depois de já estar caindo (um turno do robô anda ~150 px).
        await kb.down('d'); await sleep(Math.max(0, (st.gapIn - 40) * 4)); await hop(); await sleep(120); await kb.up('d');
      } else {
        await kb.down('d'); await sleep(260); await kb.up('d');
        if (rand() < 0.25) await hop();
      }
      await sleep(80);
    },
    async explorador(st) {
      if (await portao(st)) return;
      await kb.down('d');
      await kb.down('w'); await sleep(200); await kb.up('w'); await sleep(40); await hop(); // pulo duplo
      if (rand() < 0.4) await kb.press('e');
      if (rand() < 0.2) { await kb.down('s'); await kb.press('e'); await kb.up('s'); } // guardar item
      if (rand() < 0.15) await kb.press('r'); // soltar reserva
      if (rand() < 0.2) { await kb.down('w'); await sleep(250); await kb.up('w'); } // escadas / voo
      await sleep(120);
    },
    async caotico() {
      const keys = ['a', 'd', 'w', 's', 'j', 'k', 'q', 'e', 'r', 'Shift', 'Space', 'ArrowUp', 'ArrowDown'];
      for (let i = 0; i < 4; i++) {
        const k = rnd(keys);
        if (rand() < 0.5) await kb.press(k);
        else { await kb.down(k); await sleep(rand() * 200); await kb.up(k); }
      }
      await sleep(60);
    },
    async retrato() {
      await kb.down('d'); await kb.press('j');
      if (rand() < 0.35) await hop();
      await sleep(250);
    },
  };
  const turn = turns[profile] ?? turns.agressivo;
  // Estado do cauteloso: turnos seguidos defendendo.
  let guardTurns = 0;
  // As fases coop_* pedem dupla (passe, degrau): ficam fora da varredura solo e são medidas
  // pelos robôs de dupla de scripts/coop (o coletor escreve a linha no resumo).
  const ids = await p.evaluate(async () => (await import('/src/game/level.ts')).LEVELS.map((l) => l.id));

  const report = [];
  for (let n = 0; n < (COUNT || total); n++) {
    const lv = (n + OFFSET) % total;
    if (String(ids[lv]).startsWith('coop_')) continue;
    if (SO && !SO.includes(ids[lv])) continue;
    errs = [];
    guardTurns = 0;
    const seed = lv * 7919 + RODADA;
    rand = mulberry32(seed);
    // R4-12 (volta 2): nas fases de rei o robô joga a história de verdade (save novo, Padrão, livre
    // desligado), para o limite de vidas valer e o portão do R4-06 poder devolvê-las. No livre o limite é
    // infinito e a regra do portão fica desligada.
    const rei = await p.evaluate(async ([lv, slot]) => {
      const L = (await import('/src/game/level.ts')).LEVELS[lv];
      const m = await import('/src/game/progress.ts');
      if (!L?.boss) { m.setFreePlay(true); return false; }
      m.setFreePlay(false); m.newSlot(slot, 'normal');
      return true;
    }, [lv, Number(process.env.SLOT_REI || 3)]).catch(() => false);
    // Página: Math.random e o RND do Phaser com a mesma semente antes de abrir a fase. O jogo anda em
    // tempo real, então a repetição é parecida, não idêntica (ver PLANO §6: vale a mediana de 3).
    await p.evaluate(([lv, seed, src]) => {
      Math.random = new Function('return ' + src)()(seed);
      window.Phaser?.Math?.RND?.sow?.([String(seed)]);
      window.__skullshift.scene.getScenes(false).forEach(s => s.scene.key !== 'game' && s.scene.isActive() && s.scene.stop());
      window.__skullshift.scene.start('game', { mode: 'story', devices: ['kb-full'], level: lv });
    }, [lv, seed, mulberry32.toString()]);
    await sleep(1300);
    const t0 = Date.now();
    let maxX = 0, startX = null, lastX = null, stuckFor = 0, maxStuck = 0, st = null;
    // R4-12: vidas na hora em que o portão do rei fecha (limite da dificuldade − mortes até ali).
    let vidasNaArena = null;
    // Vidas perdidas (s.deaths) e feridas (s.wounds, se o jogo contar à parte) somadas a cada leitura:
    // o portão do rei e o recomeço da fase zeram o contador do jogo.
    let perdidas = 0, prevD = 0, feridas = 0, prevW = 0;
    // R5-09: onde cada ferida aconteceu [x, y], como o mapa de mortes (para o ajuste por trecho).
    const listaFeridas = [];
    /** O relatório da fase, lido na hora em que é chamado. */
    const fechar = async () => {
      const fin = (await state().catch(() => null)) ?? st ?? {};
      // R5-09: a última leitura (não a do turno anterior) fecha a conta.
      if (fin.deaths > prevD) perdidas += fin.deaths - prevD;
      if (fin.wounds > prevW) { feridas += fin.wounds - prevW; for (let k = prevW; k < fin.wounds; k++) listaFeridas.push([Math.round(fin.x), fin.y]); }
      const id = await p.evaluate(() => window.__skullshift.scene.getScene('game').level?.def.id).catch(() => '?');
      // Causa e lugar das mortes da fase (mapa de mortes do jogo, se existir).
      const causas = await p.evaluate((id) => { const r = window.__skullshiftDeaths?.() ?? []; return r.find((x) => x.level === id) ?? null; }, id).catch(() => null);
      // R4-12: cada morte [x, y, causa], para os aceites por trecho ("nenhuma morte de água em x < 1280").
      const lista = await p.evaluate((id) => { try { return JSON.parse(localStorage.getItem('skullshift.deaths.v1') || '{}')[id] ?? []; } catch { return []; } }, id).catch(() => []);
      // R5-09: o portão do rei (R4-06) e o fim da fase zeram `deaths` e `wounds` no jogo; uma morte entre duas
      // leituras some da soma. Cada morte do mapa e cada ferida gastaram uma vida: a soma não fica abaixo delas.
      perdidas = Math.max(perdidas, lista.length + feridas);
      return {
        lv, id, rodada: RODADA, semente: seed, causas, lista, listaFeridas, rei,
        progresso: fin.w ? Math.min(100, Math.round(((maxX - (startX ?? 0)) / fin.w) * 100)) : 0,
        // Mortes de verdade: o mapa de mortes do jogo (só grava quando a caveira morre). As feridas do mar
        // (R4-02) tiram vida mas não matam: vão em `feridas` (s.wounds; sem ele, vidas perdidas − mortes).
        mortes: lista.length,
        feridas: prevW || feridas ? feridas : Math.max(0, perdidas - lista.length),
        vidasPerdidas: perdidas,
        terminou: !!fin.ended,
        travadoMax: maxStuck, // turnos seguidos sem sair do lugar
        forma: fin.char,
        erros: [...new Set(errs)].slice(0, 3),
      };
    };
    let arenaEm = null, rel = null;
    while (Date.now() - t0 < SECS * 1000 || (rei && vidasNaArena === null && Date.now() - t0 < SECS_REI * 1000)) {
      if (!rel && Date.now() - t0 >= SECS * 1000) rel = await fechar();
      st = await state().catch(() => null);
      if (st) {
        if (startX === null) startX = st.x;
        maxX = Math.max(maxX, st.x);
        if (!st.cut && st.alive && lastX !== null && Math.abs(st.x - lastX) < 2) stuckFor += 1; else stuckFor = 0;
        maxStuck = Math.max(maxStuck, stuckFor);
        lastX = st.x;
        if (st.deaths > prevD) perdidas += st.deaths - prevD;
        prevD = st.deaths ?? 0;
        if (st.wounds !== null) {
          if (st.wounds > prevW) {
            feridas += st.wounds - prevW;
            for (let k = prevW; k < st.wounds; k++) listaFeridas.push([Math.round(st.x), st.y]);
          }
          prevW = st.wounds;
        }
        // Lido na história (fases de rei), logo depois de o portão fechar.
        if (rei && st.arena && vidasNaArena === null)
          vidasNaArena = await p.evaluate(async (lv) => {
            const m = await import('/src/game/progress.ts');
            // Vidas usadas = mortes + feridas do mar (R4-02, scene.wounds).
            const g = window.__skullshift.scene.getScene('game');
            return m.deathLimit(lv) - g.deaths - (g.wounds ?? 0);
          }, lv).catch(() => null);
        if (vidasNaArena !== null && arenaEm === null) arenaEm = Math.round((Date.now() - t0) / 1000);
        if (st.cut) await kb.press('j'); // passa as falas
        if (process.env.BOT_DEBUG) console.log(Math.round((Date.now() - t0) / 100) / 10, JSON.stringify(st));
      }
      await turn(st);
    }
    if (!rel) rel = await fechar();
    for (const k of ['d', 'a', 'Shift', 'q', 's', 'w', 'j']) await kb.up(k).catch(() => {});
    report.push({ ...rel, vidasNaArena, arenaEm });
    fs.writeFileSync(`rel_${TAG}.json`, JSON.stringify(report, null, 1));
  }
  await b.close();
  console.log('fim', profile, report.length);
})();
