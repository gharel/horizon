// Références d’illustration : chaque schéma rendu seul, 1024 × 768, cadré sur la personne et ses équipements, en SVG ;
// outils/schemas/png.py les convertit en PNG pour la génération d’image locale (ADR 0006).
// node outils/schemas/reference.ts <dossier> [id …] ; sans id, tous.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Mannequin } from "../../src/coeur/mannequin.ts";
import { svgSchema } from "../../src/coeur/schema-rendu.ts";

const schemas: Record<string, Mannequin> = JSON.parse(readFileSync(new URL("../../src/schemas.json", import.meta.url), "utf8"));
const [dossier, ...ids] = process.argv.slice(2);
if (!dossier) throw new Error("Usage : node outils/schemas/reference.ts <dossier> [id …]");
mkdirSync(dossier, { recursive: true });
for (const id of ids.length ? ids : Object.keys(schemas)) {
  const m = schemas[id];
  if (!m) throw new Error(`Schéma inconnu : ${id}`);
  writeFileSync(join(dossier, `${id}.svg`), svgSchema(m, id).replace("<svg ", '<svg width="1024" height="768" '));
}
console.log(`Références écrites dans ${dossier}`);
