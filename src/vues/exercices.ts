// Exercices (bibliothèque et séances) et séance guidée.

import { BIBLIOTHEQUE, dureeSeance, dureesSeance, famille, FAMILLES, image, pauseGuidee, posture, seances, type Categorie, type Posture, type Seance } from "../contenus";
import { ajouterAuJournal } from "../donnees";
import { planVoixPosture } from "../coeur/voix-seance";
import { modifierReglages, reglages, surReglages } from "../etat-app";
import { $, $$, chrono, duree, ecrire, ecrireStockage, echapper, lire, typographie } from "../outils";
import type { Mannequin } from "../coeur/mannequin";
import { svgSchema } from "../coeur/schema-rendu";
import { estRetouche, retoucher, revenirOrigine, schema, surSchemas } from "../schemas";
import { ouvrirEditeurSchema } from "./editeur-schema";
import { seanceFaite } from "../moteur";
import { gardeLecture, preparerSon, tinter } from "../son";
import { couperVoix, direPhrase, dureeVoix, jouerVoix, voixAudible, voixEnregistree } from "../voix";

const img = (p: Posture, classe = "silhouette") => `<img class="${classe}" src="${image(p)}" width="480" height="480" alt="" decoding="async" />`;

let categorie: Categorie = "yoga";
/** Filtres de la bibliothèque : position (assis, debout) et grande zone du corps. */
let position: "tout" | "Assis" | "Debout" = "tout";
let zone: string | null = null;

function afficherSeances() {
  $("#liste-seances").innerHTML = seances(reglages.equipement.elastique)
    .map(
      (s) => `<li><article class="carte-seance">
        <div class="miniatures" aria-hidden="true">${s.postures.map((id) => `<div>${img(posture(id))}</div>`).join("")}</div>
        <h3>${echapper(s.nom)} · ${duree(dureeSeance(s))}</h3>
        <p class="discret">${echapper(s.description)}</p>
        <a class="bouton bouton-primaire bouton-compact" href="#seance/${s.id}"><svg class="i"><use href="#i-lecture" /></svg>Commencer</a>
      </article></li>`,
    )
    .join("");
  typographie($("#liste-seances"));
}

function afficherZones(ids: string[]) {
  const presentes = FAMILLES.filter((f) => ids.some((id) => famille(posture(id).zone) === f));
  if (zone && !presentes.includes(zone as (typeof FAMILLES)[number])) zone = null;
  $("#zones-postures").innerHTML = [`<button type="button" class="puce-zone" data-zone="" aria-pressed="${zone === null}">Toutes les zones</button>`, ...presentes.map((f) => `<button type="button" class="puce-zone" data-zone="${f}" aria-pressed="${zone === f}">${f}</button>`)].join("");
  $$<HTMLButtonElement>("[data-position]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.position === position)));
}

function afficherCategorie() {
  const tous = BIBLIOTHEQUE[categorie].filter((id) => (id === "elastique" ? reglages.equipement.elastique : true));
  afficherZones(tous);
  const ids = tous.filter((id) => (position === "tout" || posture(id).position === position) && (!zone || famille(posture(id).zone) === zone));
  $("#postures-vide").hidden = ids.length > 0;
  const astuce =
    categorie === "programmes" && !reglages.equipement.elastique
      ? `<li class="astuce-equipement"><span>Avec un élastique, le programme nuque et épaules le mieux étudié : 2 min par jour.</span><a class="bouton bouton-secondaire bouton-compact" href="#reglages/equipement">Indiquer mon équipement</a></li>`
      : "";
  $("#grille-exercices").innerHTML =
    astuce +
    ids
      .map((id) => {
        const p = posture(id);
        return `<li><a class="carte-exercice" href="#seance/pose/${p.id}">${img(p)}<h3>${echapper(p.nom)}</h3><p class="meta"><span class="pastille">${p.position}</span><span class="pastille">${echapper(p.zone)}</span></p><p>${echapper(p.dosage)}</p></a></li>`;
      })
      .join("");
  typographie($("#grille-exercices"));
}

// ---------- Séance guidée ----------

let seance: Seance | null = null;
let index = 0;
let durees: number[] = [];
let reste = 0;
let minuterie: number | null = null;
let finPrevue = 0;

function trouverSeance(chemin: string): Seance {
  if (chemin === "pause-guidee") return pauseGuidee(Date.now());
  if (chemin.startsWith("pose/")) {
    const p = posture(chemin.slice(5));
    return { id: chemin, nom: p.nom, description: `${p.zone} · ${p.dosage}`, postures: [p.id] };
  }
  const liste = seances(reglages.equipement.elastique);
  return liste.find((s) => s.id === chemin) ?? liste[0];
}

// ---------- Voix ----------
// Une séance est guidée à la voix si toutes ses postures ont leur nom et leurs consignes enregistrés (src/seances-voix.json).

const aVoix = (s: Seance | null) => !!s && s.postures.every((id) => [0, 1, 2, 3].every((k) => voixEnregistree(`pose-${id}-${k}`)));

function majBoutonVoix() {
  const b = $("#seance-voix");
  b.hidden = !aVoix(seance);
  b.setAttribute("aria-pressed", String(reglages.voix));
  $("use", b).setAttribute("href", reglages.voix ? "#i-son" : "#i-son-coupe");
}

/** Programme la voix de la posture en cours, à partir de l'instant où elle en est. */
function guiderPosture() {
  if (!seance || !aVoix(seance)) return;
  const p = posture(seance.postures[index]);
  const depuis = Math.max(0, durees[index] - reste);
  const plan = planVoixPosture({
    posture: p.id,
    duree: durees[index],
    dureeVoix,
    deuxCotes: /l’autre (côté|bras)/.test(p.consignes.join(" ")),
    respiration: p.id === "respiration",
    ouverture: index === 0 && depuis < 0.5 && seance.id === "pause-guidee",
    depuis,
  });
  void jouerVoix(plan, reglages.voix);
}

function arreterMinuterie() {
  if (minuterie !== null) clearInterval(minuterie);
  minuterie = null;
  couperVoix();
  gardeLecture("seance", false);
  majBoutonPause();
}

function majBoutonPause() {
  const b = $("#seance-pause");
  $("use", b).setAttribute("href", minuterie !== null ? "#i-pause" : "#i-lecture");
  b.setAttribute("aria-label", minuterie !== null ? "Mettre en pause" : "Commencer");
}

function majCompte() {
  $("#seance-compte").textContent = chrono(reste);
  $("#seance-anneau").style.setProperty("--p", String(durees[index] ? reste / durees[index] : 1));
}

function lancerMinuterie() {
  arreterMinuterie();
  gardeLecture("seance", true);
  guiderPosture();
  finPrevue = Date.now() + reste * 1000;
  minuterie = window.setInterval(() => {
    reste = Math.max(0, (finPrevue - Date.now()) / 1000);
    majCompte();
    if (reste <= 0) {
      arreterMinuterie();
      tinter(0, reglages.sons);
      if (index < durees.length - 1) afficherPosture(index + 1, true);
      else terminer();
    }
  }, 250);
  majBoutonPause();
}

// ---------- Visuel : illustration ou schéma (spec 005) ----------

type Visuel = "illustration" | "schema";
let visuel: Visuel = lire<Visuel>("horizon:visuel", "illustration") === "schema" ? "schema" : "illustration";
let fermer: (() => void) | null = null;
/** Dernière retouche abandonnée, que « Rétablir » rouvre. */
let abandon: { id: string; m: Mannequin } | null = null;

const postureAffichee = () => (seance ? posture(seance.postures[index]) : null);

function afficherVisuel() {
  const p = postureAffichee();
  if (!p) return;
  const s = schema(p.id);
  const voirSchema = visuel === "schema" && s !== null;
  $("#seance-figure").innerHTML = voirSchema && s ? svgSchema(s, `Schéma : ${p.nom}`) : img(p);
  $("#seance-figure").classList.toggle("avec-schema", voirSchema);
  $$<HTMLButtonElement>("[data-visuel]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.visuel === visuel)));
  $(".seance-choix-visuel").hidden = s === null;
  $("#seance-schema-bas").hidden = !voirSchema;
  $("#seance-schema-retouche").hidden = !estRetouche(p.id);
  $("#seance-retoucher").hidden = fermer !== null;
}

function fermerEditeur() {
  fermer?.();
  fermer = null;
  $("#seance-retoucher").hidden = false;
}

function ouvrirEditeur(depart?: Mannequin) {
  const p = postureAffichee();
  const reference = p && schema(p.id);
  if (!p || !reference) return;
  arreterMinuterie();
  $("#seance-abandon").hidden = true;
  const quitter = () => {
    fermerEditeur();
    afficherVisuel();
    $("#seance-retoucher").focus();
  };
  fermer = ouvrirEditeurSchema($("#seance-editeur"), {
    depart: depart ?? reference,
    reference,
    nom: p.nom,
    retouche: estRetouche(p.id),
    enregistrer: (m) => {
      retoucher(p.id, m);
      quitter();
    },
    annuler: (m, change) => {
      abandon = change ? { id: p.id, m } : null;
      quitter();
      $("#seance-abandon").hidden = !change;
    },
    origine: () => {
      revenirOrigine(p.id);
      quitter();
    },
  });
  $("#seance-retoucher").hidden = true;
}

function afficherPosture(i: number, lancer: boolean) {
  if (!seance) return;
  index = Math.min(Math.max(i, 0), seance.postures.length - 1);
  const p = posture(seance.postures[index]);
  fermerEditeur();
  afficherVisuel();
  ecrire($("#seance-etape"), seance.postures.length > 1 ? `Posture ${index + 1} sur ${seance.postures.length} · ${p.zone}` : `${p.zone} · ${p.dosage}`);
  ecrire($("#seance-titre"), p.nom);
  ecrire($("#seance-ref"), `Posture n° ${p.num} · ${p.id}`);
  $("#seance-consignes").innerHTML = p.consignes.map((c) => `<li>${echapper(c)}</li>`).join("");
  $$("#seance-etapes > li").forEach((li, k) => {
    li.classList.toggle("faite", k < index);
    if (k === index) li.setAttribute("aria-current", "step");
    else li.removeAttribute("aria-current");
  });
  $("#seance-suivante-texte").textContent = index < seance.postures.length - 1 ? "Suivante" : "Terminer";
  reste = durees[index];
  majCompte();
  typographie($(".seance"));
  if (lancer) lancerMinuterie();
  else arreterMinuterie();
}

function listeEtapes() {
  if (!seance) return;
  $("#seance-etapes").innerHTML = seance.postures
    .map((id, i) => {
      const p = posture(id);
      return (
        `<li><button type="button" class="routine-choix" data-i="${i}"><div>${img(p)}</div><span><strong>${echapper(p.nom)}</strong><small>${echapper(p.zone)}</small></span></button>` +
        `<span class="pas"><button type="button" data-pas="-15" data-i="${i}" aria-label="Raccourcir ${echapper(p.nom)}">−</button><output>${chrono(durees[i])}</output><button type="button" data-pas="15" data-i="${i}" aria-label="Allonger ${echapper(p.nom)}">+</button></span></li>`
      );
    })
    .join("");
  typographie($("#seance-etapes"));
}

function terminer() {
  if (!seance) return;
  arreterMinuterie();
  ajouterAuJournal({ t: Date.now(), k: "seance", id: seance.id, programme: seance.programme });
  const total = durees.reduce((a, b) => a + b, 0);
  // Une vraie séance (pas une posture seule) compte comme une pause active.
  const pause = total >= 120;
  if (pause) seanceFaite();
  if (aVoix(seance) && reglages.voix && seance.id === "pause-guidee") void direPhrase("seance-fin");
  ecrire($("#seance-finie-texte"), pause ? `${seance.nom} : ${duree(total)} de mouvement, comptée comme une pause active et notée dans le bilan.` : `${seance.nom} : ${duree(total)} de mouvement. Notée dans le bilan.`);
  $("#seance-finie").hidden = false;
  $("#seance-finie").scrollIntoView({ behavior: "smooth", block: "nearest" });
}

export function ouvrirSeance(chemin: string) {
  arreterMinuterie();
  seance = trouverSeance(chemin);
  durees = dureesSeance(seance);
  $("#seance-finie").hidden = true;
  ecrire($("#t-seance"), seance.postures.length > 1 ? `${seance.nom} · ${duree(dureeSeance(seance))}` : seance.nom);
  ecrire($("#seance-description"), seance.postures.length > 1 ? seance.description : "Une posture guidée, avec son minuteur.");
  document.title = `${seance.nom} · Horizon`;
  listeEtapes();
  afficherPosture(0, false);
  majBoutonVoix();
}

export const quitterSeance = () => {
  arreterMinuterie();
  fermerEditeur();
};

export function initialiserExercices() {
  afficherSeances();
  afficherCategorie();
  surReglages(() => {
    afficherSeances();
    afficherCategorie();
  });
  $$<HTMLButtonElement>("[data-categorie]").forEach((b) =>
    b.addEventListener("click", () => {
      categorie = b.dataset.categorie as Categorie;
      $$<HTMLButtonElement>("[data-categorie]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      afficherCategorie();
    }),
  );
  $$<HTMLButtonElement>("[data-position]").forEach((b) =>
    b.addEventListener("click", () => {
      position = b.dataset.position as typeof position;
      afficherCategorie();
    }),
  );
  $("#zones-postures").addEventListener("click", (e) => {
    const b = (e.target as Element).closest<HTMLButtonElement>("[data-zone]");
    if (!b) return;
    zone = b.dataset.zone || null;
    afficherCategorie();
  });
  $("#seance-etapes").addEventListener("click", (e) => {
    const cible = e.target as Element;
    const pas = cible.closest<HTMLElement>("[data-pas]");
    if (pas) {
      const i = Number(pas.dataset.i);
      durees[i] = Math.min(180, Math.max(15, durees[i] + Number(pas.dataset.pas)));
      $("output", pas.parentElement!).textContent = chrono(durees[i]);
      if (i === index && minuterie === null) {
        reste = durees[i];
        majCompte();
      }
      return;
    }
    const choix = cible.closest<HTMLElement>(".routine-choix");
    if (choix) afficherPosture(Number(choix.dataset.i), minuterie !== null);
  });
  surReglages(majBoutonVoix);
  $$<HTMLButtonElement>("[data-visuel]").forEach((b) =>
    b.addEventListener("click", () => {
      visuel = b.dataset.visuel as Visuel;
      ecrireStockage("horizon:visuel", visuel);
      if (visuel === "illustration") fermerEditeur();
      afficherVisuel();
    }),
  );
  $("#seance-retoucher").addEventListener("click", () => ouvrirEditeur());
  $("#seance-retablir").addEventListener("click", () => {
    const a = abandon;
    const p = postureAffichee();
    if (a && p && a.id === p.id) ouvrirEditeur(a.m);
    $("#seance-abandon").hidden = true;
  });
  surSchemas(() => {
    if (!fermer) afficherVisuel();
  });
  $("#seance-voix").addEventListener("click", () => {
    preparerSon();
    modifierReglages((r) => (r.voix = !r.voix));
    voixAudible(reglages.voix);
    majBoutonVoix();
  });
  $("#seance-pause").addEventListener("click", () => {
    preparerSon();
    if (minuterie !== null) arreterMinuterie();
    else lancerMinuterie();
  });
  $("#seance-suivante").addEventListener("click", () => {
    preparerSon();
    if (seance && index >= seance.postures.length - 1) terminer();
    else afficherPosture(index + 1, true);
  });
  $("#seance-precedente").addEventListener("click", () => afficherPosture(index - 1, minuterie !== null));
  $("#seance-recommencer").addEventListener("click", () => {
    $("#seance-finie").hidden = true;
    afficherPosture(0, true);
  });
}

