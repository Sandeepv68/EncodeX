# Renderer, état & sous-systèmes

<!-- drift: audio-codecs=27 copilot-operations=13 locales=56 renderer-pages=15 renderer-stores=25 renderer-components=104 error-codes=29 -->

## Architecture du renderer

### Arbre de rendu

Les quinze pages sont découpées avec un `import()` dynamique et chargées sous une `ErrorBoundary` par page. Pendant le chargement du fragment d'une page, la route affiche le squelette de chargement de cette page : <!-- drift: renderer-pages=15 -->

| Page            | Route          | Objectif                                                       |
| --------------- | -------------- | -------------------------------------------------------------- |
| Dashboard       | `/`            | Cartes d'actions rapides                                       |
| Convert         | `/convert`     | Formulaire de conversion média (codec, bitrate, échelle, hwaccel, ...) |
| MediaInfo       | `/media-info`  | Analyse + table de détails par flux                            |
| ImageCompress   | `/image-compress` | Compression d'images + EXIF + histogrammes                  |
| AudioExtract    | `/audio-extract` | Extraction des pistes audio vers l'un des 27 codecs          |
| VideoCut        | `/video-cut`   | Lecteur + timeline zoomable + découpe                          |
| Remux           | `/remux`       | Changement de conteneur en copie de flux + flux ajoutés/chapitres |
| Demux           | `/demux`       | Extraction par flux avec conversion optionnelle par type       |
| BatchQueue      | `/batch`       | Gestion de la file (ajout/suppression/annulation totale)       |
| Workflows       | `/workflows`   | Éditeur visuel de pipelines (palette, canvas, inspecteur, panneau d'exécution) — activé par le flag `workflows_page` |
| Copilot         | `/copilot`     | Planification en langage naturel avec fournisseurs IA optionnels |
| Logs            | `/logs`        | Visionneuse de logs en direct avec filtre par niveau, recherche, export et fenêtre détachée |
| History         | `/history`     | Historique des opérations consultable avec recherche, filtres et détails |
| Settings        | `/settings`    | Thème, télémétrie, serveur MCP, fournisseur IA, hwaccel        |
| About           | `/about`       | Infos sur l'app, crédits, bouton « Rechercher des mises à jour » |

### Hooks

- `useConversion` — orchestre une conversion depuis la page Convert.
- `useMediaTask` — cycle de vie partagé (s'abonner à `onConversionProgress` -> exécuter la tâche -> `COMPLETED_PROGRESS` ou `showError`). Un garde `useRef` écarte les événements de progression des exécutions périmées.
- `useErrorHandler` — utilitaires de gestion des erreurs.
- `useFormErrors` — erreurs de validation au niveau des champs.
- `useCapabilities` — récupère les capacités des encodeurs et applique les filtres type d'encodeur / hwaccel aux sélecteurs de codecs.
- `useWorkflows` — surface d'action unique de l'éditeur de workflows : édition du graphe, validation, IPC de la bibliothèque, lancement/annulation/reprise d'une exécution, sondage média et abonnement aux événements de progression.

## Gestion de l'état

Stores Zustand dans `src/renderer/stores/` :

| Store             | Responsabilité                                                      |
| ----------------- | ------------------------------------------------------------------- |
| `conversionStore` | État du formulaire de conversion                                    |
| `audioExtractStore` | État du formulaire d'extraction audio                             |
| `errorStore`      | `currentError` + `errorHistory` (plafond 50), `showError`, `showErrorMessage`, actions de nettoyage |
| `queueStore`      | Reflète les tâches de la file par lots depuis les événements du processus principal |
| `workflowStore`   | Définition de workflow active, édition du graphe, validation, disponibilité des backends, historique des exécutions et état par nœud |
| `settingsStore`   | Réglages + persistance `localStorage` (`encodex-theme`, etc.)       |
| `logStore`        | Entrées de log agrégées (plafond 2000), état du filtre, téléchargement |
| `historyStore`    | Entrées de l'historique des opérations, état de recherche/filtre, entrée sélectionnée, cache de miniatures |
| `toastStore`      | File de toasts                                                      |
| `updateStore`     | État du cycle de vie des mises à jour (check, available, downloading, downloaded, restart-scheduled, error) |
| `remuxStore`      | Plan de remux (conteneur cible, flux ajoutés, chapitres, jaquette, synchronisation) |
| `demuxStore`      | Sélection des flux de demux et options de conversion par type  |
| `copilotChats`    | Conversations Copilot sauvegardées et historique des plans     |
| `aiSettingsStore` / `aiConnectionStore` | Réglages des fournisseurs IA et état de la sonde de connectivité |
| `profileStore`    | Sélection des profils intégrés/personnalisés et profils récemment utilisés |
| `termsStore`      | État d'acceptation des Conditions générales                    |
| `auditStore`      | Entrées d'audit des opérations modifiantes diffusées depuis le processus principal |

Les stores sont l'unique endroit où l'état UI change ; les composants s'y abonnent avec `useXStore(selector)`.

## 🤖 Copilot & IA

La page Copilot (`pages/Copilot.tsx`) transforme un objectif en langage naturel portant sur des fichiers et dossiers en un plan vérifiable. Les plans prennent en charge 13 opérations : six adossées à la file (`convert`, `remux`, `demux`, `extract_audio`, `compress_image`, `cut`) et sept opérations d'intelligence média en lecture seule (`analyze`, `transcribe`, `summarize`, `chapters`, `search_transcript`, `translate`, `find_similar`). La planification utilise par défaut le moteur déterministe hors ligne `rules`, ou l'un des fournisseurs `openai`, `anthropic`, `gemini` ou `local`. Valider un plan réutilise la file par lots ; les résultats en lecture seule restent dans le panneau. Les clés API sont envoyées au processus principal, chiffrées avant stockage, et ne sont jamais renvoyées au renderer — les réglages n'exposent que la présence d'une clé et un indice masqué.

## File d'attente par lots

`src/main/queue/job-queue.ts` est un processeur FIFO à concurrence limitée qui étend `EventEmitter` :

- `addJob` assigne un `randomUUID`, pousse un `QueueJob` (statut `QUEUED`, progression 0), émet `added`, et lance `processNext()`.
- `processNext()` est le seul endroit où les tâches démarrent : il lance de nouvelles tâches `QUEUED` tant que moins de `concurrency` conversions sont en vol (suivies par `activeJobs`), donc au plus `concurrency` (1–4) tâches tournent en parallèle. Chaque tâche démarrée passe à `RUNNING`, reçoit un transcoder de la fabrique et voit ses `progress`/`error`/`end` câblés ; aux états terminaux, le créneau de la tâche est libéré et `processNext()` le re-remplit. Modifier le plafond de concurrence en cours d'exécution re-remplit les créneaux en attente.
- `cancelJob` annule le transcoder d'une tâche et la retire ; `cancelAll` annule chaque transcoder actif, vide la file et émet `cancelled`. La file prend aussi en charge pause/reprise, réordonnancement move-to, édition des options des tâches en attente, export/import, purge des terminées, actions d'alimentation après fin, et persistance durable vers `queue-state.json` (`src/main/queue/persistence.ts`).

La couche IPC (`ipc/queue.ts`) se contente de relayer les événements de file au renderer via `queue-added`, `queue-removed`, `queue-status-change`, `queue-progress` et `queue-cancelled`, et le `queueStore` les reflète dans l'état React.

## 🔀 Éditeur de workflows

`pages/Workflows.tsx` rend la route `/workflows` dans un `ReactFlowProvider`. `components/workflows/` fournit `WorkflowToolbar` (bibliothèque, enregistrer, exécuter/annuler), `WorkflowNodePalette` (source de glisser-déposer), `WorkflowNodeLibrary` (définitions enregistrées), `WorkflowCanvas` (canvas React Flow avec la `WorkflowEdge` personnalisée), les rendus de nœuds dans `nodes/` (`InputNode`, `OperationNode`, `OutputNode`, plus les communs `WorkflowNodeCard` et `WorkflowNodeStatus`), `WorkflowInspector` (options du nœud et backend), `WorkflowDetailPanel` (détails du nœud sélectionné), les formulaires de propriétés par nœud dans `fields/` (transcode, extraction audio, découpe, remux, demux, compression d'image et le `WorkflowStreamPicker` commun), `WorkflowRunPanel` (frise des nœuds, badges de nœud, console d'exécution, réexécution et surcharge de l'entrée à l'exécution) et `WorkflowLibraryDrawer`.

Le modèle compte huit types de nœuds — `input`, `transcode`, `extractAudio`, `cut`, `remux`, `demux`, `compressImage`, `output` — dont six sont exécutables. L'ancien type de nœud « stage » n'existe plus : chaque étape entre l'entrée et la sortie est un nœud d'opération.

`hooks/useWorkflows.ts` enveloppe les modifications de `workflowStore` avec de la validation et des appels au bridge, convertit les échecs en toasts/erreurs applicatives et s'abonne à `onWorkflowStatus` / `onWorkflowProgress` / `onWorkflowEvent`. La progression d'une exécution pas encore enregistrée localement est mise en tampon (bornée par exécution et par identifiant) puis vidée dès que `startRun` crée l'enregistrement local. `probeInput` appelle `getMediaInfo` pour déduire le type de média et filtrer dynamiquement les opérations, et BMF est désactivé quand `getBmfStatus()` signale les outils manquants.

`stores/workflowStore.ts` conserve la définition active, l'état modifié, les problèmes de validation, la disponibilité des backends et un historique borné des exécutions avec une carte d'état par nœud ; `updateRun()` replie chaque `WorkflowProgressEvent` dans cet état. Les définitions sont persistées dans le processus principal, pas dans `localStorage`.

## Lecteur vidéo

Le lecteur de la page Video Cut repose sur `FrameDecoder` (`src/main/player/frame-decoder.ts`), qui lance FFmpeg avec deux pipes de sortie :

```
FFmpeg: input (with -re realtime and -copyts)
  -> video: -map 0:v:0 -f rawvideo -pix_fmt rgb24 -s {w}x{h} -an -sn -dn -> pipe:1 (stdout)
  -> audio: -map 0:a:0 -f s16le -ac {channels} -ar {sampleRate} -> pipe:3 (extra stdio fd)
  -> frame timestamps parsed from the -vf showinfo log on stderr (pts_time)
```

- Les images vidéo sont réassemblées depuis le flux rawvideo (`largeur x hauteur x 3` octets) et associées aux valeurs `pts_time` analysées depuis stderr. Si les horodatages se bloquent, un flush d'urgence émet des images avec une estimation monotone de PTS pour que la lecture ne reste jamais bloquée définitivement.
- L'audio est émis en tronçons S16LE de taille fixe (~50 ms au taux demandé, 48 kHz / 2 canaux par défaut).
- `seek()` tue et relance le décodeur au nouvel horodatage. Un compteur `generation` partagé est incrémenté à chaque open/seek ; les images portant une génération périmée sont écartées par le renderer.
- `ipc/player.ts` fait tourner **deux** décodeurs (vidéo + audio) pour que la contre-pression sur un flux ne puisse pas bloquer l'autre, plafonne la résolution de décodage, et relaie images/tronçons via `player-frame` / `player-audio`.
- Le renderer (`components/MediaPlayer.tsx`) blitte les images sur un Canvas HTML et alimente le Web Audio API avec le PCM converti en float, synchronisation A/V basée sur l'horloge, fusion des seeks et détection de blocage.

## Timeline média

`timeline/timeline-media.ts` alimente la timeline zoomable de la page Video Cut :

- **Forme d'onde** — décode le flux audio sélectionné à 8 kHz et calcule des buckets d'amplitude min/max (40/s, jusqu'à 24 000 buckets) sur une fenêtre de 30 s. L'extraction est divisée en segments FFmpeg parallèles, les trous entre segments sont interpolés (`fillWaveformGaps`), et tous les lancements passent par un pool global de créneaux `MAX_CONCURRENT_FFMPEG`.
- **Montage de miniatures** — décode jusqu'à 100 miniatures (160x90) en un unique montage PNG (10 colonnes), puis l'encode en base64 dans une seule URL `data:`. L'encodage PNG se fait en process (`crc32`, `pngChunk`, `encodePng`), sans bibliothèque d'images.

Le renderer (`components/VideoTimeline.tsx`) affiche forme d'onde + montage comme une bande zoomable et scrubbable avec ombrage garder/atténuer et poignées de découpe par glisser.

## Traitement d'images

Les modules `src/main/image-*.ts` gèrent la page Image Compress :

- `image-info.ts` — extrait l'EXIF via `exifr` et calcule les histogrammes RGB + luma en passant l'image par FFmpeg vers des données de pixels brutes.
- `image-preview.ts` — produit des aperçus base64 réduits.
- `image-file-info.ts` — lit les dimensions et la taille du fichier.
- `video-preview.ts` — produit une miniature d'une seule image pour les fichiers vidéo.

La *compression d'image elle-même* n'est qu'une conversion : la page Image Compress construit un `ConversionOptions` (codec, qscale, scale) et l'exécute via le même pipeline transcoder que vidéo/audio, restreint aux codecs d'images.

## Gestion des erreurs

Le système d'erreurs (`src/shared/errors.ts`) définit 29 codes typés <!-- drift: error-codes=29 --> — `FILE_NOT_FOUND`, `FFMPEG_NOT_FOUND`, `FFPROBE_NOT_FOUND`, `CONVERSION_FAILED`, `INVALID_FORMAT`, `PROBE_FAILED`, `QUEUE_ERROR`, `PLAYER_ERROR`, `CANCELLED`, `BMF_NOT_AVAILABLE`, `OUTPUT_NOT_SPECIFIED`, `INPUT_NOT_SPECIFIED`, `OUTPUT_EXISTS`, `INVALID_QUEUE_FILE`, `INVALID_WORKFLOW_FILE`, `FILTERS_REQUIRE_RE_ENCODE`, `INVALID_VIDEO_FILTERS`, `STREAM_NOT_FOUND`, `INCOMPATIBLE_CONTAINER`, `AUXILIARY_INPUT_NOT_FOUND`, `PERMISSION_DENIED`, `OPERATION_TIMED_OUT`, `UNSAFE_ARGUMENTS`, `TRANSCRIPTION_UNAVAILABLE`, `TRANSLATION_UNAVAILABLE`, `AI_NOT_CONFIGURED`, `AI_CONNECTOR_FAILED`, `AI_RESPONSE_INVALID`, `UNKNOWN` — chacun avec un message utilisateur par défaut.

Le flux est toujours le même :

```mermaid
flowchart TD
    T["throw new Error(...)"] --> F["formatError(err)<br/>shared/errors.ts"]
    F -->|"normalizes to AppError with code / message / detail / timestamp<br/>infers code from message keywords or system errno (ENOENT, EACCES, ...)"| S["errorStore.showError()<br/>stores in currentError + errorHistory (cap 50)"]
    S --> SN["ToastContainer<br/>unified toast viewport, 4s default"]
    S --> BA["ErrorBanner<br/>inline per-page, closable"]
    S --> BO["ErrorBoundary<br/>React crash catch-all,<br/>nested per-page + per-component"]
```

Les gestionnaires IPC enveloppent chaque opération dans `try/catch` et re-lancent `formatError(err)`, si bien que les codes d'erreur survivent à la frontière de processus et que le renderer reçoit toujours une `AppError` typée.

## Logging

Un `Logger` horodaté (`src/shared/logger.ts`) est utilisé dans tous les processus, et chaque ligne de log est générée depuis une constante de modèle partagée (`log-constants.ts`) afin que les chaînes restent cohérentes et recherchables.

Les deux processus ne partagent pas de mémoire, si bien que `src/main/logs/log-hub.ts` est le seul point de rencontre : un anneau en mémoire borné (2000 entrées) de `{ timestamp, level, text, source, seq }` que chaque entrée traverse.

- Le processus principal publie sa propre sortie `console` dans le hub (`patchConsole` dans `index.ts`).
- Le renderer y refait passer sa propre sortie console (`src/renderer/logs/detached.ts`), qui amorce aussi le store d'une fenêtre depuis l'historique du hub et le tient à jour.
- Chaque entrée reçoit un `seq` monotone, ce qui permet à un consommateur d'ordonner des entrées provenant de plusieurs sources et d'écarter celles qu'il a déjà appliquées.
- `src/main/logs/logs-window.ts` gère une fenêtre Logs détachée qui charge le même bundle renderer avec le marqueur `detached=1` et s'abonne au hub ; `src/main/ipc/logs.ts` expose les handlers.

Rien n'est écrit sur le disque — le log n'existe qu'en mémoire.

La page Logs (`pages/Logs.tsx`) propose un filtrage par niveau (DEBUG/INFO/WARN/ERROR), une recherche plein texte, un bouton de purge qui vide aussi l'historique partagé, un export `.txt` des entrées visibles, un bouton de détachement et un panneau d'audit. Raccourcis : `Ctrl+L` (cibler la page Logs), `Ctrl+Shift+D` (détacher la fenêtre) et `F` (rechercher).

## Observabilité

L'observabilité relève du processus principal ; le renderer ne détient jamais d'identifiant.

- `src/main/analytics/posthogMainProvider.ts` est le seul module à construire le client PostHog. Il assure aussi la capture d'exceptions, l'AI Observability et l'export des logs applicatifs vers `<POSTHOG_HOST>/i/v1/logs` via un exporteur OTLP OpenTelemetry.
- `src/renderer/analytics/posthogRendererProvider.ts` ne relaie que via IPC — le jeton du projet n'atteint jamais le renderer.
- Les anciens arbres `src/main/monitoring/`, `src/renderer/monitoring/` et `src/shared/monitoring/`, les canaux IPC `MONITORING_*` et le fichier `userData/monitoring-consent.json` ont disparu ; plus aucun code Sentry ou Aptabase ne subsiste dans `src/`.
- Les feature flags (`workflows_page`, `analytics_group_gate`) sont évalués dans le processus principal et exposés au renderer via le pont analytics ; la page Workflows n'apparaît que si `workflows_page` est actif.

## Internationalisation & RTL

- i18next est initialisé dans `renderer/i18n/config.ts` avec 56 locales.
- `DirectionProvider` (cache Emotion avec `stylis-plugin-rtl`) bascule la mise en page en RTL pour les locales arabes et hébraïques (`ar-SA`, `ar-AE`, `ar-JO`, `he-IL`).
- `useLanguageDirection` détecte la direction de la locale courante ; la direction de l'app en est dérivée et bascule automatiquement lors d'un changement de langue.
- `localeMeta.ts` conserve les métadonnées de locales et les drapeaux pour le `LanguageMenu`.

## Thèmes

- `ColorModeContext` fournit un mode sombre/clair conscient du système avec bascule manuelle ; la préférence persiste dans `localStorage` sous la clé `encodex-theme`.
- `theme.ts` définit les thèmes clair/sombre MUI ; `colors.ts` contient la palette partagée.
- Le style utilise Emotion (moteur par défaut de MUI) avec des constantes de style par composant extraites dans `renderer/styles/`.

## Référence des flux de données clés

### Conversion (GUI)

```mermaid
flowchart LR
    A["React page"] --> B["Zustand store"] --> C["electronAPI.convertFile"] --> D3["ipcMain.handle(convert-file)"] --> E["factory.createTranscoder(type)"] --> F["ITranscoder.convert()"] --> G["FFmpeg process"] --> H["progress events"] --> I["send(conversion-progress)"] --> J["onConversionProgress"] --> K["useMediaTask"] --> L["ProgressBar"]
```

### File par lots

```mermaid
flowchart LR
    A["QueueJob card"] --> B["electronAPI.queueAdd"] --> C["JobQueue.addJob"] --> D4["processNext()"] --> E["transcoder.convert()"] --> F["progress / end / error events"] --> G["queue events"] --> H["IPC events"] --> I["queueStore"] --> J["QueueJobCard"]
```

### Lecture vidéo

```mermaid
flowchart LR
    A["VideoCut page"] --> B["playerOpen"] --> C["FrameDecoder.spawnFfmpeg<br/>video pipe:1 + audio pipe:3"] --> D5["frame / audio events"] --> E["send(player-frame / player-audio)"] --> G["onPlayerFrame / onPlayerAudio"] --> H["MediaPlayer<br/>Canvas + Web Audio,<br/>A/V sync"]
```

### Timeline

```mermaid
flowchart LR
    A["VideoCut page"] --> B["extractWaveform + extractThumbnails"] --> C["timeline-media.ts<br/>parallel FFmpeg segments, throttled"] --> D6["WaveformData / ThumbnailStrip"] --> E["VideoTimeline.tsx<br/>zoom / trim / scrub"]
```

### Mises à jour intégrées

```mermaid
flowchart LR
    A["About page"] --> B["updateStore.checkForUpdates"] --> C["electronAPI.checkForUpdates"] --> D7["updater.ts fetches GitHub Releases API"] --> E7["compares semver precedence incl. pre-release identifiers"] --> F7["send(update-available / update-not-available)"] --> G7["updateStore"] --> H7["UpdateDialog"] --> I7["downloadUpdate -> installer to temp dir, verify GitHub digest when present"] --> J7["send(update-progress) -> percent / transferred / total"] --> K7["send(update-downloaded) -> Install & Restart or Install on Restart"] --> L7["installUpdate -> shell.openPath(installer) + app.quit()"]
```
