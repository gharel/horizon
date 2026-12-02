# 003 : confort d’usage (revue UX du 2 décembre 2026)

- Statut : livré le 2 décembre 2026 (à valider à l’usage par l’utilisateur)
- Demandé le 2 décembre 2026, après une revue de l’interface sur iPhone 12 mini et sur ordinateur

## Contexte

La revue a relevé des pages trop longues sur téléphone, beaucoup de texte en tête d’écran, une bienvenue pensée pour Windows, aucune commande commune pour ce qui joue en fond, des états vides peu clairs et un ressenti qui confondait « pas encore répondu » et « aucune gêne ». L’utilisateur a demandé de tout faire.

## Critères d’acceptation

- [ ] Sons en grille compacte sur téléphone (trois colonnes à 375 px) ; Instruments sur deux colonnes ; boutons « Écouter » au contour.
- [ ] Bienvenue selon l’appareil : sur iPhone et Android, seulement l’installation (et les notifications une fois installé), avec la phrase honnête « Horizon ne peut rien rappeler quand il n’est pas à l’écran » ; sur téléphone, le prochain rappel passe avant la bienvenue.
- [ ] Introductions d’une ligne (Méditer, Sons, Instruments), le détail dans « En savoir plus ».
- [ ] Hors horaires, chaque rythme dit « reprend à 8 h » (ou « déjeuner », « en sourdine », « en visio ») ; les heures rondes s’écrivent « 8 h ».
- [ ] Raccourcis de l’icône installée : Pause guidée, Pause, Respirer, Sons, Instruments, Méditer, Séance du jour.
- [ ] Mini-lecteur sur tous les écrans dès qu’un son ou un instrument joue (au-dessus des onglets sur téléphone, en bas de la barre latérale sur ordinateur) : ce qui joue, pause et reprise, arrêt automatique (sans fin, 15, 30, 60 min), tout arrêter. Commandes de l’écran verrouillé et touches multimédia par Media Session (lecture, pause, arrêt).
- [ ] Arrêt automatique commun aux Sons et aux Instruments, avec l’option Endormissement : le volume baisse peu à peu sur toute la durée (courbe pure et testée, `src/coeur/ambiance.ts`) et les instruments passent au rythme « Très calme » ; choisi sans rien qui joue, il part avec le premier son.
- [ ] Mélanges : six tout prêts (Pluie au coin du feu, Forêt la nuit, Bord de mer, Café studieux, Temple, Jardin zen) et les siens, enregistrés avec leurs volumes et leurs instruments, supprimables.
- [ ] Ressenti en mots (aucune, légère, modérée, forte, très forte), rien de coché d’avance, enregistrable seulement quand les trois sont répondus ; tendances en mots.
- [ ] États vides : un tiret et « pas encore de données » au lieu de « 0 sur 0 » ; la frise et l’histogramme vides s’expliquent.
- [ ] Filtres des postures par position (assis, debout) et par grande zone du corps.
- [ ] Barre latérale : Respirer, Méditer, Sons et Instruments sous le titre « Détente ».
- [ ] Fond sonore au choix dans Respirer et Méditer, lancé et arrêté avec la séance (sauf s’il jouait déjà) ; l’ambiance baisse d’environ 9 dB quand la voix parle (bus d’ambiance, `src/son.ts`).
- [ ] Pause guidée d’environ 3 min depuis l’accueil : une minute de respiration, deux étirements assis qui changent chaque jour, un regard au loin de 20 s.
- [ ] Une séance finie de 2 min ou plus compte comme une pause active faite (regard au loin et pause active remis à zéro ; une vraie pause en cours reste à faire) ; l’accueil affiche « Faite à 10 h 25 » et propose de la refaire.
- [ ] Pause guidée à la voix : le nom et les trois consignes de chaque posture, « Changez de côté » à mi-temps, « Inspirez » et « Expirez » pendant la respiration, une phrase d’accueil et de fin ; bouton Voix dans la séance (même réglage que Méditer). Plan pur et testé : `src/coeur/voix-seance.ts`.
- [ ] Séance sur ordinateur : l’image ne dépasse pas 44 % de la hauteur de la fenêtre, les commandes restent visibles.
- [ ] Seul « C’est fait » (carte ou notification) ou une séance finie compte un rappel : la fin du compte à rebours invite à valider sans rien compter, une absence repousse les rappels sans les valider, et un écart de moins de 30 min entre deux tics (navigateur qui endort la fenêtre) n’est ni une absence ni du temps d’écran. Sans réponse, le rappel passe en « ignoré » (2 min pour le regard, 15 min pour les pauses).
- [ ] Raccourcis clavier : 1 à 9 pour les écrans, Espace pour l’action principale, M pour l’ambiance, ? pour l’aide ; rien dans un champ de saisie (logique pure et testée).

## Vérification

Tests du cœur (courbe, mélanges, étirements du jour, clavier) ; parcours dans Edge (mélange, pause et reprise, arrêt, endormissement, fond sonore, filtres, pause guidée, ressenti, clavier) ; débordement nul à 375 et 320 px dans WebKit, mini-lecteur affiché.

## Hors périmètre

Rappels sur téléphone en arrière-plan (impossibles sans serveur de notifications), partage d’un mélange par lien.

## Notes de livraison

Commandes de l’écran verrouillé : vérifiées dans Edge (métadonnées et état de lecture), pas sur un vrai iPhone. Le WebKit de test sous Windows n’ayant pas d’audio, le mini-lecteur y a été affiché à la main pour vérifier la mise en page. Au passage, les classes `bouton-contour` et `bouton-fantome`, qui n’existaient pas dans les styles (boutons gris par défaut), sont devenues `bouton-secondaire` et `bouton-discret`.
