// Arrêt automatique, commun aux écrans Sons et Instruments : sans fin, 15 min, 30 min ou 1 h, et en option
// l'endormissement (le volume baisse peu à peu, les instruments ralentissent). Voir src/ambiance.ts.

import { arretPrevu, choixArret, joue, programmerArret, surAmbiance } from "../ambiance";
import { $, $$, ecrire } from "../outils";

const GABARIT = `
  <div class="segments" role="group" aria-label="Arrêt automatique">
    <button type="button" data-arret="0">Sans fin</button>
    <button type="button" data-arret="15">15 min</button>
    <button type="button" data-arret="30">30 min</button>
    <button type="button" data-arret="60">1 h</button>
  </div>
  <button type="button" class="bouton bouton-secondaire bouton-compact arret-endormir" aria-pressed="false"><svg class="i" aria-hidden="true"><use href="#i-lune" /></svg>Endormissement</button>
  <p class="discret arret-etat" aria-live="polite"></p>`;

export function monterArret(racine: HTMLElement) {
  racine.classList.add("arret");
  racine.innerHTML = GABARIT;
  let minuterie: number | null = null;

  function maj() {
    const c = choixArret();
    const prevu = arretPrevu();
    $$<HTMLButtonElement>("[data-arret]", racine).forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.arret) === c.minutes)));
    $(".arret-endormir", racine).setAttribute("aria-pressed", String(c.endormir));
    if (minuterie !== null) clearTimeout(minuterie);
    minuterie = null;
    let texte: string;
    if (prevu) {
      const reste = Math.max(1, Math.ceil((prevu.fin - Date.now()) / 60_000));
      texte = prevu.endormir ? `Endormissement : le volume baisse peu à peu, arrêt dans ${reste} min.` : `Arrêt dans ${reste} min, en fondu.`;
      minuterie = window.setTimeout(maj, 15_000);
    } else if (c.minutes > 0) texte = c.endormir ? "Endormissement : il partira avec le premier son." : "L’arrêt automatique partira avec le premier son.";
    else texte = joue() ? "Sans arrêt automatique." : "";
    ecrire($(".arret-etat", racine), texte);
  }

  $$<HTMLButtonElement>("[data-arret]", racine).forEach((b) => b.addEventListener("click", () => programmerArret(Number(b.dataset.arret))));
  $(".arret-endormir", racine).addEventListener("click", () => {
    const c = choixArret();
    // Endormissement sans durée : 30 minutes par défaut.
    programmerArret(c.minutes || (c.endormir ? 0 : 30), !c.endormir);
  });
  surAmbiance(maj);
  maj();
}
