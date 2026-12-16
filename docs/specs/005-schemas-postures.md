# 005 : schémas des postures, éditeur et export pour de nouvelles illustrations

- Statut : **validée et codée** (13 décembre 2026). Choix de l’utilisateur : modèle de Fonte, une femme aux couleurs des médaillons (carré court brun, brassière bleu ciel, legging gris, pieds nus), matériel au besoin ; onglet dans la fiche ; illustrations futures par IA locale (ADR 0006).
- Demandé le 13 décembre 2026 : « pour le yoga de bureau ajoute des schémas, comme sur acro, et un éditeur comme sur acro pour corriger ; le but est de générer de nouvelles illustrations par la suite si besoin »

## Contexte

Les 30 postures d’Exercices n’ont qu’un médaillon (image fournie). Pour corriger une pose ou en ajouter une, il faut une référence exacte : un schéma tracé par le code, retouchable dans l’appli, exporté puis donné en référence à une génération d’image locale (comme Acro et Fonte). Horizon n’a qu’une personne par posture, avec chaise, bureau, mur ou élastique : le modèle de mannequin de Fonte (spec 012 de Fonte) est le plus proche ; l’interface de l’éditeur est celle, commune, d’Acro, Braise et Fonte (`perso/docs/editeurs-schemas-ux.md`), et son cœur `editeur-schema.ts` est la copie identique du maître `perso/socle/editeur-schema.ts`.

## Critères d’acceptation

### Schémas

- [x] Un schéma par posture (32 entrées, y compris celles qui partagent un médaillon : « Élévations à l’élastique » a son élastique, « Regard au loin » regarde au loin), écrit à la main en position clé d’après les consignes, dans `src/schemas.json` : articulations (tête, cou, épaules, bassin ; pour chaque côté coude, poignet, main, genou, cheville, pied), vue (profil, face ou dessus), côté du ventre, tête tournée, ordre des calques, équipements.
- [x] Équipements d’Horizon : chaise de bureau (de profil et de face), bureau, mur, élastique, tapis (l’écran n’a servi à aucune posture).
- [x] Rendu en SVG par le code aux couleurs des médaillons (peau, brassière, legging, membre éloigné plus sombre, équipements en aplats neutres), scène claire dans les deux thèmes.
- [x] Aucune posture ne s’ouvre hors amplitude (test).

### Dans l’appli

- [x] Fiche d’une posture : onglets « Illustration » et « Schéma » au-dessus du visuel ; le choix est retenu sur l’appareil.
- [x] « Retoucher le schéma » ouvre l’éditeur sous le visuel ; un schéma retouché porte « Schéma retouché » et « Revenir au schéma d’origine ».
- [x] Éditeur, comme dans Fonte et Acro : pivoter un membre autour de son articulation (les longueurs ne changent jamais), bassin qui déplace la personne, tourner de 15° (R, Maj+R), tête vers l’avant ou l’arrière, « Inverser le sens du corps », amplitudes (hanche −100° à 175°, genou −5° à 165°, cheville 0° à 125°, épaule −80° à 200°, coude −10° à 160°, poignet ±95°, cou −75° à 65° ; de profil), butées annoncées une fois par geste, calques (bras éloigné, jambe éloignée, buste et tête, jambe proche, bras proche, chaque équipement), vues profil, face, dessus, équipements ajoutés, glissés, retournés, retirés ; Défaire et Refaire (50 gestes), clavier (flèches, Maj, `[` `]`, Échap, Suppr, Ctrl+Z, Ctrl+Y) ; téléphone : dessin fixé en haut, onglets Personne, Calques, Équipements, Options.
- [x] Enregistrer désactivé sans changement ; un schéma redevenu celui d’origine retire la retouche ; « Retouches abandonnées » avec « Rétablir ».
- [x] Réglages, « Schémas retouchés » : le nombre, Exporter (`horizon-schemas-AAAA-MM-JJ.json`), Importer (fichier vérifié, refusé sans rien écraser), Tout effacer (confirmé). Compris dans l’export complet (champ facultatif, le format reste 1).

### Dans le dépôt

- [x] `node outils/schemas/appliquer.ts <fichier> [id …]` reporte les schémas exportés dans `src/schemas.json` : ils deviennent les schémas d’origine.
- [x] `node outils/schemas/reference.ts <dossier> [id …]` puis `python outils/schemas/png.py <dossier>` rendent les schémas en SVG et PNG 1024 × 768 de référence pour une génération d’image locale (chaîne décrite, pas lancée ici).

## Vérification

Vitest : un schéma par posture, tous valides et dans l’amplitude ; chaque geste garde les longueurs et l’articulation du dessus ; calques, vues, équipements ; export relu par l’import, fichier abîmé refusé ; copie de `editeur-schema.ts` identique au maître. Navigateur muet à 320 et 1280 px, clair et sombre : onglet Schéma, retoucher, enregistrer, voir « Schéma retouché », exporter ; aucun débordement, aucune erreur console.

## Hors périmètre

Générer les illustrations elles-mêmes (à décider posture par posture, avec relecture une à une) ; IA dans l’appli ou envoi en ligne ; 3D (la face ne se déduit pas du profil) ; animation des postures.

## Livraison (13 décembre 2026)

- Modèle et rendu : `src/coeur/mannequin.ts` (porté de Fonte), `src/coeur/schema-rendu.ts` ; poses écrites dans `outils/schemas/poses.ts`, qui produit `src/schemas.json` (les retouches reportées, `outils/schemas/reportes.json`, priment) ; planche de relecture : `node outils/schemas/planche.ts`.
- Appli : `src/schemas.ts` (retouches, clé `horizon:schemas`), `src/vues/editeur-schema.ts`, onglets dans la séance (`horizon:visuel`), rubrique Réglages, Données.
- Vérifié : 6 tests des schémas, build, navigateur muet à 1280 px clair et 320 px sombre (onglet Schéma, retouche d’un coude, enregistrement, « Schéma retouché », nombre dans Réglages, export `horizon-schemas-2026-12-13.json`), sans débordement ni erreur console.
- Pas vérifié : iPhone au doigt ; les poses sont un point de départ, à corriger dans l’éditeur.

## Retouche du 16 décembre 2026

Demandé : relire les 32 schémas face aux consignes et aux illustrations, corriger les 26 incohérents ou à retoucher (« oui toutes »), et un personnage moins grossier (« améliore le rendu global, plus de détails »).

- Poses corrigées dans `outils/schemas/poses.ts` (`CORRIGEES`) : mains posées sur le point visé (`mp`, `ml`), pieds au sol, côté conforme à la consigne ; n° 2 et 21 passés de face. Cohérents, inchangés : n° 11, 16, 17, 19, 20 et 28.
- Rendu (`src/coeur/schema-rendu.ts`) : membres et tronc galbés, cernés d’un trait, ombrés ; visage, oreille, chevelure en mèches, mains avec pouce et doigts, pieds avec orteils, brassière à bretelles, legging à ceinture et ourlet ; le dos s’arrondit ou se creuse avec la nuque ; chaise à quatre pieds et bureau des médaillons.
- De face, la tête se tourne à droite ou à gauche de l’image (champ facultatif `tourne`, bouton de l’onglet Personne) : n° 7 et 22.
- Illustrations à revoir plus tard : n° 14 (jambe sous l’horizontale), n° 20 (sans élastique, image du n° 19).
- Simplifié le même jour (« pas besoin de traits sur les mains ou les pieds, de nez, yeux ou oreille détaillés, de traits sur les vêtements ou d’ombrage ») : aplats cernés d’un contour ; visage vide, mains en moufle avec le pouce, ni ombre, ni pli, ni couture. Les poses ne changent pas.
- Quatre poses reprises après relecture par l’utilisateur : n° 5 (bras gauche replié qui tient le bras droit), n° 9 (bras tendus vers l’arrière), n° 11 (les deux bras visibles, mains jointes), n° 27 (sans bureau, bras le long du corps).
- Deuxième reprise : n° 5, la main passe sur le bras droit (de face, le haut du bras de dessus se dessine sous l’autre bras, l’avant-bras et la main par-dessus) ; n° 9, le bras éloigné passe derrière la chaise.
