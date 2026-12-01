// Sons d'ambiance, mélangés sur l'horloge audio (ils continuent d'un écran à l'autre et fenêtre réduite) :
// - boucles sans couture (public/sons/<id>.m4a, préparées par outils/sons/) ;
// - frappes de bol tibétain jouées au hasard, programmées à l'avance sur l'horloge audio ;
// - bruits blanc, rose, brun et gris fabriqués à la volée : aucun fichier.
// En option, au casque, chaque son est placé autour de l'auditeur (spatialisation HRTF) : à l'endroit choisi
// (mode « Placés »), ou le long d'une trajectoire lente et fluide (mode « En mouvement »).

import { ecrireStockage, lire } from "./outils";
import { depuisXYZ, placementAleatoire as repartir, trajet, versXYZ, type Place } from "./coeur/spatial";
import { contexteAudio, gardeLecture } from "./son";

export type Groupe = "eau" | "nature" | "interieur" | "bruits";
export type Bruit = "blanc" | "rose" | "brun" | "gris";
export type ModeSpatial = "non" | "places" | "mouvement";

export interface SonAmbiance {
  id: string;
  nom: string;
  icone: string;
  groupe: Groupe;
  /** boucle : un fichier joué en boucle ; frappes : des frappes au hasard ; bruit : généré. */
  type: "boucle" | "frappes" | "bruit";
  /** Position autour de l'auditeur (x à droite, y en haut, z vers l'arrière), en mode spatialisé. */
  position?: [number, number, number];
  /** Crédit de l'enregistrement d'origine (Freesound). */
  credit?: { auteur: string; titre: string; licence: "CC0" | "CC BY 4.0"; url: string };
}

export const GROUPES: Record<Groupe, string> = { eau: "Eau", nature: "Nature", interieur: "Intérieur", bruits: "Bruits" };

export const SONS: SonAmbiance[] = [
  { id: "pluie", nom: "Pluie", icone: "#i-pluie", groupe: "eau", type: "boucle", position: [0, 2, -1], credit: { auteur: "alex36917", titre: "rain ambience", licence: "CC BY 4.0", url: "https://freesound.org/s/524605/" } },
  { id: "orage", nom: "Orage", icone: "#i-orage", groupe: "eau", type: "boucle", position: [-3, 2, -4], credit: { auteur: "Audeption", titre: "Thunderstorm with heavy rain1.wav", licence: "CC0", url: "https://freesound.org/s/425174/" } },
  { id: "vagues", nom: "Vagues", icone: "#i-vagues", groupe: "eau", type: "boucle", position: [0, 0, -5], credit: { auteur: "Luftrum", titre: "oceanwavescrushing.wav", licence: "CC BY 4.0", url: "https://freesound.org/s/48412/" } },
  { id: "riviere", nom: "Rivière", icone: "#i-gouttes", groupe: "eau", type: "boucle", position: [-2, -0.5, -1], credit: { auteur: "gluckose", titre: "stream2.wav", licence: "CC0", url: "https://freesound.org/s/333987/" } },
  { id: "cascade", nom: "Cascade", icone: "#i-cascade", groupe: "eau", type: "boucle", position: [3, 0, -3], credit: { auteur: "InspectorJ", titre: "Waterfall, Small, B.wav", licence: "CC BY 4.0", url: "https://freesound.org/s/365921/" } },
  { id: "vent", nom: "Vent", icone: "#i-vent", groupe: "nature", type: "boucle", position: [0, 1, 2], credit: { auteur: "felix.blume", titre: "Wind blowing in a field in Texas, USA", licence: "CC0", url: "https://freesound.org/s/217506/" } },
  { id: "feuillage", nom: "Feuillage", icone: "#i-arbre", groupe: "nature", type: "boucle", position: [0, 3, 0], credit: { auteur: "Cinetony", titre: "Leaves rustle in the wind", licence: "CC0", url: "https://freesound.org/s/575380/" } },
  { id: "bambou", nom: "Bambous au vent", icone: "#i-feuille", groupe: "nature", type: "boucle", position: [3, 1, -2], credit: { auteur: "CalebLopez", titre: "Bamboo creaking in wind", licence: "CC0", url: "https://freesound.org/s/670270/" } },
  { id: "oiseaux", nom: "Oiseaux du matin", icone: "#i-oiseau", groupe: "nature", type: "boucle", position: [2, 3, -1], credit: { auteur: "kvgarlic", titre: "Wood Thrush in Morning, Shawnee Forest", licence: "CC0", url: "https://freesound.org/s/156826/" } },
  { id: "cigales", nom: "Cigales", icone: "#i-soleil", groupe: "nature", type: "boucle", position: [-2, 2, 1], credit: { auteur: "felix.blume", titre: "Cicada during summer in South of France", licence: "CC0", url: "https://freesound.org/s/536915/" } },
  { id: "nuit", nom: "Nuit d’été", icone: "#i-nuit", groupe: "nature", type: "boucle", position: [2, 0, 0], credit: { auteur: "felix.blume", titre: "Crickets during the night, close to the beach in Mexico", licence: "CC0", url: "https://freesound.org/s/479041/" } },
  { id: "grenouilles", nom: "Grenouilles", icone: "#i-lune", groupe: "nature", type: "boucle", position: [-3, -0.5, -2], credit: { auteur: "trouby", titre: "frogs at summer night", licence: "CC BY 4.0", url: "https://freesound.org/s/379828/" } },
  { id: "feu", nom: "Feu de cheminée", icone: "#i-flamme", groupe: "interieur", type: "boucle", position: [0, -0.5, -1.5], credit: { auteur: "NomadApe", titre: "Fire crackling in fireplace", licence: "CC0", url: "https://freesound.org/s/444920/" } },
  { id: "ronron", nom: "Chat qui ronronne", icone: "#i-chat", groupe: "interieur", type: "boucle", position: [0.6, -0.3, -0.4], credit: { auteur: "DudeAwesome", titre: "Cat Pur Purring Snoring Sleeping", licence: "CC BY 4.0", url: "https://freesound.org/s/790281/" } },
  { id: "bol", nom: "Bol tibétain", icone: "#i-bol", groupe: "interieur", type: "frappes", position: [0, 0, -2], credit: { auteur: "FlashTrauma", titre: "Tibetan Singing Bowl", licence: "CC0", url: "https://freesound.org/s/398285/" } },
  { id: "carillon", nom: "Carillon à vent", icone: "#i-cloche", groupe: "interieur", type: "boucle", position: [1.5, 2, -1], credit: { auteur: "giddster", titre: "Wind chimes 1", licence: "CC0", url: "https://freesound.org/s/437337/" } },
  { id: "blanc", nom: "Bruit blanc", icone: "#i-bruit", groupe: "bruits", type: "bruit" },
  { id: "rose", nom: "Bruit rose", icone: "#i-bruit", groupe: "bruits", type: "bruit" },
  { id: "brun", nom: "Bruit brun", icone: "#i-bruit", groupe: "bruits", type: "bruit" },
  { id: "gris", nom: "Bruit gris", icone: "#i-bruit", groupe: "bruits", type: "bruit" },
];

const CLE = "horizon:sons";
const CLE_CASQUE = "horizon:sons-casque";
const CLE_POSITIONS = "horizon:sons-positions";
const CLE_TIRAGE = "horizon:sons-tirage";
const VOLUME_DEFAUT = 0.6;
/**
 * Frappes de bol : un enregistrement parmi trois, toutes les 6 à 14 s (chaque frappe résonne 11 à 13 s :
 * elles se chevauchent un peu), et une fois sur cinq une seconde frappe plus douce 2,5 à 4 s après.
 */
const FRAPPES = ["bol-1", "bol-2", "bol-3"];
const ECART_FRAPPES: [number, number] = [6, 14];
const REPRISE = 0.2;

type Source = AudioBufferSourceNode & { fin?: number };
interface Actif {
  gain: GainNode;
  sources: Source[];
  panner: PannerNode | null;
  remplissage?: number;
  /** Mode En mouvement : instant (horloge audio) jusqu'où la trajectoire est déjà programmée. */
  finTrajet?: number;
}

const tampons = new Map<string, Promise<AudioBuffer | null>>();
const actifs = new Map<string, Actif>();
const ecouteurs = new Set<() => void>();
let maitre: GainNode | null = null;
let arretPrevu: { fin: number; minuterie: number } | null = null;
let minuterieMouvement: number | null = null;

const volumes = (): Record<string, number> => lire<Record<string, number>>(CLE, {});
export const volumeDe = (id: string) => volumes()[id] ?? VOLUME_DEFAUT;
export const estActif = (id: string) => actifs.has(id);
export const sonsActifs = () => [...actifs.keys()];
export const finPrevue = () => arretPrevu?.fin ?? null;
const son = (id: string) => SONS.find((s) => s.id === id)!;

/** Mode de spatialisation (l'ancien interrupteur « au casque » activé vaut « Placés »). */
export function modeSpatial(): ModeSpatial {
  const v = lire<unknown>(CLE_CASQUE, "non");
  return v === true ? "places" : v === "places" || v === "mouvement" ? v : "non";
}
export const estSpatialisable = (id: string) => Boolean(son(id).position);
const tirage = () => lire<number>(CLE_TIRAGE, 0);
const hauteur = (id: string) => son(id).position?.[1] ?? 0;

/** Place choisie pour un son, ou sa place par défaut. */
export function placeDe(id: string): Place {
  const p = lire<Record<string, Place>>(CLE_POSITIONS, {})[id];
  if (p) return p;
  const [x, , z] = son(id).position ?? [0, 0, -2];
  return depuisXYZ(x, z);
}

/** Où se trouve le son à cet instant : à sa place (Placés) ou sur sa trajectoire (En mouvement). */
export function placeActuelle(id: string): Place {
  const ctx = contexteAudio();
  return modeSpatial() === "mouvement" && ctx ? trajet(id, tirage(), ctx.currentTime) : placeDe(id);
}

export function surSons(ecouteur: () => void) {
  ecouteurs.add(ecouteur);
}
function prevenir() {
  // Sur iPhone, la lecture reste permise en mode silencieux tant qu'un son joue (voir son.ts).
  gardeLecture("sons", actifs.size > 0);
  ecouteurs.forEach((e) => e());
}

function sortie(ctx: AudioContext): GainNode {
  if (!maitre) {
    maitre = ctx.createGain();
    maitre.connect(ctx.destination);
  }
  return maitre;
}

function charger(ctx: AudioContext, fichier: string): Promise<AudioBuffer | null> {
  let p = tampons.get(fichier);
  if (!p) {
    p = fetch(`sons/${fichier}.m4a`)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
      .then((a) => ctx.decodeAudioData(a))
      .catch(() => {
        tampons.delete(fichier);
        return null;
      });
    tampons.set(fichier, p);
  }
  return p;
}

const ecartType = (x: Float32Array) => Math.sqrt(x.reduce((s, v) => s + v * v, 0) / x.length);

/** Dix secondes de bruit stéréo (canaux indépendants), au volume d'environ -23 LUFS. */
export function fabriquerBruit(ctx: BaseAudioContext, sorte: Bruit, alea: () => number = Math.random): AudioBuffer {
  const n = ctx.sampleRate * 10;
  const tampon = ctx.createBuffer(2, n, ctx.sampleRate);
  // Écart type visé pour -23 LUFS, mesuré sur les mêmes algorithmes (outils/sons/README.md).
  const cible = { blanc: 0.0351, rose: 0.0539, brun: 0.0612, gris: 0.0366 }[sorte];
  for (let c = 0; c < 2; c++) {
    const d = tampon.getChannelData(c);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, brun = 0;
    for (let i = 0; i < n; i++) {
      const w = alea() * 2 - 1;
      brun = (brun + 0.02 * w) / 1.02;
      if (sorte === "rose") {
        // Filtre de Paul Kellet : pente de -3 dB par octave.
        b0 = 0.99886 * b0 + w * 0.0555179;
        b1 = 0.99332 * b1 + w * 0.0750759;
        b2 = 0.969 * b2 + w * 0.153852;
        b3 = 0.8665 * b3 + w * 0.3104856;
        b4 = 0.55 * b4 + w * 0.5329522;
        b5 = -0.7616 * b5 - w * 0.016898;
        d[i] = b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362;
        b6 = w * 0.115926;
      } else d[i] = sorte === "blanc" ? w : brun;
    }
    if (sorte === "gris") {
      // Gris : brun et blanc mêlés (graves relevés, forme en U proche de l'inverse de la pondération A).
      const blanc = new Float32Array(n).map(() => alea() * 2 - 1);
      const kb = 0.363 / ecartType(d);
      const kw = 1 / ecartType(blanc);
      for (let i = 0; i < n; i++) d[i] = d[i] * kb + blanc[i] * kw;
    }
    // Raccord sans clic : les 50 dernières millisecondes se fondent dans les premières.
    const f = Math.floor(ctx.sampleRate * 0.05);
    for (let i = 0; i < f; i++) {
      const t = i / f;
      d[n - f + i] = d[n - f + i] * (1 - t) + d[i] * t;
    }
    const k = cible / ecartType(d);
    for (let i = 0; i < n; i++) d[i] *= k;
  }
  return tampon;
}

function brancher(ctx: AudioContext, s: SonAmbiance, a: Actif) {
  a.gain.disconnect();
  a.panner?.disconnect();
  a.panner = null;
  a.finTrajet = undefined;
  if (modeSpatial() !== "non" && s.position) {
    const [x, y, z] = versXYZ(placeActuelle(s.id), hauteur(s.id));
    a.panner = new PannerNode(ctx, {
      panningModel: "HRTF",
      distanceModel: "inverse",
      refDistance: 1,
      positionX: x,
      positionY: y,
      positionZ: z,
      channelCount: 1,
      channelCountMode: "explicit",
    });
    a.gain.connect(a.panner).connect(sortie(ctx));
  } else a.gain.connect(sortie(ctx));
}

/** Programme les frappes de bol des quatre prochaines minutes sur l'horloge audio, puis recommence. */
async function programmerFrappes(ctx: AudioContext, a: Actif, depuis: number) {
  const bols = (await Promise.all(FRAPPES.map((f) => charger(ctx, f)))).filter((b): b is AudioBuffer => b !== null);
  if (!bols.length || actifs.get("bol") !== a) return;
  let t = Math.max(depuis, ctx.currentTime + 0.3);
  a.sources = a.sources.filter((s) => (s.fin ?? 0) > ctx.currentTime);
  const frapper = (quand: number, volume: number) => {
    const src: Source = ctx.createBufferSource();
    src.buffer = bols[Math.floor(Math.random() * bols.length)];
    src.playbackRate.value = 0.97 + Math.random() * 0.06;
    const g = ctx.createGain();
    g.gain.value = volume;
    src.connect(g).connect(a.gain);
    src.start(quand);
    src.fin = quand + src.buffer.duration;
    a.sources.push(src);
  };
  while (t < ctx.currentTime + 240) {
    frapper(t, 0.75 + Math.random() * 0.25);
    // Parfois, une seconde frappe plus douce juste après, comme le ferait une main.
    if (Math.random() < REPRISE) frapper(t + 2.5 + Math.random() * 1.5, 0.45 + Math.random() * 0.2);
    t += ECART_FRAPPES[0] + Math.random() * (ECART_FRAPPES[1] - ECART_FRAPPES[0]);
  }
  a.remplissage = window.setTimeout(() => void programmerFrappes(ctx, a, t), 60_000);
}

/** Lance un son en fondu. Renvoie false s'il n'a pas pu être chargé. */
export async function demarrerSon(id: string): Promise<boolean> {
  const ctx = contexteAudio();
  const s = son(id);
  if (!ctx || actifs.has(id)) return actifs.has(id);
  const tampon = s.type === "boucle" ? await charger(ctx, id) : s.type === "bruit" ? fabriquerBruit(ctx, id as Bruit) : null;
  if (s.type === "boucle" && !tampon) return false;
  if (actifs.has(id)) return true;
  const m = sortie(ctx);
  if (!arretPrevu) {
    m.gain.cancelScheduledValues(ctx.currentTime);
    m.gain.setValueAtTime(1, ctx.currentTime);
  }
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, ctx.currentTime);
  gain.gain.linearRampToValueAtTime(volumeDe(id), ctx.currentTime + 1.5);
  const a: Actif = { gain, sources: [], panner: null };
  actifs.set(id, a);
  brancher(ctx, s, a);
  if (tampon) {
    const source = ctx.createBufferSource();
    source.buffer = tampon;
    source.loop = true;
    source.connect(gain);
    // Départ au hasard dans la boucle : deux écoutes ne commencent pas pareil.
    source.start(ctx.currentTime, Math.random() * tampon.duration);
    a.sources.push(source);
  } else void programmerFrappes(ctx, a, ctx.currentTime + 0.3);
  programmerMouvement();
  prevenir();
  return true;
}

export function arreterSon(id: string, fondu = 0.8) {
  const ctx = contexteAudio();
  const a = actifs.get(id);
  if (!a) return;
  actifs.delete(id);
  if (a.remplissage) clearTimeout(a.remplissage);
  const arret = (ctx?.currentTime ?? 0) + fondu + 0.05;
  if (ctx) {
    a.gain.gain.cancelScheduledValues(ctx.currentTime);
    a.gain.gain.setValueAtTime(a.gain.gain.value, ctx.currentTime);
    a.gain.gain.linearRampToValueAtTime(0, ctx.currentTime + fondu);
  }
  a.sources.forEach((s) => {
    try {
      s.stop(ctx ? arret : 0);
    } catch {
      // Déjà arrêtée.
    }
  });
  if (actifs.size === 0) annulerMinuterie();
  prevenir();
}

export function reglerVolume(id: string, v: number) {
  ecrireStockage(CLE, { ...volumes(), [id]: v });
  const ctx = contexteAudio();
  const a = actifs.get(id);
  if (a && ctx) a.gain.gain.setTargetAtTime(v, ctx.currentTime, 0.05);
}

/** Change le mode de spatialisation, y compris pour les sons en cours. */
export function regleModeSpatial(mode: ModeSpatial) {
  ecrireStockage(CLE_CASQUE, mode);
  const ctx = contexteAudio();
  if (ctx) actifs.forEach((a, id) => brancher(ctx, son(id), a));
  programmerMouvement();
  prevenir();
}

function poser(ctx: AudioContext, a: Actif, id: string, p: Place, lissage = 0.08) {
  if (!a.panner) return;
  const [x, y, z] = versXYZ(p, hauteur(id));
  const t = ctx.currentTime;
  for (const [param, v] of [
    [a.panner.positionX, x],
    [a.panner.positionY, y],
    [a.panner.positionZ, z],
  ] as const) {
    param.cancelScheduledValues(t);
    param.setTargetAtTime(v, t, lissage);
  }
}

/** Mode Placés : place un son (et la retient). */
export function placerSon(id: string, p: Place) {
  ecrireStockage(CLE_POSITIONS, { ...lire<Record<string, Place>>(CLE_POSITIONS, {}), [id]: p });
  const ctx = contexteAudio();
  const a = actifs.get(id);
  if (ctx && a && modeSpatial() === "places") poser(ctx, a, id, p);
}

/** Bouton « Aléatoire » : nouvelles places pour les sons en cours, ou nouvelles trajectoires en mouvement. */
export function hasarder() {
  const ctx = contexteAudio();
  if (modeSpatial() === "mouvement") {
    ecrireStockage(CLE_TIRAGE, tirage() + 1);
    programmerMouvement(true);
  } else {
    const ids = sonsActifs().filter(estSpatialisable);
    const nouvelles = repartir(ids);
    ecrireStockage(CLE_POSITIONS, { ...lire<Record<string, Place>>(CLE_POSITIONS, {}), ...nouvelles });
    if (ctx) ids.forEach((id) => poser(ctx, actifs.get(id)!, id, nouvelles[id], 0.4));
  }
  prevenir();
}

/**
 * Mode En mouvement : programme deux minutes de trajectoire par son (un point toutes les 0,25 s, reliés en
 * ligne droite) sur l'horloge audio, et prolonge toutes les 20 s. Fenêtre réduite, même si le navigateur
 * ralentit les minuteries, le mouvement reste fluide.
 */
function programmerMouvement(depuisMaintenant = false) {
  if (minuterieMouvement !== null) clearTimeout(minuterieMouvement);
  minuterieMouvement = null;
  const ctx = contexteAudio();
  if (!ctx || modeSpatial() !== "mouvement" || actifs.size === 0) return;
  const maintenant = ctx.currentTime;
  actifs.forEach((a, id) => {
    const p = a.panner;
    if (!p) return;
    if (depuisMaintenant || a.finTrajet === undefined || a.finTrajet < maintenant) {
      for (const param of [p.positionX, p.positionY, p.positionZ]) {
        param.cancelScheduledValues(maintenant);
        param.setValueAtTime(param.value, maintenant);
      }
      a.finTrajet = maintenant;
    }
    if (a.finTrajet > maintenant + 60) return;
    const y = hauteur(id);
    for (let t = a.finTrajet + 0.25; t <= maintenant + 120; t += 0.25) {
      const [x, , z] = versXYZ(trajet(id, tirage(), t), y);
      p.positionX.linearRampToValueAtTime(x, t);
      p.positionY.linearRampToValueAtTime(y, t);
      p.positionZ.linearRampToValueAtTime(z, t);
      a.finTrajet = t;
    }
  });
  minuterieMouvement = window.setTimeout(() => programmerMouvement(), 20_000);
}

export function toutArreter(fondu = 0.8) {
  sonsActifs().forEach((id) => arreterSon(id, fondu));
}

/** Arrêt automatique dans `minutes`, avec un fondu de 10 s programmé sur l'horloge audio. */
export function programmerArret(minutes: number | null) {
  annulerMinuterie();
  const ctx = contexteAudio();
  if (!minutes || !ctx || !maitre) {
    prevenir();
    return;
  }
  const dans = minutes * 60;
  maitre.gain.cancelScheduledValues(ctx.currentTime);
  maitre.gain.setValueAtTime(1, ctx.currentTime);
  maitre.gain.setValueAtTime(1, ctx.currentTime + dans - 10);
  maitre.gain.linearRampToValueAtTime(0, ctx.currentTime + dans);
  arretPrevu = { fin: Date.now() + dans * 1000, minuterie: window.setTimeout(() => toutArreter(0.1), dans * 1000) };
  prevenir();
}

function annulerMinuterie() {
  if (!arretPrevu) return;
  clearTimeout(arretPrevu.minuterie);
  arretPrevu = null;
  const ctx = contexteAudio();
  if (maitre && ctx) {
    maitre.gain.cancelScheduledValues(ctx.currentTime);
    maitre.gain.setValueAtTime(1, ctx.currentTime);
  }
}
