// Limite de quadros: passos da simulação x imagens desenhadas por segundo, com o laço de verdade. Uso: BASE=... node scripts/graficos/quadros.cjs
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 480, height: 270 } });
  await p.goto((process.env.BASE || 'http://localhost:5351') + '/?lang=pt-BR');
  await p.waitForFunction(() => window.__skullshift?.scene.isActive('menu'), null, { timeout: 240000 });
  for (const [nome, c] of [['SEM LIMITE', 0], ['30', 1], ['60', 2], ['SEM LIMITE', 0], ['30', 1]])
    console.log(nome.padEnd(11), JSON.stringify(await p.evaluate(async (c) => {
      const S = await import('/src/game/settings.ts'), { meter } = await import('/src/game/quality.ts');
      S.setSettings({ fpsCap: c, renderScale: 0, hires: false });
      await new Promise((r) => setTimeout(r, 4500));
      return { passos: Math.round(meter.steps), desenhos: Math.round(meter.draws), msDoJogoPorPasso: +meter.workMs.toFixed(1) };
    }, c)));
  await b.close();
})();
