"""Propreté des sons d'Horizon : repère et retire les bruits parasites.

Voix (public/voix) : hors de la parole, tout ce qui sonne (souffle, bruit de bouche ou de lèvres, clic de micro)
est un parasite ; dans la parole, les clics sont des pointes brèves et isolées dans les aigus. La parole se
reconnaît à sa voix (fréquence fondamentale, pYIN) ; une zone sonore sans voix, séparée de la parole, est un
parasite. Sons d'ambiance (public/sons) : seules les cassures numériques (saut brutal d'un échantillon à l'autre)
et un raccord de boucle qui claque sont des défauts ; les craquements du feu ou les gouttes de pluie, eux, sont
le son lui-même.

Utilisé par outils/voix/generer.py (chaque prise est nettoyée puis vérifiée) et outils/audio/verifier.py (tous
les fichiers de l'application).
"""

from __future__ import annotations

import re
import unicodedata
from dataclasses import dataclass
from typing import Callable

import librosa
import numpy as np
from scipy.signal import butter, sosfiltfilt

PAS = 0.005  # pas d'analyse (s)
FENETRE = 0.02  # fenêtre d'énergie (s)
SEUIL_SOUS_CRETE = 42  # une trame est « sonore » à moins de 42 dB sous la crête de la phrase
FUSION = 0.06  # deux zones sonores à moins de 60 ms n'en font qu'une
ECART_PAROLE = 0.07  # une zone sans voix à moins de 70 ms de la parole en fait partie (consonne : s, f, ch, t)
VOIX_MIN = 0.04  # une zone est de la parole si elle contient au moins 40 ms de voix
FONDU = 0.015  # fondu quand on efface un parasite (s)
MARGE_MOT = 0.12  # rien n'est effacé à moins de 120 ms d'un mot transcrit (consonnes sans voix : ch, s, f)
MARGE_VERIFICATION = 0.2  # la vérification finale tolère 200 ms : l'horodatage des mots varie d'une transcription à l'autre
APRES_DERNIER_MOT = 0.25  # au-delà de 250 ms après le dernier mot, la phrase est finie : ce qui sonne encore est parasite
APRES_VERIFICATION = 0.5  # à la vérification, un son fort à plus de 500 ms du dernier mot (le minutage des mots varie)
FORT = 30  # un son « fort » : à moins de 30 dB sous la crête
FIN_DOUCE = 0.12  # la phrase s'éteint 120 ms après son dernier son fort (souffles faibles de fin retirés)
SILENCE_APRES = 0.15  # un silence de 150 ms après la phrase : ce qui sonne ensuite n'en fait plus partie
CLIC_FACTEUR = 12  # une pointe d'aigus 12 fois plus forte que son voisinage est un clic
CLIC_PLANCHER = 10 ** (-42 / 20)  # et au moins à -42 dBFS


@dataclass
class Parasite:
    debut: float
    fin: float
    sorte: str  # « souffle ou bouche » (zone sans voix), « clic »
    niveau: float  # dB sous la crête

    def __str__(self) -> str:
        return f"{self.sorte} à {self.debut:.2f} s ({(self.fin - self.debut) * 1000:.0f} ms, {self.niveau:.0f} dB sous la crête)"


def _zones(actif: np.ndarray) -> list[tuple[int, int]]:
    """Plages contiguës de trames actives, en indices de trames [début, fin)."""
    z, debut = [], None
    for i, a in enumerate(actif):
        if a and debut is None:
            debut = i
        elif not a and debut is not None:
            z.append((debut, i))
            debut = None
    if debut is not None:
        z.append((debut, len(actif)))
    return z


def _analyse(onde: np.ndarray, sr: int):
    hop, n = int(PAS * sr), int(FENETRE * sr)
    rms = librosa.feature.rms(y=onde, frame_length=n, hop_length=hop, center=True)[0]
    db = 20 * np.log10(rms + 1e-10)
    sonore = db > db.max() - SEUIL_SOUS_CRETE
    # La voix : pYIN sur une version à 16 kHz (assez pour la fondamentale, bien plus rapide).
    y16 = librosa.resample(onde, orig_sr=sr, target_sr=16000)
    _, voisee, _ = librosa.pyin(y16, fmin=70, fmax=450, sr=16000, frame_length=1024, hop_length=80, fill_na=None)
    voisee = np.resize(voisee.astype(bool), len(db)) if len(voisee) != len(db) else voisee.astype(bool)
    return db, sonore, voisee


def parasites(onde: np.ndarray, sr: int, mots: list[tuple[float, float]] | None = None, marge: float = MARGE_MOT) -> list[Parasite]:
    """Bruits parasites d'une phrase de voix : zones sonores sans voix hors de la parole, et clics. `mots` : les
    mots transcrits (début, fin, en secondes) ; ce qui les recouvre, à 120 ms près, n'est jamais un parasite."""
    if len(onde) < sr * 0.1:
        return []
    db, sonore, voisee = _analyse(onde, sr)
    crete = db.max()
    # Zones sonores, les trous de moins de 60 ms comblés.
    zones = _zones(sonore)
    fusion: list[list[int]] = []
    for a, b in zones:
        if fusion and (a - fusion[-1][1]) * PAS < FUSION:
            fusion[-1][1] = b
        else:
            fusion.append([a, b])
    parole = [(a, b) for a, b in fusion if voisee[a:b].sum() * PAS >= VOIX_MIN]
    trouves: list[Parasite] = []
    for a, b in fusion:
        if (a, b) in parole:
            continue
        # Collée à la parole (consonne de début ou de fin de mot) : on garde.
        if any(min(abs(a - pb), abs(pa - b)) * PAS < ECART_PAROLE for pa, pb in parole):
            continue
        trouves.append(Parasite(a * PAS, b * PAS, "souffle ou bouche", float(crete - db[a:b].max())))
    # Clics : seulement hors de la parole (dans la parole, une pointe d'aigus est une consonne : t, p, k).
    pres = int(0.02 / PAS)
    trouves += [c for c in clics(onde, sr, crete) if not any(pa - pres <= c.debut / PAS <= pb + pres for pa, pb in parole)]
    if mots:
        trouves = [p for p in trouves if not any(p.debut < b + marge and p.fin > a - marge for a, b in mots)]
    return sorted(trouves, key=lambda p: p.debut)


def clics(onde: np.ndarray, sr: int, crete_db: float | None = None) -> list[Parasite]:
    """Pointes brèves et isolées dans les aigus (au-dessus de 3 kHz) : clics de bouche ou de micro."""
    sos = butter(4, 3000, "highpass", fs=sr, output="sos")
    aigus = np.abs(sosfiltfilt(sos, onde))
    voisinage = np.convolve(aigus, np.ones(int(0.02 * sr)) / int(0.02 * sr), mode="same")
    pointes = np.nonzero((aigus > CLIC_FACTEUR * (voisinage + 1e-6)) & (aigus > CLIC_PLANCHER))[0]
    trouves: list[Parasite] = []
    crete = crete_db if crete_db is not None else 20 * np.log10(np.abs(onde).max() + 1e-10)
    for i in pointes:
        t = i / sr
        if trouves and t - trouves[-1].fin < 0.01:
            trouves[-1].fin = t
            continue
        trouves.append(Parasite(t, t, "clic", float(crete - 20 * np.log10(aigus[i] + 1e-10))))
    return trouves


def nettoyer_voix(onde: np.ndarray, sr: int, mots: list[tuple[float, float]] | None = None) -> tuple[np.ndarray, list[Parasite]]:
    """Efface les parasites hors parole (silence, avec un court fondu) et adoucit les clics. Renvoie la phrase
    nettoyée, rognée à ce qui sonne encore, et ce qui a été retiré. Avec `mots`, l'onde est garantie identique,
    échantillon pour échantillon, du début du premier mot à la fin du dernier (voir mots_intacts)."""
    trouves = parasites(onde, sr, mots)
    sortie = onde.copy()
    f = int(FONDU * sr)
    for p in trouves:
        a, b = int(p.debut * sr), int(max(p.fin, p.debut + 0.005) * sr)
        if p.sorte == "clic":
            # Clic : on remplace 3 ms autour par une interpolation douce.
            a, b = max(0, a - int(0.0015 * sr)), min(len(sortie), b + int(0.0015 * sr))
            if 0 < a < b < len(sortie):
                sortie[a:b] = np.linspace(sortie[a - 1], sortie[b], b - a)
            continue
        # Un parasite qui touche le début ou la fin du fichier est effacé jusqu'au bord, sans fondu de retour.
        bord_debut, bord_fin = a - f <= 0, b + f >= len(sortie)
        a, b = max(0, a - f), min(len(sortie), b + f)
        g = np.zeros(b - a)
        if not bord_debut:
            g[: min(f, b - a)] = np.linspace(1, 0, min(f, b - a))
        if not bord_fin:
            g[-min(f, b - a) :] = np.maximum(g[-min(f, b - a) :], np.linspace(0, 1, min(f, b - a)))
        sortie[a:b] *= g
    # Rognage à ce qui sonne encore (la parole et ce qui la touche), avec un peu d'air et des fondus.
    _, sonore, _ = _analyse(sortie, sr)
    zones = _zones(sonore)
    if zones:
        debut = max(0, int((zones[0][0] * PAS - 0.06) * sr))
        fin = min(len(sortie), int((zones[-1][1] * PAS + 0.12) * sr))
        if mots:
            debut = min(debut, max(0, int((mots[0][0] - 0.05) * sr)))
            fin = max(fin, min(len(sortie), int((mots[-1][1] + 0.1) * sr)))
        longueur = len(sortie)
        sortie = sortie[debut:fin].copy()
        # Fondus seulement là où l'on a coupé (le début et la fin d'origine ont déjà les leurs).
        if debut > 0:
            n = int(0.01 * sr)
            sortie[:n] *= np.linspace(0, 1, n)
        if fin < longueur:
            m = int(0.08 * sr)
            sortie[-m:] *= np.linspace(1, 0, m)
        nettoyer_voix.decalage = debut / sr  # type: ignore[attr-defined]
    else:
        nettoyer_voix.decalage = 0.0  # type: ignore[attr-defined]
    return sortie, trouves


def mots_intacts(avant: np.ndarray, apres: np.ndarray, decalage: float, mots: list[tuple[float, float]], sr: int) -> bool:
    """Chaque mot transcrit est-il identique, échantillon pour échantillon, dans l'onde nettoyée ? (Les pauses
    entre les mots, elles, peuvent perdre un souffle.)"""
    d = int(round(decalage * sr))
    for debut, fin in mots:
        a, b = int(debut * sr), int(fin * sr)
        if a - d < 0 or b - d > len(apres) or not np.array_equal(avant[a:b], apres[a - d : b - d]):
            return False
    return True


def mots_normalises(t: str) -> list[str]:
    """Mots comparables à l'oreille : sans accents, et les finales qui se prononcent pareil confondues
    (« inspirez », « inspirer », « inspiré » ; « vide », « vides »)."""
    t = unicodedata.normalize("NFKD", t.lower().replace("’", "'"))
    brut = re.findall(r"[a-z]+", "".join(c for c in t if not unicodedata.combining(c)).replace("'", " "))
    return [re.sub(r"(ez|er|ees|ee|es|e)$", "e", m) if len(m) > 3 else m for m in brut]


def queue_parlee(queue: np.ndarray, sr: int, texte: str, transcrire: Callable[[np.ndarray], str]) -> bool:
    """La queue (ce qui suit le dernier mot transcrit) contient-elle un des deux derniers mots attendus ?"""
    if len(queue) < 0.15 * sr:
        return False
    attendus = [m for m in mots_normalises(texte)[-2:] if len(m) >= 3]
    entendus = mots_normalises(transcrire(queue))
    return any(e[:4] == a[:4] for e in entendus for a in attendus)


def couper_queue(onde: np.ndarray, sr: int, mots: list[tuple[float, float]], texte: str, transcrire: Callable[[np.ndarray], str]) -> tuple[np.ndarray, float]:
    """Efface tout ce qui suit le dernier mot (au-delà de 250 ms), voix comprise : marmonnements, souffles voisés,
    bruits que la synthèse ajoute en fin de phrase. Garde-fou : si la transcription de cette queue y entend un des
    derniers mots attendus, on ne touche à rien. Renvoie l'onde et la durée retirée (s)."""
    if not mots:
        return onde, 0.0
    coupe = int((mots[-1][1] + APRES_DERNIER_MOT) * sr)
    if coupe >= len(onde):
        return onde, 0.0
    queue = onde[coupe:]
    if 20 * np.log10(np.abs(queue).max() + 1e-10) < 20 * np.log10(np.abs(onde).max() + 1e-10) - SEUIL_SOUS_CRETE:
        return onde, 0.0  # rien d'audible après la phrase
    if queue_parlee(queue, sr, texte, transcrire):
        return onde, 0.0
    sortie = onde[:coupe].copy()
    m = min(len(sortie), int(0.08 * sr))
    sortie[-m:] *= np.linspace(1, 0, m)
    return sortie, (len(onde) - coupe) / sr


def _niveaux(onde: np.ndarray, sr: int) -> tuple[np.ndarray, float]:
    """Niveau par pas de 10 ms (dB) et crête (dB)."""
    n = int(0.01 * sr)
    k = len(onde) // n
    db = 20 * np.log10(np.sqrt(np.mean(onde[: k * n].reshape(k, n) ** 2, axis=1)) + 1e-10)
    return db, float(db.max())


def fin_douce(onde: np.ndarray, sr: int, mots: list[tuple[float, float]]) -> np.ndarray:
    """Éteint la phrase 120 ms après son dernier son fort (jamais avant la fin du dernier mot) : les souffles
    faibles qui traînent après la voix disparaissent."""
    if not mots:
        return onde
    db, crete = _niveaux(onde, sr)
    debut_dernier = int(mots[-1][0] / 0.01)
    forts = np.nonzero(db[debut_dernier:] > crete - FORT)[0]
    if not len(forts):
        return onde
    fin = max((debut_dernier + forts[-1] + 1) * 0.01, mots[-1][1] + 0.05) + FIN_DOUCE
    # Un silence de 150 ms après le dernier son fort, puis un son (souffle) : la phrase finit au silence.
    audible = db > crete - SEUIL_SOUS_CRETE
    calme = 0
    for i in range(debut_dernier + forts[-1] + 1, len(db)):
        calme = calme + 1 if not audible[i] else 0
        if calme >= SILENCE_APRES / 0.01:
            if audible[i:].any():
                fin = min(fin, (i - calme + 1) * 0.01 + 0.05)
            break
    coupe = int(fin * sr)
    if coupe >= len(onde):
        return onde
    sortie = onde[:coupe].copy()
    m = min(len(sortie), int(FIN_DOUCE * sr))
    sortie[-m:] *= np.linspace(1, 0, m)
    return sortie


def apres_la_phrase(onde: np.ndarray, sr: int, mots: list[tuple[float, float]]) -> Parasite | None:
    """Vérification de la fin de phrase, sans dépendre du minutage exact des mots : (1) un son qui reprend après
    un silence de 150 ms suivant le dernier mot ; (2) une traîne audible à plus de 200 ms du dernier son fort ;
    (3) un son fort à plus de 500 ms du dernier mot."""
    if not mots:
        return None
    db, crete = _niveaux(onde, sr)
    audible = db > crete - SEUIL_SOUS_CRETE
    fin_mot = min(len(db), int(mots[-1][1] / 0.01))
    # (1) Silence puis reprise.
    calme = 0
    for i in range(fin_mot, len(db)):
        calme = calme + 1 if not audible[i] else 0
        if calme >= SILENCE_APRES / 0.01:
            reprise = np.nonzero(audible[i:])[0]
            if len(reprise):
                j = i + reprise[0]
                return Parasite(j * 0.01, len(db) * 0.01, "son après la phrase", float(crete - db[j:].max()))
            break
    # (2) Traîne après le dernier son fort.
    debut_dernier = int(mots[-1][0] / 0.01)
    forts = np.nonzero(db[debut_dernier:] > crete - FORT)[0]
    if len(forts):
        # Pas avant la fin du dernier mot : sa consonne finale (« -ffle », « -s ») est plus douce que sa voyelle.
        j = max(debut_dernier + forts[-1] + 1 + int(0.2 / 0.01), fin_mot + int(0.1 / 0.01))
        if j < len(db) and audible[j:].any():
            return Parasite(j * 0.01, len(db) * 0.01, "souffle en fin de phrase", float(crete - db[j:].max()))
    # (3) Son fort loin du dernier mot.
    j = int((mots[-1][1] + APRES_VERIFICATION) / 0.01)
    if j < len(db) and (db[j:] > crete - FORT).any():
        return Parasite(j * 0.01, len(db) * 0.01, "son fort après la phrase", float(crete - db[j:].max()))
    return None


# ---------- Sons d'ambiance ----------


def cassures(onde: np.ndarray, sr: int) -> list[float]:
    """Instants des sauts brutaux d'un échantillon au suivant (cassure numérique), sans compter les transitoires
    naturels : le saut doit dépasser 30 fois le saut habituel du voisinage et 0,2 en valeur absolue."""
    d = np.abs(np.diff(onde))
    voisinage = np.convolve(d, np.ones(441) / 441, mode="same")
    i = np.nonzero((d > 30 * (voisinage + 1e-6)) & (d > 0.2))[0]
    return [float(x / sr) for x in i]


def raccord(onde: np.ndarray, sr: int) -> bool:
    """Le raccord d'une boucle (la fin qui reprend au début) casse-t-il l'onde ? On recolle la dernière et la
    première demi-seconde et on y cherche une cassure, comme ailleurs dans le fichier."""
    n = int(0.5 * sr)
    return bool(cassures(np.concatenate([onde[-n:], onde[:n]]), sr))
