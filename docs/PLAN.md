# Plan produit et technique : Horizon

> **1er décembre 2026 : Horizon est publié en application web installable (PWA)**, à la demande de l’utilisateur, à l’adresse https://gharel.github.io/horizon/ (ADR 0004). Rust et Tauri sont abandonnés pour l’instant : les parties de ce plan propres à la version de bureau (§ 7 architecture, § 8 détection sous Windows, icône de notification, voile multi-écrans, frontière de frappe, SQLite) décrivent une éventuelle version de bureau. Le produit (§ 1 à 5), la charte et les contenus valent pour la PWA. Organisation et commandes à jour : `AGENTS.md`.
>
> Statut d’origine : proposition du 30 novembre 2026. Nom **Horizon** validé le 30 novembre 2026. Maquette : `maquette/index.html`. Recherche : `docs/RECHERCHE.md`. Benchmark : `docs/BENCHMARK.md`.
>
> Décisions validées le 30 novembre 2026 : **Tauri 2** (cœur Rust, interface Preact + TypeScript, ADR 0001) ; **Windows 11 seul** ; préréglage **Recommandé** par défaut ; **dépôt GitHub public** ; interface **en français, prête à traduire** (ADR 0003) ; **aucun équipement supposé** par défaut, à déclarer dans les réglages. Licence **MIT** ; **pas de signature de code** pour l’instant (avertissement SmartScreen accepté).

## 1. Le problème

Huit heures par jour devant un écran : les yeux sèchent et fatiguent, la nuque et les épaules se raidissent, on reste assis une heure et demie sans s’en rendre compte. Les conseils sont connus (regarder au loin, se lever, bouger), mais on les oublie dès qu’on est concentré.

Les applications de rappel existent, mais sous Windows elles sont lourdes (Electron), datées ou abandonnées, et **toutes interrompent au mauvais moment** : en pleine visio, pendant une présentation, au milieu d’une phrase. Un rappel mal placé finit coupé au bout de deux jours, et l’effet disparaît avec lui (`docs/RECHERCHE.md`, § 1 et 6).

## 2. La proposition

**Des pauses qu’on garde : au bon moment, sans voler le focus, fondées sur la recherche.**

1. **Regard au loin** (toutes les 20 min, 20 s) : une petite carte dans un coin, **qui ne prend jamais le focus**. Un **tintement doux** annonce la fin, puisqu’on regarde ailleurs. Consigne : le point le plus lointain, cligner lentement en fermant bien les paupières.
2. **Pause active** (toutes les 40 min, 3 min) : préavis de 30 s, puis un voile sur tous les écrans **à la première pause de frappe**. Une activité concrète tirée de **celles que la personne a choisies** (marcher, escaliers d’un bon pas, regarder dehors vers une vraie nature, respirer lentement, parler à quelqu’un, remplir son verre), qu’on peut changer. Partir sans rien toucher suffit : l’absence est comptée.
3. **Vraie pause** (toutes les 2 h, 15 min) : même voile, plus long ; elle remplace la pause active qui tombe au même moment.
4. **Discrétion** : les rappels **attendent la fin d’une visio** (micro ou caméra en cours d’utilisation), d’une présentation ou d’un plein écran, respectent « Ne pas déranger », se taisent hors des horaires de travail. Une absence (inactivité, verrouillage, veille) remet les compteurs à zéro. Sourdine en un clic : 30 min, 1 h, jusqu’à demain.
5. **Panneau « Aujourd’hui »** (clic sur l’icône) : prochain rappel, temps depuis la dernière pause, les trois rythmes, la frise de la journée, trois chiffres, « Faire une pause maintenant ». L’icône elle-même est un anneau qui se remplit.
6. **Bilan** : la semaine sans note ni reproche ; le chiffre clé est la **plus longue période d’écran sans pause**. Une fois par semaine, trois curseurs facultatifs (yeux, nuque et épaules, bas du dos) pour voir si ça aide vraiment.
7. **Programmes facultatifs** : **nuque et épaules, 2 min par jour** (activé par défaut ; sans équipement : serrer les omoplates, pompes au bureau, élévations latérales ; avec un élastique déclaré : élévations latérales à l’élastique, l’exercice le mieux étayé) ; **dos et tronc, 3 min deux fois par semaine** (l’exercice régulier réduit le risque d’un nouvel épisode de mal de dos) ; **yeux secs**, exercice de clignement ; **bureau assis-debout**, alternance sans rester figé.
8. **Poste de travail** : un assistant de deux minutes au premier lancement (distance, hauteur d’écran, reflets, taille du texte, appuis, appui d’avant-bras et souris adaptée en cas de douleur de nuque, portable, contrôle de la vue), revu tous les trois mois.
9. **Moments de la journée** : **lumière du matin** (à la première vraie pause, sortir ou s’installer près d’une fenêtre) ; **pause déjeuner protégée** (rien n’est compté, un seul rappel, activité libre) ; **fin de journée** facultative (résumé à l’heure choisie, pour décrocher). Ajouts du 30 novembre 2026, fondés sur `docs/RECHERCHE.md` § 11.
10. **Exercices illustrés** : une bibliothèque de **30 postures illustrées** (15 assises, 10 debout, 5 de renforcement : nuque, épaules, bras, dos, flancs, poignets, hanches, cuisses, mollets, équilibre), les **programmes** de renforcement (nuque-épaules, dos et tronc) et une **séance du jour** de 5 min. Chaque posture a son **illustration**, trois consignes et un minuteur ; une séance se compose comme une liste (illustration, nom, durée réglable avec − et +) ; un tintement annonce le changement de côté. Maintien de 15 à 30 s, deux fois par côté, tension légère, jamais de douleur. Une séance peut remplacer l’activité d’une pause active ou se lancer à tout moment.
11. **Respirer** : respiration lente (par défaut, 5 min conseillées), soupir cyclique, expiration longue, respiration abdominale, respiration carrée, 4-7-8. Une bulle qui grandit et se vide guide le rythme ; précautions affichées, rétentions signalées. **Méditer**, écran à part : trois **pauses de pleine conscience** (pause de trois minutes, scan du corps, regard posé), en 1, 3 ou 5 min, étapes affichées et marquées d’un tintement doux. Présentées comme des pauses de calme, jamais comme des soins (`docs/RECHERCHE.md` § 12).
12. **Poste de travail illustré** : une silhouette assise au bureau, avec six réglages numérotés (écran : distance, hauteur ; siège et bureau : coudes, bas du dos, cuisses, pieds), un filtre Écran ou Siège, et des valeurs sourcées dont les écarts entre sources sont dits.
13. **Équipement** (Réglages) : rien n’est supposé par défaut, tout se fait sans matériel. Matériel : élastique, bureau assis-debout, écran séparé ou support pour portable, siège réglable, repose-pieds. Autour de soi : escaliers à proximité, fenêtre ou extérieur accessible (coché par défaut). Chaque élément change ce qu’Horizon propose : programme nuque-épaules, alternance assis-debout, activité « escaliers », conseils du poste de travail. Demandé aussi au premier lancement.

### Principes

- **Local, privé** : pas de compte, aucune télémétrie, aucune requête réseau à l’exécution (hors vérification de mise à jour, désactivable). Pas de webcam. Les capteurs lisent un **état** (inactif, micro utilisé, plein écran), jamais un contenu.
- **Léger** : aucune fenêtre au repos ; le cœur Rust tourne seul avec l’icône. Objectifs à mesurer au lot 0 : moins de 40 Mo de mémoire et CPU proche de 0 % au repos.
- **Respectueux** : jamais de focus volé, jamais de voile pendant une visio ou une présentation, jamais deux interruptions d’affilée, pas de culpabilisation.
- **Honnête** : chaque réglage par défaut renvoie à ses sources, y compris quand la preuve est faible ; aucune allégation santé (liste dans `docs/RECHERCHE.md`, § 9). Outil de bien-être, pas dispositif médical.
- **Accessible** : WCAG 2.2 AA dans chaque fenêtre, clavier, lecteur d’écran, mouvement réduit, sons facultatifs.
- **Français soigné**, thème clair, sombre ou système.

### Hors périmètre de la version 1

Webcam (distance, posture, clignements), compteur de pas (un PC n’a pas de capteur), blocage des notifications et des courriels, rappel de coucher, programme de pleine conscience sur plusieurs semaines, guidage vocal (version 2), synchronisation entre appareils, application mobile, intégration au calendrier, classements et badges, tableau de bord pour l’employeur (les données restent à la personne), macOS et Linux (Windows seul).

## 3. Utilisateurs cibles

| Profil | Besoin principal |
| --- | --- |
| Employé de bureau, développeur, formateur | Ne plus rester une heure et demie sans bouger, sans être coupé en visio |
| Personne qui a déjà mal (yeux secs, nuque) | Des gestes qui marchent vraiment, sans promesse miracle |
| Télétravailleur sur portable | Régler son poste une fois et garder un rythme seul chez soi |
| Utilisateur de bureau assis-debout | Alterner au lieu de rester debout figé |

## 4. Parcours clés

1. **Premier lancement** (2 min) : bienvenue, préréglage (Recommandé proposé), horaires, équipement (rien coché par défaut), assistant « Poste de travail ». Horizon file dans la zone de notification.
2. **Regard au loin** (20 s) : la carte apparaît, on lève les yeux, le tintement sonne, la carte disparaît. Si on continue à taper, elle reste discrète puis se retire ; c’est noté « passé ».
3. **Pause active** (3 min) : préavis « Dans 30 s », on finit sa phrase ; le voile arrive à la pause de frappe ; on part ; au retour, « Bon retour », le voile disparaît.
4. **Visio** : le micro s’allume, les rappels attendent ; à la fin de l’appel, une seule pause est proposée (la plus importante en retard), après une minute de battement.
5. **Coup d’œil** : clic sur l’icône, panneau « Aujourd’hui », « Faire une pause maintenant » ou sourdine.
6. **Vendredi** : bilan de la semaine, curseurs de ressenti, éventuellement un réglage ajusté.
7. **Programme nuque-épaules** (2 min, l’après-midi) : à la vraie pause, l’exercice guidé (séries, rythme, progression de l’élastique) remplace l’idée de mouvement.

## 5. Rythmes et planificateur

### Préréglages

| Préréglage | Regard au loin | Pause active | Vraie pause |
| --- | --- | --- | --- |
| Doux | 30 min · 30 s | 1 h · 5 min | 2 h 30 · 20 min |
| **Recommandé** | **20 min · 20 s** | **40 min · 3 min** | **2 h · 15 min** |
| Soutenu | 10 min · 20 s | 20 min · 2 min | 1 h · 10 min |

Doux espace les rappels et allonge chacun ; Soutenu les rapproche et les raccourcit (pauses fréquentes et courtes, `docs/RECHERCHE.md`). Le regard au loin ne descend pas sous 20 s.

Toutes les valeurs restent réglables (regard : 10 à 60 min, 20 à 60 s ; pause active : 20 à 90 min, 1 à 10 min ; vraie pause : 1 h à 4 h, 5 à 30 min). Un réglage modifié fait passer le préréglage à « Personnalisé ».

### Règles

1. **Temps d’écran** : chaque rythme a un compteur de temps **actif** (session ouverte, dans les horaires, pas en absence). Le temps hors horaires ou en sourdine n’est pas compté.
2. **Absence** : une inactivité continue (clavier et souris), un verrouillage ou une veille **au moins égale à la durée d’un rythme** le satisfait, ainsi que tous les rythmes plus courts. 20 s d’inactivité remettent le regard au loin à zéro ; 3 min, aussi la pause active ; 15 min, tout.
3. **Hiérarchie et fusion** : vraie pause > pause active > regard au loin. Un rappel plus long dû dans les **5 minutes** absorbe les plus courts (noté « absorbé ») ; jamais deux rappels affichés ensemble, jamais deux interruptions à moins de 5 min.
4. **Frontière de frappe** : le voile n’apparaît qu’après **2 s sans frappe** (une fin de phrase), au plus tard 60 s après l’échéance. La carte du regard, non modale, n’attend pas.
5. **Préavis** : 30 s avant un voile, une notification « Dans 30 s » avec Maintenant, Dans 5 min, Passer.
6. **Contexte** : en visio, présentation, plein écran ou « Ne pas déranger », aucun voile ni carte ; les rappels attendent. À la fin, après 60 s, **un seul** rappel : le plus important en retard. En plein écran, une pause longtemps retardée (plus de 30 min) devient une notification discrète.
7. **Reports** : 5 min ; en mode normal, illimités mais notés ; en **mode strict**, deux reports d’affilée au plus et pas de « Passer ».
8. **Issue d’un rappel** : « faite » si l’inactivité a couvert au moins 80 % de la durée, ou sur « C’est fait » ; « passée » sur « Passer » ou si la frappe continue pendant la carte ; « absorbée » si un rappel plus long l’a remplacée ; « absence » si une absence l’a satisfaite avant l’échéance.
9. **Pause manuelle** : « Faire une pause maintenant » lance une pause active et remet à zéro les rythmes qu’elle satisfait.
10. **Programmes** : nuque-épaules proposé une fois par jour, 5 jours sur 7, à la première vraie pause après 13 h (réglable) ; dos et tronc, deux jours par semaine, à une autre vraie pause.
11. **Activités** : tirées parmi celles que la personne a gardées, sans répéter la précédente ; « escaliers d’un bon pas » seulement en pause active ; « respirer lentement » aussi proposé quand on ne peut pas quitter son poste ; la première vraie pause du matin propose d’abord la lumière du jour.
12. **Déjeuner** : pendant la plage choisie (12 h à 13 h par défaut), aucun compteur ne tourne et aucun rappel ne sonne, sauf un seul au début pour quitter l’écran. Si la personne travaille pendant la plage, les compteurs repartent normalement après.
13. **Fin de journée** (facultative) : à l’heure choisie, le résumé du jour et la proposition de fermer ; jamais de reproche sur le temps passé.

### Chiffres affichés

- **Sans pause depuis** : temps actif depuis la dernière pause d’au moins 2 min (pause active, vraie pause ou absence). Horizon ne sait pas si l’on est assis : il ne le prétend pas.
- **Plus longue période sans pause** du jour, moyenne de la semaine.
- Rappels faits sur proposés, par rythme ; reportés, passés.

## 6. Modèle de données (première version)

```rust
pub enum Rythme { Yeux, Bouger, Pause }

pub struct ReglageRythme {
    pub actif: bool,
    pub intervalle: Duration,
    pub duree: Duration,
}

pub struct Reglages {
    pub prereglage: Prereglage,            // Doux, Recommande, Soutenu, Personnalise
    pub yeux: ReglageRythme,
    pub bouger: ReglageRythme,
    pub pause: ReglageRythme,
    pub fenetre_fusion: Duration,          // 5 min
    pub preavis: Duration,                 // 30 s
    pub silence_frappe: Duration,          // 2 s
    pub attente_frappe_max: Duration,      // 60 s
    pub report: Duration,                  // 5 min
    pub mode_strict: bool,
    pub discretion: Discretion,            // visio, plein écran, ne pas déranger : booléens
    pub horaires: Horaires,                // jours, plages
    pub programmes: Programmes,            // nuque_epaules, dos_tronc, clignement, assis_debout
    pub activites: Vec<Activite>,          // Marcher, Escaliers, RegarderDehors, Respirer, Parler, Boire, Aerer
    pub moments: Moments,                  // lumiere_matin, dejeuner: Option<Plage>, fin_de_journee: Option<NaiveTime>
    pub equipement: Equipement,            // elastique, assis_debout, ecran_separe, siege_reglable, repose_pieds,
                                           // escaliers : false par défaut ; exterieur : true
    pub langue: String,                    // « fr » ; catalogues Fluent (ADR 0003)
    pub sons: bool,
    pub theme: Theme,                      // Systeme, Clair, Sombre
}

pub enum Contexte { Libre, Visio, Presentation, PleinEcran, NePasDeranger }

/// Entrées du planificateur, fournies par la boucle (horloge injectée).
pub enum Evenement {
    Tic { maintenant: Instant, inactif_depuis: Duration },
    Session(Session),                      // Verrouillee, Deverrouillee, Veille, Reveil
    Contexte(Contexte),
    Reponse(Reponse),                      // Maintenant, Reporter, Passer, Fait
    Sourdine { jusqua: Option<Instant> },
}

/// Sorties : ce que l'application doit faire, rien de plus.
pub enum Commande {
    AfficherCarte(Rythme),                 // regard au loin, non modale
    Preavis(Rythme),
    AfficherVoile(Rythme),                 // un voile par écran
    Notifier(Rythme),                      // repli discret
    Masquer,
    Tinter,
    Journaliser(EntreeJournal),
}

pub struct EntreeJournal {
    pub rythme: Rythme,
    pub prevu_a: DateTime<Local>,
    pub montre_a: Option<DateTime<Local>>,
    pub issue: Issue,                      // Faite { par: Inactivite | Bouton }, Passee, Absorbee, Absence
    pub reports: u8,
    pub retarde_par: Option<Contexte>,
}

pub struct Ressenti { pub semaine: IsoWeek, pub yeux: u8, pub nuque: u8, pub dos: u8 } // 0 à 10
```

**Contenus guidés** (données statiques versionnées dans `ui/contenus/`, pas en base) :

```ts
type Pose = {                      // médaillon fourni : ui/illustrations/<id>.webp (480 × 480, fond transparent)
  id: string;                      // assis, nuque, torsion… ; elastique réutilise elevations
  vue: 'profil' | 'face' | 'dos';
  position: 'assis' | 'debout';
  zones: string[];                 // zones travaillées, affichées en pastilles
};
type Exercice = {
  id: string; titre: string; pose: Pose; zone: string; position: 'assis' | 'debout';
  maintien?: [number, number];     // secondes, ex. [15, 30]
  repetitions?: number; parCote: boolean;
  consignes: [string, string, string];
  precautions: string[];           // ex. « arrêter en cas de douleur vive »
  source: string;                  // renvoi à docs/RECHERCHE.md
};
type TechniqueRespiration = {
  id: string; nom: string;
  phases?: { texte: string; secondes: number; remplissage: number }[]; // bulle de 0 à 1
  guide?: { titre: string; texte: string }[];                          // pleine conscience
  retention: boolean; dureeConseillee: number;                         // minutes
};
```

**Stockage** : SQLite dans `%APPDATA%\Horizon\horizon.db` (rusqlite, migrations versionnées) : `reglages` (clé, valeur JSON), `journal`, `activite` (plages d’écran actif, pour la frise et la plus longue période sans pause), `ressentis`, `programmes` (séances, niveau d’élastique). Export JSON et CSV ; import JSON validé (un fichier invalide est refusé sans rien écraser). Rien n’est enregistré sur les applications utilisées.

## 7. Architecture

```
Cargo.toml                Espace de travail
crates/coeur/             horizon-coeur : réglages, planificateur (machine à états pure), statistiques.
                          Aucune entrée-sortie, aucune horloge réelle : tout arrive par Evenement.
crates/capteurs/          horizon-capteurs : trait Capteurs ; implémentation Windows (crate windows,
                          windows-registry) ; implémentation simulée pour les tests et le développement
src-tauri/                Application Tauri 2 : boucle du moteur, icône et menu, fenêtres à la demande,
                          commandes, SQLite (rusqlite), démarrage automatique, instance unique, notifications
langues/fr/                Catalogues Fluent (.ftl) : tous les textes affichés, partagés par Rust et l’interface
ui/                       Preact + TypeScript + Vite : une page par fenêtre (panneau, carte, voile, préavis,
                          réglages, bilan, poste, exercices, séance, respirer, bienvenue), jetons de la charte,
                          typographie française ; ui/illustrations/ (30 médaillons WebP), ui/schema-poste.ts (schéma SVG du poste) et ui/contenus/
                          (postures, programmes, techniques de respiration)
maquette/index.html       Maquette de référence (données fictives)
docs/                     PLAN, RECHERCHE, BENCHMARK, adr/, specs/
```

**Boucle du moteur** (un fil, tic d’une seconde) : lire l’inactivité (`GetLastInputInfo`, quasi gratuit), passer l’évènement au planificateur, exécuter ses commandes. Les capteurs plus coûteux (registre micro et caméra, état des notifications) ne sont lus que lorsqu’un rappel approche (2 min avant) ou qu’un contexte est en cours, toutes les 5 s. Les évènements de session (verrouillage, veille) arrivent par une fenêtre de messages Win32 cachée.

**Fenêtres, toutes créées à la demande puis détruites** (ADR 0001) :

| Fenêtre | Comportement |
| --- | --- |
| Panneau « Aujourd’hui » | Sans bordure, ancrée au-dessus de l’icône, se ferme à la perte du focus |
| Carte du regard au loin | Sans bordure, toujours au premier plan, **sans focus** (`focus: false`), hors barre des tâches, coin bas droit de l’écran actif |
| Préavis | Même gabarit que la carte |
| Voile | Une fenêtre par écran (`available_monitors`), plein écran, toujours au premier plan ; **créée pendant le préavis** pour masquer le démarrage à froid de WebView2 |
| Réglages, Bilan, Poste, Bienvenue | Fenêtres normales |

**Icône** : un anneau de progression, 13 images par thème générées au build (0 à 12 douzièmes), changées au plus une fois par minute. Menu : Faire une pause maintenant, Sourdine (30 min, 1 h, jusqu’à demain), Réglages, Bilan, Quitter.

**Sons** : joués par la fenêtre affichée (carte ou voile), fichiers embarqués, volume doux ; désactivables.

**Crates prévues** (versions relevées le 30/11/2026, à revérifier à l’installation) : `tauri` 2.13, `tauri-plugin-autostart` 2.7, `tauri-plugin-single-instance` 2.5, `tauri-plugin-notification` 2.8, `rusqlite` 0.43 (`bundled`), `windows` 0.62, `windows-registry`, `serde`, `chrono`, `proptest` (tests). Traduction : `fluent-bundle` côté Rust (notifications, menu), `@fluent/bundle` côté interface, mêmes fichiers `langues/fr/*.ftl`. Éviter `user-idle` et `single-instance`, figés depuis des années.

## 8. Détection du contexte sous Windows

| Signal | API | Fiabilité | Repli |
| --- | --- | --- | --- |
| Inactivité | `GetLastInputInfo` | Documentée, sûre | Aucun besoin |
| Verrouillage | `WTSRegisterSessionNotification` (`WTS_SESSION_LOCK`, `UNLOCK`) | Documentée | Inactivité |
| Veille | `RegisterSuspendResumeNotification` (`WM_POWERBROADCAST`) | Documentée | Écart d’horloge murale |
| Plein écran, présentation, jeu | `SHQueryUserNotificationState` (`QUNS_BUSY`, `QUNS_PRESENTATION_MODE`, `QUNS_RUNNING_D3D_FULL_SCREEN`) | Documentée | Aucun |
| Visio (micro ou caméra utilisés) | Registre `HKCU\…\CapabilityAccessManager\ConsentStore\{microphone,webcam}` : `LastUsedTimeStop = 0` (sous-clés par appli et `NonPackaged`) | **Non documentée**, à valider sur Teams, Zoom, Meet dans Chrome et Edge, Discord | Sourdine en un clic, « Je suis en réunion » dans le préavis |
| Session Focus | `Windows.UI.Shell.FocusSessionManager.IsFocusActive` | Documentée, accès hors application empaquetée à vérifier | État des notifications |
| « Ne pas déranger » seul | Aucune API documentée (clé WNF non documentée) | Expérimental, **désactivé par défaut** | Sourdine manuelle |

Détails et décision : `docs/adr/0002-detection-du-contexte.md`.

## 9. Charte

Charte propre à Horizon (projet personnel, pas la charte Skazy, pas « gh. ») : calme, lisible, une idée d’horizon.

- **Police** : Manrope (OFL), embarquée dans l’application ; chiffres tabulaires pour les comptes à rebours.
- **Couleurs** : fond brume (`#f4f2ec`, sombre `#101417`), cartes blanches à ombre douce, **bleu pétrole** en couleur principale (`#1e5d6c`), **soleil couchant** en accent (`#e9875a`). Une couleur par rythme : bleu ciel (regard au loin), vert (pause active), ambre (vraie pause), violet (visio).
- **Formes** : cartes arrondies (16 px), pilules au rayon égal à la moitié de leur hauteur (22 px pour 44 px, 12 px pour une pastille, jamais 999px), icônes au trait (dessin Lucide, licence ISC), pas d’emoji.
- **Logo** : un soleil posé sur la ligne d’horizon, dans un carré arrondi bleu pétrole.
- **Illustrations** : 30 médaillons fournis par le porteur du projet, découpés de ses planches (disque gris clair, numéro effacé, fond transparent pour le thème sombre). Un personnage récurrent : carré court, **brassière bleu ciel**, **legging gris**, pieds nus, chaise grise et bureau en bois clair ; profil, face ou dos selon la posture. Même rendu en thème clair et sombre. Seul le schéma du poste de travail reste dessiné en SVG. Aucune image reprise d’une banque d’images ou d’une autre application ; droits de publication confirmés avant le dépôt public.

## 10. Qualité et vérification

- **Cœur** : tests unitaires et **propriétés** (`proptest`) sur des journées simulées : jamais deux rappels affichés ensemble ; jamais de voile en visio, présentation ou plein écran ; une absence au moins égale à une durée satisfait le rythme ; un rappel long absorbe les courts de la fenêtre de fusion ; reports bornés en mode strict ; rien hors horaires. Scénarios « journée type » figés (tests dorés).
- **Capteurs** : implémentation simulée pour tous les tests ; une liste de vérification manuelle pour la détection de visio (Teams, Zoom, Meet, Discord), refaite à chaque version.
- **Interface** : Vitest pour les fonctions ; Playwright sur les pages servies par Vite avec l’IPC Tauri simulé, axe-core, clair et sombre, mouvement réduit, 100 % et 200 % de zoom.
- **Budgets** : mémoire au repos et CPU mesurés à chaque version (lot 0 fixe les seuils) ; voile visible moins de 300 ms après la fin du préavis ; installeur de moins de 10 Mo.
- **Intégration continue** (GitHub Actions, Windows) : `cargo fmt`, `clippy -D warnings`, `cargo test`, vérifications et tests de l’interface, construction de l’installeur.

## 11. Lots

| Lot | Contenu | Résultat |
| --- | --- | --- |
| 0 · Fondations | Espace de travail, CI, charte et jetons, icône et menu, instance unique, démarrage automatique, SQLite et migrations, **mesure mémoire et CPU** | Une icône qui vit, mesurée |
| 1 · Regard au loin | Planificateur pur et testé, inactivité, verrouillage et veille, carte sans focus et tintement, anneau de l’icône, panneau « Aujourd’hui » simple | La règle 20-20-20 utilisable tous les jours |
| 2 · Pauses | Préavis, voile multi-écrans, frontière de frappe, reports, passer, « C’est fait », activités de pause au choix, vraie pause, mode strict | Les trois rythmes complets |
| 3 · Discrétion | Visio (micro, caméra), plein écran et présentation, Focus, horaires, sourdine, pause déjeuner protégée | Plus jamais interrompu au mauvais moment |
| 4 · Bilan | Journal, frise du jour, semaine, ressenti hebdomadaire, fin de journée, export et import | Savoir si ça aide |
| 5 · Exercices et poste | Silhouettes, 30 postures illustrées et séance du jour, programmes nuque-épaules et dos et tronc avec progression, Respirer (6 techniques), Méditer (3 pauses de pleine conscience), clignement « yeux secs », assis-debout, lumière du matin, poste de travail illustré et rappel trimestriel, « Pourquoi ces valeurs » dans l’application, bienvenue | **Version 1** |
| 6 · Diffusion | Installeur Windows (non signé pour l’instant), mises à jour par GitHub Releases, page de présentation | Partageable |

Chaque lot commence par une spec courte dans `docs/specs/` (contexte, critères d’acceptation vérifiables, hors périmètre), validée avant le code.

## 12. Risques

| Risque | Parade |
| --- | --- |
| Détection de visio non documentée, qui peut casser | Tests réels à chaque version ; repli manuel visible ; en cas de doute, on attend plutôt qu’interrompre |
| Pas d’API pour « Ne pas déranger » | Focus et état des notifications d’abord ; clé WNF en option expérimentale |
| Démarrage à froid de WebView2 pour le voile | Création pendant le préavis ; mesure au lot 2 ; repli Slint pour le seul voile si besoin |
| Mémoire au repos plus haute que prévu | Mesure dès le lot 0 ; aucune WebView vivante au repos ; plan B Slint (ADR 0001) |
| Avertissement SmartScreen sans signature | Signature de code au lot 6 (coût à décider) ; en attendant, usage personnel |
| Fatigue des rappels, application coupée | Fusion, frontière de frappe, contexte, bilan sans reproche, préréglage Doux |
| Allégations santé, statut de dispositif médical | Vocabulaire de `docs/RECHERCHE.md` § 9 ; aucune finalité de diagnostic ou de traitement |

## 13. Questions ouvertes

1. ~~**Nom**~~ : **Horizon**, validé le 30 novembre 2026.
2. ~~**Pile**~~ : **Tauri 2**, validé le 30 novembre 2026.
3. ~~**Plateformes**~~ : **Windows seul**.
4. ~~**Dépôt et diffusion**~~ : dépôt GitHub **public** `gharel/horizon`, licence **MIT**, pas de signature de code pour l’instant.
5. ~~**Préréglage par défaut**~~ : **Recommandé**.
6. ~~**Langue**~~ : **français**, tous les textes en catalogues pour traduire plus tard (ADR 0003).
7. ~~**Équipement**~~ : déclaré dans les réglages, **aucun par défaut**, Horizon s’adapte.
