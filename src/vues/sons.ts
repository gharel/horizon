// Sons : des sons de nature et des bruits à mélanger, rangés par groupe, chacun avec son volume ; des mélanges
// tout prêts ou enregistrés, l'arrêt automatique commun (src/vues/arret.ts) et, en option, la spatialisation au
// casque (scène commune, src/vues/scene.ts).

import { enregistrerMelange, jouerMelange, melangeJoue, MELANGES_PRETS, mesMelanges, nomPropose, supprimerMelange, surAmbiance, joue } from "../ambiance";
import type { Melange } from "../coeur/ambiance";
import { INSTRUMENTS } from "../instruments";
import { $, $$, ecrire } from "../outils";
import { preparerSon } from "../son";
import { GROUPES, SONS, arreterSon, demarrerSon, estActif, reglerVolume, sonsActifs, spatialSons, surSons, toutArreter, volumeDe, type Groupe } from "../sons";
import { annoncer } from "./annonces";
import { monterArret } from "./arret";
import { signalerLecture } from "./lecture";
import { monterScene } from "./scene";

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

// ---------- Mélanges ----------

function puceMelange(m: Melange, mien: boolean): HTMLLIElement {
  const li = document.createElement("li");
  li.className = "melange";
  li.dataset.id = m.id;
  li.innerHTML = `<button type="button" class="melange-jouer" aria-pressed="false"></button>`;
  ecrire($(".melange-jouer", li), m.nom);
  const contenu = [...Object.keys(m.sons).map((id) => SONS.find((s) => s.id === id)?.nom), ...m.instruments.map((i) => INSTRUMENTS.find((x) => x.def.id === i)?.def.nom)].filter(Boolean).join(", ");
  $(".melange-jouer", li).setAttribute("title", contenu);
  if (mien) {
    const suppr = document.createElement("button");
    suppr.type = "button";
    suppr.className = "melange-suppr";
    suppr.innerHTML = `<svg class="i" aria-hidden="true"><use href="#i-croix" /></svg>`;
    suppr.setAttribute("aria-label", `Supprimer le mélange : ${m.nom}`);
    suppr.setAttribute("title", "Supprimer");
    li.append(suppr);
  }
  return li;
}

function majMelanges() {
  const tous = [...MELANGES_PRETS.map((m) => ({ m, mien: false })), ...mesMelanges().map((m) => ({ m, mien: true }))];
  const liste = $("#liste-melanges");
  const ids = tous.map((x) => x.m.id).join(",");
  if (liste.dataset.ids !== ids) {
    liste.dataset.ids = ids;
    liste.replaceChildren(...tous.map(({ m, mien }) => puceMelange(m, mien)));
  }
  $$<HTMLElement>(".melange", liste).forEach((li) => {
    const m = tous.find((x) => x.m.id === li.dataset.id)!.m;
    $(".melange-jouer", li).setAttribute("aria-pressed", String(melangeJoue(m)));
  });
  $<HTMLButtonElement>("#melange-enregistrer").disabled = !joue();
}

function trouverMelange(id: string) {
  return [...MELANGES_PRETS, ...mesMelanges()].find((m) => m.id === id);
}

function maj() {
  const actifs = sonsActifs();
  $$<HTMLElement>("#grille-sons .son").forEach((li) => {
    const id = li.dataset.id!;
    const actif = estActif(id);
    $("button", li).setAttribute("aria-pressed", String(actif));
    li.dataset.actif = String(actif);
    // Un mélange a pu changer le volume.
    const curseur = $<HTMLInputElement>("input", li);
    if (document.activeElement !== curseur) curseur.value = String(volumeDe(id));
  });
  $<HTMLButtonElement>("#sons-arreter").disabled = actifs.length === 0;
  signalerLecture("sons", actifs.length > 0);
  majMelanges();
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
  monterArret($("#sons-arret"));
  surSons(maj);
  surAmbiance(maj);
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

  $("#liste-melanges").addEventListener("click", async (e) => {
    const li = (e.target as Element).closest<HTMLElement>(".melange");
    if (!li) return;
    const m = trouverMelange(li.dataset.id!);
    if (!m) return;
    if ((e.target as Element).closest(".melange-suppr")) {
      supprimerMelange(m.id);
      annoncer(`Mélange supprimé : ${m.nom}.`);
      return;
    }
    if (!(await jouerMelange(m))) annoncer("Ce mélange n’a pas pu être lancé.");
  });
  const form = $<HTMLFormElement>("#melange-form");
  $("#melange-enregistrer").addEventListener("click", () => {
    form.hidden = false;
    const champ = $<HTMLInputElement>("#melange-nom");
    champ.value = nomPropose();
    champ.focus();
    champ.select();
  });
  $("#melange-annuler").addEventListener("click", () => {
    form.hidden = true;
    $("#melange-enregistrer").focus();
  });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const m = enregistrerMelange($<HTMLInputElement>("#melange-nom").value);
    form.hidden = true;
    annoncer(m ? `Mélange enregistré : ${m.nom}.` : "Lancez au moins un son pour enregistrer un mélange.");
  });
  maj();
}
