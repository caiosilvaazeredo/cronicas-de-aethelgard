// Cada volume da aba SOM medido na saída de verdade (pico do que vai para a caixa de som). Uso: BASE=... node scripts/graficos/som.cjs
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage();
  await p.addInitScript(() => {
    const c = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (d, ...a) { if (d instanceof AudioDestinationNode) { const an = (window.__an = this.context.createAnalyser()); an.fftSize = 32768; c.call(this, an); } return c.call(this, d, ...a); };
  });
  await p.goto((process.env.BASE || 'http://localhost:5351') + '/?lang=pt-BR');
  await p.waitForFunction(() => window.__skullshift?.scene.isActive('menu'), null, { timeout: 240000 });
  await p.mouse.click(5, 5);
  const r = await p.evaluate(async () => {
    const S = await import('/src/game/settings.ts'), dorme = (ms) => new Promise((q) => setTimeout(q, ms));
    window.__skullshift.loop.stop();
    const pico = async (som) => { await dorme(900); let m = 0; for (let k = 0; k < 5; k++) { S.sfx(som, 1); await dorme(90); const d = new Float32Array(32768); window.__an.getFloatTimeDomainData(d); for (const v of d) m = Math.max(m, Math.abs(v)); await dorme(200); } return +m.toFixed(4); };
    const out = {};
    S.setSettings({ music: 0 });
    for (const [som, parte] of [['coin', 'sfxUi'], ['hit', 'sfxHits'], ['step', 'sfxAmb']]) {
      if (S.SFX_PART[som] !== parte) { out[som] = 'parte errada: ' + S.SFX_PART[som]; continue; }
      const l = {};
      for (const v of [10, 5, 0]) { S.setSettings({ sfxUi: 10, sfxHits: 10, sfxAmb: 10, [parte]: v }); l[parte + ' ' + v * 10 + '%'] = await pico(som); }
      S.setSettings({ sfxUi: 0, sfxHits: 0, sfxAmb: 0, [parte]: 10 }); l['só esta parte'] = await pico(som);
      out[som] = l;
    }
    S.setSettings({ sfxUi: 10, sfxHits: 10, sfxAmb: 10 });
    document.hasFocus = () => false; window.dispatchEvent(new Event('blur')); out['sem foco, segundo plano LIGADO'] = await pico('coin');
    S.setSettings({ bgSound: false }); out['sem foco, segundo plano DESLIGADO'] = await pico('coin');
    document.hasFocus = () => true; window.dispatchEvent(new Event('focus')); out['de volta ao jogo'] = await pico('coin');
    return out;
  });
  console.log(JSON.stringify(r, null, 1));
  await b.close();
})();
