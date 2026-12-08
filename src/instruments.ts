// Instruments joués au hasard sur l'horloge audio : bols tibétains (frappés ou frottés), handpan et kalimba. Un
// même moteur pour les trois : choix des éléments (automatique, ou un par un), rythme, volume, écoute d'un élément
// seul, et spatialisation au casque élément par élément (placés ou en mouvement). Ce qui est joué et quand vient
// d'une planification pure : src/coeur/bols.ts pour les bols, src/coeur/notes.ts pour les instruments mélodiques,
// src/coeur/tirage.ts pour le choix automatique.

import { estRythme, planifierBols, RYTHME_DEFAUT, type BolJouable, type Etat as EtatBols, type Evenement, type Rythme } from "./coeur/bols";
import { planifierNotes, type EtatNotes, type Jeu } from "./coeur/notes";
import { versXYZ } from "./coeur/spatial";
import { faireEvoluer, tirerSelection, type Quotas } from "./coeur/tirage";
import { chargerSon } from "./fichiers-audio";
import { ecrireStockage, lire } from "./outils";
import { busAmbiance, contexteAudio, gardeLecture } from "./son";
import { Spatialisation } from "./spatialisation";
import type { Credit } from "./sons";

export interface ElementInstrument {
  id: string;
  nom: string;
  groupe: string;
  /** Hauteur de la note (Hz) ; pour un bol, approchée (plus bas pic marqué du spectre). */
  hz: number;
  fichiers: string[];
  position: [number, number, number];
  credit: Credit;
  /** Bol frotté : à l'écoute seule, dix secondes prises au milieu. */
  frotte?: boolean;
}

interface Definition<T extends ElementInstrument, E extends { prochain: number }> {
  /** Préfixe des clés de stockage (horizon:<id>-…) et nom pour la lecture en mode silencieux. */
  id: string;
  nom: string;
  /** Ce qu'on joue, au pluriel (« les bols », « les notes »), et son genre pour les accords. */
  quoi: string;
  feminin: boolean;
  /** Une ligne sous le choix de l'instrument. */
  presentation: string;
  /** Textes du bouton et de l'état (phrases entières). */
  textes: { lancer: string; arreter: string; vide: string; unite: [string, string]; apropos: string; auto: string; tous: string; perso: string };
  /** Petite ligne sous le nom d'un élément (sa hauteur). */
  detail: (e: ElementInstrument) => string;
  icone: string;
  volume: number;
  groupes: { id: string; titre: string }[];
  elements: T[];
  /** Crédits regroupés (un paquet de notes) ou un par élément (les bols). */
  credits: "par-element" | "commun";
  /** Mode automatique : combien d'éléments tirer dans chaque groupe. */
  quotas: Quotas;
  etat: (t: number) => E;
  planifier: (elements: T[], choix: Set<string>, rythme: Rythme, etat: E, jusqua: number, duree: (f: string) => number) => { evenements: Evenement[]; etat: E };
}

/** Ce que l'interface voit d'un instrument, quel qu'il soit. */
export type Vitrine = Pick<Definition<ElementInstrument, { prochain: number }>, "id" | "nom" | "quoi" | "feminin" | "presentation" | "textes" | "icone" | "groupes" | "elements" | "credits" | "detail">;
export interface Jouable {
  readonly def: Vitrine;
  readonly spatial: Spatialisation;
  choix(): Set<string>;
  mode(): ModeChoix;
  rythme(): Rythme;
  volume(): number;
  lance(): boolean;
  sur(e: () => void): void;
  lancer(): Promise<boolean>;
  arreter(fondu?: number): void;
  choisir(id: string, oui: boolean): void;
  regleMode(m: ModeChoix): void;
  nouveauTirage(): void;
  regleRythme(r: Rythme): void;
  /** Endormissement : joue au rythme le plus calme sans changer le réglage retenu. */
  ralentir(oui: boolean): void;
  regleVolume(v: number): void;
  ecouter(id: string): Promise<void>;
}

/** Choix des éléments : automatique (tiré par Horizon, qui évolue pendant l'écoute), tous, ou à mon choix. */
export type ModeChoix = "auto" | "tous" | "perso";
/** Pendant l'écoute en mode automatique, un élément change toutes les 2 min 30 à 4 min. */
const EVOLUTION: [number, number] = [150, 240];

type Source = AudioBufferSourceNode & { debut?: number; fin?: number };
interface Session<E> {
  maitre: GainNode;
  branches: Map<string, GainNode>;
  sources: Source[];
  tampons: Map<string, AudioBuffer>;
  etat: E;
  remplissage: number | null;
  evolution: number | null;
}

export class Instrument<T extends ElementInstrument = ElementInstrument, E extends { prochain: number } = { prochain: number }> {
  readonly spatial: Spatialisation;
  private session: Session<E> | null = null;
  private readonly ecouteurs = new Set<() => void>();
  private rythmeForce: Rythme | null = null;

  constructor(readonly def: Definition<T, E>) {
    this.spatial = new Spatialisation(
      `horizon:${def.id}`,
      (id) => this.element(id)?.position,
      contexteAudio,
      () => this.session?.maitre ?? null,
      () => this.prevenir(),
    );
  }

  element = (id: string) => this.def.elements.find((e) => e.id === id);
  mode = () => lire<ModeChoix>(`horizon:${this.def.id}-mode`, "auto");
  choix = () => {
    const tous = this.def.elements.map((e) => e.id);
    const mode = this.mode();
    if (mode === "auto") return new Set(this.selectionAuto());
    if (mode === "tous") return new Set(tous);
    return new Set(lire<string[]>(`horizon:${this.def.id}-choix`, tous).filter((id) => this.element(id)));
  };

  /** Sélection du mode automatique, tirée une première fois puis retenue (elle évolue pendant l'écoute). */
  private selectionAuto(): string[] {
    const retenue = lire<string[]>(`horizon:${this.def.id}-auto`, []).filter((id) => this.element(id));
    if (retenue.length) return retenue;
    const tirage = tirerSelection(this.def.elements, this.def.quotas);
    ecrireStockage(`horizon:${this.def.id}-auto`, tirage);
    return tirage;
  }
  rythme = (): Rythme => {
    if (this.rythmeForce) return this.rythmeForce;
    const r = lire<string>(`horizon:${this.def.id}-rythme`, RYTHME_DEFAUT);
    return estRythme(r) ? r : RYTHME_DEFAUT;
  };
  volume = () => lire<number>(`horizon:${this.def.id}-volume`, this.def.volume);
  lance = () => this.session !== null;

  sur(e: () => void) {
    this.ecouteurs.add(e);
  }
  private prevenir() {
    gardeLecture(this.def.id, this.session !== null);
    this.ecouteurs.forEach((e) => e());
  }

  private brancher(ctx: AudioContext, s: Session<E>, id: string) {
    if (s.branches.has(id)) return;
    const g = ctx.createGain();
    s.branches.set(id, g);
    this.spatial.brancher(id, g);
  }

  /** Après un changement de sélection : branche les nouveaux éléments, oublie les autres (ce qui sonne finit). */
  private appliquerChoix() {
    const ctx = contexteAudio();
    const s = this.session;
    if (!ctx || !s) return;
    const c = this.choix();
    [...s.branches.keys()]
      .filter((id) => !c.has(id))
      .forEach((id) => {
        this.spatial.debrancher(id);
        s.branches.delete(id);
      });
    c.forEach((id) => this.brancher(ctx, s, id));
    this.replanifier(ctx, s);
  }

  /** Mode automatique : de temps en temps, un élément laisse sa place à un autre du même groupe. */
  private programmerEvolution(s: Session<E>) {
    if (s.evolution !== null) clearTimeout(s.evolution);
    const [min, max] = EVOLUTION;
    s.evolution = window.setTimeout(
      () => {
        if (this.session !== s) return;
        if (this.mode() === "auto") {
          ecrireStockage(`horizon:${this.def.id}-auto`, faireEvoluer(this.selectionAuto(), this.def.elements));
          this.appliquerChoix();
          this.prevenir();
        }
        this.programmerEvolution(s);
      },
      (min + Math.random() * (max - min)) * 1000,
    );
  }

  /** Annule ce qui n'a pas encore commencé et replanifie à partir de maintenant (après un changement de réglage). */
  private replanifier(ctx: AudioContext, s: Session<E>) {
    const maintenant = ctx.currentTime;
    s.sources = s.sources.filter((src) => {
      if ((src.debut ?? 0) > maintenant) {
        src.stop();
        return false;
      }
      return (src.fin ?? 0) > maintenant;
    });
    s.etat = { ...s.etat, prochain: maintenant + 0.5 };
    this.programmer(ctx, s);
  }

  private programmer(ctx: AudioContext, s: Session<E>) {
    if (s.remplissage !== null) clearTimeout(s.remplissage);
    const { evenements, etat } = this.def.planifier(this.def.elements, this.choix(), this.rythme(), s.etat, ctx.currentTime + 240, (f) => s.tampons.get(f)?.duration ?? 20);
    s.etat = etat;
    // Les sources finies ne sont plus gardées.
    s.sources = s.sources.filter((src) => (src.fin ?? 0) > ctx.currentTime);
    for (const e of evenements) {
      const tampon = s.tampons.get(e.fichier);
      const branche = s.branches.get(e.id);
      if (!tampon || !branche) continue;
      const src: Source = ctx.createBufferSource();
      src.buffer = tampon;
      src.playbackRate.value = e.hauteur;
      const g = ctx.createGain();
      g.gain.value = e.volume;
      src.connect(g).connect(branche);
      src.start(e.t);
      src.debut = e.t;
      src.fin = e.t + tampon.duration / e.hauteur;
      s.sources.push(src);
    }
    s.remplissage = window.setTimeout(() => this.programmer(ctx, s), 60_000);
  }

  /** Lance l'instrument. Renvoie false si l'audio ou les fichiers manquent. */
  async lancer(): Promise<boolean> {
    const ctx = contexteAudio();
    if (!ctx || this.session) return this.session !== null;
    const tampons = new Map<string, AudioBuffer>();
    const fichiers = this.def.elements.flatMap((e) => e.fichiers);
    (await Promise.all(fichiers.map(async (f) => [f, await chargerSon(ctx, f)] as const))).forEach(([f, b]) => b && tampons.set(f, b));
    if (!tampons.size || this.session) return this.session !== null;
    const maitre = ctx.createGain();
    maitre.gain.setValueAtTime(0, ctx.currentTime);
    maitre.gain.linearRampToValueAtTime(this.volume(), ctx.currentTime + 1);
    // Vers le bus d'ambiance (arrêt automatique, endormissement, voix devant) : voir son.ts.
    maitre.connect(busAmbiance() ?? ctx.destination);
    const s: Session<E> = { maitre, branches: new Map(), sources: [], tampons, etat: this.def.etat(ctx.currentTime + 0.3), remplissage: null, evolution: null };
    this.session = s;
    this.choix().forEach((id) => this.brancher(ctx, s, id));
    this.programmer(ctx, s);
    this.programmerEvolution(s);
    this.prevenir();
    return true;
  }

  arreter(fondu = 1.5) {
    const ctx = contexteAudio();
    const s = this.session;
    if (!s) return;
    this.session = null;
    if (s.remplissage !== null) clearTimeout(s.remplissage);
    if (s.evolution !== null) clearTimeout(s.evolution);
    s.branches.forEach((_, id) => this.spatial.debrancher(id));
    const t = ctx?.currentTime ?? 0;
    s.maitre.gain.cancelScheduledValues(t);
    s.maitre.gain.setValueAtTime(s.maitre.gain.value, t);
    s.maitre.gain.linearRampToValueAtTime(0, t + fondu);
    s.sources.forEach((src) => {
      try {
        src.stop(t + fondu + 0.05);
      } catch {
        // Déjà arrêtée.
      }
    });
    this.prevenir();
  }

  /** Ajoute ou retire un élément, y compris pendant l'écoute. En mode automatique ou « tous », on passe « à mon
   * choix » en partant de la sélection en cours. */
  choisir(id: string, oui: boolean) {
    const c = this.choix();
    if (oui) c.add(id);
    else c.delete(id);
    ecrireStockage(`horizon:${this.def.id}-choix`, [...c]);
    ecrireStockage(`horizon:${this.def.id}-mode`, "perso");
    this.appliquerChoix();
    this.prevenir();
  }

  /** Automatique : un nouveau tirage. Tous : tous les éléments. À mon choix : on part de ce qui joue, à modifier ensuite. */
  regleMode(m: ModeChoix) {
    if (m === this.mode()) return;
    if (m === "perso") ecrireStockage(`horizon:${this.def.id}-choix`, [...this.choix()]);
    else if (m === "auto") ecrireStockage(`horizon:${this.def.id}-auto`, tirerSelection(this.def.elements, this.def.quotas));
    ecrireStockage(`horizon:${this.def.id}-mode`, m);
    this.appliquerChoix();
    this.prevenir();
  }

  /** Mode automatique : tire une autre sélection tout de suite. */
  nouveauTirage() {
    ecrireStockage(`horizon:${this.def.id}-auto`, tirerSelection(this.def.elements, this.def.quotas));
    this.appliquerChoix();
    this.prevenir();
  }

  regleRythme(r: Rythme) {
    this.rythmeForce = null;
    ecrireStockage(`horizon:${this.def.id}-rythme`, r);
    const ctx = contexteAudio();
    if (ctx && this.session) this.replanifier(ctx, this.session);
    this.prevenir();
  }

  ralentir(oui: boolean) {
    const voulu: Rythme | null = oui ? "tres-calme" : null;
    if (voulu === this.rythmeForce) return;
    this.rythmeForce = voulu;
    const ctx = contexteAudio();
    if (ctx && this.session) this.replanifier(ctx, this.session);
    this.prevenir();
  }

  regleVolume(v: number) {
    ecrireStockage(`horizon:${this.def.id}-volume`, v);
    const ctx = contexteAudio();
    if (ctx && this.session) this.session.maitre.gain.setTargetAtTime(v, ctx.currentTime, 0.05);
  }

  /** Fait entendre un élément seul, au centre : une frappe, une note, ou dix secondes de bol frotté. */
  async ecouter(id: string) {
    const ctx = contexteAudio();
    const el = this.element(id);
    if (!ctx || !el) return;
    const tampon = await chargerSon(ctx, el.fichiers[Math.floor(Math.random() * el.fichiers.length)]);
    if (!tampon) return;
    const src = ctx.createBufferSource();
    src.buffer = tampon;
    const g = ctx.createGain();
    const t = ctx.currentTime;
    g.gain.setValueAtTime(this.volume(), t);
    if (el.frotte) {
      g.gain.setValueAtTime(this.volume(), t + 8);
      g.gain.linearRampToValueAtTime(0, t + 10);
    }
    src.connect(g).connect(ctx.destination);
    src.start(t, el.frotte ? 3 : 0);
    if (el.frotte) src.stop(t + 10.1);
  }
}

// ---------- Les trois instruments ----------

const autour = (az: number, y: number): [number, number, number] => versXYZ({ az, d: 2 }, y);
/** Notes réparties devant l'auditeur, de la plus grave (à gauche) à la plus aiguë (à droite). */
const enArc = (rang: number, n: number) => autour((360 - 80 + (160 * rang) / (n - 1)) % 360, -0.3 + (0.6 * rang) / (n - 1));

type Bol = ElementInstrument & BolJouable;
const bol = (b: Omit<Bol, "groupe" | "frotte">): Bol => ({ ...b, groupe: b.sorte === "frotte" ? "frotte" : b.registre, frotte: b.sorte === "frotte" });

export const BOLS = new Instrument<Bol, EtatBols>({
  id: "bols",
  nom: "Bols tibétains",
  quoi: "les bols",
  feminin: false,
  presentation: "Frappés ou frottés, graves ou aigus : un bol sonne de temps en temps, parfois un bol frotté chante une trentaine de secondes.",
  textes: {
    lancer: "Lancer les bols",
    arreter: "Arrêter les bols",
    vide: "Choisissez au moins un bol.",
    unite: ["bol", "bols"],
    apropos: "Enregistrements publiés sur Freesound (CC0 ou CC BY 4.0), coupés en frappes ou en passages frottés et mis au même volume pour Horizon.",
    auto: "Horizon choisit quelques bols (graves, médium, parfois un aigu, et un bol frotté) et en change un de temps en temps. Touchez un bol pour composer vous-même à partir de ce choix.",
    tous: "Les vingt-quatre bols jouent. Touchez un bol pour le retirer et composer vous-même à partir de là.",
    perso: "Vous choisissez les bols un par un ; ils restent tels quels.",
  },
  detail: (b) => `≈ ${b.hz} Hz`,
  icone: "#i-bol",
  volume: 0.7,
  credits: "par-element",
  quotas: { grave: [1, 2], medium: [1, 3], aigu: [0, 1], frotte: [1, 1] },
  groupes: [
    { id: "grave", titre: "Frappés graves" },
    { id: "medium", titre: "Frappés médium" },
    { id: "aigu", titre: "Frappés aigus" },
    { id: "frotte", titre: "Frottés (le bol chante en continu)" },
  ],
  elements: [
    bol({ id: "grave-profond", nom: "Grave profond", registre: "grave", sorte: "frappe", hz: 75, fichiers: ["bol-grave-1"], position: autour(160, -0.5), credit: { auteur: "BuddhasSoundOfSilence", titre: "Singing Bowl (Deep Sound).wav", licence: "CC0", url: "https://freesound.org/s/521549/" } }),
    bol({ id: "grave-forge", nom: "Grave forgé", registre: "grave", sorte: "frappe", hz: 102, fichiers: ["bol-grave-2"], position: autour(200, -0.5), credit: { auteur: "JAMBATI", titre: "Tibetan Singing Bowl 102.5 Hz G#2, Deep Bass Hand-Forged", licence: "CC BY 4.0", url: "https://freesound.org/s/880361/" } }),
    bol({ id: "grave-lune", nom: "Grave lunaire", registre: "grave", sorte: "frappe", hz: 94, fichiers: ["bol-grave-3"], position: autour(180, -0.5), credit: { auteur: "the_very_Real_Horst", titre: "2510-Tibetan-Bell-Ashlesha_Moon-Mercury-Pluto-1Min16.wav", licence: "CC BY 4.0", url: "https://freesound.org/s/208082/" } }),
    bol({ id: "grave-venus", nom: "Grave Vénus", registre: "grave", sorte: "frappe", hz: 110, fichiers: ["bol-grave-4"], position: autour(140, -0.4), credit: { auteur: "the_very_Real_Horst", titre: "Tibetan Bell Venus aka BIORHYTMUS-PSYCHE, Harmonia-B2", licence: "CC BY 4.0", url: "https://freesound.org/s/413646/" } }),
    bol({ id: "grave-ancien", nom: "Grave ancien", registre: "grave", sorte: "frappe", hz: 133, fichiers: ["bol-grave-6"], position: autour(220, -0.4), credit: { auteur: "Glen_Hoban", titre: "SingingBowl_#70.mp3", licence: "CC BY 4.0", url: "https://freesound.org/s/436417/" } }),
    bol({ id: "grave-grand", nom: "Grand bol", registre: "grave", sorte: "frappe", hz: 150, fichiers: ["bol-grave-5"], position: autour(250, -0.3), credit: { auteur: "Garuda1982", titre: "Big Singing Bowl", licence: "CC0", url: "https://freesound.org/s/116315/" } }),
    bol({ id: "medium-doux", nom: "Médium doux", registre: "medium", sorte: "frappe", hz: 155, fichiers: ["bol-medium-1"], position: autour(70, 0), credit: { auteur: "Rimych", titre: "Singing Bowl - Soft Stick Meditative Hit", licence: "CC0", url: "https://freesound.org/s/616335/" } }),
    bol({ id: "medium-ancien", nom: "Médium ancien", registre: "medium", sorte: "frappe", hz: 160, fichiers: ["bol-medium-2"], position: autour(110, 0), credit: { auteur: "Asuriya", titre: "Aud 10\" ancient Tibet bowl pure vibrations.m4a", licence: "CC0", url: "https://freesound.org/s/531269/" } }),
    bol({ id: "medium-long", nom: "Médium long", registre: "medium", sorte: "frappe", hz: 170, fichiers: ["bol-medium-3"], position: autour(250, 0), credit: { auteur: "poiqwepoi", titre: "Tibetan singing bowl one strike.", licence: "CC0", url: "https://freesound.org/s/848027/" } }),
    bol({ id: "medium-clair", nom: "Médium clair", registre: "medium", sorte: "frappe", hz: 350, fichiers: ["bol-medium-4"], position: autour(290, 0), credit: { auteur: "cerval_23", titre: "Singing Bowl_1", licence: "CC0", url: "https://freesound.org/s/484282/" } }),
    bol({ id: "medium-centre", nom: "Médium frappé au centre", registre: "medium", sorte: "frappe", hz: 276, fichiers: ["bol-medium-5"], position: autour(90, 0.1), credit: { auteur: "dersinnsspace", titre: "Tibetan bowl_center hit.wav", licence: "CC0", url: "https://freesound.org/s/421829/" } }),
    bol({ id: "medium-chantant", nom: "Médium chantant", registre: "medium", sorte: "frappe", hz: 316, fichiers: ["bol-medium-6"], position: autour(270, 0.1), credit: { auteur: "ryancacophony", titre: "singing bell hit 2.wav", licence: "CC0", url: "https://freesound.org/s/202017/" } }),
    bol({ id: "aigu-doux", nom: "Aigu doux", registre: "aigu", sorte: "frappe", hz: 520, fichiers: ["bol-aigu-1"], position: autour(20, 0.6), credit: { auteur: "Fumbananana420", titre: "Singing Bowl - Single Strike with Fade-Out.wav", licence: "CC0", url: "https://freesound.org/s/697529/" } }),
    bol({ id: "aigu-brillant", nom: "Aigu brillant", registre: "aigu", sorte: "frappe", hz: 610, fichiers: ["bol-aigu-2"], position: autour(340, 0.6), credit: { auteur: "naturenotesuk", titre: "Singing Bowl", licence: "CC BY 4.0", url: "https://freesound.org/s/667491/" } }),
    bol({ id: "aigu-clair", nom: "Aigu clair", registre: "aigu", sorte: "frappe", hz: 960, fichiers: ["bol-1", "bol-2", "bol-3"], position: autour(0, 0.8), credit: { auteur: "FlashTrauma", titre: "Tibetan Singing Bowl", licence: "CC0", url: "https://freesound.org/s/398285/" } }),
    bol({ id: "aigu-harmonie", nom: "Aigu harmonie", registre: "aigu", sorte: "frappe", hz: 537, fichiers: ["bol-aigu-3"], position: autour(40, 0.7), credit: { auteur: "newagesoup", titre: "Harmony Bell", licence: "CC0", url: "https://freesound.org/s/400605/" } }),
    bol({ id: "aigu-titane", nom: "Aigu titane", registre: "aigu", sorte: "frappe", hz: 630, fichiers: ["bol-aigu-4"], position: autour(320, 0.7), credit: { auteur: "juskiddink", titre: "Singing bowl.wav", licence: "CC BY 4.0", url: "https://freesound.org/s/122650/" } }),
    bol({ id: "aigu-mib", nom: "Aigu mi bémol", registre: "aigu", sorte: "frappe", hz: 605, fichiers: ["bol-aigu-5"], position: autour(300, 0.8), credit: { auteur: "mttvn", titre: "E flat Tibetan singing bowl struck", licence: "CC0", url: "https://freesound.org/s/535950/" } }),
    bol({ id: "frotte-profond", nom: "Frotté profond", registre: "grave", sorte: "frotte", hz: 140, fichiers: ["bol-frotte-3"], position: autour(225, 0.3), credit: { auteur: "zambolino", titre: "Singing Bowl-deep.wav", licence: "CC0", url: "https://freesound.org/s/699447/" } }),
    bol({ id: "frotte-grave", nom: "Frotté grave", registre: "grave", sorte: "frotte", hz: 158, fichiers: ["bol-frotte-2"], position: autour(135, 0.3), credit: { auteur: "Department64", titre: "SingingBowl_Friction.wav", licence: "CC BY 4.0", url: "https://freesound.org/s/550233/" } }),
    bol({ id: "frotte-medium", nom: "Frotté médium", registre: "medium", sorte: "frotte", hz: 270, fichiers: ["bol-frotte-1"], position: autour(315, 0.3), credit: { auteur: "dersinnsspace", titre: "Tibetan bowl_rubbing rim.wav", licence: "CC0", url: "https://freesound.org/s/417115/" } }),
    bol({ id: "frotte-sol", nom: "Frotté sol grave", registre: "grave", sorte: "frotte", hz: 99, fichiers: ["bol-frotte-6"], position: autour(180, 0.3), credit: { auteur: "Glen_Hoban", titre: "G 2 SingingBowlMeditationLow&HighTones", licence: "CC BY 4.0", url: "https://freesound.org/s/435801/" } }),
    bol({ id: "frotte-clair", nom: "Frotté médium clair", registre: "medium", sorte: "frotte", hz: 364, fichiers: ["bol-frotte-5"], position: autour(0, 0.3), credit: { auteur: "iainmccurdy", titre: "Tibetan Singing Bowl 14 cm (Rub).wav", licence: "CC BY 4.0", url: "https://freesound.org/s/577859/" } }),
    bol({ id: "frotte-aigu", nom: "Frotté aigu", registre: "aigu", sorte: "frotte", hz: 550, fichiers: ["bol-frotte-4"], position: autour(45, 0.3), credit: { auteur: "hollandm", titre: "Singing Bowl, long without reverb", licence: "CC0", url: "https://freesound.org/s/573805/" } }),
  ],
  etat: (t) => ({ prochain: t, finFrotte: 0 }),
  planifier: planifierBols,
});

/** Notes d'un instrument mélodique : [identifiant de fichier, nom, groupe, hauteur exacte (accordées à la = 440 Hz)]. */
function notes(instrument: string, liste: [string, string, string, number][], credit: Credit): ElementInstrument[] {
  return liste.map(([note, nom, groupe, hz], i) => ({ id: note, nom, groupe, hz, fichiers: [`${instrument}-${note}`], position: enArc(i, liste.length), credit }));
}
const melodique = (jeu: Jeu) => ({
  etat: (t: number): EtatNotes => ({ prochain: t, derniere: null }),
  planifier: (el: ElementInstrument[], choix: Set<string>, rythme: Rythme, etat: EtatNotes, jusqua: number) => planifierNotes(el, choix, rythme, jeu, etat, jusqua),
});

export const HANDPAN = new Instrument<ElementInstrument, EtatNotes>({
  id: "handpan",
  nom: "Handpan",
  quoi: "les notes",
  feminin: true,
  presentation: "Douze notes en do (do, ré, mi, fa, sol, la sur deux octaves), qui s’accordent toutes entre elles : de courtes phrases au hasard, d’une note à sa voisine.",
  textes: {
    lancer: "Lancer le handpan",
    arreter: "Arrêter le handpan",
    vide: "Choisissez au moins une note.",
    unite: ["note", "notes"],
    apropos: "Notes enregistrées une à une, publiées sur Freesound (CC0), accordées au plus juste (la = 440 Hz) et mises au même volume pour Horizon.",
    auto: "Horizon choisit quelques notes, graves et aiguës, et en change une de temps en temps. Touchez une note pour composer vous-même à partir de ce choix.",
    tous: "Toutes les notes jouent. Touchez une note pour la retirer et composer vous-même à partir de là.",
    perso: "Vous choisissez les notes une par une ; elles restent telles quelles.",
  },
  detail: (n) => `${Math.round(n.hz)} Hz`,
  icone: "#i-handpan",
  volume: 0.7,
  credits: "commun",
  quotas: { grave: [2, 4], aigu: [2, 4] },
  groupes: [
    { id: "grave", titre: "Octave grave" },
    { id: "aigu", titre: "Octave aiguë" },
  ],
  elements: notes(
    "handpan",
    [
      ["c3", "Do grave", "grave", 130.8],
      ["d3", "Ré grave", "grave", 146.8],
      ["e3", "Mi grave", "grave", 164.8],
      ["f3", "Fa grave", "grave", 174.6],
      ["e3", "Mi grave", "grave", 164.8],
      ["g3", "Sol grave", "grave", 196],
      ["a3", "La grave", "grave", 220],
      ["c4", "Do aigu", "aigu", 261.6],
      ["d4", "Ré aigu", "aigu", 293.7],
      ["e4", "Mi aigu", "aigu", 329.6],
      ["f4", "Fa aigu", "aigu", 349.2],
      ["g4", "Sol aigu", "aigu", 392],
      ["a4", "La aigu", "aigu", 440],
    ],
    { auteur: "GAMEDRIX974", titre: "HandPan 1st model (douze notes)", licence: "CC0", url: "https://freesound.org/people/GAMEDRIX974/packs/33041/" },
  ),
  ...melodique({ phrase: [3, 6], pulsation: 0.42, silences: { "tres-calme": [8.5, 17], calme: [5, 10], anime: [2.5, 5.5], dense: [0.8, 2.5] } }),
});

export const KALIMBA = new Instrument<ElementInstrument, EtatNotes>({
  id: "kalimba",
  nom: "Kalimba",
  quoi: "les notes",
  feminin: true,
  presentation: "Quatorze lames en gamme pentatonique de sol (sol, la, si, ré, mi), qui s’accordent toutes entre elles : de courtes phrases au hasard, d’une note à sa voisine.",
  textes: {
    lancer: "Lancer le kalimba",
    arreter: "Arrêter le kalimba",
    vide: "Choisissez au moins une note.",
    unite: ["note", "notes"],
    apropos: "Notes enregistrées une à une, publiées sur Freesound (CC0), accordées au plus juste (la = 440 Hz) et mises au même volume pour Horizon.",
    auto: "Horizon choisit quelques notes, graves et aiguës, et en change une de temps en temps. Touchez une note pour composer vous-même à partir de ce choix.",
    tous: "Toutes les notes jouent. Touchez une note pour la retirer et composer vous-même à partir de là.",
    perso: "Vous choisissez les notes une par une ; elles restent telles quelles.",
  },
  detail: (n) => `${Math.round(n.hz)} Hz`,
  icone: "#i-kalimba",
  volume: 0.6,
  credits: "commun",
  quotas: { grave: [1, 2], medium: [2, 4], aigu: [1, 2] },
  groupes: [
    { id: "grave", titre: "Graves" },
    { id: "medium", titre: "Médium" },
    { id: "aigu", titre: "Aiguës" },
  ],
  elements: notes(
    "kalimba",
    [
      ["e3", "Mi grave", "grave", 164.8],
      ["g3", "Sol grave", "grave", 196],
      ["a3", "La grave", "grave", 220],
      ["b3", "Si grave", "grave", 246.9],
      ["d4", "Ré médium", "medium", 293.7],
      ["e4", "Mi médium", "medium", 329.6],
      ["g4", "Sol médium", "medium", 392],
      ["a4", "La médium", "medium", 440],
      ["b4", "Si médium", "medium", 493.9],
      ["d5", "Ré haut", "medium", 587.3],
      ["e5", "Mi aigu", "aigu", 659.3],
      ["g5", "Sol aigu", "aigu", 784],
      ["a5", "La aigu", "aigu", 880],
      ["b5", "Si aigu", "aigu", 987.8],
    ],
    { auteur: "nemaavla", titre: "Slovak Kalimba (onze notes ; mi grave, la et si aigus tirés de sol par rééchantillonnage)", licence: "CC0", url: "https://freesound.org/people/nemaavla/packs/25049/" },
  ),
  ...melodique({ phrase: [3, 7], pulsation: 0.3, silences: { "tres-calme": [7, 14.5], calme: [4, 8.5], anime: [2, 4.5], dense: [0.6, 2] } }),
});

export const INSTRUMENTS: Jouable[] = [BOLS, HANDPAN, KALIMBA];
