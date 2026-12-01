import { describe, expect, it } from "vitest";
import { RYTHMES, TEMPOS } from "./bols";
import { planifierNotes, type Jeu, type NoteJouable } from "./notes";

const NOTES: NoteJouable[] = [
  { id: "la", hz: 440, fichiers: ["la"] },
  { id: "do", hz: 262, fichiers: ["do"] },
  { id: "mi", hz: 330, fichiers: ["mi"] },
  { id: "sol", hz: 392, fichiers: ["sol"] },
  { id: "re", hz: 294, fichiers: ["re"] },
];
const JEU: Jeu = { phrase: [3, 6], pulsation: 0.3, silences: { "tres-calme": [10, 20], calme: [6, 12], anime: [3, 7], dense: [1.2, 3] } };
function alea(graine = 7) {
  let x = graine;
  return () => ((x = (x * 16807) % 2147483647) / 2147483647);
}
const planifier = (choix: string[], rythme: keyof typeof RYTHMES = "calme", graine = 7) =>
  planifierNotes(NOTES, new Set(choix), rythme, JEU, { prochain: 0, derniere: null }, 600, alea(graine)).evenements;

/** Découpe en phrases : un écart de plus de trois pulsations sépare deux phrases. */
function phrases<X extends { t: number }>(e: X[], pulsation = JEU.pulsation * TEMPOS.calme) {
  const p: X[][] = [[e[0]]];
  e.slice(1).forEach((x, i) => (x.t - e[i].t > 3 * pulsation + 1e-9 ? p.push([x]) : p[p.length - 1].push(x)));
  return p;
}

describe("planifierNotes", () => {
  it("ne joue que les notes choisies, sans les désaccorder", () => {
    const e = planifier(["do", "mi", "sol"]);
    expect(e.length).toBeGreaterThan(50);
    expect(new Set(e.map((x) => x.id))).toEqual(new Set(["do", "mi", "sol"]));
    expect(e.every((x) => x.hauteur === 1)).toBe(true);
    expect(planifier([])).toEqual([]);
  });

  it("fait des phrases de la bonne longueur, sur la pulsation, séparées par le silence du rythme", () => {
    for (const r of Object.keys(RYTHMES) as (keyof typeof RYTHMES)[]) {
      const e = planifier(["do", "re", "mi", "sol", "la"], r);
      const pulsation = JEU.pulsation * TEMPOS[r];
      const p = phrases(e, pulsation);
      p.slice(0, -1).forEach((ph) => {
        expect(ph.length).toBeGreaterThanOrEqual(JEU.phrase[0]);
        expect(ph.length).toBeLessThanOrEqual(JEU.phrase[1]);
        ph.slice(1).forEach((x, i) => {
          const pulsations = (x.t - ph[i].t) / pulsation;
          expect(Math.abs(pulsations - Math.round(pulsations))).toBeLessThan(1e-6);
          expect(Math.round(pulsations)).toBeGreaterThanOrEqual(1);
        });
      });
      const [min, max] = JEU.silences[r];
      p.slice(1).forEach((ph, i) => {
        const silence = ph[0].t - p[i][p[i].length - 1].t - pulsation;
        expect(silence).toBeGreaterThanOrEqual(min - 1e-9);
        expect(silence).toBeLessThanOrEqual(max + 1e-9);
      });
    }
  });

  it("va d'une note à une voisine proche (deux rangs au plus) dans une phrase", () => {
    const rang = new Map(["do", "re", "mi", "sol", "la"].map((id, i) => [id, i]));
    for (const graine of [3, 11, 42]) {
      const e = planifier(["do", "re", "mi", "sol", "la"], "dense", graine);
      for (const ph of phrases(e, JEU.pulsation * TEMPOS.dense)) ph.slice(1).forEach((x, i) => expect(Math.abs(rang.get(x.id)! - rang.get(ph[i].id)!)).toBeLessThanOrEqual(2));
    }
  });

  it("ralentit la pulsation de 20 % au rythme très calme et l'accélère de 20 % au rythme dense", () => {
    const ecartMin = (r: keyof typeof RYTHMES) => {
      const e = planifier(["do", "re", "mi", "sol", "la"], r);
      return Math.min(...e.slice(1).map((x, i) => x.t - e[i].t));
    };
    expect(ecartMin("tres-calme")).toBeCloseTo(0.3 * 1.2, 6);
    expect(ecartMin("dense")).toBeCloseTo(0.3 * 0.8, 6);
  });

  it("reprend où il s'est arrêté", () => {
    const a = planifierNotes(NOTES, new Set(["do", "mi"]), "calme", JEU, { prochain: 0, derniere: null }, 60, alea());
    expect(a.etat.prochain).toBeGreaterThanOrEqual(60);
    expect(a.etat.derniere).toBe(a.evenements[a.evenements.length - 1].id);
    const b = planifierNotes(NOTES, new Set(["do", "mi"]), "calme", JEU, a.etat, 120, alea(9));
    expect(b.evenements[0].t).toBe(a.etat.prochain);
  });
});
