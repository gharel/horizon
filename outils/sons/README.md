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
