// Schémas des postures (spec 005), au format des mannequins de pose de Fonte (repère 1024 × 768, sol à 712), retouchables.
// Porté de fonte/src/domaine/mannequin.ts ; équipements réduits à ceux du yoga de bureau (chaise, bureau, mur, tapis,
// élastique).
// Les articulations forment un arbre : un geste fait tourner une articulation et tout ce qui la suit autour de
// l’articulation du dessus, qui reste fixe ; les longueurs ne changent donc jamais.

export type Pt = [number, number];
export type Vue = 'profil' | 'face' | 'trois-quarts' | 'dessus';
export const VUES_EDITABLES: Vue[] = ['profil', 'face', 'dessus'];
export const LARGEUR = 1024;
export const HAUTEUR = 768;
export const SOL = 712;

export type Cote = 'p' | 'l';
export type Partie = 'bras_l' | 'jambe_l' | 'buste' | 'jambe_p' | 'bras_p';
export const PARTIES: Partie[] = ['bras_l', 'jambe_l', 'buste', 'jambe_p', 'bras_p'];
export type Calque = Partie | `o:${number}`;

export const TYPES_ACCESSOIRE = ['chaise', 'chaise-face', 'bureau', 'mur', 'tapis', 'elastique'] as const;
export type TypeAccessoire = (typeof TYPES_ACCESSOIRE)[number];
/** Accessoire au format de mannequin.py : le type, puis ses valeurs (nombres, côté « g » ou « d », liste de points). */
export type Accessoire = [TypeAccessoire, ...(number | string | Pt[])[]];

type Role = 'x' | 'y' | 'r' | 'a' | 'cote' | 'pts';
const ROLES: Record<TypeAccessoire, Role[]> = {
  chaise: ['x', 'x', 'y', 'cote'], 'chaise-face': ['x', 'x', 'y'], bureau: ['x', 'x', 'y'], mur: ['x', 'cote'], tapis: ['x', 'x', 'y'], elastique: ['pts'],
};
export const NOMS_ACCESSOIRE: Record<TypeAccessoire, string> = {
  chaise: 'Chaise', 'chaise-face': 'Chaise vue de face', bureau: 'Bureau', mur: 'Mur', tapis: 'Tapis', elastique: 'Élastique',
};

export interface Mannequin {
  vue: Vue;
  /** Côté du ventre : +1 à droite du sens bassin vers épaules (debout, regard vers la droite de l’image), −1 de l’autre. */
  avant: 1 | -1;
  /** Tête tournée vers l’arrière du corps. */
  regard?: -1;
  /** De face : tête tournée vers la droite (+1) ou la gauche (−1) de l’image. */
  tourne?: 1 | -1;
  articulations: Record<string, Pt>;
  objets: Accessoire[];
  /** Ordre de dessin, du dessous vers le dessus. */
  ordre: Calque[];
  /** Largeur du buste de profil (84 par défaut). */
  largeur?: number;
  /** Vu de dessus : tout le fond est le sol, sans ombre. */
  sol?: true;
}

const RAD = Math.PI / 180;
const r1 = (v: number) => Math.round(v * 10) / 10;
/** Point d’une articulation (l’origine si elle manque : un mannequin vérifié les a toutes). */
export const pt = (a: Record<string, Pt>, k: string): Pt => a[k] ?? [0, 0];
export const cap = (p: Pt, q: Pt) => Math.atan2(q[1] - p[1], q[0] - p[0]) / RAD;
export const norm = (x: number) => ((((x + 180) % 360) + 360) % 360) - 180;
const tournerPt = (p: Pt, c: Pt, deg: number): Pt => {
  const a = deg * RAD;
  const dx = p[0] - c[0];
  const dy = p[1] - c[1];
  return [r1(c[0] + dx * Math.cos(a) - dy * Math.sin(a)), r1(c[1] + dx * Math.sin(a) + dy * Math.cos(a))];
};

// ───────────── Squelette

export const ARTICULATIONS_BASE = ['hanche', 'epaule', 'cou', 'tete', ...(['p', 'l'] as const).flatMap((c) => [`coude_${c}`, `poignet_${c}`, `main_${c}`, `genou_${c}`, `cheville_${c}`, `pied_${c}`])];
export const ARTICULATIONS_FACE = ['epaule_p', 'epaule_l', 'hanche_p', 'hanche_l'];

/** Articulation du dessus (autour de laquelle tourne celle-ci), ou null pour le bassin. */
export function parent(nom: string, arts: Record<string, Pt>): string | null {
  const c = nom.slice(-1);
  const de = (k: string, sinon: string) => (arts[`${k}_${c}`] ? `${k}_${c}` : sinon);
  if (nom === 'hanche') return null;
  if (nom === 'epaule' || nom === 'hanche_p' || nom === 'hanche_l') return 'hanche';
  if (nom === 'epaule_p' || nom === 'epaule_l' || nom === 'cou') return 'epaule';
  if (nom === 'tete') return 'cou';
  if (nom.startsWith('coude')) return de('epaule', 'epaule');
  if (nom.startsWith('poignet')) return `coude_${c}`;
  if (nom.startsWith('main')) return `poignet_${c}`;
  if (nom.startsWith('genou')) return de('hanche', 'hanche');
  if (nom.startsWith('cheville')) return `genou_${c}`;
  if (nom.startsWith('pied')) return `cheville_${c}`;
  return 'hanche';
}

/** L’articulation et tout ce qui la suit. */
export function descendants(nom: string, arts: Record<string, Pt>): string[] {
  const r = [nom];
  for (let i = 0; i < r.length; i++) for (const k of Object.keys(arts)) if (!r.includes(k) && parent(k, arts) === r[i]) r.push(k);
  return r;
}

const avecPoints = (m: Mannequin, f: (k: string, p: Pt) => Pt, quels?: string[]): Mannequin => ({
  ...m,
  articulations: Object.fromEntries(Object.entries(m.articulations).map(([k, p]) => [k, !quels || quels.includes(k) ? f(k, p) : p])),
});

/** Tourne l’articulation vers le point visé autour de celle du dessus ; le bassin déplace toute la personne. */
export function pivoter(m: Mannequin, nom: string, vers: Pt): Mannequin {
  const a = m.articulations;
  const p = a[nom];
  if (!p) return m;
  const pere = parent(nom, a);
  if (!pere) {
    const dx = vers[0] - p[0];
    const dy = vers[1] - p[1];
    return avecPoints(m, (_, q) => [r1(q[0] + dx), r1(q[1] + dy)]);
  }
  const c = pt(a, pere);
  if (Math.hypot(vers[0] - c[0], vers[1] - c[1]) < 1) return m;
  const d = norm(cap(c, vers) - cap(c, p));
  return avecPoints(m, (_, q) => tournerPt(q, c, d), descendants(nom, a));
}

/** Tourne toute la personne autour du bassin. */
export function tournerPersonne(m: Mannequin, d: number): Mannequin {
  const c = pt(m.articulations, 'hanche');
  return avecPoints(m, (_, q) => tournerPt(q, c, d));
}

/** De profil, tourne la tête vers l’avant ou l’arrière ; de face, tour à tour à droite, à gauche de l’image, puis vers soi. */
export const retournerTete = (m: Mannequin): Mannequin => {
  const r = { ...m };
  if (m.vue === 'face') {
    if (m.tourne === -1) delete r.tourne;
    else r.tourne = m.tourne === 1 ? -1 : 1;
    return r;
  }
  if (m.regard) delete r.regard;
  else r.regard = -1;
  return r;
};
export const inverserAvant = (m: Mannequin): Mannequin => ({ ...m, avant: m.avant === 1 ? -1 : 1 });

// ───────────── Amplitudes (vue de profil)

export type Genre = 'hanche' | 'genou' | 'cheville' | 'epaule' | 'coude' | 'poignet' | 'cou';
export type Jointure = `${Exclude<Genre, 'cou'>}_${Cote}` | 'cou';
export const LIMITES: Record<Genre, [number, number]> = {
  hanche: [-100, 175], genou: [-5, 165], cheville: [0, 125], epaule: [-80, 200], coude: [-10, 160], poignet: [-95, 95], cou: [-75, 65],
};
export const JOINTURES: Jointure[] = [...(['p', 'l'] as const).flatMap((c) => (['hanche', 'genou', 'cheville', 'epaule', 'coude', 'poignet'] as const).map((g) => `${g}_${c}` as Jointure)), 'cou'];
const genre = (j: Jointure) => j.replace(/_[pl]$/, '') as Genre;

/** Segments d’une jointure : sommet, bout du segment amont, bout du segment aval (le point qu’on tourne), signe de la flexion. */
function segments(m: Mannequin, j: Jointure): { o: Pt; amont: Pt; bout: string; k: number } | null {
  const a = m.articulations;
  const c = j.slice(-1);
  const g = genre(j);
  const s = m.avant;
  switch (g) {
    case 'hanche':
      return { o: pt(a, 'hanche'), amont: pt(a, 'epaule'), bout: `genou_${c}`, k: -s };
    case 'genou':
      return { o: pt(a, `genou_${c}`), amont: pt(a, 'hanche'), bout: `cheville_${c}`, k: s };
    case 'cheville':
      return { o: pt(a, `cheville_${c}`), amont: pt(a, `genou_${c}`), bout: `pied_${c}`, k: -s };
    case 'epaule':
      return { o: pt(a, 'epaule'), amont: [2 * pt(a, 'epaule')[0] - pt(a, 'hanche')[0], 2 * pt(a, 'epaule')[1] - pt(a, 'hanche')[1]], bout: `coude_${c}`, k: -s };
    case 'coude':
      return { o: pt(a, `coude_${c}`), amont: pt(a, 'epaule'), bout: `poignet_${c}`, k: -s };
    case 'poignet':
      return { o: pt(a, `poignet_${c}`), amont: pt(a, `coude_${c}`), bout: `main_${c}`, k: -s };
    case 'cou':
      return { o: pt(a, 'cou'), amont: pt(a, 'hanche'), bout: 'tete', k: s };
  }
}

/** Angle de la jointure, flexion positive (genou : vers l’arrière), ou null hors de la vue de profil. */
export function angleDe(m: Mannequin, j: Jointure): number | null {
  if (m.vue !== 'profil' || m.articulations.epaule_p) return null;
  const x = segments(m, j);
  const b = x && m.articulations[x.bout];
  if (!x || !b) return null;
  // Angle entre le prolongement du segment amont et le segment aval.
  const v = x.k * norm(cap(x.o, b) - cap(x.amont, x.o));
  const g = genre(j);
  const min = g === 'epaule' ? LIMITES.epaule[0] : g === 'hanche' || g === 'cou' || g === 'poignet' ? -180 : -90;
  return v < min ? v + 360 : v;
}

export function horsLimites(m: Mannequin): { j: Jointure; angle: number; bout: string }[] {
  return JOINTURES.flatMap((j) => {
    const v = angleDe(m, j);
    if (v === null) return [];
    const [min, max] = LIMITES[genre(j)];
    return v < min - 0.5 || v > max + 0.5 ? [{ j, angle: Math.round(v), bout: segments(m, j)?.bout ?? 'tete' }] : [];
  });
}

/** Ramène une jointure dans ses bornes : son bout et tout ce qui le suit tournent autour d’elle. */
export function bornerJointure(m: Mannequin, j: Jointure): Mannequin {
  const v = angleDe(m, j);
  const x = segments(m, j);
  if (v === null || !x) return m;
  const [min, max] = LIMITES[genre(j)];
  const e = Math.min(max, Math.max(min, v)) - v;
  if (Math.abs(e) < 0.01) return m;
  return avecPoints(m, (_, q) => tournerPt(q, x.o, e / x.k), descendants(x.bout, m.articulations));
}

/**
 * Après un geste : seules les jointures que le geste a changées sont ramenées dans leurs bornes. Dit aussi la première
 * jointure arrêtée à sa borne (la butée), pour la montrer.
 */
export function bornerAvecButee(avant: Mannequin, apres: Mannequin): { m: Mannequin; butee: Jointure | null } {
  let q = apres;
  let butee: Jointure | null = null;
  for (const j of JOINTURES) {
    const v0 = angleDe(avant, j);
    const v1 = angleDe(q, j);
    if (v1 === null || (v0 !== null && Math.abs(norm(v1 - v0)) < 0.01)) continue;
    const r = bornerJointure(q, j);
    if (r !== q) butee ??= j;
    q = r;
  }
  return { m: q, butee };
}

export const borner = (avant: Mannequin, apres: Mannequin): Mannequin => bornerAvecButee(avant, apres).m;

/** Bouton « Ramener dans l’amplitude » : chaque jointure au-delà de ses bornes y revient. */
export function ramenerDansAmplitude(m: Mannequin): Mannequin {
  let q = m;
  for (const { j } of horsLimites(m)) q = bornerJointure(q, j);
  return q;
}

/** Les amplitudes ne se mesurent que de profil (une seule épaule, un seul bassin). */
export const amplitudesMesurees = (m: Mannequin) => m.vue === 'profil' && !m.articulations.epaule_p;

/** Sommet d’une jointure : le point du dessin autour duquel elle plie. */
export const sommetDe = (j: Jointure): string => j.replace(/^(hanche|epaule)_[pl]$/, '$1');

/** Bout de chaque jointure : le point que l’on fait glisser pour la plier. */
const BOUT: Record<Genre, string> = { hanche: 'genou', genou: 'cheville', cheville: 'pied', epaule: 'coude', coude: 'poignet', poignet: 'main', cou: 'tete' };
export const boutDe = (j: Jointure): string => (j === 'cou' ? 'tete' : `${BOUT[genre(j)]}_${j.slice(-1)}`);

/** Jointure que plie le glissement d’une articulation (genou proche : la hanche proche), ou null (bassin, épaules, cou). */
export const jointureDe = (a: string): Jointure | null => JOINTURES.find((j) => boutDe(j) === a) ?? null;

/** Ligne d’état : la jointure que plie l’articulation choisie et son angle (« hanche », 112), de profil seulement. */
export function angleDuGeste(m: Mannequin, a: string): { nom: string; angle: number } | null {
  const j = jointureDe(a);
  const v = j && angleDe(m, j);
  if (!j || v === null) return null;
  return { nom: NOM_BASE[genre(j)]?.[0] ?? genre(j), angle: Math.round(v) };
}

// ───────────── Noms (casse de phrase pour les listes, minuscules dans une phrase)

export const NOMS_PARTIE: Record<Partie, string> = { bras_l: 'Bras éloigné', jambe_l: 'Jambe éloignée', buste: 'Buste et tête', jambe_p: 'Jambe proche', bras_p: 'Bras proche' };
/** Un clic sur un calque choisit cette articulation. */
export const ARTICULATION_DU_CALQUE: Record<Partie, string> = { bras_p: 'coude_p', bras_l: 'coude_l', jambe_p: 'genou_p', jambe_l: 'genou_l', buste: 'hanche' };
/** Calque d’une articulation (pour le surligner). */
export const partieDe = (a: string): Partie =>
  (/^(coude|poignet|main|epaule)_/.test(a) ? `bras_${a.slice(-1)}` : /^(genou|cheville|pied|hanche)_/.test(a) ? `jambe_${a.slice(-1)}` : 'buste') as Partie;

const NOM_BASE: Record<string, [string, boolean]> = {
  hanche: ['hanche', true], epaule: ['épaule', true], cou: ['cou', false], tete: ['tête', true], coude: ['coude', false], poignet: ['poignet', false],
  main: ['main', true], genou: ['genou', false], cheville: ['cheville', true], pied: ['pointe du pied', true],
};
export const majuscule = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Nom d’une articulation, en casse de phrase : proche et éloigné de profil, gauche et droite de face et de dessus. */
export function nomArticulation(a: string, vue: Vue): string {
  if (a === 'hanche') return 'Bassin (déplace la personne)';
  if (a === 'epaule') return 'Épaules';
  const m = /^(.*)_([pl])$/.exec(a);
  const [nom, feminin] = NOM_BASE[m?.[1] ?? a] ?? [a, false];
  if (!m) return majuscule(nom);
  const deFace = vue === 'face' || vue === 'dessus';
  const cote = m[2] === 'p' ? (deFace ? 'gauche' : 'proche') : deFace ? (feminin ? 'droite' : 'droit') : feminin ? 'éloignée' : 'éloigné';
  return majuscule(`${nom} ${cote}`);
}

/** Nom d’une jointure dans une phrase : « genou proche », « épaule éloignée », « cou ». */
export const nomJointure = (j: Jointure): string => nomArticulation(j, 'profil').toLowerCase();

/** Même dessin (pour savoir si une retouche a changé quelque chose ou revient à l’origine). */
export function memeMannequin(a: Mannequin, b: Mannequin): boolean {
  const cle = (m: Mannequin) =>
    JSON.stringify([m.vue, m.avant, m.regard ?? 1, m.tourne ?? 0, m.largeur ?? null, Object.keys(m.articulations).sort().map((k) => [k, m.articulations[k]]), m.objets, m.ordre]);
  return a === b || cle(a) === cle(b);
}

// ───────────── Calques

export function deplacerCalque(ordre: Calque[], i: number, sens: 1 | -1): Calque[] {
  const j = i + sens;
  if (i < 0 || j < 0 || j >= ordre.length) return ordre;
  const l = [...ordre];
  const x = l[i];
  const y = l[j];
  if (x === undefined || y === undefined) return ordre;
  [l[i], l[j]] = [y, x];
  return l;
}

// ───────────── Vues

const ECART = { epaule: 48, hanche: 26 };

/** Change de vue : de face et de dessus, épaules et hanches gauche et droite ; de profil, un seul point chacune. */
export function changerVue(m: Mannequin, vue: Vue): Mannequin {
  if (vue === m.vue) return m;
  const a = m.articulations;
  let r: Mannequin = { ...m, vue };
  if (vue !== 'face') delete r.tourne;
  const cotes = vue === 'face' || vue === 'dessus';
  if (cotes && !a.epaule_p) {
    for (const [base, e] of Object.entries(ECART) as ['epaule' | 'hanche', number][])
      for (const [c, s] of [['p', -1], ['l', 1]] as const) {
        const pts = { ...r.articulations, [`${base}_${c}`]: [r1(pt(a, base)[0] + s * e), pt(a, base)[1]] as Pt };
        r = { ...r, articulations: pts };
        const premier = base === 'epaule' ? `coude_${c}` : `genou_${c}`;
        r = avecPoints(r, (_, q) => [r1(q[0] + s * e), q[1]], descendants(premier, r.articulations));
      }
  } else if (!cotes && vue !== 'trois-quarts' && a.epaule_p) {
    for (const base of ['epaule', 'hanche'] as const)
      for (const c of ['p', 'l'] as const) {
        const cote = r.articulations[`${base}_${c}`];
        if (!cote) continue;
        const dx = pt(a, base)[0] - cote[0];
        const dy = pt(a, base)[1] - cote[1];
        const premier = base === 'epaule' ? `coude_${c}` : `genou_${c}`;
        r = avecPoints(r, (_, q) => [r1(q[0] + dx), r1(q[1] + dy)], descendants(premier, r.articulations));
        const retire = `${base}_${c}`;
        r = { ...r, articulations: Object.fromEntries(Object.entries(r.articulations).filter(([k]) => k !== retire)) };
      }
  }
  return r;
}

// ───────────── Accessoires

const nombre = (v: unknown, d = 0) => (typeof v === 'number' ? v : d);

/** Valeurs d’un accessoire, nommées par rôle (x1, x2, y, r, a, cote, pts). */
function lire(o: Accessoire): { xs: number[]; ys: number[]; y?: number; r?: number; a?: number; cote?: string; pts?: Pt[] } {
  const roles = ROLES[o[0]];
  const v: ReturnType<typeof lire> = { xs: [], ys: [] };
  roles.forEach((role, i) => {
    const x = o[i + 1];
    if (x === undefined) return;
    if (role === 'x') v.xs.push(nombre(x));
    else if (role === 'y') {
      v.ys.push(nombre(x));
      v.y ??= nombre(x);
    }
    else if (role === 'r') v.r = nombre(x);
    else if (role === 'a') v.a = nombre(x);
    else if (role === 'cote') v.cote = String(x);
    else v.pts = x as Pt[];
  });
  return v;
}
const ecrire = (o: Accessoire, f: (role: Role, v: number | string | Pt[], n: number) => number | string | Pt[]): Accessoire => {
  const roles = ROLES[o[0]];
  const vus: Partial<Record<Role, number>> = {};
  return [o[0], ...o.slice(1).map((v, i) => {
    const role = roles[i] ?? 'x';
    const n = vus[role] ?? 0;
    vus[role] = n + 1;
    return f(role, v as number | string | Pt[], n);
  })] as Accessoire;
};

export function nouvelAccessoire(t: TypeAccessoire): Accessoire {
  const d: Record<TypeAccessoire, Accessoire> = {
    chaise: ['chaise', 420, 580, 590, 'g'], 'chaise-face': ['chaise-face', 420, 580, 590], bureau: ['bureau', 620, 960, 476],
    mur: ['mur', 900, 'd'], tapis: ['tapis', 120, 900, 700], elastique: ['elastique', [[400, 700], [500, 400]]],
  };
  return structuredClone(d[t]);
}

/** Accessoires tenus ou tendus (élastique) : devant la personne ; le reste derrière. */
const DEVANT = new Set<TypeAccessoire>(['elastique']);

export function ajouterAccessoire(m: Mannequin, o: Accessoire): Mannequin {
  const objets = [...m.objets, o];
  const c: Calque = `o:${objets.length - 1}`;
  return { ...m, objets, ordre: DEVANT.has(o[0]) ? [...m.ordre, c] : [c, ...m.ordre] };
}

export function retirerAccessoire(m: Mannequin, i: number): Mannequin {
  return {
    ...m,
    objets: m.objets.filter((_, n) => n !== i),
    ordre: m.ordre.filter((c) => c !== `o:${i}`).map((c) => (c.startsWith('o:') && Number(c.slice(2)) > i ? (`o:${Number(c.slice(2)) - 1}` as Calque) : c)),
  };
}

export const remplacerAccessoire = (m: Mannequin, i: number, o: Accessoire): Mannequin => ({ ...m, objets: m.objets.map((x, n) => (n === i ? o : x)) });

export function deplacerAccessoire(o: Accessoire, dx: number, dy: number): Accessoire {
  return ecrire(o, (role, v) => {
    if (role === 'x') return r1(nombre(v) + dx);
    if (role === 'y') return r1(nombre(v) + dy);
    if (role === 'pts') return (v as Pt[]).map((p): Pt => [r1(p[0] + dx), r1(p[1] + dy)]);
    return v;
  });
}

/** Boîte [x0, y0, x1, y1] pour le toucher et le cadre de sélection. */
export function boite(o: Accessoire): [number, number, number, number] {
  const v = lire(o);
  const [x1 = 0, x2 = x1] = v.xs;
  const y = v.y ?? 0;
  switch (o[0]) {
    case 'tapis': return [x1, y - 22, x2 + 30, y + 8];
    case 'chaise': return [x1, y - 170, x2, SOL];
    case 'chaise-face': return [x1, y - 190, x2, SOL];
    case 'bureau': return [x1, y - 4, x2, SOL];
    case 'mur': return v.cote === 'd' ? [x1, 0, LARGEUR, SOL] : [0, 0, x1, SOL];
    case 'elastique': {
      const p = v.pts ?? [];
      return [Math.min(...p.map((q) => q[0])) - 10, Math.min(...p.map((q) => q[1])) - 10, Math.max(...p.map((q) => q[0])) + 10, Math.max(...p.map((q) => q[1])) + 10];
    }
  }
}

export function contient(o: Accessoire, p: Pt, marge = 6): boolean {
  const [x0, y0, x1, y1] = boite(o);
  return p[0] >= x0 - marge && p[0] <= x1 + marge && p[1] >= y0 - marge && p[1] <= y1 + marge;
}

/** Poignées : taille (deuxième x et hauteur, ou rayon), ou chaque point d’un élastique et d’un câble. */
export function poignees(o: Accessoire): Pt[] {
  const v = lire(o);
  if (v.pts) return v.pts;
  if (v.xs.length >= 2) {
    return [[v.xs[1] ?? 0, v.ys[1] ?? v.y ?? boite(o)[1]]];
  }
  return [];
}

/** La poignée n tirée au point p. */
export function tirerPoignee(o: Accessoire, n: number, p: Pt): Accessoire {
  const v = lire(o);
  if (v.pts) return ecrire(o, (role, x) => (role === 'pts' ? (x as Pt[]).map((q, i): Pt => (i === n ? [r1(p[0]), r1(p[1])] : q)) : x));
  return ecrire(o, (role, x, nx) => {
    if (role === 'x' && nx === 1) return r1(Math.max((v.xs[0] ?? 0) + 20, p[0]));
    if (role === 'y' && nx === v.ys.length - 1) return r1(Math.min(SOL - 10, Math.max(10, p[1])));
    return x;
  });
}

/** Aucun équipement d’Horizon ne tourne ; la chaise et le mur se retournent. */
export const peutTourner = (_o: Accessoire) => false;
export const peutRetourner = (o: Accessoire) => o[0] === 'chaise' || o[0] === 'mur';
export const tournerAccessoire = (o: Accessoire, d: number): Accessoire => ecrire(o, (role, x) => (role === 'a' ? r1(norm(nombre(x) + d)) : x));
export const retournerAccessoire = (o: Accessoire): Accessoire => ecrire(o, (role, x) => (role === 'cote' ? (x === 'g' ? 'd' : 'g') : x));

// ───────────── Mannequin de départ

/** Personne debout de profil, regard vers la droite (mêmes longueurs que les mannequins de Fonte). */
export function debout(): Mannequin {
  const d = (p: Pt, a: number, l: number): Pt => [Math.round(p[0] + l * Math.sin(a * RAD)), Math.round(p[1] + l * Math.cos(a * RAD))];
  const h: Pt = [500, 444];
  const e = d(h, 180, 150);
  const cou = d(e, 180, 22);
  const a: Record<string, Pt> = { hanche: h, epaule: e, cou, tete: d(cou, 180, 42) };
  for (const c of ['p', 'l']) {
    const co = d(e, 0, 95);
    const po = d(co, 0, 80);
    a[`coude_${c}`] = co;
    a[`poignet_${c}`] = po;
    a[`main_${c}`] = d(po, 0, 40);
    const ge = d(h, 0, 130);
    const ch = d(ge, 0, 130);
    a[`genou_${c}`] = ge;
    a[`cheville_${c}`] = ch;
    a[`pied_${c}`] = d(ch, 90, 62);
  }
  return { vue: 'profil', avant: 1, articulations: a, objets: [], ordre: [...PARTIES] };
}

/** Bouton « Défaut » de l’éditeur : la personne debout, de profil ; les accessoires et les calques restent. */
export function deboutDepuis(m: Mannequin): Mannequin {
  const d = debout();
  return { ...d, objets: m.objets, ordre: m.ordre, ...(m.largeur !== undefined ? { largeur: m.largeur } : {}) };
}

/**
 * Cadre d’affichage (x, y, largeur, hauteur) en 4/3 : la personne et ses accessoires avec une marge, le sol visible,
 * dans le repère 1024 × 768. Le mannequin y paraît plus grand que dans le repère entier.
 */
export function cadre(m: Mannequin): [number, number, number, number] {
  const pts = Object.values(m.articulations);
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  for (const o of m.objets) {
    const [x0, y0, x1, y1] = boite(o);
    xs.push(x0, x1);
    ys.push(y0, y1);
  }
  const marge = 70;
  const x0 = Math.min(...xs) - marge;
  const x1 = Math.max(...xs) + marge;
  const y0 = Math.min(...ys) - marge;
  const y1 = Math.max(Math.max(...ys) + marge, SOL + 40);
  const h = Math.round(Math.min(HAUTEUR, Math.max(y1 - y0, ((x1 - x0) * 3) / 4, 420)));
  const w = Math.round((h * 4) / 3);
  if (w >= LARGEUR) return [0, 0, LARGEUR, HAUTEUR];
  const x = Math.round(Math.min(Math.max((x0 + x1) / 2 - w / 2, 0), LARGEUR - w));
  const y = Math.round(Math.min(Math.max(y1 - h, 0), HAUTEUR - h));
  return [x, y, w, h];
}

// ───────────── Vérification (import)

const fini = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) < 5000;
const point = (p: unknown) => Array.isArray(p) && p.length === 2 && p.every(fini);

export function accessoireValide(o: unknown): o is Accessoire {
  if (!Array.isArray(o) || !(TYPES_ACCESSOIRE as readonly unknown[]).includes(o[0])) return false;
  const roles = ROLES[o[0] as TypeAccessoire];
  if (o.length - 1 > roles.length || o.length - 1 < roles.length) return false;
  return o.slice(1).every((v, i) => (roles[i] === 'cote' ? v === 'g' || v === 'd' : roles[i] === 'pts' ? Array.isArray(v) && v.length >= 2 && v.length <= 20 && v.every(point) : fini(v)));
}

export function mannequinValide(x: unknown): x is Mannequin {
  if (!x || typeof x !== 'object') return false;
  const m = x as Mannequin;
  if (!(['profil', 'face', 'trois-quarts', 'dessus'] as unknown[]).includes(m.vue) || (m.avant !== 1 && m.avant !== -1)) return false;
  if (m.regard !== undefined && m.regard !== -1) return false;
  if (m.tourne !== undefined && m.tourne !== 1 && m.tourne !== -1) return false;
  if (m.largeur !== undefined && !fini(m.largeur)) return false;
  if (!m.articulations || typeof m.articulations !== 'object') return false;
  if (!ARTICULATIONS_BASE.every((k) => point(m.articulations[k]))) return false;
  if (!Object.entries(m.articulations).every(([k, p]) => (ARTICULATIONS_BASE.includes(k) || ARTICULATIONS_FACE.includes(k)) && point(p))) return false;
  if (!Array.isArray(m.objets) || m.objets.length > 30 || !m.objets.every(accessoireValide)) return false;
  if (!Array.isArray(m.ordre)) return false;
  const attendus = new Set<string>([...PARTIES, ...m.objets.map((_, i) => `o:${i}`)]);
  return m.ordre.length === attendus.size && m.ordre.every((c) => attendus.delete(c));
}
