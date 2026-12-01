// Réglages : chaque champ marqué data-reglage ou data-pas est relié à l'objet Reglages et enregistré aussitôt.

import type { Rythme } from "../coeur/planificateur";
import { BORNES, effacerHistorique, exporter, importer, PREREGLAGES, type Prereglage, type Reglages } from "../donnees";
import { modifierReglages, reglages, relireReglages, surReglages } from "../etat-app";
import { actualiser, demanderNotifications, ecouter, etatNotifications, infos } from "../moteur";
import { $, $$, duree, ecrire } from "../outils";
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
  $$<HTMLElement>("[data-pas]").forEach((pas) => {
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

function majPermissions() {
  const n = etatNotifications();
  ecrire(
    $("#detail-notifications-reglage"),
    n === "granted"
      ? "Autorisées : Horizon vous prévient même quand sa fenêtre est réduite."
      : n === "denied"
        ? "Bloquées : autorisez-les dans les paramètres du site (icône à gauche de l’adresse), sinon Horizon ne prévient que si sa fenêtre est devant."
        : n === "indisponible"
          ? "Ce navigateur ne les propose pas : Horizon ne prévient que si sa fenêtre est devant."
          : "Pour être prévenu quand la fenêtre d’Horizon est réduite ou derrière une autre.",
  );
  $("#reglage-notifications").hidden = n !== "default";
  const d = infos().detection;
  ecrire(
    $("#detail-absence-reglage"),
    d === "active"
      ? "Session verrouillée ou aucune activité au clavier ni à la souris : les compteurs repartent à zéro. Détection active."
      : d === "indisponible"
        ? "Ce navigateur ne sait pas détecter les absences (Edge et Chrome le font ; Brave désactive en principe cette fonction) : seule une mise en veille de l’ordinateur compte comme une pause."
        : "Autorisez la détection d’absence dans Aujourd’hui, Bienvenue, ou dans les paramètres du site. Sans elle, seule une mise en veille compte.",
  );
}

function rubrique(nom: string) {
  $$("[data-rubrique]").forEach((x) => (x.dataset.rubrique === nom ? x.setAttribute("aria-current", "true") : x.removeAttribute("aria-current")));
  $$<HTMLElement>("[data-rubrique-panneau]").forEach((p) => (p.hidden = p.dataset.rubriquePanneau !== nom));
}

export function ouvrirRubrique(nom: string | undefined) {
  rubrique(nom && $$(`[data-rubrique="${nom}"]`).length ? nom : "rythmes");
}

function changer(modifier: (r: Reglages) => void) {
  modifierReglages(modifier);
  actualiser();
}

export function initialiserReglages() {
  remplir();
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

  $$<HTMLElement>("[data-pas]").forEach((pas) =>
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
}
