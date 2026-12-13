# ADR 0006 : nouvelles illustrations générées par IA locale à partir des schémas

- Statut : **accepté** (13 décembre 2026, choix de l’utilisateur)
- Contexte : `docs/specs/005-schemas-postures.md` ; règle « Illustrations » d’`AGENTS.md`

## Contexte

Les 30 médaillons ont été fournis par le porteur du projet. Pour corriger une pose ou illustrer une nouvelle posture, il faut pouvoir produire une image dans le même style. Les schémas de la spec 005 donnent la pose exacte, retouchée dans l’appli.

## Options

1. **Attendre de nouvelles images fournies** : rien ne change, mais aucune posture ne peut être corrigée ou ajoutée sans elles.
2. **Génération d’image en ligne** : envoie le schéma à un tiers, licence des images incertaine. Écartée.
3. **Génération locale** (Invoke et FLUX, comme pour Fonte), guidée par le schéma rendu en PNG et par un médaillon existant comme référence de style. **Retenue.**

## Décision

- Une illustration se génère sur le poste du développeur, jamais dans l’appli ni en ligne, à partir de la référence de `outils/schemas/reference.ts` (pose) et du style des médaillons (même personnage : carré court brun, brassière bleu ciel, legging gris, pieds nus, disque gris clair, fond transparent, WebP 480 × 480).
- Chaque image est relue une à une par le porteur du projet avant d’entrer dans `public/illustrations/` ; une image refusée n’entre pas. Rien n’est généré sans demande.
- Le serveur Invoke lancé pour la génération est arrêté et sa racine temporaire supprimée dès la fin.

## Conséquences

- La règle « Illustrations » d’`AGENTS.md` accepte ces images en plus des médaillons fournis, dans le même style.
- Une pose corrigée passe par l’éditeur, l’export, `outils/schemas/appliquer.ts`, puis la référence et la génération.
