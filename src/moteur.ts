// Moteur : fait tourner le planificateur, lit la présence (API de détection d'inactivité), envoie les notifications.
// Seul module qui touche à l'horloge réelle et aux API du navigateur liées aux rappels.

import { etatInitial, echeances, lancer, repondre as repondrePlan, tic, TROU, type Contexte, type Etat, type Reponse, type Rythme, type Sortie } from "./coeur/planificateur";
import { ajouterAuJournal, chargerEtat, chargerSourdine, enregistrerEtat, enregistrerSourdine, momentDe, noterJour, type Moment, type Sourdine } from "./donnees";
import { NOMS, reglages, regles } from "./etat-app";
import { duree } from "./outils";

export type Evenement =
  | { type: "maj" }
  | { type: "rappel"; rythme: Rythme; manuel: boolean }
  | { type: "fin"; rythme: Rythme; issue: string; manuel: boolean };

const ecouteurs = new Set<(e: Evenement) => void>();
export const ecouter = (f: (e: Evenement) => void) => ecouteurs.add(f);
const emettre = (e: Evenement) => ecouteurs.forEach((f) => f(e));

let etat: Etat = chargerEtat() ?? etatInitial();
let sourdine: Sourdine | null = chargerSourdine();

// ---------- Diagnostic (Réglages, « Vérifier les rappels ») ----------
// Ce que voit cette fenêtre depuis son ouverture : rappels envoyés, et moments où le navigateur l'a endormie
// (minuteurs arrêtés plus de 3 min : le trou compte alors comme une absence et remet les compteurs à zéro).

const diag = { depuis: Date.now(), notifications: 0, echecs: 0, cartes: 0, endormie: 0, plusLongSommeil: 0, gels: 0 };
/** La page était-elle cachée (réduite, derrière, autre onglet) au dernier tic ? */
let cacheeAuDernierTic = false;
export const diagnostic = () => ({ ...diag });
document.addEventListener("freeze", () => (diag.gels += 1));

// ---------- Présence ----------

export type Detection = "indisponible" | "a-autoriser" | "refusee" | "active";
let detection: Detection = "IdleDetector" in window ? "a-autoriser" : "indisponible";
const presence: { present: boolean; absentDepuis?: number } = { present: true };
const SEUIL = 60_000;

async function demarrerDetecteur() {
  try {
    const detecteur = new IdleDetector();
    detecteur.addEventListener("change", () => {
      const present = detecteur.userState === "active" && detecteur.screenState === "unlocked";
      if (present === presence.present) return;
      presence.present = present;
      presence.absentDepuis = present ? undefined : Date.now() - (detecteur.screenState === "locked" ? 0 : SEUIL);
      boucle();
    });
    await detecteur.start({ threshold: SEUIL });
    detection = "active";
  } catch {
    detection = "refusee";
  }
  emettre({ type: "maj" });
}

async function verifierDetection() {
  if (detection === "indisponible") return;
  try {
    const p = await navigator.permissions.query({ name: "idle-detection" as PermissionName });
    if (p.state === "granted") await demarrerDetecteur();
    else if (p.state === "denied") detection = "refusee";
  } catch {
    // Permission inconnue de ce navigateur : on attend une demande explicite.
  }
}

/** Doit être appelé lors d'un clic : le navigateur demande l'autorisation. */
export async function demanderDetection() {
  if (detection === "indisponible") return;
  try {
    const reponse = await IdleDetector.requestPermission();
    if (reponse === "granted") await demarrerDetecteur();
    else detection = "refusee";
  } catch {
    detection = "refusee";
  }
  emettre({ type: "maj" });
}

// ---------- Notifications ----------

export type EtatNotifications = "indisponible" | NotificationPermission;
export const etatNotifications = (): EtatNotifications => ("Notification" in window ? Notification.permission : "indisponible");

export async function demanderNotifications() {
  if (!("Notification" in window)) return;
  await Notification.requestPermission();
  emettre({ type: "maj" });
}

// Chaque rappel a sa propre étiquette. Avec une étiquette commune, la nouvelle notification remplace l'ancienne,
// restée dans le centre de notifications de Windows, sans afficher de bannière (constaté dans Brave) : seule la
// première se voyait. Les anciennes sont fermées avant d'afficher la nouvelle.
const TAG = "horizon-rappel";
const etiquette = () => `${TAG}-${Date.now()}`;

function textesNotification(r: Rythme): [string, string] {
  const d = duree(reglages.rythmes[r].duree);
  if (r === "yeux") return [`${NOMS.yeux} · ${d}`, "Posez les yeux sur le point le plus lointain, clignez lentement. Un son marquera la fin."];
  if (r === "bouger") return [`${NOMS.bouger} · ${d}`, "Levez-vous et bougez un peu. Partir sans rien toucher suffit : l’absence compte comme une pause."];
  return [`${NOMS.pause} · ${d}`, "Quittez l’écran pour de bon : marcher, sortir, boire, parler à quelqu’un."];
}

type OptionsNotification = NotificationOptions & { renotify?: boolean; requireInteraction?: boolean; actions?: { action: string; title: string }[] };

/**
 * Affiche une notification : par le service worker (avec les boutons « C'est fait », « Dans 5 min ») s'il est
 * actif, sinon par la page. Si le service worker refuse, on retente par la page, sans les boutons.
 * Renvoie false si rien n'a pu être affiché.
 */
async function afficherNotification(titre: string, options: OptionsNotification, avecActions: boolean): Promise<boolean> {
  if (etatNotifications() !== "granted") return false;
  try {
    const enregistrement = await navigator.serviceWorker?.getRegistration();
    if (enregistrement?.active) {
      const actions = avecActions
        ? [
            { action: "fait", title: "C’est fait" },
            { action: "reporter", title: "Dans 5 min" },
          ]
        : undefined;
      const avec: OptionsNotification = { ...options, actions };
      await enregistrement.showNotification(titre, avec);
      return true;
    }
  } catch {
    // Le service worker refuse : on passe par la page.
  }
  try {
    new Notification(titre, options);
    return true;
  } catch {
    // Refusée par le système : la carte dans la fenêtre reste.
    return false;
  }
}

async function notifier(r: Rythme) {
  const [titre, corps] = textesNotification(r);
  await fermerNotifications();
  const ok = await afficherNotification(
    titre,
    {
      body: corps,
      tag: etiquette(),
      requireInteraction: r !== "yeux",
      silent: !reglages.sons,
      icon: "icones/icone-192.png",
      badge: "icones/badge-96.png",
      lang: "fr",
      data: { rythme: r },
    },
    true,
  );
  if (ok) diag.notifications += 1;
  else diag.echecs += 1;
}

/** Notification d'essai (Réglages) : pour vérifier que le système l'affiche. */
export function notificationTest(): Promise<boolean> {
  return afficherNotification(
    "Horizon · essai",
    {
      body: "Si vous lisez ceci, Horizon pourra vous prévenir quand sa fenêtre est réduite ou derrière une autre.",
      tag: "horizon-essai",
      icon: "icones/icone-192.png",
      badge: "icones/badge-96.png",
      lang: "fr",
      silent: !reglages.sons,
    },
    false,
  );
}

async function fermerNotifications() {
  try {
    const enregistrement = await navigator.serviceWorker?.getRegistration();
    for (const n of (await enregistrement?.getNotifications()) ?? []) if (n.tag.startsWith(TAG)) n.close();
  } catch {
    // Rien à fermer.
  }
}

function badge(actif: boolean) {
  const nav = navigator as Navigator & { setAppBadge?: () => Promise<void>; clearAppBadge?: () => Promise<void> };
  (actif ? nav.setAppBadge?.() : nav.clearAppBadge?.())?.catch(() => {});
}

// ---------- Boucle ----------

function contexte(t: number): Contexte & { moment: Moment } {
  if (sourdine && sourdine.jusqua <= t) {
    sourdine = null;
    enregistrerSourdine(null);
  }
  const moment = momentDe(t, reglages);
  return {
    maintenant: t,
    present: presence.present,
    absentDepuis: presence.absentDepuis,
    compte: moment === "travail" && sourdine?.motif !== "sourdine",
    interruptible: sourdine?.motif !== "visio",
    moment,
  };
}

function traiter(sorties: Sortie[]) {
  for (const s of sorties) {
    if (s.type === "rappel") {
      badge(true);
      emettre({ type: "rappel", rythme: s.rythme, manuel: false });
      if (!document.hasFocus()) void notifier(s.rythme);
      else diag.cartes += 1;
    } else if (s.type === "issue") {
      ajouterAuJournal({ t: s.t, k: s.rythme, issue: s.issue, manuel: s.manuel || undefined });
      badge(false);
      void fermerNotifications();
      emettre({ type: "fin", rythme: s.rythme, issue: s.issue, manuel: s.manuel });
    } else if (s.type === "absence") {
      ajouterAuJournal({ t: s.debut, k: "absence", fin: s.fin });
    } else if (s.type === "annule") {
      badge(false);
      void fermerNotifications();
      emettre({ type: "fin", rythme: s.rythme, issue: "annule", manuel: false });
    }
  }
}

function boucle() {
  const t = Date.now();
  const ctx = contexte(t);
  const ecart = etat.dernierTic === null ? 0 : t - etat.dernierTic;
  // Plus de 3 min sans tic, la page étant cachée : le navigateur l'a endormie (ou l'ordinateur s'est mis en veille).
  if (etat.dernierTic !== null && etat.dernierTic >= diag.depuis && ecart > TROU && cacheeAuDernierTic) {
    diag.endormie += 1;
    diag.plusLongSommeil = Math.max(diag.plusLongSommeil, ecart);
  }
  const compte = ctx.present && ctx.compte && etat.absentDepuis === null && ecart <= TROU;
  const res = tic(etat, ctx, regles());
  etat = res.etat;
  traiter(res.sorties);
  if (ctx.moment !== "hors") noterJour(t, etat.sansPause, compte ? ecart / 1000 : 0);
  enregistrerEtat(etat);
  cacheeAuDernierTic = document.hidden;
  emettre({ type: "maj" });
}

export function demarrer() {
  void verifierDetection();
  boucle();
  setInterval(boucle, 10_000);
  document.addEventListener("visibilitychange", boucle);
  // Réponse depuis une notification (service worker).
  navigator.serviceWorker?.addEventListener("message", (e) => {
    const m = e.data as { type?: string; action?: string };
    if (m?.type !== "notification") return;
    if (m.action === "fait" || m.action === "reporter") repondre(m.action);
    else emettre({ type: "maj" });
  });
  // Un rappel en attente au rechargement : on le réaffiche.
  if (etat.enCours) emettre({ type: "rappel", rythme: etat.enCours.rythme, manuel: etat.enCours.manuel });
}

// ---------- Actions ----------

export function repondre(reponse: Reponse) {
  const res = repondrePlan(etat, reponse, Date.now(), regles());
  etat = res.etat;
  traiter(res.sorties);
  enregistrerEtat(etat);
  emettre({ type: "maj" });
}

/**
 * Une séance guidée finie (2 min ou plus) compte comme une pause active faite : les compteurs du regard au loin et
 * de la pause active repartent à zéro. Un rappel de pause active ou de regard en cours est réglé du même coup ;
 * une vraie pause en cours, elle, reste à faire.
 */
export function seanceFaite() {
  const t = Date.now();
  if (etat.enCours?.rythme === "pause") return;
  if (!etat.enCours) etat = lancer(etat, "bouger", t);
  const res = repondrePlan(etat, "fait", t, regles());
  etat = res.etat;
  traiter(res.sorties);
  enregistrerEtat(etat);
  emettre({ type: "maj" });
}

export function pauseMaintenant(r: Rythme = "bouger") {
  etat = lancer(etat, r, Date.now());
  enregistrerEtat(etat);
  badge(true);
  emettre({ type: "rappel", rythme: r, manuel: true });
}

export function mettreEnSourdine(jusqua: number, motif: Sourdine["motif"]) {
  sourdine = { jusqua, motif };
  enregistrerSourdine(sourdine);
  boucle();
}

export function reprendre() {
  sourdine = null;
  enregistrerSourdine(null);
  boucle();
}

/** Recalcule tout de suite (après un changement de réglage). */
export const actualiser = () => boucle();

export function infos() {
  const t = Date.now();
  return {
    t,
    etat,
    ...echeances(etat, regles(), t),
    moment: momentDe(t, reglages),
    sourdine,
    present: presence.present,
    detection,
  };
}
