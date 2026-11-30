// @ts-nocheck
// Rendu SVG du schéma du poste de travail (silhouette générée depuis un squelette), repris de la maquette.
// Illustrations d'Horizon : dessins originaux, plats, aux contours organiques.
// Un squelette (points articulaires) est habillé de segments à profil anatomique (avant et arrière
// différents : mollet, fessier, buste), lissés en courbes. Personnage : carré court, brassière
// orange, legging bleu nuit, pieds nus ; fond clair et ombre douce au sol.
// Profil : la personne regarde vers la droite ; les membres du côté opposé sont un peu plus sombres.
(function (global) {
  let numero = 0;
  const f = (n) => +n.toFixed(2);
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
  const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
  const mul = (a, k) => [a[0] * k, a[1] * k];
  const len = (a) => Math.hypot(a[0], a[1]);
  const unit = (a) => mul(a, 1 / (len(a) || 1));
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const perp = (u) => [-u[1], u[0]];
  const avantDe = (u) => [u[1], -u[0]]; // côté « avant » d'un os orienté vers l'extrémité
  const tourne = (u, deg) => {
    const r = (deg * Math.PI) / 180;
    return [u[0] * Math.cos(r) - u[1] * Math.sin(r), u[0] * Math.sin(r) + u[1] * Math.cos(r)];
  };
  const pt = (p) => `${f(p[0])},${f(p[1])}`;
  const disque = (c, r) => `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(r)}"/>`;

  function lisseOuvert(points) {
    let d = "";
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[i - 1] || points[i];
      const p1 = points[i];
      const p2 = points[i + 1];
      const p3 = points[i + 2] || p2;
      d += ` C${pt(add(p1, mul(sub(p2, p0), 1 / 6)))} ${pt(sub(p2, mul(sub(p3, p1), 1 / 6)))} ${pt(p2)}`;
    }
    return d;
  }
  function lisseFerme(points) {
    const n = points.length;
    let d = `M${pt(points[0])}`;
    for (let i = 0; i < n; i++) {
      const p0 = points[(i - 1 + n) % n];
      const p1 = points[i];
      const p2 = points[(i + 1) % n];
      const p3 = points[(i + 2) % n];
      d += ` C${pt(add(p1, mul(sub(p2, p0), 1 / 6)))} ${pt(sub(p2, mul(sub(p3, p1), 1 / 6)))} ${pt(p2)}`;
    }
    return `<path d="${d} Z"/>`;
  }

  // Profil : liste [t, rayon], interpolation douce.
  function rayon(table, t) {
    if (t <= table[0][0]) return table[0][1];
    for (let i = 1; i < table.length; i++) {
      if (t <= table[i][0]) {
        const [t0, r0] = table[i - 1];
        const [t1, r1] = table[i];
        let x = (t - t0) / (t1 - t0);
        x = x * x * (3 - 2 * x);
        return r0 + (r1 - r0) * x;
      }
    }
    return table[table.length - 1][1];
  }

  // Segment organique de a vers b, profils avant et arrière, limité à [t0, t1].
  function segment(a, b, avant, arriere, t0 = 0, t1 = 1) {
    const u = unit(sub(b, a));
    const fr = avantDe(u);
    const cote1 = [];
    const cote2 = [];
    const n = 12;
    for (let i = 0; i <= n; i++) {
      const t = t0 + ((t1 - t0) * i) / n;
      const c = lerp(a, b, t);
      cote1.push(add(c, mul(fr, rayon(avant, t))));
      cote2.push(add(c, mul(fr, -rayon(arriere, t))));
    }
    const d = `M${pt(cote1[0])}${lisseOuvert(cote1)} L${pt(cote2[n])}${lisseOuvert(cote2.reverse())} Z`;
    const ra = (rayon(avant, t0) + rayon(arriere, t0)) / 2;
    const rb = (rayon(avant, t1) + rayon(arriere, t1)) / 2;
    const ca = add(lerp(a, b, t0), mul(fr, (rayon(avant, t0) - rayon(arriere, t0)) / 2));
    const cb = add(lerp(a, b, t1), mul(fr, (rayon(avant, t1) - rayon(arriere, t1)) / 2));
    return `<path d="${d}"/>` + disque(ca, ra) + disque(cb, rb);
  }

  // Profils anatomiques (unités ≈ cm, personnage d'environ 170)
  const P = {
    cuisse: { avant: [[0, 8.6], [0.3, 9], [0.72, 7], [1, 5.3]], arriere: [[0, 10.6], [0.18, 9.8], [0.55, 7.6], [0.85, 5.8], [1, 5.2]] },
    cuisseFace: { avant: [[0, 9.4], [0.4, 8.4], [0.8, 6.2], [1, 5.4]], arriere: [[0, 9.4], [0.4, 8.4], [0.8, 6.2], [1, 5.4]] },
    jambe: { avant: [[0, 5], [0.3, 4.7], [0.85, 3], [1, 2.7]], arriere: [[0, 5], [0.22, 6.6], [0.48, 5.8], [0.85, 3.2], [1, 2.8]] },
    jambeFace: { avant: [[0, 5.1], [0.26, 6], [0.85, 3.2], [1, 2.8]], arriere: [[0, 5.1], [0.26, 6], [0.85, 3.2], [1, 2.8]] },
    bras: { avant: [[0, 5.4], [0.38, 4.6], [1, 3.4]], arriere: [[0, 5.9], [0.32, 5.1], [1, 3.4]] },
    avantBras: { avant: [[0, 3.4], [0.26, 3.9], [1, 2.4]], arriere: [[0, 3.4], [0.26, 4], [1, 2.4]] },
    main: { avant: [[0, 2.4], [0.38, 3], [0.82, 2.4], [1, 1.5]], arriere: [[0, 2.4], [0.38, 2.9], [0.82, 2.3], [1, 1.5]] },
    cou: { avant: [[0, 4.4], [1, 3.8]], arriere: [[0, 4.8], [1, 4]] },
  };

  function bras(p, face) {
    if (!p) return "";
    const [e, c, m] = p;
    const dir = p[3] ? unit(sub(p[3], m)) : unit(sub(m, c));
    const bout = add(m, mul(dir, 8.5));
    const pouce = add(add(m, mul(dir, 2.6)), mul(tourne(dir, -60), 3.6));
    return (
      segment(e, c, P.bras.avant, P.bras.arriere) +
      segment(c, m, P.avantBras.avant, P.avantBras.arriere) +
      segment(m, bout, P.main.avant, P.main.arriere) +
      segment(add(m, mul(dir, 1.4)), pouce, [[0, 1.5], [1, 1.1]], [[0, 1.5], [1, 1.1]])
    );
  }

  // Jambe : legging jusqu'au-dessus de la cheville, puis peau et pied nu.
  function jambe(p, face, sol) {
    if (!p) return { legging: "", peau: "" };
    const [h, g, ch, o] = p;
    const pc = face ? P.cuisseFace : P.cuisse;
    const pj = face ? P.jambeFace : P.jambe;
    const legging = segment(h, g, pc.avant, pc.arriere) + segment(g, ch, pj.avant, pj.arriere, 0, 0.86);
    let peau = segment(g, ch, pj.avant, pj.arriere, 0.84, 1);
    if (o) peau += pied(ch, o, face, sol);
    return { legging, peau };
  }

  function pied(a, o, face, sol) {
    const sx = Math.sign(o[0] - a[0]) || 1;
    if (face) {
      const bas = Math.min(sol - 0.5, a[1] + 7);
      return segment(a, [a[0] + sx * 0.8, bas - 2.2], [[0, 2.5], [1, 3.4]], [[0, 2.5], [1, 3.4]]) + `<ellipse cx="${f(a[0] + sx * 1.4)}" cy="${f(bas - 1.8)}" rx="4.1" ry="2.6"/>`;
    }
    const aPlat = o[1] >= sol - 6;
    if (aPlat) {
      const F = sol - 0.3;
      const pts = [
        [a[0] - 2.4 * sx, a[1] - 1.2],
        [a[0] - 3.6 * sx, F - 4.6],
        [a[0] - 3 * sx, F - 0.7],
        [a[0] + 3 * sx, F],
        [a[0] + 10 * sx, F],
        [a[0] + 14.2 * sx, F - 0.6],
        [a[0] + 14 * sx, F - 2.6],
        [a[0] + 9.5 * sx, F - 4],
        [a[0] + 3 * sx, a[1] + 1.4],
        [a[0] + 0.5 * sx, a[1] - 2.2],
      ];
      return lisseFerme(pts);
    }
    // pied tendu ou sur la pointe : forme orientée de la cheville aux orteils
    const fdir = unit(sub(o, a));
    const s = perp(fdir).map((v) => v * sx * -1);
    const L = Math.max(11, len(sub(o, a)) + 2);
    const q = (x, y) => add(add(a, mul(fdir, x)), mul(s, y));
    return lisseFerme([q(-2.4, -2), q(-3.6, 1.6), q(-2.4, 3.6), q(3, 3.4), q(L * 0.7, 3), q(L, 1.6), q(L - 0.6, -0.4), q(L * 0.6, -1.4), q(2.5, -2.6)]);
  }

  // Torse : profils avant et arrière le long du dos (bassin → cou)
  const TORSE = {
    profil: { avant: [[0, 9.6], [0.22, 8.4], [0.44, 7.8], [0.6, 11.4], [0.72, 11.8], [0.86, 9.6], [1, 7.2]], arriere: [[0, 13.8], [0.1, 13], [0.3, 9.6], [0.48, 8.4], [0.7, 9.4], [0.9, 10.2], [1, 8.2]] },
    face: { avant: [[0, 14], [0.18, 13.2], [0.45, 10], [0.64, 11.6], [0.8, 14.2], [0.93, 16.2], [1, 8.4]], arriere: [[0, 14], [0.18, 13.2], [0.45, 10], [0.64, 11.6], [0.8, 14.2], [0.93, 16.2], [1, 8.4]] },
  };
  function torse(p) {
    const face = p.vue === "face";
    const B = p.bassin;
    const C = p.cou;
    const D = p.dos;
    const point = (t) => (D ? add(add(mul(B, (1 - t) * (1 - t)), mul(D, 2 * (1 - t) * t)), mul(C, t * t)) : lerp(B, C, t));
    const tangente = (t) => unit(D ? add(mul(sub(D, B), 2 * (1 - t)), mul(sub(C, D), 2 * t)) : sub(C, B));
    const T = TORSE[face ? "face" : "profil"];
    const bande = (t0, t1, n = 14) => {
      const av = [];
      const ar = [];
      for (let i = 0; i <= n; i++) {
        const t = t0 + ((t1 - t0) * i) / n;
        const nrm = perp(tangente(t));
        av.push(add(point(t), mul(nrm, rayon(T.avant, t))));
        ar.push(add(point(t), mul(nrm, -rayon(T.arriere, t))));
      }
      return `<path d="M${pt(av[0])}${lisseOuvert(av)} L${pt(ar[n])}${lisseOuvert(ar.reverse())} Z"/>`;
    };
    const n1 = perp(tangente(1));
    const n0 = perp(tangente(0));
    const epaules = face ? segment(add(C, mul(n1, -10.5)), add(C, mul(n1, 10.5)), [[0, 6.2], [1, 6.2]], [[0, 6.2], [1, 6.2]]) : disque(add(C, mul(n1, -0.6)), 8);
    const bassin = face ? segment(add(B, [-4, 2]), add(B, [4, 2]), [[0, 10.6], [1, 10.6]], [[0, 10.6], [1, 10.6]]) : disque(add(B, mul(n0, -2.6)), 11);
    return {
      peau: bande(0, 1) + epaules,
      haut: bande(0.54, 0.86),
      legging: bande(0, 0.3) + bassin,
    };
  }

  // Tête : ovale, cou fin, carré court avec frange, oreille.
  function tete(p) {
    const face = p.vue === "face";
    const axeCou = unit(sub(p.tete, p.cou));
    // De profil, la tête reste droite quand le cou est à peu près vertical (regard à l'horizontale).
    const axe = !face && axeCou[1] < -0.5 ? unit(lerp(axeCou, [0, -1], 0.85)) : axeCou;
    const avant = perp(axe); // vers la droite quand la tête est droite : le visage regarde dans le sens du corps
    const centre = add(add(p.cou, mul(axeCou, 9.5)), mul(axe, face ? 8.5 : 8));
    const at = (x, y) => add(add(centre, mul(avant, x)), mul(axe, y));
    const angle = (Math.atan2(axe[1], axe[0]) * 180) / Math.PI + 90;
    const ell = (c, rx, ry) => `<ellipse cx="${f(c[0])}" cy="${f(c[1])}" rx="${rx}" ry="${ry}" transform="rotate(${f(angle)} ${f(c[0])} ${f(c[1])})"/>`;
    const cou = segment(p.cou, add(add(p.cou, mul(axeCou, 9)), mul(axe, 3)), P.cou.avant, P.cou.arriere);
    if (face) {
      const visage = ell(at(0, -1), 7.4, 9.2) + lisseFerme([at(-4.6, -6.5), at(0, -10.2), at(4.6, -6.5), at(0, -8)]);
      const cheveux =
        lisseFerme([at(-9, -4.5), at(-9.6, 2), at(-7.6, 7.6), at(0, 10.2), at(7.6, 7.6), at(9.6, 2), at(9, -4.5), at(7, -6.8), at(6.2, -1), at(4.8, 4.6), at(-1, 5.6), at(-5.6, 3.4), at(-6.4, -1), at(-7, -6.8)]);
      const oreilles = ell(at(-7.4, -1.6), 1.6, 2.4) + ell(at(7.4, -1.6), 1.6, 2.4);
      return { cou, visage: visage + oreilles, cheveux, devant: "" };
    }
    // profil : crâne, visage (front, nez, menton), carré sur l'arrière, frange
    const visage = lisseFerme([at(-6.5, 7.2), at(1, 9.4), at(6, 6), at(7.2, 1.8), at(7.6, -0.6), at(9.4, -3.4), at(7.8, -4.6), at(7.8, -6.4), at(6.2, -8.8), at(2.4, -9.6), at(-3, -7.4), at(-7.4, -1)]);
    const cheveux = lisseFerme([at(-1.6, 10), at(4.6, 9.2), at(8, 5.6), at(5.4, 4.6), at(3.4, 6.4), at(0.4, 4.8), at(-0.6, 0), at(-1, -6.4), at(-3.2, -8.8), at(-7.6, -7.4), at(-9.4, -2), at(-8.6, 5)]);
    const oreille = ell(at(-0.8, -0.8), 1.5, 2.4);
    return { cou, visage, cheveux, devant: oreille };
  }

  // Décors
  const rect = (x, y, w, h, r, cls, extra = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" class="${cls}"${extra}/>`;
  const decors = {
    chaiseProfil: () => rect(46, 60, 7, 58, 3.5, "ill-chaise-2", ` transform="rotate(-6 50 118)"`) + rect(57, 124, 3.5, 58, 1.75, "ill-chaise-2") + rect(102, 124, 3.5, 58, 1.75, "ill-chaise-2") + rect(50, 116, 62, 8, 4, "ill-chaise"),
    chaiseFace: () => rect(72, 62, 56, 52, 7, "ill-chaise-2") + rect(69, 126, 3.5, 56, 1.75, "ill-chaise-2") + rect(127.5, 126, 3.5, 56, 1.75, "ill-chaise-2") + rect(63, 118, 74, 9, 4.5, "ill-chaise"),
    sol: () => "",
    bureau: (x = 120, y = 96) => rect(x, y - 4, 200 - x, 6, 2, "ill-bureau") + rect(184, y + 2, 4, 182 - y - 2, 2, "ill-chaise-2"),
  };

  function silhouette(p) {
    const id = `hz${++numero}`;
    const face = p.vue === "face";
    const sol = p.sol || 182;
    const jL = jambe(p.jambeLoin, face, sol);
    const jP = jambe(p.jambePres, face, sol);
    const tr = torse(p);
    const te = tete(p);
    const loin = face ? "" : "-loin";
    const decor = (p.decor || []).map((d) => (typeof d === "string" ? decors[d]() : decors[d[0]](...d.slice(1)))).join("") + (p.decorSvg || "");
    const medaillon = p.medaillon !== false;
    const pieds = [p.jambePres, p.jambeLoin].filter(Boolean).map((j) => j[2]);
    const solX = pieds.length ? pieds.reduce((s, q) => s + q[0], 0) / pieds.length : 100;
    // v : volume (articulations fondues, ombre et lumière internes) ; p : idem, plus une ombre portée qui détache le membre
    const g = (cls, c, filtre = "v") => (c ? `<g class="${cls}"${filtre ? ` filter="url(#${id}-${filtre})"` : ""}>${c}</g>` : "");
    const croiseJambe = p.croise === "jambe";
    const personnage =
      g(`ill-legging${loin}`, jL.legging) +
      g(`ill-peau${loin}`, jL.peau) +
      g(`ill-peau${loin}`, bras(p.brasLoin, face), "p") +
      (croiseJambe ? "" : g("ill-legging", jP.legging) + g("ill-peau", jP.peau)) +
      g("ill-peau", tr.peau + te.cou + te.visage) +
      g("ill-haut", tr.haut) +
      g("ill-legging", tr.legging) +
      g("ill-cheveux", te.cheveux) +
      g("ill-peau-loin", te.devant, "") +
      (croiseJambe ? g("ill-legging", jP.legging, "p") + g("ill-peau", jP.peau, "p") : "") +
      g("ill-peau", bras(p.brasPres, face), "p");
    const ombre = p.ombreSol === false ? "" : `<ellipse cx="${f(solX + 3)}" cy="${sol + 1}" rx="${(p.ombreLarge || 34) + 4}" ry="4.6" fill="url(#${id}-o)"/>`;
    const fond = medaillon ? `<circle cx="100" cy="100" r="96" class="ill-fond"/>` : "";
    const volume = (ombrePortee) =>
      `<feGaussianBlur in="SourceGraphic" stdDeviation="1.15" result="b"/>` +
      `<feColorMatrix in="b" type="matrix" values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 18 -8" result="forme"/>` +
      `<feOffset in="forme" dx="-2.6" dy="-2.2" result="d1"/><feComposite in="forme" in2="d1" operator="out" result="c1"/>` +
      `<feGaussianBlur in="c1" stdDeviation="1.5" result="c1f"/><feComposite in="c1f" in2="forme" operator="in" result="c1i"/>` +
      `<feFlood flood-color="#1b1020" flood-opacity="0.2"/><feComposite in2="c1i" operator="in" result="ombre"/>` +
      `<feOffset in="forme" dx="2" dy="2.2" result="d2"/><feComposite in="forme" in2="d2" operator="out" result="c2"/>` +
      `<feGaussianBlur in="c2" stdDeviation="1.4" result="c2f"/><feComposite in="c2f" in2="forme" operator="in" result="c2i"/>` +
      `<feFlood flood-color="#ffffff" flood-opacity="0.2"/><feComposite in2="c2i" operator="in" result="lumiere"/>` +
      (ombrePortee
        ? `<feOffset in="forme" dx="1.8" dy="2.2" result="po"/><feGaussianBlur in="po" stdDeviation="1.4" result="pof"/>` +
          `<feFlood flood-color="#5a2d18" flood-opacity="0.42"/><feComposite in2="pof" operator="in" result="portee"/>` +
          `<feMerge><feMergeNode in="portee"/><feMergeNode in="forme"/><feMergeNode in="ombre"/><feMergeNode in="lumiere"/></feMerge>`
        : `<feMerge><feMergeNode in="forme"/><feMergeNode in="ombre"/><feMergeNode in="lumiere"/></feMerge>`);
    const defs =
      `<defs><radialGradient id="${id}-o"><stop offset="0" class="ill-ombre-0"/><stop offset="1" class="ill-ombre-1"/></radialGradient>` +
      `<filter id="${id}-v" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB">${volume(false)}</filter>` +
      `<filter id="${id}-p" x="-10%" y="-10%" width="125%" height="125%" color-interpolation-filters="sRGB">${volume(true)}</filter>` +
      (medaillon ? `<clipPath id="${id}-m"><circle cx="100" cy="100" r="96"/></clipPath>` : "") +
      `</defs>`;
    const contenu = fond + ombre + decor + personnage + (p.extra || "");
    return `<svg viewBox="${p.vb || "0 0 200 200"}" class="silhouette" aria-hidden="true" focusable="false">${defs}${medaillon ? `<g clip-path="url(#${id}-m)">${contenu}</g>` : contenu}</svg>`;
  }

  const jambesFace = { jambeLoin: [[91, 116], [88, 127], [86, 174], [84, 181]], jambePres: [[109, 116], [112, 127], [114, 174], [116, 181]] };
  const jambesAssisProfil = { jambeLoin: [[74, 110], [114, 111], [115, 172], [129, 181]], jambePres: [[77, 110], [118, 112], [120, 173], [134, 181]] };
  const jambesDebout = { jambeLoin: [[94, 104], [93, 142], [92, 174], [106, 181]], jambePres: [[97, 104], [99, 142], [99, 174], [113, 181]] };
  const fleche = (d) => `<path d="${d}" class="ill-fleche"/>`;
  const assisProfil = { decor: ["chaiseProfil"], tete: [93, 40], cou: [84, 60], bassin: [76, 110], ...jambesAssisProfil, ombreLarge: 38 };
  const assisFace = { vue: "face", decor: ["chaiseFace"], tete: [100, 44], cou: [100, 63], bassin: [100, 112], ...jambesFace, ombreLarge: 42 };
  const brasRepos = { brasLoin: [[82, 66], [85, 92], [106, 101]], brasPres: [[84, 66], [88, 92], [110, 102]] };

  const POSES = {
    assis: { ...assisProfil, ...brasRepos },
    epaules: { ...assisProfil, ...brasRepos, extra: fleche("M66 42 A 18 18 0 1 1 60 68 m-1 -9 l1 9 l8 -4") },
    nuque: { ...assisFace, tete: [110, 47], brasLoin: [[85, 68], [79, 95], [77, 122]], brasPres: [[115, 68], [121, 95], [112, 116]] },
    menton: { ...assisProfil, tete: [89, 41], ...brasRepos, extra: fleche("M124 40 H110 m6 -6 l-6 6 l6 6") },
    brasCroise: { ...assisFace, croise: "bras", brasLoin: [[86, 68], [80, 91], [97, 79]], brasPres: [[114, 68], [96, 77], [74, 79]] },
    inclinaisonLaterale: { ...assisFace, tete: [83, 44], cou: [90, 63], dos: [101, 86], brasLoin: [[78, 67], [70, 93], [74, 116]], brasPres: [[104, 60], [110, 34], [94, 19]] },
    torsion: { ...assisFace, croise: "bras", tete: [103, 44], brasLoin: [[112, 64], [125, 84], [129, 103]], brasPres: [[89, 65], [95, 92], [110, 118]], extra: fleche("M78 22 Q100 10 122 20 m-8 -7 l8 7 l-10 3") },
    dosRond: { ...assisProfil, tete: [108, 79], cou: [97, 70], dos: [66, 76], brasLoin: [[95, 74], [104, 96], [114, 108]], brasPres: [[97, 74], [107, 96], [118, 109]] },
    flexionAvant: { ...assisProfil, tete: [128, 124], cou: [117, 104], dos: [100, 80], brasLoin: [[115, 108], [126, 132], [130, 156]], brasPres: [[117, 108], [129, 132], [134, 157]] },
    poignets: { ...assisProfil, brasLoin: [[82, 66], [106, 72], [129, 74]], brasPres: [[84, 66], [110, 66], [132, 66], [135, 78]] },
    figure4: {
      ...assisFace, croise: "jambe",
      jambeLoin: [[91, 116], [88, 127], [86, 174], [84, 181]], jambePres: [[109, 116], [142, 106], [94, 120], [86, 116]],
      brasLoin: [[86, 68], [86, 96], [95, 116]], brasPres: [[114, 68], [129, 91], [136, 106]],
    },
    poitrine: { decor: ["sol"], tete: [103, 37], cou: [100, 56], dos: [108, 80], bassin: [96, 104], ...jambesDebout, brasLoin: [[96, 60], [78, 78], [67, 94]], brasPres: [[98, 60], [80, 79], [69, 96]] },
    ischios: {
      decor: ["sol", ["bureau", 158, 98]], tete: [143, 93], cou: [126, 97], bassin: [82, 104], ombreLarge: 30,
      jambeLoin: [[80, 104], [80, 142], [80, 174], [94, 181]], jambePres: [[83, 104], [84, 142], [84, 174], [98, 181]],
      brasLoin: [[124, 100], [140, 100], [155, 98]], brasPres: [[126, 100], [143, 100], [159, 98]],
    },
    fente: {
      decor: ["sol"], tete: [98, 42], cou: [96, 60], bassin: [94, 108], ombreLarge: 46,
      jambeLoin: [[96, 108], [124, 128], [122, 174], [136, 181]], jambePres: [[92, 108], [70, 138], [51, 166], [58, 180]],
      brasLoin: [[94, 64], [82, 86], [93, 102]], brasPres: [[96, 64], [84, 86], [95, 103]],
    },
    mollet: {
      decor: ["sol", ["bureau", 136, 96]], tete: [121, 46], cou: [114, 62], bassin: [99, 104], ombreLarge: 42,
      jambeLoin: [[101, 104], [119, 138], [117, 174], [131, 181]], jambePres: [[97, 104], [78, 140], [60, 174], [74, 181]],
      brasLoin: [[112, 66], [123, 82], [133, 93]], brasPres: [[114, 66], [126, 82], [137, 93]],
    },
    pointes: {
      decor: ["sol", ["bureau", 122, 96]], tete: [100, 33], cou: [98, 52], bassin: [96, 100],
      jambeLoin: [[94, 100], [93, 138], [92, 168], [101, 181]], jambePres: [[97, 100], [99, 138], [99, 169], [108, 181]],
      brasLoin: [[96, 56], [101, 80], [118, 91]], brasPres: [[98, 56], [104, 80], [122, 91]],
      extra: fleche("M74 170 V146 m-6 7 l6 -7 l6 7"),
    },
    extensionDos: { decor: ["sol"], tete: [84, 40], cou: [89, 58], dos: [106, 80], bassin: [98, 104], jambeLoin: [[96, 104], [95, 142], [94, 174], [108, 181]], jambePres: [[99, 104], [101, 142], [101, 174], [115, 181]], brasLoin: [[88, 62], [72, 78], [83, 98]], brasPres: [[90, 62], [74, 79], [85, 99]] },
    elastique: {
      vue: "face", decor: ["sol"], tete: [100, 36], cou: [100, 55], bassin: [100, 104], ombreLarge: 28,
      jambeLoin: [[92, 106], [90, 142], [90, 174], [88, 181]], jambePres: [[108, 106], [110, 142], [110, 174], [112, 181]],
      brasLoin: [[87, 59], [64, 65], [43, 61]], brasPres: [[113, 59], [136, 65], [157, 61]],
      extra: `<polyline points="40,61 94,182 106,182 160,61" class="ill-elastique"/>`,
    },
    leverChaise: {
      decor: ["chaiseProfil"], tete: [116, 50], cou: [106, 67], bassin: [78, 108], ombreLarge: 36,
      jambeLoin: [[76, 108], [112, 117], [106, 174], [120, 181]], jambePres: [[79, 108], [116, 118], [110, 175], [124, 181]],
      brasLoin: [[104, 71], [126, 77], [146, 75]], brasPres: [[106, 71], [128, 76], [148, 73]],
      extra: fleche("M160 132 V108 m-6 7 l6 -7 l6 7"),
    },
    gainage: {
      decor: ["sol", ["bureau", 152, 106]], tete: [135, 56], cou: [122, 70], bassin: [87, 105], ombreSol: false,
      jambeLoin: [[85, 106], [55, 136], [26, 168], [33, 177]], jambePres: [[88, 106], [58, 135], [29, 168], [36, 177]],
      brasLoin: [[120, 72], [137, 89], [153, 105]], brasPres: [[122, 72], [140, 88], [157, 105]],
    },
    respiration: { ...assisFace, brasLoin: [[85, 67], [78, 94], [89, 117]], brasPres: [[115, 67], [122, 94], [111, 117]] },
  };
  Object.assign(POSES, {
    omoplates: { ...assisProfil, brasLoin: [[82, 66], [68, 85], [89, 91]], brasPres: [[84, 66], [70, 86], [91, 92]], extra: fleche("M58 100 H44 m6 -6 l-6 6 l6 6") },
    elevations: { ...POSES.elastique, extra: fleche("M26 80 Q28 64 38 57 m-9 -1 l9 1 l-2 9") + fleche("M174 80 Q172 64 162 57 m9 -1 l-9 1 l2 9") },
    pompesBureau: { ...POSES.gainage, extra: fleche("M104 42 l-12 12 m0 -9 v9 h9") },
  });

  const appel = (n, x, y, groupe) =>
    `<g class="appel" data-groupe="${groupe}"><circle cx="${x}" cy="${y}" r="10"/><text x="${x}" y="${y + 4.5}" text-anchor="middle">${n}</text></g>`;
  POSES.poste = {
    vb: "0 0 300 200",
    medaillon: false,
    sol: 186,
    ombreLarge: 58,
    decorSvg:
      `<rect x="0" y="0" width="300" height="200" rx="16" class="ill-fond"/>` +
      `<line x1="10" y1="186.5" x2="290" y2="186.5" class="ill-ligne-sol"/>` +
      rect(44, 58, 8, 52, 4, "ill-chaise-2", ` transform="rotate(-7 48 110)"`) +
      `<ellipse cx="55" cy="99" rx="4.5" ry="9.5" class="ill-chaise"/>` +
      rect(80, 124, 4.5, 43, 2, "ill-chaise-2") +
      rect(54, 166, 58, 4.5, 2.25, "ill-chaise-2") +
      `<circle cx="58" cy="177" r="4" class="ill-chaise-2"/><circle cx="108" cy="177" r="4" class="ill-chaise-2"/>` +
      rect(50, 116, 62, 8, 4, "ill-chaise") +
      rect(62, 97, 34, 4.5, 2.25, "ill-chaise") +
      rect(88, 101, 3.5, 15, 1.75, "ill-chaise-2") +
      rect(112, 98, 180, 6, 2, "ill-bureau") +
      rect(282, 104, 4, 82, 2, "ill-chaise-2") +
      rect(116, 93, 34, 4.5, 2, "ill-clavier") +
      rect(195, 38, 8, 46, 2, "ill-ecran") +
      rect(197.5, 84, 3.5, 10, 1, "ill-chaise-2") +
      rect(187, 94, 24, 3.5, 1.75, "ill-chaise-2") +
      `<line x1="102" y1="38" x2="195" y2="38" class="ill-repere"/>` +
      `<line x1="102" y1="38" x2="195" y2="62" class="ill-regard"/>` +
      `<path d="M102 22 H195 M102 17 v10 M195 17 v10" class="ill-cote"/>`,
    tete: [93, 40], cou: [84, 60], bassin: [76, 110],
    jambeLoin: [[74, 110], [114, 111], [115, 177], [129, 185]], jambePres: [[77, 110], [118, 112], [120, 178], [134, 185]],
    brasLoin: [[82, 66], [87, 92], [116, 94]], brasPres: [[84, 66], [90, 93], [120, 95]],
    extra: appel(1, 149, 12, "ecran") + appel(2, 220, 40, "ecran") + appel(3, 112, 76, "siege") + appel(4, 28, 92, "siege") + appel(5, 98, 146, "siege") + appel(6, 152, 172, "siege"),
  };

  global.Silhouettes = { silhouette, POSES };
})(window);

export const { silhouette, POSES } = window.Silhouettes;
