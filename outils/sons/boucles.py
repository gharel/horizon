"""Fait de chaque son une boucle sans couture : extrait de 60 s pris au milieu, raccord en fondu croisé à puissance
constante (4 s), volume à -23 LUFS, AAC stéréo 80 kbit/s. Usage : boucles.py <dossier bruts> <dossier sortie>"""
import pathlib
import subprocess
import sys

import librosa
import numpy as np
import pyloudnorm
import soundfile as sf

SR = 44100
L, X = 60.0, 4.0
source, sortie = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
sortie.mkdir(parents=True, exist_ok=True)
for f in sorted(source.glob("*.ogg")):
    y, _ = librosa.load(f, sr=SR, mono=False)
    y = np.atleast_2d(y)
    if y.shape[0] == 1:
        y = np.vstack([y, y])
    n, nl, nx = y.shape[1], int(L * SR), int(X * SR)
    if n < nl + nx:
        nl = n - nx - 1
    # Extrait au milieu, en évitant les premières et dernières secondes (souvent un début ou une fin de prise).
    debut = max(0, (n - nl - nx) // 2)
    s = y[:, debut : debut + nl + nx]
    t = np.linspace(0, np.pi / 2, nx)
    boucle = s[:, :nl].copy()
    boucle[:, :nx] = s[:, :nx] * np.sin(t) + s[:, nl : nl + nx] * np.cos(t)
    mesure = pyloudnorm.Meter(SR).integrated_loudness(boucle.T)
    boucle = pyloudnorm.normalize.loudness(boucle.T, mesure, -23.0).T
    boucle *= min(1.0, 10 ** (-1.0 / 20) / np.abs(boucle).max())
    wav = sortie / f"{f.stem}.wav"
    sf.write(wav, boucle.T, SR)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(wav), "-c:a", "aac", "-b:a", "80k", "-movflags", "+faststart", str(sortie / f"{f.stem}.m4a")], check=True)
    wav.unlink()
    print(f"{f.stem}: boucle {nl / SR:.0f} s, {mesure:.1f} LUFS à l'origine, {(sortie / f'{f.stem}.m4a').stat().st_size // 1024} Ko", flush=True)
