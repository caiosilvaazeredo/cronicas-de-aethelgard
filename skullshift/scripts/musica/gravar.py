#!/usr/bin/env python3
"""Grava em WAV os eventos que o analisar.mjs montou, com as amostras do jogo, e mede o volume por seção."""
import base64, json, os, re, subprocess, sys, wave
import numpy as np

SR = 22050
NAMES = {'C': 0, 'Db': 1, 'D': 2, 'Eb': 3, 'E': 4, 'F': 5, 'Gb': 6, 'G': 7, 'Ab': 8, 'A': 9, 'Bb': 10, 'B': 11}
data = json.load(open(sys.argv[1]))

def bank(name):
    out = {}
    for n, b in re.findall(r'"([A-G]b?\d)":\s*"data:audio/mp3;base64,([^"]+)"', open(os.path.join(sys.argv[3], f'{name}-mp3.js')).read()):
        raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', '-', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], input=base64.b64decode(b), capture_output=True, check=True).stdout
        out[12 * (int(n[-1]) + 1) + NAMES[n[:-1]]] = np.frombuffer(raw, np.float32)
    return out

banks = {'guitar': (bank('acoustic_guitar_nylon'), 0.68, 0.4), 'ocarina': (bank('ocarina'), 0.52, 0.12)}
mix = np.zeros(int(data['total'] * SR) + SR * 3, np.float32)
cache = {}
for inst, t, midi, ln, vel in data['ev']:
    at = int(t * SR)
    if inst == 'golpe':
        n = int(0.2 * SR); x = np.arange(n) / SR
        f = np.maximum(210 if midi else 72, (330 if midi else 135) * np.exp(-x * 7))
        s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-x * (60 if midi else 28)) * (vel / 127) ** 1.5 * (0.1 if midi else 0.22)
    else:
        bk, gain, dec = banks[inst]
        k = (inst, midi)
        if k not in cache:
            near = min(bk, key=lambda m: abs(m - midi)); r = 2 ** ((midi - near) / 12); src = bk[near]
            cache[k] = np.interp(np.arange(0, len(src) - 1, r), np.arange(len(src)), src).astype(np.float32)
        s = cache[k][: int((ln + dec * 3) * SR)].copy()
        i = int(ln * SR)
        if len(s) > i: s[i:] *= np.exp(-np.arange(len(s) - i) / (dec * SR))
        s *= gain * (vel / 127) ** 2
    mix[at:at + len(s)] += s[: len(mix) - at]
F = np.fft.rfft(mix); fr = np.fft.rfftfreq(len(mix), 1 / SR)
mix = np.fft.irfft(F / np.sqrt(1 + (fr / data['lp']) ** 4), len(mix))
peak = np.abs(mix).max()
print(f'pico {peak:.2f} (acima de 1,0 satura no jogo com volume no máximo)')
ms = data['marks'] + [{'s': '', 't': data['total'] - 1.5}]
ref = None
for a, b in zip(ms, ms[1:]):
    seg = mix[int(a['t'] * SR):int(b['t'] * SR)]
    db = 20 * np.log10(np.sqrt((seg ** 2).mean()) + 1e-9); ref = db if ref is None else ref
    print(f"  {a['t']:6.1f}s {a['s']:<12} {db - ref:+5.1f} dB  " + '#' * max(1, int(20 + 2 * (db - ref))))
with wave.open(sys.argv[2], 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((np.clip(mix / max(1, peak) , -1, 1) * 32000).astype('<i2').tobytes())
