// Spatialisation au casque, commune aux Sons et aux Bols. Chaque élément (un son, un bol) passe par son propre
// PannerNode (HRTF) : à la place choisie (mode « Placés »), ou le long d'une trajectoire lente et fluide (mode
// « En mouvement », vitesse réglable). Calculs purs dans src/coeur/spatial.ts ; réglages gardés sur l'appareil
// sous le préfixe donné (horizon:sons-…, horizon:bols-…).

import { depuisXYZ, placementAleatoire, trajet, versXYZ, type Place } from "./coeur/spatial";
import { ecrireStockage, lire } from "./outils";

export type ModeSpatial = "non" | "places" | "mouvement";

/** Vitesses proposées en mouvement (1 : un tour en 36 à 90 s). */
export const VITESSES = [
  { valeur: 0.25, nom: "Très lente" },
  { valeur: 0.5, nom: "Lente" },
  { valeur: 1, nom: "Normale" },
  { valeur: 2, nom: "Rapide" },
  { valeur: 4, nom: "Très rapide" },
];

interface Branche {
  entree: AudioNode;
  panner: PannerNode | null;
  /** En mouvement : instant (horloge audio) jusqu'où la trajectoire est déjà programmée. */
  finTrajet?: number;
}

export class Spatialisation {
  private branches = new Map<string, Branche>();
  private minuterie: number | null = null;
  // Temps « de trajectoire » : il avance à la vitesse choisie ; changer de vitesse ne fait pas sauter les sons.
  private repere = { t: 0, tau: 0 };

  constructor(
    private readonly prefixe: string,
    private readonly positionParDefaut: (id: string) => [number, number, number] | undefined,
    private readonly contexte: () => AudioContext | null,
    private readonly sortie: () => AudioNode | null,
    private readonly prevenir: () => void,
  ) {}

  /** Mode choisi (l'ancien interrupteur « au casque » activé vaut « Placés »). */
  mode(): ModeSpatial {
    const v = lire<unknown>(`${this.prefixe}-casque`, "non");
    return v === true ? "places" : v === "places" || v === "mouvement" ? v : "non";
  }
  vitesse(): number {
    return lire<number>(`${this.prefixe}-vitesse`, 1);
  }
  estSpatialisable(id: string): boolean {
    return Boolean(this.positionParDefaut(id));
  }
  /** Éléments branchés (en cours de lecture) et spatialisables. */
  ids(): string[] {
    return [...this.branches.keys()].filter((id) => this.estSpatialisable(id));
  }

  private tirage() {
    return lire<number>(`${this.prefixe}-tirage`, 0);
  }
  private tau(t: number) {
    return this.repere.tau + (t - this.repere.t) * this.vitesse();
  }
  private hauteur(id: string) {
    return this.positionParDefaut(id)?.[1] ?? 0;
  }
  private places(): Record<string, Place> {
    return lire<Record<string, Place>>(`${this.prefixe}-positions`, {});
  }

  /** Place choisie, ou place par défaut. */
  placeDe(id: string): Place {
    const p = this.places()[id];
    if (p) return p;
    const [x, , z] = this.positionParDefaut(id) ?? [0, 0, -2];
    return depuisXYZ(x, z);
  }

  /** Où se trouve l'élément à cet instant : à sa place, ou sur sa trajectoire. */
  placeActuelle(id: string): Place {
    const ctx = this.contexte();
    return this.mode() === "mouvement" && ctx ? trajet(id, this.tirage(), this.tau(ctx.currentTime)) : this.placeDe(id);
  }

  /** Fait passer `entree` par la spatialisation (ou directement vers la sortie). */
  brancher(id: string, entree: AudioNode) {
    const b: Branche = { entree, panner: null };
    this.branches.set(id, b);
    this.relier(id, b);
    this.programmerMouvement();
  }

  /** Oublie un élément arrêté (sa sortie reste reliée le temps de son fondu). */
  debrancher(id: string) {
    this.branches.delete(id);
  }

  private relier(id: string, b: Branche) {
    const ctx = this.contexte();
    const sortie = this.sortie();
    if (!ctx || !sortie) return;
    b.entree.disconnect();
    b.panner?.disconnect();
    b.panner = null;
    b.finTrajet = undefined;
    if (this.mode() !== "non" && this.estSpatialisable(id)) {
      const [x, y, z] = versXYZ(this.placeActuelle(id), this.hauteur(id));
      b.panner = new PannerNode(ctx, {
        panningModel: "HRTF",
        distanceModel: "inverse",
        refDistance: 1,
        positionX: x,
        positionY: y,
        positionZ: z,
        channelCount: 1,
        channelCountMode: "explicit",
      });
      b.entree.connect(b.panner).connect(sortie);
    } else b.entree.connect(sortie);
  }

  regleMode(mode: ModeSpatial) {
    ecrireStockage(`${this.prefixe}-casque`, mode);
    this.branches.forEach((b, id) => this.relier(id, b));
    this.programmerMouvement();
    this.prevenir();
  }

  regleVitesse(v: number) {
    const ctx = this.contexte();
    if (ctx) this.repere = { t: ctx.currentTime, tau: this.tau(ctx.currentTime) };
    ecrireStockage(`${this.prefixe}-vitesse`, v);
    this.programmerMouvement(true);
    this.prevenir();
  }

  /** Mode Placés : place un élément (et la retient, même s'il ne joue pas). */
  placer(id: string, p: Place) {
    ecrireStockage(`${this.prefixe}-positions`, { ...this.places(), [id]: p });
    const b = this.branches.get(id);
    if (b && this.mode() === "places") this.poser(b, id, p);
  }

  /** « Aléatoire » : nouvelles places pour `ids`, ou nouvelles trajectoires en mouvement. */
  hasarder(ids: string[]) {
    if (this.mode() === "mouvement") {
      ecrireStockage(`${this.prefixe}-tirage`, this.tirage() + 1);
      this.programmerMouvement(true);
    } else {
      const nouvelles = placementAleatoire(ids.filter((id) => this.estSpatialisable(id)));
      ecrireStockage(`${this.prefixe}-positions`, { ...this.places(), ...nouvelles });
      Object.entries(nouvelles).forEach(([id, p]) => {
        const b = this.branches.get(id);
        if (b) this.poser(b, id, p, 0.4);
      });
    }
    this.prevenir();
  }

  private poser(b: Branche, id: string, p: Place, lissage = 0.08) {
    const ctx = this.contexte();
    if (!b.panner || !ctx) return;
    const [x, y, z] = versXYZ(p, this.hauteur(id));
    const t = ctx.currentTime;
    for (const [param, v] of [
      [b.panner.positionX, x],
      [b.panner.positionY, y],
      [b.panner.positionZ, z],
    ] as const) {
      param.cancelScheduledValues(t);
      param.setTargetAtTime(v, t, lissage);
    }
  }

  /**
   * En mouvement : programme deux minutes de trajectoire par élément (un point toutes les 0,25 s, reliés en ligne
   * droite) sur l'horloge audio, et prolonge toutes les 20 s. Fenêtre réduite, le mouvement reste fluide.
   */
  private programmerMouvement(depuisMaintenant = false) {
    if (this.minuterie !== null) clearTimeout(this.minuterie);
    this.minuterie = null;
    const ctx = this.contexte();
    if (!ctx || this.mode() !== "mouvement" || this.branches.size === 0) return;
    const maintenant = ctx.currentTime;
    this.branches.forEach((b, id) => {
      const p = b.panner;
      if (!p) return;
      if (depuisMaintenant || b.finTrajet === undefined || b.finTrajet < maintenant) {
        for (const param of [p.positionX, p.positionY, p.positionZ]) {
          param.cancelScheduledValues(maintenant);
          param.setValueAtTime(param.value, maintenant);
        }
        b.finTrajet = maintenant;
      }
      if (b.finTrajet > maintenant + 60) return;
      const y = this.hauteur(id);
      for (let t = b.finTrajet + 0.25; t <= maintenant + 120; t += 0.25) {
        const [x, , z] = versXYZ(trajet(id, this.tirage(), this.tau(t)), y);
        p.positionX.linearRampToValueAtTime(x, t);
        p.positionY.linearRampToValueAtTime(y, t);
        p.positionZ.linearRampToValueAtTime(z, t);
        b.finTrajet = t;
      }
    });
    this.minuterie = window.setTimeout(() => this.programmerMouvement(), 20_000);
  }
}
