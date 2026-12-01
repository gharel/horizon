import { describe, expect, it } from "vitest";
import { ENCHAINEMENT, planifierBols, RYTHMES, type BolJouable } from "./bols";

const BOLS: BolJouable[] = [
  { id: "g", registre: "grave", sorte: "frappe", fichiers: ["g1"] },
  { id: "m", registre: "medium", sorte: "frappe", fichiers: ["m1"] },
  { id: "a", registre: "aigu", sorte: "frappe", fichiers: ["a1", "a2", "a3"] },
  { id: "f1", registre: "medium", sorte: "frotte", fichiers: ["f1"] },
  { id: "f2", registre: "grave", sorte: "frotte", fichiers: ["f2"] },
];
const duree = (f: string) => (f.startsWith("f") ? 28 : 15);
function alea(graine = 3) {
  let x = graine;
  return () => ((x = (x * 16807) % 2147483647) / 2147483647);
}
const planifier = (choix: string[], rythme: keyof typeof RYTHMES = "calme") =>
  planifierBols(BOLS, new Set(choix), rythme, { prochain: 0, finFrotte: 0 }, 1200, duree, alea()).evenements;

describe("rythmes", () => {
  it("vont du plus espacé au plus serré, chacun nettement distinct du suivant", () => {
    const moyennes = Object.values(RYTHMES).map(([a, b]) => (a + b) / 2);
    moyennes.slice(1).forEach((m, i) => expect(moyennes[i] / m).toBeGreaterThan(1.4));
    expect(Object.keys(RYTHMES)).toHaveLength(4);
  });
});

describe("planifierBols", () => {
  it("ne joue que les bols choisis", () => {
    const e = planifier(["g", "f1"]);
    expect(e.length).toBeGreaterThan(20);
    expect(new Set(e.map((x) => x.id))).toEqual(new Set(["g", "f1"]));
    expect(planifier([])).toEqual([]);
  });

  it("respecte l'écart du rythme entre deux frappes principales", () => {
    for (const r of Object.keys(RYTHMES) as (keyof typeof RYTHMES)[]) {
      const t = planifier(["g", "m", "a"], r)
        .filter((x) => x.volume >= 0.7)
        .map((x) => x.t);
      const [min, max] = RYTHMES[r];
      t.slice(1).forEach((v, i) => {
        expect(v - t[i]).toBeGreaterThanOrEqual(min - 1e-9);
        expect(v - t[i]).toBeLessThanOrEqual(max + 1e-9);
      });
    }
  });

  it("ne superpose jamais deux bols frottés (au-delà d'un court fondu enchaîné)", () => {
    for (const choix of [["g", "m", "f1", "f2"], ["f1", "f2"]]) {
      const f = planifier(choix).filter((x) => x.id.startsWith("f"));
      expect(f.length).toBeGreaterThan(5);
      f.slice(1).forEach((x, i) => expect(x.t).toBeGreaterThanOrEqual(f[i].t + duree(f[i].fichier) / f[i].hauteur - ENCHAINEMENT - 1e-6));
    }
  });

  it("préfère les graves et les médium aux aigus", () => {
    const e = planifier(["g", "m", "a"]);
    const part = (b: string) => e.filter((x) => x.id === b).length / e.length;
    expect(part("a")).toBeLessThan(part("g"));
    expect(part("a")).toBeLessThan(part("m"));
  });
});
