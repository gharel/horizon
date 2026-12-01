// Mini-lecteur : ce qui joue en fond (sons, instruments), visible depuis tous les écrans. Au-dessus des onglets
// sur téléphone, en bas de la barre latérale sur ordinateur. Pause et reprise, arrêt automatique, tout arrêter.

import { arretPrevu, choixArret, description, ecranDeLAmbiance, estEnPause, joue, mettreEnPause, programmerArret, reprendre, surAmbiance, toutArreterAmbiance } from "../ambiance";
import { $, ecrire } from "../outils";
import { preparerSon } from "../son";

/** Le bouton d'arrêt automatique passe de l'un à l'autre. */
const CYCLE = [0, 15, 30, 60];
let minuterie: number | null = null;

function maj() {
  const bloc = $("#mini-lecteur");
  const pause = estEnPause();
  const visible = joue() || pause;
  bloc.hidden = !visible;
  document.body.classList.toggle("avec-lecteur", visible);
  if (minuterie !== null) clearTimeout(minuterie);
  minuterie = null;
  if (!visible) return;
  ecrire($("#mini-titre"), description());
  $<HTMLAnchorElement>("#mini-texte").href = `#${ecranDeLAmbiance()}`;
  const prevu = arretPrevu();
  let detail = pause ? "En pause" : "En cours";
  if (prevu) {
    const reste = Math.max(1, Math.ceil((prevu.fin - Date.now()) / 60_000));
    detail = prevu.endormir ? `Endormissement, ${reste} min` : `Arrêt dans ${reste} min`;
    minuterie = window.setTimeout(maj, 15_000);
  }
  ecrire($("#mini-detail"), detail);
  const b = $("#mini-pause");
  $("use", b).setAttribute("href", pause ? "#i-lecture" : "#i-pause");
  b.setAttribute("aria-label", pause ? "Reprendre" : "Mettre en pause");
  b.setAttribute("title", pause ? "Reprendre" : "Mettre en pause");
  const m = choixArret().minutes;
  const libelle = m ? `Arrêt automatique : ${m === 60 ? "1 h" : `${m} min`}. Changer` : "Arrêt automatique : sans fin. Changer";
  const minu = $("#mini-minuterie");
  minu.setAttribute("aria-label", libelle);
  minu.setAttribute("title", libelle);
  minu.dataset.actif = String(m > 0);
  $<HTMLButtonElement>("#mini-minuterie").disabled = pause;
}

export function initialiserLecteur() {
  $("#mini-pause").addEventListener("click", () => {
    preparerSon();
    if (estEnPause()) void reprendre();
    else mettreEnPause();
  });
  $("#mini-minuterie").addEventListener("click", () => {
    const m = choixArret().minutes;
    programmerArret(CYCLE[(CYCLE.indexOf(m) + 1) % CYCLE.length]);
  });
  $("#mini-arreter").addEventListener("click", () => toutArreterAmbiance());
  surAmbiance(maj);
  maj();
}
