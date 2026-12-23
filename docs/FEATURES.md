# ✨ Features

<!-- drift: video-codecs=51 audio-codecs=27 pixel-formats=56 builtin-profiles=115 profile-categories=8 shortcuts=71 shortcut-sections=11 locales=56 locale-subtags=36 error-codes=29 copilot-operations=13 video-filter-presets=8 mcp-tools=36 mcp-registrations=37 mcp-gui-tools=6 -->

EncodeX is a cross-platform multimedia conversion tool that brings the power of FFmpeg to a modern, intuitive desktop interface. Built with Electron, React, and TypeScript, it lets you convert media between formats, remux streams losslessly, demux them into separate files, extract audio, cut videos, and compress images — all through a clean, responsive UI with a batch queue, a visual workflow editor, hardware acceleration, CLI mode, an MCP server for AI assistants, and full internationalization.

## 🆕 New in 1.0.0-beta.13

- **Workflows** — the Automations feature is renamed and rebuilt as a visual pipeline editor: a node canvas with eight node kinds, per-node property forms that mirror the standalone pages, a run console with per-node progress, and a saved-definition library with import/export.
- **Workflows everywhere** — Remux, Demux, Cut, Transcode and Extract Audio now also live as workflow nodes, and the nodes carry the same defaults and helpers as their pages.
- **PostHog-only observability** — the Sentry and Aptabase backends are removed. Error capture, feature flags, AI Observability and application logs all run through PostHog, and the Logs page gained search, an audit panel and an OpenTelemetry export.
- **Dashboard refresh** — the dashboard gets credit-card *getting started* bubbles and a rotating welcome greeting.
- **Shortcut help polish** — the in-app shortcuts dialog now shows a per-section icon.

## 🆕 New in 1.0.0-beta.12

- **Global output folder** — choose a shared default for every operation in Settings → General. It starts in `Videos\EncodeX` on Windows and Linux, or `Movies/EncodeX` on macOS, and is created automatically when saved or first needed. Each operation can still override the folder.
- **Consistent suggestions** — output paths are populated automatically in Convert, Audio Extract, Image Compress, Video Cut, Remux, Demux, Batch Queue, and MCP operations.

## 🆕 New in 1.0.0-beta.10

- **Updater fix** — the update cache directory is now created before downloading, so updates no longer fail with `ENOENT` on Windows.

## 🆕 New in 1.0.0-beta.9

- **PostHog rollout** — privacy-aware product events, pageviews, exception capture and logs now run through the consent-gated analytics pipeline.
- **Production-only analytics portal** — dashboards, insights, cohorts, replays, survey targeting and log alerts are filtered to production and exclude test accounts.

## 🆕 New in 1.0.0-beta.8

- **Updater fix** — an available update is now forwarded to the renderer, so **Check for Updates** no longer gets stuck on "Checking for updates".

## 🆕 New in 1.0.0-beta.7

- **Dialog polish** — the modal close button now sits at the trailing edge of the header, and header/footer dividers use a lighter, theme-aware color.

## 🆕 New in 1.0.0-beta.6

- **Copilot refresh** — redesigned conversation UI, saved chats, local Ollama provider, model discovery and retry handling, plus transcription, summarization, chapters, translation and find-similar operations.
- **MCP 2.x Apps** — React MCP App views that render inside EncodeX and third-party hosts, inline Copilot dashboards, a standalone loopback HTTP transport, and a host verification procedure.
- **Remux, Demux & Video Filters** — dedicated lossless workflows and curated filter chains across the app, CLI and MCP surfaces.
- **Queue & notifications** — a dedicated mux queue, per-tab condense, tabular job details, a detachable Logs page, and opt-in desktop notifications for background job results.
- **Security & docs** — pinned actions, blocking audit/IPC/fuzz gates, and a synchronized docs, wiki and website refresh with canonical URLs.

## 🔄 Feature Overview

### Media Conversion

Convert between video/audio formats with granular controls over codec selection (51 video codecs across software and hardware encoder families, 27 audio codecs), bitrate, output resolution (with optional aspect-ratio preservation), pixel format (56 formats grouped by bit depth), quality scale (qscale), audio track inclusion, transcoder core selection, and video filters (8 curated presets: crop, framerate, deinterlace, denoise, sharpen, color, grayscale, blur). Multiple files can be queued through the Batch Queue (see below).

### Media Rotation & Mirroring

Rotate videos and images by 90°, 180°, or 270° clockwise and mirror them (horizontal/vertical flip) from both the Convert page and the Batch Queue (transcode and compress-image panels, plus the per-job options dialog). Rotation uses FFmpeg's `transpose` filter (`transpose=1` / `transpose=2,transpose=2` / `transpose=2`) combined with `hflip`/`vflip` into a single `-vf` filter chain alongside `scale`; mirrors always re-encode. In stream-copy mode, rotation is stored losslessly as `-metadata:s:v rotate=N` for MP4/MOV/MKV outputs only; other containers and image outputs always take the pixel (re-encode) path.

### Video Filters

Apply curated FFmpeg video filters — **crop**, **frame rate**, **deinterlace**, **denoise**, **sharpen**, **color** (brightness/contrast/saturation/gamma), **grayscale**, and **blur** — plus any free-form custom chain, from the Convert page, the Batch Queue (transcode panel and per-job dialog), the **Remux** page, the **Demux** page, the CLI (`convert --preset` / `--filters`, `remux --filters`, `demux --video-filters`), and the MCP tools (`convert_media` / `batch_convert` / `remux_media` / `demux_media` `presets` / `filters` / `videoFilters`). Presets expose per-parameter inputs with safe defaults and can be mixed with raw `-vf` expressions; the ordered list (scale → rotation/mirror → presets → custom entries) merges into **one** `-vf` argument. Entries are validated up front (length, balanced brackets, matched quotes, no shell metacharacters); invalid entries are either rejected or ignored and logged per backend. On the CLI and MCP surfaces a chain may also use the `preset.value` shorthand — `framerate.60` expands to `fps=60`, and anything that already looks like a full expression (`fps=30`, `eq=brightness=0.1`) passes through untouched.

Filters require **re-encoding**, so each surface states the consequence before you commit:

- **Convert page** — in lossless copy mode the section is disabled with a "turn off lossless copy" affordance; the CLI and MCP reject the combination with `FILTERS_REQUIRE_RE_ENCODE`.
- **Remux page** — a remux is normally a lossless copy, so adding a filter re-encodes the selected streams. A prominent warning says so, and the compatibility panel reports it as `filters_force_reencode`. There is no copy toggle to conflict with, and the chapter/map behaviour is unchanged.
- **Demux page** — the Filters section only appears once the video target container re-encodes. Switching that target back to **Copy** drops the chain and says so (`filtersIgnoredCopy`), because a stream copy has no decoder to filter.
- **Demux CLI** — `--video-filters` without a `--video-container` that re-encodes is a usage error rather than a silent drop, so scripts cannot quietly lose their filters.
- **Demux MCP** — the tool cannot see your intent, so it queues the copy and reports `filtersIgnoredCopy` in `warnings` instead of failing.

### Conversion Profiles

Choose from 115 built-in conversion profiles organized into 8 categories to instantly configure codec, bitrate, quality, resolution, and container settings — no manual tweaking required. Categories include:

- **Web & Social** — optimized presets for YouTube, Instagram, TikTok, Facebook, and X (Twitter)
- **Devices** — Apple (iPhone, iPad, Apple TV), Android, gaming consoles (PlayStation, Xbox, Nintendo Switch)
- **Video Codecs** — codec-specific presets (H.264, H.265/HEVC, VP8, VP9, AV1, ProRes, DNxHD/HR, FFV1, and more)
- **Professional** — broadcast and post-production formats (ProRes 422/4444, DNxHD/HR, FFV1)
- **Streaming** — HLS and DASH adaptive streaming presets
- **Audio** — audio-only presets (MP3, AAC, FLAC, Opus, WAV) with configurable bitrate and sample rate
- **Images** — image conversion presets for JPEG, PNG, WebP, and AVIF with quality controls
- **Advanced** — raw FFmpeg argument presets and custom FFmpeg passthrough for power users

Selecting a profile automatically fills in all relevant conversion fields (codec, bitrate, CRF, scale, pixel format, container). Profiles can be applied on both the Convert page and the Batch Queue.

#### Custom Profiles

Create, edit, and save your own custom conversion profiles. Custom profiles persist to `localStorage` and appear alongside the built-in catalogue. Builtin profiles are immutable — they cannot be edited or deleted.

#### Recently Used

The 5 most recently applied profiles are tracked and shown in a dedicated section for quick access.

#### Extra Arguments

Advanced and professional profiles can include raw FFmpeg `extraArgs` and `inputArgs` that are passed directly to the FFmpeg command line, enabling use cases like ProRes `-profile:v` flags, HLS `-hls_time` parameters, and null-output pipelines.

> **Note:** Conversion profiles are available in the GUI only. The CLI uses explicit flags (`--video-codec`, `--audio-codec`, etc.) for conversion settings.

### Lossless Copy

Stream-copy video or audio tracks without re-encoding (`-c copy`). Useful for fast container format changes, remuxing, or when quality preservation is critical.

### Hardware Acceleration

Hardware-accelerated encoding with auto-detection of available encoder families. Supports NVIDIA NVENC, Intel QSV, AMD AMF, VAAPI, Apple VideoToolbox, and Microsoft Media Foundation encoders. Acceleration can be toggled, with a mode selector — `auto` adds the matching FFmpeg `-hwaccel` flags for the selected hardware encoder family, `encode` relies on the encoder's own acceleration — and an encoder-type filter (`auto` / `hardware` / `software`) that narrows the video codec picker to all, GPU-only, or CPU-only encoders. Available encoders are probed from the bundled FFmpeg binary at runtime and the codec pickers are filtered to what the binary actually provides.

### Media Information

Probe media files and inspect detailed per-stream information: codec, profile, level, resolution, display aspect ratio, pixel format, bit depth, color range/space/transfer/primaries, frame rate, bitrate, sample rate, sample format, channel count/layout, duration, start time, frame count, language, and tags. Works with video, audio, and subtitle streams.

### Image Compression

Compress images (JPEG, PNG, WebP, BMP, GIF, TIFF, PPM, PGM, PBM) with configurable quality scale and resolution scaling using FFmpeg's image codecs. Includes a live preview, a file-size readout, and — for JPEG/PNG/WebP inputs — a full EXIF metadata panel with RGB and luma histograms.

### Audio Extraction

Extract audio tracks from video files. Output as AAC, MP3, AC3, FLAC, WAV, Vorbis, Opus, ALAC, or any of the 27 supported audio codecs. The source audio stream is selectable when multiple tracks are present.

Once an input is selected, the Audio Extraction page opens a side-by-side `MediaPlayer` preview panel with drag and resize handles, a close/show toggle and a header layout reset.

### Video Cutting

Preview and cut video segments with frame-accurate start/end time or duration selection. Includes a built-in player that decodes video frames (via an FFmpeg rawvideo pipe to an HTML Canvas element) and audio (via a separate S16LE PCM pipe converted to float and fed to the Web Audio API) in lockstep, with a zoomable multi-track timeline: video thumbnail montage, audio waveform, keep/dim region shading, drag-to-trim handles, and a scrubbing playhead.

### Copilot (AI Assistant)

The Copilot page (`/copilot`) plans work from a natural-language goal against files and folders. It supports 13 operations: six queue-backed (`convert`, `remux`, `demux`, `extract_audio`, `compress_image`, `cut`) and seven read-only media-intelligence operations (`analyze`, `transcribe`, `summarize`, `chapters`, `search_transcript`, `translate`, `find_similar`). Plans can be produced by the deterministic offline `rules` engine (the default) or by OpenAI, Anthropic, Gemini, or a local runtime. Committing a plan reuses the Batch Queue; API keys are sent to the main process, encrypted before storage, and never returned to the renderer.

### Media Remuxing

Repackage a file's streams into a different container **without re-encoding** — every stream is stream-copied and the operation is fast. Pick a source file, choose a target container (the output extension follows it), and tick the streams to keep; unchecked streams are dropped.

- **Stream composition** — each kept stream becomes an explicit `-map` spec; auxiliary inputs are appended in a fixed order (subtitles → audio → cover art) and mapped by 1-based input index (`1:0`, `2:0`, …).
- **Added subtitles** — attach external `.srt`, `.ass`, or `.vtt` files as extra tracks, each with a target codec (the container's first allowed subtitle codec is the default; a codec the container cannot store raises a warning).
- **Added audio tracks** — attach external `.m4a`, `.aac`, `.mp3`, `.flac`, `.opus`, `.ogg`, or `.wav` files; the source's own audio streams stay mappable, and the added track's codec/channel info is probed for display.
- **Cover art** — attach a `.jpg`, `.jpeg`, or `.png` thumbnail. MKV/WebM store it as an `attached_pic` picture stream; MP4/MOV embed it as a video stream with an `attached_pic` disposition. Containers that cannot store cover art (e.g. AVI) surface a warning.
- **Chapters** — source chapters are copied by default (`-map_chapters 0`); an FFMETADATA chapters file can be imported to replace them. Containers without chapter metadata (e.g. MP4) drop them with a warning.
- **A/V sync and per-track delay** — shift the primary audio against the video, or delay any added track, with a signed seconds offset applied as `-itsoffset` during stream copy (e.g. `-0.5` = 0.5 s earlier). The streams stay copied; only timestamps are adjusted.
- **Live compatibility warnings** — a non-blocking panel reports container/codec mismatches for the current selection (error-level findings block the run, warning-level ones do not).

Available from the GUI (`/remux`), the CLI (`encodex remux`), and the MCP `remux_media` tool, including per-file batch jobs.

Once an input is selected, the Remux page opens a side-by-side `MediaPlayer` preview panel with drag and resize handles, a close/show toggle and a header layout reset.

### Stream Demuxing

Split a file into its individual streams — one output file per selected stream. Each stream kind has its own target, so you can mix lossless copies and re-encodes in a single run.

- **Per-stream selection** — check the streams to extract; each becomes its own file, written in source order. `attached_pic` streams are never treated as video.
- **Per-kind targets** — video, audio, and subtitle each choose `Copy` (lossless, no re-encode) or a conversion target (video container, audio codec, subtitle format). Mixed selections are normal: e.g. copy the video, re-encode the audio to FLAC, convert subtitles to SRT.
- **Bitmap subtitle passthrough** — PGS/DVDSUB streams cannot become plain text without OCR, so they are always extracted as `.mks` stream copies and reported with an explanatory warning.
- **Per-target warnings** — the extraction plan lists every output file with its action (Copy/Convert) plus any codec or format caveats, and the output folder defaults to the source file's folder.

Available from the GUI (`/demux`), the CLI (`encodex demux`), and the MCP `demux_media` tool, including per-file batch jobs.

Once an input is selected, the Demux page opens a side-by-side `MediaPlayer` preview panel with drag and resize handles, a close/show toggle and a header layout reset.

### Batch Queue

Process multiple files with configurable operations (transcode, remux, demux, extract audio, compress image). Jobs are added through a review dialog where output names and options can be adjusted before they enter the queue.

- **Parallel processing** — run up to 4 jobs concurrently (`MAX_QUEUE_CONCURRENCY = 4`); the concurrency cap is configurable at runtime and persisted.
- **Queue lifecycle** — start, pause, and resume the whole queue; cancel all; clear completed/failed jobs; remove individual jobs.
- **Reordering** — drag-and-drop reordering of queued jobs (with a drop area), backed by a `QUEUE_MOVE_TO` channel that reports the job's new position.
- **Job editing** — replace the options (and optionally the output path) of any queued job before it starts (`QUEUE_UPDATE_OPTIONS`).
- **Export / import** — save the queue to a JSON file and re-import it later (`QUEUE_EXPORT` / `QUEUE_IMPORT`), validated with a dedicated `INVALID_QUEUE_FILE` error code.
- **Persistence** — the queue snapshot (jobs + concurrency) is durably saved to `queue-state.json` in the user-data directory and restored on startup.
- **Status filters** — filter the job list by queued / running / done / failed, plus a focusable search field.
- **When-done power actions** — optionally shut down, sleep, or hibernate the machine when the queue drains (`shutdown`, `pmset`, or `systemctl` per platform; Windows honors a force-close flag).
- **Live feedback** — real-time per-job progress (percent, time, speed, ETA) streamed over IPC, per-job error handling, and a nav count badge showing outstanding work.

### Workflows

The **Workflows** page (`/workflows`) is a visual pipeline editor. Build a graph of media operations on a canvas and run it as a single job, with per-node progress. It replaces the former *Automations* feature, and the old *stage* concept is gone — a workflow is now a plain graph of nodes and edges.

- **Three-pane editor** — a node library (collapsible, with a vertical or horizontal layout), a React Flow canvas (mini-map, zoom controls, drag-to-connect edges, per-node run-status rings), and a detail dock with **Console** and **Inspector** tabs. A saved-definition library drawer and a toolbar (new, library, save, save as, duplicate, delete, import, export, select input, settings, run, cancel) sit alongside them.
- **Eight node kinds** — `input`, `transcode`, `extractAudio`, `cut`, `remux`, `demux`, `compressImage`, `output`.
- **Per-node property forms** — every operation node exposes controls that mirror its standalone page (Convert, Audio Extract, Video Cut, Remux, Demux, Image Compress), including a conversion-profile selector on the transcode node and a source-stream picker on remux/demux nodes (a checkbox table that falls back to a raw `-map` field).
- **Validation** — 14 issue codes cover empty graphs, missing input/output, duplicate ids, cycles, disconnected nodes, media-kind mismatches, unavailable backends, bad references and missing options.
- **Execution** — steps run sequentially, each reading the previous output; the conflict policy (overwrite / unique suffix / prompt), the temp directory mode (app data or system temp), *keep intermediate files* and cancel are configurable, and terminal runs are recorded in the history with the family `workflow`.
- **Saved definitions** — definitions are stored in `workflows/definitions.json` (with a `.bak` sibling) and can be duplicated, deleted, imported and exported as portable JSON. Bounded limits apply to every payload: 100 workflows, 200 nodes, 500 edges and 4 MiB per file.
- **Feature-flagged** — the page is gated by the `workflows_page` PostHog flag; the route, the nav entry and the dashboard cards all follow it.

> **Screenshot placeholder:** add a capture of the `/workflows` editor showing the node library, canvas, detail dock and run console to the feature gallery when release screenshots are regenerated.

### Multiple Transcoder Cores

- **FFmpeg API** — fluent-ffmpeg Node.js bindings with programmatic progress events
- **FFmpeg CLI** — direct CLI invocation via child process, no native bindings needed
- **BMF Framework** — BMF CLI tools for advanced pipeline scenarios (requires separate installation)

### Settings

Dedicated settings page with three tabs. **General** covers the theme picker, window always-on-top, launch-at-login, and desktop notifications. **Advanced** covers hardware acceleration (enable/disable, mode, encoder type) and usage data / error reporting. **AI** covers the Copilot AI provider and the embedded MCP server. Preferences persist to `localStorage` and take effect on startup.

### Keyboard Shortcuts

A central shortcut registry (`src/renderer/constants/shortcuts.ts`) defines 71 shortcuts across eleven sections (global, convert, media info, image compress, audio extract, video cut, remux, demux, batch queue, logs, dashboard). Highlights:

- `Ctrl+/` — open the shortcuts help dialog
- `Alt+0`…`Alt+9` — jump directly to a page (including Remux on `Alt+0`)
- `Ctrl+O` / `Ctrl+Shift+S` / `Ctrl+Enter` — pick input / pick output / start the job (consistent across pages)
- `Ctrl+Shift+P` / `Ctrl+Shift+C` — pause / cancel the active job
- Batch queue: `Ctrl+E` export, `Ctrl+I` import, `1`–`5` status filters, `F` focus search
- Logs: `Ctrl+L` clear, `Ctrl+Shift+D` download
- Remux / demux: pick input and start, same chords as the other pages
- Video cut player: `Space` play/pause, `M` mute, arrow keys to seek

Chords are matched by `event.code`, so they work independently of keyboard layout. Tooltips derive their hint text from the same registry, and the in-app help dialog groups the shortcuts by section with a per-section icon.

### Activity Blips & Job Popover

While a conversion, audio extraction, or video cut is running, a flashing blip appears on the corresponding nav row; the Batch Queue row shows a live count of outstanding jobs. Hovering (or keyboard-focusing) a blip opens a popover anchored to it with the job's title, localized status (including paused state and parallel-concurrency badge), source-file thumbnail, file name, and a live progress bar — plus a pile of pending-job thumbnails while a batch advances. The popover uses a soft shadow and its arrow points at the blip.

### Close Confirmation

Closing the window while jobs are active routes through a confirmation flow: the main process asks the renderer (`WINDOW_CLOSE_REQUESTED`), which shows a dialog listing active work before the close is confirmed (`WINDOW_CONFIRM_CLOSE`). A splash screen is shown on boot while the main window loads.

### Dashboard

A landing page with quick-action tiles for every tool (number keys `1`–`8` jump straight to them, `6` = Remux, `7` = Demux) and seasonal easter-egg branding (see below). The dashboard also carries credit-card *getting started* bubbles — a flat bubble background with three large accent-coloured circles — that walk a new user through the core tools, and a rotating welcome greeting that cycles through five random locales with a fading transition before settling on the user's language (played once per app run).

### Easter Eggs

On festival dates the Dashboard swaps the default app logo for holiday artwork — Christmas, Halloween, New Year, July 4th, Easter, Diwali, and Holi. Each festival is active for a 7-day window around its date; Diwali and Holi follow the Hindu lunisolar calendar via curated dates (2026–2035) with an astronomical fallback computation for other years.

### Logs

The **Logs** page (`/logs`) aggregates console output from both the main and renderer processes over IPC. It supports level filtering (DEBUG/INFO/WARN/ERROR), full-text search, clearing, and exporting the filtered entries as a `.txt` file. The page can be detached into its own window, which keeps streaming while the main window is busy, and it shows the most recent audit entries alongside the log stream. Hotkeys: `Ctrl+L` clears, `Ctrl+Shift+D` downloads the filtered log and `F` focuses the search field.

Entries are `{ timestamp, level, text, source, seq }` and are kept in an in-memory ring of the 2000 most recent entries — nothing is written to disk unless the user exports it. The implementation lives in `src/main/logs/log-hub.ts`, `src/main/logs/logs-window.ts` and `src/renderer/logs/detached.ts`.

### Error Monitoring

PostHog-backed error capture with user-controlled consent in Settings. Uncaught exceptions and unhandled rejections are captured in both processes, renderer errors relay over the `analytics-capture-exception` channel, and `Logger.error()` output is bridged into the same stream.

PostHog is the only backend: the Sentry and Aptabase backends are gone, together with the `MONITORING_*` IPC channels, the `userData/monitoring-consent.json` file and the `SENTRY_*` / `APTABASE_*` environment variables. Exception reporting (`captureException`), AI Observability, feature flags and an OpenTelemetry OTLP log export all run through PostHog.

### Usage Analytics

Provider-agnostic, categorical-only usage analytics (PostHog) driven by the same Settings consent switch as error capture. 138 events across 15 groups; events never contain media content, file names, paths, or sizes. A per-group emission gate (`ANALYTICS_GROUPS`) and the remote `analytics_group_gate` flag can silence noisy groups without a release. AI Observability is metadata-only unless `POSTHOG_AI_CAPTURE_CONTENT=true` is explicitly set. Two feature flags exist in total: `workflows_page` and `analytics_group_gate`.

### Notifications

- **In-app toasts** - toast notifications (success/info/warning/error) with configurable duration for non-blocking feedback, rendered through the unified toast viewport.
- **Desktop notifications** - opt-in OS/taskbar notifications (Windows/macOS/Linux) for batch and mux queue job completion/failure and queue-drain summaries when the app is in the background/unfocused. Clicking a notification focuses the app and opens the Batch Queue. Configurable in Settings (`Desktop notifications`, off by default).

### Custom Window Frame

Frameless application window with a custom title bar providing minimize / maximize-toggle / close controls, a draggable region, and always-on-top support. A non-interactive splash screen is shown while the main window loads.

### Dark / Light Theme

System-aware theme detection with manual toggle. Theme preference persists to `localStorage` (`encodex-theme` key).

### RTL Support

Right-to-left layout support for Arabic and Hebrew locales (`ar-SA`, `ar-AE`, `ar-JO`, `he-IL`). Direction toggles automatically on language switch via an Emotion RTL style plugin.

### Internationalization

56 locales:

| Language    | Locales                                    |
| ----------- | ------------------------------------------ |
| English     | `en-US`, `en-GB`, `en-IN`, `en-CA`, `en-AU`, `en-SG`, `en-ZA`, `en-NZ`, `en-IE` |
| Spanish     | `es-ES`, `es-MX`, `es-AR`, `es-CL`         |
| French      | `fr-FR`, `fr-CA`, `fr-BE`                  |
| Hindi       | `hi-IN`                                    |
| German      | `de-DE`, `de-BE`                           |
| Italian     | `it-IT`                                    |
| Dutch       | `nl-NL`, `nl-BE`                           |
| Swedish     | `sv-SE`                                    |
| Norwegian   | `nb-NO`                                    |
| Portuguese  | `pt-BR`, `pt-PT`                           |
| Ukrainian   | `uk-UA`                                    |
| Russian     | `ru-RU`                                    |
| Polish      | `pl-PL`                                    |
| Thai        | `th-TH`                                    |
| Sinhala     | `si-LK`                                    |
| Mongolian   | `mn-MN`                                    |
| Malay       | `ms-MY`, `ms-SG`                           |
| Chinese     | `zh-SG`, `zh-TW`                           |
| Japanese    | `ja-JP`                                    |
| Korean      | `ko-KR`                                    |
| Indonesian  | `id-ID`                                    |
| Filipino    | `fil-PH`, `tl-PH`                          |
| Afrikaans   | `af-ZA`                                    |
| Hebrew      | `he-IL`                                    |
| Arabic      | `ar-SA`, `ar-AE`, `ar-JO`                  |
| Nepali      | `ne-NP`                                    |
| Khmer       | `km-KH`                                    |
| Vietnamese  | `vi-VN`                                    |
| Lao         | `lo-LA`                                    |
| Maori       | `mi-NZ`                                    |
| Icelandic   | `is-IS`                                    |
| Greenlandic | `kl-GL`                                    |
| Irish       | `ga-IE`                                    |
| Finnish     | `fi-FI`                                    |
| Danish      | `da-DK`                                    |

Every locale file carries the exact same key set as `en-US.json` — enforced in CI by `npm run validate:locales` (`scripts/validate-locales.mjs`), which fails on missing *and* stray keys. New UI strings are added to `en-US.json` first and propagated with `npm run sync:locales` (`scripts/sync-locale-keys.mjs`), which fills the missing keys in the other 55 locales with the English value as a translation placeholder and never overwrites an existing translation.

### In-App Updates

Custom update manager that checks GitHub Releases for new versions, notifies the user of availability, downloads the platform-specific installer (`.exe` / `.dmg` / `.AppImage`) in-app with real-time progress reporting, and lets the user install immediately or schedule the install for the next restart. Version comparison follows semver precedence, including pre-release identifiers; build metadata is ignored. When GitHub publishes a SHA-256 or SHA-512 asset digest, the download is verified against it. There is no code signing/notarization, and updates are never installed automatically. On Windows the downloaded installer therefore triggers the SmartScreen warning "Windows protected your PC" with an "Unknown publisher" message, and the user has to click **More info** → **Run anyway**; on macOS the equivalent first-launch block comes from Gatekeeper. Both warnings are expected for an unsigned build and do not mean the download is corrupt. The update flow is fully integrated into the About page with a "Check for Updates" button and a global dialog.

### Error Handling

Structured error system with 29 typed error codes (`ErrorCode`), user-facing localized messages, a unified toast viewport for all transient feedback, inline error banners, nested React error boundaries, and an in-app error history (cap 50). All errors are normalized through `formatError()` and propagated across IPC.

## 🎞️ Supported Media Formats

### Video Codecs (51)

| Group                      | Codecs                                                                                                                                                                                                                                                                                                                                     |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Software (28)**          | H.264 (libx264, libx264rgb), H.265/HEVC (libx265, Kvazaar), VP8 (libvpx), VP9 (libvpx-vp9), AV1 (libaom-av1, SVT-AV1, rav1e), MPEG-4 (libxvid, mpeg4), MPEG-1, MPEG-2, Theora, JPEG 2000 (libopenjpeg), WebP (libwebp, libwebp_anim), ProRes (prores, prores_ks), Huffyuv, FFV1, Ut Video, MJPEG, PNG, TIFF, VC-2, AVS (libxavs, libxavs2) |
| **NVIDIA NVENC (3)**       | H.264 (h264_nvenc), H.265 (hevc_nvenc), AV1 (av1_nvenc)                                                                                                                                                                                                                                                                                    |
| **Intel QSV (5)**          | H.264, H.265, MPEG-2, VP9, AV1                                                                                                                                                                                                                                                                                                             |
| **AMD AMF (3)**            | H.264, H.265, AV1                                                                                                                                                                                                                                                                                                                          |
| **VAAPI (6)**              | H.264, H.265, MJPEG, VP8, VP9, AV1                                                                                                                                                                                                                                                                                                         |
| **Apple VideoToolbox (4)** | H.264, H.265, ProRes, VP9                                                                                                                                                                                                                                                                                                                  |
| **Media Foundation (2)**   | H.264, H.265                                                                                                                                                                                                                                                                                                                               |

### Audio Codecs (27)

| Group             | Codecs                                                    |
| ----------------- | --------------------------------------------------------- |
| **AAC / MPEG**    | AAC (native, FDK), MP3 (LAME, libshine), MP2 (libtwolame) |
| **Dolby**         | AC-3, E-AC-3, TrueHD, DTS, MLP                            |
| **Lossless**      | FLAC, ALAC, WavPack                                       |
| **Streaming**     | Vorbis, Opus, Speex, AMR-WB                               |
| **PCM**           | s16le, s24le, f32le, s16be, u8, A-law, Mu-law             |
| **Windows Media** | WMA v1, WMA v2                                            |
| **Other**         | ADPCM IMA (WAV)                                           |

### Pixel Formats (56)

| Group               | Formats                                                                                |
| ------------------- | -------------------------------------------------------------------------------------- |
| **YUV 8-bit**       | yuv420p, yuv422p, yuv444p, yuv410p, yuv411p, yuv440p, yuvj420p, yuvj422p, yuvj444p     |
| **YUV 10-bit**      | yuv420p10le, yuv422p10le, yuv444p10le                                                  |
| **YUV 12-bit**      | yuv420p12le, yuv422p12le, yuv444p12le                                                  |
| **YUV 16-bit**      | yuv420p16le, yuv444p16le                                                               |
| **YUV Semi-planar** | nv12, nv21, nv16, nv20le                                                               |
| **YUV with Alpha**  | yuva420p, yuva422p, yuva444p, yuva420p10le, yuva444p10le, yuva444p16le                 |
| **RGB Packed**      | rgb24, bgr24, rgb0, bgr0, rgba, bgra, argb, abgr, rgb48le, bgr48le, rgba64le, bgra64le |
| **Planar RGB**      | gbrp, gbrp10le, gbrp12le, gbrp16le, gbrap, gbrap10le, gbrap16le                        |
| **Monochrome**      | gray, gray10le, gray12le, gray16le, grayf32le, ya8, ya16le                             |
| **HDR**             | p010le, p016le, x2rgb10le                                                              |

### Input File Extensions

| Category | Extensions                                                                                                                                                                                                    |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Video    | `mp4`, `m4v`, `avi`, `mkv`, `mov`, `qt`, `flv`, `f4v`, `wmv`, `asf`, `webm`, `3gp`, `3g2`, `mpg`, `mpeg`, `mts`, `m2ts`, `ts`, `mxf`, `ogv`, `ogg`, `vob`, `divx`, `dv`, `rm`, `rmvb`, `h264`, `h265`, `hevc` |
| Audio    | `mp3`, `aac`, `wav`, `flac`, `ogg`, `opus`, `m4a`, `wma`, `alac`, `aiff`, `aif`, `au`, `caf`, `pcm`, `mid`, `midi`                                                                                            |
| Image    | `jpg`, `jpeg`, `png`, `webp`, `bmp`, `gif`, `tiff`, `tif`, `svg`, `ico`, `heic`, `heif`, `avif`, `ppm`, `pgm`, `pbm`, `xbm`                                                                                   |
| Subtitle | `srt`, `ass`, `ssa`, `vtt`, `sub`, `idx`, `smi`                                                                                                                                                               |

## 🔌 MCP Server

EncodeX ships a built-in [Model Context Protocol](https://modelcontextprotocol.io) server so MCP hosts — Claude Desktop, Claude Code, VS Code, Cursor, and custom/headless agents — can drive the same media engine as the GUI and CLI.

- **Standalone (stdio):** `encodex --mcp` / `node dist/mcp/index.js` exposes 36 model-visible tools (37 registrations, including the app-only `commit_operation`).
- **Embedded (Streamable HTTP):** toggled in **Settings → AI** under MCP Server (`http://127.0.0.1:8765/mcp`, loopback-only, optional bearer token); adds 6 GUI-parity tools for **42** model-visible tools (43 registrations).
- **Resources:** `encodex://profiles`, `encodex://capabilities`, `encodex://codecs` (JSON), plus thirteen interactive `ui://` views.
- **Prompts:** `convert-video`, `extract-audio`, `compress-image`, `batch-convert`.
- **Async jobs:** conversion tools return a `jobId` immediately; poll with `get_job` / `list_jobs`, cancel with `cancel_job`. Under MCP Apps hosts the mutating tools first return a confirmation the user approves.

### Interactive views (MCP Apps / SEP-1865)

The server is MCP Apps compliant: it advertises the `io.modelcontextprotocol/ui` extension and serves thirteen self-contained `ui://` views that compatible hosts render in a sandboxed iframe — a **live queue** dashboard, a **per-job** progress card, a **media-info** table, a **conversion form**, a generic **confirmation card**, a media **inspector**, a conversion **plan**, a **size-target lab**, an **error explanation** card, a **batch** dashboard, a **workflow** dry-run/report, a **profile catalogue**, and a machine **capability report**. Mutating operations never run straight from a model call in these hosts: the tool returns a proposal, the view shows it, and the work runs only when the user approves (via the app-only `commit_operation`). Views pass data via `structuredContent` (never HTML interpolation) and can call tools back, including confirm-gated `cancel_job`. Hosts without the extension fall back to the JSON text payload and run immediately. See [`MCP_UI.md`](MCP_UI.md).

Full reference: [`MCP.md`](MCP.md) and [`MCP_UI.md`](MCP_UI.md).

### Local model runtime

Some intelligence tools can run on-device instead of calling a hosted provider:

- **Local provider** - routed through `src/mcp/local-model-client.ts`; point it at a local runtime with `ENCODEX_LOCAL_MODEL_URL` and select the model with `ENCODEX_LOCAL_MODEL_MODEL`.
- **Speech-to-text** - the whisper adapter in `src/mcp/stt-engine.ts`, configured with `ENCODEX_WHISPER_BIN` and `ENCODEX_WHISPER_MODEL`.
- **Translation** - `src/mcp/translate-engine.ts`.

When no engine is configured, the STT and translation adapters raise typed errors (`TRANSCRIPTION_UNAVAILABLE`, `TRANSLATION_UNAVAILABLE`) instead of returning empty results.

### Output size estimation

`src/shared/estimate.ts` provides an output-size estimate before a conversion runs. The figure is an **experimental rough upper bound**, not a guarantee, and is always labelled as an estimate wherever it appears (Copilot plans, the MCP `estimate_conversion` tool).

### Audit trail

Mutating operations (conversions, queue edits, plan commits) emit structured audit entries via `src/shared/audit.ts`. Entries stream to the renderer over the `audit-entry` IPC channel and are stored by the `auditStore`, so a run can be reviewed after the fact. The audit contract is independent of the error-monitoring layer.

## ✔️ Validation Utilities

| Function                     | Description                | Accepted Formats                                      |
| ---------------------------- | -------------------------- | ----------------------------------------------------- |
| `isValidTime(value)`         | Validates time strings     | `HH:MM:SS`, `HH:MM:SS.mmm`, seconds as number         |
| `isValidScale(value)`        | Validates resolution/scale | `WxH`, `W:H`, percentage `1%`–`999%`, positive number |
| `isValidBitrate(value)`      | Validates bitrate strings  | e.g. `128k`, `1M`, `2000K`                            |
| `isInRange(value, min, max)` | Checks numeric range       | Any finite number                                     |

## 🧮 Transcoder Constants

| Constant                                          | Value                                                                                                                                                             |
| ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `TRANSCODER_TYPES`                                | `['FFMPEG', 'FFTOOL', 'BMF']`                                                                                                                                     |
| `TRANSCODER_LABELS`                               | `{ FFMPEG: 'FFmpeg (API)', FFTOOL: 'FFmpeg (CLI)', BMF: 'BMF Framework' }`                                                                                        |
| `FFMPEG_FLAGS`                                    | `-c`, `-vcodec`, `-acodec`, `-b:v`, `-b:a`, `-qscale:v`, `-vf`, `-pix_fmt`, `-color_range`, `-ss`, `-to`, `-t`, `-y`, `-i`, `-an`, `-sn`, `-dn`, `-re`, `-copyts` |
| `FFPROBE_FLAGS`                                   | `-v quiet -print_format json -show_format -show_streams`                                                                                                          |
| `TRANSCODER_COMMANDS`                             | `bmf_ffmpeg`, `bmf_ffprobe`, `ffmpeg`, `ffprobe`                                                                                                                  |
| `TRANSCODER_DEFAULTS.PROGRESS_INTERVAL_MS`        | `500`                                                                                                                                                             |
| `TRANSCODER_DEFAULTS.PLAYER_DEFAULT_WIDTH/HEIGHT` | `640` / `360`                                                                                                                                                     |
| `TRANSCODER_DEFAULTS.PLAYER_FPS_CAP`              | `30`                                                                                                                                                              |
| `TRANSCODER_DEFAULTS.FFPROBE_TIMEOUT_MS`          | `30000`                                                                                                                                                           |
| `CONVERSION_DEFAULTS.VIDEO_CODEC`                 | `libx264`                                                                                                                                                         |
| `CONVERSION_DEFAULTS.AUDIO_CODEC`                 | `aac`                                                                                                                                                             |
| `CONVERSION_DEFAULTS.QSCALE`                      | `23`                                                                                                                                                              |
| `CONVERSION_DEFAULTS.PIXEL_FORMAT`                | `yuv420p`                                                                                                                                                         |
| `CONVERSION_DEFAULTS.SCALE`                       | `1920x1080`                                                                                                                                                       |
| `CONVERSION_DEFAULTS.VIDEO_BITRATE`               | `2000k`                                                                                                                                                           |
| `CONVERSION_DEFAULTS.AUDIO_BITRATE`               | `192k`                                                                                                                                                            |
| `QSCALE_RANGE.MIN/MAX`                            | `1` / `31`                                                                                                                                                        |
