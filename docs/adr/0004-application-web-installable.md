# ADR 0004 : application web installable (PWA) plutôt que Tauri

- Statut : **accepté** (1er décembre 2026, à la demande de l’utilisateur : « publie Horizon en mode PWA, abandonne Rust si besoin »)
- Remplace : ADR 0001 (pile Tauri 2) ; remplace en partie ADR 0002 (détection du contexte) et reporte ADR 0003 (catalogues Fluent)
- Contexte : `docs/PLAN.md` § 7 et 8

## Contexte

Horizon devait être une application de bureau Tauri 2 (cœur Rust, WebView2), avec une icône dans la zone de notification et des capteurs Windows (micro, plein écran, inactivité). L’utilisateur veut la publier tout de suite, sous forme d’application web installable, quitte à abandonner Rust.

## Décision

- **PWA statique** : Vite + TypeScript sans framework, publiée sur GitHub Pages (`https://gharel.github.io/horizon/`) par GitHub Actions. Installable depuis Edge ou Chrome, utilisable hors ligne (service worker écrit à la construction, liste exacte des fichiers).
- **Cœur pur conservé** : le planificateur (`src/coeur/planificateur.ts`) reprend les règles du plan (§ 5) en fonction pure, horloge injectée, testée avec Vitest.
- **Présence** : API de détection d’inactivité du navigateur (`IdleDetector`, Edge et Chrome, permission « Détection d’inactivité ») ; elle ne donne que « actif / inactif » et « verrouillé / déverrouillé ». Sans elle, seul un long écart entre deux tics (veille) compte comme une absence.
- **Rappels** : une carte dans la fenêtre d’Horizon, et une notification système (avec « C’est fait » et « Dans 5 min ») quand la fenêtre n’a pas le focus. Jamais de focus volé.
- **Visio** : non détectable depuis le navigateur ; un bouton « En visio » met les rappels en attente une heure au plus. « Ne pas déranger » de Windows retient déjà les notifications.
- **Données** : stockage local du navigateur (`localStorage`), export et import JSON. Aucune requête réseau hormis le chargement de l’application elle-même.
- **Textes** : en français dans `index.html` et `src/`. L’extraction en catalogues Fluent (ADR 0003) est reportée à l’arrivée d’une deuxième langue.

## Conséquences

- Plus d’installeur ni de signature de code : une adresse suffit, la mise à jour est automatique (bandeau « Recharger »).
- Horizon doit rester ouvert (fenêtre réduite possible) pour rappeler : fermé, il ne fait rien. Le lancement à l’ouverture de session se règle dans Edge (`edge://apps`) ou Chrome (`chrome://apps`).
- Fenêtre réduite, le navigateur ralentit les minuteries (un tic par minute au pire) : les rappels peuvent arriver jusqu’à une minute en retard. Les comptes à rebours se fondent sur l’horloge, et le tintement de fin du regard au loin sur l’horloge audio, qui n’est pas ralentie.
- Perdus par rapport au plan Tauri : détection du micro et de la caméra, du plein écran et des présentations, de la frappe en cours (frontière de frappe), voile sur tous les écrans, icône dans la zone de notification avec anneau.
- Une version de bureau reste possible plus tard : le planificateur pur se porte tel quel, et Tauri peut embarquer cette même interface.
