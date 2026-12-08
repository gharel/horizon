// Planification des bols tibétains, fonction pure (hasard injecté) : quand frapper ou frotter quel bol.
// Des frappes plus souvent graves ou médium, parfois suivies d'une frappe plus douce ; de temps en temps un bol
// frotté qui chante, jamais deux à la fois (un fondu enchaîné entre deux frottés est permis). Le rythme choisi
// règle tout : l'écart entre deux bols, frottés compris, la part des frottés et, s'il n'y a que des frottés, le
// silence ou le fondu enchaîné entre eux (spec 004).

export type Registre = "grave" | "medium" | "aigu";

export interface BolJouable {
  id: string;
  registre: Registre;
  sorte: "frappe" | "frotte";
  fichiers: string[];
}

export interface Evenement {
  t: number;
  /** Élément joué (bol, note). */
  id: string;
  fichier: string;
  volume: number;
  /** Vitesse de lecture : 1 = hauteur d'origine. */
  hauteur: number;
}

/**
 * Écart entre deux frappes selon le rythme choisi (secondes). Quatre rythmes bien distincts : chacun environ 1,6 fois
 * plus espacé que le suivant ; les extrêmes vont 20 % plus loin que les anciens « calme » (10 à 20 s) et « dense »
 * (3 à 8 s).
 */
export const RYTHMES = { "tres-calme": [12, 24], calme: [8, 16], anime: [5, 10], dense: [2.5, 6.5] } as const;
export type Rythme = keyof typeof RYTHMES;
export const RYTHME_DEFAUT: Rythme = "calme";
/** Instruments mélodiques : la pulsation ralentit ou s'accélère avec le rythme (20 % aux extrêmes). */
export const TEMPOS: Record<Rythme, number> = { "tres-calme": 1.2, calme: 1.07, anime: 0.93, dense: 0.8 };
export const estRythme = (r: unknown): r is Rythme => typeof r === "string" && r in RYTHMES;

export const POIDS_REGISTRES: Record<Registre, number> = { grave: 0.38, medium: 0.4, aigu: 0.22 };
/** Part des bols frottés parmi les bols joués, selon le rythme. */
export const PART_FROTTES: Record<Rythme, number> = { "tres-calme": 0.15, calme: 0.25, anime: 0.3, dense: 0.35 };
export const REPRISE = 0.2;
/** Fondu enchaîné permis entre deux bols frottés (leurs fondus durent 2,5 et 3,5 s). */
export const ENCHAINEMENTS: Record<Rythme, number> = { "tres-calme": 3, calme: 3, anime: 3, dense: 6 };
/** Frottés seuls : écart entre la fin d'un frotté et le début du suivant (négatif : fondu enchaîné). */
export const ECARTS_FROTTES: Record<Rythme, readonly [number, number]> = { "tres-calme": [8, 16], calme: [2, 6], anime: [-3, -3], dense: [-6, -6] };

export interface Etat {
  /** Instant du prochain événement. */
  prochain: number;
  /** Fin du bol frotté en cours. */
  finFrotte: number;
}

const auHasard = <T>(l: T[], alea: () => number) => l[Math.floor(alea() * l.length)];

/**
 * Événements de `etat.prochain` jusqu'à `jusqua`, parmi les bols choisis. `duree(fichier)` donne la durée d'un
 * enregistrement (pour ne jamais superposer deux bols frottés). Renvoie aussi l'état pour la suite.
 */
export function planifierBols(
  bols: BolJouable[],
  choix: Set<string>,
  rythme: Rythme,
  etat: Etat,
  jusqua: number,
  duree: (fichier: string) => number,
  alea: () => number = Math.random,
): { evenements: Evenement[]; etat: Etat } {
  const frappes = bols.filter((b) => b.sorte === "frappe" && choix.has(b.id) && b.fichiers.length);
  const frottes = bols.filter((b) => b.sorte === "frotte" && choix.has(b.id) && b.fichiers.length);
  const evenements: Evenement[] = [];
  let { prochain: t, finFrotte } = etat;
  if (!frappes.length && !frottes.length) return { evenements, etat: { prochain: jusqua, finFrotte } };
  const [ecartMin, ecartMax] = RYTHMES[rythme];
  const ecart = () => ecartMin + alea() * (ecartMax - ecartMin);
  const enchainement = ENCHAINEMENTS[rythme];
  const [silenceMin, silenceMax] = ECARTS_FROTTES[rythme];

  while (t < jusqua) {
    const frotter = frottes.length && (!frappes.length || alea() < PART_FROTTES[rythme]);
    if (frotter) {
      if (t < finFrotte - enchainement) {
        // Un bol frotté chante encore : une frappe s'il y en a, sinon attendre sa fin (avec fondu enchaîné).
        if (!frappes.length) {
          t = finFrotte - enchainement;
          continue;
        }
      } else {
        const b = auHasard(frottes, alea);
        const fichier = auHasard(b.fichiers, alea);
        const hauteur = 0.98 + alea() * 0.04;
        evenements.push({ t, id: b.id, fichier, volume: 0.8 + alea() * 0.2, hauteur });
        finFrotte = t + duree(fichier) / hauteur;
        // Avec des frappes, elles continuent au rythme choisi pendant que le bol chante ; seul, le frotté suivant
        // attend un silence (rythmes calmes) ou entre en fondu enchaîné (rythmes animés).
        t = frappes.length ? t + ecart() : Math.max(finFrotte - enchainement, finFrotte + silenceMin + alea() * (silenceMax - silenceMin));
        continue;
      }
    }
    // Une frappe : d'abord le registre (parmi ceux choisis), puis le bol, puis l'enregistrement.
    const registres = (Object.keys(POIDS_REGISTRES) as Registre[]).filter((r) => frappes.some((b) => b.registre === r));
    const total = registres.reduce((s, r) => s + POIDS_REGISTRES[r], 0);
    let x = alea() * total;
    const registre = registres.find((r) => (x -= POIDS_REGISTRES[r]) < 0) ?? registres[registres.length - 1];
    const b = auHasard(
      frappes.filter((f) => f.registre === registre),
      alea,
    );
    const fichier = auHasard(b.fichiers, alea);
    evenements.push({ t, id: b.id, fichier, volume: 0.7 + alea() * 0.3, hauteur: 0.95 + alea() * 0.09 });
    // Parfois, une seconde frappe plus douce juste après, comme le ferait une main.
    if (alea() < REPRISE) evenements.push({ t: t + 2.5 + alea() * 1.5, id: b.id, fichier, volume: 0.4 + alea() * 0.2, hauteur: 0.95 + alea() * 0.09 });
    t += ecart();
  }
  return { evenements, etat: { prochain: t, finFrotte } };
}
