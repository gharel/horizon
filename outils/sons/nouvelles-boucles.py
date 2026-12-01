"""Boucles des nouveaux sons : cristal, café (milieu de l'enregistrement), baleines (la minute la plus chantée),
tambour chamanique lent (frappes isolées remises en battement régulier, environ 56 par minute)."""
import subprocess
import sys

import librosa
import numpy as np
import pyloudnorm
import soundfile as sf

SR = 44100
L, X = 60.0, 4.0
src, dst = sys.argv[1], sys.argv[2]
mesure = pyloudnorm.Meter(SR)


def charger(f, offset=0.0, duration=None):
    y, _ = librosa.load(f, sr=SR, mono=False, offset=offset, duration=duration)
    y = np.atleast_2d(y)
    return np.vstack([y, y]) if y.shape[0] == 1 else y


def boucler(y, debut=None):
    n, nl, nx = y.shape[1], int(L * SR), int(X * SR)
    nl = min(nl, n - nx - 1)
    d = (n - nl - nx) // 2 if debut is None else int(debut * SR)
    s = y[:, d : d + nl + nx]
    t = np.linspace(0, np.pi / 2, nx)
    b = s[:, :nl].copy()
    b[:, :nx] = s[:, :nx] * np.sin(t) + s[:, nl : nl + nx] * np.cos(t)
    return b


def ecrire(nom, b, lufs=-23.0):
    b = pyloudnorm.normalize.loudness(b.T, mesure.integrated_loudness(b.T), lufs).T
    b *= min(1.0, 10 ** (-1 / 20) / np.abs(b).max())
    sf.write(f"{dst}/{nom}.wav", b.T, SR)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", f"{dst}/{nom}.wav", "-c:a", "aac", "-b:a", "80k", "-movflags", "+faststart", f"{dst}/{nom}.m4a"], check=True)
    print(f"{nom}: {b.shape[1] / SR:.0f} s", flush=True)


ecrire("cristal", boucler(charger(f"{src}/cristal.ogg")))
ecrire("cafe", boucler(charger(f"{src}/cafe.ogg")))

# Baleines : la minute où le chant (200 à 2000 Hz, tonal) domine le plus le bruit de l'hydrophone
mono, _ = librosa.load(f"{src}/baleines.ogg", sr=8000, mono=True, duration=1800)
S = np.abs(librosa.stft(mono, n_fft=2048, hop_length=2048))
fr = librosa.fft_frequencies(sr=8000, n_fft=2048)
chant = S[(fr > 200) & (fr < 2000)].mean(axis=0) / (S[(fr > 2500) & (fr < 3800)].mean(axis=0) + 1e-9)
par_s = 8000 / 2048
fen = int(64 * par_s)
score = np.convolve(chant, np.ones(fen) / fen, mode="valid")
debut = int(np.argmax(score) / par_s)
print(f"baleines : passage choisi à {debut // 60} min {debut % 60} s", flush=True)
ecrire("baleines", boucler(charger(f"{src}/baleines.ogg", offset=debut, duration=70), debut=0))

# Tambour chamanique lent : frappes isolées, réparties en battement régulier (fort, doux), légèrement humanisé
y = charger(f"{src}/tambour.ogg")
on = librosa.onset.onset_detect(y=y.mean(axis=0), sr=SR, units="samples", delta=0.3, backtrack=True)
frappes = []
for i, o in enumerate(on):
    fin = on[i + 1] if i + 1 < len(on) else y.shape[1]
    f = y[:, o : min(fin, o + int(1.6 * SR))].copy()
    k = int(0.3 * SR)
    if f.shape[1] > k:
        f[:, -k:] *= np.linspace(1, 0, k)
    frappes.append(f)
print(f"tambour : {len(frappes)} frappes isolées", flush=True)
rng = np.random.default_rng(5)
boucle = np.zeros((2, int(L * SR) + 2 * SR))
pas = 60 / 56
t, k = 0.0, 0
while t < L - 0.1:
    f = frappes[rng.integers(len(frappes))]
    vol = 1.0 if k % 2 == 0 else 0.55
    i = int((t + rng.normal(0, 0.012)) * SR) if t > 0 else 0
    boucle[:, i : i + f.shape[1]] += f * vol
    t += pas
    k += 1
# La traîne qui dépasse 60 s revient au début : boucle sans couture
fin = int(L * SR)
boucle[:, : boucle.shape[1] - fin] += boucle[:, fin:]
ecrire("tambour", boucle[:, :fin])
