// Respirer : techniques de respiration, guidées par une bulle qui grandit et se vide.

import { PRECAUTION, PRECAUTION_RETENTION, TECHNIQUES, consigneSouffle } from "../contenus";
import { modifierReglages, reglages, surReglages } from "../etat-app";
import SOUFFLE from "../souffle.json";
import { direPhrase, dureeVoix, prechargerVoix } from "../voix";
import { $, $$, ecrire, typographie } from "../outils";
import { gardeLecture, preparerSon, tinter } from "../son";
import { monterFond } from "./fond";

const reduit = matchMedia("(prefers-reduced-motion: reduce)");
let dureeMin = 5;
let minuterie: number | null = null;
let fond: ReturnType<typeof monterFond> | null = null;

const choisie = () => $<HTMLInputElement>("#techniques input:checked").value;

// Voix : un seul mot doux par phase, « Inspirez », « Expirez » ou « Bloquez » ; rien s'il ne tient pas dans la phase.
function dire(texte: string, duree: number) {
  if (!reglages.voixSouffle) return;
  const id = consigneSouffle(texte);
  if (id && dureeVoix(id) <= duree + 0.2) void direPhrase(id);
}
function majBoutonVoix() {
  $("#souffle-voix").setAttribute("aria-pressed", String(reglages.voixSouffle));
  $("#souffle-voix use").setAttribute("href", reglages.voixSouffle ? "#i-son" : "#i-son-coupe");
}

function decrire() {
  const t = TECHNIQUES[choisie()];
  $("#phase").textContent = "Prêt";
  ecrire($("#phase-detail"), `${t.nom} · ${dureeMin} min`);
  ecrire($("#souffle-precaution"), t.retention ? PRECAUTION_RETENTION : PRECAUTION);
}

export function arreterSouffle() {
  if (minuterie !== null) clearTimeout(minuterie);
  minuterie = null;
  gardeLecture("respirer", false);
  fond?.arreter();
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
  gardeLecture("respirer", true);
  void fond?.demarrer();
  prechargerVoix(SOUFFLE.map((c) => c.id));
  const etape = () => {
    if (Date.now() >= fin) {
      arreterSouffle();
      tinter(0, reglages.sons);
      $("#phase").textContent = "Terminé";
      return;
    }
    const [texte, duree, plein] = t.phases[i];
    bulle.style.transitionDuration = reduit.matches ? "0s" : `${duree}s`;
    bulle.style.transform = `scale(${0.62 + 0.38 * plein})`;
    $("#phase").textContent = texte;
    dire(texte, duree);
    ecrire($("#phase-detail"), `Cycle ${cycle} · ${duree} s`);
    i = (i + 1) % t.phases.length;
    if (i === 0) cycle += 1;
    minuterie = window.setTimeout(etape, duree * 1000);
    typographie($(".souffle"));
  };
  etape();
}

export function initialiserRespirer() {
  fond = monterFond($<HTMLSelectElement>("#souffle-fond"), "horizon:fond-respirer");
  decrire();
  majBoutonVoix();
  surReglages(majBoutonVoix);
  $("#souffle-voix").addEventListener("click", () => {
    preparerSon();
    modifierReglages((r) => (r.voixSouffle = !r.voixSouffle));
    majBoutonVoix();
  });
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
