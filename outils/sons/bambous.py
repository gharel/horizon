"""Bambous sans oiseaux : boucle sans couture d'un enregistrement de bambous, mêlée à un vent léger (même longueur de
boucle, 14 dB sous les bambous), volume à -23 LUFS, AAC 80 kbit/s.
Usage : bambous.py <bambous.ogg> <vent.ogg> <sortie.m4a> [début en s] [longueur en s]"""
import subprocess
import sys

import librosa
import numpy as np
import pyloudnorm
import soundfile as sf

SR, X = 44100, 3.0
source, vent, sortie = sys.argv[1], sys.argv[2], sys.argv[3]
debut = float(sys.argv[4]) if len(sys.argv) > 4 else None
longueur = float(sys.argv[5]) if len(sys.argv) > 5 else 60.0


def charger(f):
    y, _ = librosa.load(f, sr=SR, mono=False)
    y = np.atleast_2d(y)
    return np.vstack([y, y]) if y.shape[0] == 1 else y


def boucle(y, l, d=None):
    n, nl, nx = y.shape[1], int(l * SR), int(X * SR)
    nl = min(nl, n - nx - 1)
    d = (n - nl - nx) // 2 if d is None else int(d * SR)
    s = y[:, d : d + nl + nx]
    t = np.linspace(0, np.pi / 2, nx)
    b = s[:, :nl].copy()
    b[:, :nx] = s[:, :nx] * np.sin(t) + s[:, nl : nl + nx] * np.cos(t)
    return b


def lufs(y):
    return pyloudnorm.Meter(SR).integrated_loudness(y.T)


b = boucle(charger(source), longueur, debut)
v = boucle(charger(vent), b.shape[1] / SR)
v = v[:, : b.shape[1]]
v *= 10 ** ((lufs(b) - 14 - lufs(v)) / 20)
m = b + v
m = pyloudnorm.normalize.loudness(m.T, lufs(m), -23.0).T
m *= min(1.0, 10 ** (-1.0 / 20) / np.abs(m).max())
sf.write("tmp-bambous.wav", m.T, SR)
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", "tmp-bambous.wav", "-c:a", "aac", "-b:a", "80k", "-movflags", "+faststart", sortie], check=True)
print(f"{sortie} : boucle {b.shape[1] / SR:.1f} s")
