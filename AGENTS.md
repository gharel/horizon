# AGENTS.md : Horizon (pauses au travail sur écran)

Consignes pour les agents de code (Claude Code, Codex, Copilot…) et pour les humains qui travaillent sur ce dépôt. Le produit est décrit dans `docs/PLAN.md`, la recherche qui fonde les réglages dans `docs/RECHERCHE.md`, l’analyse des applications existantes dans `docs/BENCHMARK.md`, les décisions dans `docs/adr/`.

Les demandes explicites de l’utilisateur priment sur ce document.

## État du projet

**Application web installable (PWA) publiée le 1er décembre 2026** sur https://gharel.github.io/horizon/, dépôt public `gharel/horizon`, licence MIT. Rust et Tauri sont abandonnés pour l’instant (ADR 0004, qui remplace l’ADR 0001). Validés : nom Horizon, préréglage Recommandé, français prêt à traduire, aucun équipement par défaut, illustrations fournies par l’utilisateur.

## Le produit

Une application web installable (Edge, Chrome ; Windows d’abord) qui rappelle de **regarder au loin** (20 min, 20 s), de **se lever et bouger** (40 min, 3 min) et de faire une **vraie pause** (2 h, 15 min), sans jamais voler le focus. Une absence (API de détection d’inactivité du navigateur) repousse les rappels, mais seul « C’est fait » compte une pause, propose un programme nuque-épaules de 2 minutes par jour, 30 postures illustrées, des séances guidées, des techniques de respiration, de courtes méditations guidées, un bilan hebdomadaire honnête et une liste de réglage du poste. Interface et contenus en français. Aucune donnée ne quitte l’appareil.

## Organisation

```
index.html                Page unique : tous les écrans (Aujourd’hui, Exercices, Séance, Respirer, Méditer, Sons, Instruments, Bilan, Poste, Réglages) et les cartes de rappel
src/main.ts               Thème, navigation par ancre, service worker, démarrage
src/coeur/                Logique pure : planificateur (fonction pure, horloge injectée) et ses tests ; schémas : mannequin.ts (modèle porté de Fonte), schema-rendu.ts, schemas-fichier.ts, editeur-schema.ts (copie identique de perso/socle/editeur-schema.ts, à ne pas modifier ici)
src/moteur.ts             Fait tourner le planificateur ; présence (IdleDetector), notifications, badge
src/donnees.ts            Réglages, journal, statistiques, ressenti : stockage local, export et import JSON
src/contenus.ts           Postures, séances, idées de pause, techniques de respiration
src/schemas.json          Schéma de chaque posture (généré par outils/schemas/poses.ts) ; retouches de l’appareil : src/schemas.ts ; éditeur : src/vues/editeur-schema.ts
src/meditations.json      Textes guidés de Méditer (lus aussi par outils/voix/generer.py) ; src/voix.json : durée et empreinte de chaque enregistrement
src/voix.ts               Lecture de la voix guidée sur l’horloge audio
src/sons.ts               Sons d’ambiance : liste, crédits, mélange en boucle sur l’horloge audio ; bruits fabriqués : src/coeur/bruits.ts
src/instruments.ts        Bols tibétains, handpan, kalimba : un moteur commun (éléments automatiques ou au choix, rythme, volume) ; logique pure : src/coeur/bols.ts, notes.ts, tirage.ts
src/spatialisation.ts     Spatialisation au casque (placés ou en mouvement), commune aux Sons et aux Instruments ; interface : src/vues/scene.ts
src/ambiance.ts           Ce qui joue en fond : pause, arrêt automatique et endormissement, mélanges, écran verrouillé (Media Session) ; mini-lecteur : src/vues/lecteur.ts
src/vues/                 Un module par écran
src/sw.js                 Modèle du service worker (liste des fichiers et version remplies à la construction)
public/illustrations/     Les 30 médaillons des postures (WebP 480 × 480, fond transparent) et la silhouette détourée du poste
public/voix/              Un MP3 par phrase de la voix guidée (généré, ne pas modifier à la main)
public/sons/              Boucles des sons d’ambiance (AAC, préparées par outils/sons/boucles.py)
public/icones/, public/manifest.webmanifest
outils/voix/              Génération de la voix guidée (Python, hors application ; voir son README)
outils/sons/              Préparation des sons d’ambiance et tableau de leurs licences
outils/schemas/           Poses des schémas, report des retouches exportées, références pour les illustrations (voir son README)
maquette/index.html       Maquette de référence (données fictives)
docs/                     PLAN.md, RECHERCHE.md, BENCHMARK.md, adr/, specs/, captures/
```

## Commandes

| Commande | Rôle |
| --- | --- |
| `npm ci` | Installer les dépendances |
| `npm run dev` | Développement (le service worker n’est actif qu’en production) |
| `npm test` | Tests du planificateur (Vitest) |
| `npm run build` | Vérification TypeScript puis construction dans `dist/` |
| `npm run preview` | Servir `dist/` pour tester la version construite |
| `node outils/schemas/poses.ts` | Réécrire `src/schemas.json` après un changement de pose |
| `node outils/schemas/appliquer.ts <export.json>` | Reporter les schémas retouchés exportés de l’appli |
| `python outils/voix/generer.py` | Réenregistrer la voix guidée après un changement de texte (GPU conseillé, environnement dans `outils/voix/README.md`) |

Le déploiement est automatique : chaque push sur `main` passe les tests, construit et publie sur GitHub Pages (`.github/workflows/pages.yml`).

## Façon de travailler

1. **Lire avant d’écrire** : `docs/PLAN.md`, la spec concernée dans `docs/specs/` et les fichiers touchés.
2. **Une fonctionnalité = une spec courte** (`docs/specs/NNN-nom.md`, modèle dans `docs/specs/README.md`), validée par l’utilisateur, **puis les tests, puis le code**.
3. **Une décision structurante** (dépendance, format de données, API du navigateur, distribution) = un ADR dans `docs/adr/NNNN-titre.md`. Pas de nouveau paquet npm sans besoin concret.
4. **Petits changements ciblés**, un sujet par commit. Logique dans `src/coeur/` (pure, déterministe), effets de bord aux bords (`moteur.ts`, `vues/`).
5. **Sous-agents** seulement si l’utilisateur le demande ; leur attribuer des fichiers distincts.
6. **Ce fichier est la mémoire partagée du projet** : le mettre à jour quand une règle ou une commande change, en restant court. `CLAUDE.md` ne fait que l’importer.
7. **Rendre compte honnêtement** : ce qui a changé, ce qui a été vérifié, ce qui ne l’a pas été. Ne jamais annoncer un test, une mesure ou une détection non exécutés.

## Règles

- **Textes affichés** : en français, dans `index.html` et `src/` ; l’extraction en catalogues Fluent (ADR 0003) se fera à l’arrivée d’une deuxième langue. Pas de texte construit par concaténation de morceaux de phrase quand une phrase entière est possible.
- **Équipement** : rien n’est supposé par défaut ; chaque proposition a une variante sans matériel, et l’équipement déclaré (Réglages, Équipement) ne fait qu’ajouter ou remplacer des propositions.
- **Français partout** : identifiants, commentaires, textes affichés, messages de commit (Conventional Commits : `feat(planificateur): …`, `fix(seance): …`). Exceptions : noms imposés par les API du navigateur.
- **Typographie** : apostrophe ’, guillemets « », points de suspension … ; pas de tiret cadratin ni demi-cadratin. Espaces ordinaires dans les textes : la fonction `typographie` les rend insécables à l’affichage, dans le texte et les attributs `aria-label`, `title`, `placeholder`, y compris ceux posés après le chargement (avant `: ; ! ? » · %`, après `«`, entre un nombre et son unité, dans « 14 h 05 »). Dans le code, toujours la séquence ` `, jamais le caractère invisible.
- **Santé, vocabulaire** : Horizon est un outil de bien-être, pas un dispositif médical. Aucune allégation de prévention, de traitement ou de diagnostic ; respecter la liste « Ce qu’Horizon ne dira jamais » (`docs/RECHERCHE.md`, § 9). Tout réglage par défaut ou conseil affiché renvoie à une source de `docs/RECHERCHE.md` ; une preuve faible est dite faible. Pas de « posture parfaite », pas de « tenez-vous droit » : on parle de bouger et de changer de position. Horizon ne prétend pas savoir si l’on est assis : on dit « sans pause depuis ».
- **Respect de l’utilisateur** : jamais de focus volé (fenêtre derrière : une notification ; devant : une carte dans la fenêtre) ; rappels en attente pendant une visio déclarée ; jamais deux interruptions à moins de 5 min ; pas de reproche ni de note dans le bilan.
- **Planificateur** (`src/coeur/planificateur.ts`) : fonction pure et déterministe, horloge injectée par le contexte du tic. Toute modification garde les tests verts et en ajoute pour le cas traité.
- **Présence** : seuls les états « actif / inactif » et « verrouillé / déverrouillé » de l’API du navigateur sont lus ; jamais de contenu, de titre de fenêtre ni de nom d’application. Pas de webcam, pas de micro.
- **Données** : stockage local du navigateur, clés `horizon:*` ; export et import JSON versionnés (`format: 1`) ; un import invalide est refusé sans rien écraser. Aucune télémétrie, aucune requête réseau hors chargement de l’application et recherche de mise à jour (`maj.ts`).
- **Hors ligne** : tout fichier servi doit être dans le cache du service worker ; la liste est produite à la construction, ne pas l’écrire à la main.
- **Socle commun des applis perso** (décidé le 1er décembre 2026 : les six applis de https://gharel.github.io/perso/ harmonisées sur shadcn/ui ; remplace la charte propre à l’appli) : `src/socle-shadcn.css` est une copie du maître `perso/socle/socle-shadcn.css`, à ne pas modifier ici (le modifier dans `perso`, puis le recopier dans les six applis). Inter (`@fontsource-variable/inter`, choisie le 1er décembre 2026 pour sa sobriété), fond neutre blanc ou presque noir, contrôles de 36 px (44 px au doigt), rayons 8 px (contrôles), 14 px (cartes) et 12 px (pastilles), boutons principal, contour, fantôme et destructif, onglets shadcn pour les choix exclusifs, libellés en casse de phrase (aucun surtitre en capitales), barre latérale dès 900 px et onglets en bas sur téléphone (cinq au plus : Respirer, Méditer, Sons et Instruments y sont regroupés sous « Détente », avec des sous-onglets en haut de ces écrans), bouton de thème fantôme en haut à droite. L’appli ne pose que sa couleur de marque (`--marque`, `--marque-sombre`) et ses couleurs de données. Liste des corrections : `perso/docs/harmonisation-shadcn.md`. Horizon : bleu pétrole en marque, soleil couchant (`--soleil`, `--soleil-accent`) dans le logo et les schémas, une couleur par rythme ; couleurs uniquement en jetons (`src/styles.css`, `:root`), définis en clair et en sombre ; contraste AA vérifié (4,5:1 pour le texte, 3:1 pour les bordures de contrôle). Thème commun aux outils : `skazy-outils:theme`, bouton `#bouton-theme` à trois états, `darkreader-lock`.
- **Pilules** (boutons, pastilles, segments) : rayon égal à la moitié de la hauteur (22 px pour 44 px, 18 px pour 36 px, 12 px pour une pastille), **jamais 999px**.
- **Pas d’emoji** : icônes SVG au trait (dessin Lucide, licence ISC), décoratives (`aria-hidden`).
- **Illustrations** : les 30 médaillons fournis par le porteur du projet (`public/illustrations/<pose>.webp`, 480 × 480, fond transparent), même personnage partout : carré court, brassière bleu ciel, legging gris, pieds nus, disque gris clair. N’en ajouter que dans ce style : fournies par lui ou générées par IA locale à partir du schéma de la posture et relues une à une (ADR 0006) ; jamais d’image reprise d’une banque d’images ou d’une autre application, ni le nom d’une autre application nulle part (code, docs, commits, journaux). Une posture sans médaillon partage celui du mouvement le plus proche plutôt que de mélanger les styles ; le schéma du poste reprend la silhouette « Posture de base » détourée (`poste-figure.webp`), avec bureau, écran et repères dessinés en SVG à plat (`src/vues/schema-poste.ts`). Chaque exercice affiche sa précaution (« tension légère, jamais de douleur »).
- **Schémas des postures** (spec 005) : un par posture, onglet « Schéma » de la fiche, retouchable dans l’éditeur commun aux applis (amplitudes bornées, longueurs fixes) ; retouches exportées depuis Réglages, reportées par `outils/schemas/appliquer.ts` ; un test vérifie que chaque posture a un schéma valide et dans l’amplitude.
- **Respiration et pleine conscience** : précaution toujours visible ; techniques avec rétention signalées ; pleine conscience présentée comme une pause de calme, avec la consigne d’arrêter en cas d’inconfort (`docs/RECHERCHE.md` § 12).
- **Sons d’ambiance** : sons et instruments passent par le bus d’ambiance (`src/son.ts` : fondus d’arrêt, endormissement, baisse sous la voix guidée ; jamais les tintements ni la voix) ; bruits générés par le code ; bols, handpan et kalimba joués au hasard (écran Instruments, notes accordées à la = 440 Hz, jamais désaccordées) ; spatialisation au casque en option (placés ou en mouvement ; calculs purs dans `src/coeur/spatial.ts`) ; sur iPhone, `gardeLecture` (`src/son.ts`) les fait jouer en mode silencieux, pas les tintements de rappel. CC0 ou CC BY seulement (jamais NC), crédités dans l’écran Sons ou Instruments et dans `outils/sons/README.md` ; présentés pour le plaisir d’écoute ou pour couvrir un bruit, sans bienfait promis (`docs/specs/002-sons.md`).
- **Voix guidée** (ADR 0005) : voix de synthèse enregistrée une fois et livrée en fichiers, jamais de synthèse en ligne. Textes dans `src/meditations.json` (Méditer), `src/seances-voix.json` (pause guidée : nom et consignes dites de chaque posture, changement de côté, fin ; voix coupable dans la séance) et `src/souffle.json` (trois mots dits doucement dans Respirer, « Inspirez », « Expirez », « Bloquez » ; voix désactivée par défaut ; consigne tue si elle ne tient pas dans sa phase), au vouvoiement, sans formule genrée ; tout texte modifié se réenregistre (`outils/voix/generer.py`), un test le vérifie ; chaque prise est nettoyée de ses souffles, bruits de bouche et clics hors des mots (`outils/audio/proprete.py`), un test vérifie que toutes l’ont été, et `outils/audio/verifier.py` contrôle toutes les voix et tous les sons. Toujours sous-titrée, qu’un bouton coupe, avec la mention « voix de synthèse » et le crédit FLEURS-R (CC BY 4.0).
- **Accessibilité** : WCAG 2.2 AA, navigation au clavier, focus visible, `prefers-reduced-motion` respecté, une seule `h1` par écran, sons toujours doublés d’un équivalent visuel et désactivables.

## Vérification

- Cœur : tester un résultat observable et les cas limites ; tests déterministes, sans horloge réelle.
- Interface : clair et sombre, 390 px et 1280 px, 200 % de zoom, mouvement réduit, aucune erreur dans la console, aucun débordement horizontal.
- Rappels, à refaire à chaque version dans Edge, Chrome et Brave installés : carte dans la fenêtre, notification quand la fenêtre est réduite, réponse depuis la notification, absence (verrouillage) comptée, mise à jour proposée par le bandeau.

## Git et publication

- Versions : à chaque publication notable, augmenter la version de `package.json`, ajouter une entrée à `CHANGELOG.md` et poser l’étiquette `vX.Y.Z` (depuis la 0.2.0).
- Dépôt **public** `gharel/horizon` (licence MIT), branche `main` ; GitHub Pages publié par Actions, actions épinglées par SHA.
- Ne pas committer `node_modules/`, `dist/`, `.env`, identifiants ni réglages d’IDE.
- Fins de ligne LF (`.gitattributes`), même avec `core.autocrlf=true`.
- Pas de `push --force`, de `reset --hard` ni de réécriture d’historique sans demande explicite.
