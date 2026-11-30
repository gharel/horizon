// Schéma du poste de travail : la silhouette assise fournie (détourée), avec bureau, écran et clavier dessinés
// dans le même style à plat, et six repères numérotés qui renvoient à la liste de contrôle.

// Repère : 540 × 440. La silhouette (246 × 411 px) est posée à l'échelle 0,92, pieds au sol (y = 420).
const S = 0.92;
const FX = 40;
const FY = 42;
const p = (x: number, y: number) => [FX + x * S, FY + y * S] as const;

const OEIL = p(104, 40);
const NEZ_X = p(112, 0)[0];
const COUDE = p(96, 200);
const LOMBAIRES = p(46, 205);
const CUISSE = p(140, 250);
const PIEDS = p(222, 404);

const SOL = 420;
const PLATEAU = 232; // haut du plateau : hauteur des coudes
const BUREAU_AVANT = 228;
const BUREAU_ARRIERE = 474;
const ECRAN_X = 316; // à un bras tendu des yeux
const ECRAN_HAUT = OEIL[1] + 4;
const ECRAN_BAS = ECRAN_HAUT + 104;

function appel(n: number, x: number, y: number, groupe: "ecran" | "siege") {
  return `<g class="appel" data-groupe="${groupe}"><circle cx="${x}" cy="${y}" r="12"/><text x="${x}" y="${y + 4.5}" text-anchor="middle">${n}</text></g>`;
}

export function schemaPoste(): string {
  const [ox, oy] = OEIL;
  const centreEcran = (ECRAN_HAUT + ECRAN_BAS) / 2;
  return `<svg class="schema-poste" viewBox="0 0 540 440" aria-hidden="true" focusable="false">
  <rect class="sp-fond" width="540" height="440" rx="26"/>
  <g class="sp-bureau">
    <rect class="sp-pied" x="${BUREAU_AVANT + 78}" y="${PLATEAU + 12}" width="11" height="${SOL - PLATEAU - 12}" rx="2"/>
    <rect class="sp-pied" x="${BUREAU_ARRIERE - 18}" y="${PLATEAU + 12}" width="11" height="${SOL - PLATEAU - 12}" rx="2"/>
    <rect class="sp-pied-ombre" x="${BUREAU_ARRIERE - 11}" y="${PLATEAU + 12}" width="4" height="${SOL - PLATEAU - 12}"/>
    <rect class="sp-plateau-chant" x="${BUREAU_AVANT}" y="${PLATEAU + 5}" width="${BUREAU_ARRIERE - BUREAU_AVANT}" height="9" rx="2"/>
    <rect class="sp-plateau" x="${BUREAU_AVANT}" y="${PLATEAU}" width="${BUREAU_ARRIERE - BUREAU_AVANT}" height="7" rx="2"/>
  </g>
  <image href="illustrations/poste-figure.webp" x="${FX}" y="${FY}" width="${246 * S}" height="${411 * S}"/>
  <g class="sp-ecran">
    <rect class="sp-clavier" x="${BUREAU_AVANT + 14}" y="${PLATEAU - 5}" width="58" height="5" rx="2"/>
    <path class="sp-socle" d="M${ECRAN_X - 6} ${PLATEAU} h46 l-4 -5 h-38 Z"/>
    <rect class="sp-tige" x="${ECRAN_X + 12}" y="${ECRAN_BAS - 30}" width="9" height="${PLATEAU - ECRAN_BAS + 26}" rx="2"/>
    <rect class="sp-dalle" x="${ECRAN_X}" y="${ECRAN_HAUT}" width="13" height="${ECRAN_BAS - ECRAN_HAUT}" rx="3"/>
    <rect class="sp-dalle-face" x="${ECRAN_X}" y="${ECRAN_HAUT + 3}" width="3" height="${ECRAN_BAS - ECRAN_HAUT - 6}" rx="1.5"/>
  </g>
  <g class="sp-reperes">
    <path d="M${ox + 6} ${oy} H${ECRAN_X - 3}" class="sp-regard"/>
    <path d="M${ox + 6} ${oy} L${ECRAN_X - 3} ${centreEcran}" class="sp-regard"/>
    <path d="M${ox + 30} ${oy} A 24 24 0 0 1 ${ox + 6 + 24 * Math.cos(Math.atan2(centreEcran - oy, ECRAN_X - 3 - ox - 6))} ${oy + 24 * Math.sin(Math.atan2(centreEcran - oy, ECRAN_X - 3 - ox - 6))}" class="sp-angle"/>
    <path d="M${NEZ_X + 4} ${ECRAN_HAUT - 30} H${ECRAN_X - 2} M${NEZ_X + 4} ${ECRAN_HAUT - 36} v12 M${ECRAN_X - 2} ${ECRAN_HAUT - 36} v12" class="sp-cote"/>
    <text x="${(NEZ_X + ECRAN_X) / 2 + 14}" y="${ECRAN_HAUT - 38}" class="sp-texte">50 à 70 cm</text>
    <text x="${ox + 18}" y="${oy + 36}" class="sp-texte sp-petit">15 à 20°</text>
    <path d="M${PIEDS[0] - 30} ${SOL + 0.5} H${PIEDS[0] + 22}" class="sp-sol"/>
  </g>
  ${appel(1, (NEZ_X + ECRAN_X) / 2 - 40, ECRAN_HAUT - 42, "ecran")}
  ${appel(2, ECRAN_X + 34, ECRAN_HAUT + 4, "ecran")}
  ${appel(3, COUDE[0], COUDE[1], "siege")}
  ${appel(4, LOMBAIRES[0] - 26, LOMBAIRES[1] + 6, "siege")}
  ${appel(5, CUISSE[0], CUISSE[1], "siege")}
  ${appel(6, PIEDS[0] + 36, PIEDS[1] - 4, "siege")}
</svg>`;
}
