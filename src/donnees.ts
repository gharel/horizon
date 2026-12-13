// Données d'Horizon, toutes dans le stockage local du navigateur : rien ne quitte l'appareil.

import type { Etat, Issue, Regles, Rythme } from "./coeur/planificateur";
import { cleJour, ecrireStockage, lire, minutesDe } from "./outils";
import { retouchesValides, type Retouches } from "./coeur/schemas-fichier";

export type Prereglage = "doux" | "recommande" | "soutenu" | "perso";

export interface Reglages {
  version: 1;
  prereglage: Prereglage;
  rythmes: Regles["rythmes"];
  programmes: { nuque: boolean; dosTronc: boolean; clignement: boolean };
  equipement: { elastique: boolean; assisDebout: boolean; ecranSepare: boolean; siegeReglable: boolean; reposePieds: boolean; escaliers: boolean; exterieur: boolean };
  activites: { marcher: boolean; escaliers: boolean; dehors: boolean; respirer: boolean; parler: boolean; eau: boolean; aerer: boolean };
  moments: { matin: boolean; dejeuner: boolean; finJournee: boolean };
  discretion: { absence: boolean; strict: boolean };
  /** Index 0 = dimanche, comme Date.getDay(). */
  horaires: { jours: boolean[]; debut: string; fin: string; dejeunerDebut: string; dejeunerFin: string };
  sons: boolean;
  /** Voix guidée dans Méditer. */
  voix: boolean;
  /** Consignes dites à voix haute dans Respirer. */
  voixSouffle: boolean;
}

/**
 * Doux : moins d'interruptions, chacune plus longue. Soutenu : des pauses fréquentes et courtes, que le HSE
 * juge meilleures que des pauses longues et rares (docs/RECHERCHE.md, § 8).
 */
export const PREREGLAGES: Record<Exclude<Prereglage, "perso">, Regles["rythmes"]> = {
  doux: { yeux: { tous: 1800, duree: 30 }, bouger: { tous: 3600, duree: 300 }, pause: { tous: 9000, duree: 1200 } },
  recommande: { yeux: { tous: 1200, duree: 20 }, bouger: { tous: 2400, duree: 180 }, pause: { tous: 7200, duree: 900 } },
  soutenu: { yeux: { tous: 600, duree: 20 }, bouger: { tous: 1200, duree: 120 }, pause: { tous: 3600, duree: 600 } },
};

/** Bornes des réglages (docs/PLAN.md, § 5) : [min, max, pas], en secondes. */
export const BORNES: Record<Rythme, { tous: [number, number, number]; duree: [number, number, number] }> = {
  yeux: { tous: [600, 3600, 300], duree: [20, 60, 10] },
  bouger: { tous: [1200, 5400, 300], duree: [60, 600, 60] },
  pause: { tous: [3600, 14400, 900], duree: [300, 1800, 300] },
};

export function reglagesParDefaut(): Reglages {
  return {
    version: 1,
    prereglage: "recommande",
    rythmes: structuredClone(PREREGLAGES.recommande),
    programmes: { nuque: true, dosTronc: false, clignement: false },
    equipement: { elastique: false, assisDebout: false, ecranSepare: false, siegeReglable: false, reposePieds: false, escaliers: false, exterieur: true },
    activites: { marcher: true, escaliers: false, dehors: true, respirer: true, parler: true, eau: true, aerer: false },
    moments: { matin: true, dejeuner: true, finJournee: false },
    discretion: { absence: true, strict: false },
    horaires: { jours: [false, true, true, true, true, true, false], debut: "08:00", fin: "17:00", dejeunerDebut: "12:00", dejeunerFin: "13:00" },
    sons: true,
    voix: true,
    voixSouffle: false,
  };
}

/** Fusionne un objet lu (ancien, partiel ou importé) avec les valeurs par défaut, en gardant les seuls types attendus. */
function fusionner<T>(defaut: T, lu: unknown): T {
  if (Array.isArray(defaut)) {
    return (Array.isArray(lu) && lu.length === defaut.length ? defaut.map((d, i) => fusionner(d, lu[i])) : defaut) as T;
  }
  if (defaut && typeof defaut === "object") {
    const sortie = { ...defaut } as Record<string, unknown>;
    const source = lu && typeof lu === "object" ? (lu as Record<string, unknown>) : {};
    for (const k of Object.keys(sortie)) sortie[k] = fusionner(sortie[k], source[k]);
    return sortie as T;
  }
  return (typeof lu === typeof defaut ? lu : defaut) as T;
}

const CLES = {
  reglages: "horizon:reglages",
  etat: "horizon:etat",
  journal: "horizon:journal",
  jours: "horizon:jours",
  ressenti: "horizon:ressenti",
  poste: "horizon:poste",
  sourdine: "horizon:sourdine",
  bienvenue: "horizon:bienvenue",
  schemas: "horizon:schemas",
} as const;

export function chargerReglages(): Reglages {
  const r = fusionner(reglagesParDefaut(), lire(CLES.reglages, null));
  // Horaires par défaut passés de 7 h 30 à 17 h 30 (déjeuner jusqu'à 13 h 30) à 8 h à 17 h (déjeuner jusqu'à 13 h) :
  // des horaires restés exactement sur les anciennes valeurs n'ont jamais été choisis, ils suivent le nouveau défaut.
  const h = r.horaires;
  if (h.debut === "07:30" && h.fin === "17:30" && h.dejeunerDebut === "12:00" && h.dejeunerFin === "13:30") {
    const d = reglagesParDefaut().horaires;
    Object.assign(h, { debut: d.debut, fin: d.fin, dejeunerFin: d.dejeunerFin });
  }
  // Un préréglage nommé vaut ses valeurs du moment : s'il change dans une version, les rythmes suivent.
  if (r.prereglage !== "perso") r.rythmes = structuredClone(PREREGLAGES[r.prereglage]);
  return r;
}
export function enregistrerReglages(r: Reglages) {
  ecrireStockage(CLES.reglages, r);
}

export function chargerEtat(): Etat | null {
  return lire<Etat | null>(CLES.etat, null);
}
export function enregistrerEtat(e: Etat) {
  ecrireStockage(CLES.etat, e);
}

// ---------- Journal : ce qui s'est passé, pour la frise et le bilan ----------

export type Entree =
  | { t: number; k: Rythme; issue: Issue; manuel?: boolean }
  | { t: number; k: "absence"; fin: number }
  | { t: number; k: "seance"; id: string; programme?: "nuque" | "dosTronc" };

const GARDER_JOURS = 400;

export function chargerJournal(): Entree[] {
  const j = lire<Entree[]>(CLES.journal, []);
  return Array.isArray(j) ? j : [];
}
export function ajouterAuJournal(e: Entree) {
  const limite = Date.now() - GARDER_JOURS * 86400000;
  const journal = chargerJournal().filter((x) => x.t >= limite);
  journal.push(e);
  ecrireStockage(CLES.journal, journal);
}

export interface Jour {
  /** Plus longue période sans pause, en secondes. */
  plusLong: number;
  /** Temps actif compté, en secondes. */
  actif: number;
}
export function chargerJours(): Record<string, Jour> {
  return lire<Record<string, Jour>>(CLES.jours, {});
}
export function noterJour(t: number, sansPause: number, actif: number) {
  const jours = chargerJours();
  const cle = cleJour(t);
  const j = jours[cle] ?? { plusLong: 0, actif: 0 };
  j.plusLong = Math.max(j.plusLong, Math.round(sansPause));
  j.actif = Math.round(j.actif + actif);
  jours[cle] = j;
  ecrireStockage(CLES.jours, jours);
}

// ---------- Ressenti hebdomadaire, poste, sourdine, bienvenue ----------

export interface Ressenti {
  yeux: number;
  nuque: number;
  dos: number;
}
export function chargerRessentis(): Record<string, Ressenti> {
  return lire<Record<string, Ressenti>>(CLES.ressenti, {});
}
export function enregistrerRessenti(semaine: string, r: Ressenti) {
  const tout = chargerRessentis();
  tout[semaine] = r;
  ecrireStockage(CLES.ressenti, tout);
}

export function chargerPoste(): number[] {
  return lire<number[]>(CLES.poste, []);
}
export function enregistrerPoste(cases: number[]) {
  ecrireStockage(CLES.poste, cases);
}

export interface Sourdine {
  jusqua: number;
  motif: "sourdine" | "visio";
}
export function chargerSourdine(): Sourdine | null {
  const s = lire<Sourdine | null>(CLES.sourdine, null);
  return s && s.jusqua > Date.now() ? s : null;
}
export function enregistrerSourdine(s: Sourdine | null) {
  if (s) ecrireStockage(CLES.sourdine, s);
  else localStorage.removeItem(CLES.sourdine);
}

export const bienvenueVue = () => lire(CLES.bienvenue, false);
export const marquerBienvenue = () => ecrireStockage(CLES.bienvenue, true);

// ---------- Horaires ----------

export type Moment = "travail" | "dejeuner" | "hors";

export function momentDe(t: number, r: Reglages): Moment {
  const d = new Date(t);
  if (!r.horaires.jours[d.getDay()]) return "hors";
  const m = d.getHours() * 60 + d.getMinutes();
  if (m < minutesDe(r.horaires.debut) || m >= minutesDe(r.horaires.fin)) return "hors";
  if (r.moments.dejeuner && m >= minutesDe(r.horaires.dejeunerDebut) && m < minutesDe(r.horaires.dejeunerFin)) return "dejeuner";
  return "travail";
}

/** Prochain début de plage de travail après t (pour « reprise lundi à 7 h 30 »). */
export function prochaineReprise(t: number, r: Reglages): Date | null {
  for (let i = 0; i < 8; i++) {
    const d = new Date(t);
    d.setDate(d.getDate() + i);
    const debut = minutesDe(r.horaires.debut);
    d.setHours(Math.floor(debut / 60), debut % 60, 0, 0);
    if (r.horaires.jours[d.getDay()] && d.getTime() > t) return d;
  }
  return null;
}

// ---------- Export et import ----------

export function exporter(): string {
  const tout: Record<string, unknown> = { application: "horizon", format: 1, exporte: new Date().toISOString() };
  for (const [nom, cle] of Object.entries(CLES)) tout[nom] = lire(cle, null);
  return JSON.stringify(tout, null, 2);
}

/** Importe un export. Un fichier invalide est refusé sans rien écraser. */
export function importer(texte: string): boolean {
  let donnees: Record<string, unknown>;
  try {
    donnees = JSON.parse(texte);
  } catch {
    return false;
  }
  if (!donnees || donnees.application !== "horizon" || donnees.format !== 1) return false;
  if (donnees.journal !== null && !Array.isArray(donnees.journal)) return false;
  // Schémas retouchés (spec 005, champ facultatif) : vérifiés avant toute écriture.
  if (donnees.schemas !== undefined && donnees.schemas !== null && !retouchesValides(donnees.schemas)) return false;
  for (const [nom, cle] of Object.entries(CLES)) {
    if (nom === "etat" || nom === "sourdine") continue;
    const v = nom === "reglages" ? fusionner(reglagesParDefaut(), donnees.reglages) : donnees[nom];
    if (v !== undefined && v !== null) ecrireStockage(cle, v);
  }
  return true;
}

export function chargerSchemasRetouches(): Retouches {
  const r = lire<unknown>(CLES.schemas, {});
  return retouchesValides(r) ? r : {};
}
export function enregistrerSchemasRetouches(r: Retouches) {
  if (Object.keys(r).length) ecrireStockage(CLES.schemas, r);
  else localStorage.removeItem(CLES.schemas);
}

export function effacerHistorique() {
  for (const cle of [CLES.journal, CLES.jours, CLES.ressenti]) localStorage.removeItem(cle);
}
