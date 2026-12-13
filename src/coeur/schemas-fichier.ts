// Fichier des schémas retouchés (spec 005) : export depuis les Réglages, import vérifié, report dans le dépôt
// (outils/schemas/appliquer.ts). Un fichier invalide est refusé en entier.
import { POSTURES } from "../contenus";
import { mannequinValide, type Mannequin } from "./mannequin";

export interface Retouche {
  schema: Mannequin;
  /** Date de la retouche (ms). */
  date: number;
}
export type Retouches = Record<string, Retouche>;

export interface FichierSchemas {
  app: "horizon";
  type: "schemas-retouches";
  version: 1;
  date: string;
  schemas: { id: string; nom: string; schema: Mannequin; date: number }[];
}

const ids = new Set(POSTURES.map((p) => p.id));
const nom = (id: string) => POSTURES.find((p) => p.id === id)?.nom ?? id;

export function fichierSchemas(r: Retouches, maintenant: Date): FichierSchemas {
  return {
    app: "horizon",
    type: "schemas-retouches",
    version: 1,
    date: maintenant.toISOString(),
    schemas: Object.entries(r).map(([id, x]) => ({ id, nom: nom(id), schema: x.schema, date: x.date })),
  };
}

/** Retouches lues d’un fichier, ou null si le fichier n’est pas un export valide d’Horizon. */
export function lireFichierSchemas(x: unknown): Retouches | null {
  if (!x || typeof x !== "object") return null;
  const f = x as Partial<FichierSchemas>;
  if (f.app !== "horizon" || f.type !== "schemas-retouches" || f.version !== 1 || !Array.isArray(f.schemas) || f.schemas.length > 500) return null;
  const r: Retouches = {};
  for (const s of f.schemas) {
    if (!s || typeof s.id !== "string" || !ids.has(s.id) || !mannequinValide(s.schema) || typeof s.date !== "number" || !Number.isFinite(s.date)) return null;
    r[s.id] = { schema: s.schema, date: s.date };
  }
  return r;
}

/** Retouches gardées sur l’appareil ou dans l’export complet : chaque schéma est vérifié. */
export function retouchesValides(x: unknown): x is Retouches {
  if (!x || typeof x !== "object" || Array.isArray(x)) return false;
  return Object.entries(x as Record<string, unknown>).every(([id, r]) => {
    const v = r as Partial<Retouche> | null;
    return ids.has(id) && !!v && mannequinValide(v.schema) && typeof v.date === "number" && Number.isFinite(v.date);
  });
}

/** Nom du fichier exporté : horizon-schemas-AAAA-MM-JJ.json. */
export const nomFichierSchemas = (d: Date) =>
  `horizon-schemas-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}.json`;
