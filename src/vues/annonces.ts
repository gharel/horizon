// Annonce courte en bas de l'écran (lue par les lecteurs d'écran).

import { $, ecrire } from "../outils";

let minuterie: number | undefined;

export function annoncer(texte: string) {
  const toast = $("#toast");
  ecrire(toast, texte);
  toast.hidden = false;
  clearTimeout(minuterie);
  minuterie = window.setTimeout(() => (toast.hidden = true), 3600);
}
