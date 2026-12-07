// Verificador de enfeites no ar: node scripts/check-floaters.cjs (com o dev server em :5173).
// Lista, por fase, imagens apoiadas a mais de 6 px do chão ou em cima de buraco (dy null).
const { chromium } = require('playwright');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('http://localhost:5173/?lang=pt-BR');
  await p.waitForFunction(() => window.__skullshift?.scene.isActive('menu'), null, { timeout: 240000 });
  const from = +(process.env.FROM || 0), to = +(process.env.TO || 127);
  const out = [];
  for (let i = from; i < to; i++) {
    const ok = await p.evaluate((i) => {
      const gm = window.__skullshift;
      const cur = gm.scene.getScenes(true)[0];
      try { cur.scene.start('game', { mode: 'story', devices: ['kb-full'], level: i }); return true; } catch (e) { return false; }
    }, i);
    try { await p.waitForFunction(() => { const g = window.__skullshift.scene.getScene('game'); return window.__skullshift.scene.isActive('game') && g.level && g.players?.length; }, null, { timeout: 30000 }); }
    catch { out.push({ i, err: 'noload' }); if (errs.length) { out.push({ i, errs: errs.splice(0) }); } continue; }
    await sleep(700);
    const r = await p.evaluate(() => {
      const g = window.__skullshift.scene.getScene('game');
      const lv = g.level;
      const cache = window.__footCache || (window.__footCache = {});
      const foot = (o) => {
        const f = o.frame; const id = o.texture.key + ':' + f.name;
        if (cache[id] !== undefined) return cache[id];
        const src = f.source.image; if (!src) return (cache[id] = null);
        const c = document.createElement('canvas'); c.width = f.cutWidth; c.height = f.cutHeight;
        const ctx = c.getContext('2d', { willReadFrequently: true }); try { ctx.drawImage(src, f.cutX, f.cutY, f.cutWidth, f.cutHeight, 0, 0, f.cutWidth, f.cutHeight); } catch { return (cache[id] = null); }
        const d = ctx.getImageData(0, 0, c.width, c.height).data;
        let row = -1;
        for (let y = c.height - 1; y >= 0 && row < 0; y--) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 40) { row = y; break; }
        return (cache[id] = row);
      };
      const res = [];
      for (const o of g.children.list) {
        if (!(o.type === 'Image' || o.type === 'Sprite') || !o.visible || o.scrollFactorX !== 1 || o.depth < 3.5 || o.depth >= 8 || o.originY < 0.7 || /ladder/.test(o.texture.key)) continue;
        const row = foot(o); if (row == null || row < 0) continue;
        const bottom = o.y + (row + 1 - o.originY * o.frame.cutHeight) * o.scaleY;
        const gy = lv.groundY(o.x); const land = lv.landingY(o.x, bottom - 10, bottom + 40);
        const gl = lv.groundY(o.x - o.displayWidth * 0.3), gr = lv.groundY(o.x + o.displayWidth * 0.3);
        res.push({ k: o.texture.key, d: o.depth, x: Math.round(o.x), y: Math.round(bottom), dy: land != null ? Math.round(land - bottom) : gy == null ? null : Math.round(gy - bottom), edge: gl == null || gr == null });
      }
      return { id: lv.def.id, name: lv.def.name, res };
    });
    const bad = r.res.filter((o) => o.dy === null || o.dy > 6 || o.dy < -40);
    out.push({ i, id: r.id, n: r.res.length, bad });
    require('fs').writeFileSync((process.env.OUT || 'floaters.json'), JSON.stringify(out));
  }
  require('fs').writeFileSync((process.env.OUT || 'floaters.json'), JSON.stringify(out));
  for (const l of out) for (const o of l.bad ?? []) console.log(l.i, l.id, o.k, 'x', o.x, 'dy', o.dy);
  console.log('levels', out.length, 'errs', errs.slice(0, 3));
  await b.close();
})();
