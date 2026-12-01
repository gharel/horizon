// Méditer : courtes pauses de pleine conscience, guidées étape par étape. Un tintement doux marque chaque
// nouvelle étape, pour qui garde les yeux fermés, puis la fin.

import { PRATIQUES, PRECAUTION_CONSCIENCE } from "../contenus";
import { reglages } from "../etat-app";
import { $, $$, ecrire } from "../outils";
import { preparerSon, tinter } from "../son";

let dureeMin = 3;
let minuterie: number | null = null;

const choisie = () => PRATIQUES[$<HTMLInputElement>("#pratiques input:checked").value];

function marquerEtape(courante: number) {
  $$<HTMLElement>("#med-etapes li").forEach((li, i) => {
    li.dataset.etat = i < courante ? "faite" : i === courante ? "en-cours" : "";
    if (i === courante) li.setAttribute("aria-current", "step");
    else li.removeAttribute("aria-current");
  });
}

function decrire() {
  const p = choisie();
  const liste = $("#med-etapes");
  liste.replaceChildren(
    ...p.etapes.map(([titre]) => {
      const li = document.createElement("li");
      ecrire(li, titre);
      return li;
    }),
  );
  marquerEtape(-1);
  $("#med-etape").textContent = "Prêt";
  ecrire($("#med-consigne"), `${p.nom} · ${dureeMin} min`);
}

export function arreterMeditation() {
  if (minuterie !== null) clearTimeout(minuterie);
  minuterie = null;
  delete $("#med-halo").dataset.enCours;
  $("#med-lancer").innerHTML = `<svg class="i" aria-hidden="true"><use href="#i-lecture" /></svg>Commencer`;
  decrire();
}

function lancer() {
  const p = choisie();
  const debut = Date.now();
  const total = dureeMin * 60_000;
  const parEtape = total / p.etapes.length;
  $("#med-halo").dataset.enCours = "";
  $("#med-lancer").innerHTML = `<svg class="i" aria-hidden="true"><use href="#i-pause" /></svg>Arrêter`;
  // L'étape est déduite du temps écoulé : un minuteur ralenti en arrière-plan ne décale pas la suite.
  const suivre = (precedente: number) => {
    const ecoule = Date.now() - debut;
    if (ecoule >= total) {
      arreterMeditation();
      marquerEtape(p.etapes.length);
      tinter(0, reglages.sons);
      $("#med-etape").textContent = "Terminé";
      ecrire($("#med-consigne"), "Revenez doucement à la pièce, à votre rythme.");
      return;
    }
    const i = Math.min(p.etapes.length - 1, Math.floor(ecoule / parEtape));
    if (i !== precedente) {
      const [titre, consigne] = p.etapes[i];
      marquerEtape(i);
      ecrire($("#med-etape"), titre);
      ecrire($("#med-consigne"), consigne);
      if (precedente >= 0) tinter(0, reglages.sons);
    }
    minuterie = window.setTimeout(() => suivre(i), Math.min(1000, (i + 1) * parEtape - ecoule));
  };
  suivre(-1);
}

export function initialiserMediter() {
  decrire();
  ecrire($("#med-precaution"), PRECAUTION_CONSCIENCE);
  $("#med-lancer").addEventListener("click", () => {
    preparerSon();
    if (minuterie !== null) arreterMeditation();
    else lancer();
  });
  $("#pratiques").addEventListener("change", arreterMeditation);
  $$<HTMLButtonElement>("[data-med-duree]").forEach((b) =>
    b.addEventListener("click", () => {
      dureeMin = Number(b.dataset.medDuree);
      arreterMeditation();
    }),
  );
}
