# Benchmark des applications de pauses : Horizon

> Relevé du 30 novembre 2026 (sites, dépôts GitHub, issues triées par réactions). Les fonctions marquées « ? » n’ont pas pu être vérifiées.

## Fiche d’identité

| Application | Systèmes | Licence, prix | Technologie | Dernière version |
| --- | --- | --- | --- | --- |
| Stretchly | Windows, macOS, Linux | BSD-2, gratuit | Electron | 1.22.1 (13/08/2026) |
| Workrave | Windows, Linux (portage macOS inachevé) | GPL-3, gratuit | C++, GTK | 1.11.6 (29/11/2026) |
| Safe Eyes | Linux | GPL-3, gratuit | Python, GTK | 3.6.3 (26/11/2026) |
| BreakTimer | Windows, macOS, Linux | GPL-3, gratuit | Electron | 2.0.3 (13/11/2025), un an sans version |
| EyeLeo | Windows | gratuit | ? | 1.1, abandonné |
| Big Stretch Reminder | Windows | gratuit (dons) | ? | figé depuis 2020 |
| Time Out (Dejal) | macOS | gratuit, soutien de 4,99 à 79,99 $ | natif | 4.1 (23/11/2026) |
| LookAway | macOS (et iOS) | 19 à 99 $, achat unique | natif | 2.5.1 (18/11/2026) |
| Pandan | macOS | gratuit | natif | 1.18.1 |
| Blink Eye | Windows, macOS, Linux | GPL-3 avec restrictions commerciales, freemium | **Tauri** (Rust, TypeScript) | 2.9.3 (19/11/2026) |
| Sane Break | Windows, macOS, Linux | libre | C++, Qt 6 | 0.10.7 (03/11/2026) |
| StretchBreak | Linux (GNOME) | GPL-3 | Rust, GTK | ? |

## Fonctions

O : oui ; N : non ; ~ : partiel ou bogué ; ? : non documenté.

| Application | Micro et longue pause | Absence = pause | Plein écran, Ne pas déranger | Visio (micro, caméra) | Mode strict | Exercices | Statistiques | Multi-écran | Préavis, report |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Stretchly | O | O (~ Wayland) | DND O, plein écran N (#355) | N (#969 ouvert) | O | idées en texte | N | O | O, O |
| Workrave | O, plus limite journalière | O (~ veille, #314) | ~ (mode silencieux manuel) | N | O | O (animés, anciens) | O (cassées en 1.11.1) | O | O, O |
| Safe Eyes | O | O | O (extension) | N | O | O | O (extension) | O | O, O |
| BreakTimer | N, un seul minuteur (#77) | O (bogues #463) | N (#424) | N | ~ | N | N | ~ | O, O |
| Time Out | O | O | O (règles par appli, calendrier, Focus, plein écran) | O (scripts de réunion) | ~ | ~ | O | O | O, O |
| LookAway | O, plus clignement et posture | O | O (jeux, vidéo, enregistrement) | O | ? | N | ? | ? | O, O |
| Pandan | rappel doux seulement | O | N | N (un appel passe pour une absence) | N | N | historique 120 j | ? | N |
| Blink Eye | ? | ? | ? | ? | ? | écrans de rappel | O (payant) | ? | ? |
| Sane Break | O, approche douce | O | exclusions par appli | N | ~ | N | O | O | O |

## Critiques fréquentes

- **Stretchly** : pas de pause suspendue en plein écran (#355) ; pas de pause automatique pendant une visio (#969) ; inactivité non détectée sous Wayland (#1261) ; intensité d’usage ignorée (#543) ; pas de planification (#1248) ; fatigue des notifications (#1892).
- **BreakTimer** : un seul minuteur (#77, le plus voté) ; compteur bloqué « dans moins d’une minute » (#206) ; rien en plein écran (#191, #424) ; pas de raccourcis (#213).
- **Workrave** : pas de suspension pour une durée donnée (#98) ; durée d’inactivité non réglable (#120) ; veille non comptée comme repos (#314) ; mode jeu et plein écran (#410).
- **Safe Eyes** : inactivité sous Wayland (#391) ; gels (#911) ; demande d’un mode moins intrusif (#275).

## Ce que personne ne fait bien

1. **Sous Windows, aucune application à la fois moderne, légère et maintenue.** Les deux multi-plateformes maintenues sont en Electron ; Workrave a un rendu daté ; EyeLeo et Big Stretch sont abandonnés. Les meilleures expériences (LookAway, Time Out) sont réservées à macOS.
2. **Aucune détection de visio sous Windows**, alors qu’elle est demandée (Stretchly #969) et existe sur macOS.
3. **Plein écran et présentation mal gérés** (Stretchly, BreakTimer, Safe Eyes).
4. **Absence, veille et verrouillage pas toujours comptés comme pause** (Workrave, BreakTimer).
5. **Pas d’exercices guidés modernes** : du texte, ou les animations anciennes de Workrave.
6. **Des statistiques qui ne disent pas si l’on respecte vraiment ses pauses**, ni si l’on se sent mieux.
7. **Peu de nuances** : minuteurs multiples, horaires de travail, « sourdine jusqu’à demain », mode strict progressif.
8. **Accessibilité jamais mise en avant** (contrastes, lecteur d’écran, mouvement réduit).
9. **Aucune ne justifie ses réglages par la recherche**, ni ne dit ce qui est peu prouvé.

## Positionnement d’Horizon

Une application **Windows d’abord, native et légère** (Rust, aucune fenêtre au repos), qui reprend le meilleur de Time Out et LookAway : **elle attend la fin des visios et des présentations, compte les absences, interrompt à une pause de frappe et ne vole jamais le focus**. Elle ajoute ce qui manque partout : des réglages par défaut **sourcés**, un programme **nuque-épaules** de 2 minutes, un **bilan honnête** (plus longue période sans pause, ressenti hebdomadaire) et une interface accessible, en français.

Sources principales : dépôts GitHub de Stretchly, Workrave, Safe Eyes, BreakTimer, Blink Eye et Sane Break (versions et issues) ; dejal.com/timeout ; lookaway.com ; sindresorhus.com/pandan ; blinkeye.app ; alternativeto.net (EyeLeo, Big Stretch Reminder) ; linuxlinks.com (StretchBreak).
