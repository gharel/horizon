# 004 : plus de sons, rythme des bols frottés, temps restant, distance au casque

- Statut : livrée en local le 8 décembre 2026 (non poussée) ; sons et instruments choisis à l’écoute par l’utilisateur
- Demandé le 8 décembre 2026

## Contexte

L’utilisateur veut plus de choix dans Sons et Instruments, des bambous enregistrés dans une vraie forêt, des rythmes de bols qui tiennent compte des bols frottés, le temps restant de l’arrêt automatique et une contrainte de distance pour le son au casque. Aucun bienfait n’est promis (spec 002) ; sons CC0 ou CC BY 4.0 seulement.

Constat sur le rythme : après un bol frotté, la frappe suivante attend 45 à 80 % de sa durée (12 à 22 s pour 28 s), quel que soit le rythme (`src/coeur/bols.ts`). En « Dense », les bols ralentissent donc dès qu’un bol frotté est choisi, et avec des frottés seuls, les quatre rythmes sonnent pareil.

## Critères d’acceptation

### Sons

- [x] ~~« Bambous au vent » avec cinq variantes~~ : abandonné le 8 décembre 2026, l’utilisateur préfère le son actuel aux enregistrements de forêt de bambous écoutés.
- [x] Neuf sons par catégorie : Eau +3, Nature +2, Intérieur +3 (enregistrements validés à l’écoute), Bruits +5, générés par le code (bleu, violet, vert, ventilateur, cabine d’avion), à -23 LUFS comme les bruits actuels.
- [x] Chaque nouvel enregistrement passe `python outils/audio/verifier.py sons` (« Aucun défaut ») et figure dans `outils/sons/README.md`.

### Instruments

- [x] Six bols par groupe : frappés graves, médium, aigus et frottés (onze bols de plus). Le texte du mode « Tous » donne le nombre réel de bols.
- [x] Kalimba de quatorze notes en sol pentatonique, une de plus par groupe : graves mi3 sol3 la3 si3 ; médium ré4 mi4 sol4 la4 si4 ré5 ; aiguës mi5 sol5 la5 si5 ; accordées à la = 440 Hz.

### Rythme des bols frottés

- [x] Après un bol frotté, la frappe suivante vient après l’écart normal du rythme ; les frappes continuent pendant qu’un bol chante.
- [x] Part des frottés selon le rythme : très calme 15 %, calme 25 %, animé 30 %, dense 35 %.
- [x] Frottés seuls : un silence de 8 à 16 s (très calme) ou de 2 à 6 s (calme) entre deux frottés, un fondu enchaîné de 3 s (animé) ou de 6 s (dense) ; jamais deux frottés pleinement superposés.
- [x] Tests : avec et sans frottés, le nombre de frappes par minute est du même ordre pour un rythme donné ; du très calme au dense, la densité croît, frottés seuls compris.

### Arrêt automatique

- [x] Le temps restant s’affiche à la seconde (« 23:41 ») sous l’arrêt automatique et dans le mini-lecteur ; le lecteur d’écran ne l’annonce qu’à la minute.
- [x] « Recommencer » relance la durée choisie à partir de maintenant.
- [x] « Autre… » ouvre un champ en minutes (5 à 480) ; la durée personnalisée est retenue et proposée la fois suivante.

### Distance au casque

- [x] Choix « Distance » quand le son est spatialisé (placés ou en mouvement) : Libre (0,6 à 4 m, comme aujourd’hui, par défaut), Proche (0,6 à 1,2 m), Intermédiaire (1,2 à 2,5 m), Éloigné (2,5 à 5 m) ; un réglage pour les Sons, un par instrument.
- [x] En mouvement, les trajectoires restent dans la plage ; en placés, les places sont ramenées dans la plage (proportions gardées), « Aléatoire » tire dans la plage et la scène limite le glissé.
- [x] Tests : bornes respectées dans chaque plage (trajectoire, placement au hasard, conversion).

## Vérification

`npm test`, `npm run build` ; navigateur muet : Sons et Instruments à 320 et 1280 px, clair et sombre, sans débordement ni erreur console ; temps restant qui décroît, Recommencer, Autre. À l’oreille par l’utilisateur : nouveaux sons, bols et notes, dense avec frottés, distances.

## Hors périmètre

Variantes de bambous (abandonnées) ; distance réglée son par son.

## Notes de livraison

Écoute en deux tours (8 décembre 2026), retenus par l’utilisateur :

- Eau : barque sur le lac (Freesound 361112), gouttes dans une grotte (402929), vagues sur les galets (856286). Nature : forêt tropicale au crépuscule (658076), vent dans les pins (434886). Intérieur : train sur les rails (442211), casserole qui frémit (635619), pages qu’on tourne (465260). Refusé : toute pluie dans Eau et Intérieur, l’horloge, les variantes de bambous.
- Bruits : les cinq bruits fabriqués (bleu, violet, vert, ventilateur, cabine d’avion), dans `src/coeur/bruits.ts` avec les quatre anciens ; raccord de boucle refait (fondu depuis la suite du bruit).
- Bols graves 208082, 413646, 116315 et 436417 (à la place d’un premier choix moins isolé) ; médium 421829 et 202017 ; aigus 400605, 122650 et 535950 ; frottés 577859 et 435801.
- Kalimba : mi3, la5 et si5 tirés du même kalimba (nemaavla) par rééchantillonnage, pour un seul timbre (aucun kalimba libre sous sol3) ; ré5 s’appelle « Ré haut ».

Vérifié : `npm test`, `npm run build`, `python outils/audio/verifier.py sons` (« Aucun défaut ») ; navigateur muet à 320 px sombre et 1280 px clair : neuf sons par groupe, nouveaux sons lancés sans erreur, aucun débordement, kalimba à quatorze notes. Pas vérifié : l’écoute dans l’application. Les originaux de la forêt tropicale, des pins et des pages étaient très faibles (-55, -45 et -36 LUFS) : leur souffle de fond, remonté à -23 LUFS, est à écouter ; de même les trois notes transposées du kalimba, le rythme dense avec bols frottés et les distances au casque.
