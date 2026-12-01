// Raccourcis clavier (ordinateur) : 1 à 9 pour les écrans, Espace pour l'action principale de l'écran affiché,
// M pour mettre en pause ou reprendre l'ambiance, ? pour l'aide. Rien dans un champ de saisie. Logique pure :
// actionClavier (src/coeur/ambiance.ts).

import { estEnPause, joue, mettreEnPause, reprendre } from "../ambiance";
import { actionClavier } from "../coeur/ambiance";
import { $ } from "../outils";
import { preparerSon } from "../son";

/** Bouton de l'action principale de chaque écran. */
const PRINCIPAL: Record<string, string> = {
  respirer: "#souffle-lancer",
  mediter: "#med-lancer",
  seance: "#seance-pause",
  instruments: ".panneau-instrument:not([hidden]) .instrument-lancer",
};

function basculerAmbiance() {
  preparerSon();
  if (estEnPause()) void reprendre();
  else if (joue()) mettreEnPause();
}

function ouvrirAide() {
  const d = $<HTMLDialogElement>("#aide-clavier");
  if (!d.open) d.showModal();
}

export function initialiserClavier() {
  $("#ouvrir-clavier").addEventListener("click", ouvrirAide);
  addEventListener("keydown", (e) => {
    if (e.defaultPrevented || e.repeat || document.querySelector("dialog[open]")) return;
    const cible = e.target as HTMLElement;
    const a = actionClavier(e.key, {
      saisie: !!cible.closest?.("input, textarea, select, [contenteditable]"),
      modificateur: e.ctrlKey || e.altKey || e.metaKey,
      surBouton: !!cible.closest?.("button, a, summary, label, [role='button']"),
    });
    if (!a) return;
    const vue = document.querySelector<HTMLElement>(".vue:not([hidden])")?.dataset.vue ?? "";
    if (a.type === "ecran") location.hash = `#${a.vue}`;
    else if (a.type === "aide") ouvrirAide();
    else if (a.type === "ambiance") basculerAmbiance();
    else if (a.type === "principal") {
      if (vue === "sons") basculerAmbiance();
      else if (PRINCIPAL[vue]) {
        preparerSon();
        document.querySelector<HTMLButtonElement>(PRINCIPAL[vue])?.click();
      } else return;
    }
    e.preventDefault();
  });
}
