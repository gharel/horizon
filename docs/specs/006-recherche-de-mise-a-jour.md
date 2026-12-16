# 006 : rechercher une mise à jour

- Statut : codée le 16 décembre 2026, à la demande de l’utilisateur

## Contexte

Une nouvelle version n’était annoncée qu’une fois téléchargée, et l’appli ne la cherchait presque jamais tant qu’elle restait ouverte, surtout rouverte depuis l’arrière-plan sur iPhone.

## Critères d’acceptation

- [x] Bouton « Rechercher une mise à jour » (Réglages, rubrique « Données et version »). Il dit où il en est : recherche, téléchargement, dernière version, pas de connexion, échec.
- [x] Quand la nouvelle version est prête, le même bouton devient « Mettre à jour » et recharge l’appli.
- [x] Recherche automatique au retour dans l’appli, une fois toutes les cinq minutes au plus.
- [x] Le bandeau reste ; sur téléphone, il passe au-dessus des onglets au lieu de les cacher. La recherche toutes les six heures est gardée.
- [x] Ni les données ni les réglages ne sont touchés.

## Hors périmètre

Pourcentage de téléchargement, notification du système.

## Notes techniques

Code commun `maj.ts`, copie identique de `perso/socle/maj.ts` : le modifier là-bas, puis le recopier. Vérifié dans Chromium à 320 px avec une vraie nouvelle version du service worker ; à essayer sur iPhone.
