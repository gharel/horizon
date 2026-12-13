// Schémas des postures (spec 005) : schéma d’origine (src/schemas.json) ou retouché sur cet appareil.
import type { Mannequin } from "./coeur/mannequin";
import { memeMannequin } from "./coeur/mannequin";
import type { Retouches } from "./coeur/schemas-fichier";
import { chargerSchemasRetouches, enregistrerSchemasRetouches } from "./donnees";
import origines from "./schemas.json";

const ORIGINES = origines as unknown as Record<string, Mannequin>;
let retouches: Retouches = chargerSchemasRetouches();
const abonnes = new Set<() => void>();

export const schemaOrigine = (id: string): Mannequin | null => ORIGINES[id] ?? null;
export const estRetouche = (id: string) => id in retouches;
/** Le schéma affiché : la retouche si elle existe, sinon l’origine. */
export const schema = (id: string): Mannequin | null => retouches[id]?.schema ?? schemaOrigine(id);
export const toutesRetouches = (): Retouches => retouches;
export const nombreRetouches = () => Object.keys(retouches).length;

function changer(r: Retouches) {
  retouches = r;
  enregistrerSchemasRetouches(r);
  abonnes.forEach((f) => f());
}

/** Enregistre une retouche ; un schéma redevenu celui d’origine retire la retouche. */
export function retoucher(id: string, m: Mannequin) {
  const o = schemaOrigine(id);
  const r = { ...retouches };
  if (o && memeMannequin(o, m)) delete r[id];
  else r[id] = { schema: m, date: Date.now() };
  changer(r);
}

export function revenirOrigine(id: string) {
  const r = { ...retouches };
  delete r[id];
  changer(r);
}

/** Import d’un fichier de retouches : fusion, les schémas importés l’emportent. */
export const fusionnerRetouches = (r: Retouches) => changer({ ...retouches, ...r });
export const effacerRetouches = () => changer({});
/** Après l’import d’un export complet : relire ce qui est sur l’appareil. */
export const relireRetouches = () => changer(chargerSchemasRetouches());
export const surSchemas = (f: () => void) => abonnes.add(f);
