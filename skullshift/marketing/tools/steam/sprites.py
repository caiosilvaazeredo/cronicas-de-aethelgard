#!/usr/bin/env python3
"""Recorta um quadro de cada folha de sprites (sem a borda vazia) para as artes da Steam.
Uso: python3 steam/sprites.py   -> steam/spr/<nome>.png  (fora do git: são os PNGs do Tiny Swords)."""
from pathlib import Path
from PIL import Image
T = Path(__file__).resolve().parent
A = T.parent.parent.parent / 'public' / 'assets' / 'chars'
OUT = T / 'spr'; OUT.mkdir(exist_ok=True)
# nome de saída: (folha, quadro)
PICK = {
    'skull': ('skull_idle', 0), 'skull_atk': ('skull_attack', 3), 'skull_run': ('skull_run', 2), 'skull_guard': ('skull_guard', 2),
    'shark': ('shark_idle', 0), 'shark_atk': ('shark_attack', 3), 'gnoll': ('gnoll_idle', 0), 'gnoll_atk': ('gnoll_attack', 4),
    'spider': ('spider_idle', 0), 'spider_atk': ('spider_attack', 4), 'minotaur': ('minotaur_idle', 0), 'minotaur_atk': ('minotaur_attack', 6),
    'bat': ('bat_idle', 0), 'bee': ('bee_idle', 0), 'lizard': ('lizard_idle', 0), 'goblin': ('goblin_idle', 0),
    'shaman': ('shaman_idle', 0), 'shaman_atk': ('shaman_attack', 5), 'villager': ('villager_idle', 0), 'imp': ('imp_idle', 0),
    'troll': ('troll_idle', 0), 'turtle': ('turtle_idle', 0), 'panda': ('panda_idle', 0), 'bear': ('bear_idle', 0),
}
for name, (sheet, fr) in PICK.items():
    im = Image.open(A / f'{sheet}.png').convert('RGBA')
    h = im.height; n = im.width // h; fr = min(fr, n - 1)
    f = im.crop((fr * h, 0, (fr + 1) * h, h))
    f = f.crop(f.getbbox())
    f.save(OUT / f'{name}.png')
for av in A.glob('*_avatar.png'):
    Image.open(av).convert('RGBA').save(OUT / av.name)
print('ok', len(list(OUT.glob('*.png'))))
