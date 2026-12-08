import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { execSync } from 'node:child_process';

/**
 * De onde vem o arquivo de fases editadas no GitHub (o editor envia para lá e o jogo lê de lá):
 * o repositório e o ramo em que esta versão foi gerada.
 */
function editsSource(): { repo: string; branch: string; path: string } {
  const git = (c: string) => {
    try {
      return execSync(`git ${c}`, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
    } catch {
      return '';
    }
  };
  const url = git('remote get-url origin');
  const m = /github\.com[/:]([^/]+\/[^/.]+?)(?:\.git)?$/.exec(url) ?? /\/git\/([^/]+\/[^/.]+?)(?:\.git)?$/.exec(url);
  const branch = process.env.EDITS_BRANCH || git('rev-parse --abbrev-ref HEAD') || 'main';
  const prefix = git('rev-parse --show-prefix');
  return {
    repo: process.env.EDITS_REPO || (m ? m[1] : 'caiosilvaazeredo/cronicas-de-aethelgard'),
    branch: branch === 'HEAD' ? 'main' : branch,
    path: `${prefix}src/data/leveledits.json`,
  };
}

/**
 * PWA: depois do build, gera dist/sw.js com a lista de todos os arquivos do jogo. O service
 * worker guarda tudo na primeira visita, e o jogo abre sem internet. A versão do cache é o hash
 * da lista + conteúdo, então cada build novo troca o cache sozinho.
 */
function serviceWorker(): Plugin {
  let outDir = 'dist';
  return {
    name: 'skullshift-sw',
    apply: 'build',
    configResolved(c) {
      outDir = c.build.outDir;
    },
    closeBundle() {
      const files: string[] = [];
      const walk = (d: string) => {
        for (const n of readdirSync(d)) {
          const p = join(d, n);
          if (statSync(p).isDirectory()) walk(p);
          else files.push(relative(outDir, p).split('\\').join('/'));
        }
      };
      walk(outDir);
      const list = files.filter((f) => f !== 'sw.js' && !f.endsWith('.map') && !f.endsWith('LICENSE.txt')).sort();
      // Guardados já na instalação: o jogo em si. Os 11 dicionários de idioma e os instrumentos
      // da música (~5 MB) entram no cache na primeira vez em que são usados (só o idioma em uso).
      // O SDK do Firebase (online) também só quando alguém abre o online.
      const later = (f: string) => /^assets\/sf\//.test(f) || /^assets\/firebase-sdk-/.test(f) || /^assets\/(de|en|es|fr|it|ja|pl|pt-PT|ru|tr|zh-CN)-[\w-]+\.js$/.test(f);
      const core = list.filter((f) => !later(f));
      const h = createHash('sha1');
      // Marca de conteúdo de cada arquivo: numa versão nova, o service worker copia do cache antigo
      // tudo o que tem a mesma marca e só baixa o que mudou.
      const marks: Record<string, string> = {};
      for (const f of list) {
        const data = readFileSync(join(outDir, f));
        h.update(f).update(data);
        marks[`./${f}`] = createHash('sha1').update(data).digest('hex').slice(0, 10);
      }
      const version = h.digest('hex').slice(0, 12);
      const tpl = readFileSync('src/sw-template.js', 'utf8');
      writeFileSync(
        join(outDir, 'sw.js'),
        tpl
          .replace('__VERSION__', version)
          .replace('__FILES__', JSON.stringify(['./', ...core.map((f) => `./${f}`)]))
          .replace('__MARKS__', JSON.stringify(marks)),
      );
    },
  };
}

// base relativa: o build funciona tanto em hospedagem web quanto empacotado (Electron/Steam).
export default defineConfig({
  // Versão do jogo para o online: só jogam juntos dois jogos idênticos (a simulação tem que bater).
  define: { __GAME_BUILD__: JSON.stringify(new Date().toISOString().slice(0, 16)), __EDITS_SRC__: JSON.stringify(editsSource()) },
  base: './',
  server: { port: 5173, host: true },
  plugins: [serviceWorker()],
  // Phaser enxuto (vendor/phaser-lite.js, gerado por scripts/build-phaser.mjs): só a física Arcade
  // e só os objetos/arquivos que o jogo usa. 1086 → 910 KB (282 → 246 KB compactado).
  resolve: { alias: [{ find: /^phaser$/, replacement: fileURLToPath(new URL('./vendor/phaser-lite.js', import.meta.url)) }] },
  build: {
    rollupOptions: {
      output: {
        // Phaser num arquivo à parte: baixa em paralelo com o jogo e, como quase nunca muda,
        // continua no cache quando sai uma versão nova do jogo.
        manualChunks: (id) => (id.includes('node_modules/phaser') || id.includes('vendor/phaser-lite') ? 'phaser' : /node_modules\/(@?firebase|idb)\//.test(id) ? 'firebase-sdk' : id.includes('node_modules/') ? 'vendor' : undefined),
      },
    },
  },
});
