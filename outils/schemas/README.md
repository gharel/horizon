# Schémas des postures

Outils hors application (Node 24, qui exécute le TypeScript directement ; spec 005, ADR 0006).

| Commande | Rôle |
| --- | --- |
| `node outils/schemas/poses.ts` | Écrit `src/schemas.json` à partir des poses de `poses.ts` ; les retouches reportées (`reportes.json`) priment |
| `node outils/schemas/planche.ts [sortie.html] [id …]` | Planche HTML de tous les schémas, pour les relire d’un coup d’œil |
| `node outils/schemas/appliquer.ts <horizon-schemas-AAAA-MM-JJ.json> [id …]` | Reporte les schémas exportés de l’appli (Réglages, Données) : ils deviennent les schémas d’origine |
| `node outils/schemas/appliquer.ts --retirer <id …>` | Rend la pose écrite dans `poses.ts` |
| `node outils/schemas/reference.ts <dossier> [id …]` | Une référence SVG 1024 × 768 par schéma |
| `python outils/schemas/png.py <dossier>` | Convertit ces SVG en PNG (PyMuPDF), pour la génération d’image locale |

Angles dans `poses.ts` : angle absolu de chaque segment, 0 vers le bas, 90 vers l’avant (droite de l’image), 180 vers le haut. Après tout changement : `npm test` (schémas valides et dans l’amplitude).
