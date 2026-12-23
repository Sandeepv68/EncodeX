---
title: "Renderer, State & Subsystems — EncodeX Architecture"
description: "EncodeX renderer process: React pages, Zustand stores, batch queue, video player, timeline, image processing, i18n, theming, and data flow."
---

<!-- drift: audio-codecs=27 copilot-operations=13 locales=56 renderer-pages=15 renderer-stores=25 renderer-components=104 error-codes=29 -->

# Renderer, State & Subsystems

## Renderer Architecture

### Render tree

All fifteen pages are code-split with a dynamic `import()` and loaded under a per-page `ErrorBoundary`. While a page chunk is in flight, the route renders that page's own loading skeleton: <!-- drift: renderer-pages=15 -->

| Page            | Route          | Purpose                                                        |
| --------------- | -------------- | -------------------------------------------------------------- |
| Dashboard       | `/`            | Quick-action cards                                             |
| Convert         | `/convert`     | Media conversion form (codec, bitrate, scale, hwaccel, ...)    |
| MediaInfo       | `/media-info`  | Probe + per-stream detail table                                |
| ImageCompress   | `/image-compress` | Image compression + EXIF + histograms                       |
| AudioExtract    | `/audio-extract` | Extract audio tracks as any of 27 codecs                     |
| VideoCut        | `/video-cut`   | Player + zoomable timeline + trim                              |
| Remux           | `/remux`       | Container change with stream copy + added streams/chapters     |
| Demux           | `/demux`       | Per-stream extraction with optional per-kind conversion        |
| BatchQueue      | `/batch`       | Queue management (add/remove/cancel-all)                       |
| Workflows       | `/workflows`   | Visual pipeline editor (palette, canvas, inspector, run panel) — gated by the `workflows_page` flag |
| Copilot         | `/copilot`     | Natural-language planning with optional AI providers           |
| Logs            | `/logs`        | Live log viewer with level filter, search, export and detach   |
| History         | `/history`     | Browsable operation history with search, filters and details   |
| Settings        | `/settings`    | Tabbed: General (theme), Advanced (hwaccel, telemetry), AI     |
| About           | `/about`       | App info, credits, "Check for Updates" button                  |

### Hooks

- `useConversion` — orchestrates a conversion from the Convert page.
- `useMediaTask` — shared lifecycle (subscribe to `onConversionProgress` -> run task -> `COMPLETED_PROGRESS` or `showError`). A `useRef` gate discards progress events for stale runs.
- `useErrorHandler` — error handling utilities.
- `useFormErrors` — field-level validation errors.
- `useCapabilities` — fetches encoder capabilities and applies encoder-type / hwaccel filters to the codec pickers.
- `useWorkflows` — single action surface for the Workflows editor: graph edits, validation, library IPC, run start/cancel/rerun, media probing, and progress-event subscription.

## State Management

Zustand stores in `src/renderer/stores/`:

| Store             | Responsibility                                                      |
| ----------------- | ------------------------------------------------------------------- |
| `conversionStore` | Conversion form state                                               |
| `audioExtractStore` | Audio extraction form state                                       |
| `errorStore`      | `currentError` + `errorHistory` (cap 50), `showError`, `showErrorMessage`, clear actions |
| `queueStore`      | Mirrors batch queue jobs from main-process events                   |
| `workflowStore`   | Active workflow definition, graph edits, validation, backend availability, run history and per-node statuses |
| `settingsStore`   | Settings + `localStorage` persistence (`encodex-theme`, etc.)       |
| `logStore`        | Aggregated log entries (cap 2000), filter state, download           |
| `historyStore`    | Operation history entries, query/filter state, selected entry, thumbnail cache |
| `toastStore`      | Toast queue                                                         |
| `updateStore`     | Update lifecycle state (check, available, downloading, downloaded, restart-scheduled, error) |
| `remuxStore`      | Remux plan (target container, added streams, chapters, cover, sync) |
| `demuxStore`      | Demux stream selection and per-kind conversion options          |
| `copilotChats`    | Saved Copilot conversations and plan history                    |
| `aiSettingsStore` / `aiConnectionStore` | AI provider settings and connectivity probe state |
| `profileStore`    | Built-in/custom profile selection and recently used profiles    |
| `termsStore`      | Terms & Conditions acceptance state                             |
| `auditStore`      | Mutating-operation audit entries streamed from main             |

Stores are the single place UI state changes; components subscribe with `useXStore(selector)`.

## Copilot & AI

The Copilot page (`pages/Copilot.tsx`) turns a natural-language goal over files and folders into a reviewable plan. Plans support 13 operations: six queue-backed (`convert`, `remux`, `demux`, `extract_audio`, `compress_image`, `cut`) and seven read-only media-intelligence operations (`analyze`, `transcribe`, `summarize`, `chapters`, `search_transcript`, `translate`, `find_similar`). Planning uses the deterministic offline `rules` engine by default, or one of the `openai`, `anthropic`, `gemini`, or `local` providers. Committing a plan reuses the Batch Queue; read-only results stay in the panel. API keys are sent to the main process, encrypted before storage, and never returned to the renderer — settings expose only `hasKey` and a masked hint.

## Batch Queue

`src/main/queue/job-queue.ts` is a concurrency-capped FIFO processor extending `EventEmitter`:

- `addJob` assigns a `randomUUID`, pushes a `QueueJob` (status `QUEUED`, progress 0), emits `added`, and kicks `processNext()`.
- `processNext()` is the only place jobs are started: it launches new `QUEUED` jobs while fewer than `concurrency` conversions are in flight (tracked by `activeJobs`), so at most `concurrency` (1–4) jobs run in parallel. Each started job flips to `RUNNING`, gets a transcoder from the factory, and has `progress`/`error`/`end` wired; on terminal states the job's slot is released and `processNext()` refills it. Changing the concurrency cap mid-run refills currently queued slots.
- `cancelJob` cancels a job's transcoder and removes it; `cancelAll` cancels every active transcoder, clears the queue, and emits `cancelled`. The queue also supports pause/resume, move-to reordering, option editing for queued jobs, export/import, clear-completed, when-done power actions, and durable persistence to `queue-state.json` (`src/main/queue/persistence.ts`).

The IPC layer (`ipc/queue.ts`) simply forwards queue events to the renderer over `queue-added`, `queue-removed`, `queue-status-change`, `queue-progress`, and `queue-cancelled`, and the `queueStore` mirrors them into React state.

## Workflows Editor

`pages/Workflows.tsx` renders the `/workflows` route inside a `ReactFlowProvider`. `components/workflows/` supplies `WorkflowToolbar` (library, save, run/cancel), `WorkflowNodePalette` (drag source), `WorkflowNodeLibrary` (saved definitions), `WorkflowCanvas` (React Flow canvas with the custom `WorkflowEdge`), the node renderers in `nodes/` (`InputNode`, `OperationNode`, `OutputNode`, plus the shared `WorkflowNodeCard` and `WorkflowNodeStatus`), `WorkflowInspector` (node options and backend), `WorkflowDetailPanel` (selected-node details), the per-node property forms in `fields/` (transcode, extract-audio, cut, remux, demux, compress-image and the shared `WorkflowStreamPicker`), `WorkflowRunPanel` (node timeline, node badges, run console, rerun and runtime input override), and `WorkflowLibraryDrawer`.

The model has eight node kinds — `input`, `transcode`, `extractAudio`, `cut`, `remux`, `demux`, `compressImage`, `output` — of which six are executable. The old "stage" node kind no longer exists: every step between the input and the output is an operation node.

`hooks/useWorkflows.ts` wraps `workflowStore` edits with validation and bridge calls, converts failures into toasts/app errors, and subscribes to `onWorkflowStatus` / `onWorkflowProgress` / `onWorkflowEvent`. Progress for a run that has not been registered locally yet is buffered (bounded per run and per run id) and flushed when `startRun` creates the run record. `probeInput` calls `getMediaInfo` to infer a media kind for dynamic operation filtering, and BMF is disabled when `getBmfStatus()` reports the tools missing.

`stores/workflowStore.ts` holds the active definition, dirty state, validation issues, backend availability, and a bounded run history with a per-node status map; `updateRun()` folds every `WorkflowProgressEvent` into that state. Definitions themselves are persisted in the main process, not in `localStorage`.

## Video Player

The Video Cut page's player is built on `FrameDecoder` (`src/main/player/frame-decoder.ts`), which spawns FFmpeg with two output pipes:

```
FFmpeg: input (with -re realtime and -copyts)
  -> video: -map 0:v:0 -f rawvideo -pix_fmt rgb24 -s {w}x{h} -an -sn -dn -> pipe:1 (stdout)
  -> audio: -map 0:a:0 -f s16le -ac {channels} -ar {sampleRate} -> pipe:3 (extra stdio fd)
  -> frame timestamps parsed from the -vf showinfo log on stderr (pts_time)
```

- Video frames are reassembled from the rawvideo stream (`width x height x 3` bytes) and matched with `pts_time` values parsed from stderr. If timestamps stall, an emergency flush emits frames with a monotonic PTS estimate so playback never permanently blocks.
- Audio is emitted in fixed-size S16LE chunks (~50 ms at the requested sample rate, default 48 kHz / 2 channels).
- `seek()` kills and respawns the decoder at the new timestamp. A shared `generation` counter is bumped on open/seek; frames carrying a stale generation are discarded by the renderer.
- `ipc/player.ts` runs **two** decoders (video + audio) so backpressure on one stream cannot stall the other, caps the decode resolution, and forwards frames/chunks over `player-frame` / `player-audio`.
- The renderer (`components/MediaPlayer.tsx`) blits frames to an HTML Canvas and feeds float-converted PCM to the Web Audio API with clock-based A/V synchronization, seek coalescing, and stall detection.

## Timeline Media

`timeline/timeline-media.ts` powers the zoomable timeline on the Video Cut page:

- **Waveform** — decodes the selected audio stream at 8 kHz and computes min/max amplitude buckets (40/s, up to 24,000 buckets) over a 30 s window. Extraction is split into parallel FFmpeg segments, gaps between segments are interpolated (`fillWaveformGaps`), and all spawns are throttled through a global `MAX_CONCURRENT_FFMPEG` slot pool.
- **Thumbnail montage** — decodes up to 100 thumbnails (160x90) into a single PNG montage (10 columns), then base64-encodes it into one `data:` URL. PNG encoding is done in-process (`crc32`, `pngChunk`, `encodePng`), so no image libraries are needed.

The renderer (`components/VideoTimeline.tsx`) renders waveform + montage as a zoomable, scrubbable strip with keep/dim shading and drag-to-trim handles.

## Image Processing

`src/main/image-*.ts` handle the Image Compress page:

- `image-info.ts` — extracts EXIF via `exifr` and computes RGB + luma histograms by piping the image through FFmpeg into raw pixel data.
- `image-preview.ts` — produces downscaled base64 previews.
- `image-file-info.ts` — reads dimensions and file size.
- `video-preview.ts` — produces a single-frame thumbnail for video files.

Image *compression itself* is just a conversion: the Image Compress page builds a `ConversionOptions` (codec, qscale, scale) and runs it through the same transcoder pipeline used for video/audio, restricted to image codecs.

## Error Handling

The error system (`src/shared/errors.ts`) defines 29 typed codes <!-- drift: error-codes=29 --> — `FILE_NOT_FOUND`, `FFMPEG_NOT_FOUND`, `FFPROBE_NOT_FOUND`, `CONVERSION_FAILED`, `INVALID_FORMAT`, `PROBE_FAILED`, `QUEUE_ERROR`, `PLAYER_ERROR`, `CANCELLED`, `BMF_NOT_AVAILABLE`, `OUTPUT_NOT_SPECIFIED`, `INPUT_NOT_SPECIFIED`, `OUTPUT_EXISTS`, `INVALID_QUEUE_FILE`, `INVALID_WORKFLOW_FILE`, `FILTERS_REQUIRE_RE_ENCODE`, `INVALID_VIDEO_FILTERS`, `STREAM_NOT_FOUND`, `INCOMPATIBLE_CONTAINER`, `AUXILIARY_INPUT_NOT_FOUND`, `PERMISSION_DENIED`, `OPERATION_TIMED_OUT`, `UNSAFE_ARGUMENTS`, `TRANSCRIPTION_UNAVAILABLE`, `TRANSLATION_UNAVAILABLE`, `AI_NOT_CONFIGURED`, `AI_CONNECTOR_FAILED`, `AI_RESPONSE_INVALID`, `UNKNOWN` — each with a default user-facing message.

The flow is always the same:

```mermaid
flowchart TD
    T["throw new Error(...)"] --> F["formatError(err)<br/>shared/errors.ts"]
    F -->|"normalizes to AppError with code / message / detail / timestamp<br/>infers code from message keywords or system errno (ENOENT, EACCES, ...)"| S["errorStore.showError()<br/>stores in currentError + errorHistory (cap 50)"]
    S --> SN["ToastContainer<br/>unified toast viewport, 4s default"]
    S --> BA["ErrorBanner<br/>inline per-page, closable"]
    S --> BO["ErrorBoundary<br/>React crash catch-all,<br/>nested per-page + per-component"]
```

IPC handlers wrap every operation in `try/catch` and rethrow `formatError(err)`, so error codes survive the process boundary and the renderer always receives a typed `AppError`.

## Logging

A timestamped `Logger` (`src/shared/logger.ts`) is used in all processes, and every log line is generated from a shared template constant (`log-constants.ts`) so strings stay consistent and searchable.

The two processes do not share memory, so `src/main/logs/log-hub.ts` is the single meeting point: an in-memory bounded ring (2000 entries) of `{ timestamp, level, text, source, seq }` that every entry passes through.

- The main process publishes its own `console` output into the hub (`patchConsole` in `index.ts`).
- The renderer mirrors its own console output into the hub (`src/renderer/logs/detached.ts`), which also seeds a window's store from the hub history and keeps it up to date.
- Every entry gets a monotonic `seq`, so a consumer can order entries coming from several sources and drop the ones it already applied.
- `src/main/logs/logs-window.ts` manages a detached Logs window that loads the same renderer bundle with a `detached=1` marker and subscribes to the hub; `src/main/ipc/logs.ts` exposes the handlers.

Nothing is written to disk — the log lives in memory only.

The Logs page (`pages/Logs.tsx`) offers a level filter (DEBUG/INFO/WARN/ERROR), a free-text search, a clear button that also empties the shared history, a `.txt` export of the visible entries, a detach button, and an audit panel. Hotkeys: `Ctrl+L` (focus the Logs page), `Ctrl+Shift+D` (detach the window) and `F` (search).

## Observability

Observability is a main-process concern; the renderer never holds a credential.

- `src/main/analytics/posthogMainProvider.ts` is the only module that constructs the PostHog client. It also captures exceptions, exposes AI Observability, and exports application logs to `<POSTHOG_HOST>/i/v1/logs` via an OpenTelemetry OTLP exporter.
- `src/renderer/analytics/posthogRendererProvider.ts` relays over IPC only — the project token never reaches the renderer.
- The former `src/main/monitoring/`, `src/renderer/monitoring/` and `src/shared/monitoring/` trees, the `MONITORING_*` IPC channels and the `userData/monitoring-consent.json` file are gone; there is no Sentry or Aptabase code left in `src/`.
- Feature flags (`workflows_page`, `analytics_group_gate`) are evaluated in the main process and exposed to the renderer through the analytics bridge; the Workflows page only appears when `workflows_page` is on.

## Internationalization & RTL

- i18next is initialized in `renderer/i18n/config.ts` with 56 locales.
- `DirectionProvider` (Emotion cache with `stylis-plugin-rtl`) flips the layout to RTL for Arabic and Hebrew locales (`ar-SA`, `ar-AE`, `ar-JO`, `he-IL`).
- `useLanguageDirection` detects the current locale's direction; the app's direction is derived from it and toggles automatically on language switch.
- `localeMeta.ts` holds locale metadata and flags for the `LanguageMenu`.

## Theming

- `ColorModeContext` provides a system-aware dark/light mode with a manual toggle; the preference persists to `localStorage` under the `encodex-theme` key.
- `theme.ts` defines the MUI light/dark themes; `colors.ts` holds the shared palette.
- Styling uses Emotion (MUI's default engine) with per-component style constants extracted into `renderer/styles/`.

## Key Data Flow Reference

### Conversion (GUI)

```mermaid
flowchart LR
    A["React page"] --> B["Zustand store"] --> C["electronAPI.convertFile"] --> D3["ipcMain.handle(convert-file)"] --> E["factory.createTranscoder(type)"] --> F["ITranscoder.convert()"] --> G["FFmpeg process"] --> H["progress events"] --> I["send(conversion-progress)"] --> J["onConversionProgress"] --> K["useMediaTask"] --> L["ProgressBar"]
```

### Batch queue

```mermaid
flowchart LR
    A["QueueJob card"] --> B["electronAPI.queueAdd"] --> C["JobQueue.addJob"] --> D4["processNext()"] --> E["transcoder.convert()"] --> F["progress / end / error events"] --> G["queue events"] --> H["IPC events"] --> I["queueStore"] --> J["QueueJobCard"]
```

### Workflow run

```mermaid
flowchart LR
    A["Workflows page"] --> B["useWorkflows + workflowStore"] --> C["workflowSave / workflowStart"] --> D["ipc/workflows.ts<br/>WorkflowStore + WorkflowRunner"] --> E["executeWorkflowStep<br/>ITranscoder.convert()"] --> F["WorkflowEventBus<br/>status / progress / event"] --> G["workflow-status / workflow-progress / workflow-event"] --> H["onWorkflow* listeners<br/>updateRun"] --> I["node badges / node timeline / run console"]
```

### Video playback

```mermaid
flowchart LR
    A["VideoCut page"] --> B["playerOpen"] --> C["FrameDecoder.spawnFfmpeg<br/>video pipe:1 + audio pipe:3"] --> D5["frame / audio events"] --> E["send(player-frame / player-audio)"] --> G["onPlayerFrame / onPlayerAudio"] --> H["MediaPlayer<br/>Canvas + Web Audio,<br/>A/V sync"]
```

### Timeline

```mermaid
flowchart LR
    A["VideoCut page"] --> B["extractWaveform + extractThumbnails"] --> C["timeline-media.ts<br/>parallel FFmpeg segments, throttled"] --> D6["WaveformData / ThumbnailStrip"] --> E["VideoTimeline.tsx<br/>zoom / trim / scrub"]
```

### In-app updates

```mermaid
flowchart LR
    A["About page"] --> B["updateStore.checkForUpdates"] --> C["electronAPI.checkForUpdates"] --> D7["updater.ts fetches GitHub Releases API"] --> E7["compares semver versions"] --> F7["send(update-available / update-not-available)"] --> G7["updateStore"] --> H7["UpdateDialog"] --> I7["downloadUpdate -> installer to temp dir"] --> J7["send(update-progress) -> progress bar"] --> K7["send(update-downloaded) -> Install + Restart button"] --> L7["installUpdate -> shell.openPath(installer) + app.quit()"]
```
