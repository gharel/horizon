// Bruits fabriqués par le code (aucun fichier), partie pure : un canal de bruit de la sorte demandée, prêt à boucler
// (raccord fondu) et au volume d'environ -23 LUFS comme les boucles enregistrées. Hasard injecté pour les tests.

export const BRUITS = ["blanc", "rose", "brun", "gris", "bleu", "violet", "vert", "ventilateur", "avion"] as const;
export type Bruit = (typeof BRUITS)[number];
export const estBruit = (v: string): v is Bruit => (BRUITS as readonly string[]).includes(v);

/**
 * Écart type visé pour -23 LUFS, mesuré sur les mêmes algorithmes (outils/sons/bruits.py, pondération K de la norme
 * BS.1770 à 48 kHz).
 */
export const CIBLES: Record<Bruit, number> = {
  blanc: 0.0351,
  rose: 0.0539,
  brun: 0.0612,
  gris: 0.0366,
  bleu: 0.0341,
  violet: 0.034,
  vert: 0.0486,
  ventilateur: 0.0799,
  avion: 0.0668,
};

const ecartType = (x: Float32Array) => Math.sqrt(x.reduce((s, v) => s + v * v, 0) / x.length);

/** Filtre biquadratique (formules de R. Bristow-Johnson), appliqué sur place. */
function biquad(x: Float32Array, sorte: "passe-bas" | "passe-haut", frequence: number, sr: number, q = Math.SQRT1_2) {
  const w = (2 * Math.PI * frequence) / sr;
  const a = Math.sin(w) / (2 * q);
  const c = Math.cos(w);
  const [b0, b1, b2] = sorte === "passe-bas" ? [(1 - c) / 2, 1 - c, (1 - c) / 2] : [(1 + c) / 2, -(1 + c), (1 + c) / 2];
  const [a0, a1, a2] = [1 + a, -2 * c, 1 - a];
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const y = (b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0;
    x2 = x1;
    x1 = x[i];
    y2 = y1;
    y1 = y;
    x[i] = y;
  }
  return x;
}

/** Filtre de Paul Kellet : pente de -3 dB par octave. */
function rose(w: Float32Array): Float32Array {
  const d = new Float32Array(w.length);
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  for (let i = 0; i < w.length; i++) {
    const x = w[i];
    b0 = 0.99886 * b0 + x * 0.0555179;
    b1 = 0.99332 * b1 + x * 0.0750759;
    b2 = 0.969 * b2 + x * 0.153852;
    b3 = 0.8665 * b3 + x * 0.3104856;
    b4 = 0.55 * b4 + x * 0.5329522;
    b5 = -0.7616 * b5 - x * 0.016898;
    d[i] = b0 + b1 + b2 + b3 + b4 + b5 + b6 + x * 0.5362;
    b6 = x * 0.115926;
  }
  return d;
}

/** Bruit blanc intégré avec fuite : -6 dB par octave. */
function brun(w: Float32Array): Float32Array {
  const d = new Float32Array(w.length);
  let y = 0;
  for (let i = 0; i < w.length; i++) d[i] = y = (y + 0.02 * w[i]) / 1.02;
  return d;
}

/** Dérivée : +6 dB par octave. */
function derivee(x: Float32Array): Float32Array {
  const d = new Float32Array(x.length);
  for (let i = 0; i < x.length; i++) d[i] = x[i] - (i ? x[i - 1] : 0);
  return d;
}

const norme = (x: Float32Array) => {
  const k = 1 / (ecartType(x) || 1);
  return x.map((v) => v * k);
};

/** `n` échantillons d'un canal de bruit, à `sr` Hz, bouclables sans clic, à l'écart type de `CIBLES`. */
export function canalDeBruit(sorte: Bruit, longueur: number, sr: number, alea: () => number = Math.random): Float32Array {
  // Un peu plus long que la boucle : la suite sert au raccord.
  const f = Math.floor(sr * 0.05);
  const n = longueur + f;
  const blancs = () => Float32Array.from({ length: n }, () => alea() * 2 - 1);
  const w = blancs();
  let d: Float32Array;
  switch (sorte) {
    case "blanc":
      d = w;
      break;
    case "rose":
      d = rose(w);
      break;
    case "brun":
      d = brun(w);
      break;
    case "gris": {
      // Brun et blanc mêlés (graves relevés, forme en U proche de l'inverse de la pondération A).
      const b = brun(w);
      const kb = 0.363 / ecartType(b);
      const autre = blancs();
      const kw = 1 / ecartType(autre);
      d = b.map((v, i) => v * kb + autre[i] * kw);
      break;
    }
    case "bleu":
      // +3 dB par octave : dérivée du bruit rose.
      d = derivee(rose(w));
      break;
    case "violet":
      d = derivee(w);
      break;
    case "vert":
      // Le milieu du spectre : bruit rose gardé entre 250 Hz et 2 kHz.
      d = biquad(biquad(rose(w), "passe-haut", 250, sr), "passe-bas", 2000, sr);
      break;
    case "ventilateur": {
      // Souffle sourd (rose coupé à 900 Hz) et léger battement des pales (3 % à 6,5 Hz, un nombre entier de
      // battements dans la boucle de 10 s).
      d = biquad(rose(w), "passe-bas", 900, sr);
      for (let i = 0; i < n; i++) d[i] *= 1 + 0.03 * Math.sin((2 * Math.PI * 6.5 * i) / sr);
      break;
    }
    case "avion": {
      // Grondement grave (brun coupé à 400 Hz) et souffle d'air discret (rose entre 1 et 4 kHz, 18 dB plus bas).
      const grave = norme(biquad(brun(w), "passe-bas", 400, sr));
      const souffle = norme(biquad(biquad(rose(blancs()), "passe-haut", 1000, sr), "passe-bas", 4000, sr));
      d = grave.map((v, i) => v + 0.126 * souffle[i]);
      break;
    }
  }
  // Raccord sans clic : les 50 premières millisecondes se fondent depuis la suite du bruit, qui prolonge la fin de la
  // boucle ; la dernière valeur s'enchaîne donc naturellement avec la première.
  for (let i = 0; i < f; i++) {
    const t = i / f;
    d[i] = d[i] * t + d[longueur + i] * (1 - t);
  }
  const boucle = d.slice(0, longueur);
  const k = CIBLES[sorte] / ecartType(boucle);
  for (let i = 0; i < longueur; i++) boucle[i] *= k;
  return boucle;
}
