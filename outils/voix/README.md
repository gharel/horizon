# Voix guidée de Méditer

`generer.py` enregistre la voix des pauses de pleine conscience : un MP3 par phrase de `src/meditations.json` dans `public/voix/`, et `src/voix.json` (durée, empreinte du texte). Seules les phrases nouvelles ou modifiées sont refaites. Choix et réglages : `docs/adr/0005-voix-de-meditation-enregistree.md`.

## Quand le relancer

Après toute modification d’un texte de `src/meditations.json` : `npm test` échoue tant que l’enregistrement ne correspond pas au texte.

## Installation (une fois)

Un GPU NVIDIA est conseillé (le CPU marche, très lentement). Python 3.12, [uv](https://docs.astral.sh/uv/) et ffmpeg dans le PATH.

```
uv venv .venv-voix --python 3.12
uv pip install --python .venv-voix torch==2.7.1 torchaudio==2.7.1 --index-url https://download.pytorch.org/whl/cu128
uv pip install --python .venv-voix --no-deps chatterbox-tts
uv pip install --python .venv-voix "numpy<2" librosa==0.11.0 s3tokenizer transformers==5.2.0 diffusers==0.29.0 "resemble-perth @ git+https://github.com/resemble-ai/Perth.git@master" conformer==0.3.2 safetensors==0.5.3 pyloudnorm omegaconf soundfile spacy-pkuseg pykakasi==2.3.0 faster-whisper
```

`chatterbox-tts` est installé sans ses dépendances parce qu’il impose torch 2.6, qui ne gère pas les cartes récentes (RTX 50). Le dossier `.venv-voix/` est ignoré par Git.

## Utilisation

Depuis la racine du dépôt :

```
.venv-voix/Scripts/python outils/voix/generer.py            # phrases nouvelles ou modifiées
.venv-voix/Scripts/python outils/voix/generer.py trois-04   # refaire une phrase précise
.venv-voix/Scripts/python outils/voix/generer.py --tout     # tout refaire
```

Chaque phrase est transcrite et refaite jusqu’à 4 fois si le texte entendu diffère du texte écrit ; un écart restant est signalé (« ÉCART ») : réécouter la phrase, la refaire ou reformuler le texte.

## Crédits

- Voix de référence (`reference.wav`) : corpus FLEURS-R, Google, français, extrait `dev/14486082280920343717.wav`, licence [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- Synthèse : [Chatterbox](https://github.com/resemble-ai/chatterbox), Resemble AI, licence MIT.
- Transcription de contrôle : [faster-whisper](https://github.com/SYSTRAN/faster-whisper), licence MIT.
