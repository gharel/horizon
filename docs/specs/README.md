# Specs

Une fonctionnalité = une spec courte, validée par l’utilisateur avant les tests et le code. Nom : `NNN-nom-court.md` (`001-fondations.md`, `002-regard-au-loin.md`…), un lot du plan par spec.

## Modèle

```markdown
# NNN : titre

- Statut : proposée | validée | en cours | livrée (date)
- Lot : N (docs/PLAN.md § 11)

## Contexte

Pourquoi, pour qui, en deux ou trois phrases. Sources de docs/RECHERCHE.md si un réglage ou un conseil est en jeu.

## Critères d’acceptation

- [ ] Vérifiable par un test ou une manipulation décrite (entrée, action, résultat attendu).
- [ ] …

## Vérification

Tests automatiques prévus (cœur, interface) et vérifications manuelles (détection, multi-écrans, lecteur d’écran).

## Hors périmètre

Ce qui n’est volontairement pas fait ici.

## Notes de livraison

Choix faits en route, mesures (mémoire, CPU, délais), ce qui n’a pas pu être vérifié.
```
