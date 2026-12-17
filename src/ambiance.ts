// Ce qui joue en fond (sons et instruments) : description, pause et reprise, arrêt automatique (avec
// endormissement), mélanges enregistrés, et commandes de l'écran verrouillé et des touches multimédia (Media
// Session). Les fondus passent par le bus d'ambiance de son.ts ; la logique pure est dans src/coeur/ambiance.ts.

import { courbeEndormissement, lireMelanges, nomLibre, type Melange } from "./coeur/ambiance";
import { INSTRUMENTS, type Jouable } from "./instruments";
import { ecrireStockage, lire } from "./outils";
import { contexteAudio, declarerAmbiance, niveauAmbiance, preparerSon } from "./son";
import { SONS, arreterSon, demarrerSon, reglerVolume, sonsActifs, surSons, toutArreter, volumeDe } from "./sons";

const ecouteurs = new Set<() => void>();
export function surAmbiance(e: () => void) {
  ecouteurs.add(e);
}

const instrument = (id: string) => INSTRUMENTS.find((i) => i.def.id === id);
export const instrumentsEnCours = (): Jouable[] => INSTRUMENTS.filter((i) => i.lance());
export const joue = () => sonsActifs().length > 0 || instrumentsEnCours().length > 0;

// ---------- Pause et reprise ----------

let enPause: { sons: string[]; instruments: string[] } | null = null;
export const estEnPause = () => enPause !== null;
/** Pendant qu'on arrête plusieurs éléments d'un coup, les avis intermédiaires sont ignorés. */
let occupe = false;
function enBloc(f: () => void) {
  occupe = true;
  try {
    f();
  } finally {
    occupe = false;
  }
}

/** « Pluie, Feu de cheminée, Handpan » : ce qui joue, ou ce qui reprendra. */
export function description(): string {
  const sons = enPause?.sons ?? sonsActifs();
  const ins = enPause?.instruments ?? instrumentsEnCours().map((i) => i.def.id);
  return [...sons.map((id) => SONS.find((s) => s.id === id)?.nom), ...ins.map((id) => instrument(id)?.def.nom)].filter(Boolean).join(", ");
}

/** Écran où l'on règle ce qui joue (le premier concerné). */
export const ecranDeLAmbiance = () => ((enPause?.sons ?? sonsActifs()).length ? "sons" : "instruments");

export function mettreEnPause() {
  if (!joue()) return;
  enPause = { sons: sonsActifs(), instruments: instrumentsEnCours().map((i) => i.def.id) };
  annulerArret();
  enBloc(() => {
    toutArreter(0.8);
    instrumentsEnCours().forEach((i) => i.arreter(0.8));
  });
  notifier();
}

export async function reprendre() {
  if (!enPause) return;
  const p = enPause;
  enPause = null;
  preparerSon();
  await Promise.all([...p.sons.map((id) => demarrerSon(id)), ...p.instruments.map((id) => instrument(id)?.lancer())]);
  notifier();
}

/** Arrête les sons et les instruments, et oublie une pause en cours. */
export function toutArreterAmbiance(fondu = 0.8) {
  enPause = null;
  annulerArret();
  enBloc(() => {
    toutArreter(fondu);
    instrumentsEnCours().forEach((i) => i.arreter(fondu));
  });
  notifier();
}

// ---------- Arrêt automatique et endormissement ----------

let choix = { minutes: 0, endormir: lire<boolean>("horizon:endormir", false) };
let arret: { fin: number; endormir: boolean; minuterie: number } | null = null;
export const choixArret = () => ({ ...choix });
/** Durée personnalisée (« Autre… »), retenue sur l'appareil. */
export const dureePerso = () => lire<number | null>("horizon:arret-perso", null);
export const arretPrevu = () => (arret ? { fin: arret.fin, endormir: arret.endormir } : null);

/**
 * Arrêt de tout ce qui joue dans `minutes` (0 : sans fin). Simple : un fondu de 10 s à la fin. Endormissement :
 * le volume baisse peu à peu sur toute la durée et les instruments passent au rythme le plus calme. Choisi sans
 * rien qui joue, il partira avec le premier son.
 */
export function programmerArret(minutes: number, endormir = choix.endormir) {
  choix = { minutes, endormir };
  ecrireStockage("horizon:endormir", endormir);
  annulerArret();
  if (minutes > 0 && joue()) demarrerArret();
  notifier();
}

/** Durée personnalisée : retenue, puis programmée comme les autres. */
export function programmerArretPerso(minutes: number) {
  ecrireStockage("horizon:arret-perso", minutes);
  programmerArret(minutes);
}

/** Recommence l'arrêt prévu à partir de maintenant (même durée, même endormissement). */
export function recommencerArret() {
  if (choix.minutes > 0) programmerArret(choix.minutes, choix.endormir);
}

function demarrerArret() {
  const ctx = contexteAudio();
  const n = niveauAmbiance();
  if (!ctx || !n || !choix.minutes) return;
  // Un seul minuteur à la fois : l'ancien est oublié avant d'en poser un autre.
  if (arret) clearTimeout(arret.minuterie);
  const d = choix.minutes * 60;
  // Le volume remonte en une demi-seconde (après un endormissement recommencé, il était déjà baissé).
  const t = ctx.currentTime + 0.5;
  n.gain.cancelScheduledValues(ctx.currentTime);
  n.gain.setValueAtTime(n.gain.value, ctx.currentTime);
  n.gain.linearRampToValueAtTime(1, t);
  if (choix.endormir) {
    // Quarante paliers en rampes linéaires (une courbe ne s'annulerait pas proprement en cours de route).
    const c = courbeEndormissement(41);
    for (let i = 1; i < c.length; i++) n.gain.linearRampToValueAtTime(c[i], t + (d * i) / (c.length - 1));
    // Sans avis : ralentir prévient l'ambiance, qui relancerait un arrêt pendant qu'on le pose.
    enBloc(() => INSTRUMENTS.forEach((i) => i.ralentir(true)));
  } else {
    n.gain.setValueAtTime(1, t + Math.max(0, d - 10));
    n.gain.linearRampToValueAtTime(0, t + d);
  }
  arret = { fin: Date.now() + d * 1000, endormir: choix.endormir, minuterie: window.setTimeout(() => toutArreterAmbiance(0.1), d * 1000) };
}

function annulerArret() {
  if (!arret) return;
  clearTimeout(arret.minuterie);
  const etait = arret;
  arret = null;
  if (etait.endormir) enBloc(() => INSTRUMENTS.forEach((i) => i.ralentir(false)));
  const ctx = contexteAudio();
  const n = niveauAmbiance();
  if (ctx && n) {
    n.gain.cancelScheduledValues(ctx.currentTime);
    n.gain.setValueAtTime(n.gain.value, ctx.currentTime);
    n.gain.linearRampToValueAtTime(1, ctx.currentTime + 0.5);
  }
}

function retablirNiveau() {
  const ctx = contexteAudio();
  const n = niveauAmbiance();
  if (!ctx || !n) return;
  n.gain.cancelScheduledValues(ctx.currentTime);
  n.gain.setValueAtTime(1, ctx.currentTime);
}

// ---------- Mélanges ----------

const CLE_MELANGES = "horizon:melanges";

/** Quelques mélanges tout prêts. */
export const MELANGES_PRETS: Melange[] = [
  { id: "pret-pluie-feu", nom: "Pluie au coin du feu", sons: { pluie: 0.5, feu: 0.6 }, instruments: [] },
  { id: "pret-foret-nuit", nom: "Forêt la nuit", sons: { nuit: 0.6, grenouilles: 0.35, feuillage: 0.35 }, instruments: [] },
  { id: "pret-mer", nom: "Bord de mer", sons: { vagues: 0.7, vent: 0.3 }, instruments: [] },
  { id: "pret-cafe", nom: "Café studieux", sons: { cafe: 0.6, pluie: 0.3 }, instruments: [] },
  { id: "pret-temple", nom: "Temple", sons: { vent: 0.25 }, instruments: ["bols"] },
  { id: "pret-jardin", nom: "Jardin zen", sons: { riviere: 0.4, bambou: 0.45 }, instruments: ["kalimba"] },
];

export const mesMelanges = () =>
  lireMelanges(
    lire<unknown>(CLE_MELANGES, []),
    new Set(SONS.map((s) => s.id)),
    new Set(INSTRUMENTS.map((i) => i.def.id)),
  );

export const nomPropose = () => nomLibre(mesMelanges().map((m) => m.nom));

/** Enregistre ce qui joue (sons, volumes, instruments) sous un nom. */
export function enregistrerMelange(nom: string): Melange | null {
  if (!joue()) return null;
  const m: Melange = {
    id: `m-${Date.now().toString(36)}`,
    nom: nom.trim().slice(0, 40) || nomPropose(),
    sons: Object.fromEntries(sonsActifs().map((id) => [id, volumeDe(id)])),
    instruments: instrumentsEnCours().map((i) => i.def.id),
  };
  ecrireStockage(CLE_MELANGES, [...mesMelanges(), m]);
  notifier();
  return m;
}

export function supprimerMelange(id: string) {
  ecrireStockage(
    CLE_MELANGES,
    mesMelanges().filter((m) => m.id !== id),
  );
  notifier();
}

/** Le mélange joue-t-il exactement (mêmes sons, mêmes instruments) ? */
export function melangeJoue(m: Melange): boolean {
  const sons = sonsActifs();
  const ins = instrumentsEnCours().map((i) => i.def.id);
  const memes = (a: string[], b: string[]) => a.length === b.length && a.every((x) => b.includes(x));
  return joue() && memes(sons, Object.keys(m.sons)) && memes(ins, m.instruments);
}

/** Remplace ce qui joue par le mélange (volumes compris). Renvoie false si rien n'a pu être lancé. */
export async function jouerMelange(m: Melange): Promise<boolean> {
  preparerSon();
  enPause = null;
  enBloc(() => {
    sonsActifs()
      .filter((id) => !(id in m.sons))
      .forEach((id) => arreterSon(id));
    instrumentsEnCours()
      .filter((i) => !m.instruments.includes(i.def.id))
      .forEach((i) => i.arreter());
  });
  Object.entries(m.sons).forEach(([id, v]) => reglerVolume(id, v));
  const lances = await Promise.all([...Object.keys(m.sons).map((id) => demarrerSon(id)), ...m.instruments.map((id) => instrument(id)?.lancer() ?? Promise.resolve(false))]);
  notifier();
  return lances.some(Boolean);
}

// ---------- Commandes de l'écran verrouillé, touches multimédia ----------

let derniereDescription = "";

function majMedia() {
  const etat = joue() ? "lecture" : enPause ? "pause" : null;
  declarerAmbiance(etat);
  if (!("mediaSession" in navigator)) return;
  const ms = navigator.mediaSession;
  if (!etat) {
    ms.metadata = null;
    ms.playbackState = "none";
    derniereDescription = "";
    return;
  }
  const texte = description();
  if (texte !== derniereDescription && "MediaMetadata" in window) {
    derniereDescription = texte;
    ms.metadata = new MediaMetadata({
      title: texte,
      artist: "Horizon",
      album: "Ambiance",
      artwork: [
        { src: "icones/icone-192.png", sizes: "192x192", type: "image/png" },
        { src: "icones/icone-512.png", sizes: "512x512", type: "image/png" },
      ],
    });
  }
  ms.playbackState = etat === "lecture" ? "playing" : "paused";
}

// ---------- Suivi ----------

let jouait = false;

function notifier() {
  if (occupe) return;
  const maintenant = joue();
  if (maintenant && !enPause && !arret && choix.minutes > 0) demarrerArret();
  if (!maintenant && arret) annulerArret();
  // Plus rien ne joue : le volume repart entier pour la prochaine écoute.
  if (!maintenant && !arret) retablirNiveau();
  // Tout s'est arrêté (pas une pause) : la prochaine écoute repart sans arrêt automatique.
  if (jouait && !maintenant && !enPause) choix = { ...choix, minutes: 0 };
  if (maintenant && enPause) enPause = null;
  jouait = maintenant;
  majMedia();
  ecouteurs.forEach((e) => e());
}

export function initialiserAmbiance() {
  surSons(notifier);
  INSTRUMENTS.forEach((i) => i.sur(notifier));
  if ("mediaSession" in navigator) {
    const ms = navigator.mediaSession;
    const action = (nom: MediaSessionAction, f: () => void) => {
      try {
        ms.setActionHandler(nom, f);
      } catch {
        // Action inconnue de ce navigateur.
      }
    };
    action("play", () => void reprendre());
    action("pause", mettreEnPause);
    action("stop", () => toutArreterAmbiance());
  }
}
