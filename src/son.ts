// Tintement doux, synthétisé : aucun fichier son. L'horloge audio n'est pas ralentie quand la fenêtre est
// réduite, ce qui permet d'annoncer la fin des 20 s de regard au loin même quand Horizon n'est pas devant.

let contexte: AudioContext | null = null;

/** Le contexte audio, s'il a pu être créé et autorisé (après un geste de l'utilisateur). */
export function contexteAudio(): AudioContext | null {
  return contexte && contexte.state !== "closed" ? contexte : null;
}

// ---------- Bus d'ambiance ----------
// Sons et instruments passent par deux gains en série avant la sortie : « niveau » (arrêt automatique en fondu,
// endormissement) et « attenuation » (la voix guidée passe devant). Les tintements des rappels et la voix vont
// directement à la sortie : ils ne sont jamais atténués.

let bus: { niveau: GainNode; attenuation: GainNode } | null = null;

/** Entrée du bus d'ambiance (sons et instruments s'y branchent). */
export function busAmbiance(): GainNode | null {
  const ctx = contexteAudio();
  if (!ctx) return null;
  if (!bus || bus.niveau.context !== ctx) {
    const niveau = ctx.createGain();
    const attenuation = ctx.createGain();
    niveau.connect(attenuation).connect(ctx.destination);
    bus = { niveau, attenuation };
  }
  return bus.niveau;
}

/** Gain « niveau » du bus, pour les fondus d'arrêt et l'endormissement. */
export const niveauAmbiance = (): GainNode | null => (busAmbiance() ? bus!.niveau : null);

/** Niveau de l'ambiance pendant que la voix parle (environ -9 dB). */
export const ATTENUATION = 0.35;

/**
 * Baisse l'ambiance pendant les intervalles donnés (secondes, horloge audio), en douceur ; deux intervalles
 * proches (moins de 1,5 s d'écart) n'en font qu'un, pour ne pas faire « pomper » le fond sonore.
 */
export function attenuerAmbiance(intervalles: [number, number][]) {
  const ctx = contexteAudio();
  if (!ctx || !busAmbiance() || !intervalles.length) return;
  const g = bus!.attenuation.gain;
  const maintenant = ctx.currentTime;
  const tries = [...intervalles].sort((a, b) => a[0] - b[0]);
  const fusion: [number, number][] = [];
  for (const [a, b] of tries) {
    const dernier = fusion[fusion.length - 1];
    if (dernier && a - dernier[1] < 1.5) dernier[1] = Math.max(dernier[1], b);
    else fusion.push([a, b]);
  }
  let v = g.value;
  let t = maintenant;
  g.cancelScheduledValues(maintenant);
  g.setValueAtTime(v, maintenant);
  for (const [a, b] of fusion) {
    // Déjà baissé et la prochaine phrase est loin : on remonte d'abord.
    if (v < 1 && a - 0.3 - t > 1) {
      g.linearRampToValueAtTime(1, t + 0.8);
      t += 0.8;
      v = 1;
    }
    const descente = Math.max(t, a - 0.3);
    g.setValueAtTime(v, descente);
    g.linearRampToValueAtTime(ATTENUATION, descente + 0.3);
    const fin = Math.max(descente + 0.3, b);
    g.setValueAtTime(ATTENUATION, fin);
    g.linearRampToValueAtTime(1, fin + 0.8);
    t = fin + 0.8;
    v = 1;
  }
}

/** Rend tout de suite l'ambiance à son niveau normal (fin d'une méditation). */
export function retablirAmbiance() {
  const ctx = contexteAudio();
  if (!ctx || !bus) return;
  const g = bus.attenuation.gain;
  g.cancelScheduledValues(ctx.currentTime);
  g.setValueAtTime(g.value, ctx.currentTime);
  g.linearRampToValueAtTime(1, ctx.currentTime + 0.5);
}

/** À appeler lors d'un geste de l'utilisateur : le navigateur n'autorise le son qu'après une interaction. */
export function preparerSon() {
  // Navigateur piloté par un robot (tests, vérifications) : aucun son, la séance continue en texte seul.
  if (navigator.webdriver) return;
  try {
    contexte ??= new AudioContext();
    // « suspended », ou « interrupted » sur iPhone après un appel ou un changement d'app.
    if (contexte.state !== "running") void contexte.resume().catch(() => {});
  } catch {
    contexte = null;
  }
}

// ---------- Retour dans l'app ----------
// Quand on passe à une autre app, iOS suspend ou interrompt l'audio de la page et ne le relance pas seul.
// Au retour, on le relance ; si iOS exige un geste, le premier toucher suffit. Les sons en boucle, les
// frappes de bol, le mouvement et la voix reprennent là où ils en étaient (tous suivent l'horloge audio).

function reveiller() {
  if (contexte && contexte.state !== "running" && contexte.state !== "closed") void contexte.resume().catch(() => {});
  if (muet && lecteurs.size > 0 && muet.paused) void muet.play().catch(() => {});
}
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") reveiller();
});
addEventListener("pageshow", reveiller);
addEventListener("focus", reveiller);
for (const geste of ["pointerdown", "touchend", "keydown"]) addEventListener(geste, reveiller, { capture: true, passive: true });

/** Joue un tintement dans `dans` secondes. Renvoie une fonction pour l'annuler. */
export function tinter(dans = 0, actif = true): () => void {
  if (!actif || !contexte || contexte.state !== "running") return () => {};
  const ctx = contexte;
  const debut = ctx.currentTime + Math.max(0, dans);
  const noeuds: OscillatorNode[] = [];
  for (const [frequence, decalage, volume] of [
    [880, 0, 0.16],
    [1318.5, 0.16, 0.1],
  ] as const) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = frequence;
    gain.gain.setValueAtTime(0.0001, debut + decalage);
    gain.gain.exponentialRampToValueAtTime(volume, debut + decalage + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, debut + decalage + 1.6);
    osc.connect(gain).connect(ctx.destination);
    osc.start(debut + decalage);
    osc.stop(debut + decalage + 1.7);
    noeuds.push(osc);
  }
  return () =>
    noeuds.forEach((n) => {
      try {
        n.stop();
      } catch {
        // Déjà arrêté.
      }
    });
}

// ---------- iPhone en mode silencieux ----------
// iOS coupe l'audio web quand l'interrupteur est sur silencieux, sauf pour une lecture de média. Tant que des
// sons d'ambiance ou une méditation guidée jouent, Horizon se déclare donc « lecture » : navigator.audioSession
// (iOS 16.4 ou plus récent), sinon un son HTML muet joué en boucle, qui produit le même effet sur iOS plus ancien.
// Les tintements des rappels, eux, restent soumis au mode silencieux.

const lecteurs = new Set<string>();
let muet: HTMLAudioElement | null = null;
export const surIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

function sonMuet(): HTMLAudioElement {
  // Une demi-seconde de silence, 8 kHz, 8 bits, mono, fabriquée en mémoire.
  const n = 4000;
  const v = new DataView(new ArrayBuffer(44 + n));
  const ecrire = (o: number, s: string) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  ecrire(0, "RIFF");
  v.setUint32(4, 36 + n, true);
  ecrire(8, "WAVEfmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, 8000, true);
  v.setUint32(28, 8000, true);
  v.setUint16(32, 1, true);
  v.setUint16(34, 8, true);
  ecrire(36, "data");
  v.setUint32(40, n, true);
  for (let i = 0; i < n; i++) v.setUint8(44 + i, 128);
  const a = new Audio(URL.createObjectURL(new Blob([v.buffer], { type: "audio/wav" })));
  a.loop = true;
  a.setAttribute("playsinline", "");
  return a;
}

/** Déclare (ou retire) une lecture en cours : `qui` vaut par exemple « sons » ou « mediter ». */
export function gardeLecture(qui: string, actif: boolean) {
  if (actif) lecteurs.add(qui);
  else lecteurs.delete(qui);
  const besoin = lecteurs.size > 0;
  if (navigator.audioSession) {
    try {
      navigator.audioSession.type = besoin ? "playback" : "auto";
    } catch {
      // Valeur refusée par le navigateur : rien à faire.
    }
  }
  majMuet();
}

// ---------- Commandes de l'écran verrouillé et touches multimédia ----------
// Les navigateurs n'affichent ces commandes (Media Session) que pour un élément <audio> qui joue : le son muet
// joue donc aussi, partout, tant qu'une ambiance (sons, instruments) est en cours ou en pause.

let ambianceMediatique: "lecture" | "pause" | null = null;

/** Déclare l'état de l'ambiance pour les commandes système (null : rien à commander). */
export function declarerAmbiance(etat: "lecture" | "pause" | null) {
  ambianceMediatique = etat;
  majMuet();
}

function majMuet() {
  const iosSansSession = surIOS() && !navigator.audioSession && lecteurs.size > 0;
  const voulu = iosSansSession || ambianceMediatique === "lecture";
  if (voulu) {
    muet ??= sonMuet();
    if (muet.paused) void muet.play().catch(() => {});
  } else muet?.pause();
}
