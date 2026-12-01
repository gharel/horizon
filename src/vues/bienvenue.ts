// Bienvenue : installation, notifications, détection d'absence et lancement à l'ouverture de session.

import { bienvenueVue, marquerBienvenue } from "../donnees";
import { demanderDetection, demanderNotifications, ecouter, etatNotifications, infos } from "../moteur";
import { $, ecrire } from "../outils";
import { preparerSon } from "../son";

let invite: BeforeInstallPromptEvent | null = null;

const installee = () => matchMedia("(display-mode: standalone)").matches || matchMedia("(display-mode: window-controls-overlay)").matches;

function etape(nom: string, faite: boolean, possible = true) {
  const li = $(`[data-etape="${nom}"]`);
  $(".etape-faite", li).hidden = !faite;
  $("button", li).hidden = faite || !possible;
}

export function majBienvenue() {
  const carte = $("#bienvenue");
  carte.hidden = bienvenueVue();
  $("#bouton-installer").hidden = installee() || !invite;
  if (carte.hidden) return;
  etape("installer", installee(), !!invite);
  if (!installee() && !invite)
    ecrire($("#detail-installer"), "Dans Edge ou Chrome : menu du navigateur, « Installer Horizon ». Dans Brave : menu, « Enregistrer et partager », puis l’installation. Partout, l’icône d’installation de la barre d’adresse fait de même.");
  const n = etatNotifications();
  etape("notifications", n === "granted", n === "default");
  if (n === "denied") ecrire($("#detail-notifications"), "Bloquées : autorisez-les dans les paramètres du site (icône à gauche de l’adresse).");
  if (n === "indisponible") ecrire($("#detail-notifications"), "Ce navigateur ne les propose pas : Horizon ne prévient que si sa fenêtre est devant.");
  const d = infos().detection;
  etape("absence", d === "active", d === "a-autoriser");
  if (d === "indisponible") ecrire($("#detail-absence"), "Ce navigateur ne sait pas détecter les absences (Edge et Chrome le font ; Brave désactive en principe cette fonction) : seule une mise en veille compte comme une pause.");
  if (d === "refusee") ecrire($("#detail-absence"), "Refusée : autorisez « Détection d’inactivité » dans les paramètres du site pour compter vos absences.");
}

async function installer() {
  if (!invite) return;
  await invite.prompt();
  await invite.userChoice;
  invite = null;
  majBienvenue();
}

export function initialiserBienvenue() {
  addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    invite = e as BeforeInstallPromptEvent;
    majBienvenue();
  });
  addEventListener("appinstalled", () => {
    invite = null;
    majBienvenue();
  });
  ecouter((e) => {
    if (e.type === "maj") majBienvenue();
  });
  $("#etape-installer").addEventListener("click", () => void installer());
  $("#bouton-installer").addEventListener("click", () => void installer());
  $("#etape-notifications").addEventListener("click", () => {
    preparerSon();
    void demanderNotifications();
  });
  $("#etape-absence").addEventListener("click", () => {
    preparerSon();
    void demanderDetection();
  });
  $("#bienvenue-ok").addEventListener("click", () => {
    marquerBienvenue();
    majBienvenue();
  });
  majBienvenue();
}
