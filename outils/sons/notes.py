"""Notes du handpan et du kalimba : une frappe par fichier, accordée au tempérament égal (la = 440 Hz) par
rééchantillonnage, coupée au silence (-65 dB, -55 dB pour le kalimba) ou à la durée maximale, fondu final, volume visé, mono AAC 64 kbit/s.
Une note absente de l'enregistrement est tirée d'une voisine du même instrument (spec 004 : mi3 depuis sol3, la5 et si5
depuis sol5, faute de kalimba libre au même timbre).
Usage : notes.py <dossier handpan> <dossier kalimba> <sortie> [noms…] (sans noms : toutes les notes)"""
import pathlib
import subprocess
import sys

import librosa
import numpy as np
import pyloudnorm
import soundfile as sf

sys.stdout.reconfigure(encoding="utf-8")
SR = 44100
hp, ka, dst = (pathlib.Path(a) for a in sys.argv[1:4])
choisis = set(sys.argv[4:])
dst.mkdir(parents=True, exist_ok=True)
# instrument, dossier, identifiant Freesound, note, durée maximale, volume visé (LUFS)
NOTES = [("handpan", hp, i, n, 9.0, -20) for i, n in [
    (587412, "C3"), (587418, "D3"), (587413, "E3"), (587414, "F3"), (587415, "G3"), (587411, "A3"),
    (587417, "C4"), (587407, "D4"), (587410, "E4"), (587408, "F4"), (587409, "G4"), (587416, "A4")]]
NOTES += [("kalimba", ka, i, n, 5.0, -21) for i, n in [
    (441142, "G3"), (441136, "A3"), (441134, "B3"), (441140, "D4"), (441138, "E4"), (441141, "G4"),
    (441135, "A4"), (441133, "B4"), (441139, "D5"), (441137, "E5"), (441143, "G5")]]
# Notes transposées : (instrument, dossier, identifiant, note visée, durée maximale, LUFS, note enregistrée).
TRANSPOSEES = [("kalimba", ka, 441142, "E3", 5.0, -21, "G3"), ("kalimba", ka, 441143, "A5", 5.0, -21, "G5"), ("kalimba", ka, 441143, "B5", 5.0, -21, "G5")]
NOTES = [n + (n[3],) for n in NOTES] + TRANSPOSEES
mesure = pyloudnorm.Meter(SR)


def fondamentale(y, attendu):
    """Pic du spectre (0,2 à 1,7 s après la frappe) le plus proche de la note attendue, affiné par interpolation."""
    seg = y[int(0.2 * SR) : int(1.7 * SR)]
    seg = seg * np.hanning(len(seg))
    n = 1 << 19
    S = np.abs(np.fft.rfft(seg, n))
    fr = np.fft.rfftfreq(n, 1 / SR)
    m = np.nonzero((fr > attendu / 1.06) & (fr < attendu * 1.06))[0]
    k = m[np.argmax(S[m])]
    a, b, c = np.log(S[k - 1 : k + 2] + 1e-12)
    return fr[k] + 0.5 * (a - c) / (a - 2 * b + c) * (fr[1] - fr[0])


for inst, dossier, ident, note, dmax, lufs, enregistree in NOTES:
    if choisis and f"{inst}-{note.lower()}" not in choisis:
        continue
    y, _ = librosa.load(dossier / f"{ident}.ogg", sr=SR, mono=True)
    o = librosa.onset.onset_detect(y=y, sr=SR, units="samples", backtrack=True)[0]
    y = y[max(0, o - int(0.01 * SR)) :]
    cible = librosa.note_to_hz(note)
    f0 = fondamentale(y, librosa.note_to_hz(enregistree))
    rapport = cible / f0
    y = librosa.resample(y, orig_sr=SR, target_sr=round(SR / rapport))
    env = librosa.feature.rms(y=y, frame_length=2048, hop_length=512)[0]
    db = 20 * np.log10(env / env.max() + 1e-9)
    pic = int(np.argmax(db[: SR // 512]))  # le pic de la frappe (pas un bruit en fin d'enregistrement)
    bas = np.nonzero(db[pic:] < (-65 if inst == "handpan" else -55))[0]
    fin = min(len(y), int(dmax * SR), (pic + (bas[0] if len(bas) else len(db))) * 512)
    s = y[:fin].copy()
    f = int(min(2.0, len(s) / SR / 3) * SR)
    s[-f:] *= np.linspace(1, 0, f) ** 2
    s[: int(0.003 * SR)] *= np.linspace(0, 1, int(0.003 * SR))
    s = pyloudnorm.normalize.loudness(s, mesure.integrated_loudness(s), lufs)
    s *= min(1.0, 10 ** (-1 / 20) / np.abs(s).max())
    nom = f"{inst}-{note.lower()}"
    sf.write(dst / f"{nom}.wav", s, SR)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(dst / f"{nom}.wav"), "-ac", "1", "-c:a", "aac", "-b:a", "64k", "-movflags", "+faststart", str(dst / f"{nom}.m4a")], check=True)
    (dst / f"{nom}.wav").unlink()
    print(f"{nom:12} {f0:7.1f} Hz -> {cible:7.1f} Hz ({1200 * np.log2(rapport):+5.1f} cents)  {len(s) / SR:4.1f} s  {(dst / f'{nom}.m4a').stat().st_size // 1024:3d} Ko", flush=True)
