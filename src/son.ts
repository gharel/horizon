// Tintement doux, synthétisé : aucun fichier son. L'horloge audio n'est pas ralentie quand la fenêtre est
// réduite, ce qui permet d'annoncer la fin des 20 s de regard au loin même quand Horizon n'est pas devant.

let contexte: AudioContext | null = null;

/** Le contexte audio, s'il a pu être créé et autorisé (après un geste de l'utilisateur). */
export function contexteAudio(): AudioContext | null {
  return contexte && contexte.state !== "closed" ? contexte : null;
}

/** À appeler lors d'un geste de l'utilisateur : le navigateur n'autorise le son qu'après une interaction. */
export function preparerSon() {
  try {
    contexte ??= new AudioContext();
    if (contexte.state === "suspended") void contexte.resume();
  } catch {
    contexte = null;
  }
}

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
