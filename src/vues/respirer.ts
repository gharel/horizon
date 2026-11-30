// Respirer : techniques de respiration et courtes pauses de pleine conscience, guidées par une bulle.

import { PRECAUTION, PRECAUTION_CONSCIENCE, PRECAUTION_RETENTION, TECHNIQUES } from "../contenus";
import { reglages } from "../etat-app";
import { $, $$, ecrire, typographie } from "../outils";
import { preparerSon, tinter } from "../son";

const reduit = matchMedia("(prefers-reduced-motion: reduce)");
let dureeMin = 5;
let minuterie: number | null = null;

const choisie = () => $<HTMLInputElement>("#techniques input:checked").value;

function decrire() {
  const t = TECHNIQUES[choisie()];
  $("#phase").textContent = "Prêt";
  ecrire($("#phase-detail"), `${t.nom} · ${dureeMin} min`);
  ecrire($("#souffle-precaution"), t.guide ? PRECAUTION_CONSCIENCE : t.retention ? PRECAUTION_RETENTION : PRECAUTION);
}

export function arreterSouffle() {
  if (minuterie !== null) clearTimeout(minuterie);
  minuterie = null;
  const bulle = $("#bulle-fond");
  bulle.style.transitionDuration = "1.2s";
  bulle.style.transform = "scale(0.62)";
  $("#souffle-lancer").innerHTML = `<svg class="i" aria-hidden="true"><use href="#i-lecture" /></svg>Commencer`;
  decrire();
}

function lancer() {
  const t = TECHNIQUES[choisie()];
  const fin = Date.now() + dureeMin * 60_000;
  const bulle = $("#bulle-fond");
  let i = 0;
  let cycle = 1;
  $("#souffle-lancer").innerHTML = `<svg class="i" aria-hidden="true"><use href="#i-pause" /></svg>Arrêter`;
  const etape = () => {
    if (Date.now() >= fin) {
      arreterSouffle();
      tinter(0, reglages.sons);
      $("#phase").textContent = "Terminé";
      return;
    }
    if (t.phases) {
      const [texte, duree, plein] = t.phases[i];
      bulle.style.transitionDuration = reduit.matches ? "0s" : `${duree}s`;
      bulle.style.transform = `scale(${0.62 + 0.38 * plein})`;
      $("#phase").textContent = texte;
      ecrire($("#phase-detail"), `Cycle ${cycle} · ${duree} s`);
      i = (i + 1) % t.phases.length;
      if (i === 0) cycle += 1;
      minuterie = window.setTimeout(etape, duree * 1000);
    } else if (t.guide) {
      const [titre, texte] = t.guide[i % t.guide.length];
      bulle.style.transitionDuration = "3s";
      bulle.style.transform = "scale(0.82)";
      $("#phase").textContent = titre;
      ecrire($("#phase-detail"), texte);
      i += 1;
      minuterie = window.setTimeout(etape, (dureeMin * 60_000) / t.guide.length);
    }
    typographie($(".souffle"));
  };
  etape();
}

export function initialiserRespirer() {
  decrire();
  $("#souffle-lancer").addEventListener("click", () => {
    preparerSon();
    if (minuterie !== null) arreterSouffle();
    else lancer();
  });
  $("#techniques").addEventListener("change", arreterSouffle);
  $$<HTMLButtonElement>("[data-duree]").forEach((b) =>
    b.addEventListener("click", () => {
      dureeMin = Number(b.dataset.duree);
      arreterSouffle();
    }),
  );
}
