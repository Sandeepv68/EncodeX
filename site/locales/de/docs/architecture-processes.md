# Prozesse, Build-System & Start

<!-- drift:video-codecs=51 audio-codecs=27 pixel-formats=56 log-constants=599 ipc-channels=135 -->

## Prozessmodell

### Hauptprozess (`src/main/`)

Node.js-Umgebung. Besitzt den Anwendungs-Lebenszyklus und alle privilegierten Fähigkeiten:

- Erstellt die Splash- und Haupt-`BrowserWindow`s und registriert IPC-Handler (`index.ts`).
- Beherbergt den CLI-Einstiegspunkt (`cli/`).
- Löst den FFmpeg/FFprobe-Binärpfad auf und erkennt Encoder-Fähigkeiten (`capabilities.ts`, `process-utils.ts`).
- Implementiert die Transcoder-Kerne (`transcoders/`).
- Betreibt die konkurrenzlimitierte Batch-Warteschlange (1-4 parallele Jobs) (`queue/job-queue.ts`).
- Persistiert versionierte Workflow-Definitionen mit Backup-/atomaren Schreibvorgängen (`workflows/store.ts`) und führt kompilierte Pipelines sequenziell aus (`workflows/runner.ts`, `workflows/step-executors.ts`), mit begrenzten Temp-Verzeichnissen pro Lauf (`workflows/temp-files.ts`), einer Konfliktstrategie und einem typisierten Event-Bus (`workflows/events.ts`). Terminale Laufergebnisse werden mit der Familie `workflow` in der Operationshistorie protokolliert.
- Dekodiert Videoframes und Audio-PCM für den integrierten Player (`player/frame-decoder.ts`).
- Extrahiert Wellenformen und Thumbnail-Montagen (`timeline/timeline-media.ts`).
- Liest EXIF-Daten, Histogramme, Bildabmessungen und Vorschauen (`image-*.ts`, `video-preview.ts`).
- Hostet die Copilot-Planungspipeline und die Provider-Anbindungen (`ai/`), das PostHog-gestützte Observability-Backend (`analytics/`), die Sicherheitsrichtlinie (`security/`) und den eingebetteten MCP-Server (`mcp/`). Ein eigenes Monitoring-Subsystem gibt es nicht mehr: Die Verzeichnisse `src/main/monitoring/`, `src/renderer/monitoring/` und `src/shared/monitoring/`, die IPC-Kanäle `MONITORING_*` sowie die Datei `userData/monitoring-consent.json` sind entfernt.
- Besitzt den gemeinsamen In-Memory-Log-Hub und das separate Logs-Fenster (`logs/`) und leitet die `console`-Ausgabe des Renderers dorthin (`patchConsole` in `index.ts`).

### Preload-Skript (`src/preload/index.ts`)

Läuft in einem isolierten Kontext. Verwendet `contextBridge.exposeInMainWorld('electronAPI', api)`, um dem Renderer eine kuratierte, typisierte API bereitzustellen. Jede Methode ist ein dünner Wrapper um `ipcRenderer.invoke` (Request/Response) oder `ipcRenderer.send` (Fire-and-forget), und jedes Event-Abo gibt eine Cleanup-Funktion zurück, die seinen Listener entfernt. Nichts anderes aus Electron oder Node gelangt zum Renderer.

### Renderer-Prozess (`src/renderer/`)

Browser-Umgebung, in der Entwicklung von Vite serviert, in Produktion aus `dist/renderer/index.html` geladen. Reines React — keine Node-APIs. Interagiert nur über `window.electronAPI` (typisiert in `electron-api.d.ts`) mit dem Hauptprozess.

### Geteilte Ebene (`src/shared/`)

Reines TypeScript, von allen drei Prozessen importiert. Enthält das IPC-Kanal-Register, Domänentypen, das Fehlersystem, den Logger, Konstanten, Codec-Listen, Validierungs-Helper, Log-Meldungs-Konstanten, die Copilot/AI-Verträge (`ai/`, `copilot.ts`), den Video-Filter-Katalog (`video-filters.ts`), die Remux-Hilfsfunktionen (`remux-utils.ts`), den Audit-Log-Vertrag (`audit.ts`), das Workflow-Domainmodell (Node-Arten, Validierung, Kompilierung, Limits, Schemata), die anbieterunabhängige Analytics-Fassade (`analytics/`) und die MCP-Einstellungs-/UI-Verträge. Da `package.json` keine separaten Paketgrenzen nutzt, wird dieses Verzeichnis über relative Imports von jeder Prozesswurzel referenziert.

## Build-System

Drei TypeScript-Projekte plus Vite erzeugen drei Ausgabeordner:

| Skript                   | Kompiliert                  | Ausgabe           |
| ------------------------ | --------------------------- | ----------------- |
| `build:renderer`         | `vite build`                | `dist/renderer/`  |
| `build:main`             | `tsc -p tsconfig.main.json` | `dist/main/`      |
| `build:preload`          | `tsc -p tsconfig.preload.json` | `dist/preload/` |

`npm run build` führt alle drei nacheinander aus. Der Hauptprozess lädt das Preload aus `dist/preload/index.js` und den Renderer aus `dist/renderer/index.html` (Produktion) oder dem Vite-Dev-Server (Entwicklung, Flag `--dev` oder `NODE_ENV=development`).

Electron-builder verpackt die App für Windows (NSIS), macOS (DMG) und Linux (AppImage) und bündelt `ffmpeg-static` und `ffprobe-static` als `extraResources`, sodass die Binaries mit der App reisen. Der CI-Release-Workflow lädt die vorgebauten Binaries für jede Zielplattform/-Architektur via `scripts/fetch-media-binaries.mjs` herunter.

### Binär-Auflösung

Die gesamte FFmpeg/FFprobe-Binärauflösung ist in `src/main/media-binaries.ts` zentralisiert (`getFfmpegPath` / `getFfprobePath`) und wird von jedem Transcoder, dem Frame-Decoder, Timeline-Media, Bild-/Video-Vorschau und der CLI genutzt. Die Fallback-Kette ist:

1. **Gepackte App**: die als `extraResources` gebündelten Binaries unter dem Electron-`resources`-Verzeichnis (`resources/ffmpeg-static/...` und `resources/ffprobe-static/...`, letzteres mit dem plattform-/architekturspezifischen Unterpfad).
2. **Ungepackt (Dev/CLI/Tests)**: die installierten Binaries `node_modules/ffmpeg-static` und `node_modules/ffprobe-static` (aufgelöst über den `import`-Schlüssel in der `exports`-Map jedes Pakets, damit es auch aus ESM funktioniert).
3. Der Systembefehl (`ffmpeg` / `ffprobe`) aus dem `PATH`.

## Startsequenz

1. `main/index.ts` läuft. Es prüft `process.argv` in `isCliMode()`.
2. **CLI-Modus** (explizit `--cli`, `-h`/`--help`, jeder Subcommand- oder Alias-Name, oder 2+ positionale Argumente ohne Flags): registriert keine Fenster. Bei `app.whenReady()` ruft es `runCli()` auf und beendet sich mit `SUCCESS`- oder `ERROR`-Code.
3. **MCP-Modus** (`--mcp`): startet weder Fenster noch die CLI; er führt den stdio-MCP-Server aus, bis stdin geschlossen wird.
4. **GUI-Modus**: aktiviert den Switch `autoplay-policy`, erstellt ein nicht-interaktives Splash-Fenster (sofort sichtbar), dann das rahmenlose Hauptfenster (`show: false`).
5. `registerIpcHandlers(mainWindow)` verdrahtet alle IPC-Module, darunter `registerWorkflowHandlers` (Bibliotheks-CRUD, Import/Export, Start/Abbrechen und Runner-Event-Weiterleitung) und die Analytics-Bridge; das Hauptfenster abonniert den gemeinsamen Log-Hub, und `patchConsole` ersetzt `console.*`, damit Hauptprozess-Logs über den Kanal `log-message` an den Renderer weitergeleitet werden.
6. Das Hauptfenster wird bei `ready-to-show` gezeigt, woraufhin die Splash geschlossen wird.
7. In Produktion wird der Renderer aus `dist/renderer/index.html` geladen; in Entwicklung von `http://localhost:5173` mit offenen DevTools.

## CLI-Modus

`src/main/cli/cli.ts` nutzt **commander** mit Subcommands. Wenn `runCli()` ausgeführt wird:

1. Sobald der CLI-Modus aktiv ist, mappt ein Legacy-Shim flache Nutzung (`encodex in.mp4 out.mp4` -> `convert`, `encodex --info in.mp4` -> `info`) auf das passende Subcommand. (`encodex --info in.mp4` allein hat nur ein positionales Argument und öffnet daher die GUI, sofern nicht zusätzlich `--cli` übergeben wird.)
2. Jedes Subcommand parst seine eigenen Optionen plus geteilte Globals (`--transcoder`, `--theme`, `--verbose`, `--quiet`, `--no-color`, `--json`, `--timeout`).
3. `info`/`capabilities` geben standardmäßig menschenlesbare Tabellen aus, mit `--json` JSON.
4. `convert`/`compress`/`extract-audio`/`remux`/`demux`/`batch` bauen `ConversionOptions`-Objekte und rufen `transcoder.convert(...)` auf; remux und demux bauen zuerst validierte Stream-Pläne, und batch treibt eine In-Memory-`JobQueue` mit einem `MultiBar` an.
5. Der Fortschritt geht nach `stdout` (mit Watchdog-Timeout), Status-/Erfolgszeilen respektieren das Routing von `--json`/`--quiet`/`--verbose`, und der Prozess endet über `mapCliErrorToExitCode` (usage=2, abgebrochen=3, nicht gefunden=4, timeout=5, Erfolg=0).

Die CLI nutzt exakt dieselbe Transcoder-Pipeline wie die GUI — es gibt keinen separaten Encoding-Pfad zu pflegen.

## 🤖 Workflow-Laufzeit

Die Workflow-Ausführung läuft nie im Renderer. Der Editor bearbeitet eine versionierte `WorkflowDefinition`; `workflow-save` persistiert sie über `WorkflowStore` nach `userData/workflows/definitions.json` (atomare Schreibvorgänge plus `.bak`-Sicherung), während `workflow-start` die Definition und eine optionale `WorkflowRuntime`-Übersteuerung an den prozessweiten `WorkflowRunner` übergibt.

Die IPC-Oberfläche liegt in `src/main/ipc/workflows.ts`: neun Invoke-Kanäle (`workflow-list`, `workflow-get`, `workflow-save`, `workflow-delete`, `workflow-duplicate`, `workflow-import`, `workflow-export`, `workflow-start`, `workflow-cancel`) und drei Push-Kanäle (`workflow-status`, `workflow-progress`, `workflow-event`). Die Workflows-Seite ist hinter dem PostHog-Feature-Flag `workflows_page` gated.

```mermaid
flowchart LR
    A["Workflows-Seite<br/>useWorkflows + workflowStore"] -->|"workflowSave / workflowStart"| B["preload electronAPI"]
    B --> C["ipc/workflows.ts<br/>zod-validierte Handler"]
    C --> D["WorkflowStore<br/>definitions.json + Backup"]
    C --> E["WorkflowRunner.start<br/>parse / compile / BMF-Prüfung"]
    E --> F["executePlan<br/>geordnete WorkflowStep-Liste"]
    F --> G["executeWorkflowStep<br/>Transcoder-Fabrik je Schritt"]
    G --> H["progress / end / error events"]
    H --> I["WorkflowEventBus<br/>status / progress / event"]
    I -->|"workflow-status / workflow-progress / workflow-event"| J["useWorkflows.applyRunEvent"]
    J --> K["workflowStore.updateRun<br/>Badges / Knoten-Timeline / Run-Konsole"]
```

- `parseWorkflowDefinition` erzwingt die gemeinsamen Limits (Knoten-/Kantenanzahl, String-Längen, JSON-Tiefe und -Größe, verbotene Schlüssel) vor jeder Persistenz oder Ausführung; `compileWorkflow` validiert den Graphen, ordnet die ausführbaren Knoten topologisch, löst <code>&#123;&#123;nodeId.field&#125;&#125;</code>-Referenzen auf und weist jedem Schritt einen temporären Ausgabepfad zu.
- Ein Lauf wird vorab auf BMF-Verfügbarkeit geprüft, sobald ein Schritt dieses Backend wählt (`BMF_NOT_AVAILABLE`, falls die Tools fehlen), und emittiert dann `queued` und `running`, bevor der Plan sequenziell abgearbeitet wird.
- Jeder Schritt holt sich einen `ITranscoder` aus der injizierten Fabrik, bildet seine Knotenart auf `ConversionOptions` ab (`step-executors.ts`) und speist den Fortschritt durch `aggregateProgress`, sodass der Run-Gesamtfortschritt abgeschlossene Schritte plus den aktiven Schritt abbildet.
- Die Einstellung `conflictPolicy` (`overwrite`, `unique-suffix` oder `prompt`) legt fest, was passiert, wenn der aufgelöste Ausgabepfad bereits existiert.
- `workflow-cancel` ruft den Cancel-Callback des aktiven Schritts auf und markiert den aktuellen sowie alle verbleibenden Knoten als `cancelled`; der Close-Handler der App ruft `cancelAllWorkflowRuns()` auf, damit kein Transcoder verwaisert.
- Jeder Lauf erhält ein begrenztes Temp-Verzeichnis (`app-data/workflows/tmp` oder der systemweite Temp-Bereich); Zwischen Dateien werden in `finally` entfernt, sofern `keepIntermediateFiles` nicht gesetzt ist.
- `forwardWorkflowEvents` spiegelt den Event-Bus auf die drei `workflow-*`-Push-Kanäle. Der Renderer puffert Ereignisse für Läufe, die er noch nicht registriert hat, und leert sie, sobald `startRun` den lokalen Lauf-Datensatz anlegt.
- Ein terminaler Lauf wird mit der Familie `workflow` in der Operationshistorie protokolliert.

## 📊 Logs & Observability

Observability liegt an genau einer Stelle: `src/main/analytics/`.

- `posthogMainProvider.ts` ist das einzige Modul, das den PostHog-Client erzeugt. Neben Nutzungsereignissen übernimmt es Exception Capture, AI Observability und einen OpenTelemetry-OTLP-Logexport nach `<POSTHOG_HOST>/i/v1/logs`.
- `providerFactory.ts` wählt den Provider, `consent.ts` persistiert das einzige Einwilligungsdokument `userData/analytics-consent.json`, `ipcBridge.ts` stellt die Analytics-Oberfläche dem Renderer bereit, `flags.ts` hält die beiden Feature Flags (`workflows_page`, `analytics_group_gate`), `groups.ts` und `groupGate.ts` kümmern sich um Analytics-Gruppen, und `hardware.ts` / `buildInfo.ts` liefern grobe, nicht-personenbezogene Properties.
- `src/renderer/analytics/posthogRendererProvider.ts` reicht ausschließlich über IPC weiter — der Renderer sieht das Projekt-Token nie.
- Die früheren Verzeichnisse `src/main/monitoring/`, `src/renderer/monitoring/` und `src/shared/monitoring/`, die IPC-Kanäle `MONITORING_*` und die Datei `userData/monitoring-consent.json` existieren nicht mehr; im `src/`-Baum ist kein Sentry- oder Aptabase-Code mehr vorhanden.

Logging ist davon getrennt und bleibt lokal:

- `src/main/logs/log-hub.ts` hält einen begrenzten In-Memory-Ringpuffer (2000 Einträge) aus `{ timestamp, level, text, source, seq }`, in den beide Prozesse schreiben und aus dem beide lesen.
- `src/main/logs/logs-window.ts` verwaltet das separate Logs-Fenster; `src/main/ipc/logs.ts` stellt die Handler bereit; `src/renderer/logs/detached.ts` spiegelt den Hub auf der Renderer-Seite.
- Es wird nichts auf die Festplatte geschrieben — das Log existiert nur im Speicher, und die Logs-Seite kann die sichtbaren Einträge als `.txt`-Datei exportieren.

## Geteilte Code-Ebene

Die wichtigste Architekturentscheidung ist, dass alle prozessübergreifenden Verträge in `src/shared/` leben:

- **`types.ts`** — `ConversionOptions`, `MediaInfo`, `MediaStreamInfo`, `QueueJob`, `ConversionProgress`, `PlayerFrame`, `PlayerAudioChunk`, `WaveformData`, `ThumbnailStrip`, `EncoderCapabilities`, `LogEntry`, `FileItem`, `ConversionOperation`, `UpdateInfo`, `UpdateAsset`, `UpdateProgress`, `PendingInstall`, `AuditEntry`.
- **`workflows/`** — die versionierten Definition-/Plan-/Event-Typen, Zod-Schemas und begrenzten JSON-Guards, die Node-Arten-Fähigkeiten, die Referenzauflösung, Validator, Compiler, Defaults und die Renderer-Bridge-Typisierungen, die Editor und Main-Prozess-Runner teilen.
- **`analytics/`** — die anbieterunabhängige Analytics-Fassade (`AnalyticsService`, typisierte Events, Sanitization) sowie die gemeinsamen Feature-Flag-Schlüssel (`workflows_page`, `analytics_group_gate`).
- **`ipc-channels.ts`** — das Konstantenobjekt `IPC`, die einzige Quelle der Wahrheit für jede Kanal-Zeichenkette (135 Kanäle). Main, preload und renderer importieren alle daraus, sodass ein Kanalname nie zwischen Prozessen driften kann.
- **`errors.ts`** — das typisierte Fehlersystem (siehe [Fehlerbehandlung](/de/docs/architecture-renderer#error-handling)).
- **`constants.ts` / `app-constants.ts`** — numerische Limits und UI-Layoutwerte (Fenstergrößen, Waveform-Buckets, Thumbnail-Abmessungen, Fehlerhistorien-Limit usw.).
- **`transcoder-constants.ts` / `hwaccel-settings.ts`** — FFmpeg-Flags, Defaults, Progress-Muster und Hardwarebeschleunigungs-Einstellungen.
- **`media-options.ts` / `codec-containers.ts` / `codec-classification.ts`** — die kuratierten Listen von 51 Video-Codecs, 27 Audio-Codecs, 56 Pixelformaten, Container-Kompatibilitätsregeln und Codec-Familien-Helfern.
- **`validation.ts`** — reine Funktionen zur Validierung von Zeit/Skalierung/Bitrate/Bereich, genutzt sowohl von den Renderer-Formularen als auch der CLI.
- **`logger.ts` / `log-constants.ts`** — ein zeitgestempelter Logger plus 599 geteilte Log-Meldungsvorlagen, damit Logs prozessübergreifend konsistent bleiben.
