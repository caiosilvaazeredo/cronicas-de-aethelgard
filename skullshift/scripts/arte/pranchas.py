#!/usr/bin/env python3
# Pranchas do catálogo de arte (chamado por catalogo.cjs): uma grade por família com cada textura gerada em
# escala inteira (pixel nítido) sobre xadrez, com o nome embaixo; e uma prancha de referências do Tiny Swords.
# Uso: python3 -I pranchas.py <saida> <public/assets>
import json, os, sys
from PIL import Image, ImageDraw

OUT, ASSETS = sys.argv[1], sys.argv[2]
cat = json.load(open(os.path.join(OUT, 'catalogo.json')))
os.makedirs(os.path.join(OUT, 'pranchas'), exist_ok=True)
CELL, LBL, COLS, ROWS = 240, 18, 8, 6

def xadrez(w, h, s=8):
    im = Image.new('RGB', (w, h), (210, 210, 214)); d = ImageDraw.Draw(im)
    for y in range(0, h, s):
        for x in range(0, w, s):
            if (x // s + y // s) % 2: d.rectangle([x, y, x + s - 1, y + s - 1], fill=(236, 236, 240))
    return im

def cabe(img, box):
    # Escala inteira para cima (nítido) ou redução suave se não couber.
    w, h = img.size
    k = max(1, min(box // max(w, 1), box // max(h, 1)))
    if w * k <= box and h * k <= box:
        return img.resize((w * k, h * k), Image.NEAREST)
    r = min(box / w, box / h)
    return img.resize((max(1, int(w * r)), max(1, int(h * r))), Image.LANCZOS)

por = {}
for t in cat['texturas']:
    if t.get('arquivo'): por.setdefault(t['familia'], []).append(t)
n_pr = 0
for fam, lst in sorted(por.items()):
    lst.sort(key=lambda t: t['key'])
    for pg in range(0, len(lst), COLS * ROWS):
        parte = lst[pg:pg + COLS * ROWS]
        rows = (len(parte) + COLS - 1) // COLS
        sheet = Image.new('RGB', (COLS * CELL, rows * (CELL + LBL)), (40, 40, 48))
        d = ImageDraw.Draw(sheet)
        for i, t in enumerate(parte):
            x, y = (i % COLS) * CELL, (i // COLS) * (CELL + LBL)
            bg = xadrez(CELL - 4, CELL - 4)
            try:
                img = Image.open(os.path.join(OUT, t['arquivo'])).convert('RGBA')
                sm = cabe(img, CELL - 8)
                bg.paste(sm, ((CELL - 4 - sm.width) // 2, (CELL - 4 - sm.height) // 2), sm)
            except Exception as e:
                ImageDraw.Draw(bg).text((6, 6), 'erro', fill=(200, 0, 0))
            sheet.paste(bg, (x + 2, y + 2))
            d.text((x + 4, y + CELL), f"{t['key'][:30]} {t['w']}x{t['h']}", fill=(240, 240, 240))
        f = os.path.join(OUT, 'pranchas', f'{fam}-{pg // (COLS * ROWS) + 1}.png')
        sheet.save(f); n_pr += 1

# Referências: alguns originais do Tiny Swords (personagens, prédios, terreno, efeitos) para comparar estilo.
refs = []
for sub, n in [('chars', 14), ('bld', 6), ('terrain', 4), ('fx', 4), ('res', 4)]:
    d = os.path.join(ASSETS, sub)
    if not os.path.isdir(d): continue
    fs = sorted(f for f in os.listdir(d) if f.endswith('.png') and ('idle' in f or sub != 'chars'))[:n]
    refs += [os.path.join(d, f) for f in fs]
if refs:
    rows = (len(refs) + COLS - 1) // COLS
    sheet = Image.new('RGB', (COLS * CELL, rows * (CELL + LBL)), (40, 40, 48)); d = ImageDraw.Draw(sheet)
    for i, f in enumerate(refs):
        x, y = (i % COLS) * CELL, (i // COLS) * (CELL + LBL)
        img = Image.open(f).convert('RGBA')
        # Folhas de animação: só o primeiro quadro (quadrado na altura).
        if img.width > img.height * 1.5: img = img.crop((0, 0, img.height, img.height))
        bg = xadrez(CELL - 4, CELL - 4); sm = cabe(img, CELL - 8)
        bg.paste(sm, ((CELL - 4 - sm.width) // 2, (CELL - 4 - sm.height) // 2), sm)
        sheet.paste(bg, (x + 2, y + 2)); d.text((x + 4, y + CELL), os.path.basename(f)[:30], fill=(240, 240, 240))
    sheet.save(os.path.join(OUT, 'referencias.png'))
print(f'pranchas: {n_pr}, referencias: {len(refs)}')
