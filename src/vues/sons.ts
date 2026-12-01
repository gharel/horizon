// Sons : des sons de nature et des bruits à mélanger, rangés par groupe, chacun avec son volume, un arrêt
// automatique et, en option, la spatialisation au casque.

import { preparerSon } from "../son";
import { type Place } from "../coeur/spatial";
import {
  GROUPES,
  SONS,
  arreterSon,
  demarrerSon,
  estActif,
  estSpatialisable,
  finPrevue,
  hasarder,
  modeSpatial,
  placeActuelle,
  placerSon,
  programmerArret,
  regleModeSpatial,
  reglerVolume,
  sonsActifs,
  surSons,
  toutArreter,
  volumeDe,
  type Groupe,
  type ModeSpatial,
} from "../sons";
import { $, $$, ecrire } from "../outils";
import { annoncer } from "./annonces";

let minuterieAffichage: number | null = null;
let animation: number | null = null;

// ---------- Scène de spatialisation (vue de dessus, l'auditeur au centre, 4 m au bord) ----------

const RAYON = 132 / 280; // rayon du cercle extérieur, en part de la largeur de la scène
const DIRECTIONS = ["devant", "devant à droite", "à droite", "derrière à droite", "derrière", "derrière à gauche", "à gauche", "devant à gauche"];
const direction = (az: number) => DIRECTIONS[Math.round(az / 45) % 8];
const DETAILS: Record<ModeSpatial, string> = {
  non: "Les sons restent en stéréo, tels qu’enregistrés.",
  places: "Chaque son à la place que vous choisissez autour de vous. Au casque seulement.",
  mouvement: "Les sons tournent lentement autour de vous, chacun à son rythme. Au casque seulement.",
};

function poserPion(pion: HTMLElement, p: Place) {
  const r = (p.d / 4) * RAYON * 100;
  pion.style.left = `${50 + r * Math.sin((p.az * Math.PI) / 180)}%`;
  pion.style.top = `${50 - r * Math.cos((p.az * Math.PI) / 180)}%`;
}

function etiqueter(pion: HTMLElement, id: string, p: Place) {
  const nom = SONS.find((s) => s.id === id)!.nom;
  const ou = `${direction(p.az)}, à ${p.d.toFixed(1).replace(".", ",")} m`;
  pion.setAttribute(
    "aria-label",
    modeSpatial() === "places" ? `${nom} : ${ou}. Flèches gauche et droite pour tourner autour de vous, haut et bas pour éloigner ou rapprocher.` : `${nom} : ${ou}`,
  );
}

function majScene() {
  const mode = modeSpatial();
  ecrire($("#spatial-detail"), DETAILS[mode]);
  $$<HTMLButtonElement>("[data-spatial]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.spatial === mode)));
  const scene = $("#scene-sons");
  scene.hidden = mode === "non";
  const ids = sonsActifs().filter(estSpatialisable);
  const pions = $("#pions");
  if (pions.dataset.ids !== ids.join(",")) {
    pions.dataset.ids = ids.join(",");
    pions.replaceChildren(
      ...ids.map((id) => {
        const s = SONS.find((x) => x.id === id)!;
        const b = document.createElement("button");
        b.type = "button";
        b.className = "pion";
        b.dataset.id = id;
        b.innerHTML = `<svg class="i" aria-hidden="true"><use href="${s.icone}" /></svg>`;
        return b;
      }),
    );
  }
  $$<HTMLButtonElement>("#pions .pion").forEach((b) => {
    const p = placeActuelle(b.dataset.id!);
    poserPion(b, p);
    etiqueter(b, b.dataset.id!, p);
    b.dataset.mobile = String(mode === "mouvement");
  });
  ecrire(
    $("#scene-aide"),
    !ids.length
      ? "Lancez un son pour le voir ici (les bruits restent en stéréo)."
      : mode === "places"
        ? "Faites glisser un son autour de vous, ou utilisez les flèches du clavier. « Aléatoire » les répartit tout autour."
        : "Les sons se déplacent seuls, en douceur. « Aléatoire » leur donne de nouveaux chemins.",
  );
  $<HTMLButtonElement>("#scene-hasard").disabled = !ids.length;
  animer();
}

// En mouvement, les pions suivent les sons tant que l'écran Sons est affiché.
function animer() {
  const visible = !$("#scene-sons").hidden && !$('.vue[data-vue="sons"]').hidden && !document.hidden;
  if (!visible || modeSpatial() !== "mouvement") {
    if (animation !== null) cancelAnimationFrame(animation);
    animation = null;
    return;
  }
  if (animation !== null) return;
  const pas = () => {
    $$<HTMLElement>("#pions .pion").forEach((b) => poserPion(b, placeActuelle(b.dataset.id!)));
    animation = requestAnimationFrame(pas);
    if ($('.vue[data-vue="sons"]').hidden || document.hidden || modeSpatial() !== "mouvement") {
      cancelAnimationFrame(animation);
      animation = null;
    }
  };
  animation = requestAnimationFrame(pas);
}

function placeDepuisPointeur(e: PointerEvent): Place {
  const r = $("#scene").getBoundingClientRect();
  const echelle = (r.width * RAYON) / 4; // pixels par mètre
  const x = (e.clientX - (r.left + r.width / 2)) / echelle;
  const z = (e.clientY - (r.top + r.height / 2)) / echelle;
  const d = Math.min(4, Math.max(0.6, Math.hypot(x, z)));
  return { az: (((Math.atan2(x, -z) * 180) / Math.PI) % 360 + 360) % 360, d };
}

function initialiserScene() {
  const pions = $("#pions");
  let glisse: { id: string; pion: HTMLElement } | null = null;
  pions.addEventListener("pointerdown", (e) => {
    const pion = (e.target as Element).closest<HTMLElement>(".pion");
    if (!pion || modeSpatial() !== "places") return;
    e.preventDefault();
    pion.setPointerCapture(e.pointerId);
    glisse = { id: pion.dataset.id!, pion };
    pion.dataset.glisse = "";
  });
  pions.addEventListener("pointermove", (e) => {
    if (!glisse) return;
    const p = placeDepuisPointeur(e);
    placerSon(glisse.id, p);
    poserPion(glisse.pion, p);
  });
  const lacher = () => {
    if (!glisse) return;
    delete glisse.pion.dataset.glisse;
    etiqueter(glisse.pion, glisse.id, placeActuelle(glisse.id));
    glisse = null;
  };
  pions.addEventListener("pointerup", lacher);
  pions.addEventListener("pointercancel", lacher);
  pions.addEventListener("keydown", (e) => {
    const pion = (e.target as Element).closest<HTMLElement>(".pion");
    if (!pion || modeSpatial() !== "places") return;
    const p = placeActuelle(pion.dataset.id!);
    const touches: Record<string, Place> = {
      ArrowLeft: { az: (p.az + 345) % 360, d: p.d },
      ArrowRight: { az: (p.az + 15) % 360, d: p.d },
      ArrowUp: { az: p.az, d: Math.min(4, p.d + 0.25) },
      ArrowDown: { az: p.az, d: Math.max(0.6, p.d - 0.25) },
    };
    const n = touches[e.key];
    if (!n) return;
    e.preventDefault();
    placerSon(pion.dataset.id!, n);
    poserPion(pion, n);
    etiqueter(pion, pion.dataset.id!, n);
  });
  $$<HTMLButtonElement>("[data-spatial]").forEach((b) => b.addEventListener("click", () => regleModeSpatial(b.dataset.spatial as ModeSpatial)));
  $("#scene-hasard").addEventListener("click", hasarder);
  document.addEventListener("visibilitychange", animer);
  addEventListener("hashchange", animer);
}

function tuile(id: string, nom: string, icone: string): HTMLLIElement {
  const li = document.createElement("li");
  li.className = "son";
  li.dataset.id = id;
  li.innerHTML = `<button type="button" class="son-bouton" aria-pressed="false"><svg class="i" aria-hidden="true"><use href="${icone}" /></svg><span></span></button>
    <input type="range" class="son-volume" min="0" max="1" step="0.05" />`;
  ecrire($("span", li), nom);
  const curseur = $<HTMLInputElement>("input", li);
  curseur.value = String(volumeDe(id));
  curseur.setAttribute("aria-label", `Volume : ${nom}`);
  return li;
}

function construire() {
  $("#grille-sons").replaceChildren(
    ...(Object.keys(GROUPES) as Groupe[]).map((g) => {
      const section = document.createElement("section");
      section.className = "groupe-sons";
      section.setAttribute("aria-labelledby", `groupe-sons-${g}`);
      section.innerHTML = `<h2 class="titre-groupe" id="groupe-sons-${g}"></h2><ul class="grille-sons"></ul>`;
      ecrire($("h2", section), GROUPES[g]);
      $("ul", section).replaceChildren(...SONS.filter((s) => s.groupe === g).map((s) => tuile(s.id, s.nom, s.icone)));
      return section;
    }),
  );
  $("#credits-sons").replaceChildren(
    ...SONS.filter((s) => s.credit).map((s) => {
      const c = s.credit!;
      const li = document.createElement("li");
      li.innerHTML = `<span></span> : <a target="_blank" rel="noopener"></a>, <span></span>, <span></span>`;
      const [nom, , auteur, licence] = [...li.children] as HTMLElement[];
      ecrire(nom, s.nom);
      const lien = $<HTMLAnchorElement>("a", li);
      lien.href = c.url;
      lien.textContent = `« ${c.titre} »`;
      auteur.textContent = c.auteur;
      licence.textContent = c.licence;
      return li;
    }),
  );
}

function maj() {
  const actifs = sonsActifs();
  $$<HTMLElement>("#grille-sons .son").forEach((li) => {
    const actif = estActif(li.dataset.id!);
    $("button", li).setAttribute("aria-pressed", String(actif));
    li.dataset.actif = String(actif);
  });
  $<HTMLButtonElement>("#sons-arreter").disabled = actifs.length === 0;
  $$('.onglets a[data-vue="sons"], .onglets a[data-vue="detente"]').forEach((a) => (actifs.length ? (a.dataset.joue = "") : delete a.dataset.joue));
  const fin = finPrevue();
  if (minuterieAffichage !== null) clearTimeout(minuterieAffichage);
  minuterieAffichage = null;
  if (fin && actifs.length) {
    const reste = Math.max(0, Math.ceil((fin - Date.now()) / 60_000));
    ecrire($("#sons-minuterie"), `Arrêt dans ${reste} min`);
    minuterieAffichage = window.setTimeout(maj, 15_000);
  } else {
    ecrire($("#sons-minuterie"), actifs.length ? "Sans arrêt automatique" : "Touchez un son pour l’écouter ; plusieurs se mélangent.");
    if (!actifs.length) $$<HTMLButtonElement>("[data-sons-arret]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.sonsArret === "0")));
  }
  majScene();
}

export function initialiserSons() {
  construire();
  surSons(maj);
  $("#grille-sons").addEventListener("click", async (e) => {
    const b = (e.target as Element).closest<HTMLButtonElement>(".son-bouton");
    if (!b) return;
    preparerSon();
    const id = b.closest<HTMLElement>(".son")!.dataset.id!;
    if (estActif(id)) arreterSon(id);
    else if (!(await demarrerSon(id))) annoncer("Ce son n’a pas pu être chargé.");
  });
  $("#grille-sons").addEventListener("input", (e) => {
    const c = e.target as HTMLInputElement;
    if (c.classList.contains("son-volume")) reglerVolume(c.closest<HTMLElement>(".son")!.dataset.id!, Number(c.value));
  });
  initialiserScene();
  $("#sons-arreter").addEventListener("click", () => toutArreter());
  $$<HTMLButtonElement>("[data-sons-arret]").forEach((b) =>
    b.addEventListener("click", () => {
      const m = Number(b.dataset.sonsArret);
      programmerArret(m > 0 ? m : null);
    }),
  );
  maj();
}
