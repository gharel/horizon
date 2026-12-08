"""Palette de bols tibétains : frappes graves, médium et aiguës (coupées à 30 s au plus, fondu final) et passages
frottés (28 s, le plus stable de l'enregistrement, fondus). Mono, AAC 64 kbit/s.
Usage : palette-bols.py <bols> <sortie> [noms…] (sans noms : toute la palette ; les sources du 1er lot, b1 à b28, ne
sont plus gardées, celles de la spec 004 s'appellent fs<identifiant Freesound>)."""
import pathlib
import subprocess
import sys

import librosa
import numpy as np
import pyloudnorm
import soundfile as sf

SR = 44100
src, dst = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
dst.mkdir(parents=True, exist_ok=True)
# nom de sortie, fichier source, sorte, volume visé (LUFS)
PALETTE = [
    ("bol-grave-1", "b2", "frappe", -18),
    ("bol-grave-2", "b9", "frappe", -18),
    ("bol-medium-1", "b12", "frappe", -18),
    ("bol-medium-2", "b1", "frappe", -18),
    ("bol-medium-3", "b25", "frappe", -18),
    ("bol-medium-4", "b19", "frappe", -18),
    ("bol-aigu-1", "b4", "frappe", -19),
    ("bol-aigu-2", "b24", "frappe", -19),
    ("bol-frotte-1", "b20", "frotte", -21),
    ("bol-frotte-2", "b3", "frotte", -21),
    ("bol-frotte-3", "b28", "frotte", -21),
    ("bol-frotte-4", "b21", "frotte", -22),
    # Spec 004 (choisis à l'écoute le 8 décembre 2026). Pour les longs fichiers, la source est la portion utile
    # (frappe isolée, passage frotté stable) : voir outils/sons/README.md.
    ("bol-grave-3", "fs208082", "frappe", -18),
    ("bol-grave-4", "fs413646", "frappe", -18),
    ("bol-grave-5", "fs116315", "frappe", -18),
    ("bol-grave-6", "fs436417", "frappe", -18),
    ("bol-medium-5", "fs421829", "frappe", -18),
    ("bol-medium-6", "fs202017", "frappe", -18),
    ("bol-aigu-3", "fs400605", "frappe", -19),
    ("bol-aigu-4", "fs122650", "frappe", -19),
    ("bol-aigu-5", "fs535950", "frappe", -19),
    ("bol-frotte-5", "fs577859", "frotte", -21),
    ("bol-frotte-6", "fs435801", "frotte", -21),
]
choisis = set(sys.argv[3:])
mesure = pyloudnorm.Meter(SR)
for nom, b, sorte, lufs in PALETTE:
    if choisis and nom not in choisis:
        continue
    y, _ = librosa.load(src / f"{b}.ogg", sr=SR, mono=True)
    rms = librosa.feature.rms(y=y, frame_length=2048, hop_length=512)[0]
    db = 20 * np.log10(rms / rms.max() + 1e-9)
    if sorte == "frappe":
        on = librosa.onset.onset_detect(y=y, sr=SR, hop_length=512, units="frames", delta=0.2)
        on = [o for o in on if o * 512 / SR < 60] or [0]
        # la frappe la plus forte des 60 premières secondes
        o = max(on, key=lambda f: db[f : f + 40].max())
        a = max(0, o * 512 - int(0.02 * SR))
        pic = o + int(np.argmax(db[o : o + 80]))
        bas = np.nonzero(db[pic:] < db[pic] - 45)[0]
        fin = min(len(y), a + 30 * SR, (pic + (bas[0] if len(bas) else len(db) - pic)) * 512)
        s = y[a:fin].copy()
        f = int(min(3.0, len(s) / SR / 3) * SR)
        s[-f:] *= np.linspace(1, 0, f) ** 2
        s[: int(0.004 * SR)] *= np.linspace(0, 1, int(0.004 * SR))
    else:
        L = 28 * SR
        if len(y) <= L:
            s = y.copy()
        else:
            # fenêtre de 28 s la plus stable (énergie forte et régulière)
            pas, n = SR // 2, (len(y) - L) // (SR // 2)
            def score(i):
                r = rms[(i * pas) // 512 : (i * pas + L) // 512]
                return r.mean() - 1.5 * r.std()
            i = max(range(n + 1), key=score)
            s = y[i * pas : i * pas + L].copy()
        fi, fo = int(2.5 * SR), int(3.5 * SR)
        s[:fi] *= np.linspace(0, 1, fi) ** 2
        s[-fo:] *= np.linspace(1, 0, fo) ** 2
    s = pyloudnorm.normalize.loudness(s, mesure.integrated_loudness(s), lufs)
    s *= min(1.0, 10 ** (-1 / 20) / np.abs(s).max())
    sf.write(dst / f"{nom}.wav", s, SR)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(dst / f"{nom}.wav"), "-ac", "1", "-c:a", "aac", "-b:a", "64k", "-movflags", "+faststart", str(dst / f"{nom}.m4a")], check=True)
    (dst / f"{nom}.wav").unlink()
    print(f"{nom:14} <- {b:4} {sorte:6} {len(s) / SR:5.1f} s  {(dst / f'{nom}.m4a').stat().st_size // 1024:4d} Ko", flush=True)
