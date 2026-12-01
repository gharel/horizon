# 001 : voix guidée pour Méditer

- Statut : en cours (textes à valider par l’utilisateur)
- Lot : 5 (docs/PLAN.md § 11), suite de l’écran Méditer

## Contexte

Les pauses de pleine conscience se font souvent les yeux fermés : des consignes écrites ne suffisent pas. Une voix féminine douce, posée, chaleureuse et dynamique les guide, sous-titrée à l’écran. Présentées comme des pauses de calme, pas comme des soins ; la consigne d’arrêter si un inconfort monte reste affichée (`docs/RECHERCHE.md` § 12). Choix techniques : ADR 0005.

## Critères d’acceptation

- [ ] Les trois pratiques (pause de trois minutes, scan du corps, regard posé) sont guidées par 9 à 13 phrases chacune, au vouvoiement, sans formule genrée ni promesse de soin.
- [ ] En 1, 3 ou 5 min, les phrases sont les mêmes ; seuls les silences changent. En 1 min, seules les phrases essentielles sont dites, et la dernière finit au moins 5 s avant la fin.
- [ ] Chaque phrase s’affiche à l’écran au moment où elle est dite, avec le titre de l’étape en cours.
- [ ] Un bouton « Voix » sur l’écran coupe ou rétablit la voix, même en cours de séance ; le choix est mémorisé (Réglages, « Voix guidée »).
- [ ] Sans voix, un tintement doux marque chaque nouvelle étape ; avec la voix, seuls le début et la fin tintent.
- [ ] La voix continue fenêtre réduite (horloge audio) ; l’écran reste allumé pendant la séance quand le navigateur le permet.
- [ ] Hors ligne, la voix fonctionne (fichiers dans le cache du service worker).
- [ ] La mention « voix de synthèse » et le crédit de la voix (FLEURS-R, CC BY 4.0) sont visibles dans Méditer.
- [ ] Un texte modifié sans nouvel enregistrement fait échouer les tests.

## Vérification

- Cœur : `src/coeur/guide.test.ts` (ordre, silences minimaux, fin avant la séance, essentiel en 1 min, poids des silences, enregistrement à jour pour chaque phrase).
- Interface : séance déroulée en accéléré (sous-titres, étapes, fin), bouton Voix, clair et sombre, 390 et 1280 px, hors ligne.
- À l’oreille, par l’utilisateur, sur téléphone et ordinateur.

## Hors périmètre

Voix pour les techniques de respiration, musique de fond, choix de plusieurs voix, autres langues.

## Notes de livraison

Voix choisie à l’écoute le 1er décembre 2026 parmi une trentaine d’échantillons (Kyutai TTS, Pocket TTS, Chatterbox ; voix LibriVox, Kyutai et FLEURS-R ; restauration Sidon ; égalisations). Les mesures automatiques n’ont pas su détecter l’effet « petite pièce » entendu par l’utilisateur : seul le choix à l’oreille a tranché.
