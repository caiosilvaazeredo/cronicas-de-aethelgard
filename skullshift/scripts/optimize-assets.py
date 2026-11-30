#!/usr/bin/env python3
"""
Deixa os arquivos gerados/importados menores, sem mudar nada na tela:
- PNGs de public/assets e public/icons: recomprimidos sem perda (oxipng), 2,0 MB -> 0,9 MB.
- Fontes public/fonts/*.ttf: viram .woff2 (o jogo pede .woff2), 489 KB -> 159 KB.

Rode depois de scripts/import-assets.sh, build-font.py ou build-icons.py (o import-assets.sh já
chama). Requer: pip install pyoxipng fonttools brotli
"""
import glob
import os

import oxipng
from fontTools.ttLib import TTFont

root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public')
before = after = 0
for f in glob.glob(f'{root}/assets/**/*.png', recursive=True) + glob.glob(f'{root}/icons/*.png'):
    before += os.path.getsize(f)
    oxipng.optimize(f, level=6, strip=oxipng.StripChunks.safe())
    after += os.path.getsize(f)
print(f'PNG: {before // 1024} KB -> {after // 1024} KB')
for f in glob.glob(f'{root}/fonts/*.ttf'):
    font = TTFont(f)
    font.flavor = 'woff2'
    font.save(f[:-4] + '.woff2')
    os.remove(f)
    print('fonte:', os.path.basename(f), '-> woff2')
