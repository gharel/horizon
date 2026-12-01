// Méditer : courtes pauses de pleine conscience, guidées par une voix enregistrée et sous-titrées. Les phrases sont
// placées dans la durée choisie par le planificateur du guide (src/coeur/guide.ts) ; seuls les silences changent.
// Sans la voix, un tintement doux marque chaque nouvelle étape, pour qui garde les yeux fermés.

import { planifierGuide, repereA, type Repere } from "../coeur/guide";
import { PRATIQUES, PRECAUTION_CONSCIENCE, type Pratique } from "../contenus";
import { modifierReglages, reglages, surReglages } from "../etat-app";
import { $, $$, ecrire } from "../outils";
import { contexteAudio, gardeLecture, preparerSon, tinter } from "../son";
import { couperVoix, dureeVoix, jouerVoix, voixAudible } from "../voix";
import { monterFond } from "./fond";

let dureeMin = 3;
let minuterie: number | null = null;
let verrou: WakeLockSentinel | null = null;
let fond: ReturnType<typeof monterFond> | null = null;

const choisie = (): Pratique => PRATIQUES[$<HTMLInputElement>("#pratiques input:checked").value];

function marquerEtape(courante: number) {
  $$<HTMLElement>("#med-etapes li").forEach((li, i) => {
    li.dataset.etat = i < courante ? "faite" : i === courante ? "en-cours" : "";
    if (i === courante) li.setAttribute("aria-current", "step");
    else li.removeAttribute("aria-current");
  });
}

function decrire() {
  const p = choisie();
  $("#med-etapes").replaceChildren(
    ...p.etapes.map(({ titre }) => {
      const li = document.createElement("li");
      ecrire(li, titre);
      return li;
    }),
  );
  marquerEtape(-1);
  $("#med-etape").textContent = "Prêt";
  ecrire($("#med-consigne"), `${p.nom} · ${dureeMin} min`);
}

function majBoutonVoix() {
  $("#med-voix").setAttribute("aria-pressed", String(reglages.voix));
  $("#med-voix use").setAttribute("href", reglages.voix ? "#i-son" : "#i-son-coupe");
}

// L'écran reste allumé pendant la séance : sur téléphone, sa mise en veille couperait la voix.
async function garderEcran() {
  try {
    verrou = (await navigator.wakeLock?.request("screen")) ?? null;
  } catch {
    verrou = null;
  }
}

export function arreterMeditation() {
  if (minuterie !== null) clearTimeout(minuterie);
  minuterie = null;
  couperVoix();
  gardeLecture("mediter", false);
  fond?.arreter();
  void verrou?.release().catch(() => {});
  verrou = null;
  delete $("#med-halo").dataset.enCours;
  $("#med-lancer").innerHTML = `<svg class="i" aria-hidden="true"><use href="#i-lecture" /></svg>Commencer`;
  decrire();
}

function lancer() {
  const p = choisie();
  const total = dureeMin * 60;
  const textes = new Map(p.etapes.flatMap((e) => e.phrases.map((ph) => [ph.id, ph.texte] as const)));
  const plan: Repere[] = planifierGuide(
    p.etapes.flatMap((e, i) => e.phrases.map((ph) => ({ id: ph.id, etape: i, duree: dureeVoix(ph.id), pause: ph.pause, essentielle: ph.essentielle === true }))),
    total,
  );
  // L'instant de la séance suit l'horloge audio quand elle existe : si iOS met l'audio en pause (changement
  // d'app), voix et sous-titres s'arrêtent ensemble et reprennent ensemble. Sinon, l'horloge de la page.
  const ctx = contexteAudio();
  const debutAudio = ctx?.currentTime ?? 0;
  const debut = performance.now();
  const instant = () => (ctx && ctx.state !== "closed" ? ctx.currentTime - debutAudio : (performance.now() - debut) / 1000);
  $("#med-halo").dataset.enCours = "";
  $("#med-lancer").innerHTML = `<svg class="i" aria-hidden="true"><use href="#i-pause" /></svg>Arrêter`;
  gardeLecture("mediter", true);
  void fond?.demarrer();
  tinter(0, reglages.sons);
  // La voix est toujours programmée, coupée ou non : le bouton Voix agit en cours de séance.
  void jouerVoix(plan, reglages.voix);
  void garderEcran();

  // L'instant est relu à chaque pas : un minuteur ralenti en arrière-plan ne décale rien.
  let etapePrecedente = -1;
  let phrasePrecedente = "";
  const suivre = () => {
    const t = instant();
    if (t >= total) {
      arreterMeditation();
      marquerEtape(p.etapes.length);
      tinter(0, reglages.sons);
      $("#med-etape").textContent = "Terminé";
      ecrire($("#med-consigne"), "Revenez doucement à votre journée, à votre rythme.");
      return;
    }
    const r = repereA(plan, t);
    const etape = r?.etape ?? 0;
    if (etape !== etapePrecedente) {
      marquerEtape(etape);
      ecrire($("#med-etape"), p.etapes[etape].titre);
      if (etapePrecedente >= 0 && !reglages.voix) tinter(0, reglages.sons);
      etapePrecedente = etape;
    }
    if (r && r.id !== phrasePrecedente) {
      ecrire($("#med-consigne"), textes.get(r.id) ?? "");
      phrasePrecedente = r.id;
    } else if (!r && phrasePrecedente === "") {
      $("#med-consigne").textContent = "";
    }
    minuterie = window.setTimeout(suivre, 200);
  };
  suivre();
}

export function initialiserMediter() {
  fond = monterFond($<HTMLSelectElement>("#med-fond"), "horizon:fond-mediter");
  decrire();
  majBoutonVoix();
  surReglages(majBoutonVoix);
  ecrire($("#med-precaution"), PRECAUTION_CONSCIENCE);
  $("#med-lancer").addEventListener("click", () => {
    preparerSon();
    if (minuterie !== null) arreterMeditation();
    else lancer();
  });
  $("#med-voix").addEventListener("click", () => {
    preparerSon();
    modifierReglages((r) => (r.voix = !r.voix));
    voixAudible(reglages.voix);
    majBoutonVoix();
  });
  $("#pratiques").addEventListener("change", arreterMeditation);
  $$<HTMLButtonElement>("[data-med-duree]").forEach((b) =>
    b.addEventListener("click", () => {
      dureeMin = Number(b.dataset.medDuree);
      arreterMeditation();
    }),
  );
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && minuterie !== null && (!verrou || verrou.released)) void garderEcran();
  });
}
