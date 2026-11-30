# ADR 0003 : français, prêt à traduire

- Statut : **accepté** (30 novembre 2026, à la demande de l’utilisateur : « français pour l’instant, mais pouvant être traduit ») ; mise en œuvre reportée par l’ADR 0004 à l’arrivée d’une deuxième langue
- Contexte : `docs/PLAN.md` § 6 et § 7

## Contexte

Horizon sort en français. Une traduction viendra peut-être plus tard. Les textes affichés viennent de deux côtés : le cœur Rust (menu de l’icône, notifications, préavis) et l’interface Preact (fenêtres). Il faut une seule source de textes, et une langue française soignée (pluriels, nombres, espaces insécables).

## Décision

- Tous les textes affichés vivent dans des catalogues **Fluent** (`langues/fr/*.ftl`), lus par `fluent-bundle` côté Rust et `@fluent/bundle` côté interface. **Aucun texte affiché en dur** dans le code.
- Fluent gère les pluriels et les variables (« 1 pause active », « 3 pauses actives »), les dates et les durées passent par `Intl` côté interface.
- La typographie française (espaces insécables, guillemets) reste appliquée à l’affichage par la fonction de typographie, propre à la langue `fr`.
- Les contenus guidés (postures, consignes, techniques de respiration) sont des données : leurs textes sont des clés de catalogue, pas des chaînes dans les fichiers de contenus.
- Le réglage `langue` existe dès la version 1, avec une seule valeur (`fr`).

## Conséquences

- Ajouter une langue = ajouter `langues/<code>/` et relire la typographie ; aucun code à toucher.
- Un test vérifie que chaque clé utilisée existe dans `fr` et qu’aucune clé n’est orpheline.
- Léger surcoût au départ (clés au lieu de chaînes), accepté.
