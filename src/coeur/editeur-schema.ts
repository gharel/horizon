// Code commun des éditeurs de schémas d’Acro, de Braise et de Fonte (perso/docs/editeurs-schemas-ux.md, point 12) :
// historique des gestes, passage de l’écran au dessin, toucher de 22 px d’écran, point le plus proche, décalage du doigt
// (le point ne saute pas sous le doigt) et butées annoncées une fois par geste.
// Fichier maître : perso/socle/editeur-schema.ts. Chaque appli en garde une copie identique, sans la modifier : toute
// évolution se fait ici puis se recopie dans les trois dépôts (vérifier avec cmp). Aucune dépendance, aucun framework.

export type Point = [number, number];
/** Point reçu en entrée : un tableau en lecture seule convient aussi. */
export type PointLu = readonly [number, number];

/** Rayon du toucher, en pixels d’écran, quelle que soit la taille du dessin (cible de 44 px au doigt). */
export const TOUCHER_PX = 22;
/** Nombre de gestes gardés pour « Défaire ». */
export const HISTORIQUE_MAX = 50;

// --- Historique : Défaire et Refaire -----------------------------------------------------------------------------------

export interface Historique<T> {
  passe: T[];
  present: T;
  futur: T[];
}

export function historique<T>(present: T, passe: T[] = []): Historique<T> {
  return { passe, present, futur: [] };
}

/** Un geste terminé : l’état d’avant rejoint le passé (50 au plus), le futur s’efface. */
export function validerGeste<T>(h: Historique<T>, avant: T, apres: T): Historique<T> {
  return { passe: [...h.passe.slice(-(HISTORIQUE_MAX - 1)), avant], present: apres, futur: [] };
}

/** Pendant un geste : l’état change sans toucher à l’historique. */
export function poserEtat<T>(h: Historique<T>, present: T): Historique<T> {
  return { ...h, present };
}

export function defaireGeste<T>(h: Historique<T>): Historique<T> {
  if (!h.passe.length) return h;
  return { passe: h.passe.slice(0, -1), present: h.passe[h.passe.length - 1] as T, futur: [h.present, ...h.futur] };
}

export function refaireGeste<T>(h: Historique<T>): Historique<T> {
  if (!h.futur.length) return h;
  return { passe: [...h.passe, h.present], present: h.futur[0] as T, futur: h.futur.slice(1) };
}

// --- Écran et dessin ---------------------------------------------------------------------------------------------------

export const ecart = (p: PointLu, q: PointLu): number => Math.hypot(p[0] - q[0], p[1] - q[1]);

/** Position du pointeur dans le repère du dessin ; null si le dessin n’est pas affiché. */
export function versDessin(svg: SVGGraphicsElement | null | undefined, clientX: number, clientY: number): Point | null {
  const m = svg?.getScreenCTM();
  if (!m) return null;
  const q = new DOMPoint(clientX, clientY).matrixTransform(m.inverse());
  return [q.x, q.y];
}

/** Pixels d’écran par unité du dessin (1 si le dessin n’est pas affiché). */
export function pixelsParUnite(svg: SVGGraphicsElement | null | undefined): number {
  const m = svg?.getScreenCTM();
  return m ? Math.hypot(m.a, m.b) || 1 : 1;
}

/** Tolérance du toucher en unités du dessin : n pixels d’écran, 22 par défaut. */
export function toleranceDessin(svg: SVGGraphicsElement | null | undefined, px: number = TOUCHER_PX): number {
  return px / pixelsParUnite(svg);
}

// --- Choisir sous le doigt ---------------------------------------------------------------------------------------------

export interface Trouve<K> {
  cle: K;
  point: Point;
  distance: number;
}

/**
 * Le point le plus proche du doigt, dans la tolérance. À égalité, le premier de la liste gagne : l’ordre des candidats
 * dit la priorité (le côté proche avant l’éloigné, la poignée avant l’articulation).
 */
export function plusProche<K>(candidats: Iterable<readonly [K, PointLu]>, ici: PointLu, tolerance: number): Trouve<K> | null {
  let mieux: Trouve<K> | null = null;
  for (const [cle, point] of candidats) {
    const distance = ecart(point, ici);
    if (distance <= tolerance && (!mieux || distance < mieux.distance)) mieux = { cle, point: [point[0], point[1]], distance };
  }
  return mieux;
}

// --- Glisser sans saut ---------------------------------------------------------------------------------------------------

/** Écart entre le point saisi et le doigt au moment de l’appui. */
export const decalage = (point: PointLu, ici: PointLu): Point => [point[0] - ici[0], point[1] - ici[1]];

/** Où va le point pendant le geste : sous le doigt, à l’écart près de l’appui. */
export const vise = (ici: PointLu, d: PointLu): Point => [ici[0] + d[0], ici[1] + d[1]];

// --- Butées --------------------------------------------------------------------------------------------------------------

/** Texte de la ligne d’état et de l’annonce : « Amplitude atteinte : genou proche (−5°) » (vrai signe moins). */
export const texteButee = (nom: string, angle: number): string => `Amplitude atteinte : ${nom} (${String(Math.round(angle)).replace('-', '−')}°)`;

/**
 * Une butée s’annonce aux lecteurs d’écran une fois par jointure et par geste : signaler() dit s’il faut l’annoncer,
 * oublier() repart de zéro (nouvel appui, doigt levé).
 */
export function suiviButees(): { signaler: (cle: string) => boolean; oublier: () => void } {
  let derniere: string | null = null;
  return {
    signaler(cle) {
      const nouvelle = derniere !== cle;
      derniere = cle;
      return nouvelle;
    },
    oublier() {
      derniere = null;
    },
  };
}
