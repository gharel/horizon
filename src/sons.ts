// Sons d'ambiance : boucles sans couture (public/sons/<id>.m4a, préparées par outils/sons/boucles.py) mélangées
// sur l'horloge audio. Ils continuent d'un écran à l'autre et quand la fenêtre est réduite.

import { contexteAudio } from "./son";
import { lire, ecrireStockage } from "./outils";

export interface SonAmbiance {
  id: string;
  nom: string;
  icone: string;
  /** Crédit : auteur et titre sur Freesound, licence, adresse. */
  auteur: string;
  titre: string;
  licence: "CC0" | "CC BY 4.0";
  url: string;
}

export const SONS: SonAmbiance[] = [
  { id: "pluie", nom: "Pluie", icone: "#i-pluie", auteur: "alex36917", titre: "rain ambience", licence: "CC BY 4.0", url: "https://freesound.org/s/524605/" },
  { id: "orage", nom: "Orage", icone: "#i-orage", auteur: "Audeption", titre: "Thunderstorm with heavy rain1.wav", licence: "CC0", url: "https://freesound.org/s/425174/" },
  { id: "vagues", nom: "Vagues", icone: "#i-vagues", auteur: "Luftrum", titre: "oceanwavescrushing.wav", licence: "CC BY 4.0", url: "https://freesound.org/s/48412/" },
  { id: "riviere", nom: "Rivière", icone: "#i-gouttes", auteur: "gluckose", titre: "stream2.wav", licence: "CC0", url: "https://freesound.org/s/333987/" },
  { id: "feu", nom: "Feu de cheminée", icone: "#i-flamme", auteur: "NomadApe", titre: "Fire crackling in fireplace", licence: "CC0", url: "https://freesound.org/s/444920/" },
  { id: "nuit", nom: "Nuit d’été", icone: "#i-nuit", auteur: "felix.blume", titre: "Crickets during the night, close to the beach in Mexico", licence: "CC0", url: "https://freesound.org/s/479041/" },
  { id: "vent", nom: "Vent", icone: "#i-vent", auteur: "felix.blume", titre: "Wind blowing in a field in Texas, USA", licence: "CC0", url: "https://freesound.org/s/217506/" },
  { id: "bambou", nom: "Bambous au vent", icone: "#i-feuille", auteur: "Sabacky", titre: "Various Bamboo Chimes", licence: "CC BY 4.0", url: "https://freesound.org/s/767812/" },
  { id: "oiseaux", nom: "Oiseaux du matin", icone: "#i-oiseau", auteur: "kvgarlic", titre: "Wood Thrush in Morning, Shawnee Forest", licence: "CC0", url: "https://freesound.org/s/156826/" },
];

const CLE = "horizon:sons";
const VOLUME_DEFAUT = 0.6;
const tampons = new Map<string, Promise<AudioBuffer | null>>();
const actifs = new Map<string, { source: AudioBufferSourceNode; gain: GainNode }>();
const ecouteurs = new Set<() => void>();
let maitre: GainNode | null = null;
let arretPrevu: { fin: number; minuterie: number } | null = null;

const volumes = (): Record<string, number> => lire<Record<string, number>>(CLE, {});
export const volumeDe = (id: string) => volumes()[id] ?? VOLUME_DEFAUT;
export const estActif = (id: string) => actifs.has(id);
export const sonsActifs = () => [...actifs.keys()];
/** Fin prévue de la minuterie (horodatage), ou null. */
export const finPrevue = () => arretPrevu?.fin ?? null;

export function surSons(ecouteur: () => void) {
  ecouteurs.add(ecouteur);
}
const prevenir = () => ecouteurs.forEach((e) => e());

function sortie(ctx: AudioContext): GainNode {
  if (!maitre) {
    maitre = ctx.createGain();
    maitre.connect(ctx.destination);
  }
  return maitre;
}

function charger(ctx: AudioContext, id: string): Promise<AudioBuffer | null> {
  let p = tampons.get(id);
  if (!p) {
    p = fetch(`sons/${id}.m4a`)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
      .then((a) => ctx.decodeAudioData(a))
      .catch(() => {
        tampons.delete(id);
        return null;
      });
    tampons.set(id, p);
  }
  return p;
}

/** Lance un son en boucle, en fondu. Renvoie false s'il n'a pas pu être chargé. */
export async function demarrerSon(id: string): Promise<boolean> {
  const ctx = contexteAudio();
  if (!ctx || actifs.has(id)) return actifs.has(id);
  const tampon = await charger(ctx, id);
  if (!tampon || actifs.has(id)) return actifs.has(id);
  const m = sortie(ctx);
  if (!arretPrevu) {
    m.gain.cancelScheduledValues(ctx.currentTime);
    m.gain.setValueAtTime(1, ctx.currentTime);
  }
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, ctx.currentTime);
  gain.gain.linearRampToValueAtTime(volumeDe(id), ctx.currentTime + 1.5);
  const source = ctx.createBufferSource();
  source.buffer = tampon;
  source.loop = true;
  // Départ à un endroit au hasard de la boucle : deux écoutes ne commencent pas pareil.
  source.connect(gain).connect(m);
  source.start(ctx.currentTime, Math.random() * tampon.duration);
  actifs.set(id, { source, gain });
  prevenir();
  return true;
}

export function arreterSon(id: string, fondu = 0.8) {
  const ctx = contexteAudio();
  const a = actifs.get(id);
  if (!a) return;
  actifs.delete(id);
  if (ctx) {
    a.gain.gain.cancelScheduledValues(ctx.currentTime);
    a.gain.gain.setValueAtTime(a.gain.gain.value, ctx.currentTime);
    a.gain.gain.linearRampToValueAtTime(0, ctx.currentTime + fondu);
    a.source.stop(ctx.currentTime + fondu + 0.05);
  } else a.source.stop();
  if (actifs.size === 0) annulerMinuterie();
  prevenir();
}

export function reglerVolume(id: string, v: number) {
  ecrireStockage(CLE, { ...volumes(), [id]: v });
  const ctx = contexteAudio();
  const a = actifs.get(id);
  if (a && ctx) a.gain.gain.setTargetAtTime(v, ctx.currentTime, 0.05);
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
