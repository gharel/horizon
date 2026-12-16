import { describe, expect, it } from "vitest";
import { POSTURES } from "../contenus";
import schemas from "../schemas.json";
import { changerVue, debout, horsLimites, mannequinValide, memeMannequin, pivoter, retournerTete, type Mannequin } from "./mannequin";
import { lireFichierSchemas, fichierSchemas } from "./schemas-fichier";

const tous = schemas as unknown as Record<string, Mannequin>;
const longueur = (m: Mannequin, a: string, b: string) => Math.hypot(m.articulations[a][0] - m.articulations[b][0], m.articulations[a][1] - m.articulations[b][1]);

describe("schémas des postures", () => {
  it("un schéma valide par posture, et rien d’autre", () => {
    expect(Object.keys(tous).sort()).toEqual(POSTURES.map((p) => p.id).sort());
    for (const [id, m] of Object.entries(tous)) expect(mannequinValide(m), id).toBe(true);
  });

  it("aucun ne s’ouvre hors amplitude", () => {
    const hors = Object.entries(tous).flatMap(([id, m]) => horsLimites(m).map((h) => `${id} ${h.j} ${h.angle}`));
    expect(hors).toEqual([]);
  });

  it("pivoter garde les longueurs et l’articulation du dessus", () => {
    const m = tous.assis;
    const apres = pivoter(m, "genou_p", [m.articulations.genou_p[0], m.articulations.genou_p[1] - 60]);
    expect(apres.articulations.hanche).toEqual(m.articulations.hanche);
    expect(longueur(apres, "hanche", "genou_p")).toBeCloseTo(longueur(m, "hanche", "genou_p"), 0);
    expect(longueur(apres, "genou_p", "cheville_p")).toBeCloseTo(longueur(m, "genou_p", "cheville_p"), 0);
  });
});

describe("fichier des schémas retouchés", () => {
  it("l’export se relit à l’identique", () => {
    const f = fichierSchemas({ assis: { schema: tous.assis, date: 1 } }, new Date("2026-12-13T10:00:00Z"));
    expect(lireFichierSchemas(JSON.parse(JSON.stringify(f)))).toEqual({ assis: { schema: tous.assis, date: 1 } });
  });

  it("un fichier abîmé ou d’une autre appli est refusé", () => {
    expect(lireFichierSchemas({ app: "fonte", type: "schemas-retouches", version: 1, schemas: [] })).toBeNull();
    const f = fichierSchemas({ assis: { schema: tous.assis, date: 1 } }, new Date());
    const abime = structuredClone(f);
    (abime.schemas[0].schema.articulations as Record<string, unknown>).genou_p = "x";
    expect(lireFichierSchemas(abime)).toBeNull();
    expect(lireFichierSchemas({ ...f, schemas: [{ ...f.schemas[0], id: "inconnue" }] })).toBeNull();
  });
});

describe("code commun des éditeurs", () => {
  it("editeur-schema.ts est la copie identique du maître perso/socle", () => {
    // Le maître n’existe que sur le poste de travail : en intégration continue, rien à comparer.
    const maitre = Object.values(import.meta.glob<string>("../../../perso/socle/editeur-schema.ts", { query: "?raw", import: "default", eager: true }));
    const copie = Object.values(import.meta.glob<string>("./editeur-schema.ts", { query: "?raw", import: "default", eager: true }));
    if (maitre.length) expect(copie[0]).toBe(maitre[0]);
  });

  it("tourne la tête de face : à droite, à gauche, puis vers soi, et l’oublie en quittant la vue de face", () => {
    const m = changerVue(debout(), "face");
    const droite = retournerTete(m);
    const gauche = retournerTete(droite);
    expect([droite.tourne, gauche.tourne, retournerTete(gauche).tourne]).toEqual([1, -1, undefined]);
    expect(memeMannequin(m, droite)).toBe(false);
    expect(mannequinValide(droite)).toBe(true);
    expect(changerVue(droite, "profil").tourne).toBeUndefined();
  });

  it("garde les pieds et les mains au-dessus du sol", () => {
    for (const [id, m] of Object.entries(tous)) expect([id, Math.max(...Object.values(m.articulations).map((p) => p[1])) <= 724]).toEqual([id, true]);
  });
});
