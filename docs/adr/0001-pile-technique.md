# ADR 0001 : pile technique

- Statut : **remplacé** par l’ADR 0004 (1er décembre 2026 : application web installable) ; accepté le 30 novembre 2026
- Contexte : `docs/PLAN.md` § 7, `docs/BENCHMARK.md` partie B

## Contexte

Horizon doit être une application de bureau en Rust, Windows 11 d’abord, au design épuré et moderne. Elle passe plus de 99 % de son temps sans fenêtre : un cœur qui compte, une icône dans la zone de notification. Quand elle se montre, c’est pour quelques secondes (carte, préavis, voile sur chaque écran) ou pour les réglages et le bilan. Il lui faut : icône de notification, fenêtres sans bordure et sans focus, voile plein écran sur plusieurs moniteurs, démarrage avec Windows, instance unique, notifications, stockage local, et une bonne accessibilité.

## Options

| Critère | Tauri 2 | Slint 1.x | iced 0.14 | egui 0.37 |
| --- | --- | --- | --- | --- |
| Interface soignée | Excellente (HTML, CSS) | Très bonne (langage déclaratif, style Fluent) | Bonne, thèmes à construire | Rendu « outil de développeur » |
| Icône de notification | Intégrée | Native depuis 1.17 | À brancher (tray-icon) | À brancher |
| Voile multi-écrans | Énumération des moniteurs, plein écran par moniteur | Énumération à coder en Win32 | Non trouvée | Même limite |
| Démarrage auto, instance unique, notifications | Plugins officiels | À coder | À coder | À coder |
| Mémoire | La plus lourde **quand une WebView2 est ouverte** | La plus faible | Moyenne | Moyenne |
| Accessibilité | La meilleure (UIA via WebView2, ARIA) | AccessKit | Absente en amont | AccessKit |
| Licence, maturité | MIT ou Apache-2.0, 2.x stable | GPL-3, ou gratuite avec mention Slint, ou commerciale | API 0.x | API 0.x |

## Décision

**Tauri 2**, avec une architecture **« aucune fenêtre au repos »** :

- le cœur (`crates/coeur`, `crates/capteurs`) est du Rust pur, indépendant de Tauri, testable seul ;
- au repos, seuls le processus Rust et l’icône existent ; chaque fenêtre (panneau, carte, préavis, voile par écran, réglages, bilan, poste) est **créée à la demande puis détruite** ;
- le voile est créé pendant les 30 s de préavis, pour masquer le démarrage à froid de WebView2 ;
- interface en **Preact + TypeScript + Vite** (pile déjà utilisée dans `www/cooking`), une page par fenêtre ;
- stockage **rusqlite** côté Rust (le cœur reste maître des données) ; API Windows par la crate **windows**.

## Conséquences

- Interface au niveau de la maquette sans compromis, compétences web réutilisées, meilleure accessibilité.
- Dépendance à WebView2 (présent sur Windows 11). Sous macOS, l’affichage au-dessus des applications plein écran pourra demander du code natif (issue Tauri #9557).
- **À mesurer au lot 0** sur la machine de référence : mémoire et CPU de l’icône seule, temps d’apparition du voile. Si la mémoire au repos dépasse le budget ou si le voile est trop lent, **plan B : Slint**, au moins pour le voile, le cœur restant inchangé.
- Écartés : iced (pas d’accessibilité en amont, pas d’icône intégrée), egui (rendu peu adapté au grand public), Electron (l’empreinte qu’on reproche à Stretchly et BreakTimer).
