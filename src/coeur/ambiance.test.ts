import { describe, expect, it } from "vitest";
import { actionClavier, courbeEndormissement, ECRANS_CLAVIER, etirementsDuJour, lireMelanges, nomLibre } from "./ambiance";

describe("courbeEndormissement", () => {
  it("part du volume entier, ne remonte jamais et finit à zéro", () => {
    const c = courbeEndormissement(200);
    expect(c[0]).toBe(1);
    expect(c[c.length - 1]).toBe(0);
    for (let i = 1; i < c.length; i++) expect(c[i]).toBeLessThanOrEqual(c[i - 1] + 1e-6);
  });

  it("reste un murmure peu avant la fin, puis s'éteint", () => {
    const c = courbeEndormissement(101);
    expect(c[94]).toBeGreaterThan(0.1);
    expect(c[94]).toBeLessThan(0.2);
    expect(c[50]).toBeGreaterThan(0.3);
    expect(c[50]).toBeLessThan(0.9);
  });
});

describe("lireMelanges", () => {
  const sons = new Set(["pluie", "feu"]);
  const instruments = new Set(["bols"]);

  it("garde les mélanges valides et écarte le reste", () => {
    const m = lireMelanges(
      [
        { id: "a", nom: "  Soir  ", sons: { pluie: 0.5, inconnu: 0.4, feu: 2 }, instruments: ["bols", "bols", "guitare"] },
        { id: "b", nom: "", sons: { pluie: 0.5 }, instruments: [] },
        { id: "c", nom: "Vide", sons: {}, instruments: [] },
        "n'importe quoi",
        null,
      ],
      sons,
      instruments,
    );
    expect(m).toEqual([{ id: "a", nom: "Soir", sons: { pluie: 0.5 }, instruments: ["bols"] }]);
  });

  it("renvoie une liste vide pour une valeur qui n'en est pas une", () => {
    expect(lireMelanges({ id: "a" }, sons, instruments)).toEqual([]);
    expect(lireMelanges(undefined, sons, instruments)).toEqual([]);
  });
});

describe("nomLibre", () => {
  it("numérote les noms déjà pris, sans tenir compte des majuscules", () => {
    expect(nomLibre([])).toBe("Mon mélange");
    expect(nomLibre(["mon mélange"])).toBe("Mon mélange 2");
    expect(nomLibre(["Mon mélange", "Mon mélange 2"])).toBe("Mon mélange 3");
  });
});

describe("etirementsDuJour", () => {
  const liste = ["a", "b", "c", "d", "e"];

  it("donne deux étirements différents, les mêmes pour un même jour", () => {
    for (let j = 0; j < 60; j++) {
      const [x, y] = etirementsDuJour(j, liste);
      expect(x).not.toBe(y);
      expect(etirementsDuJour(j, liste)).toEqual([x, y]);
    }
  });

  it("varie d'un jour à l'autre", () => {
    const paires = new Set(Array.from({ length: 20 }, (_, j) => etirementsDuJour(j, liste).join("+")));
    expect(paires.size).toBeGreaterThan(10);
  });
});

describe("actionClavier", () => {
  const libre = { saisie: false, modificateur: false, surBouton: false };

  it("ouvre les écrans avec les chiffres, dans l'ordre de la barre latérale", () => {
    expect(actionClavier("1", libre)).toEqual({ type: "ecran", vue: "aujourdhui" });
    expect(actionClavier("9", libre)).toEqual({ type: "ecran", vue: ECRANS_CLAVIER[8] });
  });

  it("lance l'action principale avec Espace, sauf sur un bouton", () => {
    expect(actionClavier(" ", libre)).toEqual({ type: "principal" });
    expect(actionClavier(" ", { ...libre, surBouton: true })).toBeNull();
  });

  it("ne fait rien dans un champ de saisie ni avec un modificateur", () => {
    expect(actionClavier("1", { ...libre, saisie: true })).toBeNull();
    expect(actionClavier("m", { ...libre, modificateur: true })).toBeNull();
    expect(actionClavier("?", libre)).toEqual({ type: "aide" });
    expect(actionClavier("M", libre)).toEqual({ type: "ambiance" });
  });
});
