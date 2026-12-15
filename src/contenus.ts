// Contenus guidés : postures, séances, idées de pause, techniques de respiration.
// Sources et précautions : docs/RECHERCHE.md, § 4, 10 et 12.

import { etirementsDuJour } from "./coeur/ambiance";
import MEDITATIONS from "./meditations.json";

export type Position = "Assis" | "Debout";
export type Categorie = "yoga" | "programmes";

export interface Posture {
  /** Numéro unique et stable, pour citer la posture (« posture n° 12 ») : jamais renuméroter ; une nouvelle posture reçoit le maximum + 1. */
  num: number;
  id: string;
  nom: string;
  zone: string;
  position: Position;
  /** Dosage affiché sur la carte. */
  dosage: string;
  /** Durée proposée dans une séance, en secondes. */
  duree: number;
  consignes: [string, string, string];
  /** Illustration partagée avec une autre posture (même mouvement). */
  image?: string;
}

export const POSTURES: Posture[] = [
  { num: 1, id: "assis", nom: "Posture de base", zone: "Assis", position: "Assis", dosage: "Référence", duree: 30, consignes: ["Assis au fond du siège, pieds à plat.", "Le dos s’appuie sur le dossier, les épaules sont basses.", "Les mains reposent sur les cuisses ; respirez normalement."] },
  { num: 2, id: "epaules", nom: "Rouler les épaules", zone: "Épaules", position: "Assis", dosage: "8 à 10 fois, lentement", duree: 45, consignes: ["Assis au bord du siège, le dos long.", "Montez les épaules vers les oreilles, roulez-les vers l’arrière, relâchez-les vers le bas.", "Dix fois, lentement, en respirant."] },
  { num: 3, id: "nuque", nom: "Inclinaison de la nuque", zone: "Nuque", position: "Assis", dosage: "15 à 30 s par côté", duree: 60, consignes: ["Assis droit, les épaules basses.", "Penchez l’oreille droite vers l’épaule droite, sans tourner la tête et sans tirer avec la main.", "15 à 30 s, puis l’autre côté."] },
  { num: 4, id: "menton", nom: "Rentrer le menton", zone: "Nuque", position: "Assis", dosage: "5 s, 8 fois", duree: 45, consignes: ["Assis, le regard droit devant.", "Reculez doucement la tête, comme pour faire un double menton, sans baisser les yeux.", "Tenez 5 s, relâchez ; huit fois."] },
  { num: 5, id: "brasCroise", nom: "Bras en travers", zone: "Épaules", position: "Assis", dosage: "15 à 30 s par côté", duree: 60, consignes: ["Tendez le bras droit devant vous, à hauteur d’épaule.", "Avec l’autre main, ramenez-le contre la poitrine, au-dessus du coude.", "15 à 30 s, épaule basse, puis l’autre bras."] },
  { num: 6, id: "inclinaisonLaterale", nom: "Inclinaison latérale", zone: "Flancs", position: "Assis", dosage: "15 à 30 s par côté", duree: 60, consignes: ["Assis, les deux fesses bien posées sur le siège.", "Levez le bras droit et penchez-vous vers la gauche, la main gauche sur le siège.", "15 à 30 s en respirant dans le flanc, puis l’autre côté."] },
  { num: 7, id: "torsion", nom: "Torsion assise", zone: "Dos", position: "Assis", dosage: "15 à 30 s par côté", duree: 60, consignes: ["Assis au bord du siège, pieds à plat.", "Main gauche sur le genou droit, main droite sur le dossier.", "Grandissez-vous en inspirant, tournez doucement en expirant. 15 à 30 s, puis l’autre côté."] },
  { num: 8, id: "dosRond", nom: "Dos rond", zone: "Dos", position: "Assis", dosage: "4 respirations, en alternance", duree: 30, consignes: ["Mains sur les genoux, pieds à plat.", "En expirant, arrondissez le dos et laissez la tête descendre.", "Restez quatre respirations, puis passez au dos creux."] },
  { num: 9, id: "dosCreux", nom: "Dos creux, poitrine ouverte", zone: "Dos et poitrine", position: "Assis", dosage: "4 respirations, en alternance", duree: 30, consignes: ["Assis au bord du siège, mains sur l’arrière du siège.", "En inspirant, avancez la poitrine et creusez légèrement le dos.", "Le regard monte un peu, la nuque reste longue. Quatre respirations."] },
  { num: 10, id: "flexionAvant", nom: "Flexion avant", zone: "Bas du dos", position: "Assis", dosage: "15 à 30 s", duree: 30, consignes: ["Assis, pieds écartés à la largeur du bassin.", "Penchez le buste vers les cuisses, bras et tête relâchés.", "15 à 30 s, puis remontez lentement, vertèbre par vertèbre."] },
  { num: 11, id: "poignets", nom: "Bras tendus devant", zone: "Haut du dos, poignets", position: "Assis", dosage: "15 à 20 s", duree: 30, consignes: ["Croisez les doigts, tendez les bras devant vous.", "Retournez les paumes vers l’avant et poussez doucement.", "Arrondissez un peu le haut du dos ; 15 à 20 s."] },
  { num: 12, id: "genouPoitrine", nom: "Genou vers la poitrine", zone: "Fessiers, bas du dos", position: "Assis", dosage: "20 à 30 s par côté", duree: 60, consignes: ["Assis au bord du siège, le dos droit.", "Ramenez le genou droit vers la poitrine avec les deux mains.", "20 à 30 s sans arrondir le dos, puis l’autre jambe."] },
  { num: 13, id: "triceps", nom: "Étirement des triceps", zone: "Bras et épaules", position: "Assis", dosage: "15 à 30 s par côté", duree: 60, consignes: ["Levez le bras droit, pliez le coude : la main descend dans le dos.", "Avec l’autre main, poussez doucement le coude vers l’arrière.", "15 à 30 s, la tête droite, puis l’autre bras."] },
  { num: 14, id: "extensionJambe", nom: "Extension de la jambe", zone: "Cuisses", position: "Assis", dosage: "10 fois par jambe", duree: 60, consignes: ["Assis au fond du siège, mains sur les cuisses.", "Tendez la jambe droite jusqu’à l’horizontale, pointe du pied vers vous.", "Tenez 2 s, redescendez lentement ; dix fois, puis l’autre jambe."] },
  { num: 15, id: "respiration", nom: "Respiration assise", zone: "Souffle", position: "Assis", dosage: "5 min conseillées", duree: 60, consignes: ["Assis, mains sur les cuisses, épaules relâchées.", "Fermez les yeux ou posez le regard au sol.", "Inspirez par le nez, expirez plus longuement, sans forcer."] },
  { num: 16, id: "poitrine", nom: "Ouverture de la poitrine", zone: "Poitrine", position: "Debout", dosage: "20 à 30 s", duree: 30, consignes: ["Debout, pieds à la largeur du bassin.", "Croisez les mains dans le dos, bras tendus.", "Ouvrez la poitrine et éloignez les mains du dos ; 20 à 30 s."] },
  { num: 17, id: "extensionDos", nom: "Extension du dos", zone: "Bas du dos", position: "Debout", dosage: "5 fois", duree: 30, consignes: ["Debout, mains sur le bas du dos, doigts vers le bas.", "Penchez-vous doucement vers l’arrière, les hanches avancent un peu.", "2 s en arrière, revenez ; cinq fois, sans douleur."] },
  { num: 18, id: "inclinaisonDebout", nom: "Inclinaison latérale debout", zone: "Flancs", position: "Debout", dosage: "15 à 30 s par côté", duree: 60, consignes: ["Debout, pieds écartés à la largeur des hanches.", "Levez le bras droit et penchez-vous vers la gauche, la main gauche glisse le long de la cuisse.", "15 à 30 s, puis l’autre côté."] },
  { num: 19, id: "elevations", nom: "Élévations latérales", zone: "Épaules", position: "Debout", dosage: "10 à 15 fois, lentement", duree: 45, consignes: ["Debout, bras le long du corps, épaules basses.", "Levez les bras sur les côtés jusqu’à l’horizontale, coudes presque tendus.", "Redescendez en trois secondes ; dix à quinze fois."] },
  { num: 20, id: "elastique", nom: "Élévations latérales à l’élastique", zone: "Nuque et épaules", position: "Debout", dosage: "2 min par jour, 5 jours sur 7", duree: 120, image: "elevations", consignes: ["Debout sur le milieu de l’élastique, une extrémité dans chaque main.", "Levez les bras sur les côtés jusqu’à l’horizontale, épaules basses.", "Redescendez lentement ; enchaînez pendant 2 min, avec une résistance qui permet 10 à 15 répétitions."] },
  { num: 21, id: "omoplates", nom: "Serrer les omoplates", zone: "Haut du dos", position: "Debout", dosage: "5 s, 10 fois", duree: 60, consignes: ["Coudes pliés à angle droit, avant-bras vers l’avant.", "Écartez les mains et rapprochez les omoplates, épaules basses.", "Tenez 5 s, relâchez ; dix fois."] },
  { num: 22, id: "rotationNuque", nom: "Rotation de la tête", zone: "Nuque", position: "Debout", dosage: "5 fois par côté, lentement", duree: 45, consignes: ["Debout ou assis, bras croisés, épaules basses.", "Tournez la tête vers la droite, le menton reste à l’horizontale.", "Revenez au centre, puis à gauche ; cinq fois de chaque côté."] },
  { num: 23, id: "ischios", nom: "Flexion des hanches au bureau", zone: "Arrière des cuisses", position: "Debout", dosage: "20 à 30 s", duree: 30, consignes: ["Mains sur le bord du bureau, bras tendus.", "Reculez les pieds et penchez le buste jusqu’à avoir le dos plat.", "Genoux légèrement fléchis si besoin ; 20 à 30 s."] },
  { num: 24, id: "fente", nom: "Fente basse", zone: "Avant de la hanche", position: "Debout", dosage: "20 à 30 s par côté", duree: 60, consignes: ["Un grand pas en avant, mains sur les hanches.", "Descendez doucement : le genou avant reste au-dessus de la cheville.", "Avancez le bassin pour étirer l’avant de la hanche arrière ; 20 à 30 s, puis l’autre côté."] },
  { num: 25, id: "mollet", nom: "Étirement du mollet", zone: "Mollets", position: "Debout", dosage: "20 à 30 s par côté", duree: 60, consignes: ["Mains sur le bord du bureau, une jambe tendue loin derrière.", "Le talon arrière reste au sol, le genou avant se plie.", "20 à 30 s, puis l’autre jambe."] },
  { num: 26, id: "ischiosBureau", nom: "Jambe tendue sur le bureau", zone: "Arrière des cuisses", position: "Debout", dosage: "20 à 30 s par côté", duree: 60, consignes: ["Posez le talon sur le bureau ou sur un siège stable, plus bas si besoin.", "Jambe tendue, penchez le buste vers l’avant, le dos long.", "20 à 30 s, sans douleur derrière le genou, puis l’autre jambe."] },
  { num: 27, id: "pointes", nom: "Montées sur pointes", zone: "Mollets", position: "Debout", dosage: "15 fois", duree: 45, consignes: ["Debout, une main sur le bureau si besoin.", "Montez sur la pointe des pieds, le plus haut possible.", "Redescendez lentement ; quinze fois."] },
  { num: 28, id: "genouLeve", nom: "Genou levé", zone: "Équilibre", position: "Debout", dosage: "20 à 30 s par jambe", duree: 60, consignes: ["Debout, mains sur les hanches, près du bureau.", "Montez le genou droit à hauteur de hanche et gardez l’équilibre.", "20 à 30 s, puis l’autre jambe ; une main sur le bureau si besoin."] },
  { num: 29, id: "jambeArriere", nom: "Jambe en arrière", zone: "Fessiers", position: "Debout", dosage: "10 fois par jambe", duree: 60, consignes: ["Debout, mains sur le dossier d’un siège stable.", "Montez la jambe droite tendue vers l’arrière, sans creuser le dos.", "Redescendez lentement ; dix fois, puis l’autre jambe."] },
  { num: 30, id: "leverChaise", nom: "Lever de chaise", zone: "Cuisses", position: "Debout", dosage: "10 fois", duree: 60, consignes: ["Debout devant le siège, pieds à la largeur des hanches.", "Asseyez-vous lentement, bras tendus devant, jusqu’à effleurer le siège.", "Relevez-vous en poussant dans les talons ; dix fois."] },
  { num: 31, id: "pompesBureau", nom: "Pompes au bureau", zone: "Poitrine et épaules", position: "Debout", dosage: "8 à 12 fois", duree: 45, consignes: ["Mains sur le bord d’un bureau stable, un peu plus écartées que les épaules.", "Reculez les pieds : le corps forme une ligne droite.", "Pliez les coudes pour approcher la poitrine, poussez ; huit à douze fois."] },
  // Pour la pause guidée : pas de médaillon propre, celui de la posture de base (assis, au calme).
  { num: 32, id: "regardLoin", nom: "Regard au loin", zone: "Yeux", position: "Assis", dosage: "20 s", duree: 20, image: "assis", consignes: ["Tournez-vous vers une fenêtre ou le fond de la pièce.", "Posez le regard sur un point à 6 m ou plus, sans le fixer.", "Laissez les yeux se détendre et clignez doucement ; 20 s."] },
];

export const posture = (id: string): Posture => POSTURES.find((p) => p.id === id) ?? POSTURES[0];

/** Grandes zones du corps, pour filtrer les postures. */
export const FAMILLES = ["Nuque", "Épaules", "Bras", "Dos", "Poitrine", "Flancs", "Jambes", "Équilibre"] as const;
export function famille(zone: string): (typeof FAMILLES)[number] | "Autre" {
  const z = zone.toLowerCase();
  if (z.includes("nuque")) return "Nuque";
  if (z.includes("paule")) return "Épaules";
  if (z.includes("bras") || z.includes("poignet")) return "Bras";
  if (z.includes("dos")) return "Dos";
  if (z.includes("poitrine")) return "Poitrine";
  if (z.includes("flanc")) return "Flancs";
  if (/cuisse|mollet|hanche|fessier|jambe/.test(z)) return "Jambes";
  if (z.includes("équilibre")) return "Équilibre";
  return "Autre";
}
export const image = (p: Posture) => `illustrations/${p.image ?? p.id}.webp`;

export const BIBLIOTHEQUE: Record<Categorie, string[]> = {
  yoga: ["epaules", "nuque", "menton", "brasCroise", "triceps", "poignets", "inclinaisonLaterale", "torsion", "dosRond", "dosCreux", "flexionAvant", "genouPoitrine", "poitrine", "inclinaisonDebout", "rotationNuque", "ischios", "ischiosBureau", "fente", "mollet"],
  programmes: ["elastique", "omoplates", "pompesBureau", "elevations", "extensionJambe", "leverChaise", "jambeArriere", "genouLeve", "extensionDos", "pointes"],
};

export interface Seance {
  id: string;
  nom: string;
  description: string;
  postures: string[];
  /** Durées propres à la séance (s), sinon celles des postures. */
  durees?: number[];
  programme?: "nuque" | "dosTronc";
}

export function seances(elastique: boolean): Seance[] {
  return [
    { id: "dos-nuque", nom: "Dos et nuque", description: "Cinq postures assises, sans quitter son siège.", postures: ["epaules", "nuque", "torsion", "dosRond", "flexionAvant"] },
    elastique
      ? { id: "nuque-epaules", nom: "Nuque et épaules", description: "Le programme le mieux étudié : élastique, 2 min par jour.", postures: ["elastique"], durees: [120], programme: "nuque" }
      : { id: "nuque-epaules", nom: "Nuque et épaules", description: "Sans matériel : omoplates, pompes au bureau, épaules.", postures: ["omoplates", "pompesBureau", "elevations"], durees: [40, 40, 40], programme: "nuque" },
    { id: "dos-tronc", nom: "Dos et tronc", description: "Renforcement et mobilité, deux fois par semaine.", postures: ["leverChaise", "jambeArriere", "genouLeve", "extensionDos"], durees: [50, 50, 50, 30], programme: "dosTronc" },
    { id: "debout", nom: "Debout au bureau", description: "Pour une pause active : poitrine, flancs, hanches, mollets.", postures: ["poitrine", "inclinaisonDebout", "ischios", "fente", "mollet"] },
  ];
}

/** Étirements courts, assis, sans matériel, parmi lesquels la pause guidée en prend deux par jour. */
export const ETIREMENTS_PAUSE = ["epaules", "nuque", "menton", "brasCroise", "inclinaisonLaterale", "torsion", "poignets", "triceps"];

/** Pause guidée du jour : une minute de respiration, deux étirements, puis un regard au loin (environ 3 min). */
export function pauseGuidee(t: number): Seance {
  const d = new Date(t);
  const jour = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000);
  return {
    id: "pause-guidee",
    nom: "Pause guidée",
    description: "Une minute de respiration, deux étirements, puis un regard au loin.",
    postures: ["respiration", ...etirementsDuJour(jour, ETIREMENTS_PAUSE), "regardLoin"],
  };
}

export const dureesSeance = (s: Seance) => s.durees ?? s.postures.map((id) => posture(id).duree);
export const dureeSeance = (s: Seance) => dureesSeance(s).reduce((a, b) => a + b, 0);

// ---------- Idées de pause ----------

export type Activite = "marcher" | "escaliers" | "dehors" | "respirer" | "parler" | "eau" | "aerer";
export const IDEES: { activite: Activite; icone: string; texte: string; vraiePause?: boolean }[] = [
  { activite: "marcher", icone: "#i-pas", texte: "Marchez jusqu’à une fenêtre et regardez dehors." },
  { activite: "marcher", icone: "#i-pas", texte: "Faites le tour de l’étage, d’un pas tranquille." },
  { activite: "escaliers", icone: "#i-debout", texte: "Montez deux étages d’un bon pas, puis redescendez." },
  { activite: "dehors", icone: "#i-soleil", texte: "Sortez une minute : un arbre, le ciel, le plus loin possible." },
  { activite: "eau", icone: "#i-tasse", texte: "Allez remplir votre verre d’eau." },
  { activite: "respirer", icone: "#i-vent", texte: "Respirez lentement : inspirez par le nez, expirez longuement, six fois." },
  { activite: "parler", icone: "#i-main", texte: "Allez parler à un collègue plutôt que de lui écrire." },
  { activite: "aerer", icone: "#i-pleinecran", texte: "Ouvrez la fenêtre et aérez la pièce quelques minutes.", vraiePause: true },
];
export const IDEE_MATIN = { icone: "#i-soleil", texte: "Lumière du matin : sortez quelques minutes ou installez-vous près d’une fenêtre." };

// ---------- Respiration ----------

export interface Technique {
  nom: string;
  /** Phases : texte, durée (s), remplissage de la bulle (0 à 1). */
  phases: [string, number, number][];
  retention?: boolean;
}
export const TECHNIQUES: Record<string, Technique> = {
  lente: { nom: "Respiration lente", phases: [["Inspirez", 5, 1], ["Expirez", 5, 0]] },
  soupir: { nom: "Soupir cyclique", phases: [["Inspirez par le nez", 2.5, 0.85], ["Encore un peu", 1, 1], ["Expirez longuement par la bouche", 6, 0]] },
  longue: { nom: "Expiration longue", phases: [["Inspirez", 4, 1], ["Expirez lentement", 6, 0]] },
  abdominale: { nom: "Respiration abdominale", phases: [["Le ventre se gonfle", 4, 1], ["Le ventre redescend", 6, 0]] },
  carree: { nom: "Respiration carrée", phases: [["Inspirez", 4, 1], ["Gardez l’air", 4, 1], ["Expirez", 4, 0], ["Restez vide", 4, 0]], retention: true },
  quatre: { nom: "4-7-8", phases: [["Inspirez par le nez", 4, 1], ["Gardez l’air", 7, 1], ["Expirez par la bouche", 8, 0]], retention: true },
};
/** Consigne dite par la voix pour une phase : inspirer, expirer ou bloquer (rien pour « Encore un peu », trop bref). */
export function consigneSouffle(texte: string): "souffle-inspirez" | "souffle-expirez" | "souffle-bloquez" | null {
  if (/^Inspirez|^Le ventre se gonfle/.test(texte)) return "souffle-inspirez";
  if (/^Expirez|^Le ventre redescend/.test(texte)) return "souffle-expirez";
  if (/^Gardez|^Restez vide/.test(texte)) return "souffle-bloquez";
  return null;
}
export const PRECAUTION = "Respirez doucement, sans forcer. Arrêtez en cas de vertige, de picotements ou d’angoisse, et reprenez une respiration normale.";
export const PRECAUTION_RETENTION = "Pauses poumons pleins ou vides sans forcer ; à éviter en cas de grossesse, de glaucome, d’épilepsie, de problème cardiaque ou respiratoire.";

// ---------- Méditation (pleine conscience) ----------

/** Une phrase dite par la voix guidée (enregistrée dans public/voix/<id>.mp3, durée dans src/voix.json). */
export interface PhraseMeditation {
  id: string;
  texte: string;
  /** Gardée même dans une séance d'une minute. */
  essentielle?: boolean;
  /** Poids du silence qui suit. */
  pause: number;
}
export interface Pratique {
  nom: string;
  etapes: { titre: string; phrases: PhraseMeditation[] }[];
}
/** Textes dans src/meditations.json, lus aussi par l'outil qui enregistre la voix (outils/voix/generer.py). */
export const PRATIQUES: Record<string, Pratique> = MEDITATIONS;
export const PRECAUTION_CONSCIENCE = "Une pause de calme, pas un soin. Si un inconfort monte, rouvrez les yeux et regardez la pièce.";
