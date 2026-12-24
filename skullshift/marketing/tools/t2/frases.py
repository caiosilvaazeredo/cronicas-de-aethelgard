#!/usr/bin/env python3
# Cartelas curtas do trailer 2 (texto claro sobre preto, entra e sai em fade): python3 t2/frases.py
import os
from PIL import Image, ImageDraw, ImageFont
F = '../../public/fonts/anak-manja-pt.ttf'
FR = {
  'pt': {'corra': 'CORRA. SALTE. SOBREVIVA.', 'mude': 'MUDE DE FORMA.', 'mundos': 'CADA MUNDO, UMA REGRA NOVA.', 'guardioes': 'ENFRENTE OS GUARDIÕES.', 'crie': 'CRIE AS SUAS FASES.'},
  'en': {'corra': 'RUN. JUMP. SURVIVE.', 'mude': 'SHIFT YOUR SHAPE.', 'mundos': 'EVERY WORLD, A NEW RULE.', 'guardioes': 'FACE THE GUARDIANS.', 'crie': 'BUILD YOUR OWN LEVELS.'},
}
N = 84  # 1,4 s
for lang, d in FR.items():
    for k, txt in d.items():
        out = f't2/frases/{lang}/{k}'; os.makedirs(out, exist_ok=True)
        size = 118
        font = ImageFont.truetype(F, size)
        while ImageDraw.Draw(Image.new('L', (1, 1))).textlength(txt, font=font) > 1600: size -= 4; font = ImageFont.truetype(F, size)
        for i in range(N):
            a = min(1, i / 14, (N - 1 - i) / 14)
            s = 1 + 0.04 * i / N
            im = Image.new('RGB', (1920, 1080), (6, 8, 14)); dr = ImageDraw.Draw(im)
            f2 = ImageFont.truetype(F, int(size * s))
            c = tuple(int(v * a + 6 * (1 - a)) for v in (255, 247, 220))
            dr.text((960, 540), txt, font=f2, fill=c, anchor='mm', stroke_width=0)
            im.save(f'{out}/f{i:05d}.jpg', quality=95)
print('ok')
