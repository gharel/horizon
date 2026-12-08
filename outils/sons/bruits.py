"""Bruits fabriqués par l'application (src/coeur/bruits.ts) : mêmes algorithmes, en Python, pour mesurer l'écart type
qui donne -23 LUFS (pondération K de la norme BS.1770 à 48 kHz, sans dépendance) et, en option, écrire des extraits
d'écoute de 20 s en AAC.

    python outils/sons/bruits.py                 # écarts types visés (à reporter dans CIBLES)
    python outils/sons/bruits.py <dossier>       # et extraits d'écoute
"""

import subprocess
import sys
import wave
from pathlib import Path

import numpy as np
from scipy.signal import lfilter

SR = 48_000
CIBLE_LUFS = -23.0
SORTES = ["blanc", "rose", "brun", "gris", "bleu", "violet", "vert", "ventilateur", "avion"]


def rose(w):
    """Filtre de Paul Kellet, comme bruits.ts."""
    b = [0.0] * 7
    out = np.empty_like(w)
    for i, x in enumerate(w):
        b[0] = 0.99886 * b[0] + x * 0.0555179
        b[1] = 0.99332 * b[1] + x * 0.0750759
        b[2] = 0.969 * b[2] + x * 0.153852
        b[3] = 0.8665 * b[3] + x * 0.3104856
        b[4] = 0.55 * b[4] + x * 0.5329522
        b[5] = -0.7616 * b[5] - x * 0.016898
        out[i] = sum(b[:6]) + b[6] + x * 0.5362
        b[6] = x * 0.115926
    return out


def brun(w):
    return lfilter([0.02 / 1.02], [1, -1 / 1.02], w)


def biquad(x, sorte, f, q=2**-0.5):
    """Formules de R. Bristow-Johnson, comme bruits.ts."""
    w0 = 2 * np.pi * f / SR
    a = np.sin(w0) / (2 * q)
    c = np.cos(w0)
    b = [(1 - c) / 2, 1 - c, (1 - c) / 2] if sorte == "passe-bas" else [(1 + c) / 2, -(1 + c), (1 + c) / 2]
    return lfilter(b, [1 + a, -2 * c, 1 - a], x)


def derivee(x):
    return np.diff(x, prepend=0.0)


def norme(x):
    return x / x.std()


def canal(sorte, n, rng):
    w = rng.uniform(-1, 1, n)
    if sorte == "blanc":
        return w
    if sorte == "rose":
        return rose(w)
    if sorte == "brun":
        return brun(w)
    if sorte == "gris":
        b = brun(w)
        return b * 0.363 / b.std() + norme(rng.uniform(-1, 1, n))
    if sorte == "bleu":
        return derivee(rose(w))
    if sorte == "violet":
        return derivee(w)
    if sorte == "vert":
        return biquad(biquad(rose(w), "passe-haut", 250), "passe-bas", 2000)
    if sorte == "ventilateur":
        return biquad(rose(w), "passe-bas", 900) * (1 + 0.03 * np.sin(2 * np.pi * 6.5 * np.arange(n) / SR))
    if sorte == "avion":
        grave = norme(biquad(brun(w), "passe-bas", 400))
        souffle = norme(biquad(biquad(rose(rng.uniform(-1, 1, n)), "passe-haut", 1000), "passe-bas", 4000))
        return grave + 0.126 * souffle
    raise ValueError(sorte)


def lufs(x):
    """Sonie intégrée (BS.1770, sans portes : un bruit stationnaire n'en a pas besoin), x de forme (n, canaux)."""
    b1, a1 = [1.53512485958697, -2.69169618940638, 1.19839281085285], [1.0, -1.69065929318241, 0.73248077421585]
    b2, a2 = [1.0, -2.0, 1.0], [1.0, -1.99004745483398, 0.99007225036621]
    y = lfilter(b2, a2, lfilter(b1, a1, x, axis=0), axis=0)
    return -0.691 + 10 * np.log10(np.sum(np.mean(y**2, axis=0)))


def main(dossier):
    rng = np.random.default_rng(4)
    for sorte in SORTES:
        x = np.stack([canal(sorte, SR * 20, rng) for _ in range(2)], axis=1)[SR:]
        x /= x.std()
        ecart = 10 ** ((CIBLE_LUFS - lufs(x)) / 20)
        print(f"{sorte:12} écart type visé {ecart:.4f}")
        if dossier:
            dossier.mkdir(parents=True, exist_ok=True)
            y = x * ecart
            f = SR // 2
            rampe = np.linspace(0, 1, f)[:, None]
            y[:f] *= rampe
            y[-f:] *= rampe[::-1]
            wav = dossier / f"bruit-{sorte}.wav"
            with wave.open(str(wav), "wb") as w:
                w.setnchannels(2)
                w.setsampwidth(2)
                w.setframerate(SR)
                w.writeframes((np.clip(y, -1, 1) * 32767).astype("<i2").tobytes())
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(wav), "-c:a", "aac", "-b:a", "96k", str(wav.with_suffix(".m4a"))], check=True)
            wav.unlink()


if __name__ == "__main__":
    main(Path(sys.argv[1]) if len(sys.argv) > 1 else None)
