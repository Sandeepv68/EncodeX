# Renderer, state और सबसिस्टम

<!-- drift: audio-codecs=27 copilot-operations=13 locales=56 renderer-pages=15 renderer-stores=25 renderer-components=104 error-codes=29 -->

## Renderer आर्किटेक्चर

### रेंडर ट्री

सभी पंद्रह पेज डायनेमिक `import()` से code-split हैं और प्रति-पेज `ErrorBoundary` के अंतर्गत load होते हैं। पेज का chunk लोड होने तक रूट उसी पेज का लोडिंग स्केलेटन दिखाता है: <!-- drift: renderer-pages=15 -->

| पेज             | Route          | उद्देश्य                                                       |
| --------------- | -------------- | -------------------------------------------------------------- |
| Dashboard       | `/`            | क्विक-एक्शन कार्ड                                              |
| Convert         | `/convert`     | मीडिया रूपांतरण फ़ॉर्म (codec, bitrate, scale, hwaccel, ...)    |
| MediaInfo       | `/media-info`  | प्रोब + प्रति-stream detail table                              |
| ImageCompress   | `/image-compress` | इमेज कंप्रेशन + EXIF + histograms                           |
| AudioExtract    | `/audio-extract` | ऑडियो tracks 27 codecs में से किसी एक के रूप में निकालें      |
| VideoCut        | `/video-cut`   | प्लेयर + zoomable timeline + trim                              |
| Remux           | `/remux`       | stream copy के साथ container बदलना + जोड़े गए streams/chapters     |
| Demux           | `/demux`       | प्रति-stream निष्कर्षण, वैकल्पिक प्रति-प्रकार रूपांतरण के साथ        |
| BatchQueue      | `/batch`       | क्यू प्रबंधन (add/remove/cancel-all)                            |
| Workflows       | `/workflows`   | विज़ुअल pipeline editor (palette, canvas, inspector, run panel) — `workflows_page` flag के पीछे gated |
| Copilot         | `/copilot`     | वैकल्पिक AI providers के साथ प्राकृतिक-भाषा योजना                  |
| Logs            | `/logs`        | level filter, search, export और detach के साथ live log viewer     |
| History         | `/history`     | search, filters और details के साथ browsable operation history    |
| Settings        | `/settings`    | theme, telemetry, MCP server, AI provider, hwaccel             |
| About           | `/about`       | ऐप info, credits, "अपडेट के लिए जाँचें" button                  |

### Hooks

- `useConversion` — Convert page से रूपांतरण orchestrate करता है।
- `useMediaTask` — shared lifecycle (`onConversionProgress` subscribe -> task run -> `COMPLETED_PROGRESS` या `showError`)। एक `useRef` gate stale runs के progress events discard करता है।
- `useErrorHandler` — error handling utilities।
- `useFormErrors` — field-level validation errors।
- `useCapabilities` — encoder capabilities fetch करता है और codec pickers पर encoder-type / hwaccel filters apply करता है।
- `useWorkflows` — Workflows editor का एकमात्र action surface: graph edits, validation, library IPC, run start/cancel/rerun, media probing और progress-event subscription।

## State प्रबंधन

Zustand stores `src/renderer/stores/` में:

| Store             | ज़िम्मेदारी                                                         |
| ----------------- | ------------------------------------------------------------------- |
| `conversionStore` | रूपांतरण form state                                                 |
| `audioExtractStore` | ऑडियो extraction form state                                       |
| `errorStore`      | `currentError` + `errorHistory` (cap 50), `showError`, `showErrorMessage`, clear actions |
| `queueStore`      | main-process events से batch queue jobs mirror करता है               |
| `workflowStore`   | सक्रिय workflow definition, graph edits, validation, backend availability, run history और प्रति-node status |
| `settingsStore`   | सेटिंग्स + `localStorage` persistence (`encodex-theme`, आदि)         |
| `logStore`        | aggregated log entries (cap 2000), filter state, download           |
| `historyStore`    | operation history entries, query/filter state, selected entry, thumbnail cache |
| `toastStore`      | Toast queue                                                         |
| `updateStore`     | Update lifecycle state (check, available, downloading, downloaded, restart-scheduled, error) |
| `remuxStore`      | Remux plan (target container, added streams, chapters, cover, sync) |
| `demuxStore`      | Demux stream selection और प्रति-प्रकार रूपांतरण विकल्प                |
| `copilotChats`    | सहेजी गई Copilot बातचीत और plan इतिहास                              |
| `aiSettingsStore` / `aiConnectionStore` | AI provider सेटिंग्स और connectivity probe state |
| `profileStore`    | Built-in/custom profile चयन और हाल ही में उपयोग किए गए profiles        |
| `termsStore`      | Terms & Conditions स्वीकृति state                                   |
| `auditStore`      | main से stream होने वाली mutating-operation audit entries             |

Stores UI state बदलने का अद्वितीय स्थान हैं; components `useXStore(selector)` से subscribe करते हैं।

## Copilot और AI

Copilot पेज (`pages/Copilot.tsx`) फ़ाइलों और फ़ोल्डरों पर एक प्राकृतिक-भाषा लक्ष्य को समीक्षा योग्य plan में बदलता है। Plans 13 operations सपोर्ट करते हैं: छह queue-backed (`convert`, `remux`, `demux`, `extract_audio`, `compress_image`, `cut`) और सात केवल-पठन media-intelligence operations (`analyze`, `transcribe`, `summarize`, `chapters`, `search_transcript`, `translate`, `find_similar`)। Planning डिफ़ॉल्ट रूप से निर्धारक, offline `rules` engine से होती है, या `openai`, `anthropic`, `gemini`, `local` providers में से किसी एक से। Plan commit करने पर Batch Queue का उपयोग होता है; केवल-पठन परिणाम पैनल में रहते हैं। API keys main process को भेजी जाती हैं, संग्रहण से पहले encrypt होती हैं, और कभी renderer को वापस नहीं भेजी जातीं — सेटिंग्स केवल `hasKey` और masked hint दिखाती हैं।

## बैच क्यू

`src/main/queue/job-queue.ts` एक concurrency-capped FIFO processor है जो `EventEmitter` extend करता है:

- `addJob` एक `randomUUID` assign करता है, एक `QueueJob` push करता है (status `QUEUED`, progress 0), `added` emit करता है, और `processNext()` kick करता है।
- `processNext()` jobs start करने का अद्वितीय स्थान है: यह नए `QUEUED` jobs launch करता है जब तक `concurrency` conversions से कम in flight हैं (`activeJobs` द्वारा track), इसलिए अधिकतम `concurrency` (1–4) jobs parallel चलते हैं। प्रत्येक started job `RUNNING` में flip होता है, factory से transcoder लेता है, और `progress`/`error`/`end` wired होते हैं; terminal states पर job का slot release होता है और `processNext()` उसे refill करता है। Run के दौरान concurrency cap बदलने पर currently queued slots refill होते हैं।
- `cancelJob` एक job का transcoder cancel करता है और उसे remove करता है; `cancelAll` प्रत्येक active transcoder cancel करता है, queue clear करता है, और `cancelled` emit करता है। Queue pause/resume, move-to reordering, queued jobs के लिए option editing, export/import, clear-completed, when-done power actions, और `queue-state.json` में durable persistence भी support करती है (`src/main/queue/persistence.ts`)।

IPC layer (`ipc/queue.ts`) केवल queue events को renderer तक `queue-added`, `queue-removed`, `queue-status-change`, `queue-progress`, और `queue-cancelled` पर forward करती है, और `queueStore` उन्हें React state में mirror करता है।

## 🔀 Workflows एडिटर

`pages/Workflows.tsx` `/workflows` route को एक `ReactFlowProvider` के अंदर render करता है। `components/workflows/` में `WorkflowToolbar` (library, save, run/cancel), `WorkflowNodePalette` (drag source), `WorkflowNodeLibrary` (saved definitions), `WorkflowCanvas` (custom `WorkflowEdge` के साथ React Flow canvas), `nodes/` में node renderers (`InputNode`, `OperationNode`, `OutputNode`, साथ ही साझा `WorkflowNodeCard` और `WorkflowNodeStatus`), `WorkflowInspector` (node options और backend), `WorkflowDetailPanel` (चयनित node का विवरण), `fields/` में प्रति-node property forms (transcode, extract-audio, cut, remux, demux, compress-image और साझा `WorkflowStreamPicker`), `WorkflowRunPanel` (node timeline, node badges, run console, rerun और runtime input override) तथा `WorkflowLibraryDrawer` शामिल हैं।

मॉडल में आठ node kinds हैं — `input`, `transcode`, `extractAudio`, `cut`, `remux`, `demux`, `compressImage`, `output` — जिनमें से छह executable हैं। पुराना "stage" node kind अब मौजूद नहीं है: input और output के बीच का हर चरण एक operation node होता है।

`hooks/useWorkflows.ts` `workflowStore` की edits को validation और bridge calls के साथ wrap करता है, failures को toasts/app errors में बदलता है, और `onWorkflowStatus` / `onWorkflowProgress` / `onWorkflowEvent` पर subscribe करता है। जिस run का local registration अभी नहीं हुआ, उसका progress buffer होता है (प्रति run और प्रति run id सीमित) और `startRun` के run record बनाने पर flush हो जाता है। `probeInput` media kind infer करने के लिए `getMediaInfo` कॉल करता है ताकि operations dynamically filter हों, और `getBmfStatus()` tools की कमी बताता है तो BMF disabled हो जाता है।

`stores/workflowStore.ts` active definition, dirty state, validation issues, backend availability और एक bounded run history रखता है जिसमें प्रति-node status map होता है; `updateRun()` हर `WorkflowProgressEvent` को उस state में fold करता है। Definitions मुख्य प्रोसेस में persist होती हैं, `localStorage` में नहीं।

## वीडियो प्लेयर

Video Cut page का player `FrameDecoder` (`src/main/player/frame-decoder.ts`) पर बना है, जो FFmpeg को दो output pipes के साथ spawn करता है:

```
FFmpeg: input (with -re realtime and -copyts)
  -> video: -map 0:v:0 -f rawvideo -pix_fmt rgb24 -s {w}x{h} -an -sn -dn -> pipe:1 (stdout)
  -> audio: -map 0:a:0 -f s16le -ac {channels} -ar {sampleRate} -> pipe:3 (extra stdio fd)
  -> frame timestamps parsed from the -vf showinfo log on stderr (pts_time)
```

- Video frames rawvideo stream (`width x height x 3` bytes) से reassemble होते हैं और stderr से parsed `pts_time` values के साथ match किए जाते हैं। यदि timestamps stall होते हैं, तो एक emergency flush monotonic PTS estimate के साथ frames emit करता है ताकि playback कभी permanently block न हो।
- Audio fixed-size S16LE chunks (~50 ms requested sample rate पर, default 48 kHz / 2 channels) में emit होता है।
- `seek()` decoder kill करके नए timestamp पर respawn करता है। एक shared `generation` counter open/seek पर bump होता है; stale generation वाले frames renderer द्वारा discard किए जाते हैं।
- `ipc/player.ts` **दो** decoders run करता है (video + audio) ताकि एक stream पर backpressure दूसरे को stall न कर सके, decode resolution cap करता है, और frames/chunks को `player-frame` / `player-audio` पर forward करता है।
- Renderer (`components/MediaPlayer.tsx`) frames HTML Canvas पर blit करता है और float-converted PCM Web Audio API को clock-based A/V synchronization, seek coalescing, और stall detection के साथ feed करता है।

## Timeline media

`timeline/timeline-media.ts` Video Cut page की zoomable timeline को power करता है:

- **Waveform** — selected audio stream 8 kHz पर decode करता है और min/max amplitude buckets compute करता है (40/s, 24,000 buckets तक) 30 s window पर। Extraction parallel FFmpeg segments में split होती है, segments के बीच gaps interpolate किए जाते हैं (`fillWaveformGaps`), और सभी spawns global `MAX_CONCURRENT_FFMPEG` slot pool से throttle होते हैं।
- **Thumbnail montage** — 100 thumbnails (160x90) तक single PNG montage (10 columns) में decode करता है, फिर एक `data:` URL में base64-encode करता है। PNG encoding in-process होती है (`crc32`, `pngChunk`, `encodePng`), इसलिए image libraries की आवश्यकता नहीं।

Renderer (`components/VideoTimeline.tsx`) waveform + montage को zoomable, scrubbable strip के रूप में render करता है keep/dim shading और drag-to-trim handles के साथ।

## इमेज प्रोसेसिंग

`src/main/image-*.ts` modules Image Compress page serve करते हैं:

- `image-info.ts` — `exifr` द्वारा EXIF extract करता है और image को FFmpeg से raw pixel data में pipe करके RGB + luma histograms compute करता है।
- `image-preview.ts` — downscaled base64 previews produce करता है।
- `image-file-info.ts` — dimensions और file size पढ़ता है।
- `video-preview.ts` — video files के लिए single-frame thumbnail produce करता है।

Image *compression स्वयं* बस एक conversion है: Image Compress page एक `ConversionOptions` build करता है (codec, qscale, scale) और इसे video/audio के लिए उपयोग की गई same transcoder pipeline से run करता है, image codecs तक restricted।

## एरर हैंडलिंग

Error system (`src/shared/errors.ts`) 29 typed codes define करता है <!-- drift: error-codes=29 --> — `FILE_NOT_FOUND`, `FFMPEG_NOT_FOUND`, `FFPROBE_NOT_FOUND`, `CONVERSION_FAILED`, `INVALID_FORMAT`, `PROBE_FAILED`, `QUEUE_ERROR`, `PLAYER_ERROR`, `CANCELLED`, `BMF_NOT_AVAILABLE`, `OUTPUT_NOT_SPECIFIED`, `INPUT_NOT_SPECIFIED`, `OUTPUT_EXISTS`, `INVALID_QUEUE_FILE`, `INVALID_WORKFLOW_FILE`, `FILTERS_REQUIRE_RE_ENCODE`, `INVALID_VIDEO_FILTERS`, `STREAM_NOT_FOUND`, `INCOMPATIBLE_CONTAINER`, `AUXILIARY_INPUT_NOT_FOUND`, `PERMISSION_DENIED`, `OPERATION_TIMED_OUT`, `UNSAFE_ARGUMENTS`, `TRANSCRIPTION_UNAVAILABLE`, `TRANSLATION_UNAVAILABLE`, `AI_NOT_CONFIGURED`, `AI_CONNECTOR_FAILED`, `AI_RESPONSE_INVALID`, `UNKNOWN` — प्रत्येक default user-facing message के साथ।

फ़्लो हमेशा same रहता है:

```mermaid
flowchart TD
    T["throw new Error(...)"] --> F["formatError(err)<br/>shared/errors.ts"]
    F -->|"normalizes to AppError with code / message / detail / timestamp<br/>infers code from message keywords or system errno (ENOENT, EACCES, ...)"| S["errorStore.showError()<br/>stores in currentError + errorHistory (cap 50)"]
    S --> SN["ToastContainer<br/>unified toast viewport, 4s default"]
    S --> BA["ErrorBanner<br/>inline per-page, closable"]
    S --> BO["ErrorBoundary<br/>React crash catch-all,<br/>nested per-page + per-component"]
```

IPC handlers प्रत्येक operation को `try/catch` में wrap करते हैं और `formatError(err)` rethrow करते हैं, इसलिए error codes process boundary survive करते हैं और renderer को हमेशा typed `AppError` मिलती है।

## Logging

Timestamped `Logger` (`src/shared/logger.ts`) सभी processes में उपयोग होता है, और हर log line shared template constant (`log-constants.ts`) से generate होती है ताकि strings consistent और searchable रहें।

दोनों processes memory share नहीं करते, इसलिए `src/main/logs/log-hub.ts` एकमात्र मिलन बिंदु है: `{ timestamp, level, text, source, seq }` का एक सीमित आकार का in-memory ring (2000 एंट्री) जिससे हर entry गुज़रती है।

- Main process अपना `console` output hub में publish करता है (`index.ts` में `patchConsole`)।
- Renderer अपना console output भी hub में mirror करता है (`src/renderer/logs/detached.ts`), जो hub के history से window के store को seed करता है और उसे अद्यतन रखता है।
- हर entry को एक monotonic `seq` मिलता है, इसलिए consumer कई स्रोतों से आई entries को क्रमबद्ध कर सकता है और जो पहले लागू कर चुका है उन्हें छोड़ सकता है।
- `src/main/logs/logs-window.ts` एक अलग Logs विंडो प्रबंधित करता है जो `detached=1` मार्कर के साथ वही renderer bundle लोड करती है और hub की subscriber है; `src/main/ipc/logs.ts` handlers उपलब्ध कराता है।

डिस्क पर कुछ भी नहीं लिखा जाता — लॉग केवल मेमोरी में रहता है।

Logs page (`pages/Logs.tsx`) level filter (DEBUG/INFO/WARN/ERROR), free-text search, साझा history खाली करने वाला clear button, दिखाई देने वाली entries का `.txt` export, एक detach button और एक audit panel देता है। Hotkeys: `Ctrl+L` (Logs पेज पर फ़ोकस), `Ctrl+Shift+D` (विंडो अलग करें) और `F` (खोज)।

## Observability

Observability मुख्य प्रोसेस का काम है; renderer कभी कोई credential नहीं रखता।

- `src/main/analytics/posthogMainProvider.ts` PostHog client बनाने वाला एकमात्र मॉड्यूल है। यह exceptions capture भी करता है, AI Observability उपलब्ध कराता है, और OpenTelemetry OTLP exporter के माध्यम से application logs को `<POSTHOG_HOST>/i/v1/logs` पर export करता है।
- `src/renderer/analytics/posthogRendererProvider.ts` केवल IPC के माध्यम से relay करता है — project token कभी renderer तक नहीं पहुँचता।
- पुरानी `src/main/monitoring/`, `src/renderer/monitoring/` और `src/shared/monitoring/` ट्री, `MONITORING_*` IPC चैनल और `userData/monitoring-consent.json` फ़ाइल ग़ायब हैं; `src/` में Sentry या Aptabase का कोई कोड शेष नहीं है।
- Feature flags (`workflows_page`, `analytics_group_gate`) मुख्य प्रोसेस में evaluate होते हैं और analytics bridge के ज़रिए renderer को उपलब्ध कराए जाते हैं; Workflows पेज केवल तब दिखता है जब `workflows_page` चालू हो।

## Internationalization & RTL

- i18next `renderer/i18n/config.ts` में 56 locales के साथ initialize होता है।
- `DirectionProvider` (`stylis-plugin-rtl` के साथ Emotion cache) Arabic और Hebrew locales (`ar-SA`, `ar-AE`, `ar-JO`, `he-IL`) के लिए layout RTL में flip करता है।
- `useLanguageDirection` current locale की direction detect करता है; app की direction इससे derive होती है और language switch पर automatically toggle होती है।
- `localeMeta.ts` `LanguageMenu` के लिए locale metadata और flags hold करता है।

## Theming

- `ColorModeContext` manual toggle के साथ system-aware dark/light mode provide करता है; preference `localStorage` में `encodex-theme` key के under persist होती है।
- `theme.ts` MUI light/dark themes define करता है; `colors.ts` shared palette hold करता है।
- Styling Emotion (MUI का default engine) उपयोग करती है per-component style constants `renderer/styles/` में extract होकर।

## Key data flow reference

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
    A["About page"] --> B["updateStore.checkForUpdates"] --> C["electronAPI.checkForUpdates"] --> D7["updater.ts fetches GitHub Releases API"] --> E7["compares semver precedence incl. pre-release identifiers"] --> F7["send(update-available / update-not-available)"] --> G7["updateStore"] --> H7["UpdateDialog"] --> I7["downloadUpdate -> installer to temp dir, verify GitHub digest when present"] --> J7["send(update-progress) -> percent / transferred / total"] --> K7["send(update-downloaded) -> Install & Restart or Install on Restart"] --> L7["installUpdate -> shell.openPath(installer) + app.quit()"]
```
