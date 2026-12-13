// Planche de relecture des schémas : node outils/schemas/planche.ts [sortie.html] [id …] ; sans id, tous.
import { readFileSync, writeFileSync } from "node:fs";
import type { Mannequin } from "../../src/coeur/mannequin.ts";
import { svgSchema } from "../../src/coeur/schema-rendu.ts";

const schemas: Record<string, Mannequin> = JSON.parse(readFileSync(new URL("../../src/schemas.json", import.meta.url), "utf8"));
const [sortie = "planche-schemas.html", ...ids] = process.argv.slice(2);
const choisis = ids.length ? ids : Object.keys(schemas);
const cases = choisis.map((id) => `<figure>${svgSchema(schemas[id], id)}<figcaption>${id}</figcaption></figure>`).join("");
writeFileSync(sortie, `<!doctype html><meta charset="utf-8"><style>body{margin:8px;font:14px system-ui;display:grid;grid-template-columns:repeat(6,1fr);gap:8px}figure{margin:0}svg{width:100%;display:block}figcaption{text-align:center}</style>${cases}`);
console.log(`${choisis.length} schémas dans ${sortie}`);
