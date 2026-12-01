import { describe, expect, it } from "vitest";
import textes from "../meditations.json";
import voix from "../voix.json";
import souffle from "../souffle.json";
import { TECHNIQUES, consigneSouffle } from "../contenus";
import { APRES, AVANT, PAUSE_MIN, empreinte, phrasesRetenues, planifierGuide, repereA, type PhraseGuide } from "./guide";

const phrases = (n: number, duree = 3, essentielles = [0, n - 1]): PhraseGuide[] =>
  Array.from({ length: n }, (_, i) => ({ id: `p${i}`, etape: Math.floor(i / 3), duree, pause: i === n - 1 ? 0 : 1 + (i % 2), essentielle: essentielles.includes(i) }));

describe("planifierGuide", () => {
  it("garde l'ordre, ne fait jamais se chevaucher deux phrases et finit avant la fin de la séance", () => {
    for (const total of [60, 180, 300]) {
      const plan = planifierGuide(phrases(12), total);
      expect(plan[0].debut).toBe(AVANT);
      plan.slice(1).forEach((r, i) => expect(r.debut).toBeGreaterThanOrEqual(plan[i].fin + PAUSE_MIN - 1e-9));
      expect(plan.at(-1)!.fin).toBeLessThanOrEqual(total - APRES + 1e-9);
    }
  });

  it("garde les mêmes phrases à 3 et 5 min, avec des silences plus longs à 5 min", () => {
    const a = planifierGuide(phrases(12), 180);
    const b = planifierGuide(phrases(12), 300);
    expect(b.map((r) => r.id)).toEqual(a.map((r) => r.id));
    expect(b.at(-1)!.debut).toBeGreaterThan(a.at(-1)!.debut);
  });

  it("ne garde que les phrases essentielles quand la séance est courte", () => {
    const l = phrases(12, 3, [0, 3, 6, 11]);
    expect(phrasesRetenues(l, 60).map((p) => p.id)).toEqual(["p0", "p3", "p6", "p11"]);
    expect(phrasesRetenues(l, 180)).toHaveLength(12);
  });

  it("allonge davantage les silences au poids plus fort", () => {
    const plan = planifierGuide(phrases(4), 120);
    const pause = (i: number) => plan[i + 1].debut - plan[i].fin;
    // Poids : 1, 2, 1.
    expect(pause(1)).toBeGreaterThan(pause(0));
    expect(pause(0)).toBeCloseTo(pause(2));
  });

  it("indique la phrase en cours à chaque instant", () => {
    const plan = planifierGuide(phrases(3), 60);
    expect(repereA(plan, 0)).toBeNull();
    expect(repereA(plan, AVANT + 0.1)!.id).toBe("p0");
    expect(repereA(plan, 59)!.id).toBe("p2");
  });
});

describe("voix enregistrée", () => {
  it("existe pour chaque phrase, à jour de son texte (sinon : python outils/voix/generer.py)", () => {
    const manifeste = voix as Record<string, { duree: number; empreinte: string }>;
    for (const pratique of Object.values(textes))
      for (const etape of pratique.etapes)
        for (const p of etape.phrases) {
          expect(manifeste[p.id], p.id).toBeDefined();
          expect(manifeste[p.id].empreinte, `${p.id} : texte modifié depuis l'enregistrement`).toBe(empreinte(p.texte));
          expect(manifeste[p.id].duree).toBeGreaterThan(0.5);
        }
  });

  it("donne une consigne enregistrée à chaque phase de respiration (sauf « Encore un peu », trop brève)", () => {
    const manifeste = voix as Record<string, { duree: number; empreinte: string }>;
    for (const c of souffle) expect(manifeste[c.id]?.empreinte, c.id).toBe(empreinte(c.texte));
    for (const t of Object.values(TECHNIQUES))
      for (const [texte] of t.phases) {
        const id = consigneSouffle(texte);
        if (texte === "Encore un peu") expect(id).toBeNull();
        else expect(souffle.some((c) => c.id === id), `« ${texte} » sans consigne`).toBe(true);
      }
  });

  it("tient dans 1 min en ne gardant que l'essentiel, pour chaque pratique", () => {
    const manifeste = voix as Record<string, { duree: number }>;
    for (const pratique of Object.values(textes)) {
      const l: PhraseGuide[] = pratique.etapes.flatMap((e, i) =>
        e.phrases.map((p) => ({ id: p.id, etape: i, duree: manifeste[p.id]?.duree ?? 3, pause: p.pause, essentielle: p.essentielle === true })),
      );
      const plan = planifierGuide(l, 60);
      expect(plan.at(-1)!.fin, pratique.nom).toBeLessThanOrEqual(60 - APRES + 1e-9);
      expect(planifierGuide(l, 180)).toHaveLength(l.length);
    }
  });
});
