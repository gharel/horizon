// Schémas d’origine des postures (spec 005), écrits en position clé d’après les consignes de src/contenus.ts.
// node outils/schemas/poses.ts  ->  src/schemas.json (les schémas reportés depuis l’appli, reportes.json, l’emportent)
// Angles absolus de chaque segment, en degrés : 0 vers le bas, 90 vers l’avant (droite de l’image), 180 vers le haut,
// -90 vers l’arrière. De profil, la personne regarde vers la droite ; de face, « p » est à gauche de l’image.
import { readFileSync, writeFileSync } from "node:fs";
import { PARTIES, type Accessoire, type Calque, type Mannequin, type Pt } from "../../src/coeur/mannequin.ts";

const RAD = Math.PI / 180;
const d = (p: Pt, a: number, l: number): Pt => [Math.round((p[0] + l * Math.sin(a * RAD)) * 10) / 10, Math.round((p[1] + l * Math.cos(a * RAD)) * 10) / 10];
type Seg = number | [number, number];
const ang = (s: Seg) => (typeof s === "number" ? s : s[0]);
const lon = (s: Seg, l: number) => (typeof s === "number" ? l : s[1]);

interface Corps {
  h: Pt;
  tr?: number;
  co?: number;
  te?: number;
  bp: [Seg, Seg, Seg];
  bl: [Seg, Seg, Seg];
  jp: [Seg, Seg, Seg];
  jl: [Seg, Seg, Seg];
  objets?: Accessoire[];
  face?: boolean;
  regard?: -1;
  /** De face, tête tournée vers la droite (+1) ou la gauche (−1) de l’image. */
  tourne?: 1 | -1;
  /** De face, bassin à l’horizontale même quand le buste se penche. */
  droit?: boolean;
  /** De face, épaules montées de tant. */
  haut?: number;
  /** Ordre des calques ; sans équipement, ceux-ci restent derrière la personne. */
  ordre?: Calque[];
  /** Main posée : poignet visé, angle de la main, côté du coude ; remplace bp ou bl. */
  mp?: Pose;
  ml?: Pose;
}
type Pose = [Pt, number, 1 | -1];

/** De face, les deux jambes passent devant le bassin. */
const FACE: Calque[] = ["bras_l", "buste", "jambe_l", "jambe_p", "bras_p"];

function corps(c: Corps): Mannequin {
  const tr = c.tr ?? 180;
  const co = c.co ?? tr;
  const e = d(c.h, tr, 150);
  const cou = d(e, co, 22);
  const a: Record<string, Pt> = { hanche: c.h, epaule: e, cou, tete: d(cou, c.te ?? co, 42) };
  for (const s of ["p", "l"] as const) {
    let ep = e;
    let hp = c.h;
    if (c.face) {
      const k = s === "p" ? -1 : 1;
      // Épaules et hanches de part et d’autre de l’axe du tronc.
      ep = d(e, tr - 90, 48 * k);
      hp = d(c.h, (c.droit ? 180 : tr) - 90, 26 * k);
      ep = [ep[0], ep[1] - (c.haut ?? 0)];
      a[`epaule_${s}`] = ep;
      a[`hanche_${s}`] = hp;
    }
    let [b1, b2, b3] = s === "p" ? c.bp : c.bl;
    const pose = s === "p" ? c.mp : c.ml;
    if (pose) {
      // Coude placé par les longueurs du bras (95) et de l’avant-bras (80).
      const [w, main, cote] = pose;
      const dx = w[0] - ep[0];
      const dy = w[1] - ep[1];
      const l = Math.min(174.5, Math.hypot(dx, dy));
      b1 = (Math.atan2(dx, dy) + cote * Math.acos((95 * 95 + l * l - 80 * 80) / (190 * l))) / RAD;
      const q = d(ep, b1, 95);
      b2 = Math.atan2(w[0] - q[0], w[1] - q[1]) / RAD;
      b3 = main;
    }
    const [j1, j2, j3] = s === "p" ? c.jp : c.jl;
    a[`coude_${s}`] = d(ep, ang(b1), lon(b1, 95));
    a[`poignet_${s}`] = d(a[`coude_${s}`], ang(b2), lon(b2, 80));
    a[`main_${s}`] = d(a[`poignet_${s}`], ang(b3), lon(b3, 40));
    a[`genou_${s}`] = d(hp, ang(j1), lon(j1, 130));
    a[`cheville_${s}`] = d(a[`genou_${s}`], ang(j2), lon(j2, 130));
    a[`pied_${s}`] = d(a[`cheville_${s}`], ang(j3), lon(j3, 62));
  }
  const objets = c.objets ?? [];
  const derriere = objets.flatMap((o, i) => (o[0] === "elastique" ? [] : [`o:${i}` as Calque]));
  const devant = objets.flatMap((o, i) => (o[0] === "elastique" ? [`o:${i}` as Calque] : []));
  return { vue: c.face ? "face" : "profil", avant: 1, ...(c.regard ? { regard: c.regard } : {}), ...(c.tourne ? { tourne: c.tourne } : {}), articulations: a, objets, ordre: c.ordre?.some((x) => x.startsWith("o:")) ? c.ordre : [...derriere, ...(c.ordre ?? (c.face ? FACE : PARTIES)), ...devant] };
}

// Repères communs.
const ASSIS: Pt = [500, 574];
const CHAISE: Accessoire = ["chaise", 420, 580, 590, "g"];
const ASSIS_FACE: Pt = [512, 574];
const CHAISE_FACE: Accessoire = ["chaise-face", 422, 602, 590];
const DEBOUT: Pt = [500, 444];
const BUREAU = (x: number): Accessoire => ["bureau", x, x + 320, 476];
/** Jambes assises de profil : cuisse à l’horizontale, tibia vertical, pied à plat. */
const JA: [Seg, Seg, Seg] = [90, 0, 90];
/** Jambes assises de face : cuisse vers soi (raccourcie), tibia vertical, pied vers soi. */
const JAF: [Seg, Seg, Seg] = [[0, 8], 0, [0, 10]];
/** Jambes debout de profil. */
const JD: [Seg, Seg, Seg] = [0, 0, 90];
const JDF: [Seg, Seg, Seg] = [0, 0, [0, 10]];
/** Mains posées sur les cuisses. */
const MAINS_CUISSES: [Seg, Seg, Seg] = [15, 80, 90];

const POSES: Record<string, Corps> = {
  assis: { h: ASSIS, tr: 186, bp: MAINS_CUISSES, bl: MAINS_CUISSES, jp: JA, jl: JA, objets: [CHAISE] },
  epaules: { h: ASSIS, tr: 180, bp: [8, 8, 5], bl: [8, 8, 5], jp: JA, jl: JA, objets: [CHAISE] },
  nuque: { face: true, h: ASSIS_FACE, tr: 180, co: 180, te: 150, bp: [5, 0, 0], bl: [-5, 0, 0], jp: JAF, jl: JAF, objets: [CHAISE_FACE] },
  menton: { h: ASSIS, tr: 180, co: 172, te: 186, bp: MAINS_CUISSES, bl: MAINS_CUISSES, jp: JA, jl: JA, objets: [CHAISE] },
  brasCroise: { face: true, h: ASSIS_FACE, tr: 180, bp: [[95, 80], [95, 80], 95], bl: [20, 120, 100], jp: JAF, jl: JAF, objets: [CHAISE_FACE] },
  inclinaisonLaterale: { face: true, h: ASSIS_FACE, tr: 160, co: 150, te: 150, bp: [170, 150, 150], bl: [10, 15, 5], jp: JAF, jl: JAF, objets: [CHAISE_FACE] },
  torsion: { face: true, h: ASSIS_FACE, tr: 180, co: 180, te: 180, bp: [[25, 80], [60, 70], 70], bl: [-15, -170, -160], jp: JAF, jl: JAF, objets: [CHAISE_FACE] },
  dosRond: { h: ASSIS, tr: 158, co: 130, te: 110, bp: [22, 45, 40], bl: [22, 45, 40], jp: JA, jl: JA, objets: [CHAISE] },
  dosCreux: { h: ASSIS, tr: 188, co: 192, te: 198, bp: [-25, -10, -5], bl: [-25, -10, -5], jp: JA, jl: JA, objets: [CHAISE] },
  flexionAvant: { h: ASSIS, tr: 112, co: 95, te: 75, bp: [10, 0, 0], bl: [10, 0, 0], jp: [90, 6, 90], jl: [90, 6, 90], objets: [CHAISE] },
  poignets: { h: ASSIS, tr: 172, co: 168, te: 165, bp: [90, 90, 175], bl: [90, 90, 175], jp: JA, jl: JA, objets: [CHAISE] },
  genouPoitrine: { h: ASSIS, tr: 180, bp: [45, 130, 120], bl: [40, 135, 120], jp: [150, 20, 95], jl: JA, objets: [CHAISE] },
  triceps: { h: ASSIS, tr: 180, bp: [170, 320, 320], bl: [160, 240, 230], jp: JA, jl: JA, objets: [CHAISE] },
  extensionJambe: { h: ASSIS, tr: 186, bp: MAINS_CUISSES, bl: MAINS_CUISSES, jp: [90, 90, 175], jl: JA, objets: [CHAISE] },
  respiration: { h: ASSIS, tr: 186, co: 180, te: 170, bp: MAINS_CUISSES, bl: MAINS_CUISSES, jp: JA, jl: JA, objets: [CHAISE] },
  regardLoin: { h: ASSIS, tr: 184, co: 182, te: 180, bp: MAINS_CUISSES, bl: MAINS_CUISSES, jp: JA, jl: JA, objets: [CHAISE] },
  poitrine: { h: DEBOUT, tr: 184, co: 186, te: 190, bp: [-35, -25, -20], bl: [-35, -25, -20], jp: JD, jl: JD },
  extensionDos: { h: [510, 444], tr: 198, co: 205, te: 210, bp: [-50, 45, 20], bl: [-50, 45, 20], jp: [-6, -2, 90], jl: [-6, -2, 90] },
  inclinaisonDebout: { face: true, h: DEBOUT, tr: 162, co: 152, te: 152, bp: [168, 150, 150], bl: [12, 10, 5], jp: [4, 0, [0, 10]], jl: [-4, 0, [0, 10]] },
  elevations: { face: true, h: DEBOUT, tr: 180, bp: [-88, -90, -90], bl: [88, 90, 90], jp: JDF, jl: JDF },
  elastique: {
    face: true,
    h: DEBOUT,
    tr: 180,
    bp: [-88, -90, -90],
    bl: [88, 90, 90],
    jp: JDF,
    jl: JDF,
    objets: [["elastique", [[260, 286], [470, 714], [554, 714], [764, 286]]]],
  },
  omoplates: { h: DEBOUT, tr: 180, bp: [-4, 90, 90], bl: [-4, 90, 90], jp: JD, jl: JD },
  rotationNuque: { face: true, h: DEBOUT, tr: 180, bp: [20, 100, 95], bl: [-20, -100, -95], jp: JDF, jl: JDF },
  ischios: { h: [380, 444], tr: 92, co: 92, te: 95, bp: [80, 80, 90], bl: [80, 80, 90], jp: [-4, 0, 90], jl: [-4, 0, 90], objets: [BUREAU(520)] },
  fente: { h: [480, 560], tr: 180, bp: [-35, 60, 70], bl: [-35, 60, 70], jp: [80, 2, 90], jl: [-35, -80, -20] },
  mollet: { h: [470, 446], tr: 158, co: 155, te: 150, bp: [95, 105, 90], bl: [95, 105, 90], jp: [22, -4, 90], jl: [-26, -26, 70], objets: [BUREAU(600)] },
  ischiosBureau: { h: [430, 446], tr: 140, co: 132, te: 125, bp: [40, 70, 80], bl: [40, 70, 80], jp: [78, 78, 170], jl: [0, 0, 90], objets: [["chaise", 600, 760, 584, "d"]] },
  pointes: { h: [500, 420], tr: 180, bp: [20, 60, 80], bl: [5, 5, 5], jp: [0, 0, 40], jl: [0, 0, 40], objets: [BUREAU(600)] },
  genouLeve: { h: DEBOUT, tr: 180, bp: [-35, 60, 70], bl: [-35, 60, 70], jp: [92, 0, 95], jl: JD },
  jambeArriere: { h: DEBOUT, tr: 172, co: 172, te: 172, bp: [20, 60, 80], bl: [20, 60, 80], jp: [-30, -30, 60], jl: [2, 0, 90], objets: [["chaise", 600, 760, 590, "g"]] },
  leverChaise: { h: [470, 560], tr: 150, co: 155, te: 160, bp: [90, 90, 90], bl: [90, 90, 90], jp: [80, 15, 90], jl: [80, 15, 90], objets: [["chaise", 330, 490, 590, "g"]] },
  pompesBureau: { h: [380, 526], tr: 129, co: 129, te: 132, bp: [70, 90, 90], bl: [70, 90, 90], jp: [-51, -51, 70], jl: [-51, -51, 70], objets: [BUREAU(620)] },
};

/** Bras calculé par mp ou ml. */
const N: [Seg, Seg, Seg] = [0, 0, 0];
const CUISSE = (p: Pt): Pose => [p, 80, -1];
const assise = (id: string, plus: Partial<Corps> = {}): Corps => ({ ...POSES[id], mp: CUISSE([590, 546]), ml: CUISSE([590, 546]), ...plus });
/** De face, les deux bras devant le buste. */
const DEVANT: Calque[] = ["buste", "jambe_l", "jambe_p", "bras_l", "bras_p"];
/** Corrections validées par l’utilisateur le 16 décembre 2026 : mains posées, pieds au sol, gestes lisibles. */
const CORRIGEES: Record<string, Corps> = {
  assis: assise("assis"),
  epaules: { face: true, h: ASSIS_FACE, tr: 180, haut: 24, bp: N, bl: N, mp: [[474, 556], 10, -1], ml: [[550, 556], -10, 1], ordre: DEVANT, jp: JAF, jl: JAF, objets: [CHAISE_FACE] },
  nuque: { ...POSES.nuque, co: 190, te: 212, mp: [[474, 566], 10, -1], ml: [[550, 566], -10, 1], ordre: DEVANT },
  menton: assise("menton", { co: 192, te: 180 }),
  // Le bras gauche, coude en bas, remonte devant le bras droit et le tient au-dessus du coude.
  brasCroise: { ...POSES.brasCroise, bp: [[93, 88], [93, 76], 93], bl: [[8, 84], [-165, 61], [-172, 40]], ordre: DEVANT.filter((x) => x !== "bras_l").concat("bras_l") },
  inclinaisonLaterale: { ...POSES.inclinaisonLaterale, droit: true, ml: [[600, 572], 10, 1] },
  torsion: { ...POSES.torsion, bp: [[-40, 70], [10, 60], [60, 25]], bl: N, ml: [[500, 560], -60, 1], ordre: ["bras_p", "buste", "jambe_l", "jambe_p", "bras_l"], tourne: -1 },
  dosRond: { ...POSES.dosRond, mp: [[614, 544], 60, -1], ml: [[614, 544], 60, -1] },
  // Bras tendus vers l’arrière, mains derrière le siège ; le dossier passe entre les deux bras.
  dosCreux: { ...POSES.dosCreux, bp: [-38, -36, -42], bl: [-32, -30, -36], ordre: ["bras_l", "o:0", "jambe_l", "buste", "jambe_p", "bras_p"] },
  flexionAvant: { ...POSES.flexionAvant, co: 80, te: 48, mp: [[650, 664], 30, -1], ml: [[650, 664], 30, -1] },
  // Les deux bras tendus se voient : mains jointes devant, l’une vers le haut, l’autre vers le bas.
  poignets: { ...POSES.poignets, bp: [80, 81, 168], bl: [96, 97, 12] },
  genouPoitrine: { ...POSES.genouPoitrine, mp: [[582, 492], 40, -1], ml: [[582, 492], 40, -1] },
  triceps: { ...POSES.triceps, bp: [170, 328, 338], bl: N, ml: [[508, 342], -80, -1] },
  extensionJambe: assise("extensionJambe"),
  respiration: assise("respiration"),
  inclinaisonDebout: { ...POSES.inclinaisonDebout, droit: true, jp: [-4, 0, [0, 10]], jl: [4, 0, [0, 10]], ml: [[560, 478], 5, 1] },
  omoplates: { face: true, h: DEBOUT, tr: 180, bp: [-14, [-75, 62], [-90, 30]], bl: [14, [75, 62], [90, 30]], jp: JDF, jl: JDF },
  rotationNuque: { ...POSES.rotationNuque, bp: [-9, [100, 88], [95, 26]], bl: [9, [-112, 88], [-95, 26]], ordre: DEVANT, tourne: -1 },
  ischios: { ...POSES.ischios, mp: [[700, 464], 90, -1], ml: [[700, 464], 90, -1], objets: [BUREAU(680)] },
  fente: { ...POSES.fente, jl: [-35, -97, 10] },
  mollet: { ...POSES.mollet, h: [470, 458], mp: [[618, 462], 90, -1], ml: [[618, 462], 90, -1], jp: [24, -4, 90], jl: [-20, -20, 90], objets: [BUREAU(600)] },
  ischiosBureau: { ...POSES.ischiosBureau, jp: [87, 87, 172], mp: [[612, 428], 80, -1], ml: [[612, 428], 80, -1], objets: [BUREAU(650)] },
  pointes: { h: [500, 404], tr: 180, bp: [4, 6, 4], bl: [-4, 2, 2], jp: [0, 0, 40], jl: [0, 0, 40] },
  jambeArriere: { ...POSES.jambeArriere, tr: 165, co: 168, te: 172, jp: [-52, -52, -10], mp: [[596, 412], 80, -1], ml: [[596, 412], 80, -1] },
  leverChaise: { ...POSES.leverChaise, h: [470, 552], tr: 142, co: 155, te: 170, jp: [78, -12, 90], jl: [78, -12, 90] },
  pompesBureau: { ...POSES.pompesBureau, mp: [[606, 462], 90, -1], ml: [[606, 462], 90, -1], objets: [BUREAU(596)] },
  regardLoin: assise("regardLoin"),
};

// Schémas reportés depuis l’appli (appliquer.ts) : ils l’emportent sur les poses écrites ici.
const lus = (u: URL): Record<string, Mannequin> => {
  try {
    return JSON.parse(readFileSync(u, "utf8"));
  } catch {
    return {};
  }
};
const reportes = lus(new URL("./reportes.json", import.meta.url));
const sortie: Record<string, Mannequin> = {};
for (const [id, c] of Object.entries(POSES)) sortie[id] = reportes[id] ?? corps(CORRIGEES[id] ?? c);
writeFileSync(new URL("../../src/schemas.json", import.meta.url), JSON.stringify(sortie) + "\n");
console.log(`${Object.keys(sortie).length} schémas écrits dans src/schemas.json (${Object.keys(reportes).length} reportés)`);
