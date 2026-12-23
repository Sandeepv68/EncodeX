# Processus, système de build & démarrage

<!-- drift:video-codecs=51 audio-codecs=27 pixel-formats=56 log-constants=599 ipc-channels=135 -->

## Modèle de processus

### Processus principal (`src/main/`)

Environnement Node.js. Possède le cycle de vie de l'application et toutes les capacités privilégiées :

- Crée les `BrowserWindow` splash et principale et enregistre les gestionnaires IPC (`index.ts`).
- Héberge le point d'entrée CLI (`cli/`).
- Résout le chemin des binaires FFmpeg/FFprobe et détecte les capacités des encodeurs (`capabilities.ts`, `process-utils.ts`).
- Implémente les cœurs transcoders (`transcoders/`).
- Fait tourner la file d'attente par lots à concurrence limitée (1-4 tâches parallèles) (`queue/job-queue.ts`).
- Persiste des définitions de workflow versionnées avec écritures atomiques et copie de sauvegarde (`workflows/store.ts`) et exécute les pipelines compilés séquentiellement (`workflows/runner.ts`, `workflows/step-executors.ts`), avec des répertoires temporaires bornés par exécution (`workflows/temp-files.ts`), une politique de conflit et un bus d'événements typé (`workflows/events.ts`). Les issues finales d'une exécution sont enregistrées dans l'historique des opérations avec la famille `workflow`.
- Décode les images vidéo et l'audio PCM pour le lecteur intégré (`player/frame-decoder.ts`).
- Extrait les formes d'onde et les montages de miniatures (`timeline/timeline-media.ts`).
- Lit les données EXIF, les histogrammes, les dimensions d'image et les aperçus (`image-*.ts`, `video-preview.ts`).
- Héberge le pipeline de planification Copilot et les connecteurs de fournisseurs IA (`ai/`), le backend d'observabilité basé sur PostHog (`analytics/`), la politique de sécurité (`security/`) et le serveur MCP intégré (`mcp/`). Il n'existe plus de sous-système de surveillance : les arbres `src/main/monitoring/`, `src/renderer/monitoring/` et `src/shared/monitoring/`, les canaux IPC `MONITORING_*` et le fichier `userData/monitoring-consent.json` ont disparu.
- Possède le hub de logs en mémoire partagé et la fenêtre Logs détachée (`logs/`), et redirige la sortie `console` du renderer vers celui-ci (`patchConsole` dans `index.ts`).

### Script preload (`src/preload/index.ts`)

S'exécute dans un contexte isolé. Utilise `contextBridge.exposeInMainWorld('electronAPI', api)` pour exposer au renderer une API typée et restreinte. Chaque méthode est un fin wrapper sur `ipcRenderer.invoke` (requête/réponse) ou `ipcRenderer.send` (fire-and-forget), et chaque abonnement à un événement renvoie une fonction de nettoyage qui supprime son listener. Rien d'autre d'Electron ou de Node ne fuit vers le renderer.

### Processus renderer (`src/renderer/`)

Environnement navigateur servi par Vite en développement et chargé depuis `dist/renderer/index.html` en production. React pur — aucune API Node. N'interagit avec le processus principal qu'à travers `window.electronAPI` (typé dans `electron-api.d.ts`).

### Couche partagée (`src/shared/`)

TypeScript pur, importé par les trois processus. Contient le registre des canaux IPC, les types du domaine, le système d'erreurs, le logger, les constantes, les listes de codecs, les helpers de validation et les constantes de messages de log, les contrats Copilot/IA (`ai/`, `copilot.ts`), le catalogue de filtres vidéo (`video-filters.ts`), les utilitaires de remux (`remux-utils.ts`), le contrat du journal d'audit (`audit.ts`), le modèle de domaine des workflows (types de nœuds, validation, compilation, limites, schémas), la façade d'analytics indépendante du fournisseur (`analytics/`) et les contrats des paramètres et de l'interface MCP. Comme `package.json` n'utilise pas de frontières de paquets séparées, ce répertoire est référencé via des imports relatifs depuis chaque racine de processus.

## Système de build

Trois projets TypeScript plus Vite produisent trois dossiers de sortie :

| Script                   | Compile                     | Sortie            |
| ------------------------ | --------------------------- | ----------------- |
| `build:renderer`         | `vite build`                | `dist/renderer/`  |
| `build:main`             | `tsc -p tsconfig.main.json` | `dist/main/`      |
| `build:preload`          | `tsc -p tsconfig.preload.json` | `dist/preload/` |

`npm run build` exécute les trois en séquence. Le processus principal charge le preload depuis `dist/preload/index.js` et le renderer depuis `dist/renderer/index.html` (production) ou le serveur de dev Vite (développement, flag `--dev` ou `NODE_ENV=development`).

Electron-builder empaquette l'application pour Windows (NSIS), macOS (DMG) et Linux (AppImage), en embarquant `ffmpeg-static` et `ffprobe-static` comme `extraResources` afin que les binaires voyagent avec l'app. Le workflow de release CI télécharge les binaires préconstruits pour chaque plateforme/architecture cible via `scripts/fetch-media-binaries.mjs`.

### Résolution des binaires

Toute la résolution des binaires FFmpeg/FFprobe est centralisée dans `src/main/media-binaries.ts` (`getFfmpegPath` / `getFfprobePath`), consommée par chaque transcoder, le décodeur d'images, timeline media, les aperçus image/vidéo et le CLI. La chaîne de repli est :

1. **Application empaquetée** : les binaires embarqués comme `extraResources` sous le répertoire `resources` d'Electron (`resources/ffmpeg-static/...` et `resources/ffprobe-static/...`, ce dernier utilisant le sous-chemin spécifique à la plateforme/l'architecture).
2. **Non empaquetée (dev/CLI/tests)** : les binaires installés `node_modules/ffmpeg-static` et `node_modules/ffprobe-static` (résolus via la clé `import` de la carte `exports` de chaque paquet, donc cela fonctionne aussi depuis ESM).
3. La commande système (`ffmpeg` / `ffprobe`) du `PATH`.

## Séquence de démarrage

1. `main/index.ts` s'exécute. Il inspecte `process.argv` dans `isCliMode()`.
2. **Mode CLI** (`--cli`, `-h`/`--help` explicites, n'importe quel nom de sous-commande ou alias, ou >=2 arguments positionnels hors options) : n'enregistre aucune fenêtre. Sur `app.whenReady()`, il appelle `runCli()` et sort avec les codes `SUCCESS` ou `ERROR`.
3. **Mode MCP** (`--mcp`) : ne lance ni fenêtre ni CLI ; il fait tourner le serveur MCP stdio jusqu'à la fermeture de stdin.
4. **Mode GUI** : active le switch `autoplay-policy`, crée une fenêtre splash non interactive (affichée immédiatement), puis la fenêtre principale sans cadre (`show: false`).
5. `registerIpcHandlers(mainWindow)` câble tous les modules IPC, y compris `registerWorkflowHandlers` (CRUD de la bibliothèque, import/export, start/cancel et relais des événements du runner) et le pont analytics ; la fenêtre principale s'abonne au hub de logs partagé, et `patchConsole` remplace `console.*` afin que les logs du processus principal soient transmis au renderer via le canal `log-message`.
6. La fenêtre principale est affichée sur `ready-to-show`, moment où la splash est fermée.
7. En production, le renderer est chargé depuis `dist/renderer/index.html` ; en développement, depuis `http://localhost:5173` avec les DevTools ouverts.

## Mode CLI

`src/main/cli/cli.ts` utilise **commander** avec des sous-commandes. Quand `runCli()` s'exécute :

1. Une fois le mode CLI actif, un shim hérité mappe l'usage à plat (`encodex in.mp4 out.mp4` -> `convert`, `encodex --info in.mp4` -> `info`) sur la sous-commande correspondante. (`encodex --info in.mp4` seul n'a qu'un argument positionnel : il ouvre donc l'interface graphique, sauf si `--cli` est également passé.)
2. Chaque sous-commande analyse ses propres options plus les globales partagées (`--transcoder`, `--theme`, `--verbose`, `--quiet`, `--no-color`, `--json`, `--timeout`).
3. `info`/`capabilities` affichent des tables lisibles par défaut, et du JSON avec `--json`.
4. `convert`/`compress`/`extract-audio`/`remux`/`demux`/`batch` construisent des objets `ConversionOptions` et appellent `transcoder.convert(...)` ; remux et demux construisent d'abord des plans de flux validés, et batch pilote une `JobQueue` en mémoire avec un `MultiBar`.
5. La progression va sur `stdout` (avec un watchdog timeout), les lignes de statut/succès respectent le routage `--json`/`--quiet`/`--verbose`, et le processus se termine via `mapCliErrorToExitCode` (usage=2, annulé=3, introuvable=4, timeout=5, succès=0).

Le CLI réutilise exactement le même pipeline transcoder que la GUI — il n'y a aucun chemin d'encodage séparé à maintenir.

## 🤖 Exécution des workflows

L'exécution d'un workflow n'a jamais lieu dans le renderer. L'éditeur modifie une `WorkflowDefinition` versionnée ; `workflow-save` la persiste via `WorkflowStore` dans `userData/workflows/definitions.json` (écritures atomiques plus une copie `.bak`), tandis que `workflow-start` confie la définition et une surcharge facultative de `WorkflowRuntime` au `WorkflowRunner` du processus.

La surface IPC se trouve dans `src/main/ipc/workflows.ts` : neuf canaux d'invocation (`workflow-list`, `workflow-get`, `workflow-save`, `workflow-delete`, `workflow-duplicate`, `workflow-import`, `workflow-export`, `workflow-start`, `workflow-cancel`) et trois canaux push (`workflow-status`, `workflow-progress`, `workflow-event`). La page Workflows est protégée par le feature flag PostHog `workflows_page`.

```mermaid
flowchart LR
    A["Page Workflows<br/>useWorkflows + workflowStore"] -->|"workflowSave / workflowStart"| B["preload electronAPI"]
    B --> C["ipc/workflows.ts<br/>handlers validés par zod"]
    C --> D["WorkflowStore<br/>definitions.json + sauvegarde"]
    C --> E["WorkflowRunner.start<br/>parse / compile / contrôle BMF"]
    E --> F["executePlan<br/>liste ordonnée de WorkflowStep"]
    F --> G["executeWorkflowStep<br/>fabrique de transcoders par étape"]
    G --> H["événements progress / end / error"]
    H --> I["WorkflowEventBus<br/>status / progress / event"]
    I -->|"workflow-status / workflow-progress / workflow-event"| J["useWorkflows.applyRunEvent"]
    J --> K["workflowStore.updateRun<br/>badges / frise des nœuds / console du run"]
```

- `parseWorkflowDefinition` impose les limites partagées (nombre de nœuds/arêtes, longueurs de chaînes, profondeur et taille du JSON, clés interdites) avant toute persistance ou exécution ; `compileWorkflow` valide le graphe, ordonne topologiquement les nœuds exécutables, résout les références <code>&#123;&#123;nodeId.field&#125;&#125;</code> et attribue un chemin de sortie temporaire par étape.
- Une exécution est vérifiée en amont pour la disponibilité de BMF dès qu'une étape choisit ce backend (`BMF_NOT_AVAILABLE` si les outils manquent), puis émet les états `queued` et `running` avant de parcourir le plan séquentiellement.
- Chaque étape obtient un `ITranscoder` auprès de la fabrique injectée, traduit son type de nœud en `ConversionOptions` (`step-executors.ts`) et alimente la progression via `aggregateProgress`, de sorte que le pourcentage de l'exécution reflète les étapes terminées plus le pourcentage de l'étape active.
- Le réglage `conflictPolicy` (`overwrite`, `unique-suffix` ou `prompt`) décide du sort d'un chemin de sortie résolu qui existe déjà.
- `workflow-cancel` appelle le callback d'annulation de l'étape active et marque comme `cancelled` le nœud courant ainsi que tous les nœuds restants ; le gestionnaire de fermeture de l'app appelle `cancelAllWorkflowRuns()` pour qu'aucun transcoder ne reste orphelin.
- Chaque exécution reçoit un répertoire temporaire borné (`app-data/workflows/tmp` ou la zone temporaire du système) ; les fichiers intermédiaires sont supprimés dans le `finally` sauf si `keepIntermediateFiles` est actif.
- `forwardWorkflowEvents` reflète le bus d'événements sur les trois canaux push `workflow-*`. Le renderer met en tampon les événements des exécutions pas encore enregistrées et les vide dès que `startRun` crée l'enregistrement local.
- Une exécution terminale est écrite dans l'historique des opérations avec la famille `workflow`.

## 📊 Logs & observabilité

L'observabilité vit à un seul endroit : `src/main/analytics/`.

- `posthogMainProvider.ts` est le seul module à construire le client PostHog. Outre les événements d'usage, il gère la capture d'exceptions, l'AI Observability et une exportation de logs OTLP via OpenTelemetry vers `<POSTHOG_HOST>/i/v1/logs`.
- `providerFactory.ts` choisit le fournisseur, `consent.ts` persiste l'unique document de consentement `userData/analytics-consent.json`, `ipcBridge.ts` expose la surface analytics au renderer, `flags.ts` porte les deux feature flags (`workflows_page`, `analytics_group_gate`), `groups.ts` et `groupGate.ts` gèrent les groupes analytics, et `hardware.ts` / `buildInfo.ts` fournissent des propriétés grossières sans PII.
- `src/renderer/analytics/posthogRendererProvider.ts` ne relaie que via IPC — le renderer ne voit jamais le jeton du projet.
- Les anciens arbres `src/main/monitoring/`, `src/renderer/monitoring/` et `src/shared/monitoring/`, les canaux IPC `MONITORING_*` et le fichier `userData/monitoring-consent.json` n'existent plus ; plus aucun code Sentry ou Aptabase ne subsiste dans `src/`.

Le logging est distinct de l'analytics et reste local :

- `src/main/logs/log-hub.ts` conserve un anneau en mémoire borné (2000 entrées) de `{ timestamp, level, text, source, seq }` dans lequel les deux processus publient et dont ils lisent.
- `src/main/logs/logs-window.ts` gère la fenêtre Logs détachée ; `src/main/ipc/logs.ts` expose les handlers ; `src/renderer/logs/detached.ts` reflète le hub côté renderer.
- Rien n'est écrit sur le disque — le log n'existe qu'en mémoire, et la page Logs peut exporter les entrées visibles dans un fichier `.txt`.

## Couche de code partagé

La décision architecturale la plus importante est que tous les contrats inter-processus vivent dans `src/shared/` :

- **`types.ts`** — `ConversionOptions`, `MediaInfo`, `MediaStreamInfo`, `QueueJob`, `ConversionProgress`, `PlayerFrame`, `PlayerAudioChunk`, `WaveformData`, `ThumbnailStrip`, `EncoderCapabilities`, `LogEntry`, `FileItem`, `ConversionOperation`, `UpdateInfo`, `UpdateAsset`, `UpdateProgress`, `PendingInstall`, `AuditEntry`.
- **`workflows/`** — les types versionnés de définition/plan/événement, les schémas zod et les garde-fous JSON bornés, les capacités par type de nœud, la résolution des références, le validateur, le compilateur, les valeurs par défaut et le typage du pont renderer partagés entre l'éditeur et le runner du processus principal.
- **`analytics/`** — la façade d'analytics indépendante du fournisseur (`AnalyticsService`, événements typés, assainissement) ainsi que les clés de feature flags partagées (`workflows_page`, `analytics_group_gate`).
- **`ipc-channels.ts`** — l'objet constant `IPC`, source unique de vérité pour chaque chaîne de canal (135 canaux). Main, preload et renderer l'importent tous, donc un nom de canal ne peut jamais diverger entre les processus.
- **`errors.ts`** — le système d'erreurs typé (voir [Gestion des erreurs](/fr/docs/architecture-renderer#error-handling)).
- **`constants.ts` / `app-constants.ts`** — limites numériques et valeurs de mise en page UI (tailles de fenêtre, buckets de forme d'onde, dimensions de miniatures, plafond de l'historique d'erreurs, etc.).
- **`transcoder-constants.ts` / `hwaccel-settings.ts`** — flags FFmpeg, valeurs par défaut, motifs de progression et réglages d'accélération matérielle.
- **`media-options.ts` / `codec-containers.ts` / `codec-classification.ts`** — les listes organisées de 51 codecs vidéo, 27 codecs audio, 56 formats de pixels, règles de compatibilité conteneur et helpers de famille de codecs.
- **`validation.ts`** — fonctions pures de validation temps/échelle/bitrate/plage, utilisées à la fois par les formulaires du renderer et le CLI.
- **`logger.ts` / `log-constants.ts`** — un logger horodaté plus 599 modèles de messages de log partagés pour que les logs restent cohérents entre les processus.
