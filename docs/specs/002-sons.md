# 002 : sons d’ambiance

- Statut : en cours (sons à valider à l’écoute par l’utilisateur)
- Lot : 5 (docs/PLAN.md § 11), demandé le 1er décembre 2026

## Contexte

L’utilisateur veut des sons de nature (feu de cheminée, nuit d’été, pluie, orage, vagues, rivière, bambous, vent…) dans un écran à part, à côté de Respirer et Méditer. Présentés pour le plaisir d’écoute ou pour couvrir un bruit gênant, sans bienfait promis : les images de nature n’ont pas d’effet mesuré sur l’humeur (Browning et al. 2020, `docs/RECHERCHE.md` § 11), et aucun effet propre aux sons enregistrés n’a été vérifié.

## Critères d’acceptation

- [ ] Dix-neuf sons sous licence CC0 ou CC BY 4.0 (dont chants de baleines, bol de cristal, tambour chamanique lent à 56 coups par minute, café), rangés en groupes (Eau, Nature, Intérieur), crédités dans l’écran (auteur, titre, licence, lien) et dans `outils/sons/README.md`.
- [ ] Écran Instruments (Détente › Instruments) : bols tibétains, handpan et kalimba, un seul affiché à la fois, les trois pouvant jouer ensemble ; pour chacun, les mêmes réglages que les bols ci-dessous.
- [ ] Choix « Automatique » par défaut, pour jouer sans rien régler : Horizon tire quelques éléments groupe par groupe (bols : un ou deux graves, un à trois médium, au plus un aigu, un frotté ; handpan : deux à quatre notes par octave ; kalimba : une ou deux graves, deux à quatre médium, une ou deux aiguës), retient ce tirage, en remplace un élément par un autre du même groupe toutes les 2 min 30 à 4 min pendant l’écoute, et propose « Nouveau tirage ». « Tous » (« Toutes » pour les notes) fait jouer tous les éléments. « À mon choix » part de la sélection en cours ; toucher un élément en mode automatique ou « Tous » y passe aussi (fonctions pures et testées : `src/coeur/tirage.ts`).
- [ ] Handpan (douze notes en do : do, ré, mi, fa, sol, la sur deux octaves) et kalimba (onze lames en pentatonique de sol : sol, la, si, ré, mi) : notes accordées à la = 440 Hz, choisies une par une et écoutables seules ; de courtes phrases au hasard (3 à 6 notes pour le handpan, 3 à 7 pour le kalimba) sur une pulsation (0,42 s et 0,30 s, multipliée par 1,2, 1,07, 0,93 ou 0,8 selon le rythme ; une à trois pulsations entre deux notes), le plus souvent d’une note à sa voisine (deux rangs au plus), séparées d’un silence selon le rythme (handpan : 8,5 à 17 s, 5 à 10 s, 2,5 à 5,5 s, 0,8 à 2,5 s ; kalimba : 7 à 14,5 s, 4 à 8,5 s, 2 à 4,5 s, 0,6 à 2 s) ; jamais désaccordées (planification pure et testée : `src/coeur/notes.ts`).
- [ ] Bols tibétains : treize bols (frappés graves, médium, aigus ; frottés), un configurateur pour les choisir un par un et les écouter seuls, quatre rythmes bien distincts (très calme, calme, animé, dense : 12 à 24 s, 8 à 16 s, 5 à 10 s, 2,5 à 6,5 s entre deux frappes ; chacun environ 1,6 fois plus espacé que le suivant, les extrêmes 20 % plus loin qu’avant ; « Calme » par défaut), un volume, et la même spatialisation à deux modes, bol par bol. Frappes tirées au hasard, plus souvent graves ou médium, parfois suivies d’une frappe plus douce ; de temps en temps un bol frotté qui chante une trentaine de secondes, jamais deux à la fois (planification pure et testée : `src/coeur/bols.ts`).
- [ ] Bruits blanc, rose, brun et gris générés par l’application (aucun fichier), au même volume que les autres sons.
- [ ] Spatialisation au casque (HRTF), au choix « Non », « Placés » ou « En mouvement », mémorisée et appliquée aux sons en cours :
  - Placés : une scène vue de dessus (l’auditeur au centre, 4 m au bord) où l’on fait glisser chaque son, ou le déplace au clavier (flèches) ; « Aléatoire » les répartit tout autour ; places retenues.
  - En mouvement : chaque son tourne lentement autour de l’auditeur (un tour en 36 à 90 s) en ondulant et en s’approchant ou s’éloignant, trajectoire programmée deux minutes à l’avance sur l’horloge audio (fluide même fenêtre réduite) ; « Aléatoire » change les trajectoires ; vitesse réglable de « Très lente » (×0,25) à « Très rapide » (×4), sans saut quand on la change.
- [ ] Sur iPhone, les sons et la voix guidée jouent même en mode silencieux (iOS 16.4 ou plus récent), ce que dit l’écran.
- [ ] Chaque son se lance et s’arrête d’une touche, en fondu ; plusieurs se mélangent, chacun avec son volume, mémorisé sur l’appareil.
- [ ] Boucles sans couture audible ; volumes égalisés (-23 LUFS).
- [ ] Les sons continuent sur les autres écrans et fenêtre réduite (horloge audio) ; un point sur l’onglet Sons ou Instruments (et sur l’instrument concerné) signale qu’un son joue.
- [ ] Arrêt automatique au choix (sans fin, 15 min, 30 min, 1 h), avec un fondu de 10 s ; « Tout arrêter ».
- [ ] Hors ligne, les sons fonctionnent (cache du service worker).
- [ ] Rien ne déborde à 320 px, ni dans WebKit (Safari et Brave sur iPhone) : les sous-onglets de Détente et les groupes de boutons se partagent la largeur.

## Vérification

Interface : lancer, mélanger, régler le volume, arrêter, minuterie ; clair et sombre, 390 et 1280 px ; hors ligne. À l’oreille, par l’utilisateur.

## Hors périmètre

Battements binauraux (effet discuté, non retenu), téléchargement de sons supplémentaires à la demande.

## Notes de livraison

Le fond sonore pendant Respirer et Méditer, le mini-lecteur, les mélanges et l’endormissement sont décrits dans la spec 003.


Environ 15 Mo de sons mis en cache à l’installation. Retour dans l’app : iOS suspend l’audio de la page quand on passe à une autre app ; Horizon le relance dès que la page redevient visible, ou au premier toucher, et Méditer suit l’horloge audio pour que voix et sous-titres reprennent ensemble (simulé dans Edge, non vérifié sur iPhone). Mode silencieux de l’iPhone : `navigator.audioSession.type = "playback"` tant qu’un son ou une méditation joue (repli : un son HTML muet en boucle sur iOS ancien) ; non vérifié sur un vrai iPhone. Plusieurs originaux sont des prises calmes (-40 LUFS) remontées à -23 LUFS : un souffle de fond peut s’entendre, à vérifier à l’écoute.
