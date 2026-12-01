// Mode automatique des instruments, fonctions pures (hasard injecté) : Horizon tire lui-même une sélection de
// bols ou de notes, groupe par groupe (par exemple un ou deux bols graves, un ou deux médium), puis la fait
// évoluer pendant l'écoute en remplaçant un élément par un autre du même groupe.

export interface Tirable {
  id: string;
  groupe: string;
}

/** Nombre d'éléments à tirer dans chaque groupe (bornes comprises). */
export type Quotas = Record<string, readonly [number, number]>;

const melanger = <T>(l: T[], alea: () => number) => {
  const r = [...l];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(alea() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
};

/** Une sélection au hasard qui respecte les quotas de chaque groupe (dans la limite des éléments disponibles). */
export function tirerSelection(elements: Tirable[], quotas: Quotas, alea: () => number = Math.random): string[] {
  return Object.entries(quotas).flatMap(([groupe, [min, max]]) => {
    const n = min + Math.floor(alea() * (max - min + 1));
    return melanger(
      elements.filter((e) => e.groupe === groupe).map((e) => e.id),
      alea,
    ).slice(0, n);
  });
}

/**
 * Fait évoluer une sélection d'un pas : dans un groupe tiré au hasard, un élément choisi laisse sa place à un
 * élément qui ne l'était pas. Les quotas restent respectés ; rien ne change si aucun échange n'est possible.
 */
export function faireEvoluer(selection: string[], elements: Tirable[], alea: () => number = Math.random): string[] {
  const choisis = new Set(selection);
  const groupes = [...new Set(elements.map((e) => e.groupe))].filter(
    (g) => elements.some((e) => e.groupe === g && choisis.has(e.id)) && elements.some((e) => e.groupe === g && !choisis.has(e.id)),
  );
  if (!groupes.length) return selection;
  const g = groupes[Math.floor(alea() * groupes.length)];
  const dedans = elements.filter((e) => e.groupe === g && choisis.has(e.id));
  const dehors = elements.filter((e) => e.groupe === g && !choisis.has(e.id));
  const sort = dedans[Math.floor(alea() * dedans.length)].id;
  const entre = dehors[Math.floor(alea() * dehors.length)].id;
  return selection.map((id) => (id === sort ? entre : id));
}
