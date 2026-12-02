// Planificateur d'Horizon : logique pure et déterministe, sans horloge réelle ni accès au navigateur.
// Toutes les durées des réglages sont en secondes, les instants en millisecondes (Date.now()).
// Règles : docs/PLAN.md, § 5.

export type Rythme = "yeux" | "bouger" | "pause";
export type Issue = "fait" | "reporte" | "passe" | "ignore" | "absence";

/** Du plus long au plus court : un rythme long satisfait les plus courts. */
export const RYTHMES: readonly Rythme[] = ["pause", "bouger", "yeux"];

export interface ReglageRythme {
  /** Temps actif entre deux rappels, en secondes. */
  tous: number;
  /** Durée du rappel, en secondes. */
  duree: number;
}
export type ReglagesRythmes = Record<Rythme, ReglageRythme>;

export interface Regles {
  rythmes: ReglagesRythmes;
  /** Une absence au moins égale à la durée d'un rythme le satisfait. */
  absenceCommePause: boolean;
  /** Deux reports d'affilée au plus, pas de « Passer ». */
  strict: boolean;
}

export interface Etat {
  /** Temps actif (s) depuis la dernière fois que chaque rythme a été satisfait. */
  compteurs: Record<Rythme, number>;
  /** Pas de rappel de ce rythme avant cet instant (report). */
  reportJusqua: Record<Rythme, number>;
  reportsDaffilee: Record<Rythme, number>;
  /** Rappel affiché, en attente d'une réponse. */
  enCours: { rythme: Rythme; depuis: number; manuel: boolean } | null;
  /** Fin de la dernière interruption : jamais deux à moins de 5 min. */
  derniereInterruption: number;
  absentDepuis: number | null;
  dernierTic: number | null;
  /** Temps actif (s) depuis la dernière pause d'au moins 2 min. */
  sansPause: number;
}

export interface Contexte {
  maintenant: number;
  /** Clavier ou souris utilisés récemment, session déverrouillée. */
  present: boolean;
  /** Début de l'absence en cours, si le détecteur le connaît (il signale l'inactivité après un délai). */
  absentDepuis?: number;
  /** Dans les horaires, hors déjeuner et hors sourdine : le temps compte. */
  compte: boolean;
  /** Hors visio déclarée : un rappel peut s'afficher. */
  interruptible: boolean;
}

export type Sortie =
  | { type: "rappel"; rythme: Rythme }
  | { type: "issue"; rythme: Rythme; issue: Issue; t: number; manuel: boolean }
  | { type: "absence"; debut: number; fin: number }
  | { type: "annule"; rythme: Rythme };

export const ESPACEMENT = 5 * 60_000;
export const REPORT = 5 * 60_000;
/** Au-delà, un écart entre deux tics n'est plus du temps d'écran compté (navigateur endormi, veille). */
export const TROU = 3 * 60_000;
/**
 * Au-delà, un écart entre deux tics est une absence (ordinateur en veille, fenêtre fermée). Plus court, il ne
 * prouve rien : un navigateur qui économise l'énergie endort une fenêtre réduite pendant qu'on travaille ailleurs.
 */
export const LONGUE_ABSENCE = 30 * 60_000;
/** Une absence plus courte n'est pas notée dans le journal. */
export const ABSENCE_NOTEE = 60;
const PAUSE_MINIMALE = 120;

const zero = (): Record<Rythme, number> => ({ yeux: 0, bouger: 0, pause: 0 });

export function etatInitial(): Etat {
  return {
    compteurs: zero(),
    reportJusqua: zero(),
    reportsDaffilee: zero(),
    enCours: null,
    derniereInterruption: 0,
    absentDepuis: null,
    dernierTic: null,
    sansPause: 0,
  };
}

function copier(e: Etat): Etat {
  return {
    ...e,
    compteurs: { ...e.compteurs },
    reportJusqua: { ...e.reportJusqua },
    reportsDaffilee: { ...e.reportsDaffilee },
    enCours: e.enCours && { ...e.enCours },
  };
}

/** Rythmes satisfaits par un rythme donné : lui et les plus courts. */
export function satisfaits(r: Rythme): Rythme[] {
  return RYTHMES.slice(RYTHMES.indexOf(r));
}

function remettre(e: Etat, r: Rythme) {
  e.compteurs[r] = 0;
  e.reportJusqua[r] = 0;
  e.reportsDaffilee[r] = 0;
}

/**
 * Une absence repousse les rappels (les compteurs des rythmes qu'elle couvre repartent à zéro), mais ne compte
 * jamais comme une pause faite : seul « C'est fait » le fait. Un rappel en cours reste ouvert, à valider au retour.
 */
function appliquerAbsence(e: Etat, debut: number, fin: number, regles: Regles, sorties: Sortie[]) {
  const duree = (fin - debut) / 1000;
  if (duree >= PAUSE_MINIMALE) e.sansPause = 0;
  if (regles.absenceCommePause) for (const r of RYTHMES) if (duree >= regles.rythmes[r].duree) remettre(e, r);
  if (duree >= ABSENCE_NOTEE) sorties.push({ type: "absence", debut, fin });
}

/** Durée au-delà de laquelle un rappel sans réponse est considéré comme ignoré. */
export function limiteSansReponse(r: Rythme, regles: Regles): number {
  return r === "yeux" ? 2 * 60_000 : Math.max(15 * 60_000, regles.rythmes[r].duree * 2000);
}

export function tic(etat: Etat, ctx: Contexte, regles: Regles): { etat: Etat; sorties: Sortie[] } {
  const e = copier(etat);
  const t = ctx.maintenant;
  const sorties: Sortie[] = [];
  const ecart = e.dernierTic === null ? 0 : Math.max(0, t - e.dernierTic);
  const precedent = e.dernierTic;
  const etaitAbsent = e.absentDepuis !== null;
  e.dernierTic = t;

  // Un très long écart entre deux tics (veille, fenêtre fermée) compte comme une absence ; un écart de quelques
  // minutes (navigateur endormi) n'est ni du temps d'écran ni une absence.
  if (ecart >= LONGUE_ABSENCE && precedent !== null && e.absentDepuis === null) appliquerAbsence(e, precedent, t, regles, sorties);

  if (!ctx.present) {
    if (e.absentDepuis === null) e.absentDepuis = Math.min(ctx.absentDepuis ?? t, t);
    return { etat: e, sorties };
  }
  if (e.absentDepuis !== null) {
    appliquerAbsence(e, e.absentDepuis, t, regles, sorties);
    e.absentDepuis = null;
  }

  if (!ctx.compte) {
    if (e.enCours && !e.enCours.manuel) {
      sorties.push({ type: "annule", rythme: e.enCours.rythme });
      e.enCours = null;
    }
    return { etat: e, sorties };
  }

  const dt = ecart > TROU || etaitAbsent ? 0 : ecart / 1000;
  for (const r of RYTHMES) e.compteurs[r] += dt;
  e.sansPause += dt;

  if (e.enCours) {
    if (e.enCours.manuel || t - e.enCours.depuis < limiteSansReponse(e.enCours.rythme, regles)) return { etat: e, sorties };
    const r = e.enCours.rythme;
    sorties.push({ type: "issue", rythme: r, issue: "ignore", t, manuel: false });
    remettre(e, r);
    e.enCours = null;
    e.derniereInterruption = t;
  }
  if (!ctx.interruptible || t - e.derniereInterruption < ESPACEMENT) return { etat: e, sorties };

  const libre = (r: Rythme) => t >= e.reportJusqua[r];
  const du = (r: Rythme) => libre(r) && e.compteurs[r] >= regles.rythmes[r].tous;
  const bientot = (r: Rythme) => libre(r) && e.compteurs[r] >= regles.rythmes[r].tous - ESPACEMENT / 1000;
  let choisi = RYTHMES.find(du);
  if (!choisi) return { etat: e, sorties };
  // Hiérarchie et fusion : un rythme plus long dû dans les 5 min absorbe le plus court.
  const plusLong = RYTHMES.slice(0, RYTHMES.indexOf(choisi)).find(bientot);
  if (plusLong) choisi = plusLong;
  e.enCours = { rythme: choisi, depuis: t, manuel: false };
  sorties.push({ type: "rappel", rythme: choisi });
  return { etat: e, sorties };
}

export type Reponse = "fait" | "reporter" | "passer";

export function peutReporter(etat: Etat, r: Rythme, regles: Regles): boolean {
  return !regles.strict || etat.reportsDaffilee[r] < 2;
}
export function peutPasser(regles: Regles): boolean {
  return !regles.strict;
}

/** Réponse au rappel en cours. Sans rappel en cours, rien ne change. */
export function repondre(etat: Etat, reponse: Reponse, t: number, regles: Regles): { etat: Etat; sorties: Sortie[] } {
  const e = copier(etat);
  if (!e.enCours) return { etat: e, sorties: [] };
  const { rythme: r, manuel } = e.enCours;
  const sorties: Sortie[] = [];
  if (reponse === "fait") {
    for (const x of satisfaits(r)) remettre(e, x);
    if (r !== "yeux") e.sansPause = 0;
    sorties.push({ type: "issue", rythme: r, issue: "fait", t, manuel });
  } else if (reponse === "reporter" && peutReporter(e, r, regles)) {
    e.reportJusqua[r] = t + REPORT;
    e.reportsDaffilee[r] += 1;
    sorties.push({ type: "issue", rythme: r, issue: "reporte", t, manuel });
  } else if (reponse === "passer" && peutPasser(regles)) {
    const reports = e.reportsDaffilee[r];
    remettre(e, r);
    e.reportsDaffilee[r] = reports;
    sorties.push({ type: "issue", rythme: r, issue: "passe", t, manuel });
  } else {
    return { etat: e, sorties };
  }
  e.enCours = null;
  e.derniereInterruption = t;
  return { etat: e, sorties };
}

/** « Faire une pause maintenant » : le rappel s'ouvre tout de suite, sans attendre l'échéance. */
export function lancer(etat: Etat, r: Rythme, t: number): Etat {
  const e = copier(etat);
  e.enCours = { rythme: r, depuis: t, manuel: true };
  return e;
}

export interface Echeance {
  rythme: Rythme;
  /** Secondes de temps actif avant le rappel. */
  reste: number;
  /** Part écoulée, de 0 à 1. */
  part: number;
}

/** Ce qui vient ensuite pour chaque rythme, et le prochain rappel en tenant compte de la fusion. */
export function echeances(etat: Etat, regles: Regles, t: number): { rythmes: Record<Rythme, Echeance>; prochain: Echeance } {
  const rythmes = {} as Record<Rythme, Echeance>;
  for (const r of RYTHMES) {
    const { tous } = regles.rythmes[r];
    const parCompteur = Math.max(0, tous - etat.compteurs[r]);
    const parReport = Math.max(0, (etat.reportJusqua[r] - t) / 1000);
    rythmes[r] = { rythme: r, reste: Math.max(parCompteur, parReport), part: Math.min(1, etat.compteurs[r] / tous) };
  }
  const tries = [...RYTHMES].map((r) => rythmes[r]).sort((a, b) => a.reste - b.reste);
  let prochain = tries[0];
  const plusLong = RYTHMES.slice(0, RYTHMES.indexOf(prochain.rythme)).find((r) => rythmes[r].reste - prochain.reste <= ESPACEMENT / 1000);
  if (plusLong) prochain = rythmes[plusLong];
  return { rythmes, prochain };
}
