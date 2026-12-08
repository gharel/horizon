// Spatialisation des sons d'ambiance, partie pure : positions autour de l'auditeur, placement au hasard et
// trajectoires fluides. Repère de l'API audio : auditeur à l'origine, regard vers -z, x à droite, y en haut.

/** Position vue de dessus : azimut en degrés (0 devant, 90 à droite, 180 derrière), distance en mètres. */
export interface Place {
  az: number;
  d: number;
}

/** Distances « libres » (en mètres) : places retenues, trajectoires et placement au hasard sont calculés ici. */
export const DISTANCE: [number, number] = [0.6, 4];

/** Contrainte de distance au casque (spec 004) : libre, ou ramenée dans une plage plus proche ou plus lointaine. */
export type Distance = "libre" | "proche" | "intermediaire" | "eloigne";
export const PLAGES: Record<Distance, [number, number]> = { libre: DISTANCE, proche: [0.6, 1.2], intermediaire: [1.2, 2.5], eloigne: [2.5, 5] };
export const estDistance = (v: unknown): v is Distance => typeof v === "string" && v in PLAGES;
/** Distances possibles, toutes plages confondues. */
export const PORTEE: [number, number] = [0.6, 5];

const borne = (v: number, [min, max]: [number, number]) => Math.min(max, Math.max(min, v));
const rad = (deg: number) => (deg * Math.PI) / 180;

/** Ramène un angle dans [0, 360[. */
export const normaliser = (az: number) => ((az % 360) + 360) % 360;

export function versXYZ(p: Place, y = 0): [number, number, number] {
  const d = borne(p.d, PORTEE);
  return [d * Math.sin(rad(p.az)), y, -d * Math.cos(rad(p.az))];
}

export function depuisXYZ(x: number, z: number): Place {
  return { az: normaliser((Math.atan2(x, -z) * 180) / Math.PI), d: borne(Math.hypot(x, z), DISTANCE) };
}

/** Nombre pseudo-aléatoire stable dans [0, 1[ tiré d'un texte et d'un rang. */
export function graine(texte: string, rang: number): number {
  let h = 2166136261;
  for (const c of `${texte}:${rang}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 3266489917) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/**
 * Trajectoire d'un son en mouvement, à l'instant t (secondes) : il tourne lentement autour de l'auditeur
 * (un tour en 36 à 90 s, dans un sens ou l'autre) en ondulant, et s'approche ou s'éloigne doucement.
 * Le tirage change toute la trajectoire (bouton « Aléatoire »).
 */
export function trajet(id: string, tirage: number, t: number): Place {
  const r = (k: number) => graine(`${id}/${tirage}`, k);
  const sens = r(1) < 0.5 ? -1 : 1;
  const vitesse = 4 + 6 * r(2);
  const az = 360 * r(3) + sens * vitesse * t + (15 + 25 * r(4)) * Math.sin((2 * Math.PI * t) / (20 + 25 * r(5)) + 2 * Math.PI * r(6));
  const d = 1.2 + 1.6 * r(7) + (0.4 + 0.7 * r(8)) * Math.sin((2 * Math.PI * t) / (25 + 30 * r(9)) + 2 * Math.PI * r(10));
  return { az: normaliser(az), d: borne(d, DISTANCE) };
}

/** Place les sons au hasard, bien répartis tout autour (écart de plus de 360/n - 40 degrés entre voisins). */
export function placementAleatoire(ids: string[], alea: () => number = Math.random): Record<string, Place> {
  const n = ids.length;
  const depart = 360 * alea();
  const ordre = [...ids].sort(() => alea() - 0.5);
  return Object.fromEntries(
    ordre.map((id, i) => [id, { az: normaliser(depart + (360 * i) / n + (alea() - 0.5) * Math.min(40, 360 / n / 3)), d: 1 + 2.5 * alea() }]),
  );
}

/**
 * Place réelle d'un élément sous une contrainte de distance : la distance libre (0,6 à 4 m) est ramenée dans la
 * plage en gardant les proportions (le plus proche reste le plus proche). Libre : rien ne change.
 */
export function versPlage(p: Place, distance: Distance): Place {
  if (distance === "libre") return { az: p.az, d: borne(p.d, DISTANCE) };
  const [min, max] = PLAGES[distance];
  const u = (borne(p.d, DISTANCE) - DISTANCE[0]) / (DISTANCE[1] - DISTANCE[0]);
  return { az: p.az, d: min + u * (max - min) };
}

/** Inverse de `versPlage` : la place réelle (glissée sur la scène) ramenée en distance libre, pour être retenue. */
export function depuisPlage(p: Place, distance: Distance): Place {
  const [min, max] = PLAGES[distance];
  const u = (borne(p.d, [min, max]) - min) / (max - min);
  return { az: p.az, d: DISTANCE[0] + u * (DISTANCE[1] - DISTANCE[0]) };
}

