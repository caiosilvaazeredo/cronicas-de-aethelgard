#!/usr/bin/env python3
"""
Deixa nos instrumentos (public/assets/sf/*-mp3.js, formato MIDI.js) só as notas que as músicas
usam, com 2 semitons de folga para cada lado. Notas que faltarem são tocadas a partir da vizinha
mais próxima (o smplr ajusta a afinação). Faixas medidas com __notesUsed (src/game/music.ts):
todas as músicas de todos os estilos e variações.

Também reduz cada amostra (com ffmpeg): mono, 22 kHz (a música passa por um passa-baixa de
3,6 kHz, então não se ouve diferença), no máximo 2,5 s com esmaecimento no fim, e guarda uma nota
a cada tom inteiro (a do meio sai da vizinha, 1 semitom de ajuste). Decodificado, cada segundo
de amostra ocupa memória no celular: isso corta ~80% da memória da música.

Uso: python3 scripts/trim-soundfonts.py   (só roda uma vez: marca o arquivo como otimizado;
os originais vêm de https://github.com/gleitz/midi-js-soundfonts, FluidR3_GM)
"""
import json, re, os, sys, base64, subprocess, tempfile

RANGES = {  # menor e maior nota MIDI usada (limites da partitura em src/game/score.ts)
    'ocarina': (55, 77),
    'acoustic_guitar_nylon': (29, 76),
}
PAD = 2
NAMES = {'C': 0, 'Db': 1, 'D': 2, 'Eb': 3, 'E': 4, 'F': 5, 'Gb': 6, 'G': 7, 'Ab': 8, 'A': 9, 'Bb': 10, 'B': 11}

def midi(name):
    m = re.match(r'^([A-G]b?)(-?\d)$', name)
    return 12 * (int(m.group(2)) + 1) + NAMES[m.group(1)]

root = os.path.join(os.path.dirname(__file__), '..', 'public', 'assets', 'sf')
for inst, (lo, hi) in RANGES.items():
    path = os.path.join(root, f'{inst}-mp3.js')
    src = open(path).read()
    head = src.index('MIDI.Soundfont.')
    start = src.index('=', head) + 2
    end = src.rindex(',') if src.rstrip().endswith('}') and not src.rstrip().endswith('"}') else None
    body = src[start:]
    obj = json.loads(body[: body.rindex('}') + 1].rstrip().rstrip(',') if False else re.sub(r',\s*}\s*$', '}', body.strip().rstrip(';')))
    if src.startswith('// skullshift:'):
        print(f'{inst}: já otimizado'); continue
    inrange = sorted((k for k in obj if lo - PAD <= midi(k) <= hi + PAD), key=midi)
    # Um a cada tom inteiro (sempre com as pontas).
    # Lá2 e Si2 do violão morrem em meio segundo (as vizinhas soam 2 s): ficam de fora.
    keep_names = [k for i, k in enumerate(inrange) if (i % 2 == 0 or k == inrange[-1]) and not (inst.startswith('acoustic') and k in ('A2', 'B2'))]
    keep = {}
    for k in keep_names:
        raw = base64.b64decode(obj[k].split(',', 1)[1])
        with tempfile.TemporaryDirectory() as d:
            a, b = os.path.join(d, 'a.mp3'), os.path.join(d, 'b.mp3')
            open(a, 'wb').write(raw)
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', a, '-t', '2.5', '-af', 'afade=t=out:st=2.1:d=0.4', '-ac', '1', '-ar', '22050', '-b:a', '40k', b], check=True)
            keep[k] = 'data:audio/mp3;base64,' + base64.b64encode(open(b, 'rb').read()).decode()
    before = os.path.getsize(path)
    out = '// skullshift: otimizado (scripts/trim-soundfonts.py)\n' + src[:start] + '{\n' + ',\n'.join(f'"{k}": "{v}"' for k, v in keep.items()) + ',\n}\n'
    open(path, 'w').write(out)
    print(f'{inst}: {len(obj)} -> {len(keep)} notas, {before // 1024} KB -> {os.path.getsize(path) // 1024} KB')
