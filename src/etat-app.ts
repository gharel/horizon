// Réglages partagés par tous les écrans, avec un abonnement aux changements.

import type { Regles } from "./coeur/planificateur";
import { chargerReglages, enregistrerReglages, type Reglages } from "./donnees";

const ecouteurs = new Set<() => void>();

export let reglages: Reglages = chargerReglages();

export function modifierReglages(modifier: (r: Reglages) => void) {
  modifier(reglages);
  enregistrerReglages(reglages);
  ecouteurs.forEach((e) => e());
}

/** Après un import : relit tout depuis le stockage. */
export function relireReglages() {
  reglages = chargerReglages();
  ecouteurs.forEach((e) => e());
}

export function surReglages(ecouteur: () => void) {
  ecouteurs.add(ecouteur);
}

export function regles(): Regles {
  return { rythmes: reglages.rythmes, absenceCommePause: reglages.discretion.absence, strict: reglages.discretion.strict };
}

export const NOMS = { yeux: "Regard au loin", bouger: "Pause active", pause: "Vraie pause" } as const;
export const ICONES = { yeux: "#i-oeil", bouger: "#i-pas", pause: "#i-tasse" } as const;
