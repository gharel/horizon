// Arrêt automatique, commun aux écrans Sons et Instruments : sans fin, 15 min, 30 min, 1 h ou une durée choisie
// (« Autre… », retenue), le temps restant à la seconde, « Recommencer », et en option l'endormissement (le volume
// baisse peu à peu, les instruments ralentissent). Voir src/ambiance.ts.

import { arretPrevu, choixArret, dureePerso, joue, programmerArret, programmerArretPerso, recommencerArret, surAmbiance } from "../ambiance";
import { DUREE_PERSO, minutesSaisies, tempsRestant } from "../coeur/ambiance";
import { $, $$, duree, ecrire } from "../outils";

const PROPOSEES = [0, 15, 30, 60];

let rang = 0;
function gabarit() {
  const id = `arret-perso-${++rang}`;
  return `
  <div class="segments" role="group" aria-label="Arrêt automatique">
    <button type="button" data-arret="0">Sans fin</button>
    <button type="button" data-arret="15">15 min</button>
    <button type="button" data-arret="30">30 min</button>
    <button type="button" data-arret="60">1 h</button>
    <button type="button" class="arret-autre" aria-expanded="false" aria-controls="${id}">Autre…</button>
  </div>
  <form class="arret-perso" id="${id}" hidden>
    <label for="${id}-min">Durée en minutes</label>
    <input id="${id}-min" class="champ" type="number" inputmode="numeric" min="${DUREE_PERSO[0]}" max="${DUREE_PERSO[1]}" step="5" required />
    <button type="submit" class="bouton bouton-compact">Valider</button>
  </form>
  <button type="button" class="bouton bouton-secondaire bouton-compact arret-endormir" aria-pressed="false"><svg class="i" aria-hidden="true"><use href="#i-lune" /></svg>Endormissement</button>
  <div class="arret-compte" hidden>
    <span class="arret-restant" aria-hidden="true"></span>
    <button type="button" class="bouton bouton-discret bouton-compact arret-recommencer"><svg class="i" aria-hidden="true"><use href="#i-recommencer" /></svg>Recommencer</button>
  </div>
  <p class="discret arret-etat" aria-live="polite"></p>`;
}

export function monterArret(racine: HTMLElement) {
  racine.classList.add("arret");
  racine.innerHTML = gabarit();
  let minuterie: number | null = null;
  const autre = $<HTMLButtonElement>(".arret-autre", racine);
  const form = $<HTMLFormElement>(".arret-perso", racine);
  const champ = $<HTMLInputElement>("input", form);

  function maj() {
    const c = choixArret();
    const prevu = arretPrevu();
    const perso = dureePerso();
    const horsListe = c.minutes > 0 && !PROPOSEES.includes(c.minutes);
    $$<HTMLButtonElement>("[data-arret]", racine).forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.arret) === c.minutes)));
    autre.setAttribute("aria-pressed", String(horsListe));
    ecrire(autre, horsListe ? duree(c.minutes * 60) : perso && !PROPOSEES.includes(perso) ? `${duree(perso * 60)}…` : "Autre…");
    $(".arret-endormir", racine).setAttribute("aria-pressed", String(c.endormir));
    if (minuterie !== null) clearTimeout(minuterie);
    minuterie = null;
    const compte = $(".arret-compte", racine);
    compte.hidden = !prevu;
    let texte: string;
    if (prevu) {
      const secondes = (prevu.fin - Date.now()) / 1000;
      ecrire($(".arret-restant", racine), `Reste ${tempsRestant(secondes)}`);
      const reste = Math.max(1, Math.ceil(secondes / 60));
      // Annoncé à la minute (aria-live) ; le compte à la seconde n'est que visuel.
      texte = prevu.endormir ? `Endormissement : le volume baisse peu à peu, arrêt dans ${reste} min.` : `Arrêt dans ${reste} min, en fondu.`;
      minuterie = window.setTimeout(maj, 1000 - (Date.now() % 1000) + 20);
    } else if (c.minutes > 0) texte = c.endormir ? "Endormissement : il partira avec le premier son." : "L’arrêt automatique partira avec le premier son.";
    else texte = joue() ? "Sans arrêt automatique." : "";
    const etat = $(".arret-etat", racine);
    if (etat.dataset.texte !== texte) {
      etat.dataset.texte = texte;
      ecrire(etat, texte);
    }
  }

  function montrerChamp(oui: boolean) {
    form.hidden = !oui;
    autre.setAttribute("aria-expanded", String(oui));
    if (oui) {
      champ.value = String(dureePerso() ?? (choixArret().minutes || 45));
      champ.focus();
      champ.select();
    }
  }

  $$<HTMLButtonElement>("[data-arret]", racine).forEach((b) =>
    b.addEventListener("click", () => {
      montrerChamp(false);
      programmerArret(Number(b.dataset.arret));
    }),
  );
  autre.addEventListener("click", () => montrerChamp(form.hidden === true));
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const m = minutesSaisies(champ.value);
    if (m === null) {
      champ.focus();
      return;
    }
    montrerChamp(false);
    programmerArretPerso(m);
    autre.focus();
  });
  champ.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      montrerChamp(false);
      autre.focus();
    }
  });
  $(".arret-recommencer", racine).addEventListener("click", recommencerArret);
  $(".arret-endormir", racine).addEventListener("click", () => {
    const c = choixArret();
    // Endormissement sans durée : 30 minutes par défaut.
    programmerArret(c.minutes || (c.endormir ? 0 : 30), !c.endormir);
  });
  surAmbiance(maj);
  maj();
}
