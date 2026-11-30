# ADR 0002 : détection du contexte sous Windows

- Statut : **remplacé en partie** par l’ADR 0004 (1er décembre 2026) : dans la version web, seule la présence est détectée (API du navigateur) ; le reste vaut pour une future version de bureau
- Contexte : `docs/PLAN.md` § 5 et § 8, `docs/RECHERCHE.md` § 6

## Contexte

Un rappel qui tombe pendant une visio, une présentation ou une phrase en cours finit par faire couper l’application (Iqbal et Bailey 2008 ; Morris et al. 2008). C’est aussi le premier manque relevé dans le benchmark : aucune application Windows ne détecte les visios. Horizon doit donc connaître l’**état** de la machine, sans jamais en lire le contenu.

## Décision proposée

Un trait `Capteurs` dans `crates/capteurs`, avec une implémentation Windows et une implémentation simulée. Chaque signal a une source et un repli :

| Signal | Source | Statut |
| --- | --- | --- |
| Inactivité | `GetLastInputInfo` (tic d’une seconde) | Documenté |
| Frontière de frappe | Même source : 2 s sans entrée | Documenté |
| Verrouillage | `WTSRegisterSessionNotification`, fenêtre de messages cachée | Documenté |
| Veille, réveil | `RegisterSuspendResumeNotification` | Documenté |
| Plein écran, présentation, jeu | `SHQueryUserNotificationState` (`QUNS_BUSY`, `QUNS_PRESENTATION_MODE`, `QUNS_RUNNING_D3D_FULL_SCREEN`) ; `QUNS_QUIET_TIME` **ne veut pas dire** « Ne pas déranger » | Documenté |
| Visio | Registre `HKCU\Software\Microsoft\Windows\CurrentVersion\CapabilityAccessManager\ConsentStore\{microphone,webcam}`, sous-clés par application et `NonPackaged` : `LastUsedTimeStop = 0` signifie un usage en cours | **Heuristique non documentée** |
| Session Focus | `Windows.UI.Shell.FocusSessionManager.IsFocusActive` | Documenté ; accès depuis une application non empaquetée à vérifier |
| « Ne pas déranger » seul | Clé WNF `WNF_SHEL_QUIETHOURS_ACTIVE_PROFILE_CHANGED` | **Non documenté**, option expérimentale désactivée par défaut |

Règles :

- **Lire un état, jamais un contenu** : pas de titre de fenêtre, pas de nom d’application enregistré, pas d’accès au micro ni à la caméra eux-mêmes (on lit seulement si Windows les dit utilisés).
- **Sobriété** : registre et état des notifications lus toutes les 5 s seulement à l’approche d’un rappel (2 min avant) ou pendant un contexte en cours.
- **Dans le doute, attendre** : si un capteur échoue ou répond de façon incohérente, le rappel attend plutôt que d’interrompre ; au-delà de 30 min de retard, une notification discrète remplace le voile.
- **Repli manuel visible** : sourdine en un clic (30 min, 1 h, jusqu’à demain) et « Je suis en réunion » dans le préavis.
- Les heuristiques non documentées vivent dans `crates/capteurs/src/windows/` avec un commentaire qui le dit, et une liste de vérification manuelle à refaire à chaque version (Teams, Zoom, Meet dans Chrome et Edge, Discord).

## Conséquences

- Horizon comble le manque principal des applications Windows, au prix d’une heuristique à surveiller à chaque mise à jour de Windows.
- Le cœur ne connaît que `Contexte` (Libre, Visio, Presentation, PleinEcran, NePasDeranger) : changer de source ne touche pas au planificateur.
- macOS et Linux demanderont leurs propres implémentations du trait (lot 6).
