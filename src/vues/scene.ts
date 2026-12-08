// Spatialisation au casque, partie interface, commune aux écrans Sons et Instruments : choix Non / Placés / En
// mouvement, scène vue de dessus (l'auditeur au centre, 5 m au bord) où l'on fait glisser chaque élément ou le
// déplace au clavier, bouton « Aléatoire », vitesse du mouvement et contrainte de distance (libre, proche,
// intermédiaire, éloigné ; la plage choisie est dessinée sur la scène).

import { PORTEE, type Distance, type Place } from "../coeur/spatial";
import { $, $$, ecrire } from "../outils";
import { DISTANCES, VITESSES, type ModeSpatial, type Spatialisation } from "../spatialisation";

export interface ElementScene {
  id: string;
  nom: string;
  icone: string;
}
interface Options {
  sp: Spatialisation;
  /** Éléments affichés sur la scène. */
  elements: () => ElementScene[];
  /** Texte quand aucun élément n'est à placer. */
  vide: string;
  /** Ce qu'on place (« les sons », « les bols », « les notes »). */
  quoi: string;
  /** Accords au féminin (« les notes ») : chacune, toutes, seules. */
  feminin?: boolean;
}

const RAYON = 132 / 280; // rayon du cercle extérieur, en part de la largeur de la scène
const DIRECTIONS = ["devant", "devant à droite", "à droite", "derrière à droite", "derrière", "derrière à gauche", "à gauche", "devant à gauche"];
const direction = (az: number) => DIRECTIONS[Math.round(az / 45) % 8];

const GABARIT = () => `
  <div class="spatial-tete">
    <svg class="i" aria-hidden="true"><use href="#i-casque" /></svg>
    <div>
      <p class="option-nom">Spatialisation au casque</p>
      <p class="option-detail spatial-detail"></p>
    </div>
  </div>
  <div class="segments" role="group" aria-label="Spatialisation au casque">
    <button type="button" data-spatial="non">Non</button>
    <button type="button" data-spatial="places">Placés</button>
    <button type="button" data-spatial="mouvement">En mouvement</button>
  </div>
  <div class="scene-sons" hidden>
    <div class="scene">
      <svg class="scene-fond" viewBox="0 0 280 280" aria-hidden="true">
        <circle cx="140" cy="140" r="132" />
        <circle class="scene-plage" cx="140" cy="140" r="66" />
        <circle cx="140" cy="140" r="88" />
        <circle cx="140" cy="140" r="44" />
        <text x="140" y="12" text-anchor="middle">devant</text>
        <text x="140" y="276" text-anchor="middle">derrière</text>
        <g class="scene-tete"><circle cx="140" cy="140" r="13" /><path d="M134 129 140 119 146 129" /></g>
      </svg>
      <div class="pions"></div>
    </div>
    <div class="scene-bas">
      <p class="discret scene-aide" aria-live="polite"></p>
      <div class="segments scene-distance" role="group" aria-label="Distance">
        ${DISTANCES.map((d) => `<button type="button" data-distance="${d.valeur}">${d.nom}</button>`).join("")}
      </div>
      <label class="vitesse" hidden>
        <span>Vitesse</span>
        <input type="range" class="vitesse-curseur" min="0" max="4" step="1" />
        <output class="vitesse-nom"></output>
      </label>
      <button class="bouton bouton-secondaire bouton-compact scene-hasard" type="button"><svg class="i" aria-hidden="true"><use href="#i-melanger" /></svg>Aléatoire</button>
    </div>
  </div>`;

/** Monte la scène dans `racine` et renvoie la fonction de mise à jour (à appeler quand l'état change). */
export function monterScene(racine: HTMLElement, o: Options): () => void {
  racine.classList.add("spatial");
  racine.innerHTML = GABARIT();
  const { sp } = o;
  const scene = $(".scene", racine);
  const pions = $(".pions", racine);
  let animation: number | null = null;
  const nomDe = (id: string) => o.elements().find((e) => e.id === id)?.nom ?? id;

  const poserPion = (pion: HTMLElement, p: Place) => {
    const r = (p.d / PORTEE[1]) * RAYON * 100;
    pion.style.left = `${50 + r * Math.sin((p.az * Math.PI) / 180)}%`;
    pion.style.top = `${50 - r * Math.cos((p.az * Math.PI) / 180)}%`;
  };
  const etiqueter = (pion: HTMLElement, id: string, p: Place) => {
    const ou = `${direction(p.az)}, à ${p.d.toFixed(1).replace(".", ",")} m`;
    pion.setAttribute(
      "aria-label",
      sp.mode() === "places" ? `${nomDe(id)} : ${ou}. Flèches gauche et droite pour tourner autour de vous, haut et bas pour éloigner ou rapprocher.` : `${nomDe(id)} : ${ou}`,
    );
  };
  // N'anime que si la scène se voit (écran et panneau affichés, page au premier plan).
  const visible = () => !$(".scene-sons", racine).hidden && !racine.closest("[hidden]") && !document.hidden;

  function animer() {
    if (!visible() || sp.mode() !== "mouvement") {
      if (animation !== null) cancelAnimationFrame(animation);
      animation = null;
      return;
    }
    if (animation !== null) return;
    const pas = () => {
      $$<HTMLElement>(".pion", pions).forEach((b) => poserPion(b, sp.placeActuelle(b.dataset.id!)));
      animation = visible() && sp.mode() === "mouvement" ? requestAnimationFrame(pas) : null;
    };
    animation = requestAnimationFrame(pas);
  }

  function maj() {
    const mode = sp.mode();
    ecrire(
      $(".spatial-detail", racine),
      mode === "non"
        ? "Le son reste en stéréo, tel qu’enregistré."
        : mode === "places"
          ? o.feminin
            ? "Chacune à la place que vous choisissez autour de vous. Au casque seulement."
            : "Chacun à la place que vous choisissez autour de vous. Au casque seulement."
          : o.feminin
            ? "Toutes tournent lentement autour de vous, chacune à son rythme. Au casque seulement."
            : "Tous tournent lentement autour de vous, chacun à son rythme. Au casque seulement.",
    );
    $$<HTMLButtonElement>("[data-spatial]", racine).forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.spatial === mode)));
    $(".scene-sons", racine).hidden = mode === "non";
    const elements = o.elements().filter((e) => sp.estSpatialisable(e.id));
    const ids = elements.map((e) => e.id).join(",");
    if (pions.dataset.ids !== ids) {
      pions.dataset.ids = ids;
      pions.replaceChildren(
        ...elements.map((e) => {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "pion";
          b.dataset.id = e.id;
          b.innerHTML = `<svg class="i" aria-hidden="true"><use href="${e.icone}" /></svg>`;
          return b;
        }),
      );
    }
    $$<HTMLElement>(".pion", pions).forEach((b) => {
      const p = sp.placeActuelle(b.dataset.id!);
      poserPion(b, p);
      etiqueter(b, b.dataset.id!, p);
      b.dataset.mobile = String(mode === "mouvement");
    });
    ecrire(
      $(".scene-aide", racine),
      !elements.length
        ? o.vide
        : mode === "places"
          ? `Faites glisser ${o.quoi} autour de vous, ou utilisez les flèches du clavier. « Aléatoire » les répartit tout autour.`
          : `${o.quoi.charAt(0).toUpperCase()}${o.quoi.slice(1)} se déplacent ${o.feminin ? "seules" : "seuls"}, en douceur, à la vitesse choisie. « Aléatoire » leur donne de nouveaux chemins.`,
    );
    $<HTMLButtonElement>(".scene-hasard", racine).disabled = !elements.length;
    $(".vitesse", racine).hidden = mode !== "mouvement";
    const rang = Math.max(0, VITESSES.findIndex((x) => x.valeur === sp.vitesse()));
    const curseur = $<HTMLInputElement>(".vitesse-curseur", racine);
    curseur.value = String(rang);
    curseur.setAttribute("aria-label", `Vitesse : ${o.quoi}`);
    curseur.setAttribute("aria-valuetext", VITESSES[rang].nom);
    ecrire($(".vitesse-nom", racine), VITESSES[rang].nom);
    const distance = sp.distance();
    $$<HTMLButtonElement>("[data-distance]", racine).forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.distance === distance)));
    // La plage permise, dessinée en anneau sur la scène (132 unités = 5 m).
    const [min, max] = sp.plage();
    const plage = $<SVGCircleElement>(".scene-plage", racine);
    plage.setAttribute("r", String((((min + max) / 2) * 132) / PORTEE[1]));
    plage.style.strokeWidth = String(((max - min) * 132) / PORTEE[1]);
    animer();
  }

  // Glisser (souris ou doigt) en mode Placés
  let glisse: { id: string; pion: HTMLElement } | null = null;
  const placeDepuisPointeur = (e: PointerEvent): Place => {
    const r = scene.getBoundingClientRect();
    const echelle = (r.width * RAYON) / PORTEE[1]; // pixels par mètre
    const x = (e.clientX - (r.left + r.width / 2)) / echelle;
    const z = (e.clientY - (r.top + r.height / 2)) / echelle;
    const [min, max] = sp.plage();
    return { az: ((((Math.atan2(x, -z) * 180) / Math.PI) % 360) + 360) % 360, d: Math.min(max, Math.max(min, Math.hypot(x, z))) };
  };
  pions.addEventListener("pointerdown", (e) => {
    const pion = (e.target as Element).closest<HTMLElement>(".pion");
    if (!pion || sp.mode() !== "places") return;
    e.preventDefault();
    pion.setPointerCapture(e.pointerId);
    glisse = { id: pion.dataset.id!, pion };
    pion.dataset.glisse = "";
  });
  pions.addEventListener("pointermove", (e) => {
    if (!glisse) return;
    const p = placeDepuisPointeur(e);
    sp.placer(glisse.id, p);
    poserPion(glisse.pion, p);
  });
  const lacher = () => {
    if (!glisse) return;
    delete glisse.pion.dataset.glisse;
    etiqueter(glisse.pion, glisse.id, sp.placeActuelle(glisse.id));
    glisse = null;
  };
  pions.addEventListener("pointerup", lacher);
  pions.addEventListener("pointercancel", lacher);
  // Clavier : flèches gauche et droite pour tourner, haut et bas pour éloigner ou rapprocher
  pions.addEventListener("keydown", (e) => {
    const pion = (e.target as Element).closest<HTMLElement>(".pion");
    if (!pion || sp.mode() !== "places") return;
    const p = sp.placeActuelle(pion.dataset.id!);
    const [min, max] = sp.plage();
    // Un pas d'éloignement : un douzième de la plage (25 cm en distance libre, 5 cm en proche).
    const pas = (max - min) / 13.6;
    const n: Record<string, Place> = {
      ArrowLeft: { az: (p.az + 345) % 360, d: p.d },
      ArrowRight: { az: (p.az + 15) % 360, d: p.d },
      ArrowUp: { az: p.az, d: Math.min(max, p.d + pas) },
      ArrowDown: { az: p.az, d: Math.max(min, p.d - pas) },
    };
    if (!n[e.key]) return;
    e.preventDefault();
    sp.placer(pion.dataset.id!, n[e.key]);
    poserPion(pion, n[e.key]);
    etiqueter(pion, pion.dataset.id!, n[e.key]);
  });
  $$<HTMLButtonElement>("[data-spatial]", racine).forEach((b) => b.addEventListener("click", () => sp.regleMode(b.dataset.spatial as ModeSpatial)));
  $(".scene-hasard", racine).addEventListener("click", () => sp.hasarder(o.elements().map((e) => e.id)));
  $$<HTMLButtonElement>("[data-distance]", racine).forEach((b) => b.addEventListener("click", () => sp.regleDistance(b.dataset.distance as Distance)));
  $<HTMLInputElement>(".vitesse-curseur", racine).addEventListener("input", (e) => sp.regleVitesse(VITESSES[Number((e.target as HTMLInputElement).value)].valeur));
  document.addEventListener("visibilitychange", animer);
  addEventListener("hashchange", () => requestAnimationFrame(animer));
  maj();
  return maj;
}
