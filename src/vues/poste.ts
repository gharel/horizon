// Poste de travail : schéma annoté et liste de contrôle, enregistrée sur l'appareil.

import { chargerPoste, enregistrerPoste } from "../donnees";
import { reglages, surReglages } from "../etat-app";
import { $, $$, ecrire } from "../outils";
import { POSES, silhouette } from "../silhouettes.js";

function cases() {
  return $$<HTMLInputElement>("#controle-poste input");
}

function majProgression() {
  const visibles = cases().filter((c) => !c.closest("li")!.hidden);
  const faites = visibles.filter((c) => c.checked).length;
  ecrire($("#poste-compte"), `${faites} sur ${visibles.length}`);
  $("#poste-jauge").style.setProperty("--p", String(visibles.length ? faites / visibles.length : 0));
}

function adapter() {
  const eq = reglages.equipement;
  $$<HTMLElement>("[data-sans]").forEach((li) => (li.hidden = eq[li.dataset.sans as keyof typeof eq]));
  $$<HTMLElement>("[data-avec]").forEach((li) => (li.hidden = !eq[li.dataset.avec as keyof typeof eq]));
  ecrire(
    $("#detail-dos"),
    eq.siegeReglable ? "Dossier au creux des reins, un peu incliné vers l’arrière." : "Un coussin roulé au creux des reins, si le dossier ne se règle pas.",
  );
  ecrire($("#detail-pieds"), eq.reposePieds ? "Sur le repose-pieds, réglé pour que les cuisses restent horizontales." : "Sur le sol, ou sur une boîte ou des livres si le siège est haut.");
  majProgression();
}

export function initialiserPoste() {
  $("#scene-poste").innerHTML = silhouette(POSES.poste);
  const cochees = new Set(chargerPoste());
  cases().forEach((c, i) => (c.checked = cochees.has(i)));
  $("#controle-poste").addEventListener("change", () => {
    enregistrerPoste(cases().flatMap((c, i) => (c.checked ? [i] : [])));
    majProgression();
  });
  $$<HTMLButtonElement>("[data-focus]").forEach((b) =>
    b.addEventListener("click", () => {
      const f = b.dataset.focus!;
      $("#scene-poste").dataset.focus = f;
      $$<HTMLElement>(".groupe-controle").forEach((g) => (g.hidden = f !== "tout" && g.dataset.groupe !== f));
    }),
  );
  adapter();
  surReglages(adapter);
}
