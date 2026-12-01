# 002 : sons d’ambiance

- Statut : en cours (sons à valider à l’écoute par l’utilisateur)
- Lot : 5 (docs/PLAN.md § 11), demandé le 1er décembre 2026

## Contexte

L’utilisateur veut des sons de nature (feu de cheminée, nuit d’été, pluie, orage, vagues, rivière, bambous, vent…) dans un écran à part, à côté de Respirer et Méditer. Présentés pour le plaisir d’écoute ou pour couvrir un bruit gênant, sans bienfait promis : les images de nature n’ont pas d’effet mesuré sur l’humeur (Browning et al. 2020, `docs/RECHERCHE.md` § 11), et aucun effet propre aux sons enregistrés n’a été vérifié.

## Critères d’acceptation

- [ ] Seize sons sous licence CC0 ou CC BY 4.0, rangés en groupes (Eau, Nature, Intérieur), crédités dans l’écran (auteur, titre, licence, lien) et dans `outils/sons/README.md`.
- [ ] Bol tibétain en frappes au hasard (toutes les 18 à 35 s), pas en boucle.
- [ ] Bruits blanc, rose, brun et gris générés par l’application (aucun fichier), au même volume que les autres sons.
- [ ] Interrupteur « Spatialisation au casque » : chaque son placé autour de l’auditeur (HRTF), mémorisé, applicable aux sons en cours.
- [ ] Sur iPhone, les sons et la voix guidée jouent même en mode silencieux (iOS 16.4 ou plus récent), ce que dit l’écran.
- [ ] Chaque son se lance et s’arrête d’une touche, en fondu ; plusieurs se mélangent, chacun avec son volume, mémorisé sur l’appareil.
- [ ] Boucles sans couture audible ; volumes égalisés (-23 LUFS).
- [ ] Les sons continuent sur les autres écrans et fenêtre réduite (horloge audio) ; un point sur l’onglet Sons signale qu’un son joue.
- [ ] Arrêt automatique au choix (sans fin, 15 min, 30 min, 1 h), avec un fondu de 10 s ; « Tout arrêter ».
- [ ] Hors ligne, les sons fonctionnent (cache du service worker).

## Vérification

Interface : lancer, mélanger, régler le volume, arrêter, minuterie ; clair et sombre, 390 et 1280 px ; hors ligne. À l’oreille, par l’utilisateur.

## Hors périmètre

Sons pendant une séance de Méditer ou de Respirer (mélange automatique), battements binauraux (effet discuté, non retenu), téléchargement de sons supplémentaires à la demande.

## Notes de livraison

Environ 9 Mo de sons mis en cache à l’installation. Mode silencieux de l’iPhone : `navigator.audioSession.type = "playback"` tant qu’un son ou une méditation joue (repli : un son HTML muet en boucle sur iOS ancien) ; non vérifié sur un vrai iPhone. Plusieurs originaux sont des prises calmes (-40 LUFS) remontées à -23 LUFS : un souffle de fond peut s’entendre, à vérifier à l’écoute.
