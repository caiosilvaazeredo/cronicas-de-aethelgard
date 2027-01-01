/**
 * Revê a prova de uma denúncia: refaz a partida inteira num navegador invisível e diz se ela se confirma.
 *
 *   npx vite --port 5361            (na VERSÃO do jogo em que a partida foi jogada: veja `build` na prova)
 *   node scripts/online/rever-prova.cjs prova.json [--outra prova-do-outro.json] [--chaves chave0,chave1] [--base URL]
 *
 * prova.json: o texto de packEvidence (campo da denúncia). --chaves: as chaves públicas que a SALA guardou, [quem
 * criou, quem entrou]; as de dentro da prova não valem, porque quem inventou a prova inventa a chave também.
 * Saída: confirmado (código 0), não confirmado (1) ou inconclusivo (2), e por quê. "Confirmado" diz que o outro jogo
 * deu outra coisa com os mesmos comandos; pode ser trapaça ou defeito do jogo. Ver docs/online/ANTICHEAT.md.
 */
const fs = require('node:fs');
const BASE = process.env.URL || 'http://localhost:5361/?lang=pt-BR';

/** Abre o jogo numa página e espera o menu. */
async function openGame(browser, base = BASE) {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  await page.goto(base);
  await page.waitForFunction(() => window.__skullshift?.scene.isActive('menu'), null, { timeout: 240000 });
  return { ctx, page, errs };
}
/** Uma prova por página: a partida refeita fica com o relógio do jogo. */
async function rever(browser, text, o = {}) {
  const { ctx, page } = await openGame(browser, o.base);
  try {
    return await page.evaluate(async ({ text, o }) => (await import('/src/net/replay.ts')).reviewText(window.__skullshift, text, o), { text, o: { other: o.other, registered: o.registered } });
  } finally {
    await ctx.close();
  }
}
module.exports = { openGame, rever };

if (require.main === module)
  (async () => {
    const arg = (k) => { const i = process.argv.indexOf('--' + k); return i < 0 ? undefined : process.argv[i + 1]; };
    const file = process.argv[2];
    if (!file || file.startsWith('--')) { console.log('uso: node scripts/online/rever-prova.cjs prova.json [--outra outra.json] [--chaves a,b] [--base URL]'); process.exit(3); }
    const { chromium } = require('playwright');
    const b = await chromium.launch();
    const r = await rever(b, fs.readFileSync(file, 'utf8').trim(), { other: arg('outra') && fs.readFileSync(arg('outra'), 'utf8').trim(), registered: arg('chaves')?.split(','), base: arg('base') });
    await b.close();
    console.log({ confirmado: 'CONFIRMADO', 'nao-confirmado': 'NÃO CONFIRMADO', inconclusivo: 'INCONCLUSIVO' }[r.verdict]);
    r.why.forEach((w) => console.log(' - ' + w));
    console.log(` (${r.frames} quadros refeitos; comandos assinados pelo outro até o quadro ${r.signedTo})`);
    process.exit({ confirmado: 0, 'nao-confirmado': 1 }[r.verdict] ?? 2);
  })();
