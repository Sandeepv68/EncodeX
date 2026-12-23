---
title: "Processes, Build System & Startup — EncodeX Architecture"
description: "How EncodeX manages Electron processes (main, preload, renderer), build system, binary resolution, CLI mode, workflow runtime, and startup sequence."
---

<!-- drift: video-codecs=51 audio-codecs=27 pixel-formats=56 log-constants=599 ipc-channels=135 -->

# Processes, Build System & Startup

## Process Model

### Main Process (`src/main/`)

Node.js environment. Owns the application lifecycle and all privileged capabilities:

- Creates the splash and main `BrowserWindow`s and registers IPC handlers (`index.ts`).
- Hosts the CLI entry point (`cli/`).
- Resolves the FFmpeg/FFprobe binary path and probes encoder capabilities (`capabilities.ts`, `process-utils.ts`).
- Implements the transcoder cores (`transcoders/`).
- Runs the concurrency-capped batch queue (1-4 parallel jobs) (`queue/job-queue.ts`).
- Persists versioned workflow definitions with backup/atomic writes (`workflows/store.ts`) and executes compiled pipelines sequentially (`workflows/runner.ts`, `workflows/step-executors.ts`), with bounded per-run temp directories (`workflows/temp-files.ts`), an output conflict policy (`overwrite` / `unique-suffix` / `prompt`), and a typed event bus (`workflows/events.ts`). Terminal run outcomes are recorded in the operation history with the family `workflow`.
- Decodes video frames and audio PCM for the built-in player (`player/frame-decoder.ts`).
- Extracts waveforms and thumbnail montages (`timeline/timeline-media.ts`).
- Reads EXIF data, histograms, image dimensions, and previews (`image-*.ts`, `video-preview.ts`).
- Hosts the Copilot planning pipeline and provider connectors (`ai/`), the PostHog-backed observability backend (`analytics/`), the security policy (`security/`), and the embedded MCP server (`mcp/`). There is no separate monitoring subsystem any more: the `src/main/monitoring/`, `src/renderer/monitoring/` and `src/shared/monitoring/` trees, the `MONITORING_*` IPC channels and the `userData/monitoring-consent.json` file are gone, and `src/main/analytics/` is the only observability backend.
- Owns the shared in-memory log hub and the detached Logs window (`logs/`), and bridges renderer `console` output into it (`patchConsole` in `index.ts`).

### Preload Script (`src/preload/index.ts`)

Runs in an isolated context. Uses `contextBridge.exposeInMainWorld('electronAPI', api)` to expose a curated, typed API to the renderer. Every method is a thin wrapper over `ipcRenderer.invoke` (request/response) or `ipcRenderer.send` (fire-and-forget), and every event subscription returns a cleanup function that removes its listener. Nothing else from Electron or Node is leaked to the renderer.

### Renderer Process (`src/renderer/`)

Browser environment served by Vite in development and loaded from `dist/renderer/index.html` in production. Pure React — no Node APIs. Interacts with the main process only through `window.electronAPI` (typed in `electron-api.d.ts`).

### Shared Layer (`src/shared/`)

Pure TypeScript, imported by all three processes. Contains the IPC channel registry, domain types, error system, logger, constants, codec lists, validation helpers, log message constants, the Copilot/AI contracts (`ai/`, `copilot.ts`), the video-filter catalog (`video-filters.ts`), remux utilities (`remux-utils.ts`), the audit-log contract (`audit.ts`), the workflow domain model (node kinds, validation, compilation, limits, schemas) and the provider-agnostic analytics facade (`analytics/`), plus the MCP settings/UI contracts. Because `package.json` does not use separate package boundaries, this directory is referenced via relative imports from each process root.

## Build System

Three TypeScript projects plus Vite produce three output folders:

| Script                   | Compiles                    | Output            |
| ------------------------ | --------------------------- | ----------------- |
| `build:renderer`         | `vite build`                | `dist/renderer/`  |
| `build:main`             | `tsc -p tsconfig.main.json` | `dist/main/`      |
| `build:preload`          | `tsc -p tsconfig.preload.json` | `dist/preload/` |

`npm run build` runs all three in sequence. The main process loads the preload from `dist/preload/index.js` and the renderer from `dist/renderer/index.html` (production) or the Vite dev server (development, `--dev` flag or `NODE_ENV=development`).

Electron-builder packages the app for Windows (NSIS), macOS (DMG), and Linux (AppImage), bundling `ffmpeg-static` and `ffprobe-static` as `extraResources` so the binaries travel with the app. The CI release workflow downloads the prebuilt binaries for each target platform/arch via `scripts/fetch-media-binaries.mjs`.

### Binary Resolution

All FFmpeg/FFprobe binary resolution is centralized in `src/main/media-binaries.ts` (`getFfmpegPath` / `getFfprobePath`), consumed by every transcoder, the frame decoder, timeline media, image/video preview, and the CLI. The fallback chain is:

1. **Packaged app**: the binaries bundled as `extraResources` under the Electron `resources` directory (`resources/ffmpeg-static/...` and `resources/ffprobe-static/...`, the latter using the platform/arch-specific subpath).
2. **Unpackaged (dev/CLI/tests)**: the installed `node_modules/ffmpeg-static` and `node_modules/ffprobe-static` binaries (resolved via the `import` key on each package's `exports` map so it also works from ESM).
3. The system command (`ffmpeg` / `ffprobe`) from `PATH`.

## Startup Sequence

1. `main/index.ts` runs. It inspects `process.argv` in `isCliMode()`.
2. **CLI mode** (explicit `--cli`/`-h`/`--help`, any subcommand or alias name, or 2+ non-flag positional args): registers no windows. On `app.whenReady()`, it calls `runCli()` and exits with `SUCCESS` or `ERROR` codes.
3. **MCP mode** (`--mcp`): starts neither windows nor the CLI; it runs the stdio MCP server until stdin closes.
4. **GUI mode**: enables the `autoplay-policy` switch, creates a non-interactive splash window (shown immediately), then the frameless main window (`show: false`).
5. `registerIpcHandlers(mainWindow)` wires up all IPC modules, including `registerWorkflowHandlers` (library CRUD, import/export, start/cancel, and runner event forwarding) and the analytics bridge; the main window subscribes to the shared log hub, and `patchConsole` replaces `console.*` so main-process logs are forwarded to the renderer over the `log-message` channel.
6. The main window is shown on `ready-to-show`, at which point the splash is closed.
7. In production the renderer is loaded from `dist/renderer/index.html`; in development from `http://localhost:5173` with DevTools open.

## CLI Mode

`src/main/cli/cli.ts` uses **commander** with subcommands. When `runCli()` executes:

1. Once CLI mode is active, a legacy shim maps flat usage (`encodex in.mp4 out.mp4` -> `convert`, `encodex --info in.mp4` -> `info`) onto the matching subcommand. (`encodex --info in.mp4` alone has only one positional argument, so it opens the GUI unless `--cli` is also passed.)
2. Each subcommand parses its own options plus shared globals (`--transcoder`, `--theme`, `--verbose`, `--quiet`, `--no-color`, `--json`, `--timeout`).
3. `info`/`capabilities` print human tables by default and JSON with `--json`.
4. `convert`/`compress`/`extract-audio`/`remux`/`demux`/`batch` build `ConversionOptions` objects and call `transcoder.convert(...)`; remux and demux build validated stream plans first, and batch drives an in-memory `JobQueue` with a `MultiBar`.
5. Progress goes to `stdout` (with a watchdog timeout), status/success lines honor `--json`/`--quiet`/`--verbose` routing, and the process exits via `mapCliErrorToExitCode` (usage=2, cancelled=3, not-found=4, timeout=5, success=0).

The CLI reuses the exact same transcoder pipeline as the GUI — there is no separate encoding path to maintain.

## Workflow Runtime

Workflow execution never runs in the renderer. The editor edits a versioned `WorkflowDefinition`; `workflow-save` persists it through `WorkflowStore` to `userData/workflows/definitions.json` (atomic writes plus a `.bak` recovery copy), while `workflow-start` hands the definition and an optional `WorkflowRuntime` override to the process-wide `WorkflowRunner`.

The IPC surface lives in `src/main/ipc/workflows.ts`: nine invoke channels (`workflow-list`, `workflow-get`, `workflow-save`, `workflow-delete`, `workflow-duplicate`, `workflow-import`, `workflow-export`, `workflow-start`, `workflow-cancel`) and three push channels (`workflow-status`, `workflow-progress`, `workflow-event`). The Workflows page itself is gated behind the `workflows_page` PostHog feature flag.

```mermaid
flowchart LR
    A["Workflows page<br/>useWorkflows + workflowStore"] -->|"workflowSave / workflowStart"| B["preload electronAPI"]
    B --> C["ipc/workflows.ts<br/>zod-validated handlers"]
    C --> D["WorkflowStore<br/>definitions.json + backup"]
    C --> E["WorkflowRunner.start<br/>parse / compile / BMF check"]
    E --> F["executePlan<br/>ordered WorkflowStep list"]
    F --> G["executeWorkflowStep<br/>transcoder factory per step"]
    G --> H["progress / end / error events"]
    H --> I["WorkflowEventBus<br/>status / progress / event"]
    I -->|"workflow-status / workflow-progress / workflow-event"| J["useWorkflows.applyRunEvent"]
    J --> K["workflowStore.updateRun<br/>badges / node timeline / run console"]
```

- `parseWorkflowDefinition` enforces the shared limits (node/edge counts, string lengths, JSON depth and size, forbidden keys) before any persistence or execution; `compileWorkflow` validates the graph, topologically orders the executable nodes, resolves <code>&#123;&#123;nodeId.field&#125;&#125;</code> references, and assigns one temp output path per step.
- A run is checked for BMF availability up front when any step selects that backend (`BMF_NOT_AVAILABLE` if the tools are missing), then emits `queued` and `running` states before stepping through the plan sequentially.
- Each step obtains an `ITranscoder` from the injected factory, maps its node kind to `ConversionOptions` (`step-executors.ts`), and feeds progress through `aggregateProgress` so the run-level percent reflects completed steps plus the active step's percent.
- The `conflictPolicy` setting (`overwrite`, `unique-suffix` or `prompt`) decides what happens when the resolved output path already exists.
- `workflow-cancel` calls the active step's cancel callback and marks the current plus all remaining nodes `cancelled`; the app's close handler calls `cancelAllWorkflowRuns()` so no transcoder is orphaned.
- Every run gets a bounded temp directory (`app-data/workflows/tmp` or the system temp area); intermediate files are removed in `finally` unless `keepIntermediateFiles` is set.
- `forwardWorkflowEvents` mirrors the event bus onto the three `workflow-*` IPC push channels. The renderer buffers events for runs it has not registered yet and flushes them once `startRun` creates the local run record.
- A terminal run is written to the operation history with the family `workflow`, so completed pipelines show up next to manual conversions in the History page.

## Logs & Observability

Observability lives in one place: `src/main/analytics/`.

- `posthogMainProvider.ts` is the only module that constructs the PostHog client. Besides usage events it handles exception capture, AI Observability and an OpenTelemetry OTLP log export to `<POSTHOG_HOST>/i/v1/logs`.
- `providerFactory.ts` selects the provider, `consent.ts` persists the single consent document `userData/analytics-consent.json`, `ipcBridge.ts` exposes the analytics surface to the renderer, `flags.ts` holds the two feature flags (`workflows_page`, `analytics_group_gate`), `groups.ts` and `groupGate.ts` handle analytics groups, and `hardware.ts` / `buildInfo.ts` provide coarse, non-PII properties.
- `src/renderer/analytics/posthogRendererProvider.ts` relays over IPC only — the renderer never sees the project token.
- The former `src/main/monitoring/`, `src/renderer/monitoring/` and `src/shared/monitoring/` trees, the `MONITORING_*` IPC channels and the `userData/monitoring-consent.json` file no longer exist; there is no Sentry or Aptabase code left anywhere in `src/`.

Logging is separate from analytics and stays local:

- `src/main/logs/log-hub.ts` keeps an in-memory bounded ring (2000 entries) of `{ timestamp, level, text, source, seq }` that both processes publish into and read from.
- `src/main/logs/logs-window.ts` manages the detached Logs window; `src/main/ipc/logs.ts` exposes the handlers; `src/renderer/logs/detached.ts` mirrors the hub on the renderer side.
- Nothing is written to disk — the log lives in memory only, and the Logs page can export the visible entries as a `.txt` file.

## Shared Code Layer

The single most important architectural decision is that all cross-process contracts live in `src/shared/`:

- **`types.ts`** — `ConversionOptions`, `MediaInfo`, `MediaStreamInfo`, `QueueJob`, `ConversionProgress`, `PlayerFrame`, `PlayerAudioChunk`, `WaveformData`, `ThumbnailStrip`, `EncoderCapabilities`, `LogEntry`, `FileItem`, `ConversionOperation`, `UpdateInfo`, `UpdateAsset`, `UpdateProgress`, `PendingInstall`, `AuditEntry`.
- **`workflows/`** — the versioned definition/plan/event types, zod schemas and bounded-JSON guards, node-kind capabilities, reference resolution, validator, compiler, defaults, and renderer bridge typings shared by the editor and the main-process runner.
- **`analytics/`** — the provider-agnostic analytics facade (`AnalyticsService`, typed events, sanitization) plus the shared feature-flag keys (`workflows_page`, `analytics_group_gate`).
- **`ipc-channels.ts`** — the `IPC` constant object, the single source of truth for every channel string (135 channels). Main, preload, and renderer all import from it, so a channel name can never drift between processes.
- **`errors.ts`** — the typed error system (see [Error Handling](/docs/architecture-renderer#error-handling)).
- **`constants.ts` / `app-constants.ts`** — numeric limits and UI layout values (window sizes, waveform buckets, thumbnail dimensions, error-history cap, etc.).
- **`transcoder-constants.ts` / `hwaccel-settings.ts`** — FFmpeg flags, defaults, progress patterns, and hardware-acceleration settings.
- **`media-options.ts` / `codec-containers.ts` / `codec-classification.ts`** — the curated lists of 51 video codecs, 27 audio codecs, 56 pixel formats, container-compatibility rules, and codec-family helpers.
- **`validation.ts`** — pure functions for time/scale/bitrate/range validation, used by both the renderer forms and the CLI.
- **`logger.ts` / `log-constants.ts`** — a timestamped logger plus 599 shared log message templates so logs are consistent across processes.
