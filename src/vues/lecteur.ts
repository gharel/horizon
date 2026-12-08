// Mini-lecteur : ce qui joue en fond (sons, instruments), visible depuis tous les écrans. Au-dessus des onglets
// sur téléphone, en bas de la barre latérale sur ordinateur. Pause et reprise, arrêt automatique, tout arrêter.

import { arretPrevu, choixArret, description, dureePerso, ecranDeLAmbiance, estEnPause, joue, mettreEnPause, programmerArret, reprendre, surAmbiance, toutArreterAmbiance } from "../ambiance";
import { cycleArret, tempsRestant } from "../coeur/ambiance";
import { $, duree, ecrire } from "../outils";
import { preparerSon } from "../son";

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
  const titre = $("#mini-titre");
  const texte = description();
  if (titre.dataset.texte !== texte) {
    titre.dataset.texte = texte;
    ecrire(titre, texte);
  }
  $<HTMLAnchorElement>("#mini-texte").href = `#${ecranDeLAmbiance()}`;
  const prevu = arretPrevu();
  let detail = pause ? "En pause" : "En cours";
  if (prevu) {
    const reste = tempsRestant((prevu.fin - Date.now()) / 1000);
    detail = prevu.endormir ? `Endormissement, ${reste}` : `Arrêt dans ${reste}`;
    minuterie = window.setTimeout(maj, 1000 - (Date.now() % 1000) + 20);
  }
  const d = $("#mini-detail");
  if (d.textContent !== detail) ecrire(d, detail);
  const b = $("#mini-pause");
  $("use", b).setAttribute("href", pause ? "#i-lecture" : "#i-pause");
  b.setAttribute("aria-label", pause ? "Reprendre" : "Mettre en pause");
  b.setAttribute("title", pause ? "Reprendre" : "Mettre en pause");
  const m = choixArret().minutes;
  const libelle = m ? `Arrêt automatique : ${duree(m * 60)}. Changer` : "Arrêt automatique : sans fin. Changer";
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
    // Le bouton passe d'une durée à la suivante, durée personnalisée comprise.
    const m = choixArret().minutes;
    const cycle = cycleArret(dureePerso());
    programmerArret(cycle[(cycle.indexOf(m) + 1) % cycle.length]);
  });
  $("#mini-arreter").addEventListener("click", () => toutArreterAmbiance());
  surAmbiance(maj);
  maj();
}
