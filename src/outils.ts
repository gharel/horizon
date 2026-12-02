// Petits outils partagés : sélection, typographie française, formats de durée et d'heure.

export const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document): T => {
  const el = r.querySelector<T>(s);
  if (!el) throw new Error(`Élément introuvable : ${s}`);
  return el;
};
export const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document): T[] => [...r.querySelectorAll<T>(s)];

export const INSECABLE = " ";

/** Espaces insécables : avant : ; ! ? » · %, après «, entre un nombre et son unité, dans « 14 h 05 ». */
function corrigerEspaces(v: string): string {
  return v
    .replace(/ ([:;!?»·%€])/g, INSECABLE + "$1")
    .replace(/« /g, "«" + INSECABLE)
    .replace(/(\d) (?=\d{3}\b)/g, "$1" + INSECABLE)
    .replace(/(\d) (?=[^\s\d])/g, "$1" + INSECABLE)
    .replace(/ h (\d)/g, INSECABLE + "h" + INSECABLE + "$1");
}

/** Attributs lus ou affichés (lecteur d'écran, info-bulle, champ vide) : même typographie que le texte. */
export const ATTRIBUTS_TYPO = ["aria-label", "title", "placeholder"];

export function typographieAttributs(el: Element) {
  if (el.closest("script, style, code")) return;
  for (const nom of ATTRIBUTS_TYPO) {
    const v = el.getAttribute(nom);
    if (!v) continue;
    const c = corrigerEspaces(v);
    if (c !== v) el.setAttribute(nom, c);
  }
}

/** Espaces insécables à l'affichage, dans le texte et dans les attributs lus. */
export function typographie(racine: Node) {
  const parcours = document.createTreeWalker(racine, NodeFilter.SHOW_TEXT);
  let n: Node | null;
  while ((n = parcours.nextNode())) {
    if (n.parentElement?.closest("script, style, textarea, code")) continue;
    const v = corrigerEspaces(n.nodeValue ?? "");
    if (v !== n.nodeValue) n.nodeValue = v;
  }
  if (racine instanceof Element) {
    typographieAttributs(racine);
    racine.querySelectorAll(ATTRIBUTS_TYPO.map((a) => `[${a}]`).join(", ")).forEach(typographieAttributs);
  }
}

/** Affiche un texte avec la typographie française. */
export function ecrire(el: HTMLElement, texte: string) {
  el.textContent = texte;
  typographie(el);
}

/** 45 s, 3 min, 1 h, 1 h 30. */
export function duree(secondes: number): string {
  const s = Math.max(0, Math.round(secondes));
  if (s < 60) return `${s} s`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r ? `${h} h ${String(r).padStart(2, "0")}` : `${h} h`;
}

/** Compte à rebours court : 20, 2:45. */
export function chrono(secondes: number): string {
  const s = Math.max(0, Math.ceil(secondes));
  return s < 60 ? String(s) : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** 7 h 30, 14 h 05. */
/** « 8 h », « 14 h 05 » : les minutes rondes ne s'écrivent pas. */
export function heure(t: number | Date): string {
  const d = new Date(t);
  return d.getMinutes() ? `${d.getHours()} h ${String(d.getMinutes()).padStart(2, "0")}` : `${d.getHours()} h`;
}

/** « 07:30 » vers minutes depuis minuit. */
export function minutesDe(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function cleJour(t: number | Date): string {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Lundi 00 h 00 de la semaine qui contient t. */
export function debutSemaine(t: number | Date): Date {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
}

/** Semaine ISO : 2026-W49. */
export function semaineIso(t: number | Date): string {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7));
  const annee = d.getFullYear();
  const premier = new Date(annee, 0, 4);
  const n = 1 + Math.round(((d.getTime() - premier.getTime()) / 86400000 - 3 + ((premier.getDay() + 6) % 7)) / 7);
  return `${annee}-W${String(n).padStart(2, "0")}`;
}

export const JOURS_COURTS = ["Dim", "Lun", "Mar", "Mer", "Jeu", "Ven", "Sam"];
export const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
export const JOURS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];

export function dateLongue(t: number | Date): string {
  const d = new Date(t);
  return `${JOURS[d.getDay()]} ${d.getDate() === 1 ? "1er" : d.getDate()} ${MOIS[d.getMonth()]}`;
}

/** Échappe un texte destiné à innerHTML. */
export function echapper(texte: string): string {
  return texte.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);
}

export function lire<T>(cle: string, defaut: T): T {
  try {
    const v = localStorage.getItem(cle);
    return v === null ? defaut : (JSON.parse(v) as T);
  } catch {
    return defaut;
  }
}
export function ecrireStockage(cle: string, valeur: unknown) {
  try {
    localStorage.setItem(cle, JSON.stringify(valeur));
  } catch {
    // Stockage plein ou interdit : l'application continue, sans mémoire.
  }
}
