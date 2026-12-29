"""Junta as fotos de cada tela, em todos os aparelhos, numa prancha só (pranchas/<tela>.jpg).
   python3 scripts/responsivo/pranchas.py validacao/responsivo/rodada-1 [pasta-de-antes]
Com a pasta de antes, cada aparelho aparece em dupla: antes em cima, depois embaixo."""
import os, sys
from collections import defaultdict
from PIL import Image, ImageDraw
base = sys.argv[1]
antes = sys.argv[2] if len(sys.argv) > 2 else None
ORDEM = ['cel-deitado-pequeno', 'cel-deitado', 'computador', 'ultralarga', 'tablet-deitado', 'janela-quadrada', 'cel-em-pe-pequeno', 'cel-em-pe', 'dobravel-em-pe', 'tablet-em-pe']
fotos = defaultdict(list)
# As fotos de giro (giro__...) ficam só em capturas/
for f in os.listdir(base + '/capturas'):
    if f.startswith("giro__"): continue
    tela, ap, lang = f[:-4].rsplit('__', 2)
    fotos[tela + ('' if lang == 'pt-BR' else '__' + lang)].append((ORDEM.index(ap), ap, f))
os.makedirs(base + '/pranchas', exist_ok=True)
for tela, l in fotos.items():
    cels = []
    for _, ap, f in sorted(l):
        ims = [Image.open(os.path.join(d, 'capturas', f)).convert('RGB') for d in ([antes, base] if antes else [base]) if os.path.exists(os.path.join(d, 'capturas', f))]
        alt = 330 if ims[0].width > ims[0].height else 700
        ims = [i.resize((max(1, round(i.width * alt / i.height)), alt)) for i in ims]
        c = Image.new('RGB', (max(i.width for i in ims), sum(i.height for i in ims) + 20), '#111')
        ImageDraw.Draw(c).text((4, 4), ap, fill='#ffe066')
        y = 20
        for i in ims: c.paste(i, (0, y)); y += i.height
        cels.append(c)
    linhas, x, atual = [], 0, []
    for c in cels:
        if atual and (x + c.width > 1900 or c.height != atual[0].height): linhas.append(atual); atual, x = [], 0
        atual.append(c); x += c.width + 8
    linhas.append(atual)
    P = Image.new('RGB', (max(sum(c.width + 8 for c in r) for r in linhas), sum(max(c.height for c in r) + 8 for r in linhas)), '#333')
    y = 0
    for r in linhas:
        x = 0
        for c in r: P.paste(c, (x, y)); x += c.width + 8
        y += max(c.height for c in r) + 8
    P.save(f'{base}/pranchas/{tela}.jpg', quality=78)
print(len(fotos), 'pranchas')
