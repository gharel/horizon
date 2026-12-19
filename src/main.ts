// Point d'entrée : thème, navigation, écrans, service worker.

import "@fontsource-variable/inter";
import "./socle-shadcn.css";
import "./styles.css";
import "./app.css";
import { abonnerMaj, appliquerMaj, demarrerMaj, etatMaj, verifierMaj } from "./maj";
import { demarrer, pauseMaintenant } from "./moteur";
import { $, $$, ATTRIBUTS_TYPO, ecrireStockage, INSECABLE, lire, typographie, typographieAttributs } from "./outils";
import { preparerSon } from "./son";
import { initialiserAujourdhui, majAujourdhui } from "./vues/aujourdhui";
import { afficherBilan, initialiserBilan } from "./vues/bilan";
import { initialiserBienvenue } from "./vues/bienvenue";
import { initialiserExercices, ouvrirSeance, quitterSeance } from "./vues/exercices";
import { initialiserPoste } from "./vues/poste";
import { initialiserRappels } from "./vues/rappel";
import { initialiserReglages, ouvrirRubrique } from "./vues/reglages";
import { arreterMeditation, initialiserMediter } from "./vues/mediter";
import { arreterSouffle, initialiserRespirer } from "./vues/respirer";
import { initialiserInstruments } from "./vues/instruments";
import { initialiserSons } from "./vues/sons";
import { initialiserAmbiance } from "./ambiance";
import { initialiserClavier } from "./vues/clavier";
import { initialiserLecteur } from "./vues/lecteur";

const VUES: Record<string, string> = {
  aujourdhui: "Aujourd’hui",
  exercices: "Exercices",
  seance: "Séance",
  respirer: "Respirer",
  mediter: "Méditer",
  sons: "Sons",
  instruments: "Instruments",
  bilan: "Bilan",
  poste: "Poste de travail",
  reglages: "Réglages",
};

// ---------- Thème commun aux outils : système, clair, sombre ----------

const CLE_THEME = "skazy-outils:theme";
const racine = document.documentElement;
const boutonTheme = $("#bouton-theme");
const NOMS_THEME = {
  systeme: `Thème${INSECABLE}: celui du système. Changer de thème`,
  light: `Thème${INSECABLE}: clair. Changer de thème`,
  dark: `Thème${INSECABLE}: sombre. Changer de thème`,
};
const ICONES_THEME = { systeme: "#i-systeme", light: "#i-soleil", dark: "#i-lune" };
const metas = $$<HTMLMetaElement>('meta[name="theme-color"]');
const couleursInitiales = metas.map((m) => m.content);
type Theme = "light" | "dark" | null;
const lireTheme = (): Theme => {
  try {
    const t = JSON.parse(localStorage.getItem(CLE_THEME) ?? "null");
    return t === "light" || t === "dark" ? t : null;
  } catch {
    return null;
  }
};
let theme = lireTheme();
function appliquerTheme(t: Theme) {
  theme = t;
  if (t) racine.dataset.theme = t;
  else delete racine.dataset.theme;
  const etat = t ?? "systeme";
  boutonTheme.setAttribute("aria-label", NOMS_THEME[etat]);
  boutonTheme.title = NOMS_THEME[etat];
  $("use", boutonTheme).setAttribute("href", ICONES_THEME[etat]);
  const fond = getComputedStyle(racine).getPropertyValue("--theme-color").trim();
  metas.forEach((m, i) => (m.content = t ? fond : couleursInitiales[i]));
}
boutonTheme.addEventListener("click", () => {
  const suivant: Theme = theme === null ? "light" : theme === "light" ? "dark" : null;
  try {
    if (suivant) localStorage.setItem(CLE_THEME, JSON.stringify(suivant));
    else localStorage.removeItem(CLE_THEME);
  } catch {
    // Stockage interdit : le thème vaut pour cette visite.
  }
  appliquerTheme(suivant);
});
addEventListener("storage", (e) => {
  if (e.key === CLE_THEME || e.key === null) appliquerTheme(lireTheme());
});

// ---------- Segments génériques ----------

$$(".segments").forEach((g) =>
  g.addEventListener("click", (e) => {
    const b = (e.target as Element).closest("button");
    if (b && !b.disabled) $$("button", g).forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
  }),
);

// ---------- Navigation ----------

const DETENTE = ["respirer", "mediter", "sons", "instruments"];
const CLE_DETENTE = "horizon:detente";

// Défilement de la liste des exercices, retenu pour le retour depuis une fiche. On l'écoute en continu :
// dès que l'ancre n'est plus celle de la liste, on ignore les évènements, car le navigateur ramène
// lui-même le défilement quand la page raccourcit (la liste est masquée).
let defilementListe = 0;
let vuePrecedente = "";
const surListe = () => decodeURIComponent(location.hash.slice(1)).split("/")[0] === "exercices";
addEventListener(
  "scroll",
  () => {
    if (surListe()) defilementListe = window.scrollY;
  },
  { passive: true },
);

function afficherVue(deplacerFocus: boolean): void {
  const [id, ...reste] = decodeURIComponent(location.hash.slice(1)).split("/");
  if (id === "equipement") {
    history.replaceState(null, "", "#reglages/equipement");
    afficherVue(deplacerFocus);
    return;
  }
  if (id === "pause") {
    history.replaceState(null, "", "#aujourdhui");
    pauseMaintenant("bouger");
    afficherVue(false);
    return;
  }
  // Détente regroupe Respirer, Méditer, Sons et Instruments dans la barre du téléphone : on y revient au dernier.
  if (id === "detente") {
    history.replaceState(null, "", `#${lire<string>(CLE_DETENTE, "respirer")}`);
    afficherVue(deplacerFocus);
    return;
  }
  const vue = id in VUES ? id : "aujourdhui";
  if (DETENTE.includes(vue)) ecrireStockage(CLE_DETENTE, vue);
  $$<HTMLElement>(".vue").forEach((s) => (s.hidden = s.dataset.vue !== vue));
  const lien = vue === "seance" ? "exercices" : vue;
  const courant = (a: HTMLElement) => a.dataset.vue === lien || (a.dataset.vue === "detente" && DETENTE.includes(vue));
  $$(".onglets a, .lien-reglages, .sous-onglets a").forEach((a) => (courant(a) ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
  if (vue === "seance") ouvrirSeance(reste.join("/") || "dos-nuque");
  else quitterSeance();
  if (vue !== "respirer") arreterSouffle();
  if (vue !== "mediter") arreterMeditation();
  if (vue === "reglages") ouvrirRubrique(reste[0]);
  if (vue === "bilan") afficherBilan();
  if (vue === "aujourdhui") majAujourdhui();
  if (vue !== "seance") document.title = `${VUES[vue]} · Horizon`;
  // Retour à la liste depuis une fiche, par n'importe quel lien : défilement d'avant le clic (les filtres,
  // eux, restent en place) ; toute autre arrivée, dont l'ouverture d'une fiche, commence en haut.
  const retourListe = vue === "exercices" && vuePrecedente === "seance/pose";
  vuePrecedente = vue === "seance" && reste[0] === "pose" ? "seance/pose" : vue;
  if (deplacerFocus) {
    window.scrollTo(0, retourListe ? defilementListe : 0);
    $<HTMLElement>(`.vue[data-vue="${vue}"] h1`).focus({ preventScroll: true });
  }
}
addEventListener("hashchange", () => afficherVue(true));
$(".lien-evitement").addEventListener("click", (e) => {
  e.preventDefault();
  $<HTMLElement>(".vue:not([hidden]) h1").focus();
});

// Lancement depuis un raccourci de l'application installée : on réutilise la fenêtre ouverte.
window.launchQueue?.setConsumer((p) => {
  if (!p.targetURL) return;
  const cible = new URL(p.targetURL).hash;
  if (cible && cible !== location.hash) location.hash = cible;
});

// Le navigateur n'autorise le son qu'après un geste : on prépare l'audio au premier clic.
addEventListener("pointerdown", preparerSon, { once: true });
addEventListener("keydown", preparerSon, { once: true });

// ---------- Service worker et mises à jour ----------

if (import.meta.env.PROD) {
  demarrerMaj({ url: "./sw.js", cle: "horizon:maj" });
  // Horizon reste ouvert toute la journée : une recherche toutes les six heures.
  setInterval(() => void verifierMaj(), 6 * 3600_000);
}
abonnerMaj(() => ($("#maj").hidden = etatMaj() !== "prete"));
$("#maj-recharger").addEventListener("click", () => void appliquerMaj());

// ---------- Démarrage ----------

$$("svg").forEach((s) => {
  if (!s.hasAttribute("role")) {
    s.setAttribute("aria-hidden", "true");
    s.setAttribute("focusable", "false");
  }
});
appliquerTheme(theme);
initialiserAmbiance();
initialiserRappels();
initialiserAujourdhui();
initialiserExercices();
initialiserRespirer();
initialiserMediter();
initialiserSons();
initialiserInstruments();
initialiserBilan();
initialiserPoste();
initialiserReglages();
initialiserBienvenue();
initialiserLecteur();
initialiserClavier();
typographie(document.body);
// Attributs posés ou changés plus tard (libellés de boutons, info-bulles) et éléments ajoutés : même typographie.
new MutationObserver((mutations) => {
  for (const m of mutations) {
    if (m.type === "attributes" && m.target instanceof Element) typographieAttributs(m.target);
    else m.addedNodes.forEach((n) => n instanceof Element && typographie(n));
  }
}).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ATTRIBUTS_TYPO });
afficherVue(false);
demarrer();

// Écran de lancement (index.html) : la barre se complète et l'écran s'efface en fondu, l'appli étant prête.
const lancement = document.getElementById("lancement");
if (lancement) {
  lancement.setAttribute("aria-hidden", "true");
  requestAnimationFrame(() => {
    lancement.classList.add("fini");
    setTimeout(() => lancement.remove(), 300);
  });
}
