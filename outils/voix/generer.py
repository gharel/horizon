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
SOUFFLE = RACINE / "src" / "souffle.json"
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
# Consignes de Respirer (src/souffle.json) : un seul mot, dit plus doucement et plus lentement, sans bruit de
# bouche ni souffle : jeu plus retenu, réduction de bruit et porte, débit ralenti de 15 %, volume plus bas ; seul le mot est gardé (horodatage
# de la transcription), puis vérifié sur le fichier final ; la prise juste la plus lente parmi six.
PROFILS = {
    "meditation": {"jeu": JEU, "mixage": MIXAGE, "lufs": LUFS, "rognage": 38, "essais": ESSAIS, "fondu": 0.025},
    "souffle": {
        "jeu": {"exaggeration": 0.3, "cfg_weight": 0.3, "temperature": 0.6},
        "mixage": MIXAGE + ",afftdn=nr=10:nf=-45,agate=threshold=0.015:ratio=4:attack=5:release=120,rubberband=tempo=0.85:transients=smooth:window=long",
        "lufs": -23.0,
        "rognage": 28,
        "essais": 6,
        "fondu": 0.12,
    },
}


def empreinte(texte: str) -> str:
    """FNV-1a 32 bits du texte en UTF-8, la même que dans src/coeur/guide.ts."""
    h = 0x811C9DC5
    for octet in texte.encode("utf-8"):
        h = ((h ^ octet) * 0x01000193) & 0xFFFFFFFF
    return f"{h:08x}"


def dicible(texte: str) -> str:
    """Texte donné à la voix : apostrophes droites, et un point final pour une consigne courte."""
    t = texte.replace("’", "'")
    return t if t[-1] in ".!?" else t + "."


def mots(t: str) -> list[str]:
    """Mots comparables à l'oreille : sans accents, et les finales qui se prononcent pareil confondues
    (« inspirez », « inspirer », « inspiré » ; « vide », « vides »)."""
    t = unicodedata.normalize("NFKD", t.lower().replace("’", "'"))
    brut = re.findall(r"[a-z]+", "".join(c for c in t if not unicodedata.combining(c)).replace("'", " "))
    return [re.sub(r"(ez|er|ees|ee|es|e)$", "e", m) if len(m) > 3 else m for m in brut]


def erreur(ref: list[str], hyp: list[str]) -> float:
    d = np.arange(len(hyp) + 1)
    for i, r in enumerate(ref, 1):
        prec, d[0] = d[0], i
        for j, h in enumerate(hyp, 1):
            prec, d[j] = d[j], min(d[j] + 1, d[j - 1] + 1, prec + (r != h))
    return d[-1] / max(1, len(ref))


def finir(onde: np.ndarray, sr: int, profil: dict) -> np.ndarray:
    """Rogne les silences, fondus, mixage du profil, volume visé, crête sous -1,5 dBFS."""
    onde, _ = librosa.effects.trim(onde, top_db=profil["rognage"], frame_length=1024, hop_length=256)
    onde = onde.copy()
    n, m = int(sr * 0.02), int(sr * profil["fondu"])
    onde[:n] *= np.linspace(0, 1, n)
    onde[-m:] *= np.linspace(1, 0, m)
    with tempfile.TemporaryDirectory() as dossier:
        entree, sortie = pathlib.Path(dossier) / "e.wav", pathlib.Path(dossier) / "s.wav"
        sf.write(entree, onde, sr)
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(entree), "-af", profil["mixage"], "-ar", str(SR), "-ac", "1", str(sortie)], check=True)
        onde, _ = sf.read(sortie, dtype="float32")
    onde = pyloudnorm.normalize.loudness(onde, pyloudnorm.Meter(SR).integrated_loudness(onde), profil["lufs"])
    crete = np.abs(onde).max()
    return onde * min(1.0, 10 ** (-1.5 / 20) / crete)


def ecrire_manifeste(manifeste: dict) -> None:
    """src/voix.json trié, en UTF-8 avec des fins de ligne LF (comme le reste du dépôt)."""
    with open(MANIFESTE, "w", encoding="utf-8", newline="\n") as f:
        f.write(json.dumps(dict(sorted(manifeste.items())), ensure_ascii=False, indent=1) + "\n")


def main():
    textes = json.loads(TEXTES.read_text(encoding="utf-8"))
    phrases = {p["id"]: p["texte"] for pratique in textes.values() for etape in pratique["etapes"] for p in etape["phrases"]}
    souffle = {c["id"]: c["texte"] for c in json.loads(SOUFFLE.read_text(encoding="utf-8"))}
    phrases |= souffle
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
        profil = PROFILS["souffle" if i in souffle else "meditation"]
        meilleur = None
        for essai in range(profil["essais"]):
            torch.manual_seed(int(empreinte(i), 16) % 100_000 + essai)
            brute = modele.generate(dicible(texte), language_id="fr", audio_prompt_path=str(REFERENCE), **profil["jeu"]).squeeze(0).cpu().numpy()
            if i in souffle:
                # Seul le mot : on coupe à ses bornes données par la transcription (souffles et bruits autour jetés).
                seize = librosa.resample(brute, orig_sr=modele.sr, target_sr=16000)
                trouves = [w for seg in asr.transcribe(seize, language="fr", beam_size=5, word_timestamps=True)[0] for w in (seg.words or [])]
                if not trouves:
                    continue
                w = trouves[0]
                brute = brute[max(0, int((w.start - 0.08) * modele.sr)) : int((w.end + 0.15) * modele.sr)]
            onde = finir(brute, modele.sr, profil)
            # Vérification sur le fichier final, tel qu'il sera entendu.
            entendu = " ".join(s.text for s in asr.transcribe(librosa.resample(onde, orig_sr=SR, target_sr=16000), language="fr", beam_size=5)[0])
            e = erreur(mots(texte), mots(entendu))
            # Méditer : la première prise juste. Souffle : parmi les prises justes, la plus lente (mot le plus long).
            cle = (e, -len(onde) if i in souffle else 0)
            if meilleur is None or cle < meilleur[0]:
                meilleur = (cle, onde, entendu.strip())
            if e == 0 and i not in souffle:
                break
        if meilleur is None:
            print(f"{i} : AUCUNE PRISE UTILISABLE", flush=True)
            continue
        (e, _), onde, entendu = meilleur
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
