// Fond sonore de Respirer et de Méditer : un son d'ambiance au choix, lancé avec la séance et arrêté avec elle
// (sauf s'il jouait déjà avant). Il baisse tout seul quand la voix parle (bus d'ambiance, src/son.ts).

import { ecrireStockage, lire } from "../outils";
import { arreterSon, demarrerSon, estActif, GROUPES, SONS, type Groupe } from "../sons";

export function monterFond(select: HTMLSelectElement, cle: string) {
  const aucun = new Option("Aucun", "");
  const groupes = (Object.keys(GROUPES) as Groupe[]).map((g) => {
    const og = document.createElement("optgroup");
    og.label = GROUPES[g];
    og.append(...SONS.filter((s) => s.groupe === g).map((s) => new Option(s.nom, s.id)));
    return og;
  });
  select.replaceChildren(aucun, ...groupes);
  const retenu = lire<string>(cle, "");
  select.value = SONS.some((s) => s.id === retenu) ? retenu : "";
  select.addEventListener("change", () => ecrireStockage(cle, select.value));
  let lanceParLaSeance: string | null = null;
  return {
    async demarrer() {
      const id = select.value;
      if (!id || estActif(id)) return;
      if (await demarrerSon(id)) lanceParLaSeance = id;
    },
    arreter() {
      if (lanceParLaSeance && estActif(lanceParLaSeance)) arreterSon(lanceParLaSeance, 3);
      lanceParLaSeance = null;
    },
  };
}
