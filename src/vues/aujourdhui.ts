// Aujourd'hui : prochain rappel, rythmes, frise de la journée, chiffres et programmes du jour.

import { RYTHMES, type Rythme } from "../coeur/planificateur";
import { dureeSeance, image, pauseGuidee, posture, seances } from "../contenus";
import { chargerJournal, chargerJours, prochaineReprise, type Entree } from "../donnees";
import { ICONES, NOMS, reglages } from "../etat-app";
import { demanderNotifications, ecouter, etatNotifications, infos, mettreEnSourdine, pauseMaintenant, reprendre } from "../moteur";
import { $, $$, cleJour, dateLongue, debutSemaine, duree, ecrire, echapper, heure, JOURS, minutesDe, typographie } from "../outils";
import { preparerSon, surIOS } from "../son";

const PROCHAIN = { yeux: "Regard au loin", bouger: "Pause active", pause: "Vraie pause" } as const;

function entreesDuJour(journal: Entree[], t: number) {
  const debut = new Date(t);
  debut.setHours(0, 0, 0, 0);
  return journal.filter((e) => e.t >= debut.getTime());
}

function dessinerFrise(journal: Entree[], t: number, rythmes: Record<Rythme, { reste: number }>) {
  const jour = new Date(t);
  jour.setHours(0, 0, 0, 0);
  const debut = jour.getTime() + minutesDe(reglages.horaires.debut) * 60_000;
  const fin = jour.getTime() + minutesDe(reglages.horaires.fin) * 60_000;
  const etendue = Math.max(1, fin - debut);
  const pos = (x: number) => Math.min(100, Math.max(0, ((x - debut) / etendue) * 100));
  const morceaux: string[] = [];
  let faits = 0;
  let passes = 0;
  for (const e of journal) {
    if (e.k === "absence") {
      const g = pos(e.t);
      morceaux.push(`<span class="f-absence" style="left:${g}%;width:${Math.max(0.4, pos(e.fin) - g)}%"></span>`);
    } else if (e.k === "yeux" || e.k === "bouger" || e.k === "pause") {
      if (e.issue === "reporte") continue;
      const fait = e.issue === "fait" || e.issue === "absence";
      fait ? faits++ : passes++;
      const largeur = e.k === "yeux" ? "" : `width:${Math.max(0.6, (reglages.rythmes[e.k].duree * 1000 * 100) / etendue)}%;`;
      morceaux.push(`<span class="${fait ? `f-${e.k}` : "f-passe"}" style="left:${pos(e.t)}%;${largeur}"></span>`);
    }
  }
  if (t >= debut && t <= fin) {
    morceaux.push(`<span class="f-maintenant" style="left:${pos(t)}%"></span>`);
    for (const r of RYTHMES) {
      const a = t + rythmes[r].reste * 1000;
      if (a <= fin) morceaux.push(`<span class="f-${r} f-prevu" style="left:${pos(a)}%;${r === "yeux" ? "" : "width:1%;"}"></span>`);
    }
  }
  $("#frise").innerHTML = morceaux.join("");
  $("#frise").setAttribute("aria-label", `Frise de la journée, de ${heure(debut)} à ${heure(fin)} : ${faits} rappels faits, ${passes} passés.`);
  const heures: string[] = [];
  for (let h = Math.ceil(minutesDe(reglages.horaires.debut) / 60); h * 60 <= minutesDe(reglages.horaires.fin); h += 2) {
    heures.push(`<span style="left:${pos(jour.getTime() + h * 3600_000)}%">${h} h</span>`);
  }
  $("#frise-heures").innerHTML = heures.join("");
}

function compterRythme(journal: Entree[], r: Rythme) {
  const propres = journal.filter((e) => e.k === r && "issue" in e && e.issue !== "reporte") as Extract<Entree, { issue: string }>[];
  const faits = propres.filter((e) => e.issue === "fait" || e.issue === "absence").length;
  return { faits, proposes: propres.filter((e) => !e.manuel).length };
}

function aFaire(journal: Entree[], t: number) {
  const liste = seances(reglages.equipement.elastique);
  const semaine = debutSemaine(t).getTime();
  const seancesFaites = (programme: string, depuis: number) => journal.filter((e) => e.k === "seance" && e.programme === programme && e.t >= depuis).length;
  const items: string[] = [];
  const aujourdHui = entreesDuJour(journal, t);
  const ligne = (id: string, nom: string, detail: string, fait: boolean) => {
    const s = liste.find((x) => x.id === id)!;
    const p = posture(s.postures[0]);
    return `<li><img class="silhouette" src="${image(p)}" width="480" height="480" alt="" /><span><strong>${echapper(nom)}</strong><small>${echapper(detail)}</small></span>${
      fait ? `<span class="fait">Fait</span>` : `<a class="bouton bouton-secondaire bouton-compact" href="#seance/${id}">Commencer</a>`
    }</li>`;
  };
  if (reglages.programmes.nuque) {
    const s = liste.find((x) => x.id === "nuque-epaules")!;
    const semaineFaite = seancesFaites("nuque", semaine);
    items.push(ligne("nuque-epaules", `Nuque et épaules · ${duree(dureeSeance(s))}`, `${Math.min(semaineFaite, 5)} sur 5 cette semaine${reglages.equipement.elastique ? ", à l’élastique" : ", sans matériel"}`, aujourdHui.some((e) => e.k === "seance" && e.programme === "nuque")));
  }
  if (reglages.programmes.dosTronc) {
    const s = liste.find((x) => x.id === "dos-tronc")!;
    const n = seancesFaites("dosTronc", semaine);
    items.push(ligne("dos-tronc", `Dos et tronc · ${duree(dureeSeance(s))}`, `${Math.min(n, 2)} sur 2 cette semaine`, n >= 2));
  }
  // Toujours proposée, autant de fois qu'on veut : respirer, s'étirer, regarder au loin. Faite, l'heure s'affiche.
  const pg = pauseGuidee(t);
  const derniere = aujourdHui.filter((e) => e.k === "seance" && e.id === "pause-guidee").pop();
  items.unshift(
    `<li><img class="silhouette" src="${image(posture("respiration"))}" width="480" height="480" alt="" /><span><strong>${echapper(`${pg.nom} · ${duree(dureeSeance(pg))}`)}</strong><small>${echapper(derniere ? `Faite à ${heure(derniere.t)}, comptée comme une pause active.` : "Respirer, deux étirements, regarder au loin.")}</small></span>${
      derniere ? `<a class="bouton bouton-secondaire bouton-compact" href="#seance/pause-guidee">Refaire</a>` : `<a class="bouton bouton-primaire bouton-compact" href="#seance/pause-guidee">Commencer</a>`
    }</li>`,
  );
  const dosNuque = liste.find((x) => x.id === "dos-nuque")!;
  items.push(ligne("dos-nuque", `Séance du jour · ${duree(dureeSeance(dosNuque))}`, dosNuque.description, aujourdHui.some((e) => e.k === "seance" && e.id === "dos-nuque")));
  $("#a-faire").innerHTML = items.join("");
  typographie($("#a-faire"));
}

function majBandeaux(i: ReturnType<typeof infos>) {
  const s = i.sourdine;
  $("#bandeau-sourdine").hidden = s?.motif !== "sourdine";
  $("#bandeau-visio").hidden = s?.motif !== "visio";
  if (s?.motif === "sourdine") {
    const demain = new Date(s.jusqua).getDate() !== new Date(i.t).getDate();
    ecrire($("#texte-sourdine"), demain ? "En sourdine jusqu’à demain." : `En sourdine jusqu’à ${heure(s.jusqua)}.`);
  }
  if (s?.motif === "visio") ecrire($("#texte-visio"), `En visio : les rappels attendent la fin, au plus tard ${heure(s.jusqua)}.`);
  let info = "";
  if (!s && i.moment === "hors") {
    const reprise = prochaineReprise(i.t, reglages);
    info = reprise
      ? `Hors de vos horaires : Horizon ne compte rien. Reprise ${cleJour(reprise) === cleJour(i.t) ? "aujourd’hui" : JOURS[reprise.getDay()]} à ${heure(reprise)}.`
      : "Aucun jour de travail choisi : Horizon ne compte rien. Voyez Réglages, Horaires.";
  } else if (!s && i.moment === "dejeuner") {
    const fin = new Date(i.t);
    const m = minutesDe(reglages.horaires.dejeunerFin);
    fin.setHours(Math.floor(m / 60), m % 60, 0, 0);
    info = `Pause déjeuner jusqu’à ${heure(fin)} : rien n’est compté.`;
  } else if (!i.present) info = "Absence en cours : elle compte comme une pause.";
  $("#bandeau-info").hidden = !info;
  if (info) ecrire($("#texte-info"), info);

  // Pourquoi aucune notification n'arrivera : téléphone endormi, ou notifications non autorisées.
  const n = etatNotifications();
  const mobile = surIOS() || /Android/i.test(navigator.userAgent);
  const notifs = mobile
    ? "Sur téléphone, Horizon ne rappelle rien quand il n’est pas à l’écran : le système l’endort. Pour les rappels, gardez-le ouvert sur l’ordinateur."
    : n === "default"
      ? "Notifications non autorisées : Horizon ne vous prévient que si sa fenêtre est devant."
      : n === "denied"
        ? "Notifications bloquées : autorisez-les dans les paramètres du site (icône à gauche de l’adresse), sinon Horizon ne prévient que si sa fenêtre est devant."
        : n === "indisponible"
          ? "Ce navigateur ne propose pas les notifications : Horizon ne prévient que si sa fenêtre est devant."
          : "";
  $("#bandeau-notifs").hidden = !notifs;
  if (notifs) ecrire($("#texte-notifs"), notifs);
  $("#autoriser-notifs").hidden = mobile || n !== "default";
}

export function majAujourdhui() {
  const i = infos();
  ecrire($("#date-du-jour"), dateLongue(i.t).replace(/^./, (c) => c.toUpperCase()));
  majBandeaux(i);

  const p = i.prochain;
  const enPause = i.sourdine?.motif === "sourdine" || i.moment !== "travail";
  $("#anneau-prochain").style.setProperty("--p", String(p.part));
  $("#icone-prochain").setAttribute("href", ICONES[p.rythme]);
  $("#anneau-prochain").closest(".anneau")!.setAttribute("data-r", p.rythme);
  ecrire(
    $("#prochain-titre"),
    i.etat.enCours
      ? `${NOMS[i.etat.enCours.rythme]} en cours`
      : enPause
        ? "Aucun rappel pour l’instant"
        : p.reste <= 0
          ? `${PROCHAIN[p.rythme]} dès que possible`
          : `${PROCHAIN[p.rythme]} dans ${duree(Math.max(60, p.reste))}`,
  );
  ecrire($("#sans-pause"), i.etat.sansPause < 60 ? "Sans pause depuis moins d’une minute" : `Sans pause depuis ${duree(Math.floor(i.etat.sansPause / 60) * 60)}`);

  const reprise = i.moment === "hors" && !i.sourdine ? prochaineReprise(i.t, reglages) : null;
  const motif = i.sourdine?.motif === "sourdine" ? "en sourdine" : i.sourdine?.motif === "visio" ? "en visio" : i.moment === "dejeuner" ? "déjeuner" : reprise ? `reprend ${cleJour(reprise) === cleJour(i.t) ? "" : `${JOURS[reprise.getDay()]} `}à ${heure(reprise)}` : "hors horaires";
  for (const r of RYTHMES) {
    const li = $(`.rythme[data-r="${r}"]`);
    const reglage = reglages.rythmes[r];
    ecrire($(".rythme-detail", li), `toutes les ${duree(reglage.tous)} · ${duree(reglage.duree)}`);
    ecrire($(".rythme-dans", li), enPause ? motif : duree(Math.max(60, i.rythmes[r].reste)));
    $(".jauge span", li).style.setProperty("--p", String(i.rythmes[r].part));
  }

  const journal = chargerJournal();
  const jour = entreesDuJour(journal, i.t);
  dessinerFrise(jour, i.t, i.rythmes);
  $("#frise-vide").hidden = jour.length > 0 || i.moment === "travail";
  const yeux = compterRythme(jour, "yeux");
  const bouger = compterRythme(jour, "bouger");
  // Rien de proposé encore : un tiret plutôt que « 0 sur 0 ».
  const chiffre = (c: { faits: number; proposes: number }, nom: string) => (c.proposes || c.faits ? `${c.faits} <small>sur ${c.proposes}</small>` : `— <small>${nom}</small>`);
  $("#chiffre-yeux").innerHTML = chiffre(yeux, "aucun proposé");
  $("#chiffre-bouger").innerHTML = chiffre(bouger, "aucune proposée");
  const plusLong = Math.max(chargerJours()[cleJour(i.t)]?.plusLong ?? 0, i.etat.sansPause);
  ecrire($("#chiffre-plus-long"), plusLong < 60 && !jour.length ? "—" : plusLong < 3600 ? `${Math.floor(plusLong / 60)} min` : duree(Math.floor(plusLong / 60) * 60));
  typographie($(".chiffres"));
  aFaire(journal, i.t);
}

export function initialiserAujourdhui() {
  ecouter((e) => {
    if (e.type === "maj" && !$('.vue[data-vue="aujourdhui"]').hidden) majAujourdhui();
  });
  $("#autoriser-notifs").addEventListener("click", () => void demanderNotifications().then(majAujourdhui));
  $("#pause-maintenant").addEventListener("click", () => {
    preparerSon();
    pauseMaintenant("bouger");
  });
  $("#en-visio").addEventListener("click", () => mettreEnSourdine(Date.now() + 3600_000, "visio"));
  $("#fin-visio").addEventListener("click", reprendre);
  $("#reprendre").addEventListener("click", reprendre);
  $$<HTMLButtonElement>("[data-sourdine]").forEach((b) =>
    b.addEventListener("click", () => {
      const v = b.dataset.sourdine!;
      let jusqua = Date.now() + Number(v) * 60_000;
      if (v === "demain") {
        const d = new Date();
        d.setDate(d.getDate() + 1);
        d.setHours(0, 0, 0, 0);
        jusqua = d.getTime();
      }
      ($("#menu-sourdine") as HTMLDetailsElement).open = false;
      mettreEnSourdine(jusqua, "sourdine");
    }),
  );
  document.addEventListener("click", (e) => {
    const menu = $("#menu-sourdine") as HTMLDetailsElement;
    if (menu.open && !menu.contains(e.target as Node)) menu.open = false;
  });
}
