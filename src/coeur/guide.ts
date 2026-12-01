// Planificateur du guide de méditation : place les phrases enregistrées dans la durée choisie. Fonction pure.
// Les phrases restent les mêmes quelle que soit la durée : seuls les silences s'allongent. Si toutes les phrases
// prendraient trop de place (séance courte), seules les phrases essentielles sont gardées.

export interface PhraseGuide {
  id: string;
  /** Index de l'étape à laquelle la phrase appartient. */
  etape: number;
  /** Durée de l'enregistrement, en secondes. */
  duree: number;
  /** Poids du silence qui suit la phrase (0 : le plus court possible). */
  pause: number;
  essentielle: boolean;
}

export interface Repere {
  id: string;
  etape: number;
  /** Secondes depuis le début de la séance. */
  debut: number;
  fin: number;
}

/** Calme avant la première phrase, après le tintement d'ouverture (s). */
export const AVANT = 3;
/** Calme après la dernière phrase, avant le tintement de fin (s). */
export const APRES = 5;
/** Silence minimal entre deux phrases (s). */
export const PAUSE_MIN = 1.2;
/** Part maximale de la séance occupée par la parole quand toutes les phrases sont gardées. */
export const PAROLE_MAX = 0.5;

const parole = (phrases: PhraseGuide[]) => phrases.reduce((s, p) => s + p.duree, 0);

/** Les phrases retenues pour une séance de `total` secondes. */
export function phrasesRetenues(phrases: PhraseGuide[], total: number): PhraseGuide[] {
  const besoin = (l: PhraseGuide[]) => AVANT + APRES + parole(l) + Math.max(0, l.length - 1) * PAUSE_MIN;
  if (besoin(phrases) <= total && parole(phrases) <= PAROLE_MAX * total) return phrases;
  return phrases.filter((p) => p.essentielle);
}

export function planifierGuide(phrases: PhraseGuide[], total: number): Repere[] {
  const retenues = phrasesRetenues(phrases, total);
  if (retenues.length === 0) return [];
  const ecarts = retenues.length - 1;
  const libre = total - AVANT - APRES - parole(retenues);
  const poids = retenues.slice(0, -1).map((p) => Math.max(0, p.pause));
  const somme = poids.reduce((s, w) => s + w, 0);
  // Silence de chaque écart : le minimum, plus une part du reste selon son poids. Si la place manque,
  // les écarts se partagent ce qui reste, sans descendre sous 0,4 s.
  const pauses =
    libre >= ecarts * PAUSE_MIN
      ? poids.map((w) => PAUSE_MIN + (libre - ecarts * PAUSE_MIN) * (somme > 0 ? w / somme : 1 / ecarts))
      : poids.map(() => Math.max(0.4, libre / Math.max(1, ecarts)));
  const reperes: Repere[] = [];
  let t = AVANT;
  retenues.forEach((p, i) => {
    reperes.push({ id: p.id, etape: p.etape, debut: t, fin: t + p.duree });
    t += p.duree + (pauses[i] ?? 0);
  });
  return reperes;
}

/** Le dernier repère commencé à l'instant `t` (null avant la première phrase). */
export function repereA(reperes: Repere[], t: number): Repere | null {
  let courant: Repere | null = null;
  for (const r of reperes) if (r.debut <= t) courant = r;
  return courant;
}

/** FNV-1a 32 bits du texte en UTF-8 : relie chaque enregistrement à la version du texte qu'il dit. */
export function empreinte(texte: string): string {
  let h = 0x811c9dc5;
  for (const octet of new TextEncoder().encode(texte)) h = Math.imul(h ^ octet, 0x01000193) >>> 0;
  return h.toString(16).padStart(8, "0");
}
