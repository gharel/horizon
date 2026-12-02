// Cartes de rappel dans la fenêtre d'Horizon : regard au loin (carte non modale), pause active et vraie pause (voile).

import type { Rythme } from "../coeur/planificateur";
import { IDEE_MATIN, IDEES } from "../contenus";
import { peutPasser, peutReporter } from "../coeur/planificateur";
import { NOMS, reglages, regles } from "../etat-app";
import { ecouter, infos, repondre } from "../moteur";
import { $, $$, chrono, duree, ecrire, heure, typographie } from "../outils";
import { preparerSon, tinter } from "../son";

let arret: (() => void) | null = null;
let annulerSon: () => void = () => {};
let ideeCourante = -1;
let enCours: Rythme | null = null;
let clignements = 0;

function cacherTout() {
  arret?.();
  arret = null;
  for (const id of ["#voile", "#carte-yeux", "#carte-pause", "#carte-retour"]) $(id).hidden = true;
  for (const id of ["#carte-yeux", "#carte-pause"]) delete $(id).dataset.fini;
  $("#rappel").hidden = true;
  enCours = null;
}

/** Compte à rebours fondé sur l'horloge, pour rester juste même si la fenêtre est réduite. */
function compter(secondes: number, anneau: HTMLElement, sortie: HTMLElement, fin: () => void) {
  const debut = Date.now();
  const majAffichage = () => {
    const reste = Math.max(0, secondes - (Date.now() - debut) / 1000);
    anneau.style.setProperty("--p", String(reste / secondes));
    sortie.textContent = chrono(reste);
    if (reste <= 0) {
      clearInterval(id);
      fin();
    }
  };
  const id = setInterval(majAffichage, 250);
  majAffichage();
  return () => clearInterval(id);
}

function ideesPossibles(r: Rythme) {
  return IDEES.filter((i) => reglages.activites[i.activite] && (i.activite !== "escaliers" || reglages.equipement.escaliers) && (!i.vraiePause || r === "pause"));
}

function autreIdee(r: Rythme) {
  const idees = ideesPossibles(r);
  if (!idees.length) {
    $("#idee-texte").textContent = "Levez-vous et marchez un peu, où vous voulez.";
    return;
  }
  ideeCourante = (ideeCourante + 1) % idees.length;
  $("#idee-icone").setAttribute("href", idees[ideeCourante].icone);
  ecrire($("#idee-texte"), idees[ideeCourante].texte);
}

function boutons(carte: HTMLElement, r: Rythme) {
  const { etat } = infos();
  $$<HTMLButtonElement>('[data-reponse="reporter"]', carte).forEach((b) => (b.hidden = !peutReporter(etat, r, regles())));
  $$<HTMLButtonElement>('[data-reponse="passer"]', carte).forEach((b) => (b.hidden = !peutPasser(regles())));
}

function afficherYeux() {
  const carte = $("#carte-yeux");
  const d = reglages.rythmes.yeux.duree;
  ecrire($("#yeux-surtitre"), `${NOMS.yeux} · ${duree(d)}`);
  clignements += 1;
  const avecClignement = reglages.programmes.clignement && clignements % 3 === 1;
  ecrire(
    $("#yeux-texte"),
    avecClignement
      ? "Une fenêtre, le fond du couloir : 6 mètres ou plus. Puis 15 clignements : fermer, serrer doucement, ouvrir."
      : "Une fenêtre, le fond du couloir : 6 mètres ou plus. Clignez lentement, en fermant bien les paupières.",
  );
  $("#note-son").hidden = !reglages.sons;
  boutons(carte, "yeux");
  carte.hidden = false;
  annulerSon = tinter(d, reglages.sons);
  // À la fin, rien n'est compté tout seul : la carte invite à valider (seul « C'est fait » compte).
  arret = compter(d, $("#anneau-yeux"), $("#compte-yeux"), () => (carte.dataset.fini = ""));
}

function afficherPause(r: Rythme) {
  const carte = $("#carte-pause");
  const d = reglages.rythmes[r].duree;
  carte.dataset.r = r;
  ecrire($("#pause-surtitre"), `${NOMS[r]} · ${duree(d)}`);
  ecrire($("#t-pause"), r === "pause" ? "Quittez l’écran pour de bon" : "Levez-vous, bougez un peu");
  const matin = r === "pause" && reglages.moments.matin && reglages.equipement.exterieur && new Date().getHours() < 11;
  if (matin) {
    $("#idee-icone").setAttribute("href", IDEE_MATIN.icone);
    ecrire($("#idee-texte"), IDEE_MATIN.texte);
  } else autreIdee(r);
  ecrire($("#pause-note"), "Le compte à rebours continue sans vous. Au retour, touchez « C’est fait » : seule une pause validée est comptée.");
  boutons(carte, r);
  $("#voile").hidden = false;
  carte.hidden = false;
  arret = compter(d, $("#anneau-pause"), $("#compte-pause"), () => {
    tinter(0, reglages.sons);
    carte.dataset.fini = "";
  });
  $<HTMLButtonElement>('[data-reponse="fait"]', carte).focus({ preventScroll: true });
}

function afficherRetour(r: Rythme) {
  const { rythmes } = infos();
  const prochains = (["bouger", "yeux"] as const).map((x) => `${NOMS[x].toLowerCase()} vers ${heure(Date.now() + rythmes[x].reste * 1000)}`);
  ecrire($("#retour-texte"), `${duree(reglages.rythmes[r].duree)} loin de l’écran. Prochaine ${prochains[0]}, ${prochains[1]}.`);
  $("#rappel").hidden = false;
  $("#voile").hidden = false;
  $("#carte-retour").hidden = false;
  $("#retour-ok").focus({ preventScroll: true });
}

export function initialiserRappels() {
  ecouter((e) => {
    if (e.type === "rappel") {
      cacherTout();
      enCours = e.rythme;
      $("#rappel").hidden = false;
      if (e.rythme === "yeux") afficherYeux();
      else afficherPause(e.rythme);
      typographie($("#rappel"));
    } else if (e.type === "fin") {
      const r = enCours ?? e.rythme;
      const avaitVoile = !$("#carte-pause").hidden;
      cacherTout();
      if (e.issue !== "fait" && e.issue !== "absence") annulerSon();
      if (r !== "yeux" && (e.issue === "fait" || e.issue === "absence") && (avaitVoile || e.issue === "absence")) afficherRetour(r);
    }
  });
  $("#rappel").addEventListener("click", (e) => {
    const b = (e.target as Element).closest<HTMLElement>("[data-reponse]");
    if (!b) return;
    preparerSon();
    repondre(b.dataset.reponse as "fait" | "reporter" | "passer");
  });
  $("#autre-idee").addEventListener("click", () => autreIdee(($("#carte-pause").dataset.r as Rythme) ?? "bouger"));
  $("#retour-ok").addEventListener("click", cacherTout);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !$("#carte-retour").hidden) cacherTout();
  });
}
