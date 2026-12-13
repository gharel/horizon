// Reporte dans le dépôt les schémas retouchés exportés de l’appli (Réglages, Données, « Exporter les schémas ») :
// node outils/schemas/appliquer.ts horizon-schemas-AAAA-MM-JJ.json [id …]
// Ils rejoignent outils/schemas/reportes.json, puis poses.ts réécrit src/schemas.json : ils deviennent les schémas
// d’origine. --retirer id rend la pose écrite dans poses.ts.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { mannequinValide, type Mannequin } from "../../src/coeur/mannequin.ts";

const chemin = new URL("./reportes.json", import.meta.url);
const lire = <T>(u: URL | string, d: T): T => {
  try {
    return JSON.parse(readFileSync(u, "utf8"));
  } catch {
    return d;
  }
};
const reportes = lire<Record<string, Mannequin>>(chemin, {});
const connus = Object.keys(lire<Record<string, unknown>>(new URL("../../src/schemas.json", import.meta.url), {}));
const args = process.argv.slice(2);

if (args[0] === "--retirer") {
  for (const id of args.slice(1)) delete reportes[id];
} else {
  const [fichier, ...ids] = args;
  if (!fichier) throw new Error("Usage : node outils/schemas/appliquer.ts horizon-schemas-AAAA-MM-JJ.json [id …]");
  const f = lire<{ app?: string; type?: string; version?: number; schemas?: { id: string; schema: unknown }[] }>(fichier, {});
  if (f.app !== "horizon" || f.type !== "schemas-retouches" || f.version !== 1 || !Array.isArray(f.schemas)) throw new Error(`${fichier} n’est pas un export de schémas d’Horizon.`);
  for (const s of f.schemas) {
    if (ids.length && !ids.includes(s.id)) continue;
    if (!connus.includes(s.id) || !mannequinValide(s.schema)) throw new Error(`Schéma refusé : ${s.id}`);
    reportes[s.id] = s.schema;
    console.log(`Reporté : ${s.id}`);
  }
}
writeFileSync(chemin, JSON.stringify(reportes, null, 1) + "\n");
execFileSync(process.execPath, [new URL("./poses.ts", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")], { stdio: "inherit" });
console.log("Pour refaire leurs références d’illustration : node outils/schemas/reference.ts <dossier> <id …>");
