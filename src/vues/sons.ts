// Sons : des sons de nature à mélanger, chacun avec son volume, et un arrêt automatique.

import { preparerSon } from "../son";
import { SONS, demarrerSon, arreterSon, estActif, finPrevue, programmerArret, reglerVolume, sonsActifs, surSons, toutArreter, volumeDe } from "../sons";
import { $, $$, ecrire } from "../outils";
import { annoncer } from "./annonces";

let minuterieAffichage: number | null = null;

function construire() {
  $("#grille-sons").replaceChildren(
    ...SONS.map((s) => {
      const li = document.createElement("li");
      li.className = "son";
      li.dataset.id = s.id;
      li.innerHTML = `<button type="button" class="son-bouton" aria-pressed="false"><svg class="i" aria-hidden="true"><use href="${s.icone}" /></svg><span></span></button>
        <input type="range" class="son-volume" min="0" max="1" step="0.05" />`;
      ecrire($("span", li), s.nom);
      const curseur = $<HTMLInputElement>("input", li);
      curseur.value = String(volumeDe(s.id));
      curseur.setAttribute("aria-label", `Volume : ${s.nom}`);
      return li;
    }),
  );
  $("#credits-sons").replaceChildren(
    ...SONS.map((s) => {
      const li = document.createElement("li");
      li.innerHTML = `<span></span> : <a target="_blank" rel="noopener"></a>, <span></span>, <span></span>`;
      const [nom, , auteur, licence] = [...li.children] as HTMLElement[];
      ecrire(nom, s.nom);
      const lien = $<HTMLAnchorElement>("a", li);
      lien.href = s.url;
      lien.textContent = `« ${s.titre} »`;
      auteur.textContent = s.auteur;
      licence.textContent = s.licence;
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
  $$('.onglets a[data-vue="sons"]').forEach((a) => (actifs.length ? (a.dataset.joue = "") : delete a.dataset.joue));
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
}

export function initialiserSons() {
  construire();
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
