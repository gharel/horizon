// Sons : des sons de nature et des bruits à mélanger, rangés par groupe, chacun avec son volume, un arrêt
// automatique et, en option, la spatialisation au casque (scène commune, src/vues/scene.ts).

import { $, $$, ecrire } from "../outils";
import { preparerSon } from "../son";
import {
  GROUPES,
  SONS,
  arreterSon,
  demarrerSon,
  estActif,
  finPrevue,
  programmerArret,
  reglerVolume,
  sonsActifs,
  spatialSons,
  surSons,
  toutArreter,
  volumeDe,
  type Groupe,
} from "../sons";
import { annoncer } from "./annonces";
import { signalerLecture } from "./lecture";
import { monterScene } from "./scene";

let minuterieAffichage: number | null = null;
let majScene: () => void = () => {};

function tuile(id: string, nom: string, icone: string): HTMLLIElement {
  const li = document.createElement("li");
  li.className = "son";
  li.dataset.id = id;
  li.innerHTML = `<button type="button" class="son-bouton" aria-pressed="false"><svg class="i" aria-hidden="true"><use href="${icone}" /></svg><span></span></button>
    <input type="range" class="son-volume" min="0" max="1" step="0.05" />`;
  ecrire($("span", li), nom);
  const curseur = $<HTMLInputElement>("input", li);
  curseur.value = String(volumeDe(id));
  curseur.setAttribute("aria-label", `Volume : ${nom}`);
  return li;
}

function construire() {
  $("#grille-sons").replaceChildren(
    ...(Object.keys(GROUPES) as Groupe[]).map((g) => {
      const section = document.createElement("section");
      section.className = "groupe-sons";
      section.setAttribute("aria-labelledby", `groupe-sons-${g}`);
      section.innerHTML = `<h2 class="titre-groupe" id="groupe-sons-${g}"></h2><ul class="grille-sons"></ul>`;
      ecrire($("h2", section), GROUPES[g]);
      $("ul", section).replaceChildren(...SONS.filter((s) => s.groupe === g).map((s) => tuile(s.id, s.nom, s.icone)));
      return section;
    }),
  );
  $("#credits-sons").replaceChildren(
    ...SONS.filter((s) => s.credit).map((s) => {
      const c = s.credit!;
      const li = document.createElement("li");
      li.innerHTML = `<span></span> : <a target="_blank" rel="noopener"></a>, <span></span>, <span></span>`;
      const [nom, , auteur, licence] = [...li.children] as HTMLElement[];
      ecrire(nom, s.nom);
      const lien = $<HTMLAnchorElement>("a", li);
      lien.href = c.url;
      lien.textContent = `« ${c.titre} »`;
      auteur.textContent = c.auteur;
      licence.textContent = c.licence;
      return li;
    }),
  );
}

function maj() {
  const actifs = sonsActifs();
  $$<HTMLElement>("#grille-sons .son").forEach((li) => {
    const actif = estActif(li.dataset.id!);
    $("button", li).setAttribute("aria-pressed", String(actif));
    li.dataset.actif = String(actif);
  });
  $<HTMLButtonElement>("#sons-arreter").disabled = actifs.length === 0;
  signalerLecture("sons", actifs.length > 0);
  const fin = finPrevue();
  if (minuterieAffichage !== null) clearTimeout(minuterieAffichage);
  minuterieAffichage = null;
  if (fin && actifs.length) {
    const reste = Math.max(0, Math.ceil((fin - Date.now()) / 60_000));
    ecrire($("#sons-minuterie"), `Arrêt dans ${reste} min`);
    minuterieAffichage = window.setTimeout(maj, 15_000);
  } else {
    ecrire($("#sons-minuterie"), actifs.length ? "Sans arrêt automatique" : "Touchez un son pour l’écouter ; plusieurs se mélangent.");
    if (!actifs.length) $$<HTMLButtonElement>("[data-sons-arret]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.sonsArret === "0")));
  }
  majScene();
}

export function initialiserSons() {
  construire();
  majScene = monterScene($("#sons-spatial"), {
    sp: spatialSons,
    quoi: "les sons",
    vide: "Lancez un son pour le voir ici (les bruits restent en stéréo).",
    elements: () => sonsActifs().map((id) => SONS.find((s) => s.id === id)!),
  });
  surSons(maj);
  $("#grille-sons").addEventListener("click", async (e) => {
    const b = (e.target as Element).closest<HTMLButtonElement>(".son-bouton");
    if (!b) return;
    preparerSon();
    const id = b.closest<HTMLElement>(".son")!.dataset.id!;
    if (estActif(id)) arreterSon(id);
    else if (!(await demarrerSon(id))) annoncer("Ce son n’a pas pu être chargé.");
  });
  $("#grille-sons").addEventListener("input", (e) => {
    const c = e.target as HTMLInputElement;
    if (c.classList.contains("son-volume")) reglerVolume(c.closest<HTMLElement>(".son")!.dataset.id!, Number(c.value));
  });
  $("#sons-arreter").addEventListener("click", () => toutArreter());
  $$<HTMLButtonElement>("[data-sons-arret]").forEach((b) =>
    b.addEventListener("click", () => {
      const m = Number(b.dataset.sonsArret);
      programmerArret(m > 0 ? m : null);
    }),
  );
  maj();
}
