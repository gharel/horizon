// Bilan : la semaine en un coup d'œil, sans note ni reproche, et le ressenti hebdomadaire.

import { chargerJournal, chargerJours, chargerRessentis, enregistrerRessenti, type Entree, type Ressenti } from "../donnees";
import { $, cleJour, debutSemaine, duree, ecrire, JOURS, JOURS_COURTS, MOIS, semaineIso, typographie } from "../outils";
import { annoncer } from "./annonces";

let decalage = 0;

type Rappel = Extract<Entree, { issue: string }>;

function majBilan() {
  const lundi = debutSemaine(Date.now());
  lundi.setDate(lundi.getDate() - 7 * decalage);
  const debut = lundi.getTime();
  const fin = debut + 7 * 86400000;
  const journal = chargerJournal().filter((e) => e.t >= debut && e.t < fin);
  const jours = chargerJours();
  ecrire($("#bilan-titre"), decalage === 0 ? "Cette semaine" : decalage === 1 ? "La semaine passée" : `Semaine du ${lundi.getDate() === 1 ? "1er" : lundi.getDate()} ${MOIS[lundi.getMonth()]}`);
  ($("#semaine-suivante") as HTMLButtonElement).disabled = decalage === 0;

  const rappels = journal.filter((e): e is Rappel => "issue" in e);
  const de = (k: string) => rappels.filter((e) => e.k === k);
  const fait = (e: Rappel) => e.issue === "fait" || e.issue === "absence";
  const proposes = (k: string) => de(k).filter((e) => e.issue !== "reporte" && !e.manuel).length;
  const pauses = [...de("bouger"), ...de("pause")];
  const pausesFaites = pauses.filter(fait).length;
  const pausesProposees = proposes("bouger") + proposes("pause");
  $("#kpi-bouger").innerHTML = pausesProposees ? `${Math.round((100 * Math.min(pausesFaites, pausesProposees)) / pausesProposees)} %<small>${pausesFaites} sur ${pausesProposees}</small>` : `${pausesFaites}<small>aucune proposée</small>`;

  // Jours ouvrés de la semaine : ceux qui ont du temps compté.
  const joursSemaine = Array.from({ length: 7 }, (_, i) => new Date(debut + i * 86400000));
  const actifs = joursSemaine.filter((d) => (jours[cleJour(d)]?.actif ?? 0) > 0);
  const moyenne = actifs.length ? actifs.reduce((s, d) => s + (jours[cleJour(d)]?.plusLong ?? 0), 0) / actifs.length : 0;
  const lundiAvant = debut - 7 * 86400000;
  const avant = Array.from({ length: 7 }, (_, i) => jours[cleJour(lundiAvant + i * 86400000)]).filter((j) => j && j.actif > 0);
  const moyenneAvant = avant.length ? avant.reduce((s, j) => s + j!.plusLong, 0) / avant.length : 0;
  $("#kpi-plus-long").innerHTML = actifs.length ? `${duree(Math.round(moyenne / 60) * 60)}<small>${avant.length ? `${duree(Math.round(moyenneAvant / 60) * 60)} la semaine d’avant` : "première semaine"}</small>` : `—<small>pas encore de données</small>`;
  const yeux = de("yeux").filter(fait).length;
  const nbJours = Math.max(1, actifs.length);
  $("#kpi-yeux").innerHTML = `${Math.round(yeux / nbJours)}<small>sur ${Math.round(proposes("yeux") / nbJours)} proposés</small>`;

  // Histogramme : du lundi au dernier jour travaillé (au moins vendredi).
  const dernier = Math.max(4, ...joursSemaine.map((d, i) => ((jours[cleJour(d)]?.actif ?? 0) > 0 ? i : 0)));
  const colonnes = joursSemaine.slice(0, dernier + 1);
  // Une pause faite moins de 30 min après un report du même rythme est « reportée puis faite ».
  const apresReport = (e: Rappel) => rappels.some((x) => x.k === e.k && x.issue === "reporte" && x.t < e.t && e.t - x.t < 30 * 60_000);
  const parJour = colonnes.map((d) => {
    const cle = cleJour(d);
    const faites = pauses.filter((e) => cleJour(e.t) === cle && fait(e));
    return {
      d,
      faites: faites.filter((e) => !apresReport(e)).length,
      reportees: faites.filter(apresReport).length,
      passees: pauses.filter((e) => cleJour(e.t) === cle && (e.issue === "passe" || e.issue === "ignore")).length,
      plusLong: jours[cle]?.plusLong ?? 0,
    };
  });
  const max = Math.max(4, ...parJour.map((j) => j.faites + j.reportees + j.passees));
  const echelle = 150 / max;
  const aujourdhui = cleJour(Date.now());
  const hist = $("#histogramme");
  hist.style.gridTemplateColumns = `repeat(${colonnes.length}, 1fr)`;
  hist.innerHTML = parJour
    .map(
      (j) => `<div class="barre"${cleJour(j.d) === aujourdhui ? ' aria-current="date"' : ""}>
        <div class="barre-pile"><span class="b-faite" style="height:${j.faites * echelle}px"></span><span class="b-reportee" style="height:${j.reportees * echelle}px"></span><span class="b-passee" style="height:${j.passees * echelle}px"></span></div>
        <span class="barre-jour">${JOURS_COURTS[j.d.getDay()]}</span><span class="barre-assis">${j.plusLong ? duree(Math.round(j.plusLong / 60) * 60) : "—"}</span>
      </div>`,
    )
    .join("");
  hist.setAttribute(
    "aria-label",
    parJour.map((j) => `${JOURS[j.d.getDay()]} : ${j.faites + j.reportees} pauses faites dont ${j.reportees} après report, ${j.passees} passées`).join(" ; ") + ".",
  );
  $("#bilan-vide").hidden = journal.length > 0;

  // Ressenti : six dernières semaines.
  const ressentis = chargerRessentis();
  const semaines = Array.from({ length: 6 }, (_, i) => semaineIso(debut - (5 - i) * 7 * 86400000));
  const lignes: [keyof Ressenti, string][] = [
    ["yeux", "Gêne aux yeux"],
    ["nuque", "Nuque et épaules"],
    ["dos", "Bas du dos"],
  ];
  const remplies = semaines.filter((s) => ressentis[s]);
  $("#ressenti").innerHTML = remplies.length
    ? lignes
        .map(([cle, nom]) => {
          const points = semaines.map((s, i) => (ressentis[s] ? [5 + i * 22, 31 - ressentis[s][cle] * 2.6] : null)).filter((p): p is number[] => !!p);
          const premiere = ressentis[remplies[0]][cle];
          const derniere = ressentis[remplies[remplies.length - 1]][cle];
          const tendance = remplies.length < 2 ? `${derniere} sur 10` : premiere === derniere ? `Stable, ${derniere} sur 10` : `De ${premiere} à ${derniere} sur 10`;
          const dernierPoint = points[points.length - 1];
          return `<div class="ressenti-ligne"><span>${nom}</span><svg class="courbe" viewBox="0 0 120 36" role="img" aria-label="${tendance}"><polyline points="${points.map((p) => p.join(",")).join(" ")}" /><circle cx="${dernierPoint[0]}" cy="${dernierPoint[1]}" r="3.5" /></svg><span class="tendance">${tendance}</span></div>`;
        })
        .join("")
    : `<p class="discret">Notez votre ressenti une fois par semaine : la courbe montrera si les pauses aident vraiment.</p>`;

  const semaine = semaineIso(debut);
  const actuel = ressentis[semaine] ?? { yeux: 0, nuque: 0, dos: 0 };
  for (const [cle] of lignes) {
    $<HTMLInputElement>(`#c-${cle}`).value = String(actuel[cle]);
    $(`#o-${cle}`).textContent = String(actuel[cle]);
  }
  typographie($(".bilan"));
}

export function initialiserBilan() {
  $("#semaine-precedente").addEventListener("click", () => {
    decalage += 1;
    majBilan();
  });
  $("#semaine-suivante").addEventListener("click", () => {
    decalage = Math.max(0, decalage - 1);
    majBilan();
  });
  for (const cle of ["yeux", "nuque", "dos"]) {
    $(`#c-${cle}`).addEventListener("input", (e) => ($(`#o-${cle}`).textContent = (e.target as HTMLInputElement).value));
  }
  $("#ressenti-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const lundi = debutSemaine(Date.now());
    lundi.setDate(lundi.getDate() - 7 * decalage);
    const valeur = (n: string) => Number($<HTMLInputElement>(`#c-${n}`).value);
    enregistrerRessenti(semaineIso(lundi), { yeux: valeur("yeux"), nuque: valeur("nuque"), dos: valeur("dos") });
    annoncer("Ressenti enregistré pour la semaine.");
    majBilan();
  });
}

export const afficherBilan = majBilan;
