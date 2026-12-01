// Planification d'un instrument mélodique (handpan, kalimba), fonction pure (hasard injecté) : de courtes phrases
// sur les notes choisies, sur une pulsation, en allant le plus souvent d'une note à sa voisine, séparées par des
// silences dont la longueur suit le rythme choisi. Les notes ne sont jamais désaccordées.

import { TEMPOS, type Evenement, type Rythme } from "./bols";

export interface NoteJouable {
  id: string;
  /** Hauteur de la note (Hz) : sert à ranger les notes de la plus grave à la plus aiguë. */
  hz: number;
  fichiers: string[];
}

export interface Jeu {
  /** Nombre de notes d'une phrase (bornes comprises). */
  phrase: readonly [number, number];
  /** Pulsation de base (s), multipliée par le tempo du rythme choisi (`TEMPOS`, de 1,2 à 0,8) : deux notes d'une
   * phrase sont séparées d'une, deux ou trois pulsations. */
  pulsation: number;
  /** Silence ajouté après une phrase, selon le rythme (s). */
  silences: Record<Rythme, readonly [number, number]>;
}

export interface EtatNotes {
  prochain: number;
  /** Dernière note jouée : la phrase suivante repart de là. */
  derniere: string | null;
}

/** Écart entre deux notes d'une phrase, en pulsations : le plus souvent une. */
export const MULTIPLES = [1, 1, 1, 2, 2, 3];
/** Saut d'une note à la suivante, en rangs parmi les notes choisies : le plus souvent la voisine. */
export const SAUTS = [-2, -1, -1, -1, 1, 1, 1, 2];

const auHasard = <T>(l: readonly T[], alea: () => number) => l[Math.floor(alea() * l.length)];
const entre = ([a, b]: readonly [number, number], alea: () => number) => a + alea() * (b - a);

/** Événements de `etat.prochain` jusqu'à `jusqua` (une phrase commencée va jusqu'au bout), et l'état pour la suite. */
export function planifierNotes(
  notes: NoteJouable[],
  choix: Set<string>,
  rythme: Rythme,
  jeu: Jeu,
  etat: EtatNotes,
  jusqua: number,
  alea: () => number = Math.random,
): { evenements: Evenement[]; etat: EtatNotes } {
  const gamme = notes.filter((n) => choix.has(n.id) && n.fichiers.length).sort((a, b) => a.hz - b.hz);
  const evenements: Evenement[] = [];
  if (!gamme.length) return { evenements, etat: { prochain: jusqua, derniere: etat.derniere } };
  let t = etat.prochain;
  const pulsation = jeu.pulsation * TEMPOS[rythme];
  let i = gamme.findIndex((n) => n.id === etat.derniere);
  if (i < 0) i = Math.floor(alea() * gamme.length);

  while (t < jusqua) {
    const [min, max] = jeu.phrase;
    const longueur = min + Math.floor(alea() * (max - min + 1));
    for (let k = 0; k < longueur; k++) {
      if (k > 0) {
        t += pulsation * auHasard(MULTIPLES, alea);
        if (gamme.length > 1) {
          const saut = auHasard(SAUTS, alea);
          // Au bord de la gamme, on repart dans l'autre sens.
          i = i + saut >= 0 && i + saut < gamme.length ? i + saut : i - saut;
          i = Math.min(gamme.length - 1, Math.max(0, i));
        }
      }
      const n = gamme[i];
      // La première note de la phrase est un peu plus appuyée.
      evenements.push({ t, id: n.id, fichier: auHasard(n.fichiers, alea), volume: k === 0 ? 0.85 + alea() * 0.15 : 0.55 + alea() * 0.3, hauteur: 1 });
    }
    t += pulsation + entre(jeu.silences[rythme], alea);
  }
  return { evenements, etat: { prochain: t, derniere: gamme[i].id } };
}
