# Horizon

Application web installable qui rappelle de regarder au loin, de se lever et de faire de vraies pauses pendant le travail sur écran, sans jamais voler le focus. Yoga de bureau illustré, séances guidées, respiration, réglage du poste, bilan de la semaine. Tout reste sur votre appareil.

**Ouvrir Horizon : https://gharel.github.io/horizon/**

## Bien démarrer

1. Ouvrez Horizon dans Edge ou Chrome et installez-le (menu du navigateur, « Installer Horizon »).
2. Autorisez les notifications : Horizon vous prévient même quand sa fenêtre est réduite.
3. Autorisez la détection d’inactivité : une absence (clavier et souris immobiles, session verrouillée) compte comme une pause.
4. Pour qu’il démarre avec Windows : Edge, page `edge://apps`, menu d’Horizon, « Démarrer automatiquement » ; Chrome, page `chrome://apps`, clic droit sur Horizon. Gardez sa fenêtre ouverte, réduite si vous voulez : fermée, elle ne peut rien rappeler.

Avant une visio, touchez « En visio » : les rappels attendent la fin.

## Pour les développeurs

```
npm ci
npm run dev       # développement
npm test          # tests du planificateur
npm run build     # vérification TypeScript et construction dans dist/
```

Chaque push sur `main` est testé, construit et publié sur GitHub Pages. Consignes du projet : [`AGENTS.md`](AGENTS.md). Plan, recherche et décisions : [`docs/`](docs/) ; la maquette d’origine est dans [`maquette/`](maquette/).

Horizon est un outil de bien-être, pas un dispositif médical. En cas de douleur ou de gêne qui dure, consultez un professionnel de santé.

Licence MIT.
