"""Génère la voix guidée de Méditer : un MP3 par phrase dans public/voix/, et src/voix.json (durée, empreinte du texte).

Voix : Chatterbox Multilingual (Resemble AI, licence MIT), clonée depuis outils/voix/reference.wav, extrait du corpus
FLEURS-R de Google (français, CC BY 4.0). Chaque phrase est transcrite (faster-whisper) et refaite tant que le texte
entendu diffère du texte écrit (4 essais au plus). Seules les phrases nouvelles ou modifiées sont générées, sauf --tout.

Usage, depuis la racine du dépôt : python outils/voix/generer.py [--tout] [identifiant…]
Installation : voir outils/voix/README.md.
"""

import json
import pathlib
import re
import subprocess
import sys
import tempfile
import unicodedata

import librosa
import numpy as np
import pyloudnorm
import soundfile as sf
import torch
from chatterbox.mtl_tts import ChatterboxMultilingualTTS
from faster_whisper import WhisperModel

RACINE = pathlib.Path(__file__).resolve().parents[2]
TEXTES = RACINE / "src" / "meditations.json"
MANIFESTE = RACINE / "src" / "voix.json"
SORTIE = RACINE / "public" / "voix"
REFERENCE = pathlib.Path(__file__).with_name("reference.wav")

# Réglages choisis à l'écoute le 1er décembre 2026 (échantillon « V2b1 ») : jeu vivant, débit naturel,
# timbre réchauffé, résonance nasillarde atténuée.
JEU = {"exaggeration": 0.55, "cfg_weight": 0.5, "temperature": 0.8}
MIXAGE = ",".join(
    [
        "highpass=f=70",
        "lowshelf=f=220:g=2.5",
        "equalizer=f=1050:t=q:w=1.1:g=-3.5",
        "equalizer=f=2800:t=q:w=1.2:g=-1.5",
        "highshelf=f=6500:g=-3",
        "deesser=i=0.2",
    ]
)
SR = 44100
LUFS = -20.0
ESSAIS = 4


def empreinte(texte: str) -> str:
    """FNV-1a 32 bits du texte en UTF-8, la même que dans src/coeur/guide.ts."""
    h = 0x811C9DC5
    for octet in texte.encode("utf-8"):
        h = ((h ^ octet) * 0x01000193) & 0xFFFFFFFF
    return f"{h:08x}"


def mots(t: str) -> list[str]:
    t = unicodedata.normalize("NFKD", t.lower().replace("’", "'"))
    return re.findall(r"[a-z]+", "".join(c for c in t if not unicodedata.combining(c)).replace("'", " "))


def erreur(ref: list[str], hyp: list[str]) -> float:
    d = np.arange(len(hyp) + 1)
    for i, r in enumerate(ref, 1):
        prec, d[0] = d[0], i
        for j, h in enumerate(hyp, 1):
            prec, d[j] = d[j], min(d[j] + 1, d[j - 1] + 1, prec + (r != h))
    return d[-1] / max(1, len(ref))


def finir(onde: np.ndarray, sr: int) -> np.ndarray:
    """Rogne les silences, fondus de 25 ms, mixage, volume à -20 LUFS, crête sous -1,5 dBFS."""
    onde, _ = librosa.effects.trim(onde, top_db=38, frame_length=1024, hop_length=256)
    n = int(sr * 0.025)
    onde = onde.copy()
    onde[:n] *= np.linspace(0, 1, n)
    onde[-n:] *= np.linspace(1, 0, n)
    with tempfile.TemporaryDirectory() as dossier:
        entree, sortie = pathlib.Path(dossier) / "e.wav", pathlib.Path(dossier) / "s.wav"
        sf.write(entree, onde, sr)
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(entree), "-af", MIXAGE, "-ar", str(SR), "-ac", "1", str(sortie)], check=True)
        onde, _ = sf.read(sortie, dtype="float32")
    onde = pyloudnorm.normalize.loudness(onde, pyloudnorm.Meter(SR).integrated_loudness(onde), LUFS)
    crete = np.abs(onde).max()
    return onde * min(1.0, 10 ** (-1.5 / 20) / crete)


def ecrire_manifeste(manifeste: dict) -> None:
    """src/voix.json trié, en UTF-8 avec des fins de ligne LF (comme le reste du dépôt)."""
    with open(MANIFESTE, "w", encoding="utf-8", newline="\n") as f:
        f.write(json.dumps(dict(sorted(manifeste.items())), ensure_ascii=False, indent=1) + "\n")


def main():
    textes = json.loads(TEXTES.read_text(encoding="utf-8"))
    phrases = {p["id"]: p["texte"] for pratique in textes.values() for etape in pratique["etapes"] for p in etape["phrases"]}
    manifeste = json.loads(MANIFESTE.read_text(encoding="utf-8")) if MANIFESTE.exists() else {}
    demandes = [a for a in sys.argv[1:] if not a.startswith("--")]
    a_faire = [
        i
        for i, t in phrases.items()
        if "--tout" in sys.argv or i in demandes or manifeste.get(i, {}).get("empreinte") != empreinte(t) or not (SORTIE / f"{i}.mp3").exists()
    ]
    print(f"{len(a_faire)} phrase(s) à générer sur {len(phrases)}", flush=True)
    SORTIE.mkdir(parents=True, exist_ok=True)
    if a_faire:
        modele = ChatterboxMultilingualTTS.from_pretrained(device="cuda" if torch.cuda.is_available() else "cpu")
        asr = WhisperModel("small", device="cpu", compute_type="int8")
    for i in a_faire:
        texte = phrases[i]
        meilleur = None
        for essai in range(ESSAIS):
            torch.manual_seed(int(empreinte(i), 16) % 100_000 + essai)
            onde = modele.generate(texte.replace("’", "'"), language_id="fr", audio_prompt_path=str(REFERENCE), **JEU).squeeze(0).cpu().numpy()
            entendu = " ".join(s.text for s in asr.transcribe(librosa.resample(onde, orig_sr=modele.sr, target_sr=16000), language="fr", beam_size=5)[0])
            e = erreur(mots(texte), mots(entendu))
            if meilleur is None or e < meilleur[0]:
                meilleur = (e, onde, entendu.strip())
            if e == 0:
                break
        e, onde, entendu = meilleur
        onde = finir(onde, modele.sr)
        with tempfile.TemporaryDirectory() as dossier:
            wav = pathlib.Path(dossier) / "p.wav"
            sf.write(wav, onde, SR)
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(wav), "-ac", "1", "-ar", str(SR), "-b:a", "64k", str(SORTIE / f"{i}.mp3")], check=True)
        manifeste[i] = {"duree": round(len(onde) / SR, 2), "empreinte": empreinte(texte)}
        print(f"{i} : {'ok' if e == 0 else f'ÉCART {e:.0%} « {entendu} »'} ({len(onde) / SR:.1f} s)", flush=True)
        ecrire_manifeste(manifeste)
    # Retire du manifeste et du dossier les phrases qui n'existent plus.
    for i in [i for i in manifeste if i not in phrases]:
        del manifeste[i]
        (SORTIE / f"{i}.mp3").unlink(missing_ok=True)
    ecrire_manifeste(manifeste)


if __name__ == "__main__":
    main()
