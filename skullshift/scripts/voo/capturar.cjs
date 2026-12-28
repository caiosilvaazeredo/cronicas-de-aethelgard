#!/usr/bin/env node
// Capturas das fases de voo (com o jogo rodando em --base, padrão http://localhost:5173).
//   node scripts/voo/capturar.cjs --saida <pasta> [--fases plane,flight] [--pactos bat,bee] [--so tiro|fase|chefe]
// Para cada fase e pacto grava:
//   <fase>_<pacto>_tiro.png    tira com 12 quadros seguidos (50 ms) do cavaleiro atirando, ampliada
//   <fase>_<pacto>_manobra.png tira subindo, descendo, indo e voltando
//   <fase>_<pacto>_N.jpg       a tela em vários momentos da rolagem, _chefeN.jpg a luta
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const OUT = path.resolve(arg('saida', 'validacao/voo'));
const FASES = arg('fases', 'plane,skyroute,stormflight,duskflight,flight').split(',');
const PACTOS = arg('pactos', 'bat,bee').split(',');
const SO = arg('so', 'tudo');
const quer = (x) => SO === 'tudo' || SO.split(',').includes(x);
fs.mkdirSync(OUT, { recursive: true });

(async () => {
  const b = await chromium.launch();
  const erros = [];
  const um = async (fase, pacto) => {
    const c = await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
    const p = await c.newPage();
    p.on('pageerror', (e) => erros.push(`${fase}/${pacto}: ${e.message}`));
    await p.goto(`${arg('base', 'http://localhost:5173')}/?lang=pt-BR`);
    await p.waitForFunction(() => window.__skullshift?.scene.isActive('menu'), null, { timeout: 120000 });
    await p.evaluate(async (pacto) => {
      const m = await import('/src/game/progress.ts'); m.setFreePlay(true); m.setPact(pacto);
      (await import('/src/game/music.ts')).stopMusic();
    }, pacto);
    await p.clock.install();
    await p.clock.pauseAt(new Date(Date.now() + 5000));
    const passo = (n) => p.clock.runFor(16 * n);
    await p.evaluate(async (id) => {
      const L = await import('/src/game/level.ts');
      const g = window.__skullshift;
      g.scene.getScenes(false).forEach((s) => s.scene.key !== 'game' && (s.scene.isActive() || s.scene.isPaused()) && s.scene.stop());
      g.scene.start('game', { mode: 'story', devices: ['kb-full'], level: L.LEVELS.findIndex((l) => l.id === id) });
    }, fase);
    // Baixar as folhas é no relógio de verdade; o jogo anda no relógio falso.
    for (let t = 0; t < 200; t++) {
      if (await p.evaluate(() => !!window.__skullshift?.scene.getScene('game')?.shmup)) break;
      await passo(4);
      await new Promise((r) => setTimeout(r, 50));
    }
    await passo(20);
    const imortal = () => p.evaluate(() => { const sh = window.__skullshift.scene.getScene('game')?.shmup; if (sh) { sh.invulnUntil = 0; sh.__hits ??= sh.hits; sh.hits = () => false; } });
    await imortal();
    const onde = () => p.evaluate(() => {
      const s = window.__skullshift.scene.getScene('game'); const sh = s.shmup; const cam = s.cameras.main;
      const r = sh.rider.container ?? sh.rider;
      return [(r.x - cam.worldView.x) * cam.zoom, (r.y - cam.worldView.y) * cam.zoom];
    });
    const tira = async (nome, n, entre) => {
      const fs1 = [];
      for (let i = 0; i < n; i++) {
        await entre(i);
        const [x, y] = await onde();
        const f = path.join(OUT, `.${fase}_${pacto}_${nome}_${i}.png`);
        await p.screenshot({ path: f, clip: { x: Math.max(0, Math.min(1280 - 320, x - 130)), y: Math.max(0, Math.min(720 - 260, y - 160)), width: 320, height: 260 } });
        fs1.push(f);
      }
      const lay = fs1.map((_, i) => `${(i % 4) * 320}_${Math.floor(i / 4) * 260}`).join('|');
      execFileSync('ffmpeg', ['-v', 'error', '-y', ...fs1.flatMap((f) => ['-i', f]), '-filter_complex', `xstack=inputs=${n}:layout=${lay}`, path.join(OUT, `${fase}_${pacto}_${nome}.png`)]);
      fs1.forEach((f) => fs.unlinkSync(f));
    };
    const foto = (n) => p.screenshot({ path: path.join(OUT, `${fase}_${pacto}_${n}.jpg`), type: 'jpeg', quality: 88 });
    const tecla = async (ks) => { for (const k of ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']) ks.includes(k) ? await p.keyboard.down(k) : await p.keyboard.up(k); };
    if (quer('tiro')) {
      await passo(60);
      await tira('parado', 8, () => passo(5));
      await p.evaluate(async () => { (await import('/src/game/settings.ts')).settings().autoFire = true; });
      await tira('tiro', 12, () => passo(3));
      const man = [['ArrowUp'], ['ArrowUp'], ['ArrowDown'], ['ArrowDown'], ['ArrowRight'], ['ArrowRight'], ['ArrowLeft'], ['ArrowLeft']];
      await tira('manobra', 8, async (i) => { await tecla(man[i]); await passo(9); });
      await tecla([]);
    }
    await p.evaluate(async () => { (await import('/src/game/settings.ts')).settings().autoFire = true; });
    // Pula na rolagem (as ondas de antes são descartadas) e deixa a tela encher.
    if (quer('fase')) for (let i = 1; i <= 4; i++) {
      await p.evaluate((f) => {
        const sh = window.__skullshift.scene.getScene('game').shmup; const q = sh.squad ?? sh; const h = sh.host.halfView();
        const nx = h + (sh.host.width - 2 * h) * f; sh.x += nx - sh.camX; sh.camX = nx;
        q.waves = q.waves.filter((w) => w.at > nx + h - 250);
      }, [0.1, 0.35, 0.6, 0.85][i - 1]);
      await passo(110); await foto(i);
    }
    if (quer('chefe') && ['plane', 'flight'].includes(fase)) {
      await p.evaluate(() => { const sh = window.__skullshift.scene.getScene('game').shmup; sh.camX = sh.host.width - sh.host.halfView() - 10; (sh.squad ?? sh).waves.length = 0; });
      for (let i = 1; i <= 6; i++) {
        await passo(i === 1 ? 120 : 60);
        if (i === 3 || i === 5) await p.evaluate((k) => { const sh = window.__skullshift.scene.getScene('game').shmup; const bo = sh.boss?.hp !== undefined ? sh.boss : sh.boss?.state ?? sh.boss; if (bo) bo.hp = Math.min(bo.hp, Math.floor(bo.max * k)); }, i === 3 ? 0.6 : 0.3);
        await foto(`chefe${i}`);
      }
    }
    await c.close();
    console.log(`ok ${fase} ${pacto}`);
  };
  const fila = FASES.flatMap((f) => PACTOS.map((q) => [f, q]));
  await Promise.all([0, 1, 2].map(async () => { while (fila.length) { const [f, q] = fila.shift(); await um(f, q).catch((e) => erros.push(`${f}/${q}: ${e.message.split('\n')[0]}`)); } }));
  await b.close();
  if (erros.length) { console.error('ERROS:\n' + [...new Set(erros)].join('\n')); process.exit(1); }
})();
