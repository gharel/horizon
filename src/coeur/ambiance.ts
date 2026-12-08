// Ambiance (sons et instruments), fonctions pures : courbe de l'endormissement, mélanges enregistrés, choix des
// étirements de la pause guidée et raccourcis clavier.

/**
 * Courbe de volume de l'endormissement, de 1 à 0 en `n` points : le volume reste presque entier au début, descend
 * ensuite en douceur (demi-cosinus) jusqu'à un murmure (12 %), puis s'éteint sur les derniers 5 %.
 */
export function courbeEndormissement(n: number): Float32Array {
  const c = new Float32Array(Math.max(2, n));
  const m = c.length - 1;
  for (let i = 0; i <= m; i++) {
    const x = i / m;
    if (x < 0.15) c[i] = 1;
    else if (x < 0.95) c[i] = 0.12 + 0.88 * 0.5 * (1 + Math.cos((Math.PI * (x - 0.15)) / 0.8));
    else c[i] = 0.12 * (1 - (x - 0.95) / 0.05);
  }
  c[m] = 0;
  return c;
}

// ---------- Mélanges ----------

export interface Melange {
  id: string;
  nom: string;
  /** Sons et leur volume (0 à 1). */
  sons: Record<string, number>;
  /** Instruments lancés avec le mélange (« bols », « handpan », « kalimba »). */
  instruments: string[];
}

/** Lit des mélanges enregistrés : ce qui est mal formé ou inconnu est écarté, sans erreur. */
export function lireMelanges(valeur: unknown, sons: Set<string>, instruments: Set<string>): Melange[] {
  if (!Array.isArray(valeur)) return [];
  const sortie: Melange[] = [];
  for (const m of valeur) {
    if (!m || typeof m !== "object") continue;
    const { id, nom, sons: s, instruments: ins } = m as Record<string, unknown>;
    if (typeof id !== "string" || typeof nom !== "string" || !nom.trim()) continue;
    const volumes = Object.fromEntries(
      Object.entries(s && typeof s === "object" ? (s as Record<string, unknown>) : {})
        .filter(([k, v]) => sons.has(k) && typeof v === "number" && v >= 0 && v <= 1)
        .map(([k, v]) => [k, v as number]),
    );
    const liste = Array.isArray(ins) ? ins.filter((x): x is string => typeof x === "string" && instruments.has(x)) : [];
    if (!Object.keys(volumes).length && !liste.length) continue;
    sortie.push({ id, nom: nom.trim().slice(0, 40), sons: volumes, instruments: [...new Set(liste)] });
  }
  return sortie;
}

/** Un nom libre : « Mon mélange », puis « Mon mélange 2 », « Mon mélange 3 »… */
export function nomLibre(existants: string[], base = "Mon mélange"): string {
  const pris = new Set(existants.map((n) => n.trim().toLowerCase()));
  if (!pris.has(base.toLowerCase())) return base;
  let i = 2;
  while (pris.has(`${base} ${i}`.toLowerCase())) i++;
  return `${base} ${i}`;
}

// ---------- Pause guidée ----------

/** Deux étirements différents, qui changent chaque jour (même jour, même choix). */
export function etirementsDuJour(jour: number, liste: string[]): [string, string] {
  const n = liste.length;
  const a = ((jour % n) + n) % n;
  // Le second suit à un pas qui varie aussi, sans jamais retomber sur le premier.
  const pas = 1 + (Math.floor(jour / n) % (n - 1));
  return [liste[a], liste[(a + pas) % n]];
}

// ---------- Raccourcis clavier ----------

/** Écrans dans l'ordre de la barre latérale : la touche 1 ouvre le premier. */
export const ECRANS_CLAVIER = ["aujourdhui", "exercices", "respirer", "mediter", "sons", "instruments", "bilan", "poste", "reglages"] as const;

export type ActionClavier = { type: "ecran"; vue: string } | { type: "principal" } | { type: "ambiance" } | { type: "aide" } | null;

/** Que faire d'une touche ? Rien dans un champ de saisie, ni avec Ctrl, Alt ou Méta. */
export function actionClavier(touche: string, contexte: { saisie: boolean; modificateur: boolean; surBouton: boolean }): ActionClavier {
  if (contexte.saisie || contexte.modificateur) return null;
  if (/^[1-9]$/.test(touche)) return { type: "ecran", vue: ECRANS_CLAVIER[Number(touche) - 1] };
  // Espace sur un bouton ou un lien : le navigateur l'active déjà.
  if (touche === " " && !contexte.surBouton) return { type: "principal" };
  if (touche === "m" || touche === "M") return { type: "ambiance" };
  if (touche === "?") return { type: "aide" };
  return null;
}

/** Temps restant de l'arrêt automatique, à la seconde : 0:42, 23:41, 1:02:05. */
export function tempsRestant(secondes: number): string {
  const s = Math.max(0, Math.ceil(secondes));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${m}:${ss}`;
}

/** Durée personnalisée de l'arrêt automatique. */
export const DUREE_PERSO: [number, number] = [5, 480];

/** Minutes saisies pour l'arrêt automatique (nombre entier, ramené entre 5 min et 8 h) ; null si illisible. */
export function minutesSaisies(texte: string): number | null {
  const n = Math.round(Number(texte.trim().replace(",", ".")));
  if (!texte.trim() || !Number.isFinite(n) || n <= 0) return null;
  return Math.min(DUREE_PERSO[1], Math.max(DUREE_PERSO[0], n));
}

/** Durées proposées à la suite (bouton du mini-lecteur) : sans fin, 15, 30, 60 min et la durée personnalisée. */
export function cycleArret(perso: number | null): number[] {
  return [...new Set([0, 15, 30, 60, ...(perso ? [perso] : [])])].sort((a, b) => a - b);
}

