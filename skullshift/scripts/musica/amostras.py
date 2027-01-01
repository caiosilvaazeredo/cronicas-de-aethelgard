#!/usr/bin/env python3
"""
Grava os instrumentos da trilha (public/assets/sf/<nome>-mp3.js) a partir da fonte livre FluidR3_GM (MIT).

Uso: python3 scripts/musica/amostras.py <FluidR3_GM.sf2> [instrumento ...]
Precisa de fluidsynth, ffmpeg e numpy (pacotes fluidsynth e fluid-soundfont-gm no Ubuntu). O jogo não precisa de nada
disso: ele só lê os arquivos prontos. Ocarina e violão (os do menu) não passam por aqui.

Cada nota: mono, sem eco (a sala é do jogo), no mesmo volume médio entre instrumentos. 'guitarra_base' (acorde de
força) e 'guitarra_abafada' (palhetada abafada) são montadas aqui: duas palhetadas limpas, distorção e caixa.
"""
import base64, os, struct, subprocess, sys, tempfile, wave
import numpy as np

SR = 44100
NOMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B']
# nome: (programa, menor nota, maior nota, passo, segundos, sustenta)
INS = {
    'violino': (40, 55, 88, 3, 2.4, 1), 'violoncelo': (42, 36, 69, 3, 2.4, 1), 'cordas': (48, 36, 84, 4, 2.4, 1),
    'pizzicato': (45, 36, 79, 4, 1.0, 0), 'harpa': (46, 36, 84, 4, 2.2, 0), 'coral': (52, 43, 79, 4, 2.4, 1),
    'trompete': (56, 52, 82, 3, 2.4, 1), 'trompa': (60, 41, 74, 3, 2.4, 1), 'metais': (61, 36, 76, 4, 2.4, 1),
    'oboe': (68, 58, 84, 3, 2.4, 1), 'fagote': (70, 34, 65, 3, 2.4, 1), 'clarinete': (71, 50, 82, 3, 2.4, 1),
    'flauta': (73, 59, 84, 3, 2.4, 1), 'pifano': (72, 62, 86, 3, 2.4, 1), 'flauta_pa': (75, 55, 82, 3, 2.4, 1),
    'shakuhachi': (77, 53, 80, 3, 2.4, 1), 'gaita': (22, 55, 82, 3, 2.4, 1), 'sanfona': (21, 43, 82, 3, 2.4, 1),
    'rabeca': (110, 55, 84, 3, 2.4, 1), 'gaita_fole': (109, 52, 79, 3, 2.4, 1), 'orgao': (19, 36, 79, 4, 2.4, 1),
    'orgao_rock': (18, 40, 79, 4, 2.4, 1), 'teclado_cama': (89, 40, 79, 4, 2.4, 1),
    'piano': (0, 28, 86, 4, 2.6, 0), 'piano_eletrico': (4, 36, 82, 4, 2.4, 0), 'vibrafone': (11, 50, 82, 4, 2.4, 0),
    'marimba': (12, 40, 82, 4, 1.2, 0), 'salterio': (15, 48, 82, 4, 2.0, 0), 'viola_caipira': (25, 38, 79, 3, 2.2, 0),
    'guitarra_limpa': (27, 38, 79, 4, 2.4, 0), 'guitarra_jazz': (26, 38, 79, 4, 2.2, 0), 'baixo_acustico': (32, 26, 57, 4, 1.6, 0),
    'baixo': (33, 26, 57, 4, 1.8, 0), 'baixo_palheta': (34, 26, 57, 4, 1.6, 0), 'sitar': (104, 43, 79, 4, 2.2, 0),
    'banjo': (105, 43, 79, 4, 1.4, 0), 'shamisen': (106, 43, 79, 4, 1.3, 0), 'koto': (107, 43, 79, 4, 2.0, 0),
    'kalimba': (108, 48, 82, 4, 1.4, 0), 'tambor_aco': (114, 50, 82, 4, 1.6, 0),
    'guitarra_solo': (29, 50, 84, 3, 2.4, 1),
}
# Percussão: nome: (banco/programa do kit, {nota no jogo: (nota do kit, segundos)})
KITS = {
    # 36 bumbo 37 aro 38 caixa 42 chimbal 46 aberto 45/48/50 tons 49 prato 51 condução
    'bateria': (16, {36: (36, .5), 37: (37, .3), 38: (38, .5), 42: (42, .2), 46: (46, .6), 45: (45, .7), 48: (48, .6), 50: (50, .6), 49: (49, 1.6), 51: (51, .9)}),
    'bateria_leve': (40, {36: (36, .5), 37: (37, .3), 38: (38, .5), 40: (40, .6), 42: (42, .2), 45: (45, .7), 48: (48, .6), 50: (50, .6), 46: (46, .6), 49: (49, 1.4), 51: (51, .9)}),
    # mãos: zabumba (surdo), triângulo, ganzá, pandeiro, agogô, congas, bongôs, blocos
    'percussao': (0, {36: (87, .8), 38: (86, .35), 42: (80, .15), 46: (81, .7), 44: (70, .15), 54: (54, .3), 56: (67, .4), 57: (68, .4), 62: (62, .3), 63: (63, .5), 64: (64, .5), 60: (60, .25), 61: (61, .3), 76: (76, .2), 77: (77, .25), 39: (39, .3)}),
    'orquestra': (48, {36: (36, 1.2), 38: (38, .5), 49: (49, 1.8), 59: (59, 1.8), 41: (41, 1.6), 43: (43, 1.6), 45: (45, 1.6), 47: (47, 1.6), 48: (48, 1.6), 50: (50, 1.6), 52: (52, 1.6), 53: (53, 1.6)}),
}


def midi_file(path, eventos, prog, drums):
    """eventos: (segundos, notas, duração, vel). 1 tique = 1 ms."""
    ch = 9 if drums else 0
    ev = [(0, bytes([0xC0 | ch, prog])), (0, bytes([0xB0 | ch, 91, 0])), (0, bytes([0xB0 | ch, 93, 0]))]
    for t, notas, d, vel in eventos:
        for n in notas:
            ev += [(round(t * 1000), bytes([0x90 | ch, n, vel])), (round((t + d) * 1000), bytes([0x80 | ch, n, 0]))]
    ev.sort(key=lambda e: e[0])
    def var(n):
        out = [n & 127]
        while n > 127:
            n >>= 7
            out.insert(0, (n & 127) | 128)
        return bytes(out)
    trk, last = b'\x00\xff\x51\x03' + (1_000_000).to_bytes(3, 'big'), 0
    for t, b in ev:
        trk += var(t - last) + b
        last = t
    trk += b'\x8f\x00\xff\x2f\x00'
    open(path, 'wb').write(b'MThd' + struct.pack('>IHHH', 6, 0, 1, 1000) + b'MTrk' + struct.pack('>I', len(trk)) + trk)


def grava(sf2, eventos, prog, drums=False):
    with tempfile.TemporaryDirectory() as d:
        midi_file(f'{d}/a.mid', eventos, prog, drums)
        subprocess.run(['fluidsynth', '-ni', '-q', '-R', '0', '-C', '0', '-g', '0.5', '-r', str(SR), '-F', f'{d}/a.wav', sf2, f'{d}/a.mid'], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        w = wave.open(f'{d}/a.wav')
        x = np.frombuffer(w.readframes(w.getnframes()), dtype='<i2').reshape(-1, 2).astype(float) / 32768
        return x.mean(axis=1)


def passa(x, lo=0.0, hi=1e9, ordem=2):
    f = np.fft.rfftfreq(len(x), 1 / SR)
    h = np.ones_like(f)
    if lo: h /= np.sqrt(1 + (lo / np.maximum(f, 1e-3)) ** (2 * ordem))
    if hi < 1e8: h /= np.sqrt(1 + (f / hi) ** (2 * ordem))
    return np.fft.irfft(np.fft.rfft(x) * h, len(x))


def amp(x, ganho):
    """Distorção de válvula e caixa de guitarra."""
    x = passa(x / (np.abs(x).max() + 1e-9), 110, 5200)
    y = np.tanh(ganho * x + 0.15) - np.tanh(0.15)
    y = np.tanh(1.6 * passa(y, 70, 6500))
    return passa(y, 75, 4300, 3) + 0.5 * passa(y, 1500, 3200)


def ponta(x, fim=0.06):
    n = int(fim * SR)
    x = x.copy()
    x[-n:] *= np.linspace(1, 0, n)
    return x


def começa(x):
    """Corta o silêncio antes do ataque."""
    k = np.argmax(np.abs(x) > 0.02 * np.abs(x).max())
    return x[max(0, k - 60):]


def volume(x, sustenta):
    """Volume ouvido: médio na parte que soa, com os graves pesando menos."""
    y = passa(x, 150, 5000, 1)
    a, b = (0.3, 1.6) if sustenta else (0.0, 0.45)
    return np.sqrt(np.mean(y[int(a * SR):int(b * SR)] ** 2))


def salva(nome, notas, alvo, bitrate='56k'):
    pasta = os.path.join(os.path.dirname(__file__), '..', '..', 'public', 'assets', 'sf')
    pico = max(np.abs(x).max() for x in notas.values())
    itens = []
    for m, x in sorted(notas.items()):
        pcm = (np.clip(x / max(1, pico / 0.97), -1, 1) * 32767).astype('<i2').tobytes()
        mp3 = subprocess.run(['ffmpeg', '-v', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-ar', '32000', '-b:a', bitrate, '-f', 'mp3', '-'], input=pcm, capture_output=True, check=True).stdout
        itens.append(f'"{NOMES[m % 12]}{m // 12 - 1}": "data:audio/mp3;base64,{base64.b64encode(mp3).decode()}"')
    out = os.path.join(pasta, f'{nome}-mp3.js')
    open(out, 'w').write('// skullshift: FluidR3_GM (MIT), gravado por scripts/musica/amostras.py\nMIDI.Soundfont.' + nome + ' = {\n' + ',\n'.join(itens) + '\n}\n')
    print(f'{nome:16s} {len(itens):2d} notas {os.path.getsize(out) // 1024:4d} KB  pico {pico:.2f}{"  (reduzido)" if pico > 0.97 else ""}', flush=True)


ALVO = {1: 0.11, 0: 0.13}


def nivela(notas, sustenta):
    """Mesmo volume médio entre instrumentos; entre notas do mesmo instrumento, só metade da diferença."""
    vol = {m: volume(x, sustenta) for m, x in notas.items()}
    medio = np.exp(np.mean(np.log(list(vol.values()))))
    return {m: x * (ALVO[sustenta] / medio) * (medio / vol[m]) ** 0.6 for m, x in notas.items()}


def instrumento(sf2, nome):
    prog, lo, hi, passo, seg, sus = INS[nome]
    ms = list(range(lo, hi + 1, passo))
    vao = seg + 1.0
    x = grava(sf2, [(i * vao + 0.05, [m], seg, 100) for i, m in enumerate(ms)], prog)
    notas = {m: ponta(começa(x[int(i * vao * SR):int((i * vao + seg) * SR)])) for i, m in enumerate(ms)}
    if nome == 'guitarra_solo':
        notas = {m: ponta(amp(v, 5)) for m, v in notas.items()}
    salva(nome, nivela(notas, sus), None)


def guitarras(sf2, nome):
    """Acorde de força (fundamental, quinta, oitava) por dentro da distorção, como num amplificador de verdade."""
    abafada = nome == 'guitarra_abafada'
    ms = list(range(36, 56, 2))
    seg, prog = (0.5, 28) if abafada else (2.6, 27)
    vao = seg + 0.8
    notas = {}
    soma = None
    for delta, atraso in ((0.0, 0.0), (0.0, 0.004)):
        x = grava(sf2, [(i * vao + 0.05 + atraso, [m, m + 7] + ([] if abafada else [m + 12]), seg, 112 if atraso else 104) for i, m in enumerate(ms)], prog)
        if soma is None:
            soma = x
        else:
            k = min(len(soma), len(x))
            soma = soma[:k] + x[:k]
    for i, m in enumerate(ms):
        v = começa(soma[int(i * vao * SR):int((i * vao + seg) * SR)])
        # Comprime antes: o acorde segura em vez de morrer.
        n = int(0.03 * SR)
        env = np.sqrt(np.convolve(v ** 2, np.ones(n) / n, 'same')) + 1e-4
        v = v / env ** (0.35 if abafada else 0.75)
        y = amp(v, 9 if abafada else 7)
        notas[m] = ponta(y, 0.12 if abafada else 0.4)
    salva(nome, nivela(notas, 0), None)


def kit(sf2, nome):
    prog, mapa = KITS[nome]
    x = grava(sf2, [(i * 2.5 + 0.05, [n], s, 112) for i, (n, s) in enumerate(mapa.values())], prog, True)
    notas = {}
    for i, (m, (_, s)) in enumerate(mapa.items()):
        v = ponta(começa(x[int(i * 2.5 * SR):int((i * 2.5 + s + 0.05) * SR)]), min(0.1, s / 2))
        notas[m] = v / np.abs(v).max() * 0.9
    salva(nome, notas, None, '64k')


if __name__ == '__main__':
    sf2, quais = sys.argv[1], sys.argv[2:]
    for nome in quais or [*INS, 'guitarra_base', 'guitarra_abafada', *KITS]:
        (kit if nome in KITS else guitarras if nome.startswith('guitarra_') and nome not in INS else instrumento)(sf2, nome)
