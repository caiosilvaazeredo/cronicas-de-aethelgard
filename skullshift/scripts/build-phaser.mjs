// Gera vendor/phaser-lite.js (Phaser enxuto, ver scripts/phaser-lite/entry.cjs).
// Uso: node scripts/build-phaser.mjs   (rodar de novo ao atualizar o Phaser)
import { build } from 'esbuild';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const FLAGS = { CANVAS_RENDERER: true, WEBGL_RENDERER: true, WEBGL_DEBUG: false, EXPERIMENTAL: false, PLUGIN_3D: false, PLUGIN_CAMERA3D: false, PLUGIN_FBINSTANT: false, FEATURE_SOUND: false };
const flags = {
  name: 'phaser-flags',
  setup(b) {
    // Igual ao DefinePlugin do webpack do Phaser: troca "typeof FLAG" pelo valor.
    b.onLoad({ filter: /node_modules[\\/]phaser[\\/]src[\\/].*\.js$/ }, async (a) => {
      let src = await readFile(a.path, 'utf8');
      // CanvasTexture: não copia os pixels ao nascer (a cópia ficava na memória para sempre, ~23 MB
      // numa fase, e custava uma leitura do canvas inteiro). Só getPixel usa; ele copia na hora.
      if (/[\\/]textures[\\/]CanvasTexture\.js$/.test(a.path)) {
        const before = src;
        src = src
          .replace('this.imageData = this.context.getImageData(0, 0, width, height);', 'this.imageData = null;')
          .replace('var data = this.data;', 'if (!this.data) { this.update(); }\n\n            var data = this.data;');
        if (src === before || src.includes('getImageData(0, 0, width, height)')) throw new Error('CanvasTexture.js mudou: revisar o ajuste');
      }
      src = src.replace(/typeof (CANVAS_RENDERER|WEBGL_RENDERER|WEBGL_DEBUG|EXPERIMENTAL|PLUGIN_3D|PLUGIN_CAMERA3D|PLUGIN_FBINSTANT|FEATURE_SOUND)\b/g, (_, f) => String(FLAGS[f]));
      return { contents: src, loader: 'js' };
    });
  },
};
const out = fileURLToPath(new URL('../vendor/phaser-lite.js', import.meta.url));
const r = await build({
  entryPoints: [fileURLToPath(new URL('./phaser-lite/entry.cjs', import.meta.url))],
  bundle: true, minify: true, format: 'esm', target: 'es2019', outfile: out, plugins: [flags], legalComments: 'eof',
  loader: { '.frag': 'text', '.vert': 'text' }, metafile: !!process.env.META,
});
console.log('ok ->', out);
if (process.env.META) {
  // (Diagnóstico: META=1 mostra o que mais pesa, por pasta do Phaser.)
  const agg = {};
  for (const [k, v] of Object.entries(Object.values(r.metafile.outputs)[0].inputs)) {
    const m = k.match(/phaser\/src\/([^/]+)(?:\/([^/]+))?/);
    const key = m ? m[1] + (m[2] && !m[2].endsWith('.js') ? '/' + m[2] : '') : k;
    agg[key] = (agg[key] || 0) + v.bytesInOutput;
  }
  console.log(Object.entries(agg).sort((a, b) => b[1] - a[1]).slice(0, 30).map(([k, v]) => `${k} ${(v / 1024) | 0} KB`).join('\n'));
}
