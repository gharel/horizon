# Sons d’ambiance

Les boucles de `public/sons/` viennent d’enregistrements de terrain publiés sur [Freesound](https://freesound.org), sous licence CC0 (domaine public) ou CC BY 4.0 (crédit obligatoire, affiché dans l’écran Sons et ci-dessous). Licences vérifiées sur chaque page le 1er décembre 2026 ; tout son sous licence non commerciale (CC BY-NC) est exclu.

| Fichier | Son | Original sur Freesound | Auteur | Licence |
| --- | --- | --- | --- | --- |
| `pluie.m4a` | Pluie | [rain ambience](https://freesound.org/s/524605/) | alex36917 | CC BY 4.0 |
| `orage.m4a` | Orage | [Thunderstorm with heavy rain1.wav](https://freesound.org/s/425174/) | Audeption | CC0 |
| `vagues.m4a` | Vagues | [oceanwavescrushing.wav](https://freesound.org/s/48412/) | Luftrum | CC BY 4.0 |
| `riviere.m4a` | Rivière | [stream2.wav](https://freesound.org/s/333987/) | gluckose | CC0 |
| `feu.m4a` | Feu de cheminée | [Fire crackling in fireplace](https://freesound.org/s/444920/) | NomadApe | CC0 |
| `nuit.m4a` | Nuit d’été | [Crickets during the night, close to the beach in Mexico](https://freesound.org/s/479041/) | felix.blume | CC0 |
| `vent.m4a` | Vent | [Wind blowing in a field in Texas, USA](https://freesound.org/s/217506/) | felix.blume | CC0 |
| `bambou.m4a` | Bambous au vent | [Bamboo creaking in wind](https://freesound.org/s/670270/), passage de 3 min 45 s à 4 min 45 s, mêlé à un vent léger tiré de [Wind blowing in a field in Texas, USA](https://freesound.org/s/217506/) (felix.blume, CC0) | CalebLopez | CC0 |
| `oiseaux.m4a` | Oiseaux du matin | [WoodThrushinMorningShawneeForestMay272012.wav](https://freesound.org/s/156826/) | kvgarlic | CC0 |
| `cascade.m4a` | Cascade | [Waterfall, Small, B.wav](https://freesound.org/s/365921/) | InspectorJ | CC BY 4.0 |
| `feuillage.m4a` | Feuillage | [Leaves rustle in the wind](https://freesound.org/s/575380/), à partir de 35 s | Cinetony | CC0 |
| `cigales.m4a` | Cigales | [Cicada during summer in South of France (1 hour)](https://freesound.org/s/536915/), à partir de 11 min 55 s | felix.blume | CC0 |
| `grenouilles.m4a` | Grenouilles | [frogs at summer night](https://freesound.org/s/379828/), à partir de 4 min 30 s | trouby | CC BY 4.0 |
| `ronron.m4a` | Chat qui ronronne | [Cat Pur Purring Snoring Sleeping Beautiful Real Sounds](https://freesound.org/s/790281/) | DudeAwesome | CC BY 4.0 |
| `carillon.m4a` | Carillon à vent | [Wind chimes 1](https://freesound.org/s/437337/) | giddster | CC0 |
| `bol-1.m4a` à `bol-3.m4a` | Bol tibétain | [Tibetan Singing Bowl](https://freesound.org/s/398285/), trois frappes (13 s, 25,8 s et 61,6 s), jusqu’au silence | FlashTrauma | CC0 |

Les bruits blanc, rose, brun et gris ne sont pas des fichiers : `fabriquerBruit` (`src/sons.ts`) les calcule à l’ouverture (dix secondes stéréo, canaux indépendants, raccord fondu). Rose : filtre de Paul Kellet ; brun : bruit blanc intégré avec fuite ; gris : brun et blanc mêlés (brun 6 dB sous le blanc à 1 kHz, soit +9 dB à 100 Hz, forme en U proche de l’inverse de la pondération A). Écarts types visés pour -23 LUFS, mesurés sur les mêmes algorithmes : blanc 0,0351, rose 0,0539, brun 0,0612, gris 0,0366.

Le bol tibétain n’est pas une boucle : l’application choisit une des trois frappes au hasard, toutes les 6 à 14 s (elles se chevauchent un peu ; une fois sur cinq, une seconde frappe plus douce suit 2,5 à 4 s après), avec une hauteur et un volume légèrement variables, programmées quatre minutes à l’avance sur l’horloge audio.

Avant d’être retenu, chaque son a été passé au classifieur AudioSet AST (MIT) : aucun oiseau ni voix détectés sauf dans « Oiseaux du matin » (les bols, purs, trompent le détecteur ; vérifiés à l’oreille). Les passages choisis sont ceux sans oiseau.

Plusieurs de ces sons figurent aussi dans l’application libre [Blanket](https://github.com/rafaelmardojai/blanket), dont la liste de licences a servi de point de départ.

## Préparation

`boucles.py` prend l’aperçu haute qualité de chaque son (`…-hq.ogg` sur la page Freesound), en garde 60 s au milieu, raccorde la fin au début par un fondu croisé de 4 s à puissance constante (boucle sans couture), règle le volume à -23 LUFS et encode en AAC stéréo 80 kbit/s (environ 600 Ko par son).

```
python outils/sons/boucles.py <dossier des .ogg téléchargés> public/sons
```

Dépendances : Python 3.12, `librosa`, `numpy`, `pyloudnorm`, `soundfile`, et ffmpeg dans le PATH (l’environnement de `outils/voix/` convient).

`bambous.py` fait la boucle des bambous : 60 s de l’enregistrement de CalebLopez à partir de 3 min 45 s, passage choisi sans oiseaux avec le classifieur AudioSet AST du MIT (score « oiseau » au plus 0,01 par fenêtre de 5 s), mêlé au vent de felix.blume 14 dB plus bas, sur la même longueur de boucle.

```
python outils/sons/bambous.py <bambous.ogg> <vent.ogg> public/sons/bambou.m4a 225 60
```

Pour ajouter un son : CC0 ou CC BY seulement, une icône Lucide, une entrée dans `SONS` (`src/sons.ts`) avec son crédit, et une ligne dans ce tableau.
