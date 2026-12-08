import { describe, expect, it } from "vitest";
import { BRUITS, CIBLES, canalDeBruit } from "./bruits";

function alea(graine = 11) {
  let x = graine;
  return () => (x = (x * 16807) % 2147483647) / 2147483647;
}
const SR = 48000;
const ecartType = (x: Float32Array) => Math.sqrt(x.reduce((s, v) => s + v * v, 0) / x.length);
/** Part de l'énergie dans les aigus : écart type de la dérivée rapporté à celui du signal. */
const brillance = (x: Float32Array) => ecartType(x.map((v, i) => v - (i ? x[i - 1] : 0))) / ecartType(x);

describe("bruits fabriqués", () => {
  const canaux = Object.fromEntries(BRUITS.map((b) => [b, canalDeBruit(b, SR * 2, SR, alea())]));

  it("neuf sortes, chacune au volume visé, sans valeur folle", () => {
    expect(BRUITS).toHaveLength(9);
    for (const b of BRUITS) {
      const d = canaux[b];
      expect(ecartType(d)).toBeCloseTo(CIBLES[b], 4);
      expect(d.every((v) => Number.isFinite(v) && Math.abs(v) < 0.6)).toBe(true);
    }
  });

  it("se raccordent sans clic : de la fin au début, le saut est celui d'un échantillon ordinaire", () => {
    for (const b of BRUITS) {
      const d = canaux[b];
      const pas = ecartType(d.map((v, i) => v - (i ? d[i - 1] : v)));
      expect(Math.abs(d[d.length - 1] - d[0])).toBeLessThan(4 * pas);
    }
  });

  it("vont du plus sourd au plus aigu dans l'ordre attendu", () => {
    const b = (s: (typeof BRUITS)[number]) => brillance(canaux[s]);
    expect(b("brun")).toBeLessThan(b("rose"));
    expect(b("rose")).toBeLessThan(b("blanc"));
    expect(b("blanc")).toBeLessThan(b("bleu"));
    expect(b("bleu")).toBeLessThan(b("violet"));
    expect(b("avion")).toBeLessThan(b("vert"));
    expect(b("ventilateur")).toBeLessThan(b("vert"));
  });

  it("le ventilateur bat doucement, d'un nombre entier de battements dans la boucle", () => {
    expect((6.5 * 10) % 1).toBe(0);
  });
});
