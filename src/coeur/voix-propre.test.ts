import { describe, expect, it } from "vitest";
import voix from "../voix.json";

// Chaque phrase enregistrée doit être passée par le nettoyage (outils/audio/proprete.py, branché dans
// outils/voix/generer.py) : souffles, bruits de bouche et clics hors des mots effacés, puis vérifiés.
// Une voix générée autrement, ou avant le nettoyage, fait échouer ce test.
const PROPRE = 1;

describe("voix enregistrées", () => {
  it("sont toutes nettoyées (souffles, bruits de bouche et clics retirés)", () => {
    const manifeste = voix as Record<string, { propre?: number }>;
    const sales = Object.entries(manifeste)
      .filter(([, v]) => v.propre !== PROPRE)
      .map(([id]) => id);
    expect(sales, "à nettoyer : python outils/voix/generer.py --nettoyer").toEqual([]);
  });
});
