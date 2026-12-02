import { describe, expect, it } from "vitest";
import { echeances, etatInitial, lancer, repondre, tic, type Contexte, type Etat, type Regles, type Sortie } from "./planificateur";

const MIN = 60_000;
const regles = (modif: Partial<Regles> = {}): Regles => ({
  rythmes: { yeux: { tous: 20 * 60, duree: 20 }, bouger: { tous: 40 * 60, duree: 180 }, pause: { tous: 120 * 60, duree: 900 } },
  absenceCommePause: true,
  strict: false,
  ...modif,
});
const ctx = (maintenant: number, modif: Partial<Contexte> = {}): Contexte => ({ maintenant, present: true, compte: true, interruptible: true, ...modif });

/** Fait avancer le temps par tics de 15 s et renvoie l'état et toutes les sorties. */
function avancer(etat: Etat, debut: number, fin: number, r: Regles, modif: Partial<Contexte> = {}) {
  const sorties: (Sortie & { a: number })[] = [];
  let e = etat;
  for (let t = debut; t <= fin; t += 15_000) {
    const res = tic(e, ctx(t, modif), r);
    e = res.etat;
    sorties.push(...res.sorties.map((s) => ({ ...s, a: t })));
  }
  return { e, sorties };
}

describe("planificateur", () => {
  it("propose le regard au loin après 20 min de temps actif", () => {
    const { sorties } = avancer(etatInitial(), 0, 25 * MIN, regles());
    const rappels = sorties.filter((s) => s.type === "rappel");
    expect(rappels).toHaveLength(1);
    expect(rappels[0]).toMatchObject({ rythme: "yeux", a: 20 * MIN });
  });

  it("ne compte pas le temps hors horaires", () => {
    const { e, sorties } = avancer(etatInitial(), 0, 60 * MIN, regles(), { compte: false });
    expect(sorties.filter((s) => s.type === "rappel")).toHaveLength(0);
    expect(e.compteurs.yeux).toBe(0);
  });

  it("compte une absence de 4 min comme un regard au loin et une pause active, pas comme une vraie pause", () => {
    let { e } = avancer(etatInitial(), 0, 10 * MIN, regles());
    ({ e } = avancer(e, 10 * MIN + 15_000, 14 * MIN, regles(), { present: false }));
    const res = tic(e, ctx(14 * MIN + 15_000), regles());
    expect(res.etat.compteurs.yeux).toBe(0);
    expect(res.etat.compteurs.bouger).toBe(0);
    expect(res.etat.compteurs.pause).toBeGreaterThan(9 * 60);
    expect(res.sorties).toContainEqual({ type: "absence", debut: 10 * MIN + 15_000, fin: 14 * MIN + 15_000 });
  });

  it("traite un très long écart entre deux tics (veille, fenêtre fermée) comme une absence", () => {
    let { e } = avancer(etatInitial(), 0, 30 * MIN, regles());
    const res = tic(e, ctx(70 * MIN), regles());
    e = res.etat;
    expect(e.compteurs.pause).toBe(0);
    expect(res.sorties.some((s) => s.type === "absence")).toBe(true);
  });

  it("ne prend pas un écart de quelques minutes (navigateur endormi) pour une absence ni pour du temps d'écran", () => {
    const { e } = avancer(etatInitial(), 0, 15 * MIN, regles());
    const res = tic(e, ctx(25 * MIN), regles());
    expect(res.sorties.some((s) => s.type === "absence")).toBe(false);
    expect(res.etat.compteurs.yeux).toBe(e.compteurs.yeux);
    expect(res.etat.sansPause).toBe(e.sansPause);
  });

  it("ne valide jamais un rappel tout seul : une absence le laisse ouvert, seul « C'est fait » le compte", () => {
    let { e } = avancer(etatInitial(), 0, 40 * MIN, regles());
    expect(e.enCours?.rythme).toBe("bouger");
    // Quatre minutes d'absence détectée (session verrouillée) : le compteur repart, le rappel reste à valider.
    ({ e } = avancer(e, 40 * MIN + 15_000, 44 * MIN, regles(), { present: false }));
    const res = tic(e, ctx(44 * MIN + 15_000), regles());
    expect(res.sorties.some((s) => s.type === "issue")).toBe(false);
    expect(res.etat.enCours?.rythme).toBe("bouger");
    expect(res.etat.compteurs.bouger).toBe(0);
    const fait = repondre(res.etat, "fait", 44 * MIN + 20_000, regles());
    expect(fait.sorties).toContainEqual(expect.objectContaining({ type: "issue", rythme: "bouger", issue: "fait" }));
  });

  it("laisse un rappel plus long dû dans les 5 min absorber le plus court", () => {
    const r = regles({ rythmes: { yeux: { tous: 20 * 60, duree: 20 }, bouger: { tous: 23 * 60, duree: 180 }, pause: { tous: 120 * 60, duree: 900 } } });
    const { sorties } = avancer(etatInitial(), 0, 21 * MIN, r);
    expect(sorties.find((s) => s.type === "rappel")).toMatchObject({ rythme: "bouger", a: 20 * MIN });
  });

  it("une pause active faite remet aussi le regard au loin à zéro", () => {
    let e = lancer(etatInitial(), "bouger", 0);
    e.compteurs.yeux = 900;
    e = repondre(e, "fait", 1000, regles()).etat;
    expect(e.compteurs.yeux).toBe(0);
    expect(e.enCours).toBeNull();
  });

  it("laisse au moins 5 min entre deux interruptions", () => {
    let { e } = avancer(etatInitial(), 0, 20 * MIN, regles());
    expect(e.enCours?.rythme).toBe("yeux");
    e = repondre(e, "fait", 20 * MIN, regles()).etat;
    e.compteurs.bouger = 40 * 60;
    const { sorties } = avancer(e, 20 * MIN + 15_000, 26 * MIN, regles());
    expect(sorties.find((s) => s.type === "rappel")).toMatchObject({ rythme: "bouger", a: 25 * MIN });
  });

  it("reporte de 5 min, et deux fois au plus en mode strict", () => {
    const r = regles({ strict: true });
    let e = lancer(etatInitial(), "bouger", 0);
    e = repondre(e, "reporter", 0, r).etat;
    expect(e.reportJusqua.bouger).toBe(5 * MIN);
    e = repondre(lancer(e, "bouger", 1), "reporter", 1, r).etat;
    const refus = repondre(lancer(e, "bouger", 2), "reporter", 2, r);
    expect(refus.sorties).toHaveLength(0);
    expect(repondre(lancer(e, "bouger", 2), "passer", 2, r).sorties).toHaveLength(0);
  });

  it("attend la fin d'une visio déclarée, puis ne propose qu'un rappel", () => {
    const { e, sorties } = avancer(etatInitial(), 0, 50 * MIN, regles(), { interruptible: false });
    expect(sorties.filter((s) => s.type === "rappel")).toHaveLength(0);
    const res = tic(e, ctx(50 * MIN + 15_000), regles());
    expect(res.sorties).toEqual([{ type: "rappel", rythme: "bouger" }]);
  });

  it("note comme ignoré un regard au loin sans réponse après 2 min", () => {
    let { e } = avancer(etatInitial(), 0, 20 * MIN, regles());
    const { sorties } = avancer(e, 20 * MIN + 15_000, 23 * MIN, regles());
    expect(sorties.find((s) => s.type === "issue")).toMatchObject({ rythme: "yeux", issue: "ignore" });
  });

  it("annonce le prochain rappel en tenant compte de la fusion", () => {
    const e = etatInitial();
    e.compteurs = { yeux: 18 * 60, bouger: 37 * 60, pause: 10 * 60 };
    const { prochain } = echeances(e, regles(), 0);
    expect(prochain.rythme).toBe("bouger");
  });
});
