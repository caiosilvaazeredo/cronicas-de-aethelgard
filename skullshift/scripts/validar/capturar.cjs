#!/usr/bin/env node
// Dossiê das fases para a validação multiagente (ver .claude/skills/validar-fases/SKILL.md).
// Para cada fase: um dossiê em Markdown (nome, área, textos, placas, falas, inimigos, enfeites,
// mecânicas) e uma captura de cada cenário (1280x720), com o herói invencível no começo do cenário.
//
// Uso (com o jogo rodando: npx vite --port 5173):
//   node scripts/validar/capturar.cjs --area mare
//   node scripts/validar/capturar.cjs --fases deck,masts,lilypads [--lang en] [--base http://localhost:5173]
//   node scripts/validar/capturar.cjs --todas
// Saída: validacao/dossie/<id>.md e validacao/capturas/<id>/c<N>.jpg (fora do git).
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1] ?? true; };
const ROOT = path.resolve(__dirname, '..', '..');
const OUT = path.resolve(ROOT, arg('saida', 'validacao'));
const BASE = arg('base', 'http://localhost:5173');
const LANG = arg('lang', 'pt-BR');
const area = arg('area', null);
const only = arg('fases', null);
const todas = process.argv.includes('--todas');
if (!area && !only && !todas) { console.error('Diga quais fases: --area <id>, --fases a,b,c ou --todas'); process.exit(1); }

(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const p = await c.newPage();
  const erros = [];
  p.on('pageerror', (e) => erros.push(e.message));
  await p.goto(`${BASE}/?lang=${LANG}`);
  await p.waitForFunction(() => window.__skullshift?.scene.isActive('menu'), null, { timeout: 120000 });
  await p.evaluate(async () => { const m = await import('/src/game/progress.ts'); m.setFreePlay(true); const mu = await import('/src/game/music.ts'); mu.stopMusic?.(); });

  // Dados das fases direto do código do jogo (o mesmo que o jogo usa).
  const dados = await p.evaluate(async () => {
    const L = await import('/src/game/level.ts');
    const A = await import('/src/game/areas.ts');
    const B = await import('/src/data/beats.ts');
    const Lo = await import('/src/data/lore.ts');
    const areaDe = {};
    for (const a of A.AREAS) for (const id of a.levels) areaDe[id] = { id: a.id, nome: a.name, rei: a.king, resumo: a.blurb, ordem: a.levels.indexOf(id) + 1 };
    const flags = (l) => Object.keys(l).filter((k) => ['sea', 'shmup', 'chase', 'undersea', 'boss', 'finale', 'mausoleum', 'puzzle', 'field', 'swamp', 'ember', 'clearToAdvance', 'dark', 'wind', 'escape', 'haunt', 'dungeon'].includes(k) && l[k]);
    return L.LEVELS.map((l, i) => ({
      i, id: l.id, nome: l.name, intro: l.intro ?? '', vitoria: l.winText ?? '', tema: l.theme ?? '', tiles: l.tiles ?? '', flags: flags(l),
      area: areaDe[l.id] ?? null,
      cenarios: l.screens.map((sc, k) => ({ k, chao: sc.segments, plataformas: sc.floats ?? [], inimigos: (sc.enemies ?? []).map((e) => e[1]), enfeites: (sc.deco ?? []).map((d) => d[1]), placa: sc.sign ? sc.sign[1] : '', itens: (sc.storyItems ?? []).map((s) => s[1]) })),
      falas: (B.BEATS[l.id] ?? []).map(([k, q, t]) => ({ cenario: k, quem: { s: 'Ossian (caveira)', x: 'Xamã Hex (de longe)', f: 'lampejo de memória', c: 'rachadura' }[q] ?? q, texto: t })),
      capitulo: Lo.CHAPTER_BY_ID[l.id] ? { titulo: Lo.CHAPTER_BY_ID[l.id].title, resumo: Lo.CHAPTER_BY_ID[l.id].blurb, falas: (Lo.CHAPTER_BY_ID[l.id].lines ?? []).map((x) => `${x.who ?? x.speaker ?? ''}: ${x.text ?? ''}`) } : null,
    }));
  });

  let alvo = dados;
  if (only) { const ids = String(only).split(','); alvo = dados.filter((d) => ids.includes(d.id)); }
  else if (area) alvo = dados.filter((d) => d.area?.id === area);
  if (!alvo.length) { console.error('Nenhuma fase encontrada.'); process.exit(1); }

  fs.mkdirSync(path.join(OUT, 'dossie'), { recursive: true });
  await p.clock.install();
  await p.clock.pauseAt(new Date(Date.now() + 500));
  const passo = async (n) => { for (let k = 0; k < n; k++) await p.clock.runFor(16); };

  for (const d of alvo) {
    const dir = path.join(OUT, 'capturas', d.id);
    fs.rmSync(dir, { recursive: true, force: true });
    fs.mkdirSync(dir, { recursive: true });
    const n0 = erros.length;
    await p.evaluate((lv) => { const g = window.__skullshift; g.scene.getScenes(false).forEach((s) => s.scene.key !== 'game' && (s.scene.isActive() || s.scene.isPaused()) && s.scene.stop()); g.scene.start('game', { mode: 'story', devices: ['kb-full'], level: lv }); }, d.i);
    await passo(70);
    // Prólogo/demonstração (p_vila e afins): espera a cena roteirizada acabar antes de seguir.
    for (let t = 0; t < 40; t++) {
      const cena = await p.evaluate(() => !!window.__skullshift.scene.getScene('game')?.cutscene);
      if (!cena) break;
      await passo(30);
    }
    // c0: entrada da fase (título, introdução, primeiras falas).
    await p.screenshot({ path: path.join(dir, 'c0_entrada.jpg'), type: 'jpeg', quality: 88 });
    const telas = await p.evaluate(() => window.__skullshift.scene.getScene('game')?.level?.screenCount ?? 0);
    for (let k = 0; k < Math.max(1, telas); k++) {
      await p.evaluate((k) => {
        const s = window.__skullshift.scene.getScene('game'); const pl = s?.players?.[0]; if (!pl) return;
        for (const e of s.enemies ?? []) if (e.f.alive && e.f.team !== pl.team && s.level.screenOf(e.f.x) < k) e.f.kill?.('hit', 1);
      }, k);
      await passo(30); // a barreira cai (ÁREA LIMPA) antes do herói passar
      await p.evaluate((k) => {
        const s = window.__skullshift.scene.getScene('game'); const pl = s?.players?.[0]; if (!pl) return;
        pl.invulnUntil = 1e12; pl.protect?.(1e9);
        // Fases "limpe a área" fecham o cenário com uma barreira até os guardas caírem: derruba os
        // inimigos dos cenários anteriores para a câmera poder seguir.
        const x = k * 1280 + 640;
        // Chão mais perto do meio do cenário (sem chão no meio: procura dos lados).
        // Nunca cai num vão: só aceita chão firme dos dois lados do pé.
        let gx = x; let gy = null;
        const firme = (xx) => { const v = s.level.groundY?.(xx); return v != null && s.level.groundY?.(xx - 24) === v && s.level.groundY?.(xx + 24) === v ? v : null; };
        for (const d of [0, 64, -64, 128, -128, 192, -192, 256, -256, 384, -384, 512, -512]) { const v = firme(x + d); if (v != null) { gx = x + d; gy = v; break; } }
        pl.body.reset(gx, (gy ?? 300) - 60);
      }, k);
      await passo(90);
      // Último cenário de fase com chefe: espera o chefe entrar na arena.
      if (k === Math.max(1, telas) - 1 && d.flags.includes('boss')) await passo(240);
      // Sem pisca-pisca da invencibilidade na foto (o herói "sumia" nas capturas).
      await p.evaluate(() => { const pl = window.__skullshift.scene.getScene('game')?.players?.[0]; pl?.sprite?.setAlpha(1).setVisible(true); });
      // Confere se o herói chegou ao cenário (barreira, transição): senão avisa no dossiê.
      const onde = await p.evaluate(() => { const s = window.__skullshift.scene.getScene('game'); return s?.players?.[0] ? s.level.screenOf(s.players[0].x) : -1; });
      if (onde !== k) erros.push(`captura c${k + 1}: o herói ficou no cenário ${onde}, não no ${k}`);
      await p.screenshot({ path: path.join(dir, `c${k + 1}.jpg`), type: 'jpeg', quality: 88 });
    }
    const md = [];
    md.push(`# ${d.nome} (\`${d.id}\`, fase ${d.i})`, '');
    if (d.area) md.push(`- Área: ${d.area.nome} (${d.area.id}), fase ${d.area.ordem} de 10. Rei: ${d.area.rei}. ${d.area.resumo}`);
    md.push(`- Tema: ${d.tema || '-'} | tiles: ${d.tiles || '-'} | mecânicas: ${d.flags.join(', ') || '-'}`);
    md.push(`- Introdução: ${d.intro || '-'}`, `- Texto de vitória: ${d.vitoria || '-'}`, '');
    md.push('## Cenários', '');
    for (const sc of d.cenarios) {
      md.push(`- **Cenário ${sc.k}** (captura \`c${sc.k + 1}.jpg\`): inimigos ${sc.inimigos.join(', ') || '-'}; enfeites ${sc.enfeites.join(', ') || '-'}; itens ${sc.itens.join(', ') || '-'}; chão ${JSON.stringify(sc.chao)}; plataformas ${JSON.stringify(sc.plataformas)}${sc.placa ? `; placa: "${sc.placa.replace(/\n/g, ' / ')}"` : ''}`);
    }
    md.push('', '## Falas dentro da fase (beats.ts)', '');
    md.push(...(d.falas.length ? d.falas.map((f) => `- Cenário ${f.cenario}, ${f.quem}: "${f.texto}"`) : ['- (nenhuma)']));
    if (d.capitulo) {
      md.push('', `## Capítulo (lore.ts): ${d.capitulo.titulo}`, '', d.capitulo.resumo || '', '');
      md.push(...d.capitulo.falas.map((x) => `- ${x}`));
    }
    md.push('', '## Capturas', '', `\`validacao/capturas/${d.id}/\`: c0_entrada.jpg (primeiros segundos) e c1..c${Math.max(1, telas)}.jpg (um por cenário).`);
    const novos = erros.slice(n0);
    if (novos.length) md.push('', '## Erros do jogo durante a captura', '', ...novos.map((e) => `- ${e}`));
    fs.writeFileSync(path.join(OUT, 'dossie', `${d.id}.md`), md.join('\n') + '\n');
    console.log(`ok ${d.id} (${telas} cenários)`);
  }
  fs.writeFileSync(path.join(OUT, 'fases.txt'), alvo.map((d) => d.id).join('\n') + '\n');
  await b.close();
  process.exit(0);
})();
