import { describe, expect, it } from "vitest";
import { DISTANCE, depuisPlage, depuisXYZ, normaliser, PLAGES, placementAleatoire, trajet, versPlage, versXYZ, type Distance } from "./spatial";

const ecartAngle = (a: number, b: number) => Math.min(normaliser(a - b), normaliser(b - a));

describe("positions", () => {
  it("place devant, à droite et derrière dans le repère de l'API audio", () => {
    const devant = versXYZ({ az: 0, d: 2 });
    expect(devant[0]).toBeCloseTo(0);
    expect(devant[2]).toBeCloseTo(-2);
    expect(versXYZ({ az: 90, d: 2 })[0]).toBeCloseTo(2);
    expect(versXYZ({ az: 180, d: 2 })[2]).toBeCloseTo(2);
  });

  it("fait l'aller-retour entre azimut et coordonnées, en bornant la distance", () => {
    const [x, , z] = versXYZ({ az: 230, d: 3 });
    const p = depuisXYZ(x, z);
    expect(p.az).toBeCloseTo(230);
    expect(p.d).toBeCloseTo(3);
    expect(depuisXYZ(0, -10).d).toBe(DISTANCE[1]);
  });
});

describe("trajet", () => {
  it("est fluide : pas de saut d'un dixième de seconde à l'autre", () => {
    for (const id of ["pluie", "feu", "bol"])
      for (let t = 0; t < 600; t += 0.1) {
        const a = trajet(id, 0, t);
        const b = trajet(id, 0, t + 0.1);
        expect(ecartAngle(a.az, b.az)).toBeLessThan(3);
        expect(Math.abs(a.d - b.d)).toBeLessThan(0.1);
      }
  });

  it("reste à distance raisonnable, fait le tour, et change avec le tirage", () => {
    const azimuts = new Set<number>();
    for (let t = 0; t < 120; t += 1) {
      const p = trajet("vagues", 0, t);
      expect(p.d).toBeGreaterThanOrEqual(DISTANCE[0]);
      expect(p.d).toBeLessThanOrEqual(DISTANCE[1]);
      azimuts.add(Math.floor(p.az / 45));
    }
    expect(azimuts.size).toBe(8);
    expect(trajet("vagues", 0, 10)).toEqual(trajet("vagues", 0, 10));
    expect(trajet("vagues", 1, 10)).not.toEqual(trajet("vagues", 0, 10));
  });
});

describe("placementAleatoire", () => {
  it("répartit les sons tout autour, à distance raisonnable", () => {
    let graine = 1;
    const alea = () => ((graine = (graine * 16807) % 2147483647) / 2147483647);
    const ids = ["pluie", "feu", "vent", "bol", "cigales"];
    const p = placementAleatoire(ids, alea);
    expect(Object.keys(p).sort()).toEqual([...ids].sort());
    const az = Object.values(p).map((x) => x.az).sort((a, b) => a - b);
    az.forEach((a, i) => expect(ecartAngle(a, az[(i + 1) % az.length])).toBeGreaterThan(360 / ids.length - 40));
    Object.values(p).forEach((x) => expect(x.d).toBeGreaterThanOrEqual(1));
  });
});

describe("contrainte de distance", () => {
  const TOUTES = Object.keys(PLAGES) as Distance[];

  it("libre ne change rien", () => {
    expect(versPlage({ az: 40, d: 2.3 }, "libre")).toEqual({ az: 40, d: 2.3 });
  });

  it("les plages vont du plus proche au plus lointain, sans se chevaucher", () => {
    expect(PLAGES.proche[1]).toBeLessThanOrEqual(PLAGES.intermediaire[0]);
    expect(PLAGES.intermediaire[1]).toBeLessThanOrEqual(PLAGES.eloigne[0]);
  });

  it("trajectoires et placements au hasard restent dans la plage choisie", () => {
    for (const dist of TOUTES) {
      const [min, max] = PLAGES[dist];
      for (const id of ["pluie", "feu", "grave-profond"])
        for (let t = 0; t < 900; t += 1.7) {
          const d = versPlage(trajet(id, 2, t), dist).d;
          expect(d).toBeGreaterThanOrEqual(min - 1e-9);
          expect(d).toBeLessThanOrEqual(max + 1e-9);
        }
      Object.values(placementAleatoire(["a", "b", "c", "d", "e"])).forEach((p) => {
        const d = versPlage(p, dist).d;
        expect(d).toBeGreaterThanOrEqual(min - 1e-9);
        expect(d).toBeLessThanOrEqual(max + 1e-9);
      });
    }
  });

  it("garde l'ordre des distances et fait l'aller-retour avec la place glissée", () => {
    for (const dist of TOUTES) {
      expect(versPlage({ az: 0, d: 1 }, dist).d).toBeLessThanOrEqual(versPlage({ az: 0, d: 3 }, dist).d);
      const reelle = versPlage({ az: 120, d: 2.7 }, dist);
      expect(depuisPlage(reelle, dist).d).toBeCloseTo(2.7);
    }
  });

  it("place jusqu'à 5 m quand c'est éloigné", () => {
    const [x, , z] = versXYZ(versPlage({ az: 0, d: 4 }, "eloigne"));
    expect(Math.hypot(x, z)).toBeCloseTo(5);
  });
});

