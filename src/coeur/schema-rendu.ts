// Dessin d’un schéma de posture (spec 005) en SVG, sous forme de texte : le même dessin sert dans l’appli et comme
// référence d’une illustration générée en local (outils/schemas/reference.ts). Personnage des médaillons : une femme,
// carré court châtain, brassière bleu ciel, legging gris, pieds nus ; chaise grise ; fond gris clair.
// Chaque partie est une « gaine » : un contour galbé autour d’un axe (largeurs avant et arrière à chaque hauteur). Les
// pièces d’un membre sont d’abord cernées toutes ensemble, puis remplies : le trait n’entoure que leur réunion.
import { cadre, cap, HAUTEUR, LARGEUR, pt, SOL, type Accessoire, type Calque, type Mannequin, type Pt } from "./mannequin.ts";

export const COULEURS = {
  peau: "#fac59d",
  peauLoin: "#e3a97f",
  peauOmbre: "#e7a679",
  traitPeau: "#93603f",
  joue: "#ef9f7f",
  levres: "#c9705c",
  blancOeil: "#fffaf5",
  brassiere: "#a9cdf0",
  brassiereOmbre: "#86b1dd",
  traitBrassiere: "#5b86b5",
  legging: "#838387",
  leggingLoin: "#6c6c71",
  leggingOmbre: "#67676c",
  traitLegging: "#48484d",
  cheveux: "#6d4529",
  cheveuxClair: "#8f603c",
  traitCheveux: "#402615",
  chaise: "#adadb1",
  chaiseSombre: "#919196",
  traitChaise: "#6f6f74",
  bureau: "#e3b67e",
  bureauSombre: "#c3925a",
  traitBureau: "#946a3c",
  tapis: "#9fb8b0",
  traitTapis: "#6f8d84",
  mur: "#ececec",
  sol: "#dedede",
  elastique: "#e9875a",
  traitElastique: "#a9502b",
};
const C = COULEURS;

const r1 = (v: number) => Math.round(v * 10) / 10;
const entre = (a: Pt, b: Pt, f: number): Pt => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
const plus = (p: Pt, v: Pt, k: number): Pt => [p[0] + v[0] * k, p[1] + v[1] * k];
const unitaire = (a: Pt, b: Pt): Pt => {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
};
const P = (p: Pt) => `${r1(p[0])} ${r1(p[1])}`;
const trace = (pts: Pt[], ferme = true) => `M${pts.map(P).join("L")}${ferme ? "Z" : ""}`;
const trait = (d: string, coul: string, larg = 2, opacite = 1) =>
  `<path d="${d}" fill="none" stroke="${coul}" stroke-width="${larg}" stroke-linecap="round" stroke-linejoin="round"${opacite < 1 ? ` opacity="${opacite}"` : ""}/>`;
const plein = (d: string, coul: string, opacite = 1) => `<path d="${d}" fill="${coul}"${opacite < 1 ? ` opacity="${opacite}"` : ""}/>`;
const rond = (p: Pt, r: number) => `M${r1(p[0] - r)} ${r1(p[1])}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;

/** Point et normale (vers l’avant du corps) à la hauteur t d’un axe. */
type Axe = (t: number) => { p: Pt; n: Pt };
/** Demi-largeurs à chaque hauteur : [t, avant, arrière]. */
type Profil = [number, number, number][];
/** Contour, couleur, trait. */
type Piece = [string, string, string];

/** Axe droit de a vers b ; `avant` : +1 quand le devant est à droite d’un segment qui descend. */
const droit = (a: Pt, b: Pt, avant: number): Axe => {
  const u = unitaire(a, b);
  const n: Pt = [u[1] * avant, -u[0] * avant];
  return (t) => ({ p: entre(a, b, t), n });
};

/** Largeur à la hauteur t, interpolée en courbe entre les repères du profil. */
function largeur(pr: Profil, t: number, c: 1 | 2): number {
  const n = pr.length - 1;
  let i = 0;
  while (i < n - 1 && t > (pr[i + 1]?.[0] ?? 1)) i++;
  const q = (k: number) => pr[Math.max(0, Math.min(n, k))] ?? [0, 0, 0];
  const [a, b, d, e] = [q(i - 1), q(i), q(i + 1), q(i + 2)];
  const h = d[0] - b[0] || 1;
  const u = Math.max(0, Math.min(1, (t - b[0]) / h));
  const m1 = ((d[c] - a[c]) / (d[0] - a[0] || 1)) * h;
  const m2 = ((e[c] - b[c]) / (e[0] - b[0] || 1)) * h;
  return b[c] * (2 * u ** 3 - 3 * u * u + 1) + m1 * (u ** 3 - 2 * u * u + u) + d[c] * (3 * u * u - 2 * u ** 3) + m2 * (u ** 3 - u * u);
}

/** Contour d’une gaine entre t0 et t1 ; `dos` : seulement la bande arrière (part de la largeur), pour l’ombre. */
function gaine(axe: Axe, pr: Profil, t0 = 0, t1 = 1, dos = 0): string {
  const pas = Math.max(4, Math.round((t1 - t0) * 16));
  const devant: Pt[] = [];
  const derriere: Pt[] = [];
  for (let i = 0; i <= pas; i++) {
    const t = t0 + ((t1 - t0) * i) / pas;
    const { p, n } = axe(t);
    const ar = largeur(pr, t, 2);
    devant.push(plus(p, n, dos ? -ar * (1 - dos * Math.sin((Math.PI * i) / pas)) : largeur(pr, t, 1)));
    derriere.push(plus(p, n, -ar));
  }
  return trace([...devant, ...derriere.reverse()]);
}

/** Pièces cernées ensemble puis remplies ; `fondu` : remplissages sans trait, qui fondent le membre dans le corps. */
const reunion = (pieces: Piece[], fondu: [string, string][] = []): string =>
  pieces.map(([d, , c]) => `<path d="${d}" fill="${c}" stroke="${c}" stroke-width="4" stroke-linejoin="round"/>`).join("") +
  fondu.map(([d, c]) => plein(d, c)).join("") +
  pieces.map(([d, c]) => plein(d, c)).join("");

// ───────────── Membres

const CUISSE: Profil = [[0, 25, 27], [0.3, 26, 26], [0.7, 20, 19], [1, 17, 15]];
const TIBIA: Profil = [[0, 17, 15], [0.12, 15, 17], [0.34, 13, 21], [0.7, 10, 12], [0.9, 9, 9], [1, 10, 10]];
const CUISSE_FACE: Profil = [[0, 24, 22], [0.3, 25, 22], [0.7, 20, 18], [1, 16, 15]];
const TIBIA_FACE: Profil = [[0, 16, 15], [0.3, 18, 16], [0.7, 11, 11], [0.9, 9, 9], [1, 10, 10]];
const BRAS: Profil = [[0, 15, 15], [0.35, 14, 15], [0.7, 12, 12], [1, 11, 11]];
const AVANT_BRAS: Profil = [[0, 11, 11], [0.28, 13, 11], [0.7, 9, 9], [1, 7.5, 7.5]];

/** Repère d’un segment : a le long (en parts de `ref`), b du côté de l’avant. */
function repere(o: Pt, bout: Pt, s: number, ref: number) {
  const x = unitaire(o, bout);
  const y: Pt = [x[1] * s, -x[0] * s];
  const k = Math.hypot(bout[0] - o[0], bout[1] - o[1]) / ref;
  return (a: number, b: number) => P(plus(plus(o, x, a * k), y, b));
}

/** Pied de profil : talon, voûte, orteils, cou-de-pied. */
function piedProfil(ch: Pt, pi: Pt, s: number, peau: string): { piece: Piece; details: string } {
  const q = repere(ch, pi, s, 62);
  const d = `M${q(-10, 8)}C${q(-12, 0)} ${q(-18, -4)} ${q(-14, -9)}C${q(-11, -12)} ${q(0, -11)} ${q(8, -10)}C${q(22, -7)} ${q(30, -11)} ${q(44, -11)}L${q(62, -11)}C${q(70, -10)} ${q(70, -2)} ${q(62, -1)}C${q(50, 1)} ${q(32, 5)} ${q(20, 10)}C${q(14, 13)} ${q(10, 14)} ${q(9, 18)}Z`;
  return {
    piece: [d, peau, C.traitPeau],
    details: trait(`M${q(54, 0)}C${q(57, -3)} ${q(57, -6)} ${q(55, -8)}M${q(61, -3)}L${q(65, -5)}`, C.traitPeau, 1.4, 0.7) + trait(`M${q(-2, 4)}Q${q(2, 4)} ${q(3, -1)}`, C.traitPeau, 1.4, 0.6),
  };
}

/** Pied vu de face, pointe vers soi : cou-de-pied puis orteils ; s = −1 pour le pied de gauche de l’image. */
function piedFace(ch: Pt, pi: Pt, s: number, peau: string): { piece: Piece; details: string } {
  const x = ch[0];
  const y = Math.max(ch[1], pi[1] - 10);
  const b = y + 13;
  const v = x + s * 3;
  const d = `M${P([x - 9, y - 8])}C${P([x - 10, y])} ${P([v - 16, y + 5])} ${P([v - 14, b - 3])}C${P([v - 13, b + 2])} ${P([v + 13, b + 2])} ${P([v + 14, b - 3])}C${P([v + 16, y + 5])} ${P([x + 10, y])} ${P([x + 9, y - 8])}Z`;
  return { piece: [d, peau, C.traitPeau], details: trait([-6, -1, 4, 9].map((o) => `M${P([v + s * o, b - 1])}v-5`).join(""), C.traitPeau, 1.4, 0.7) };
}

function jambe(m: Mannequin, c: "p" | "l", loin: boolean) {
  const j = m.articulations;
  const deFace = Boolean(j.epaule_p);
  const s = deFace ? (c === "p" ? -1 : 1) : m.avant;
  const h = j[`hanche_${c}`] ?? pt(j, "hanche");
  const g = pt(j, `genou_${c}`);
  const ch = pt(j, `cheville_${c}`);
  const pi = pt(j, `pied_${c}`);
  const tissu = loin ? C.leggingLoin : C.legging;
  const peau = loin ? C.peauLoin : C.peau;
  const T = C.traitLegging;
  const cuisse = droit(h, g, s);
  const tibia = droit(g, ch, s);
  const [pc, pb] = deFace ? [CUISSE_FACE, TIBIA_FACE] : [CUISSE, TIBIA];
  // Cuisse vers soi (assis de face) : on n’en voit que le genou, rond.
  const courte = Math.hypot(g[0] - h[0], g[1] - h[1]) < 60;
  const versSoi = Math.hypot(pi[0] - ch[0], pi[1] - ch[1]) < 34;
  const pied = versSoi ? piedFace(ch, pi, deFace ? s : 0, peau) : piedProfil(ch, pi, deFace ? Math.sign(pi[0] - ch[0]) || 1 : m.avant, peau);
  const [x, y] = g;
  const genouRond = `M${P([x - 27, y - 8])}C${P([x - 27, y - 46])} ${P([x + 27, y - 46])} ${P([x + 27, y - 8])}C${P([x + 27, y + 16])} ${P([x + 17, y + 28])} ${P([x, y + 28])}C${P([x - 17, y + 28])} ${P([x - 27, y + 16])} ${P([x - 27, y - 8])}Z`;
  const pieces: Piece[] = [
    pied.piece,
    [gaine(tibia, pb, 0.8, 1), peau, C.traitPeau],
    [gaine(tibia, pb, 0, 0.88), tissu, T],
    [rond(g, 15.5), tissu, T],
    [courte ? genouRond : gaine(cuisse, pc, 0.16, 1), tissu, T],
  ];
  const fondu: [string, string][] = courte ? [] : [[gaine(cuisse, pc, 0, 0.3), tissu], [rond(h, deFace ? 22 : 25), tissu]];
  const ourlet = tibia(0.88);
  const nt = tibia(0).n;
  const pli = plus(g, nt, 9);
  const details =
    (courte ? "" : plein(gaine(cuisse, pc, 0.1, 1, 0.45), C.leggingOmbre, 0.45)) +
    plein(gaine(tibia, pb, courte ? 0.22 : 0.04, 0.88, 0.5), C.leggingOmbre, 0.45) +
    trait(trace([plus(ourlet.p, ourlet.n, largeur(pb, 0.88, 1)), plus(ourlet.p, ourlet.n, -largeur(pb, 0.88, 2))], false), T) +
    (deFace ? trait(`M${P([x - 8, y + (courte ? 14 : 6)])}q8 5 16 0`, T, 1.6, 0.6) : trait(trace([pli, plus(pli, nt, -8)], false), T, 1.6, 0.6));
  return `<g>${reunion(pieces, fondu)}${details}${pied.details}</g>`;
}

/** Main : paume, doigts serrés, pouce du côté de l’avant (ou du corps, de face). */
function main(po: Pt, ma: Pt, s: number, peau: string): { pieces: Piece[]; details: string } {
  const q = repere(po, ma, s, 40);
  const paume = `M${q(-3, 7.5)}C${q(6, 8)} ${q(10, 10)} ${q(17, 10)}C${q(28, 9)} ${q(38, 7)} ${q(43, 3)}C${q(46, 0)} ${q(44, -4)} ${q(39, -6)}C${q(30, -9)} ${q(16, -10)} ${q(8, -8.5)}L${q(-3, -7.5)}Z`;
  const pouce = `M${q(4, 6)}C${q(8, 12)} ${q(16, 16)} ${q(24, 16)}C${q(28, 15)} ${q(27, 11)} ${q(23, 10.5)}C${q(18, 9)} ${q(14, 6)} ${q(12, 3)}Z`;
  return {
    pieces: [[pouce, peau, C.traitPeau], [paume, peau, C.traitPeau]],
    details: trait(`M${q(25, 4)}L${q(40, 2)}M${q(25, -0.5)}L${q(41, -1)}M${q(24, -5)}L${q(37, -4)}`, C.traitPeau, 1.2, 0.6),
  };
}

function bras(m: Mannequin, c: "p" | "l", loin: boolean) {
  const j = m.articulations;
  const deFace = Boolean(j.epaule_p);
  const e = j[`epaule_${c}`] ?? pt(j, "epaule");
  const co = pt(j, `coude_${c}`);
  const po = pt(j, `poignet_${c}`);
  const ma = j[`main_${c}`];
  const peau = loin ? C.peauLoin : C.peau;
  const T = C.traitPeau;
  // De face, le pouce et le creux du bras sont du côté du corps.
  const s = deFace ? (c === "p" ? 1 : -1) : m.avant;
  const haut = droit(e, co, s);
  const bas = droit(co, po, s);
  const mn = ma ? main(po, ma, s, peau) : null;
  const pieces: Piece[] = [...(mn?.pieces ?? []), ...(deFace ? [[rond(e, 15), peau, T] as Piece] : []), [gaine(haut, BRAS, 0.06, 1), peau, T], [rond(co, 11), peau, T], [gaine(bas, AVANT_BRAS), peau, T]];
  const fondu: [string, string][] = [[gaine(haut, BRAS, 0, 0.3), peau], [rond(e, 15), peau]];
  const pli = plus(co, bas(0).n, 8);
  // De face, le contour de l’épaule s’efface du côté du cou.
  const attache = deFace ? plein(rond(plus(e, unitaire(e, pt(j, "epaule")), 8), 12), peau) : "";
  return `<g>${reunion(pieces, fondu)}${attache}${plein(gaine(haut, BRAS, 0.05, 1, 0.4), C.peauOmbre, 0.5)}${plein(gaine(bas, AVANT_BRAS, 0, 1, 0.4), C.peauOmbre, 0.5)}${trait(trace([pli, plus(pli, bas(0).n, -5)], false), T, 1.4, 0.5)}${mn?.details ?? ""}</g>`;
}

// ───────────── Tronc

/** Tronc de profil (t = 0 à l’épaule, 1 au bassin) : poitrine, taille, fessier. */
const TRONC: Profil = [[-0.1, 11, 13], [0.02, 19, 22], [0.16, 27, 27], [0.31, 40, 27], [0.45, 29, 24], [0.62, 24, 21], [0.8, 27, 26], [1, 25, 35], [1.14, 20, 31]];

/** Trait en travers du tronc, légèrement courbé vers le bas. */
const bord = (axe: Axe, pr: Profil, t: number, coul: string, larg = 2, o = 1) => {
  const { p, n } = axe(t);
  return trait(`M${P(plus(p, n, largeur(pr, t, 1)))}Q${P(axe(t + 0.04).p)} ${P(plus(p, n, -largeur(pr, t, 2)))}`, coul, larg, o);
};

function troncProfil(m: Mannequin) {
  const j = m.articulations;
  const e = pt(j, "epaule");
  const h = pt(j, "hanche");
  const cou = pt(j, "cou");
  const s = m.avant;
  const l = Math.hypot(h[0] - e[0], h[1] - e[1]) || 1;
  const u = unitaire(e, h);
  const n: Pt = [u[1] * s, -u[0] * s];
  // Le dos suit la nuque : penchée en avant, il s’arrondit ; vers l’arrière, il se creuse.
  const uc = unitaire(e, cou);
  const fleche = Math.max(-34, Math.min(18, -(uc[0] * n[0] + uc[1] * n[1]) * 70));
  const mi = plus(entre(e, h, 0.4), n, fleche);
  const axe: Axe = (t) => {
    const x = Math.max(0, Math.min(1, t));
    const v = unitaire([0, 0], [(1 - x) * (mi[0] - e[0]) + x * (h[0] - mi[0]), (1 - x) * (mi[1] - e[1]) + x * (h[1] - mi[1])]);
    return { p: plus(entre(entre(e, mi, x), entre(mi, h, x), x), v, (t - x) * l), n: [v[1] * s, -v[0] * s] };
  };
  const f = (m.largeur ?? 84) / 84;
  const pr: Profil = TRONC.map(([t, a, b]) => [t, a * f, b * f]);
  const dCou = gaine(droit(entre(e, cou, 0.2), entre(cou, pt(j, "tete"), 0.75), -s), [[0, 13, 13], [0.5, 10.5, 11], [1, 10.5, 12]]);
  const [b0, b1] = [axe(0), axe(0.2)];
  const bretelle = trace([plus(b0.p, b0.n, 3), plus(b1.p, b1.n, 9)], false);
  const [s0, s1, s2] = [axe(0.4), axe(0.42), axe(0.37)];
  return [
    reunion([
      [dCou, C.peau, C.traitPeau],
      [gaine(axe, pr, -0.1, 0.76), C.peau, C.traitPeau],
    ]),
    trait(bretelle, C.traitBrassiere, 11),
    trait(bretelle, C.brassiere, 7.5),
    reunion([
      [gaine(axe, pr, 0.17, 0.46), C.brassiere, C.traitBrassiere],
      [gaine(axe, pr, 0.7, 1.14), C.legging, C.traitLegging],
      [rond(plus(axe(1.04).p, axe(1.04).n, -6), 25), C.legging, C.traitLegging],
    ]),
    plein(gaine(axe, pr, 0.46, 0.7, 0.4), C.peauOmbre, 0.5),
    plein(gaine(axe, pr, 0.17, 0.46, 0.5), C.brassiereOmbre, 0.6),
    plein(gaine(axe, pr, 0.72, 1.14, 0.4), C.leggingOmbre, 0.45),
    trait(`M${P(plus(s0.p, s0.n, 30))}Q${P(plus(s1.p, s1.n, 20))} ${P(plus(s2.p, s2.n, 12))}`, C.traitBrassiere, 1.5, 0.6),
    bord(axe, pr, 0.46, C.traitBrassiere),
    bord(axe, pr, 0.7, C.traitLegging),
    bord(axe, pr, 0.75, C.traitLegging, 1.4, 0.6),
  ].join("");
}

function troncFace(j: Record<string, Pt>, dCou: string) {
  const ep = pt(j, "epaule_p");
  const el = pt(j, "epaule_l");
  const hp = j.hanche_p ?? pt(j, "hanche");
  const hl = j.hanche_l ?? pt(j, "hanche");
  const es = entre(ep, el, 0.5);
  const ha = entre(hp, hl, 0.5);
  const S = Math.max(20, Math.hypot(el[0] - ep[0], el[1] - ep[1]) / 2);
  const H = Math.max(12, Math.hypot(hl[0] - hp[0], hl[1] - hp[1]) / 2);
  // Les épaules et le bassin gardent chacun leur inclinaison ; la taille fait le lien.
  const axe: Axe = (t) => ({ p: entre(es, ha, t), n: unitaire([0, 0], entre(unitaire(ep, el), unitaire(hp, hl), Math.max(0, Math.min(1, t)))) });
  const largeurs: [number, number][] = [[-0.12, 13], [-0.05, S * 0.55], [0.02, S + 4], [0.14, S], [0.3, S - 4], [0.45, S - 12], [0.62, (S + H) / 2 - 5], [0.8, H + 13], [1, H + 22], [1.16, H + 21]];
  const pr: Profil = largeurs.map(([t, w]) => [t, w, w]);
  const au = (t: number, k: number) => P(plus(axe(t).p, axe(t).n, k));
  const w = (t: number) => largeur(pr, t, 1);
  // Brassière : bretelles, encolure ronde, emmanchures, bande sous la poitrine.
  const cote = (k: 1 | -1) => [`${au(0, k * S * 0.62)}`, `${au(0, k * S * 0.42)}`] as const;
  const brassiere =
    `M${cote(-1)[0]}L${cote(-1)[1]}C${au(0.13, -S * 0.38)} ${au(0.2, -S * 0.2)} ${au(0.2, 0)}C${au(0.2, S * 0.2)} ${au(0.13, S * 0.38)} ${cote(1)[1]}L${cote(1)[0]}` +
    `C${au(0.1, S * 0.62)} ${au(0.18, S * 0.72)} ${au(0.2, w(0.2))}L${au(0.33, w(0.33))}L${au(0.46, w(0.46))}Q${au(0.5, 0)} ${au(0.46, -w(0.46))}L${au(0.33, -w(0.33))}L${au(0.2, -w(0.2))}C${au(0.18, -S * 0.72)} ${au(0.1, -S * 0.62)} ${cote(-1)[0]}Z`;
  return [
    reunion([
      [dCou, C.peau, C.traitPeau],
      [gaine(axe, pr, -0.12, 0.76), C.peau, C.traitPeau],
      [gaine(axe, pr, 0.7, 1.16), C.legging, C.traitLegging],
    ]),
    trait(`M${au(0.03, -S * 0.75)}Q${au(0.03, -S * 0.3)} ${au(0.08, -5)}M${au(0.03, S * 0.75)}Q${au(0.03, S * 0.3)} ${au(0.08, 5)}`, C.traitPeau, 1.5, 0.5),
    reunion([[brassiere, C.brassiere, C.traitBrassiere]]),
    trait(`M${au(0.35, -S * 0.72)}Q${au(0.44, -S * 0.4)} ${au(0.36, -3)}M${au(0.35, S * 0.72)}Q${au(0.44, S * 0.4)} ${au(0.36, 3)}`, C.traitBrassiere, 1.6, 0.7),
    bord(axe, pr, 0.425, C.traitBrassiere, 1.4, 0.7),
    trait(`M${au(0.54, 0)}L${au(0.6, 0)}`, C.traitPeau, 1.4, 0.4),
    trait(`M${au(0.645, 0)}L${au(0.665, 0)}`, C.traitPeau, 2.4, 0.7),
    bord(axe, pr, 0.7, C.traitLegging),
    bord(axe, pr, 0.75, C.traitLegging, 1.4, 0.6),
    trait(`M${au(0.98, -H * 0.8)}Q${au(1.08, -H * 0.4)} ${au(1.12, 0)}Q${au(1.08, H * 0.4)} ${au(0.98, H * 0.8)}`, C.traitLegging, 1.5, 0.5),
  ].join("");
}

// ───────────── Tête (repère local : origine au centre de la tête, y vers le menton, visage vers la droite)

const TETE_PROFIL =
  reunion([["M-20 -22C-8 -38 20 -36 26 -18C28 -12 28 -9 29 -5C30 -1 36 5 37 9C37 12 33 13 31 13C31 15 34 17 33 19C32 20 31 20 31 21C33 23 33 25 31 26C30 29 31 33 27 36C20 40 8 36 0 30L-12 24C-22 14 -26 -8 -20 -22Z", C.peau, C.traitPeau]]) +
  plein("M-2 30C8 36 20 39 27 36C20 34 8 30 0 22Z", C.peauOmbre, 0.5) +
  plein("M13 15a7 4.5 0 1 0 14 0a7 4.5 0 1 0 -14 0Z", C.joue, 0.35) +
  // Œil, sourcil, narine, lèvres.
  plein("M18 1C21 -3 26 -3 27 0C26 4 21 4 18 1Z", C.blancOeil) +
  plein(rond([23.5, 0.3], 2.8), C.traitCheveux) +
  trait("M16 0.5C20 -4 25 -4 28 -1.5", C.traitCheveux, 2) +
  trait("M14 -8C19 -12 24 -12 28 -9", C.cheveux, 2.6) +
  trait("M31 12C29 12 28 10 29 8", C.traitPeau, 1.5, 0.8) +
  plein("M24 21C28 18 31 17 33 19C32 20 31 20 31 21C33 23 32 25 30 25C28 24 26 22 24 21Z", C.levres) +
  trait("M23 21L31 20.6", C.traitPeau, 1.2) +
  // Chevelure en mèches, oreille dégagée.
  reunion([["M25 -19C29 -27 24 -38 11 -41C-4 -47 -24 -43 -32 -29C-40 -19 -40 -3 -36 8C-36 17 -31 25 -22 27C-15 29 -11 24 -11 18C-6 15 -5 10 -4 3C2 1 4 -6 5 -11C12 -11 20 -14 25 -19Z", C.cheveux, C.traitCheveux]]) +
  trait("M16 -32C2 -38 -14 -34 -22 -22C-28 -12 -28 0 -25 12M10 -24C-2 -28 -12 -22 -16 -12C-19 -3 -18 8 -18 18M-31 -14C-33 -4 -32 6 -28 16", C.cheveuxClair, 2.2, 0.75) +
  reunion([["M-9 0C-10 -7 -1 -9 1 -3C2 2 -1 5 -2 9C-4 13 -9 11 -8 7Z", C.peau, C.traitPeau]]) +
  trait("M-6 0C-5 -4 -1 -3 -2 0C-3 3 -5 4 -5 7", C.traitPeau, 1.3, 0.7);

const oeil = (x: number) =>
  plein(`M${x - 6} 0C${x - 3} -4 ${x + 3} -4 ${x + 6} 0C${x + 3} 3.6 ${x - 3} 3.6 ${x - 6} 0Z`, C.blancOeil) +
  plein(rond([x, -0.3], 2.9), C.traitCheveux) +
  trait(`M${x - 6.5} 0C${x - 3} -5 ${x + 3} -5 ${x + 6.5} 0`, C.traitCheveux, 2);
const TETE_FACE =
  reunion([
    ["M-27 -2C-34 -5 -33 9 -27 10ZM27 -2C34 -5 33 9 27 10Z", C.peau, C.traitPeau],
    ["M-27 -14C-29 8 -24 24 -12 33C-5 39 5 39 12 33C24 24 29 8 27 -14C20 -36 -20 -36 -27 -14Z", C.peau, C.traitPeau],
  ]) +
  plein("M-22 14a6 4.5 0 1 0 12 0a6 4.5 0 1 0 -12 0ZM10 14a6 4.5 0 1 0 12 0a6 4.5 0 1 0 -12 0Z", C.joue, 0.35) +
  oeil(-11) +
  oeil(11) +
  trait("M-19 -9C-15 -12 -9 -12 -5 -9.5M19 -9C15 -12 9 -12 5 -9.5", C.cheveux, 2.6) +
  trait("M1 2C3 6 4 9 2 11C0 12 -2 12 -3 11", C.traitPeau, 1.5, 0.8) +
  plein("M-8 21C-4 18.5 -2 19 0 20C2 19 4 18.5 8 21C4 26 -4 26 -8 21Z", C.levres) +
  trait("M-8 21C-3 22 3 22 8 21", C.traitPeau, 1.2) +
  reunion([["M-28 8C-37 4 -39 -14 -33 -25C-27 -39 -12 -45 2 -43C18 -45 32 -36 35 -23C39 -12 36 4 28 8C28 0 28 -8 24 -15C14 -16 4 -21 -3 -27C-8 -20 -17 -15 -24 -12C-27 -6 -28 0 -28 8Z", C.cheveux, C.traitCheveux]]) +
  trait("M-3 -28C-10 -34 -22 -31 -28 -20C-32 -12 -32 -5 -31 0M0 -30C10 -38 24 -33 29 -20C32 -12 32 -5 31 1M4 -27C12 -27 20 -23 25 -17", C.cheveuxClair, 2.2, 0.75);

/** Vue de dessus : le sommet du crâne et le bout du nez. */
const TETE_DESSUS =
  reunion([
    ["M-7 -30C-5 -40 5 -40 7 -30Z", C.peau, C.traitPeau],
    ["M-31 0C-33 -22 -18 -34 0 -34C18 -34 33 -22 31 0C32 22 18 36 0 36C-18 36 -32 22 -31 0Z", C.cheveux, C.traitCheveux],
  ]) + trait("M4 -30C0 -14 2 4 0 12M-8 -26C-20 -16 -24 4 -18 22M14 -26C24 -14 24 6 17 24", C.cheveuxClair, 2.2, 0.75);

function buste(m: Mannequin) {
  const j = m.articulations;
  const t = pt(j, "tete");
  const cou = pt(j, "cou");
  const axe = r1(cap(cou, t) + 90);
  const place = (s: number, dessin: string) => `<g transform="translate(${P(t)}) rotate(${axe})${s < 0 ? " scale(-1 1)" : ""}">${dessin}</g>`;
  if (!(j.epaule_p && j.epaule_l)) return `<g>${troncProfil(m)}${place(m.avant * (m.regard ?? 1), TETE_PROFIL)}</g>`;
  const dCou = gaine(droit(entre(entre(j.epaule_p, j.epaule_l, 0.5), cou, 0.1), entre(cou, t, 0.7), 1), [[0, 15, 15], [0.4, 11.5, 11.5], [1, 11.5, 11.5]]);
  const visage = m.vue === "dessus" ? place(1, TETE_DESSUS) : m.tourne ? place(m.tourne, TETE_PROFIL) : place(1, TETE_FACE);
  return `<g>${troncFace(j, dCou)}${visage}</g>`;
}

// ───────────── Équipements

const n = (v: unknown) => (typeof v === "number" ? v : 0);
const boiteR = (x: number, y: number, w: number, h: number, r: number, coul: string, tr: string) =>
  `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" rx="${r}" fill="${coul}" stroke="${tr}" stroke-width="2"/>`;

export function accessoire(o: Accessoire): string {
  const [t, ...v] = o;
  const [a = 0, b = 0, c = 0] = v.map(n);
  const forme = (d: string, coul: string) => `<path d="${d}" fill="${coul}" stroke="${C.traitChaise}" stroke-width="2" stroke-linejoin="round"/>`;
  const pied = (x: number, dx: number) => forme(trace([[x - 6, c + 14], [x + 6, c + 14], [x + dx + 4, SOL], [x + dx - 4, SOL]]), C.chaiseSombre);
  const assise = boiteR(a, c, b - a, 18, 7, C.chaise, C.traitChaise) + trait(`M${a + 8} ${c + 12}H${b - 8}`, C.chaiseSombre, 3);
  switch (t) {
    case "tapis":
      return `<polygon points="${a + 30},${c - 22} ${b + 30},${c - 22} ${b},${c + 8} ${a},${c + 8}" fill="${C.tapis}" stroke="${C.traitTapis}" stroke-width="2" stroke-linejoin="round"/>`;
    case "chaise": {
      // Chaise de profil : pieds, assise, dossier légèrement incliné du côté « cote ».
      const s = v[3] === "g" ? -1 : 1;
      const x = s < 0 ? a + 9 : b - 9;
      const y = s * 10;
      return `<g>${pied(a + 14, -8)}${pied(b - 14, 8)}${forme(trace([[x - 8, c + 4], [x + 8, c + 4], [x + 8 + y, c - 164], [x + 4 + y, c - 170], [x - 4 + y, c - 170], [x - 8 + y, c - 164]]), C.chaise)}${assise}</g>`;
    }
    case "chaise-face":
      return `<g>${pied(a + 18, -8)}${pied(b - 18, 8)}${boiteR(a + 12, c - 180, b - a - 24, 176, 16, C.chaiseSombre, C.traitChaise)}${boiteR(a + 22, c - 170, b - a - 44, 150, 10, C.chaise, "none")}${assise}</g>`;
    case "bureau":
      return `<g>${boiteR(a + 14, c + 14, 12, SOL - c - 14, 2, C.chaise, C.traitChaise)}${boiteR(b - 26, c + 14, 12, SOL - c - 14, 2, C.chaise, C.traitChaise)}${boiteR(a, c, b - a, 16, 3, C.bureau, C.traitBureau)}${trait(`M${a + 4} ${c + 11}H${b - 4}`, C.bureauSombre, 4)}</g>`;
    case "mur": {
      const d = v[1] === "d";
      return `<g><rect x="${d ? a : 0}" y="0" width="${d ? LARGEUR - a : a}" height="${SOL}" fill="#f6f6f4"/><line x1="${a}" y1="0" x2="${a}" y2="${SOL}" stroke="#c8c8c4" stroke-width="3"/></g>`;
    }
    case "elastique": {
      const d = trace(v[0] as unknown as Pt[], false);
      return trait(d, C.traitElastique, 11) + trait(d, C.elastique, 7.5);
    }
  }
}

export function calque(m: Mannequin, c: Calque): string {
  const deFace = Boolean(m.articulations.epaule_p);
  switch (c) {
    case "bras_l":
      return bras(m, "l", !deFace);
    case "jambe_l":
      return jambe(m, "l", !deFace);
    case "buste":
      return buste(m);
    case "jambe_p":
      return jambe(m, "p", false);
    case "bras_p":
      return bras(m, "p", false);
    default: {
      const o = m.objets[Number(c.slice(2))];
      return o ? accessoire(o) : "";
    }
  }
}

const HORIZON = 600;

/** Fond (mur, sol, ombre) puis les calques dans l’ordre. */
export function scene(m: Mannequin, vb: [number, number, number, number] = [0, 0, LARGEUR, HAUTEUR]): string {
  const xs = Object.values(m.articulations).map((p) => p[0]);
  const fond = `<rect x="${vb[0]}" y="${vb[1]}" width="${vb[2]}" height="${vb[3]}" fill="${m.sol ? COULEURS.sol : COULEURS.mur}"/>`;
  const sol = m.sol ? "" : `<rect x="${vb[0]}" y="${HORIZON}" width="${vb[2]}" height="${Math.max(vb[1] + vb[3] - HORIZON, 0)}" fill="${COULEURS.sol}"/>`;
  const ombre = m.sol
    ? ""
    : `<ellipse cx="${r1((Math.min(...xs) + Math.max(...xs)) / 2)}" cy="718" rx="${r1((Math.max(...xs) - Math.min(...xs)) / 2 + 20)}" ry="10" fill="#9a9a96" opacity=".3"/>`;
  return fond + sol + ombre + m.ordre.map((c) => calque(m, c)).join("");
}

/** SVG complet, cadré sur la personne et ses équipements. */
export function svgSchema(m: Mannequin, titre: string, classe = "schema-posture"): string {
  const vb = cadre(m);
  const echapper = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
  return `<svg class="${classe}" xmlns="http://www.w3.org/2000/svg" viewBox="${vb.join(" ")}" role="img" aria-label="${echapper(titre)}">${scene(m, vb)}</svg>`;
}
