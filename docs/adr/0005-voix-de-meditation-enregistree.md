# ADR 0005 : voix de méditation enregistrée par synthèse locale

- Statut : **accepté** (1er décembre 2026, voix choisie à l’écoute par l’utilisateur : échantillon « V2b1 »)
- Contexte : `docs/specs/001-voix-meditation.md`, `docs/RECHERCHE.md` § 12

## Contexte

L’utilisateur veut une voix féminine douce, posée, chaleureuse et dynamique pour guider les pauses de pleine conscience de Méditer. Horizon fonctionne hors ligne et n’envoie aucune requête réseau hors chargement de l’application.

## Options

1. **Voix de l’appareil** (`speechSynthesis`) : rien à télécharger, mais les voix françaises locales de Windows sont mécaniques, les voix naturelles d’Edge passent par un service en ligne (requête réseau, texte envoyé à un tiers), et la voix change d’un appareil à l’autre. Écartée.
2. **Voix enregistrée par une personne** : la meilleure qualité, mais il faut une voix, un micro et un studio. Possible plus tard.
3. **Voix de synthèse générée une fois, sur le poste du développeur, et livrée en fichiers** : même voix partout, hors ligne, aucune donnée envoyée. **Retenue.**

## Décision

- **Moteur** : Chatterbox Multilingual (Resemble AI, licence MIT), qui clone une voix à partir d’un extrait. Il ajoute à chaque fichier un tatouage inaudible (Perth) signalant un contenu de synthèse.
- **Voix de référence** : `outils/voix/reference.wav`, un extrait féminin du corpus FLEURS-R de Google (français, enregistrements de lecture restaurés qualité studio), licence CC BY 4.0 : crédit affiché dans Méditer et dans le README.
- **Écartés à l’écoute** (1er décembre 2026) : Kyutai TTS 1.6B et Pocket TTS (voix enregistrées à la maison, effet « petite pièce » ; Pocket TTS trop rapide), restauration par Sidon et égalisation forte (son métallique), voix des corpus LibriVox (même effet de pièce). Licence non confirmée pour le corpus SIWIS : écarté.
- **Réglages retenus** : `exaggeration` 0,55, `cfg_weight` 0,5, `temperature` 0,8, débit naturel ; mixage léger (corps dans le grave, résonance nasillarde vers 1 kHz atténuée de 3,5 dB, aigus et « s » adoucis), -20 LUFS par phrase, MP3 mono 64 kbit/s.
- **Une phrase par fichier** (`public/voix/<id>.mp3`) : les silences sont placés par le planificateur du guide (`src/coeur/guide.ts`), si bien qu’une même phrase sert aux séances de 1, 3 et 5 min.
- **Textes** : `src/meditations.json`, lu par l’application et par l’outil. `src/voix.json` donne la durée de chaque enregistrement et l’empreinte (FNV-1a) du texte qu’il dit ; un test échoue si un texte change sans nouvel enregistrement.
- **Contrôle** : chaque phrase est transcrite (faster-whisper, local) et refaite tant que le texte entendu diffère du texte écrit.

## Conséquences

- Environ 1 Mo de fichiers audio en plus, mis en cache par le service worker comme le reste.
- Modifier un texte demande de relancer `python outils/voix/generer.py` sur un poste avec un GPU (environnement décrit dans `outils/voix/README.md`) : seules les phrases modifiées sont refaites.
- La voix est de synthèse : c’est dit dans Méditer, à côté du crédit.
