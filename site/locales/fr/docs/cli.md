# Utilisation CLI

<!-- drift: cli-subcommands=8 -->

Compilez d'abord, puis invoquez le CLI compilé via la commande `encodex` (le lanceur `bin/encodex.js` enveloppe le binaire Electron). Le mode CLI s'active explicitement avec `--cli`, `-h`/`--help`, ou par le nom de n'importe quelle sous-commande ou alias, ou automatiquement lorsqu'au moins deux arguments positionnels hors options (entrée + sortie) sont fournis :

```bash
# Convert a file (subcommand form)
encodex convert input.mp4 output.avi --video-codec libx265 --audio-codec aac

# Convert a file (legacy flat form — still works)
encodex input.mp4 output.avi --video-codec libx265 --audio-codec aac

# Show media info as a human table
encodex info input.mp4

# Show media info as JSON
encodex info input.mp4 --json

# List transcoder capabilities
encodex capabilities
encodex capabilities --json

# Lossless copy to different container
encodex convert input.mkv output.mp4 --copy

# Cut a segment
encodex convert input.mp4 output.mp4 --start-time 00:01:00 --end-time 00:02:30

# Compress an image
encodex compress photo.png -f jpg -q 30

# Extract audio (mp3 by default)
encodex extract-audio input.mp4

# Batch-convert several files / globs
encodex batch 'videos/**/*.mov' --concurrency 2 --output-dir converted

# Use a specific transcoder core
encodex convert input.mp4 output.mp4 --transcoder FFTOOL
```

Une fois le mode CLI actif, l'usage à plat hérité (`encodex in.mp4 out.mp4`, `encodex --info in.mp4`) est automatiquement transformé en shim vers la sous-commande correspondante. `encodex --info in.mp4` seul ne contient qu'un seul argument positionnel : il ouvre l'interface graphique, sauf si `--cli` est également passé. `remux` et `demux` ne sont accessibles qu'en sous-commandes explicites (ou via leurs alias `rmx` et `split`) — une invocation nue à deux arguments positionnels reste toujours un `convert`.

Pour rendre `encodex` disponible globalement, exécutez `npm link` depuis la racine du projet (ou `npm install -g .`). La forme brute `npx electron . --cli ...` reste une alternative fonctionnelle.

## Sous-commandes

| Sous-commande      | Description                                                       |
| ------------------ | ----------------------------------------------------------------- |
| `convert`          | Convertir un média (défaut quand aucune sous-commande ne correspond). Alias : `c` |
| `info`             | Afficher les infos média (table lisible, ou `--json` pour la sortie machine) |
| `capabilities`     | Lister les capacités transcoder disponibles (table ou `--json`)   |
| `compress`         | Compresser une image                                              |
| `extract-audio`    | Extraire le flux audio (codec par défaut `libmp3lame`). Alias : `audio` |
| `remux`            | Changer de conteneur en copie de flux (sans réencodage). Alias : `rmx` |
| `demux`            | Extraire des flux individuels d'un fichier. Alias : `split`        |
| `batch`            | Convertir plusieurs entrées (fichiers, globs ou répertoires) avec une file |

## Options globales

Les options globales peuvent être placées avant ou après le nom de la sous-commande.

| Option                      | Description                                                    |
| --------------------------- | -------------------------------------------------------------- |
| `--transcoder <type>`       | Cœur transcoder : `FFMPEG`, `FFTOOL`, `BMF` (défaut : `FFMPEG`) |
| `--theme <id>`              | Thème de couleur du logo : `light`, `ocean`, `sunset`, `forest`, `lavender`, `rose`, `slate`, `dark` (défaut : `light`) |
| `--verbose`                 | Logging verbeux (route le statut vers stderr)                  |
| `--quiet`                   | Supprime la sortie de statut                                   |
| `--no-color`                | Désactive les couleurs ANSI                                    |
| `--json`                    | Sortie JSON lisible par machine (statut routé vers stderr)     |
| `--timeout <seconds>`       | Timeout de conversion en secondes (défaut : `300`)             |

## Options convert

| Option                      | Description                                                    |
| --------------------------- | -------------------------------------------------------------- |
| `-o, --output <file>`       | Fichier de sortie (remplace la sortie positionnelle)           |
| `-v, --video-codec <codec>` | Codec vidéo (ex. `libx264`, `libx265`, `copy`)                 |
| `-a, --audio-codec <codec>` | Codec audio (ex. `aac`, `libmp3lame`, `copy`)                  |
| `-q, --qscale <qscale>`     | Échelle de qualité (1–31)                                      |
| `--bitrate-video <bitrate>` | Bitrate vidéo (ex. `1000k`)                                    |
| `--bitrate-audio <bitrate>` | Bitrate audio (ex. `192k`)                                     |
| `--pix-fmt <format>`        | Format de pixels (ex. `yuv420p`, `yuv444p`)                    |
| `-s, --scale <WxH>`         | Résolution de sortie (ex. `1280x720` ou `50%`)                 |
| `--start-time <time>`       | Temps de début (`HH:MM:SS` ou secondes)                        |
| `--end-time <time>`         | Temps de fin                                                   |
| `--duration <time>`         | Durée                                                          |
| `--copy`                    | Copie de flux sans perte                                       |
| `--no-audio`                | Exclut le flux audio de la sortie                              |
| `--no-video`                | Exclut le flux vidéo de la sortie (audio seul)                 |
| `--hwaccel`                 | Active l'accélération matérielle                               |
| `--hwaccel-mode <auto\\|encode>` | Mode d'accélération matérielle (défaut : `auto`)          |
| `--filters <chain>`         | Chaîne de filtres vidéo, séparés par des virgules              |
| `--preset <preset_id>`      | Préréglage de filtre vidéo (répétable)                         |
| `--info`                    | Affiche les infos média de l'entrée et quitte (nécessite le mode CLI, par ex. `--cli`) |

## Options remux

| Option                          | Description                                                    |
| ------------------------------- | -------------------------------------------------------------- |
| `-o, --output <file>`           | Fichier de sortie (par défaut, le chemin d'entrée avec l'extension cible) |
| `-f, --format <container>`      | Conteneur cible (ex. `mkv`, `mp4`, `mov`)                      |
| `--map <spec>`                  | Flux à copier sous la forme `0:<type>:<ordinal>` (répétable ; par défaut : tous les flux) |
| `--add-subtitle <file[::codec]>`| Intégrer un fichier de sous-titres externe (répétable) ; codec par fichier facultatif |
| `--add-audio <file>`            | Intégrer un fichier audio externe (répétable)                  |
| `--thumbnail <image>`           | Intégrer une jaquette (attache MKV/WebM, disposition MP4/MOV)  |
| `--chapters <file>`             | Importer les chapitres depuis un fichier FFMETADATA            |
| `--no-chapters`                 | Supprimer les chapitres source au lieu de les copier           |
| `--subtitle-codec <codec>`      | Codec des sous-titres ajoutés (défaut : le premier choix du conteneur) |
| `--no-subtitles`                | Supprimer les flux de sous-titres source                       |
| `--audio-sync <seconds>`        | Décaler l'audio du fichier principal (positif = plus tard)     |
| `--set-sync <seconds>`          | Décaler l'entrée de sous-titres/audio ajoutée précédente (répétable) |
| `--filters <chain>`             | Chaîne de filtres vidéo (répétable) ; les filtres imposent un réencodage |

## Options demux

| Option                          | Description                                                    |
| ------------------------------- | -------------------------------------------------------------- |
| `--output-dir <dir>`            | Répertoire des flux extraits (créé si absent)                  |
| `--video`                       | Extraire uniquement les flux vidéo                             |
| `--audio`                       | Extraire uniquement les flux audio                             |
| `--subtitles`                   | Extraire uniquement les flux de sous-titres                    |
| `--all`                         | Extraire tous les types de flux (défaut)                       |
| `--video-container <ext>`       | Réencoder la vidéo dans ce conteneur (ex. `mp4`, `mkv`)        |
| `--audio-codec <codec>`         | Réencoder l'audio avec cet encodeur (ex. `mp3`, `flac`, `aac`) |
| `--subtitle-format <format>`    | Convertir les sous-titres texte dans ce format (`srt`, `ass`, `copy`) |
| `--video-filters <chain>`       | Chaîne de filtres pour le flux vidéo réencodé (répétable)      |

## Options compress

| Option                      | Description                                                    |
| --------------------------- | -------------------------------------------------------------- |
| `-o, --output <file>`       | Fichier de sortie                                              |
| `-f, --format <format>`     | Format de sortie (déduit par défaut de l'extension de sortie)  |
| `-q, --quality <qscale>`    | Échelle de qualité 1–31                                        |
| `-s, --scale <WxH>`         | Résolution de sortie                                           |

## Options extract-audio

| Option                      | Description                                                    |
| --------------------------- | -------------------------------------------------------------- |
| `-o, --output <file>`       | Fichier de sortie                                              |
| `-a, --audio-codec <codec>` | Codec audio (défaut : `libmp3lame`)                            |
| `--bitrate-audio <bitrate>` | Bitrate audio (ex. `192k`)                                     |

## Options batch

| Option                      | Description                                                    |
| --------------------------- | -------------------------------------------------------------- |
| `--concurrency <n>`         | Conversions parallèles max (défaut : `4`, borné 1–4)           |
| `--output-dir <dir>`        | Répertoire de sortie des fichiers convertis                    |
| `--suffix <s>`              | Suffixe ajouté aux noms de sortie dérivés (défaut : `_encodex_converted`) |

Batch accepte aussi toutes les options d'encodage de convert (`-v/--video-codec`, `-a/--audio-codec`, `--bitrate-video`, `--bitrate-audio`, `-q/--qscale`, `--pix-fmt`, `-s/--scale`, `--copy`, `--no-audio`, `--no-video`, `--filters`, `--preset`) et les applique à chaque tâche.

## Mode serveur MCP {#mcp-server-mode}

EncodeX peut fonctionner comme serveur [Model Context Protocol](https://modelcontextprotocol.io) sans interface graphique, afin que les hôtes MCP (Claude Desktop, Claude Code, VS Code, Cursor, agents personnalisés) puissent piloter des conversions. C'est un **mode**, pas une sous-commande : passez `--mcp` et l'application ignore les branches GUI et CLI pour parler JSON-RPC via stdio.

```bash
# Packaged app
encodex --mcp

# Source checkout (compiled Node entry point — run npm run build:main first)
node dist/mcp/index.js

# Raw Electron form
npx electron . --mcp
```

stdout est réservé aux messages MCP JSON-RPC ; toutes les sorties de statut et de journalisation sont redirigées vers stderr, et le processus reste actif jusqu'à la fermeture de stdin. Le serveur stdio expose 36 outils visibles par le modèle (37 enregistrements, dont l'outil réservé à l'app `commit_operation`), 3 ressources et 4 prompts — voir la [référence des fonctionnalités](/fr/docs/features-reference#mcp-server) pour le catalogue complet.

| Option  | Description                                                          |
| ------- | -------------------------------------------------------------------- |
| `--mcp` | Exécuter comme serveur MCP stdio (pas de GUI, pas de sous-commande CLI, pas de `app.exit`) |

Une seconde surface facultative est le **serveur HTTP intégré** dans l'interface graphique en cours d'exécution (`http://127.0.0.1:8765/mcp`), qui ajoute 6 outils de parité GUI (file d'attente en direct, aperçu, timeline, système et mises à jour) pour 42 outils visibles par le modèle (43 enregistrements), en plus du même cœur. Activez-le dans **Réglages → Serveur MCP** ; voir la [référence des fonctionnalités](/fr/docs/features-reference#mcp-server) pour le modèle de sécurité.

## Codes de sortie

| Code | Constante                    | Signification                                  |
| ---- | ---------------------------- | ---------------------------------------------- |
| `0`  | `EXIT_CODES.SUCCESS`         | Succès propre                                  |
| `1`  | `EXIT_CODES.ERROR`           | Erreur générique                               |
| `2`  | `EXIT_CODES.USAGE`           | Arguments invalides/incomplets                 |
| `3`  | `EXIT_CODES.CANCELLED`       | Opération annulée par l'utilisateur            |
| `4`  | `EXIT_CODES.NOT_FOUND`       | Fichier d'entrée, FFmpeg ou FFprobe introuvable |
| `5`  | `EXIT_CODES.TIMEOUT`         | Conversion ayant dépassé `--timeout`           |
