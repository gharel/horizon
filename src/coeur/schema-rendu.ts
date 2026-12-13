// Dessin d’un schéma de posture (spec 005) en SVG, sous forme de texte : le même dessin sert dans l’appli et comme
// référence d’une illustration générée en local (outils/schemas/reference.ts). Personnage des médaillons : une femme,
// carré court châtain, brassière bleu ciel, legging gris, pieds nus ; chaise grise ; fond gris clair.
import { cadre, cap, HAUTEUR, LARGEUR, nez, pt, SOL, type Accessoire, type Calque, type Mannequin, type Pt } from "./mannequin.ts";

export const COULEURS = {
  peau: "#f2c29a",
  peauLoin: "#dba57c",
  brassiere: "#a9c9e9",
  brassiereLoin: "#8fb3d8",
  legging: "#8a8a8e",
  leggingLoin: "#727276",
  cheveux: "#6b4429",
  chaise: "#a3a3a7",
  chaiseSombre: "#8c8c90",
  bureau: "#c9a77c",
  mur: "#ececec",
  sol: "#dedede",
  elastique: "#e9875a",
};

const r1 = (v: number) => Math.round(v * 10) / 10;
const entre = (a: Pt, b: Pt, f: number): Pt => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
const membre = (a: Pt, b: Pt, larg: number, coul: string) =>
  `<line x1="${r1(a[0])}" y1="${r1(a[1])}" x2="${r1(b[0])}" y2="${r1(b[1])}" stroke="${coul}" stroke-width="${larg}" stroke-linecap="round"/>`;

function jambe(j: Record<string, Pt>, c: "p" | "l", loin: boolean) {
  const h = j[`hanche_${c}`] ?? pt(j, "hanche");
  const g = pt(j, `genou_${c}`);
  const ch = pt(j, `cheville_${c}`);
  const legging = loin ? COULEURS.leggingLoin : COULEURS.legging;
  const peau = loin ? COULEURS.peauLoin : COULEURS.peau;
  // Legging jusqu’à la cheville, pied nu.
  return `<g>${membre(h, g, 44, legging)}${membre(g, entre(g, ch, 0.92), 34, legging)}${membre(ch, pt(j, `pied_${c}`), 22, peau)}${membre(entre(g, ch, 0.9), ch, 26, peau)}</g>`;
}

function bras(j: Record<string, Pt>, c: "p" | "l", loin: boolean) {
  const e = j[`epaule_${c}`] ?? pt(j, "epaule");
  const co = pt(j, `coude_${c}`);
  const po = pt(j, `poignet_${c}`);
  const m = j[`main_${c}`];
  const peau = loin ? COULEURS.peauLoin : COULEURS.peau;
  return `<g>${membre(e, co, 26, peau)}${membre(co, po, 22, peau)}${m ? membre(po, m, 18, peau) : ""}</g>`;
}

/** Tronc de profil : brassière en haut, ventre nu, legging sur le bassin ; poitrine du côté du ventre. */
function troncProfil(m: Mannequin) {
  const j = m.articulations;
  const cou = pt(j, "cou");
  const hanche = pt(j, "hanche");
  const larg = m.largeur ?? 72;
  const l = Math.hypot(hanche[0] - cou[0], hanche[1] - cou[1]) || 1;
  const r = Math.min((larg / 2) * 0.75, l * 0.3) / l;
  const haut = entre(cou, hanche, r);
  const bas = entre(hanche, cou, r * 0.6);
  // Normale vers le ventre : le vecteur cou vers bassin tourné de 90° du côté de « avant ».
  const ux = (hanche[0] - cou[0]) / l;
  const uy = (hanche[1] - cou[1]) / l;
  const nx = uy * m.avant;
  const ny = -ux * m.avant;
  const poitrine = entre(cou, hanche, 0.36);
  const sein: Pt = [poitrine[0] + nx * (larg / 2 - 4), poitrine[1] + ny * (larg / 2 - 4)];
  return [
    membre(haut, bas, larg, COULEURS.peau),
    membre(haut, entre(cou, hanche, 0.5), larg, COULEURS.brassiere),
    `<circle cx="${r1(sein[0])}" cy="${r1(sein[1])}" r="${r1(larg * 0.3)}" fill="${COULEURS.brassiere}"/>`,
    membre(entre(cou, hanche, 0.78), hanche, larg + 4, COULEURS.legging),
  ].join("");
}

function troncFace(j: Record<string, Pt>) {
  const ep = pt(j, "epaule_p");
  const el = pt(j, "epaule_l");
  const hp = j.hanche_p ?? pt(j, "hanche");
  const hl = j.hanche_l ?? pt(j, "hanche");
  const mi = (a: Pt, b: Pt, f: number): Pt => entre(a, b, f);
  const bp = mi(ep, hp, 0.5);
  const bl = mi(el, hl, 0.5);
  const tp = mi(ep, hp, 0.72);
  const tl = mi(el, hl, 0.72);
  return [
    `<polygon points="${ep[0] - 10},${ep[1] - 6} ${el[0] + 10},${el[1] - 6} ${hl[0] + 16},${hl[1]} ${hp[0] - 16},${hp[1]}" fill="${COULEURS.peau}"/>`,
    `<polygon points="${ep[0] - 8},${ep[1] + 4} ${el[0] + 8},${el[1] + 4} ${bl[0] + 6},${bl[1]} ${bp[0] - 6},${bp[1]}" fill="${COULEURS.brassiere}"/>`,
    `<polygon points="${tp[0] - 12},${tp[1]} ${tl[0] + 12},${tl[1]} ${hl[0] + 22},${hl[1] + 30} ${hp[0] - 22},${hp[1] + 30}" fill="${COULEURS.legging}"/>`,
  ].join("");
}

function buste(m: Mannequin) {
  const j = m.articulations;
  const t = pt(j, "tete");
  const [x, y] = t;
  const n = nez(m);
  const deFace = Boolean(j.epaule_p && j.epaule_l);
  const tronc = deFace ? troncFace(j) : troncProfil(m);
  const axe = r1(cap(pt(j, "cou"), t) + 90);
  // Carré court : calotte sur le crâne et mèches jusqu’à la mâchoire à l’arrière (de profil) ou des deux côtés (de face).
  const sens = deFace ? 0 : -m.avant * (m.regard ?? 1);
  const cheveux = deFace
    ? `<path d="M${x - 37} ${y + 18}L${x - 37} ${y - 6}A37 38 0 0 1 ${x + 37} ${y - 6}L${x + 37} ${y + 18}L${x + 26} ${y + 18}L${x + 26} ${y - 14}L${x - 26} ${y - 14}L${x - 26} ${y + 18}Z" fill="${COULEURS.cheveux}" transform="rotate(${axe} ${x} ${y})"/>`
    : `<path d="M${x - 37} ${y - 6}A37 38 0 0 1 ${x + 37} ${y - 6}L${x + 4 * sens} ${y - 10}Z" fill="${COULEURS.cheveux}" transform="rotate(${axe} ${x} ${y})"/>` +
      `<path d="M${x + 36 * sens} ${y - 8}A37 38 0 0 ${sens > 0 ? 1 : 0} ${x + 30 * sens} ${y + 26}L${x + 10 * sens} ${y + 22}L${x + 8 * sens} ${y - 8}Z" fill="${COULEURS.cheveux}" transform="rotate(${axe} ${x} ${y})"/>`;
  const nezDessin = n
    ? `<path d="M${r1(x + (n[0] - x) * 0.55 - (n[1] - y) * 0.2)} ${r1(y + (n[1] - y) * 0.55 + (n[0] - x) * 0.2)}L${n[0]} ${n[1]}L${r1(x + (n[0] - x) * 0.55 + (n[1] - y) * 0.2)} ${r1(y + (n[1] - y) * 0.55 - (n[0] - x) * 0.2)}Z" fill="${COULEURS.peau}" stroke="${COULEURS.peau}" stroke-width="6" stroke-linejoin="round"/>`
    : "";
  return `<g>${tronc}${membre(pt(j, "cou"), t, 22, COULEURS.peau)}${nezDessin}<ellipse cx="${x}" cy="${y}" rx="32" ry="38" fill="${COULEURS.peau}" transform="rotate(${axe} ${x} ${y})"/>${cheveux}</g>`;
}

const n = (v: unknown) => (typeof v === "number" ? v : 0);

export function accessoire(o: Accessoire): string {
  const [t, ...v] = o;
  const [a = 0, b = 0, c = 0] = v.map(n);
  switch (t) {
    case "tapis":
      return `<polygon points="${a + 30},${c - 22} ${b + 30},${c - 22} ${b},${c + 8} ${a},${c + 8}" fill="#9fb8b0"/>`;
    case "chaise": {
      // Chaise de bureau de profil : assise, dossier du côté « cote », pied central et piètement.
      const xd = v[3] === "g" ? a + 4 : b - 18;
      const mx = (a + b) / 2;
      return `<g fill="${COULEURS.chaise}"><rect x="${a}" y="${c}" width="${b - a}" height="18" rx="6"/><rect x="${xd}" y="${c - 170}" width="14" height="172" rx="6"/><rect x="${mx - 6}" y="${c + 18}" width="12" height="${SOL - c - 34}" fill="${COULEURS.chaiseSombre}"/><rect x="${a + 10}" y="${SOL - 18}" width="${b - a - 20}" height="10" rx="5" fill="${COULEURS.chaiseSombre}"/></g>`;
    }
    case "chaise-face": {
      const mx = (a + b) / 2;
      return `<g fill="${COULEURS.chaise}"><rect x="${a + 12}" y="${c - 190}" width="${b - a - 24}" height="150" rx="14" fill="${COULEURS.chaiseSombre}"/><rect x="${a}" y="${c}" width="${b - a}" height="18" rx="6"/><rect x="${mx - 6}" y="${c + 18}" width="12" height="${SOL - c - 34}" fill="${COULEURS.chaiseSombre}"/><rect x="${a + 10}" y="${SOL - 18}" width="${b - a - 20}" height="10" rx="5" fill="${COULEURS.chaiseSombre}"/></g>`;
    }
    case "bureau":
      return `<g fill="${COULEURS.bureau}"><rect x="${a}" y="${c}" width="${b - a}" height="16" rx="3"/><rect x="${a + 12}" y="${c + 16}" width="12" height="${SOL - c - 16}"/><rect x="${b - 24}" y="${c + 16}" width="12" height="${SOL - c - 16}"/></g>`;
    case "mur": {
      const d = v[1] === "d";
      return `<g><rect x="${d ? a : 0}" y="0" width="${d ? LARGEUR - a : a}" height="${SOL}" fill="#f6f6f4"/><line x1="${a}" y1="0" x2="${a}" y2="${SOL}" stroke="#c8c8c4" stroke-width="3"/></g>`;
    }
    case "elastique": {
      const pts = (v[0] as unknown as Pt[]).map((p) => p.join(",")).join(" ");
      return `<polyline points="${pts}" fill="none" stroke="${COULEURS.elastique}" stroke-width="10" stroke-linejoin="round" stroke-linecap="round"/>`;
    }
  }
}

export function calque(m: Mannequin, c: Calque): string {
  const j = m.articulations;
  const deFace = Boolean(j.epaule_p);
  switch (c) {
    case "bras_l":
      return bras(j, "l", !deFace);
    case "jambe_l":
      return jambe(j, "l", !deFace);
    case "buste":
      return buste(m);
    case "jambe_p":
      return jambe(j, "p", false);
    case "bras_p":
      return bras(j, "p", false);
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
