// Cartelas novas do trailer v4: Empório com o Mercador (antes era a ovelha) e a Oficina de fases (chip 9).
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
(async () => { const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1920, height: 1080 } })).newPage();
  await p.goto('file://' + path.resolve('cards.html')); await p.evaluate(() => document.fonts.load('10px AM').then(() => document.fonts.load('10px MS'))); await p.evaluate(() => window.render('maker', 'title', 'pt', 1)); await p.waitForTimeout(600);
  const shot = async (dir, i, args, png) => { fs.mkdirSync(dir, { recursive: true }); await p.evaluate((a) => window.render(...a), args); await p.screenshot({ path: `${dir}/f${String(i).padStart(5, '0')}.${png ? 'png' : 'jpg'}`, ...(png ? { omitBackground: true } : { type: 'jpeg', quality: 96 }) }); };
  for (const lang of ['pt', 'en']) {
    for (let i = 0; i < 90; i++) await shot(`cards/${lang}/shop_avatar`, i, ['shop', 'avatar', lang, i / 60]);
    for (let i = 0; i < 90; i++) await shot(`cards/${lang}/maker_title`, i, ['maker', 'title', lang, i / 60]);
    for (let i = 0; i < 90; i++) await shot(`cards/${lang}/maker_avatar`, i, ['maker', 'avatar', lang, i / 60]);
    await shot(`cards/${lang}/chips`, 9, ['maker', 'chip', lang, 0], true);
  }
  await b.close(); })();
