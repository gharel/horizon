// Voix d'une posture de séance guidée, fonction pure : le nom puis les trois consignes, à la suite ; « Changez de
// côté » à mi-temps pour une posture qui se fait des deux côtés ; pour la respiration, « Inspirez » et « Expirez »
// en rythme lent une fois les consignes dites. En reprise (après une pause), seules les phrases à venir restent.

import type { Repere } from "./guide";

export interface OptionsVoixPosture {
  /** Identifiant de la posture : ses phrases sont pose-<posture>-0 (nom) à pose-<posture>-3. */
  posture: string;
  /** Durée de la posture (s). */
  duree: number;
  dureeVoix: (id: string) => number;
  deuxCotes: boolean;
  respiration: boolean;
  /** Phrase d'accueil avant la première posture. */
  ouverture: boolean;
  /** Secondes déjà écoulées dans la posture. */
  depuis: number;
}

/** Silence entre deux phrases (s). */
export const BLANC = 0.6;
/** Respiration lente guidée : inspirer 4 s, expirer 6 s. */
export const SOUFFLE = { inspire: 4, expire: 6 } as const;

export function planVoixPosture(o: OptionsVoixPosture): Repere[] {
  const plan: Repere[] = [];
  const dire = (id: string, quand: number) => {
    const fin = quand + o.dureeVoix(id);
    plan.push({ id, etape: 0, debut: quand, fin });
    return fin;
  };
  let t = 0.5;
  if (o.ouverture) t = dire("seance-debut", t) + 1;
  for (let k = 0; k <= 3; k++) t = dire(`pose-${o.posture}-${k}`, t) + BLANC;
  // Le changement de côté, à mi-temps, s'il ne tombe pas pendant les consignes.
  if (o.deuxCotes && o.duree / 2 >= t) dire("seance-cote", o.duree / 2);
  if (o.respiration) {
    const cycle = SOUFFLE.inspire + SOUFFLE.expire;
    for (let c = t + 1; c + cycle <= o.duree; c += cycle) {
      dire("souffle-inspirez", c);
      dire("souffle-expirez", c + SOUFFLE.inspire);
    }
  }
  return plan.filter((r) => r.debut >= o.depuis).map((r) => ({ ...r, debut: r.debut - o.depuis, fin: r.fin - o.depuis }));
}
