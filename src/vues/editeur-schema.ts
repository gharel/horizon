// Éditeur du schéma d’une posture (spec 005), porté de l’éditeur de mannequin de Fonte sans framework : pivoter chaque
// articulation autour de celle du dessus, déplacer et tourner la personne, tourner la tête, calques, vue, équipements.
// Interface commune aux éditeurs de schémas (perso/docs/editeurs-schemas-ux.md) : barre Défaire, Refaire, vue, Défaut,
// Recadrer ; sur téléphone, dessin fixé en haut, onglets et barre d’actions en bas ; toucher mesuré en pixels d’écran.
import {
  ajouterAccessoire,
  amplitudesMesurees,
  angleDe,
  angleDuGeste,
  ARTICULATION_DU_CALQUE,
  boite,
  bornerAvecButee,
  boutDe,
  cadre,
  changerVue,
  contient,
  deboutDepuis,
  deplacerAccessoire,
  deplacerCalque,
  horsLimites,
  inverserAvant,
  majuscule,
  memeMannequin,
  nomArticulation,
  nomJointure,
  NOMS_ACCESSOIRE,
  NOMS_PARTIE,
  nouvelAccessoire,
  partieDe,
  peutRetourner,
  pivoter,
  poignees,
  pt,
  ramenerDansAmplitude,
  remplacerAccessoire,
  retirerAccessoire,
  retournerAccessoire,
  retournerTete,
  sommetDe,
  tirerPoignee,
  tournerPersonne,
  TYPES_ACCESSOIRE,
  VUES_EDITABLES,
  type Calque,
  type Jointure,
  type Mannequin,
  type Partie,
  type Pt,
  type TypeAccessoire,
  type Vue,
} from "../coeur/mannequin";
import { decalage, defaireGeste, historique, plusProche, poserEtat, refaireGeste, suiviButees, texteButee, toleranceDessin, validerGeste, versDessin, vise, type Historique } from "../coeur/editeur-schema";
import { scene } from "../coeur/schema-rendu";
import { echapper, typographie } from "../outils";

const NOM_VUE: Record<Vue, string> = { profil: "Profil", face: "Face", "trois-quarts": "Trois-quarts", dessus: "Dessus" };
const ONGLETS = [
  ["personne", "Personne"],
  ["calques", "Calques"],
  ["equipements", "Équipements"],
  ["options", "Options"],
] as const;
type Onglet = (typeof ONGLETS)[number][0];
/** Ordre des articulations, de la tête aux pieds (liste, touches [ et ]). */
const ORDRE = ["tete", "cou", "epaule", "epaule_p", "epaule_l", "coude_p", "poignet_p", "main_p", "coude_l", "poignet_l", "main_l", "hanche", "hanche_p", "hanche_l", "genou_p", "cheville_p", "pied_p", "genou_l", "cheville_l", "pied_l"];
const rang = (a: string) => {
  const i = ORDRE.indexOf(a);
  return i < 0 ? ORDRE.length : i;
};
const icone = (nom: string) => `<svg class="i" aria-hidden="true"><use href="#i-${nom}" /></svg>`;
const SVG = "http://www.w3.org/2000/svg";

interface Glisse {
  avant: Mannequin;
  /** Écart entre le doigt et le point au moment de l’appui : le point ne saute pas sous le doigt. */
  decalage: Pt;
  art: string;
  objet?: { i: number; depart: Pt; poignee: number | null };
}

export interface OptionsEditeur {
  depart: Mannequin;
  /** Schéma enregistré (retouche ou origine), pour savoir si quelque chose a changé. */
  reference: Mannequin;
  nom: string;
  retouche: boolean;
  enregistrer: (m: Mannequin) => void;
  annuler: (m: Mannequin, change: boolean) => void;
  origine: (() => void) | null;
}

/** Ouvre l’éditeur dans `hote` ; rend une fonction qui le ferme. */
export function ouvrirEditeurSchema(hote: HTMLElement, o: OptionsEditeur): () => void {
  let h: Historique<Mannequin> = historique(o.depart);
  let art = "genou_p";
  let objet: number | null = null;
  let onglet: Onglet = "personne";
  let butee: { j: Jointure; angle: number } | null = null;
  let minuterieButee = 0;
  let vb = cadre(o.depart);
  let echelle = 0.5;
  let glisse: Glisse | null = null;
  const butees = suiviButees();
  const doigt = matchMedia("(pointer: coarse)").matches;
  const m = () => h.present;
  const articulations = () => Object.keys(m().articulations).sort((a, b) => rang(a) - rang(b));

  hote.innerHTML = `<div class="editeur-schema">
    <div class="editeur-schema__barre">
      <button type="button" class="bouton bouton-secondaire bouton-compact" data-action="defaire" aria-label="Défaire" title="Défaire (Ctrl+Z)">${icone("defaire")}<span class="editeur-schema__libelle">Défaire</span></button>
      <button type="button" class="bouton bouton-secondaire bouton-compact" data-action="refaire" aria-label="Refaire" title="Refaire (Ctrl+Maj+Z)">${icone("refaire")}<span class="editeur-schema__libelle">Refaire</span></button>
      <div class="segments editeur-schema__vues" role="group" aria-label="Vue">${VUES_EDITABLES.map((v) => `<button type="button" data-vue="${v}">${NOM_VUE[v]}</button>`).join("")}</div>
      <button type="button" class="bouton bouton-secondaire bouton-compact" data-action="defaut">${icone("debout")}Défaut</button>
      <button type="button" class="bouton bouton-discret bouton-compact" data-action="recadrer">Recadrer</button>
    </div>
    <div class="editeur-schema__gauche">
      <div class="editeur-schema__dessin">
        <svg class="editeur-schema__toile" xmlns="${SVG}" tabindex="0" role="application" aria-roledescription="éditeur de schéma" aria-describedby="aide-schema"></svg>
      </div>
      <p class="editeur-schema__etat"></p>
      <p class="visuellement-cache" role="status" aria-live="polite"></p>
    </div>
    <div class="editeur-schema__droite">
      <div class="segments editeur-schema__onglets" role="tablist" aria-label="Réglages du schéma">${ONGLETS.map(([id, l]) => `<button type="button" role="tab" id="sc-onglet-${id}" aria-controls="sc-panneau-${id}" data-onglet="${id}">${l}</button>`).join("")}</div>
      <section class="editeur-schema__bloc" id="sc-panneau-personne" role="tabpanel" aria-labelledby="sc-onglet-personne">
        <h3>Personne</h3>
        <label class="editeur-schema__etiquette" for="sc-articulation">Articulation</label>
        <select id="sc-articulation" class="editeur-schema__liste"></select>
        <div class="editeur-schema__alerte" hidden></div>
        <div class="editeur-schema__actions-ligne">
          <button type="button" class="bouton bouton-secondaire bouton-compact" data-action="gauche">${icone("tourner")}Tourner de 15° à gauche</button>
          <button type="button" class="bouton bouton-secondaire bouton-compact" data-action="droite">${icone("tourner")}Tourner de 15° à droite</button>
          <button type="button" class="bouton bouton-secondaire bouton-compact" data-action="tete"></button>
        </div>
      </section>
      <section class="editeur-schema__bloc" id="sc-panneau-calques" role="tabpanel" aria-labelledby="sc-onglet-calques">
        <h3>Calques, du dessus vers le dessous</h3>
        <ol class="editeur-schema__calques"></ol>
      </section>
      <section class="editeur-schema__bloc" id="sc-panneau-equipements" role="tabpanel" aria-labelledby="sc-onglet-equipements">
        <h3>Équipements</h3>
        <div class="editeur-schema__choisi" hidden></div>
        <p class="editeur-schema__etiquette" id="sc-ajouter">Ajouter</p>
        <div class="editeur-schema__types" role="group" aria-labelledby="sc-ajouter">${TYPES_ACCESSOIRE.map((t) => `<button type="button" class="bouton bouton-secondaire bouton-compact" data-ajouter="${t}">${icone("plus")}<span class="visuellement-cache">Ajouter : </span>${NOMS_ACCESSOIRE[t]}</button>`).join("")}</div>
        <p class="discret">Touchez un équipement pour le choisir et le faire glisser ; les poignées carrées règlent sa taille ou les points de l’élastique. Sa place dans les calques dit s’il est devant ou derrière.</p>
      </section>
      <section class="editeur-schema__bloc" id="sc-panneau-options" role="tabpanel" aria-labelledby="sc-onglet-options">
        <h3>Options</h3>
        <div class="editeur-schema__actions-ligne"><button type="button" class="bouton bouton-secondaire bouton-compact" data-action="inverser">${icone("echanger")}Inverser le sens du corps</button></div>
        <p id="aide-schema" class="discret">Faites glisser une articulation : le segment tourne autour de l’articulation du dessus, qui reste fixe. Le bassin déplace la personne. « Inverser le sens du corps » met le ventre de l’autre côté quand le schéma est mal orienté.</p>
        <details class="editeur-schema__raccourcis">
          <summary>Raccourcis</summary>
          <dl>
            <dt>Flèches</dt><dd>Déplacer l’articulation ou l’équipement choisi (Maj : cinq fois plus loin)</dd>
            <dt>[ et ]</dt><dd>Articulation précédente ou suivante</dd>
            <dt>R, Maj+R</dt><dd>Tourner la personne de 15°</dd>
            <dt>Suppr</dt><dd>Retirer l’équipement choisi</dd>
            <dt>Échap</dt><dd>Ne plus choisir l’équipement</dd>
            <dt>Ctrl+Z</dt><dd>Défaire</dd>
            <dt>Ctrl+Maj+Z, Ctrl+Y</dt><dd>Refaire</dd>
          </dl>
        </details>
      </section>
      <div class="editeur-schema__pied">
        <button type="button" class="bouton bouton-primaire" data-action="enregistrer">Enregistrer</button>
        <button type="button" class="bouton bouton-secondaire" data-action="annuler">Annuler</button>
        ${o.retouche && o.origine ? `<button type="button" class="bouton bouton-discret" data-action="origine">Revenir au schéma d’origine</button>` : ""}
      </div>
    </div>
  </div>`;

  const racine = hote.firstElementChild as HTMLElement;
  const q = <T extends Element = HTMLElement>(s: string) => racine.querySelector(s) as T;
  const svg = q<SVGSVGElement>(".editeur-schema__toile");
  const etat = q(".editeur-schema__etat");
  const annonceEl = q('[role="status"]');
  const select = q<HTMLSelectElement>("#sc-articulation");
  const annoncer = (t: string) => {
    annonceEl.textContent = t;
  };
  const px = (n: number) => n / echelle;

  // ---------- Historique ----------

  const valider = (avant: Mannequin, apres: Mannequin) => {
    h = validerGeste(h, avant, apres);
    maj();
  };
  const changer = (f: (x: Mannequin) => Mannequin) => valider(m(), f(m()));
  const poser = (x: Mannequin) => {
    h = poserEtat(h, x);
    dessiner();
  };
  const choisirArt = (a: string) => {
    art = a;
    objet = null;
  };

  /** Butée : message dans la ligne d’état, halo rouge bref, annonce pour les lecteurs d’écran (une fois par jointure). */
  const signalerButee = (j: Jointure, x: Mannequin) => {
    const angle = Math.round(angleDe(x, j) ?? 0);
    butee = { j, angle };
    clearTimeout(minuterieButee);
    minuterieButee = window.setTimeout(() => {
      butee = null;
      maj();
    }, 2500);
    if (butees.signaler(j)) annoncer(texteButee(nomJointure(j), angle));
  };
  const bouger = (x: Mannequin, a: string, vers: Pt) => {
    const r = bornerAvecButee(x, pivoter(x, a, vers));
    if (r.butee) signalerButee(r.butee, r.m);
    return r.m;
  };

  // ---------- Dessin ----------

  function dessiner() {
    const x = m();
    svg.setAttribute("viewBox", vb.join(" "));
    const sel = objet !== null ? x.objets[objet] : undefined;
    const rPoint = (a: string) => Math.max(a === "hanche" ? 11 : 8, px(doigt ? 6 : 4) * (a === "hanche" ? 1.3 : 1));
    const cote = Math.max(24, px(doigt ? 16 : 12));
    let s = scene(x, vb);
    s += articulations()
      .map((a) => {
        const p = pt(x.articulations, a);
        return `<circle data-art="${a}" cx="${p[0]}" cy="${p[1]}" r="${rPoint(a)}" class="editeur-schema__point" style="stroke-width:${px(1.5)}"/>`;
      })
      .join("");
    s += horsLimites(x)
      .map(({ j }) => {
        const p = pt(x.articulations, sommetDe(j));
        return `<circle cx="${p[0]}" cy="${p[1]}" r="${Math.max(22, px(12))}" class="editeur-schema__hors"/>`;
      })
      .join("");
    const choisi = x.articulations[art];
    if (!sel && choisi) s += `<circle cx="${choisi[0]}" cy="${choisi[1]}" r="${Math.max(17, rPoint(art) + px(5))}" class="editeur-schema__choix"/>`;
    if (butee) {
      const p = pt(x.articulations, sommetDe(butee.j));
      s += `<circle cx="${p[0]}" cy="${p[1]}" r="${Math.max(26, px(16))}" class="editeur-schema__butee"/>`;
    }
    if (sel) {
      const [x0, y0, x1, y1] = boite(sel);
      s += `<g class="editeur-schema__objet"><rect x="${x0 - 6}" y="${y0 - 6}" width="${x1 - x0 + 12}" height="${y1 - y0 + 12}" rx="8"/>${poignees(sel)
        .map((p) => `<rect x="${p[0] - cote / 2}" y="${p[1] - cote / 2}" width="${cote}" height="${cote}" rx="4" class="editeur-schema__poignee"/>`)
        .join("")}</g>`;
    }
    svg.innerHTML = s;
    svg.setAttribute("aria-label", `Schéma de ${o.nom}, ${sel ? NOMS_ACCESSOIRE[sel[0]] : nomArticulation(art, x.vue)} choisi`);
    const geste = angleDuGeste(x, art);
    const texte = butee
      ? `<span class="editeur-schema__etat-butee">${icone("alerte")}Amplitude atteinte : ${nomJointure(butee.j)} (${butee.angle}°)</span>`
      : `<span>${sel ? `${NOMS_ACCESSOIRE[sel[0]]} choisi` : `${nomArticulation(art, x.vue)}${geste ? ` · ${geste.nom} ${geste.angle}°` : ""}`}</span>`;
    etat.innerHTML = texte + (amplitudesMesurees(x) ? "" : `<span class="discret"> · Amplitudes non mesurées dans cette vue</span>`);
  }

  // ---------- Panneaux ----------

  const nomCalque = (c: Calque) => (c.startsWith("o:") ? NOMS_ACCESSOIRE[m().objets[Number(c.slice(2))]?.[0] ?? "tapis"] : NOMS_PARTIE[c as Partie]);

  function maj() {
    const x = m();
    const focus = document.activeElement instanceof HTMLElement && racine.contains(document.activeElement) ? (document.activeElement.dataset.cle ?? null) : null;
    q<HTMLButtonElement>('[data-action="defaire"]').disabled = !h.passe.length;
    q<HTMLButtonElement>('[data-action="refaire"]').disabled = !h.futur.length;
    racine.querySelectorAll<HTMLButtonElement>("[data-vue]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.vue === x.vue)));
    racine.querySelectorAll<HTMLButtonElement>("[data-onglet]").forEach((b) => {
      const actif = b.dataset.onglet === onglet;
      b.setAttribute("aria-selected", String(actif));
      b.setAttribute("aria-pressed", String(actif));
      b.tabIndex = actif ? 0 : -1;
    });
    racine.querySelectorAll<HTMLElement>(".editeur-schema__bloc").forEach((s) => s.classList.toggle("est-ouvert", s.id === `sc-panneau-${onglet}`));
    select.innerHTML = articulations()
      .map((a) => `<option value="${a}"${a === art ? " selected" : ""}>${echapper(nomArticulation(a, x.vue))}</option>`)
      .join("");
    const tete = q<HTMLButtonElement>('[data-action="tete"]');
    tete.hidden = x.vue === "dessus";
    if (x.vue === "face") tete.textContent = x.tourne === 1 ? "Tourner la tête vers la gauche de l’image" : x.tourne === -1 ? "Remettre la tête de face" : "Tourner la tête vers la droite de l’image";
    else tete.textContent = x.regard ? "Tourner la tête vers l’avant" : "Tourner la tête vers l’arrière";

    const hors = horsLimites(x);
    const alerte = q(".editeur-schema__alerte");
    alerte.hidden = !hors.length;
    alerte.innerHTML = hors.length
      ? `${icone("alerte")}<div><p>Au-delà de l’amplitude, touchez pour choisir :</p><ul>${hors
          .map((y) => `<li><button type="button" class="bouton bouton-discret bouton-compact" data-cle="hors-${y.j}" data-choisir="${boutDe(y.j)}">${majuscule(nomJointure(y.j))} (${y.angle}°)</button></li>`)
          .join("")}</ul><button type="button" class="bouton bouton-secondaire bouton-compact" data-action="ramener">Ramener dans l’amplitude</button></div>`
      : "";

    q(".editeur-schema__calques").innerHTML = [...x.ordre.keys()]
      .reverse()
      .map((i) => {
        const c = x.ordre[i] ?? "buste";
        const ob = c.startsWith("o:") ? Number(c.slice(2)) : null;
        const actif = ob !== null ? objet === ob : objet === null && partieDe(art) === c;
        const n = echapper(nomCalque(c));
        return `<li class="${actif ? "actif" : ""}">
          <button type="button" class="editeur-schema__nom" data-cle="nom-${c}" data-calque="${c}" aria-pressed="${actif}">${n}</button>
          <button type="button" class="bouton bouton-discret bouton-icone" data-cle="monter-${c}" data-monter="${i}" aria-label="Monter : ${n}"${i === x.ordre.length - 1 ? " disabled" : ""}>${icone("haut")}</button>
          <button type="button" class="bouton bouton-discret bouton-icone" data-cle="descendre-${c}" data-descendre="${i}" aria-label="Descendre : ${n}"${i === 0 ? " disabled" : ""}>${icone("bas")}</button>
          ${ob !== null ? `<button type="button" class="bouton bouton-discret bouton-icone" data-cle="retirer-${c}" data-retirer="${ob}" aria-label="Retirer : ${n}">${icone("poubelle")}</button>` : ""}
        </li>`;
      })
      .join("");

    const sel = objet !== null ? x.objets[objet] : undefined;
    const choisiEl = q(".editeur-schema__choisi");
    choisiEl.hidden = !sel;
    choisiEl.innerHTML = sel
      ? `<p><strong>${NOMS_ACCESSOIRE[sel[0]]}</strong> choisi</p><div class="editeur-schema__actions-ligne">${
          peutRetourner(sel) ? `<button type="button" class="bouton bouton-secondaire bouton-compact" data-action="retourner">${icone("echanger")}Retourner</button>` : ""
        }<button type="button" class="bouton bouton-secondaire bouton-compact" data-retirer="${objet}">${icone("poubelle")}Retirer : ${NOMS_ACCESSOIRE[sel[0]]}</button></div>`
      : "";

    const change = !memeMannequin(x, o.reference);
    q<HTMLButtonElement>('[data-action="enregistrer"]').disabled = !change;
    dessiner();
    typographie(racine);
    if (focus) racine.querySelector<HTMLElement>(`[data-cle="${focus}"]:not(:disabled)`)?.focus();
  }

  // ---------- Pointeur ----------

  svg.addEventListener("pointerdown", (ev) => {
    const ici = versDessin(svg, ev.clientX, ev.clientY);
    if (!ici) return;
    svg.focus({ preventScroll: true });
    butees.oublier();
    const tol = toleranceDessin(svg);
    const x = m();
    const saisir = (g: Glisse) => {
      glisse = g;
      svg.setPointerCapture(ev.pointerId);
      ev.preventDefault();
    };
    // L’équipement choisi d’abord : une de ses poignées, sinon l’équipement lui-même.
    const sel = objet !== null ? x.objets[objet] : undefined;
    if (sel && objet !== null) {
      const p = plusProche(poignees(sel).map((y, k) => [k, y] as const), ici, tol);
      if (p) return saisir({ avant: x, decalage: decalage(p.point, ici), art, objet: { i: objet, depart: ici, poignee: p.cle } });
      if (contient(sel, ici, 0)) return saisir({ avant: x, decalage: [0, 0], art, objet: { i: objet, depart: ici, poignee: null } });
    }
    // L’articulation la plus proche, dans les 22 px (à égalité, la première de la liste).
    const mieux = plusProche(articulations().map((a) => [a, pt(x.articulations, a)] as const), ici, tol);
    if (mieux) {
      choisirArt(mieux.cle);
      saisir({ avant: x, decalage: decalage(mieux.point, ici), art: mieux.cle });
      maj();
      return;
    }
    // Sinon l’équipement du dessus sous le doigt.
    let i = -1;
    for (const k of x.ordre) {
      const ob = k.startsWith("o:") ? x.objets[Number(k.slice(2))] : undefined;
      if (ob && contient(ob, ici)) i = Number(k.slice(2));
    }
    objet = i >= 0 ? i : null;
    if (i >= 0) saisir({ avant: x, decalage: [0, 0], art, objet: { i, depart: ici, poignee: null } });
    maj();
  });
  svg.addEventListener("pointermove", (ev) => {
    const g = glisse;
    const ici = versDessin(svg, ev.clientX, ev.clientY);
    if (!g || !ici) return;
    const vers = vise(ici, g.decalage);
    if (g.objet) {
      const { i, depart: d0, poignee } = g.objet;
      const o0 = g.avant.objets[i];
      if (!o0) return;
      const ob = poignee !== null ? tirerPoignee(o0, poignee, vers) : deplacerAccessoire(o0, ici[0] - d0[0], ici[1] - d0[1]);
      poser(remplacerAccessoire(m(), i, ob));
      return;
    }
    poser(bouger(m(), g.art, vers));
  });
  const lacher = () => {
    const g = glisse;
    glisse = null;
    butees.oublier();
    if (g && g.avant !== m()) valider(g.avant, m());
  };
  svg.addEventListener("pointerup", lacher);
  svg.addEventListener("pointercancel", lacher);

  // ---------- Clavier ----------

  const retirer = (i: number) => {
    changer((x) => retirerAccessoire(x, i));
    objet = null;
    maj();
  };
  const tourner = (d: number) => changer((x) => tournerPersonne(x, d));
  const defaire = () => {
    h = defaireGeste(h);
    maj();
  };
  const refaire = () => {
    h = refaireGeste(h);
    maj();
  };

  racine.addEventListener("keydown", (ev) => {
    if (!(ev.ctrlKey || ev.metaKey)) return;
    const k = ev.key.toLowerCase();
    if (k === "z") {
      ev.preventDefault();
      if (ev.shiftKey) refaire();
      else defaire();
    } else if (k === "y") {
      ev.preventDefault();
      refaire();
    }
  });
  svg.addEventListener("keydown", (ev) => {
    if (ev.ctrlKey || ev.metaKey) return;
    const k = ev.key.toLowerCase();
    const x = m();
    if (k === "r" && !ev.altKey) {
      ev.preventDefault();
      tourner(ev.shiftKey ? -15 : 15);
      return;
    }
    if (objet !== null && (ev.key === "Delete" || ev.key === "Backspace")) {
      ev.preventDefault();
      retirer(objet);
      return;
    }
    if (ev.key === "Escape") {
      if (objet !== null) {
        ev.preventDefault();
        objet = null;
        maj();
      }
      return;
    }
    if (ev.key === "[" || ev.key === "]") {
      ev.preventDefault();
      const l = articulations();
      const i = l.indexOf(art);
      const suivante = l[(i + (ev.key === "]" ? 1 : -1) + l.length) % l.length] ?? art;
      choisirArt(suivante);
      annoncer(nomArticulation(suivante, x.vue));
      maj();
      return;
    }
    // Flèches : 1 % du cadre, 5 % avec Maj.
    const n = vb[2] * (ev.shiftKey ? 0.05 : 0.01);
    const dep: Record<string, Pt> = { ArrowLeft: [-n, 0], ArrowRight: [n, 0], ArrowUp: [0, -n], ArrowDown: [0, n] };
    const v = dep[ev.key];
    if (!v) return;
    ev.preventDefault();
    const o0 = objet !== null ? x.objets[objet] : undefined;
    if (objet !== null && o0) {
      const i = objet;
      changer((y) => remplacerAccessoire(y, i, deplacerAccessoire(o0, v[0], v[1])));
      return;
    }
    butees.oublier();
    const p = pt(x.articulations, art);
    const r = bornerAvecButee(x, pivoter(x, art, [p[0] + v[0], p[1] + v[1]]));
    valider(x, r.m);
    if (r.butee) signalerButee(r.butee, r.m);
    else {
      const g = angleDuGeste(r.m, art);
      annoncer(`${nomArticulation(art, r.m.vue)}${g ? ` · ${g.nom} ${g.angle}°` : ""}`);
    }
  });

  // ---------- Boutons ----------

  select.addEventListener("change", () => {
    choisirArt(select.value);
    maj();
  });
  racine.addEventListener("click", (ev) => {
    const b = (ev.target as Element).closest<HTMLElement>("button");
    if (!b || !racine.contains(b)) return;
    const d = b.dataset;
    const x = m();
    if (d.vue) {
      const apres = changerVue(x, d.vue as Vue);
      objet = null;
      vb = cadre(apres);
      valider(x, apres);
    } else if (d.onglet) {
      onglet = d.onglet as Onglet;
      maj();
    } else if (d.choisir) {
      choisirArt(d.choisir);
      maj();
    } else if (d.calque) {
      const c = d.calque as Calque;
      if (c.startsWith("o:")) objet = Number(c.slice(2));
      else choisirArt(ARTICULATION_DU_CALQUE[c as Partie]);
      maj();
    } else if (d.monter !== undefined) {
      const i = Number(d.monter);
      changer((y) => ({ ...y, ordre: deplacerCalque(y.ordre, i, 1) }));
    } else if (d.descendre !== undefined) {
      const i = Number(d.descendre);
      changer((y) => ({ ...y, ordre: deplacerCalque(y.ordre, i, -1) }));
    } else if (d.retirer !== undefined) retirer(Number(d.retirer));
    else if (d.ajouter) {
      const t = d.ajouter as TypeAccessoire;
      const apres = ajouterAccessoire(x, nouvelAccessoire(t));
      objet = apres.objets.length - 1;
      valider(x, apres);
      annoncer(`${NOMS_ACCESSOIRE[t]} ajouté et choisi.`);
    } else
      switch (d.action) {
        case "defaire":
          return defaire();
        case "refaire":
          return refaire();
        case "defaut": {
          const apres = deboutDepuis(x);
          objet = null;
          vb = cadre(apres);
          return valider(x, apres);
        }
        case "recadrer":
          vb = cadre(x);
          return dessiner();
        case "gauche":
          return tourner(-15);
        case "droite":
          return tourner(15);
        case "tete":
          return changer(retournerTete);
        case "inverser":
          return changer(inverserAvant);
        case "ramener":
          return changer(ramenerDansAmplitude);
        case "retourner": {
          const i = objet;
          const sel = i !== null ? x.objets[i] : undefined;
          if (i !== null && sel) changer((y) => remplacerAccessoire(y, i, retournerAccessoire(sel)));
          return;
        }
        case "enregistrer":
          return o.enregistrer(x);
        case "annuler":
          return o.annuler(x, !memeMannequin(x, o.reference));
        case "origine":
          return o.origine?.();
      }
  });
  // Onglets au clavier : flèches gauche et droite.
  q(".editeur-schema__onglets").addEventListener("keydown", (ev) => {
    const s = ev.key === "ArrowRight" ? 1 : ev.key === "ArrowLeft" ? -1 : 0;
    if (!s) return;
    ev.preventDefault();
    const i = ONGLETS.findIndex((x) => x[0] === onglet);
    onglet = ONGLETS[(i + s + ONGLETS.length) % ONGLETS.length][0];
    maj();
    q<HTMLButtonElement>(`#sc-onglet-${onglet}`).focus();
  });

  // Taille du dessin à l’écran : points et poignées gardent une taille lisible au doigt.
  const ro = new ResizeObserver(() => {
    const w = svg.getBoundingClientRect().width;
    if (w > 0) {
      echelle = w / vb[2];
      if (!glisse) dessiner();
    }
  });
  ro.observe(svg);

  maj();
  const reduit = matchMedia("(prefers-reduced-motion: reduce)").matches;
  racine.scrollIntoView({ block: "start", behavior: reduit ? "auto" : "smooth" });
  svg.focus({ preventScroll: true });

  return () => {
    ro.disconnect();
    clearTimeout(minuterieButee);
    hote.innerHTML = "";
  };
}
