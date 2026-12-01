// Chargement des enregistrements de public/sons/, décodés une fois puis gardés en mémoire.

const cache = new Map<string, Promise<AudioBuffer | null>>();

/** Décode `sons/<fichier>.m4a` ; null si le fichier manque ou ne se décode pas (nouvel essai la fois suivante). */
export function chargerSon(ctx: BaseAudioContext, fichier: string): Promise<AudioBuffer | null> {
  let p = cache.get(fichier);
  if (!p) {
    p = fetch(`sons/${fichier}.m4a`)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
      .then((a) => ctx.decodeAudioData(a))
      .catch(() => {
        cache.delete(fichier);
        return null;
      });
    cache.set(fichier, p);
  }
  return p;
}
