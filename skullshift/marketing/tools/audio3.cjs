// Trilha do trailer 2: grava a música do próprio jogo em tempo real, trocando de faixa nos tempos da
// montagem (trailer2.py imprime as marcas). Uso: node audio3.cjs [porta=5174]  -> music3.webm
const { chromium } = require('playwright'); const fs = require('fs');
const PORT = process.argv[2] || '5174';
// [segundo, faixa | 'stop', intensidade?]
const TL = [
  [0, 'memory'],          // abertura: a Vila acorda
  [6.0, 'mare'],          // corra, salte: fases
  [19.4, 'forja', 'normal'], // formas, contra-ataque e segunda leva de fases
  [36.78, 'stop'],         // silêncio antes dos chefes
  [38.18, 'boss', 'tense'],
  [49.52, 'stop'],
  [50.02, 'flight', 'normal'],
  [53.43, 'bosque'],      // Oficina de fases
  [60.33, 'menu'],         // logo e fim
];
const TOTAL = 68;
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage(); p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.addInitScript(() => {
    const oc = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (dst, ...r) {
      if (dst instanceof AudioDestinationNode) { const ctx = this.context; if (!ctx.__tap) { ctx.__tap = ctx.createMediaStreamDestination(); window.__tapCtx = ctx; } oc.call(this, ctx.__tap); }
      return oc.call(this, dst, ...r);
    };
  });
  await p.goto(`http://localhost:${PORT}`);
  await p.waitForFunction(() => window.__skullshift?.scene.isActive('menu'), null, { timeout: 180000 });
  await p.evaluate(async () => { const m = await import('/src/game/music.ts'); window.__m = m; m.playMusic('menu'); });
  await p.waitForTimeout(6000); // aquece o contexto e carrega as amostras
  await p.evaluate(() => window.__m.stopMusic());
  await p.waitForTimeout(2500);
  await p.evaluate(() => { const rec = new MediaRecorder(window.__tapCtx.__tap.stream, { mimeType: 'audio/webm;codecs=opus', audioBitsPerSecond: 256000 }); window.__chunks = []; rec.ondataavailable = (e) => window.__chunks.push(e.data); rec.start(1000); window.__rec = rec; });
  const t0 = Date.now();
  for (const [t, track, int] of TL) {
    const w = t * 1000 - (Date.now() - t0); if (w > 0) await p.waitForTimeout(w);
    await p.evaluate(([tr, i]) => { if (i) window.__m.setMusicIntensity(i); if (tr === 'stop') window.__m.stopMusic(); else window.__m.playMusic(tr); }, [track, int]);
    console.log('t', (Date.now() - t0) / 1000, track, int || '');
  }
  await p.waitForTimeout(TOTAL * 1000 - (Date.now() - t0));
  const b64 = await p.evaluate(() => new Promise((res) => { window.__rec.onstop = async () => { const blob = new Blob(window.__chunks, { type: 'audio/webm' }); const buf = new Uint8Array(await blob.arrayBuffer()); let s = ''; for (let i = 0; i < buf.length; i += 32768) s += String.fromCharCode.apply(null, buf.subarray(i, i + 32768)); res(btoa(s)); }; window.__rec.stop(); }));
  fs.writeFileSync('music3.webm', Buffer.from(b64, 'base64')); console.log('bytes', fs.statSync('music3.webm').size);
  await b.close(); process.exit(0);
})();
