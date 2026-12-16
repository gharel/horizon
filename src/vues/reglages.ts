// Réglages : chaque champ marqué data-reglage ou data-pas est relié à l'objet Reglages et enregistré aussitôt.

import type { Rythme } from "../coeur/planificateur";
import { BORNES, effacerHistorique, exporter, importer, PREREGLAGES, type Prereglage, type Reglages } from "../donnees";
import { fichierSchemas, lireFichierSchemas, nomFichierSchemas } from "../coeur/schemas-fichier";
import { effacerRetouches, fusionnerRetouches, nombreRetouches, relireRetouches, surSchemas, toutesRetouches } from "../schemas";
import { modifierReglages, reglages, relireReglages, surReglages } from "../etat-app";
import { actualiser, demanderNotifications, diagnostic, ecouter, etatNotifications, infos, notificationTest } from "../moteur";
import { prochaineReprise } from "../donnees";
import { abonnerMaj, appliquerMaj, etatMaj, majOccupee, rechercherMaj, TEXTES_MAJ } from "../maj";
import { surIOS } from "../son";
import { $, $$, duree, ecrire, heure } from "../outils";
import { annoncer } from "./annonces";

type Chemin = string[];

function lireChemin(r: Reglages, chemin: Chemin): unknown {
  return chemin.reduce<unknown>((o, k) => (o as Record<string, unknown>)[k], r);
}
function ecrireChemin(r: Reglages, chemin: Chemin, valeur: unknown) {
  const parent = chemin.slice(0, -1).reduce<unknown>((o, k) => (o as Record<string, unknown>)[k], r) as Record<string, unknown>;
  parent[chemin[chemin.length - 1]] = valeur;
}

function remplir() {
  $$<HTMLInputElement>("[data-reglage]").forEach((champ) => {
    const v = lireChemin(reglages, champ.dataset.reglage!.split("."));
    if (champ.type === "checkbox") champ.checked = Boolean(v);
    else champ.value = String(v);
  });
  $$<HTMLElement>(".reglages span[data-pas]").forEach((pas) => {
    const [r, champ] = pas.dataset.pas!.split(".") as [Rythme, "tous" | "duree"];
    const valeur = reglages.rythmes[r][champ];
    ecrire($("output", pas), duree(valeur));
    const [min, max] = BORNES[r][champ];
    $<HTMLButtonElement>('[data-delta="-1"]', pas).disabled = valeur <= min;
    $<HTMLButtonElement>('[data-delta="1"]', pas).disabled = valeur >= max;
  });
  $$<HTMLButtonElement>("[data-prereglage]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.prereglage === reglages.prereglage)));

  const escaliers = $<HTMLInputElement>("#activite-escaliers");
  escaliers.disabled = !reglages.equipement.escaliers;
  if (!reglages.equipement.escaliers) escaliers.checked = false;
  ecrire(
    $("#detail-escaliers"),
    reglages.equipement.escaliers ? "Une ou deux minutes à être un peu essoufflé, quand c’est possible." : "Indiquez des escaliers à proximité dans Équipement pour l’activer.",
  );
  ecrire(
    $("#detail-nuque"),
    reglages.equipement.elastique
      ? "Élévations latérales à l’élastique, guidées, cinq jours sur sept : le programme le mieux étudié."
      : "Sans équipement : omoplates, pompes au bureau, élévations. Avec un élastique (voir Équipement) : le programme le mieux étudié.",
  );
  majPermissions();
}

// ---------- Vérifier les rappels ----------

function navigateur(): "Edge" | "Chrome" | "Brave" | "autre" {
  const n = navigator as Navigator & { userAgentData?: { brands: { brand: string }[] }; brave?: unknown };
  const marques = n.userAgentData?.brands.map((b) => b.brand) ?? [];
  if ("brave" in n || marques.includes("Brave")) return "Brave";
  if (marques.includes("Microsoft Edge") || /Edg\//.test(navigator.userAgent)) return "Edge";
  if (marques.includes("Google Chrome")) return "Chrome";
  return "autre";
}

const GARDER_EVEILLE: Record<ReturnType<typeof navigateur>, string> = {
  Edge: "Dans Edge : Paramètres, Système et performances, « Ne jamais mettre ces sites en veille » : ajoutez gharel.github.io.",
  Chrome: "Dans Chrome : Paramètres, Performances, « Toujours garder ces sites actifs » : ajoutez gharel.github.io.",
  Brave: "Dans Brave : Paramètres, Système, Économiseur de mémoire, « Toujours garder ces sites actifs » : ajoutez gharel.github.io.",
  autre: "Dans les réglages de performance du navigateur, excluez gharel.github.io de la mise en veille des onglets.",
};

let minuterieDiagnostic: number | null = null;

async function majDiagnostic() {
  if (minuterieDiagnostic !== null) clearTimeout(minuterieDiagnostic);
  minuterieDiagnostic = null;
  if ($('[data-rubrique-panneau="discretion"]').hidden || $('.vue[data-vue="reglages"]').hidden) return;
  const i = infos();
  const d = diagnostic();
  const n = etatNotifications();
  const sw = !!(await navigator.serviceWorker?.getRegistration().catch(() => undefined))?.active;
  const installee = matchMedia("(display-mode: standalone)").matches || matchMedia("(display-mode: window-controls-overlay)").matches;
  const reprise = i.moment === "hors" ? prochaineReprise(i.t, reglages) : null;
  const pluriel = (k: number, mot: string) => `${k} ${mot}${k > 1 ? "s" : ""}`;
  const lignes: [string, boolean, string][] = [
    [
      "Fenêtre",
      installee,
      installee
        ? "Application installée, dans sa propre fenêtre : gardez-la ouverte, réduite si vous voulez."
        : "Ouvert dans un onglet : rien n’est rappelé si l’onglet est fermé. Installé, Horizon garde sa propre fenêtre.",
    ],
    [
      "Notifications",
      n === "granted",
      n === "granted"
        ? "Autorisées pour ce site. « Tester » ci-dessus en envoie une."
        : n === "denied"
          ? "Bloquées pour ce site : autorisez-les dans ses paramètres (icône à gauche de l’adresse)."
          : n === "default"
            ? "Pas encore autorisées : touchez « Autoriser » ci-dessus."
            : "Ce navigateur ne les propose pas.",
    ],
    ["Service worker", sw, sw ? "Actif : les notifications ont leurs boutons « C’est fait » et « Dans 5 min »." : "Inactif : les notifications partent quand même, sans leurs boutons. Rechargez la page."],
    [
      "En ce moment",
      i.moment === "travail" && !i.sourdine,
      i.sourdine?.motif === "sourdine"
        ? `En sourdine jusqu’à ${heure(i.sourdine.jusqua)} : aucun rappel.`
        : i.sourdine?.motif === "visio"
          ? "En visio : les rappels attendent la fin."
          : i.moment === "hors"
            ? `Hors de vos horaires : aucun rappel${reprise ? `, reprise à ${heure(reprise)}` : ""}.`
            : i.moment === "dejeuner"
              ? "Pause déjeuner : aucun rappel."
              : "Dans vos horaires : le temps d’écran est compté.",
    ],
    [
      "Depuis l’ouverture",
      d.echecs === 0,
      `${pluriel(d.notifications, "notification")} envoyée${d.notifications > 1 ? "s" : ""}${d.echecs ? `, ${d.echecs} refusée${d.echecs > 1 ? "s" : ""} par le système` : ""} ; ${pluriel(d.cartes, "rappel")} dans la fenêtre, quand elle était devant.`,
    ],
    [
      "Mise en veille",
      d.endormie === 0 && d.gels === 0,
      d.endormie || d.gels
        ? `Horizon a été endormi ${Math.max(d.endormie, d.gels)} fois${d.plusLongSommeil ? `, jusqu’à ${duree(Math.max(60, Math.round(d.plusLongSommeil / 60_000) * 60))}` : ""}, par le navigateur ou par la veille de l’ordinateur. Endormi, il ne peut rien rappeler, et ce temps compte comme une absence qui remet les compteurs à zéro. ${GARDER_EVEILLE[navigateur()]}`
        : "Aucune depuis l’ouverture de cette fenêtre. Si les rappels manquent quand Horizon est réduit, revenez voir ici après une heure de travail.",
    ],
  ];
  $("#diagnostic").innerHTML = lignes
    .map(([, ok]) => `<div data-etat="${ok ? "ok" : "alerte"}"><dt><svg class="i" aria-hidden="true"><use href="${ok ? "#i-coche" : "#i-info"}" /></svg><span></span></dt><dd></dd></div>`)
    .join("");
  $$<HTMLElement>("#diagnostic > div").forEach((div, k) => {
    ecrire($("dt span", div), lignes[k][0]);
    ecrire($("dd", div), lignes[k][2]);
  });
  minuterieDiagnostic = window.setTimeout(() => void majDiagnostic(), 5000);
}

function majPermissions() {
  void majDiagnostic();
  const n = etatNotifications();
  ecrire(
    $("#detail-notifications-reglage"),
    surIOS() || /Android/i.test(navigator.userAgent)
      ? "Sur téléphone et tablette, Horizon ne peut rien rappeler quand il n’est pas à l’écran : le système l’endort. Ouvert, il affiche le rappel dans sa fenêtre. Pour les rappels, gardez-le ouvert sur l’ordinateur."
      : n === "granted"
      ? "Autorisées : Horizon vous prévient quand sa fenêtre est réduite ou derrière une autre (devant, la carte s’affiche dans la fenêtre). Sa fenêtre doit rester ouverte."
      : n === "denied"
        ? "Bloquées : autorisez-les dans les paramètres du site (icône à gauche de l’adresse), sinon Horizon ne prévient que si sa fenêtre est devant."
        : n === "indisponible"
          ? "Ce navigateur ne les propose pas : Horizon ne prévient que si sa fenêtre est devant."
          : "Pour être prévenu quand la fenêtre d’Horizon est réduite ou derrière une autre.",
  );
  $("#reglage-notifications").hidden = n !== "default";
  $("#tester-notifications").hidden = n !== "granted";
  const d = infos().detection;
  ecrire(
    $("#detail-absence-reglage"),
    d === "active"
      ? "Session verrouillée ou aucune activité au clavier ni à la souris : les compteurs repartent à zéro. Seule une pause validée est comptée. Détection active."
      : d === "indisponible"
        ? "Ce navigateur ne sait pas détecter les absences (Edge et Chrome le font ; Brave désactive en principe cette fonction) : seule une mise en veille de l’ordinateur compte comme une pause."
        : "Autorisez la détection d’absence dans Aujourd’hui, Bienvenue, ou dans les paramètres du site. Sans elle, seule une mise en veille compte.",
  );
}

function rubrique(nom: string) {
  $$("[data-rubrique]").forEach((x) => (x.dataset.rubrique === nom ? x.setAttribute("aria-current", "true") : x.removeAttribute("aria-current")));
  $$<HTMLElement>("[data-rubrique-panneau]").forEach((p) => (p.hidden = p.dataset.rubriquePanneau !== nom));
  if (nom === "discretion") void majDiagnostic();
}

export function ouvrirRubrique(nom: string | undefined) {
  rubrique(nom && $$(`[data-rubrique="${nom}"]`).length ? nom : "rythmes");
}

function changer(modifier: (r: Reglages) => void) {
  modifierReglages(modifier);
  actualiser();
}

/** Version (spec 006) : le bouton cherche une mise à jour, puis l'applique quand elle est prête. */
function initialiserMaj() {
  const bouton = $<HTMLButtonElement>("#maj-rechercher");
  const afficher = () => {
    const etat = etatMaj();
    bouton.textContent = etat === "prete" ? "Mettre à jour" : "Rechercher une mise à jour";
    bouton.classList.toggle("bouton-primaire", etat === "prete");
    bouton.classList.toggle("bouton-secondaire", etat !== "prete");
    bouton.setAttribute("aria-disabled", String(majOccupee(etat)));
    ecrire($("#maj-etat"), TEXTES_MAJ[etat]);
  };
  abonnerMaj(afficher);
  afficher();
  bouton.addEventListener("click", () => void (etatMaj() === "prete" ? appliquerMaj() : rechercherMaj()));
}

export function initialiserReglages() {
  remplir();
  initialiserMaj();
  surReglages(remplir);
  ecouter((e) => {
    if (e.type === "maj" && !$('.vue[data-vue="reglages"]').hidden) majPermissions();
  });
  $$<HTMLButtonElement>("[data-rubrique]").forEach((b) => b.addEventListener("click", () => rubrique(b.dataset.rubrique!)));

  $(".reglages").addEventListener("change", (e) => {
    const champ = e.target as HTMLInputElement;
    if (!champ.dataset.reglage) return;
    const chemin = champ.dataset.reglage.split(".");
    if (champ.type === "time" && !champ.value) return;
    changer((r) => ecrireChemin(r, chemin, champ.type === "checkbox" ? champ.checked : champ.value));
  });

  $$<HTMLElement>(".reglages span[data-pas]").forEach((pas) =>
    pas.addEventListener("click", (e) => {
      const b = (e.target as Element).closest<HTMLButtonElement>("[data-delta]");
      if (!b) return;
      const [r, champ] = pas.dataset.pas!.split(".") as [Rythme, "tous" | "duree"];
      const [min, max, increment] = BORNES[r][champ];
      changer((x) => {
        x.rythmes[r][champ] = Math.min(max, Math.max(min, x.rythmes[r][champ] + Number(b.dataset.delta) * increment));
        x.prereglage = "perso";
      });
    }),
  );
  $$<HTMLButtonElement>("[data-prereglage]").forEach((b) =>
    b.addEventListener("click", () => {
      const p = b.dataset.prereglage as Prereglage;
      if (p === "perso") return;
      changer((x) => {
        x.prereglage = p;
        x.rythmes = structuredClone(PREREGLAGES[p]);
      });
    }),
  );
  $("#reglage-notifications").addEventListener("click", () => void demanderNotifications().then(majPermissions));
  $("#tester-notifications").addEventListener("click", async () => {
    const ok = await notificationTest();
    annoncer(
      ok
        ? "Notification d’essai envoyée. Rien ne s’affiche ? Sous Windows : Paramètres, Système, Notifications : autorisez votre navigateur (Edge, Chrome ou Brave), avec « Afficher les bannières de notification », et vérifiez « Ne pas déranger »."
        : "Le système a refusé la notification : vérifiez qu’elles sont autorisées pour ce site et pour votre navigateur.",
    );
  });

  $("#exporter").addEventListener("click", () => {
    const lien = document.createElement("a");
    lien.href = URL.createObjectURL(new Blob([exporter()], { type: "application/json" }));
    lien.download = `horizon-${new Date().toISOString().slice(0, 10)}.json`;
    lien.click();
    setTimeout(() => URL.revokeObjectURL(lien.href), 1000);
  });
  $<HTMLInputElement>("#importer").addEventListener("change", async (e) => {
    const fichier = (e.target as HTMLInputElement).files?.[0];
    if (!fichier) return;
    const ok = importer(await fichier.text());
    (e.target as HTMLInputElement).value = "";
    if (ok) {
      relireReglages();
      relireRetouches();
      actualiser();
    }
    annoncer(ok ? "Données importées." : "Ce fichier n’est pas un export d’Horizon : rien n’a été modifié.");
  });
  $("#effacer").addEventListener("click", () => {
    if (!confirm("Effacer le journal des pauses, les statistiques et le ressenti ? Les réglages sont gardés.")) return;
    effacerHistorique();
    actualiser();
    annoncer("Historique effacé.");
  });

  // Schémas retouchés (spec 005).
  const majSchemas = () => {
    const n = nombreRetouches();
    ecrire($("#schemas-nombre"), n === 0 ? "Aucun schéma retouché sur cet appareil." : n === 1 ? "1 schéma retouché sur cet appareil." : `${n} schémas retouchés sur cet appareil.`);
    $<HTMLButtonElement>("#schemas-exporter").disabled = n === 0;
    $<HTMLButtonElement>("#schemas-effacer").disabled = n === 0;
  };
  majSchemas();
  surSchemas(majSchemas);
  $("#schemas-exporter").addEventListener("click", () => {
    const maintenant = new Date();
    const lien = document.createElement("a");
    lien.href = URL.createObjectURL(new Blob([JSON.stringify(fichierSchemas(toutesRetouches(), maintenant), null, 1)], { type: "application/json" }));
    lien.download = nomFichierSchemas(maintenant);
    lien.click();
    setTimeout(() => URL.revokeObjectURL(lien.href), 1000);
  });
  $<HTMLInputElement>("#schemas-importer").addEventListener("change", async (e) => {
    const champ = e.target as HTMLInputElement;
    const fichier = champ.files?.[0];
    if (!fichier) return;
    let r = null;
    try {
      r = lireFichierSchemas(JSON.parse(await fichier.text()));
    } catch {
      r = null;
    }
    champ.value = "";
    if (r) fusionnerRetouches(r);
    annoncer(r ? `Schémas importés : ${Object.keys(r).length}.` : "Ce fichier n’est pas un export de schémas d’Horizon : rien n’a été modifié.");
  });
  $("#schemas-effacer").addEventListener("click", () => {
    if (!confirm("Effacer tous les schémas retouchés ? Les postures reprennent leur schéma d’origine.")) return;
    effacerRetouches();
    annoncer("Schémas retouchés effacés.");
  });
}
