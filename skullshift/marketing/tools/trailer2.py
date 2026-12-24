#!/usr/bin/env python3
# Trailer 2 (gameplay: fases, formas, chefes, voo): python3 trailer2.py pt|en [dry]
# Abre no escuro, frases curtas entre os blocos, cortes no ritmo da música, uma luta de chefe inteira
# e a logo no fim. Cenas: clips2.cjs (fases e chefes) e clips.cjs (formas e contra-ataque).
# Trilha: node audio3.cjs -> music3.webm (as marcas impressas aqui batem com a linha do tempo de lá).
import subprocess, sys, os, json
lang = sys.argv[1]; dry = len(sys.argv) > 2 and sys.argv[2] == 'dry'
EN = '' if lang == 'pt' else '_en'
G, V = f'clips2{EN}', f'clips{EN}'  # cenas do trailer 2 / cenas da v2-v3
def C(d, name, start, n, fi=0, fo=0): return ('clip', f'{d}/{name}', start, n, fi, fo)
def F(name): return ('seq', f't2/frases/{lang}/{name}', 0, 84, 0, 0)
def K(name, start, n, fo=0): return ('seq', f'cards/{lang}/{name}', start, n, 0, fo)
def B(n): return ('black', None, 0, n, 0, 0)
A = ['g_mare_alta', 'g_mastros', 'g_estouro', 'g_moinhos', 'g_pontes', 'g_lava', 'g_fuga', 'g_cogumelos']
Bv = ['g_toras', 'g_desabamento', 'g_dinamite', 'g_vitorias', 'g_ventos', 'g_castelo', 'g_rota']
PLAN = [
  ('mark', 'abertura'), C(G, 'g_despertar', 0, 360, fi=40),
  ('mark', 'fases'), F('corra'), *[C(G, c, 110, 90) for c in A],
  ('mark', 'formas'), F('mude'), *[C(V, c, 32, 48) for c in ['s_gnoll', 's_shark', 's_spider', 's_mino', 's_bat']], C(V, 'parry', 105, 110),
  ('mark', 'fases2'), F('mundos'), *[C(G, c, 125, 75) for c in Bv],
  ('mark', 'silencio'), F('guardioes'),
  ('mark', 'chefes'), C(G, 'k_lagarto', 80, 60), C(G, 'k_goblin', 250, 60), C(G, 'k_gnomo', 200, 60),
  C(G, 'k_gnoll', 100, 500, fo=20),
  ('mark', 'pausa'), B(30),
  ('mark', 'voo'), C(G, 'g_tempestade', 95, 205),
  ('mark', 'oficina'), F('crie'), C(V, 'o_editor', 30, 150), C(V, 'o_jogo', 40, 180),
  ('mark', 'logo'), K('logo', 0, 150), K('end', 30, 240, fo=40),
]
marks = {}; total = 0; segs = []
for s in PLAN:
    if s[0] == 'mark': marks[s[1]] = round(total / 60, 2); continue
    segs.append(s); total += s[3]
print('quadros', total, 'duração', round(total / 60, 2), 'marcas', json.dumps(marks))
if dry: sys.exit()
os.makedirs(f'seg3/{lang}', exist_ok=True); os.makedirs('out', exist_ok=True)
ENC = ['-c:v', 'libx264', '-preset', 'slow', '-crf', '14', '-pix_fmt', 'yuv420p', '-r', '60', '-g', '60', '-bf', '2', '-an']
lst = []
for i, (kind, src, start, n, fi, fo) in enumerate(segs):
    out = f'seg3/{lang}/{i:02d}.mp4'; lst.append(out)
    vf = ['scale=1920:1080:flags=lanczos', 'format=yuv420p']
    if fi: vf.append(f'fade=t=in:st=0:n={fi}')
    if fo: vf.append(f'fade=t=out:s={n - fo}:n={fo}')
    if kind == 'black':
        cmd = ['ffmpeg', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'color=c=black:s=1920x1080:r=60', '-frames:v', str(n)]
    else:
        assert os.path.exists(f'{src}/f{start + n - 1:05d}.jpg'), (src, start, n)
        cmd = ['ffmpeg', '-loglevel', 'error', '-y', '-framerate', '60', '-start_number', str(start), '-i', f'{src}/f%05d.jpg', '-frames:v', str(n)]
    cmd += ['-vf', ','.join(vf)] + ENC + [out]
    subprocess.run(cmd, check=True)
open(f'seg3/{lang}/list.txt', 'w').write(''.join(f"file '{os.path.abspath(p)}'\n" for p in lst))
dur = total / 60
full = f'out/skullshift_trailer2_{lang}_1080p60.mp4'
a = ['-i', 'music3.wav', '-af', f'afade=t=in:d=0.4,afade=t=out:st={dur - 2.5}:d=2.5,loudnorm=I=-15:TP=-1.5', '-c:a', 'aac', '-b:a', '256k']
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', f'seg3/{lang}/list.txt'] + a + ['-c:v', 'copy', '-t', str(dur), '-movflags', '+faststart', full], check=True)
leve = f'../trailer/skullshift_trailer2_{lang}_1080p60_leve.mp4'
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', full, '-c:v', 'libx264', '-preset', 'slow', '-crf', '20', '-pix_fmt', 'yuv420p', '-c:a', 'copy', '-movflags', '+faststart', leve], check=True)
print('ok', full, leve)
