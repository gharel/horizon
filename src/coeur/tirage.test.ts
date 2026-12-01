import { describe, expect, it } from "vitest";
import { faireEvoluer, tirerSelection, type Quotas, type Tirable } from "./tirage";

const ELEMENTS: Tirable[] = [
  ...["g1", "g2", "g3"].map((id) => ({ id, groupe: "grave" })),
  ...["m1", "m2", "m3", "m4"].map((id) => ({ id, groupe: "medium" })),
  ...["a1", "a2"].map((id) => ({ id, groupe: "aigu" })),
  { id: "f1", groupe: "frotte" },
];
const QUOTAS: Quotas = { grave: [1, 2], medium: [1, 3], aigu: [0, 1], frotte: [0, 1] };
function alea(graine = 5) {
  let x = graine;
  return () => ((x = (x * 16807) % 2147483647) / 2147483647);
}
const compte = (sel: string[], groupe: string) => sel.filter((id) => ELEMENTS.find((e) => e.id === id)!.groupe === groupe).length;

describe("tirerSelection", () => {
  it("respecte les quotas de chaque groupe, sans doublon", () => {
    for (let graine = 1; graine < 60; graine++) {
      const sel = tirerSelection(ELEMENTS, QUOTAS, alea(graine));
      expect(new Set(sel).size).toBe(sel.length);
      for (const [g, [min, max]] of Object.entries(QUOTAS)) {
        expect(compte(sel, g)).toBeGreaterThanOrEqual(min);
        expect(compte(sel, g)).toBeLessThanOrEqual(max);
      }
    }
  });

  it("varie d'un tirage à l'autre", () => {
    const tirages = new Set(Array.from({ length: 30 }, (_, i) => tirerSelection(ELEMENTS, QUOTAS, alea(i + 1)).sort().join(",")));
    expect(tirages.size).toBeGreaterThan(10);
  });

  it("se contente des éléments disponibles", () => {
    expect(tirerSelection(ELEMENTS, { aigu: [3, 5] }, alea()).sort()).toEqual(["a1", "a2"]);
  });
});

describe("faireEvoluer", () => {
  it("remplace un seul élément par un autre du même groupe", () => {
    let sel = tirerSelection(ELEMENTS, QUOTAS, alea());
    const a = alea(17);
    for (let i = 0; i < 40; i++) {
      const suite = faireEvoluer(sel, ELEMENTS, a);
      expect(suite.length).toBe(sel.length);
      expect(new Set(suite).size).toBe(suite.length);
      const sortis = sel.filter((id) => !suite.includes(id));
      const entres = suite.filter((id) => !sel.includes(id));
      expect(sortis.length).toBe(1);
      expect(entres.length).toBe(1);
      for (const g of Object.keys(QUOTAS)) expect(compte(suite, g)).toBe(compte(sel, g));
      sel = suite;
    }
  });

  it("ne change rien quand aucun échange n'est possible", () => {
    expect(faireEvoluer(["g1", "g2", "g3"], ELEMENTS.filter((e) => e.groupe === "grave"), alea())).toEqual(["g1", "g2", "g3"]);
  });
});
