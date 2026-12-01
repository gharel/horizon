// Un point sur les onglets Sons et Instruments (et Détente sur téléphone) tant que quelque chose y joue.

import { $$ } from "../outils";

const enLecture = new Map<string, boolean>();

function marquer(selecteur: string, oui: boolean) {
  $$<HTMLElement>(selecteur).forEach((a) => (oui ? (a.dataset.joue = "") : delete a.dataset.joue));
}

export function signalerLecture(vue: "sons" | "instruments", oui: boolean) {
  enLecture.set(vue, oui);
  marquer(`.onglets a[data-vue="${vue}"]`, oui);
  marquer('.onglets a[data-vue="detente"]', [...enLecture.values()].some(Boolean));
}
