// Voix guidée de Méditer : les phrases enregistrées (public/voix/<id>.mp3) sont décodées puis programmées sur
// l'horloge audio, qui continue quand la fenêtre est réduite. Sans contexte audio ou sans fichier, la séance
// continue en texte seul.

import type { Repere } from "./coeur/guide";
import { attenuerAmbiance, contexteAudio, retablirAmbiance } from "./son";
import MANIFESTE from "./voix.json";

const tampons = new Map<string, Promise<AudioBuffer | null>>();
let sources: AudioBufferSourceNode[] = [];
let volume: GainNode | null = null;
/** Moments où la voix parle (horloge audio) : l'ambiance baisse pendant ce temps. */
let paroles: [number, number][] = [];

/** La phrase est-elle enregistrée ? */
export const voixEnregistree = (id: string) => id in (MANIFESTE as Record<string, unknown>);

/** Durée de l'enregistrement d'une phrase, en secondes (3 s si elle manque). */
export function dureeVoix(id: string): number {
  return (MANIFESTE as Record<string, { duree: number }>)[id]?.duree ?? 3;
}

function charger(ctx: AudioContext, id: string): Promise<AudioBuffer | null> {
  let p = tampons.get(id);
  if (!p) {
    p = fetch(`voix/${id}.mp3`)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
      .then((a) => ctx.decodeAudioData(a))
      .catch(() => null);
    tampons.set(id, p);
  }
  return p;
}

/** Programme les phrases du plan, la séance commençant maintenant. Renvoie false si la voix est indisponible. */
export async function jouerVoix(plan: Repere[], audible: boolean): Promise<boolean> {
  const ctx = contexteAudio();
  if (!ctx) return false;
  const debut = ctx.currentTime;
  const buffers = await Promise.all(plan.map((r) => charger(ctx, r.id)));
  couperVoix();
  volume = ctx.createGain();
  volume.gain.value = audible ? 1 : 0;
  volume.connect(ctx.destination);
  plan.forEach((r, i) => {
    const b = buffers[i];
    if (!b || !volume) return;
    const s = ctx.createBufferSource();
    s.buffer = b;
    s.connect(volume);
    // Le chargement a pu prendre un instant : une phrase déjà passée n'est pas jouée.
    const quand = debut + r.debut;
    if (quand >= ctx.currentTime) {
      s.start(quand);
      sources.push(s);
      paroles.push([quand, quand + b.duration]);
    }
  });
  if (audible) attenuerAmbiance(paroles);
  return buffers.some(Boolean);
}

/** Prépare des phrases à l'avance (pour qu'une consigne parte sans attendre). */
export function prechargerVoix(ids: string[]) {
  const ctx = contexteAudio();
  if (ctx) ids.forEach((id) => void charger(ctx, id));
}

/** Dit une phrase tout de suite (consignes de Respirer). */
export async function direPhrase(id: string) {
  const ctx = contexteAudio();
  if (!ctx) return;
  const b = await charger(ctx, id);
  if (!b) return;
  const s = ctx.createBufferSource();
  s.buffer = b;
  s.connect(ctx.destination);
  s.start();
  attenuerAmbiance([[ctx.currentTime, ctx.currentTime + b.duration]]);
}

/** Coupe ou rétablit le son de la voix sans arrêter la séance. */
export function voixAudible(audible: boolean) {
  const ctx = contexteAudio();
  if (volume && ctx) volume.gain.setTargetAtTime(audible ? 1 : 0, ctx.currentTime, 0.05);
  // Voix coupée : l'ambiance reste à son niveau ; voix rétablie : elle rebaisse pour les phrases à venir.
  if (!audible) retablirAmbiance();
  else if (ctx) attenuerAmbiance(paroles.filter(([, fin]) => fin > ctx.currentTime));
}

export function couperVoix() {
  sources.forEach((s) => {
    try {
      s.stop();
    } catch {
      // Pas encore commencée ou déjà finie.
    }
  });
  sources = [];
  volume?.disconnect();
  volume = null;
  if (paroles.length) retablirAmbiance();
  paroles = [];
}
