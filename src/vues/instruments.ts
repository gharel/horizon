// Instruments : bols tibétains, handpan, kalimba. Pour chacun : laisser Horizon choisir les bols ou les notes
// (automatique), ou les choisir soi-même, les écouter un par un, régler le rythme et le volume, les placer autour
// de soi ou les faire tourner (scène commune, src/vues/scene.ts). Les trois peuvent jouer ensemble ; un seul
// panneau est affiché à la fois.

import { type Rythme } from "../coeur/bols";
import { INSTRUMENTS, type Jouable, type ModeChoix } from "../instruments";
import { $, $$, ecrire, ecrireStockage, lire } from "../outils";
import { preparerSon } from "../son";
import { annoncer } from "./annonces";
import { monterArret } from "./arret";
import { signalerLecture } from "./lecture";
import { monterScene } from "./scene";

const CLE_AFFICHE = "horizon:instrument";

const GABARIT = `
  <p class="discret instrument-presentation"></p>
  <div class="instrument-tete">
    <button class="bouton bouton-primaire instrument-lancer" type="button"></button>
    <p class="discret instrument-etat" aria-live="polite"></p>
  </div>
  <div class="instrument-reglages">
    <div class="segments instrument-rythme" role="group">
      <button type="button" data-rythme="tres-calme">Très calme</button>
      <button type="button" data-rythme="calme">Calme</button>
      <button type="button" data-rythme="anime">Animé</button>
      <button type="button" data-rythme="dense">Dense</button>
    </div>
    <label class="vitesse"><span>Volume</span><input type="range" class="instrument-volume" min="0.1" max="1" step="0.05" /></label>
  </div>
  <div class="instrument-mode">
    <div class="segments" role="group">
      <button type="button" data-mode="auto">Automatique</button>
      <button type="button" data-mode="tous"></button>
      <button type="button" data-mode="perso">À mon choix</button>
    </div>
    <button type="button" class="bouton bouton-secondaire instrument-tirage"><svg class="i" aria-hidden="true"><use href="#i-melanger" /></svg>Nouveau tirage</button>
    <p class="discret instrument-mode-detail"></p>
  </div>
  <div class="groupes-sons instrument-liste"></div>
  <div class="instrument-spatial"></div>
  <details class="credits-sons">
    <summary></summary>
    <p class="instrument-apropos"></p>
    <ul class="instrument-credits"></ul>
  </details>`;

const majs: (() => void)[] = [];

function monter(panneau: HTMLElement, ins: Jouable) {
  const d = ins.def;
  panneau.innerHTML = GABARIT;
  ecrire($(".instrument-presentation", panneau), d.presentation);
  $(".instrument-rythme", panneau).setAttribute("aria-label", `Rythme : ${d.nom}`);
  $(".instrument-mode .segments", panneau).setAttribute("aria-label", `Choix ${d.feminin ? "des notes" : "des bols"} : ${d.nom}`);
  ecrire($('[data-mode="tous"]', panneau), d.feminin ? "Toutes" : "Tous");
  const volume = $<HTMLInputElement>(".instrument-volume", panneau);
  volume.setAttribute("aria-label", `Volume : ${d.nom}`);
  volume.value = String(ins.volume());
  ecrire($("summary", panneau), `Crédits : ${d.nom}`);
  ecrire($(".instrument-apropos", panneau), d.textes.apropos);

  $(".instrument-liste", panneau).replaceChildren(
    ...d.groupes.map((g) => {
      const section = document.createElement("section");
      section.className = "groupe-sons";
      section.setAttribute("aria-labelledby", `groupe-${d.id}-${g.id}`);
      section.innerHTML = `<h2 class="titre-groupe" id="groupe-${d.id}-${g.id}"></h2><ul class="grille-instrument"></ul>`;
      ecrire($("h2", section), g.titre);
      $("ul", section).replaceChildren(
        ...d.elements
          .filter((e) => e.groupe === g.id)
          .map((e) => {
            const li = document.createElement("li");
            li.className = "element-instrument";
            li.dataset.id = e.id;
            li.innerHTML = `<button type="button" class="element-choix" aria-pressed="true"><svg class="i" aria-hidden="true"><use href="${d.icone}" /></svg><span class="element-nom"></span><span class="element-detail"></span></button>
            <button type="button" class="bouton bouton-secondaire bouton-icone bouton-compact element-ecouter" title="Écouter seul"><svg class="i" aria-hidden="true"><use href="#i-lecture" /></svg></button>`;
            ecrire($(".element-nom", li), e.nom);
            ecrire($(".element-detail", li), d.detail(e));
            $(".element-ecouter", li).setAttribute("aria-label", `Écouter seul : ${e.nom}`);
            return li;
          }),
      );
      return section;
    }),
  );

  // Crédits : un par élément (les bols), ou un seul pour toutes les notes d'un paquet.
  const credits = d.credits === "commun" ? [{ nom: d.nom, credit: d.elements[0].credit }] : d.elements.map((e) => ({ nom: e.nom, credit: e.credit }));
  $(".instrument-credits", panneau).replaceChildren(
    ...credits.map(({ nom, credit }) => {
      const li = document.createElement("li");
      li.innerHTML = `<span></span> : <a target="_blank" rel="noopener"></a>, <span></span>, <span></span>`;
      const [n, , auteur, licence] = [...li.children] as HTMLElement[];
      ecrire(n, nom);
      const lien = $<HTMLAnchorElement>("a", li);
      lien.href = credit.url;
      lien.textContent = `« ${credit.titre} »`;
      auteur.textContent = credit.auteur;
      licence.textContent = credit.licence;
      return li;
    }),
  );

  const majScene = monterScene($(".instrument-spatial", panneau), {
    sp: ins.spatial,
    quoi: d.quoi,
    feminin: d.feminin,
    vide: d.textes.vide,
    elements: () => d.elements.filter((e) => ins.choix().has(e.id)).map((e) => ({ id: e.id, nom: e.nom, icone: d.icone })),
  });

  function maj() {
    const c = ins.choix();
    $$<HTMLElement>(".element-instrument", panneau).forEach((li) => {
      const oui = c.has(li.dataset.id!);
      $(".element-choix", li).setAttribute("aria-pressed", String(oui));
      li.dataset.actif = String(oui);
    });
    const lance = ins.lance();
    $(".instrument-lancer", panneau).innerHTML = `<svg class="i" aria-hidden="true"><use href="${lance ? "#i-pause" : "#i-lecture"}" /></svg>`;
    $(".instrument-lancer", panneau).append(lance ? d.textes.arreter : d.textes.lancer);
    $<HTMLButtonElement>(".instrument-lancer", panneau).disabled = !lance && c.size === 0;
    const [un, plusieurs] = d.textes.unite;
    ecrire($(".instrument-etat", panneau), c.size === 0 ? d.textes.vide : `${c.size} ${c.size > 1 ? plusieurs : un} sur ${d.elements.length}${lance ? ", en cours" : ""}`);
    $$<HTMLButtonElement>("[data-rythme]", panneau).forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.rythme === ins.rythme())));
    const mode = ins.mode();
    $$<HTMLButtonElement>("[data-mode]", panneau).forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.mode === mode)));
    $(".instrument-tirage", panneau).hidden = mode !== "auto";
    ecrire($(".instrument-mode-detail", panneau), d.textes[mode]);
    $$<HTMLElement>(`[data-choix-instrument="${d.id}"]`).forEach((b) => (lance ? (b.dataset.joue = "") : delete b.dataset.joue));
    signalerLecture("instruments", INSTRUMENTS.some((i) => i.lance()));
    majScene();
  }

  ins.sur(maj);
  $(".instrument-liste", panneau).addEventListener("click", (e) => {
    const li = (e.target as Element).closest<HTMLElement>(".element-instrument");
    if (!li) return;
    preparerSon();
    if ((e.target as Element).closest(".element-ecouter")) void ins.ecouter(li.dataset.id!);
    else if ((e.target as Element).closest(".element-choix")) ins.choisir(li.dataset.id!, !ins.choix().has(li.dataset.id!));
  });
  $(".instrument-lancer", panneau).addEventListener("click", async () => {
    preparerSon();
    if (ins.lance()) ins.arreter();
    else if (!(await ins.lancer())) annoncer(`${d.nom} : les sons n’ont pas pu être chargés.`);
  });
  $$<HTMLButtonElement>("[data-rythme]", panneau).forEach((b) => b.addEventListener("click", () => ins.regleRythme(b.dataset.rythme as Rythme)));
  $$<HTMLButtonElement>("[data-mode]", panneau).forEach((b) => b.addEventListener("click", () => ins.regleMode(b.dataset.mode as ModeChoix)));
  $(".instrument-tirage", panneau).addEventListener("click", () => ins.nouveauTirage());
  volume.addEventListener("input", () => ins.regleVolume(Number(volume.value)));
  majs.push(maj);
  maj();
}

function afficher(id: string) {
  ecrireStockage(CLE_AFFICHE, id);
  $$<HTMLButtonElement>("[data-choix-instrument]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.choixInstrument === id)));
  $$<HTMLElement>(".panneau-instrument").forEach((p) => (p.hidden = p.dataset.instrument !== id));
  majs.forEach((m) => m());
}

export function initialiserInstruments() {
  monterArret($("#instruments-arret"));
  for (const ins of INSTRUMENTS) monter($(`.panneau-instrument[data-instrument="${ins.def.id}"]`), ins);
  $$<HTMLButtonElement>("[data-choix-instrument]").forEach((b) => b.addEventListener("click", () => afficher(b.dataset.choixInstrument!)));
  const affiche = lire<string>(CLE_AFFICHE, "bols");
  afficher(INSTRUMENTS.some((i) => i.def.id === affiche) ? affiche : "bols");
}
