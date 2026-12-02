import { describe, expect, it } from "vitest";
import { ETIREMENTS_PAUSE, posture } from "../contenus";
import seancesVoix from "../seances-voix.json";
import voix from "../voix.json";
import { empreinte } from "./guide";
import { BLANC, planVoixPosture, SOUFFLE, type OptionsVoixPosture } from "./voix-seance";

const base: OptionsVoixPosture = { posture: "nuque", duree: 60, dureeVoix: () => 2, deuxCotes: false, respiration: false, ouverture: false, depuis: 0 };

describe("voix des séances", () => {
  it("existe pour chaque posture de la pause guidée (nom et trois consignes), à jour de son texte", () => {
    const manifeste = voix as Record<string, { duree: number; empreinte: string }>;
    const ids = new Set(seancesVoix.map((p) => p.id));
    for (const id of ["respiration", "regardLoin", ...ETIREMENTS_PAUSE]) {
      expect(posture(id).id, id).toBe(id);
      for (let k = 0; k <= 3; k++) expect(ids.has(`pose-${id}-${k}`), `pose-${id}-${k}`).toBe(true);
    }
    for (const id of ["seance-debut", "seance-cote", "seance-fin"]) expect(ids.has(id), id).toBe(true);
    for (const p of seancesVoix) expect(manifeste[p.id]?.empreinte, `${p.id} à enregistrer (outils/voix/generer.py)`).toBe(empreinte(p.texte));
  });
});

describe("planVoixPosture", () => {
  it("dit le nom puis les trois consignes, à la suite, sans chevauchement", () => {
    const plan = planVoixPosture(base);
    expect(plan.map((r) => r.id)).toEqual(["pose-nuque-0", "pose-nuque-1", "pose-nuque-2", "pose-nuque-3"]);
    plan.slice(1).forEach((r, i) => expect(r.debut).toBeCloseTo(plan[i].fin + BLANC, 9));
  });

  it("annonce le changement de côté à mi-temps", () => {
    const plan = planVoixPosture({ ...base, deuxCotes: true });
    expect(plan.find((r) => r.id === "seance-cote")?.debut).toBe(30);
    // Trop court : les consignes ne sont pas finies à mi-temps, rien n'est annoncé.
    expect(planVoixPosture({ ...base, deuxCotes: true, duree: 12 }).some((r) => r.id === "seance-cote")).toBe(false);
  });

  it("guide la respiration après les consignes, sans dépasser la posture", () => {
    const plan = planVoixPosture({ ...base, posture: "respiration", respiration: true, ouverture: true });
    expect(plan[0].id).toBe("seance-debut");
    const souffle = plan.filter((r) => r.id.startsWith("souffle-"));
    expect(souffle.length).toBeGreaterThanOrEqual(6);
    souffle.forEach((r, i) => expect(r.id).toBe(i % 2 ? "souffle-expirez" : "souffle-inspirez"));
    souffle.slice(1).forEach((r, i) => expect(r.debut - souffle[i].debut).toBeCloseTo(i % 2 ? SOUFFLE.expire : SOUFFLE.inspire, 9));
    expect(souffle[0].debut).toBeGreaterThan(plan.find((r) => r.id === "pose-respiration-3")!.fin);
    expect(souffle[souffle.length - 1].debut + SOUFFLE.expire).toBeLessThanOrEqual(60);
  });

  it("en reprise, ne garde que les phrases à venir, à partir de maintenant", () => {
    const tout = planVoixPosture({ ...base, deuxCotes: true });
    const reprise = planVoixPosture({ ...base, deuxCotes: true, depuis: 20 });
    expect(reprise.map((r) => r.id)).toEqual(["seance-cote"]);
    expect(reprise[0].debut).toBe(tout.find((r) => r.id === "seance-cote")!.debut - 20);
  });
});
