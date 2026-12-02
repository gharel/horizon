"""Vérifie la propreté de tous les sons de l'application et s'arrête en erreur s'il reste un défaut.

    python outils/audio/verifier.py            # voix et sons
    python outils/audio/verifier.py voix       # seulement public/voix
    python outils/audio/verifier.py --detail   # chaque défaut, avec son instant

Voix : aucun souffle, bruit de bouche ni clic à plus de 200 ms des mots transcrits, rien d'audible après la phrase
(outils/audio/proprete.py). Boucles
d'ambiance : aucune cassure numérique, ni dans le fichier ni au raccord de la boucle. Notes et frappes
d'instruments : aucune cassure numérique.
"""

import json
import pathlib
import sys

import librosa

sys.path.insert(0, str(pathlib.Path(__file__).parent))
from proprete import MARGE_VERIFICATION, apres_la_phrase, cassures, parasites, queue_parlee, raccord  # noqa: E402

RACINE = pathlib.Path(__file__).resolve().parents[2]


def textes() -> dict[str, str]:
    """Texte attendu de chaque phrase enregistrée (Méditer, Respirer, séances)."""
    src = RACINE / "src"
    m = json.loads((src / "meditations.json").read_text(encoding="utf-8"))
    t = {p["id"]: p["texte"] for pratique in m.values() for etape in pratique["etapes"] for p in etape["phrases"]}
    for nom in ("souffle.json", "seances-voix.json"):
        t |= {c["id"]: c["texte"] for c in json.loads((src / nom).read_text(encoding="utf-8"))}
    return t


TEXTES = textes()
SR = 44100
INSTRUMENTS = ("bol-", "handpan-", "kalimba-")


def main() -> int:
    sys.stdout.reconfigure(encoding="utf-8")
    quoi = [a for a in sys.argv[1:] if not a.startswith("--")] or ["voix", "sons"]
    detail = "--detail" in sys.argv
    defauts = 0
    if "voix" in quoi:
        from faster_whisper import WhisperModel

        asr = WhisperModel("small", device="cpu", compute_type="int8")

        def transcrire(onde):
            return " ".join(s.text for s in asr.transcribe(librosa.resample(onde, orig_sr=SR, target_sr=16000), language="fr", beam_size=5)[0])

        fichiers = sorted((RACINE / "public" / "voix").glob("*.mp3"))
        for f in fichiers:
            onde, _ = librosa.load(f, sr=SR, mono=True)
            # Les mots transcrits protègent la parole (consonnes sans voix), comme au nettoyage.
            segments = asr.transcribe(librosa.resample(onde, orig_sr=SR, target_sr=16000), language="fr", beam_size=5, word_timestamps=True)[0]
            mots = [(w.start, w.end) for s in segments for w in (s.words or [])]
            p = parasites(onde, SR, mots, MARGE_VERIFICATION)
            # Rien d'audible après la phrase, sauf si l'on y entend encore un mot attendu.
            apres = apres_la_phrase(onde, SR, mots)
            if apres and not queue_parlee(onde[int(apres.debut * SR) :], SR, TEXTES.get(f.stem, ""), transcrire):
                p.append(apres)
            if p:
                defauts += 1
                print(f"voix  {f.stem:28} {len(p)} parasite(s)" + ("".join(f"\n        {x}" for x in p) if detail else f" : {p[0]}"), flush=True)
        print(f"voix : {len(fichiers)} fichiers vérifiés", flush=True)
    if "sons" in quoi:
        fichiers = sorted((RACINE / "public" / "sons").glob("*.m4a"))
        for f in fichiers:
            onde, _ = librosa.load(f, sr=SR, mono=True)
            c = cassures(onde, SR)
            r = not f.stem.startswith(INSTRUMENTS) and raccord(onde, SR)
            if c or r:
                defauts += 1
                print(f"sons  {f.stem:28} cassures {len(c)}" + (f" (à {', '.join(f'{x:.2f}' for x in c[:5])} s)" if c else "") + (", raccord de boucle cassé" if r else ""), flush=True)
        print(f"sons : {len(fichiers)} fichiers vérifiés", flush=True)
    print("Aucun défaut." if not defauts else f"{defauts} fichier(s) à reprendre.", flush=True)
    return 1 if defauts else 0


if __name__ == "__main__":
    sys.exit(main())
