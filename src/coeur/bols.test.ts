import { describe, expect, it } from "vitest";
import { ENCHAINEMENTS, PART_FROTTES, planifierBols, RYTHMES, type BolJouable, type Rythme } from "./bols";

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
const TOUS = Object.keys(RYTHMES) as Rythme[];
const planifier = (choix: string[], rythme: Rythme = "calme") =>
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
    for (const r of TOUS)
      for (const choix of [["g", "m", "f1", "f2"], ["f1", "f2"]]) {
        const f = planifier(choix, r).filter((x) => x.id.startsWith("f"));
        expect(f.length).toBeGreaterThan(5);
        f.slice(1).forEach((x, i) => expect(x.t).toBeGreaterThanOrEqual(f[i].t + duree(f[i].fichier) / f[i].hauteur - ENCHAINEMENTS[r] - 1e-6));
      }
  });

  it("préfère les graves et les médium aux aigus", () => {
    const e = planifier(["g", "m", "a"]);
    const part = (b: string) => e.filter((x) => x.id === b).length / e.length;
    expect(part("a")).toBeLessThan(part("g"));
    expect(part("a")).toBeLessThan(part("m"));
  });
});

describe("bols frottés et rythme", () => {
  const parMinute = (e: { t: number }[]) => e.length / (1200 / 60);

  it("un bol frotté ne ralentit pas les frappes : même densité, avec ou sans frottés", () => {
    for (const r of TOUS) {
      const sans = parMinute(planifier(["g", "m"], r));
      const avec = parMinute(planifier(["g", "m", "f1", "f2"], r));
      expect(avec / sans).toBeGreaterThan(0.85);
      expect(avec / sans).toBeLessThan(1.25);
    }
  });

  it("du très calme au dense, la densité croît, frottés compris", () => {
    for (const choix of [["g", "m", "f1"], ["f1", "f2"]]) {
      const d = TOUS.map((r) => parMinute(planifier(choix, r)));
      d.slice(1).forEach((v, i) => expect(v).toBeGreaterThan(d[i]));
    }
  });

  it("frottés seuls : un silence entre deux frottés quand c'est calme, un fondu enchaîné quand c'est animé", () => {
    const ecarts = (r: Rythme) => {
      const f = planifier(["f1", "f2"], r);
      return f.slice(1).map((x, i) => x.t - (f[i].t + duree(f[i].fichier) / f[i].hauteur));
    };
    ecarts("tres-calme").forEach((e) => expect(e).toBeGreaterThanOrEqual(8 - 1e-6));
    ecarts("calme").forEach((e) => expect(e).toBeGreaterThanOrEqual(2 - 1e-6));
    ecarts("anime").forEach((e) => expect(e).toBeCloseTo(-3, 6));
    ecarts("dense").forEach((e) => expect(e).toBeCloseTo(-6, 6));
  });

  it("les frottés reviennent plus souvent quand le rythme s'anime", () => {
    const parts = TOUS.map((r) => PART_FROTTES[r]);
    parts.slice(1).forEach((p, i) => expect(p).toBeGreaterThan(parts[i]));
  });
});
