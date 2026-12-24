#!/usr/bin/env python3
# Trailer v4: como a v2 (sem spoilers), com muito mais transformação, mais voo e sem o navio no começo.
# python3 build4.py pt|en [parry_start] [dry]
import subprocess, sys, os
lang = sys.argv[1]; PS = int(sys.argv[2]) if len(sys.argv) > 2 else 105
CL = 'clips' if lang == 'pt' else 'clips_en'
G2 = 'clips2' if lang == 'pt' else 'clips2_en'  # cenas do trailer 2 (nome com @)
src = lambda name: f'{G2}/{name[1:]}' if name.startswith('@') else f'{CL}/{name}'
C = lambda name, start, n, chip=None: ('clip', name, start, n, chip)
K = lambda name, n: ('card', name, n)
T, A = 54, 60
# Cadeia de formas: cada troca (quadro lido do log da gravação) vira um trecho que mostra o golpe
# final, o item e a transformação.
import re
_trocas = [int(m) for m in re.findall(r'\[(\d+),"[a-z]+"\]', open(f'{CL}/log_x_cadeia.txt').read())][:3]
_n = len(os.listdir(f'{CL}/x_cadeia'))
assert len(_trocas) == 3 and _trocas[-1] + 80 <= _n, ('cadeia incompleta', _trocas, _n)
# Sempre 660 quadros no total (a trilha não muda de um idioma para o outro): o resto vai no último trecho.
CADEIA, fim = [], 0
for k, t in enumerate(_trocas):
    a = max(t - 140, fim); b = t + 80
    if k == 2: b = min(_n, a + 660 - sum(c[3] for c in CADEIA))
    CADEIA.append(C('x_cadeia', a, b - a, 1)); fim = b
assert sum(c[3] for c in CADEIA) == 660, CADEIA
PLAN = [
  ('mark', 'story'), K('story_title', T), K('story_avatar', A), C('world', 20, 60), C('t_copas', 70, 75, 0), C('@g_moinhos', 110, 75, 0), C('t_forja', 70, 75, 0),
  C('@g_dinamite', 125, 75, 0), C('t_bosque', 70, 75, 0), C('t_ceu', 70, 75, 0),
  ('mark', 'guide'), K('guide_avatar', 66), C('rescue', 118, 165, 8),
  # Transformações (o coração do jogo): as cinco formas e três trechos longos dentro das fases
  ('mark', 'shift'), K('shift_title', T), K('shift_avatar', A), *CADEIA,
  C('x_mare', 20, 170, 1),
  C('s_spider', 32, 70, 1), C('s_mino', 32, 70, 1), C('x_nuvem', 30, 400, 1), C('x_cogumelo', 20, 160, 1), C('s_bat', 32, 70, 1),
  ('mark', 'parry'), K('parry_title', T), K('parry_avatar', A), C('parry', PS, 170, 2), C('reserve', 15, 110, 2),
  # Chefes: duas lutas curtas e uma luta inteira até o golpe final
  ('mark', 'boss'), K('boss_title', T), K('boss_avatar', A), C('b_spider', 195, 110, 3), C('b_mino', 70, 110, 3), C('@k_gnoll', 100, 500, 3),
  # Voo: três trechos mais longos (morcego, abelha e a Rota dos Céus)
  ('mark', 'flight'), K('flight_title', T), K('flight_avatar', A), C('f_bat', 70, 150, 4), C('f_bee', 70, 150, 4), C('f_rota', 70, 200, 4),
  # Oficina de fases (modo novo): editor, partida com combinações e o hub com mundos
  ('mark', 'maker'), K('maker_title', T), K('maker_avatar', A), C('o_editor', 10, 225, 9), C('o_jogo', 0, 260, 9), C('o_hub', 10, 225, 9),
  ('mark', 'versus'), K('versus_title', T), K('versus_avatar', A), C('loadout', 20, 50), C('versus', 30, 110, 5), C('versus', 210, 110, 5), C('versus', 410, 110, 5),
  ('mark', 'shop'), K('shop_title', T), K('shop_avatar', A), C('shop', 30, 180),
  ('mark', 'end'), K('end', 180),
]
marks = {}; total = 0; segs = []
for s in PLAN:
    if s[0] == 'mark': marks[s[1]] = round(total / 60, 2); continue
    segs.append(s); total += s[2] if s[0] == 'card' else s[3]
print('frames', total, 'dur', total / 60, 'marks', marks)
if len(sys.argv) > 3 and sys.argv[3] == 'dry': sys.exit()
os.makedirs(f'seg4/{lang}', exist_ok=True); os.makedirs('out', exist_ok=True)
ENC = ['-c:v', 'libx264', '-preset', 'slow', '-crf', '14', '-pix_fmt', 'yuv420p', '-r', '60', '-g', '60', '-bf', '2', '-an']
lst = []
for i, seg in enumerate(segs):
    out = f'seg4/{lang}/{i:02d}.mp4'; lst.append(out)
    if seg[0] == 'card':
        cmd = ['ffmpeg', '-loglevel', 'error', '-y', '-framerate', '60', '-i', f'cards/{lang}/{seg[1]}/f%05d.jpg', '-frames:v', str(seg[2]), '-vf', 'format=yuv420p'] + ENC + [out]
    else:
        _, name, start, n, chip = seg
        assert os.path.exists(f'{src(name)}/f{start + n - 1:05d}.jpg'), (name, start, n)
        cmd = ['ffmpeg', '-loglevel', 'error', '-y', '-framerate', '60', '-start_number', str(start), '-i', f'{src(name)}/f%05d.jpg']
        if chip is not None: cmd += ['-i', f'cards/{lang}/chips/f{chip:05d}.png', '-filter_complex', '[0]scale=1920:1080:flags=lanczos[v];[v][1]overlay=0:0']
        else: cmd += ['-vf', 'scale=1920:1080:flags=lanczos']
        cmd += ['-frames:v', str(n)] + ENC + [out]
    subprocess.run(cmd, check=True)
open(f'seg4/{lang}/list.txt', 'w').write(''.join(f"file '{os.path.abspath(p)}'\n" for p in lst))
dur = total / 60
a = ['-i', 'music4.wav', '-af', f'afade=t=in:d=0.2,afade=t=out:st={dur-2.2}:d=2.2,loudnorm=I=-15:TP=-1.5', '-c:a', 'aac', '-b:a', '256k'] if os.path.exists('music4.wav') else []
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', f'seg4/{lang}/list.txt'] + a + ['-c:v', 'copy', '-t', str(dur), '-movflags', '+faststart', f'out/skullshift_trailer_v4_{lang}_1080p60.mp4'], check=True)
full = f'out/skullshift_trailer_v4_{lang}_1080p60.mp4'
leve = f'../trailer/skullshift_trailer_v4_{lang}_1080p60_leve.mp4'
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', full, '-c:v', 'libx264', '-preset', 'slow', '-crf', '20', '-maxrate', '6M', '-bufsize', '12M', '-pix_fmt', 'yuv420p', '-c:a', 'copy', '-movflags', '+faststart', leve], check=True)
print('ok', full, leve)
