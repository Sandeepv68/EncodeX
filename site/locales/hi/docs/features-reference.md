# फ़ीचर्स

<!-- drift: video-codecs=51 audio-codecs=27 pixel-formats=56 builtin-profiles=115 profile-categories=8 shortcuts=71 shortcut-sections=11 locales=56 locale-subtags=36 error-codes=29 copilot-operations=13 video-filter-presets=8 mcp-tools=36 mcp-registrations=37 mcp-gui-tools=6 -->

EncodeX एक क्रॉस-प्लेटफ़ॉर्म मल्टीमीडिया रूपांतरण उपकरण है जो FFmpeg की शक्ति को एक आधुनिक, सहज desktop interface में लाता है। Electron, React, और TypeScript के साथ built, यह आपको formats के बीच media convert करने, audio extract करने, videos cut करने, और images compress करने देता है — सब कुछ एक clean, responsive UI के माध्यम से batch queue, visual workflow editor, hardware acceleration, CLI mode, और full internationalization के साथ।

## 1.0.0-beta.13 में नया

- **Workflows** — Automations feature का नाम बदलकर इसे visual pipeline editor के रूप में दोबारा बनाया गया: आठ node kinds वाला node canvas, standalone pages को mirror करने वाले per-node property forms, per-node progress के साथ run console, और import/export वाली saved-definition library।
- **हर जगह Workflows** — Remux, Demux, Cut, Transcode और Extract Audio अब workflow nodes के रूप में भी उपलब्ध हैं, और nodes अपने pages वाले ही defaults और helpers carry करते हैं।
- **सिर्फ़ PostHog observability** — Sentry और Aptabase backends हटा दिए गए हैं। Error capture, feature flags, AI Observability और application logs सब PostHog से चलते हैं, और Logs page को search, audit panel और OpenTelemetry export मिला है।
- **Dashboard refresh** — dashboard को credit-card *getting started* bubbles और एक rotating welcome greeting मिली है।
- **Shortcut help polish** — in-app shortcuts dialog अब हर section के लिए एक icon दिखाता है।

## 1.0.0-beta.12 में नया

- **वैश्विक आउटपुट फ़ोल्डर** — सेटिंग्स → सामान्य में हर ऑपरेशन के लिए एक साझा डिफ़ॉल्ट फ़ोल्डर चुनें। Windows और Linux पर यह `Videos\EncodeX` से शुरू होता है और macOS पर `Movies/EncodeX` से। सेटिंग सेव करते समय या पहली बार ज़रूरत पड़ने पर यह फ़ोल्डर अपने आप बन जाता है। हर ऑपरेशन के लिए अलग फ़ोल्डर चुनने की सुविधा भी बनी रहती है।
- **एक जैसे सुझाव** — Convert, Audio Extract, Image Compress, Video Cut, Remux, Demux, Batch Queue और MCP ऑपरेशन में आउटपुट पाथ अपने आप भर जाते हैं।

## 1.0.0-beta.10 में नया

- **अपडेटर फ़िक्स** — डाउनलोड से पहले अपडेट कैश डायरेक्टरी अब बनाई जाती है, जिससे Windows पर अपडेट `ENOENT` से विफल नहीं होते।

## 1.0.0-beta.9 में नया

- **PostHog rollout** — privacy-aware product events, pageviews, exceptions और logs अब consent-gated analytics pipeline से चलते हैं।
- **केवल-production portal** — dashboards, insights, cohorts, replays, survey targeting और log alerts production तक filtered हैं और test accounts को exclude करते हैं।

## 1.0.0-beta.8 में नया

- **अपडेटर फ़िक्स** — उपलब्ध अपडेट अब renderer को भेजा जाता है, जिससे **अपडेट जाँचें** "अपडेट जाँच रहा है" पर नहीं अटकता।

## 1.0.0-beta.7 में नया

- **डायलॉग पॉलिश** — मोडल का क्लोज़ बटन अब हेडर के अंत में है, और हेडर/फ़ुटर की विभाजक रेखाएँ थीम के अनुसार हल्का रंग इस्तेमाल करती हैं।

## 1.0.0-beta.6 में नया

- **Copilot refresh** — नए रूप में डिज़ाइन की गई conversation UI, saved chats, local Ollama provider, model discovery और retry handling, साथ ही transcription, summarization, chapters, translation और find-similar ऑपरेशन।
- **MCP 2.x Apps** — React MCP App views जो EncodeX और तीसरे पक्ष के hosts के अंदर render होती हैं, inline Copilot dashboards, एक standalone loopback HTTP transport, और host verification प्रक्रिया।
- **Remux, Demux और Video Filters** — समर्पित lossless workflows और curated filter chains, ऐप, CLI और MCP surfaces में उपलब्ध।
- **Queue और notifications** — समर्पित mux queue, per-tab condense, tabular job details, अलग होने वाली Logs page, और background job परिणामों के लिए opt-in desktop notifications।
- **Security और docs** — pinned actions, blocking audit/IPC/fuzz gates, और canonical URLs के साथ docs, wiki और website की synchronized refresh।

## फ़ीचर overview

### Media conversion

Video/audio formats के बीच convert करें codec selection (software और hardware encoder families में 51 video codecs, 27 audio codecs), bitrate, output resolution (optional aspect-ratio preservation के साथ), pixel format (bit depth द्वारा grouped 56 formats), quality scale (qscale), audio track inclusion, transcoder core selection, और video filters (8 curated presets: crop, framerate, deinterlace, denoise, sharpen, color, grayscale, blur) पर granular controls के साथ। कई files Batch Queue के माध्यम से queue की जा सकती हैं (नीचे देखें)।

### मीडिया रोटेशन और मिरर

वीडियो और इमेज को 90°, 180° या 270° दक्षिणावर्त घुमाएँ और उन्हें क्षैतिज या लंबवत मिरर करें — कन्वर्ट पेज और बैच क्यू दोनों से (transcode और compress-image पैनल, साथ ही per-job options डायलॉग)। रोटेशन FFmpeg का `transpose` फ़िल्टर इस्तेमाल करता है (`transpose=1` / `transpose=2,transpose=2` / `transpose=2`), जो `hflip`/`vflip` के साथ `scale` के बगल में एक ही `-vf` फ़िल्टर चेन में जुड़ता है; मिरर हमेशा री-एनकोड करता है। स्ट्रीम-कॉपी मोड में रोटेशन सिर्फ़ MP4/MOV/MKV आउटपुट के लिए `-metadata:s:v rotate=N` के रूप में बिना लॉस के सेव होता है; बाक़ी कंटेनर और इमेज आउटपुट हमेशा पिक्सल (री-एनकोड) राह अपनाते हैं।

### Conversion profiles

Conversion settings को तुरंत भरने के लिए pre-configured encoding presets apply करें। Profiles एक पूर्ण encoding configuration encapsulate करते हैं — container format, video codec, audio codec, bitrate, CRF/quality, scale, pixel format, और advanced FFmpeg arguments — ताकि आपको हर setting manually configure न करनी पड़े।

- **8 categories में 115 built-in profiles**: Web & Social (YouTube, Instagram, TikTok, Facebook, X), Devices (Apple, Android, gaming consoles), Video codecs, Professional (ProRes, DNxHD/HR, FFV1), Streaming (HLS, DASH), Audio, Images, और Advanced
- **Custom profiles** — अपने खुद के profiles create, edit और delete करें; local storage में saved रहते हैं
- **हाल ही में उपयोग किए गए** — पिछले 5 applied profiles तक quick access
- **Category filtering** — icon badges के साथ category द्वारा profiles browse करें
- **Batch support** — अलग-अलग batch jobs या पूरी queue पर profiles apply करें

Profiles Convert page और Batch Queue दोनों में available हैं। Profile select करने से सभी relevant encoding fields automatically fill हो जाते हैं, जबकि manual overrides की सुविधा बनी रहती है।

### Lossless copy

Re-encoding के बिना video या audio tracks stream-copy करें (`-c copy`)। तेज़ container format changes, remuxing, या quality preservation critical होने पर उपयोगी।

### Hardware acceleration

उपलब्ध encoder families के auto-detection के साथ hardware-accelerated encoding। NVIDIA NVENC, Intel QSV, AMD AMF, VAAPI, Apple VideoToolbox, और Microsoft Media Foundation encoders support करता है। Acceleration toggle किया जा सकता है, mode selector के साथ — `auto` selected hardware encoder family के लिए matching FFmpeg `-hwaccel` flags add करता है, `encode` encoder के अपने acceleration पर निर्भर करता है — और encoder-type filter (`auto` / `hardware` / `software`) जो video codec picker को all, GPU-only, या CPU-only encoders तक narrow करता है। Available encoders runtime पर bundled FFmpeg binary से probe किए जाते हैं और codec pickers binary वास्तव में क्या provide करता है उसके अनुसार filter होते हैं।

### Media information

Media files probe करें और detailed per-stream information inspect करें: codec, profile, level, resolution, display aspect ratio, pixel format, bit depth, color range/space/transfer/primaries, frame rate, bitrate, sample rate, sample format, channel count/layout, duration, start time, frame count, language, और tags। Video, audio, और subtitle streams के साथ काम करता है।

### Image compression

FFmpeg के image codecs का उपयोग करके configurable quality scale और resolution scaling के साथ images compress करें (JPEG, PNG, WebP, BMP, GIF, TIFF, PPM, PGM, PBM)। Live preview, file-size readout, और JPEG/PNG/WebP inputs के लिए RGB और luma histograms के साथ full EXIF metadata panel शामिल है।

### Audio extraction

Video files से audio tracks extract करें। Output AAC, MP3, AC3, FLAC, WAV, Vorbis, Opus, ALAC, या 27 supported audio codecs में से किसी भी format में। Multiple tracks present होने पर source audio stream selectable है।

### Video cutting

Frame-accurate start/end time या duration selection के साथ video segments preview और cut करें। Built-in player शामिल है जो video frames decode करता है (FFmpeg rawvideo pipe से HTML Canvas element तक) और audio (अलग S16LE PCM pipe से float में convert करके Web Audio API को feed) lockstep में, zoomable multi-track timeline के साथ: video thumbnail montage, audio waveform, keep/dim region shading, drag-to-trim handles, और scrubbing playhead।

### Remux और Demux

- **Remux** — re-encode किए बिना stream copy करते हुए container बदलें, वैकल्पिक stream mapping, जोड़े गए subtitles/audio, cover art, chapter import या हटाने, subtitle codec चयन, और audio-sync offsets के साथ।
- **Demux** — हर video/audio/subtitle stream को अलग फ़ाइल में extract करें, प्रति-प्रकार रूपांतरण (video container, audio codec, subtitle format) और re-encoded video के लिए video filters के साथ।

ये दोनों pages — और **Audio extraction** — input select होते ही side-by-side `MediaPlayer` preview panel खोलते हैं। Panel में drag और resize handles, close/show toggle, और header layout reset होते हैं।

### Copilot (AI सहायक)

Copilot पेज (`/copilot`) फ़ाइलों और फ़ोल्डरों पर एक प्राकृतिक-भाषा लक्ष्य से काम की योजना बनाता है। यह 13 operations सपोर्ट करता है: छह queue-backed (`convert`, `remux`, `demux`, `extract_audio`, `compress_image`, `cut`) और सात केवल-पठन media-intelligence operations (`analyze`, `transcribe`, `summarize`, `chapters`, `search_transcript`, `translate`, `find_similar`)। Plans deterministic, offline `rules` engine (डिफ़ॉल्ट) से, या OpenAI, Anthropic, Gemini, या local runtime से बन सकते हैं। Plan commit करने पर Batch Queue उपयोग होती है; API keys main process को भेजी जाती हैं, संग्रहण से पहले encrypt होती हैं, और कभी renderer को वापस नहीं भेजी जातीं।

### Batch queue

Configurable operations (transcode, audio extraction, image compression, remux, demux) के साथ multiple files process करें। Jobs review dialog के माध्यम से added होते हैं जहाँ output names और options queue में enter करने से पहले adjust किए जा सकते हैं।

- **Parallel processing** — 4 jobs concurrently तक run करें (`MAX_QUEUE_CONCURRENCY = 4`); डिफ़ॉल्ट 1 है; concurrency cap runtime पर configurable और persisted है।
- **Queue lifecycle** — पूरी queue start, pause, और resume; cancel all; completed/failed jobs clear; individual jobs remove।
- **Reordering** — queued jobs का drag-and-drop reordering (drop area के साथ), जो job की new position report करने वाले `QUEUE_MOVE_TO` channel द्वारा backed है।
- **Job editing** — किसी भी queued job के start होने से पहले उसके options (और optionally output path) replace करें (`QUEUE_UPDATE_OPTIONS`)।
- **Export / import** — queue को JSON file में save करें और बाद में re-import करें (`QUEUE_EXPORT` / `QUEUE_IMPORT`), dedicated `INVALID_QUEUE_FILE` error code से validated।
- **Persistence** — queue snapshot (jobs + concurrency) user-data directory में `queue-state.json` में durably save होता है और startup पर restore होता है।
- **Status filters** — job list को queued / running / done / failed द्वारा filter करें, plus focusable search field।
- **When-done power actions** — optionally queue drain होने पर machine shut down, sleep, या hibernate करें (platform के अनुसार `shutdown`, `pmset`, या `systemctl`; Windows force-close flag honor करता है)।
- **Live feedback** — real-time per-job progress (percent, time, speed, ETA) IPC पर streamed, per-job error handling, और outstanding work दिखाने वाला nav count badge।

### Workflows

**Workflows** page (`/workflows`) एक visual pipeline editor है। Canvas पर media operations का graph बनाएँ और उसे एक ही job की तरह run करें, per-node progress के साथ। यह पुराने *Automations* feature की जगह आता है, और अब *stage* concept अद्यापि मौजूद नहीं है — एक workflow अब सिर्फ़ nodes और edges का plain graph है।

- **तीन panes वाला editor** — एक node library (collapsible, vertical या horizontal layout), एक React Flow canvas (mini-map, zoom controls, drag-to-connect edges, per-node run-status rings), और **Console** तथा **Inspector** tabs वाला detail dock। साथ में saved-definition library drawer और एक toolbar (new, library, save, save as, duplicate, delete, import, export, select input, settings, run, cancel) भी है।
- **आठ node kinds** — `input`, `transcode`, `extractAudio`, `cut`, `remux`, `demux`, `compressImage`, `output`।
- **Per-node property forms** — हर operation node अपने standalone page (Convert, Audio Extract, Video Cut, Remux, Demux, Image Compress) के controls expose करता है, transcode node पर conversion-profile selector और remux/demux nodes पर source-stream picker (checkbox table, जो raw `-map` field पर fallback करता है) के साथ।
- **Validation** — 14 issue codes empty graphs, missing input/output, duplicate ids, cycles, disconnected nodes, media-kind mismatches, unavailable backends, bad references और missing options को cover करते हैं।
- **Execution** — steps sequentially चलते हैं, हर step पिछले step का output पढ़ता है; conflict policy (overwrite / unique suffix / prompt), temp directory mode (app-data / system-temp), keep-intermediate-files और cancel configurable हैं, और terminal runs history में `workflow` family के साथ record होते हैं।
- **Saved definitions** — definitions `workflows/definitions.json` में (एक `.bak` sibling के साथ) store होती हैं और उन्हें duplicate, delete, import और portable JSON के रूप में export किया जा सकता है। हर payload पर सीमाएँ लागू हैं: 100 workflows, 200 nodes, 500 edges और 4 MiB प्रति file।
- **Feature-flagged** — page PostHog के `workflows_page` flag से gated है; route, nav entry और dashboard cards सब उसी का पालन करते हैं।

### Multiple transcoder cores

- **FFmpeg API** — programmatic progress events के साथ fluent-ffmpeg Node.js bindings
- **FFmpeg CLI** — child process के माध्यम से direct CLI invocation, native bindings की आवश्यकता नहीं
- **BMF Framework** — advanced pipeline scenarios के लिए BMF CLI tools (अलग installation आवश्यक)

### Settings

Theme, hardware acceleration (enable/disable, mode, encoder type), window always-on-top, launch-at-login, batch queue concurrency, when-done power action, MCP सर्वर (enable/disable, port, access token), AI provider/model/key editor, और telemetry opt-out (error reporting + usage analytics, डिफ़ॉल्ट रूप से ON) के लिए dedicated settings page। सामान्य preferences `localStorage` में persist होती हैं और main process के साथ sync होती हैं; MCP settings `mcp-settings.json` में persist होती हैं, और AI keys main process द्वारा encrypt होती हैं।

### MCP सर्वर {#mcp-server}

EncodeX एक [Model Context Protocol](https://modelcontextprotocol.io) सर्वर के रूप में कार्य कर सकता है ताकि AI असिस्टेंट और automation clients इसे सीधे operate कर सकें। दो surfaces उपलब्ध हैं:

- **स्टैंडअलोन stdio सर्वर** — `encodex --mcp` (या `node dist/mcp/index.js`) से launch, stdio पर JSON-RPC बोलता है और protocol messages के लिए stdout reserved रहता है। यह वह mode है जिसे MCP hosts इस्तेमाल करते हैं जो एक server process spawn करते हैं।
- **Embedded HTTP सर्वर** — `http://127.0.0.1:8765/mcp` पर एक opt-in Streamable HTTP endpoint, जो GUI चलते समय **Settings → MCP Server** से enabled होता है। यह उसी tool core और चल रहे ऐप का job queue share करता है।

stdio surface 36 model-visible tools expose करता है (37 registrations, app-only `commit_operation` सहित); embedded HTTP surface 6 GUI-parity tools (`get_queue_state`, `cancel_all_jobs`, `get_timeline`, `extract_preview`, `get_system_info`, `check_for_updates`) जोड़ता है, जिससे कुल 42 model-visible tools (43 registrations) होते हैं। दोनों surfaces 3 resources (`encodex://profiles`, `encodex://capabilities`, `encodex://codecs`) और 4 prompt templates (`convert-video`, `extract-audio`, `compress-image`, `batch-convert`) expose करते हैं। Conversions asynchronous हैं: एक job start करें, फिर progress और results के लिए `get_job` या `list_jobs` poll करें।

Embedded सर्वर सिर्फ़ loopback से binds होता है, `Origin` header validate करता है, optional bearer token support करता है (constant time में compared), और `/mcp` पर केवल `GET`, `POST` और `DELETE` accept करता है। सर्वर stop होने या ऐप quit होने पर सभी sessions force-close हो जाते हैं। MCP settings (enabled, port, token) user-data directory में `mcp-settings.json` में persist होती हैं।

### Keyboard shortcuts

एक central shortcut registry (`src/renderer/constants/shortcuts.ts`) 11 sections (global, convert, media info, image compress, audio extract, video cut, remux, demux, batch queue, logs, dashboard) में 71 shortcuts define करता है। Highlights:

- `Ctrl+/` — shortcuts help dialog open करें
- `Alt+0`…`Alt+9` — सीधे किसी page पर jump करें (`Alt+0` पर Remux)
- `Ctrl+O` / `Ctrl+Shift+S` / `Ctrl+Enter` — input pick / output pick / job start (pages में consistent)
- `Ctrl+Shift+P` / `Ctrl+Shift+C` — active job pause / cancel
- Batch queue: `Ctrl+E` export, `Ctrl+I` import, `1`–`5` status filters, `F` search focus
- Logs: `Ctrl+L` clear, `Ctrl+Shift+D` download
- Video cut player: `Space` play/pause, `M` mute, seek के लिए arrow keys

Chords `event.code` द्वारा match होते हैं, इसलिए वे keyboard layout से independent काम करते हैं। Tooltips अपना hint text same registry से derive करते हैं, और in-app help dialog shortcuts को section-wise group करता है, हर section के साथ एक icon।

### Activity blips & job popover

Conversion, audio extraction, या video cut running होने पर corresponding nav row पर flashing blip दिखाई देता है; Batch Queue row outstanding jobs की live count दिखाती है। Blip पर hover (या keyboard-focus) उस पर anchored popover open करता है job का title, localized status (paused state और parallel-concurrency badge सहित), source-file thumbnail, file name, और live progress bar के साथ — plus batch advance होते समय pending-job thumbnails का pile। Popover soft shadow use करता है और उसका arrow blip की ओर point करता है।

### Close confirmation

Jobs active होने पर window close करना confirmation flow से route होता है: main process renderer से पूछता है (`WINDOW_CLOSE_REQUESTED`), जो close confirm होने से पहले active work list करने वाला dialog दिखाता है (`WINDOW_CONFIRM_CLOSE`)। Boot पर splash screen दिखाई जाती है जब main window load होता है।

### Dashboard

हर tool के लिए quick-action tiles वाला landing page (number keys `1`–`8` सीधे jump करते हैं) और seasonal easter-egg branding (नीचे देखें)। Dashboard में credit-card *getting started* bubbles भी हैं — flat bubble background के साथ तीन बड़े accent-coloured circles — जो नए user को core tools से गुज़राते हैं, और एक rotating welcome greeting जो पाँच random locales से चलकर fading transition के बाद user की भाषा पर settle हो जाता है (हर app run में एक बार)।

### Easter eggs

Festival dates पर Dashboard default app logo को holiday artwork से swap करता है — Christmas, Halloween, New Year, July 4th, Easter, Diwali, और Holi। प्रत्येक festival अपनी date के around 7-day window के लिए active रहता है; Diwali और Holi curated dates (2026–2035) के माध्यम से Hindu lunisolar calendar follow करते हैं अन्य years के लिए astronomical fallback computation के साथ।

### Logs

**Logs** page (`/logs`) main और renderer दोनों processes से console output को IPC पर aggregate करता है। Level filtering (DEBUG/INFO/WARN/ERROR), full-text search, clearing, और filtered entries को `.txt` file के रूप में export करना support करता है। Page को अपनी अलग window में detach किया जा सकता है, जो main window busy रहने पर भी stream करती रहती है, और log stream के साथ हाल की audit entries भी दिखाती है। Hotkeys: `Ctrl+L` clear करता है, `Ctrl+Shift+D` filtered log download करता है, और `F` search field पर focus करता है।

Entries `{ timestamp, level, text, source, seq }` होती हैं और memory के ring में रखी जाती हैं — सबसे हाल की 2000 entries तक; जब तक user export न करे, disk पर कुछ भी नहीं लिखा जाता। Implementation `src/main/logs/log-hub.ts`, `src/main/logs/logs-window.ts` और `src/renderer/logs/detached.ts` में है।

### Error monitoring

PostHog-backed error capture, जिसे Settings में user-controlled consent चलाता है। Uncaught exceptions और unhandled rejections दोनों processes में capture होते हैं, renderer errors `analytics-capture-exception` channel से relay होते हैं, और `Logger.error()` का output भी उसी stream में आ जाता है।

PostHog अब एकमात्र backend है: Sentry और Aptabase backends हटा दिए गए हैं, साथ ही `MONITORING_*` IPC channels, `userData/monitoring-consent.json` file, और `SENTRY_*` / `APTABASE_*` environment variables भी ग़ायब हैं। Exception reporting (`captureException`), AI Observability, feature flags और OpenTelemetry OTLP log export — सब PostHog से चलते हैं।

### Usage analytics

Provider-agnostic, categorical-only usage analytics (PostHog), जो error capture जैसे ही Settings consent switch से चलता है। 138 events, 15 groups में; events में media content, file names, paths या sizes कभी नहीं जाते। Per-group emission gate (`ANALYTICS_GROUPS`) और remote `analytics_group_gate` flag किसी बिना release के noisy groups को चुप कर सकते हैं। AI Observability metadata-only रहता है, जब तक `POSTHOG_AI_CAPTURE_CONTENT=true` explicitly set न हो। कुल दो feature flags हैं: `workflows_page` और `analytics_group_gate`।

### Notifications

Non-blocking feedback के लिए configurable duration वाले Toast notifications (success/info/warning/error), unified toast viewport में render होते हैं।

### Custom window frame

Custom title bar वाली frameless application window जो minimize / maximize-toggle / close controls, draggable region, और always-on-top support provide करती है। Main window load होते समय non-interactive splash screen दिखाई जाती है।

### Dark / Light theme

Manual toggle के साथ system-aware theme detection। Theme preference `localStorage` में persist होती है (`encodex-theme` key)।

### RTL support

Arabic और Hebrew locales (`ar-SA`, `ar-AE`, `ar-JO`, `he-IL`) के लिए right-to-left layout support। Emotion RTL style plugin के माध्यम से language switch पर direction automatically toggle होती है।

### Internationalization

56 locales:

| भाषा        | Locales                                    |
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

### In-app updates

Custom update manager जो GitHub Releases check करता है new versions के लिए, availability की notify करता है, platform-specific installer (`.exe` / `.dmg` / `.AppImage`) in-app real-time progress reporting के साथ download करता है, और user के चुनने पर installer launch करता है या अगले restart पर install schedule करता है। Version comparison semver precedence use करता है, pre-release identifiers सहित; build metadata ignore होता है। जब GitHub `sha256` या `sha512` asset digest publish करता है, download उसके against verify होता है। Updates अपने-आप install नहीं होते। Update flow fully About page में integrated है "Check for Updates" button और global dialog के साथ।

### Error handling

29 typed error codes (`ErrorCode`), user-facing localized messages, सभी transient feedback के लिए unified toast viewport, inline error banners, nested React error boundaries, और in-app error history (cap 50) के साथ structured error system। सभी errors `formatError()` के माध्यम से normalize होते हैं और IPC across propagate होते हैं।

### MCP Apps and local models

- **Interactive views (MCP Apps)**: 11 self-contained `ui://` views (queue, job, media-info, convert, confirm, inspector, plan, lab, error, batch, workflow). Mutating tools return a proposal first; the work only runs after the user approves it.
- **Local model runtime**: the local provider (`src/mcp/local-model-client.ts`, `ENCODEX_LOCAL_MODEL_URL`, `ENCODEX_LOCAL_MODEL_MODEL`), speech-to-text (`src/mcp/stt-engine.ts`, `ENCODEX_WHISPER_BIN`, `ENCODEX_WHISPER_MODEL`) and translation (`src/mcp/translate-engine.ts`) run on-device; without a configured engine they raise typed errors (`TRANSCRIPTION_UNAVAILABLE`, `TRANSLATION_UNAVAILABLE`).
- **Output size estimation**: `src/shared/estimate.ts` estimates the output size before a conversion - an experimental rough upper bound that is always labelled as an estimate.
- **Audit trail**: every mutating operation (conversions, queue edits, plan commits) writes structured entries through `src/shared/audit.ts` and the `audit-entry` IPC channel.


## Supported media formats

### Video codecs (51)

| Group                      | Codecs                                                                                                                                                                                                                                                                                                                                     |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Software (28)**          | H.264 (libx264, libx264rgb), H.265/HEVC (libx265, Kvazaar), VP8 (libvpx), VP9 (libvpx-vp9), AV1 (libaom-av1, SVT-AV1, rav1e), MPEG-4 (libxvid, mpeg4), MPEG-1, MPEG-2, Theora, JPEG 2000 (libopenjpeg), WebP (libwebp, libwebp_anim), ProRes (prores, prores_ks), Huffyuv, FFV1, Ut Video, MJPEG, PNG, TIFF, VC-2, AVS (libxavs, libxavs2) |
| **NVIDIA NVENC (3)**       | H.264 (h264_nvenc), H.265 (hevc_nvenc), AV1 (av1_nvenc)                                                                                                                                                                                                                                                                                    |
| **Intel QSV (5)**          | H.264, H.265, MPEG-2, VP9, AV1                                                                                                                                                                                                                                                                                                             |
| **AMD AMF (3)**            | H.264, H.265, AV1                                                                                                                                                                                                                                                                                                                          |
| **VAAPI (6)**              | H.264, H.265, MJPEG, VP8, VP9, AV1                                                                                                                                                                                                                                                                                                         |
| **Apple VideoToolbox (4)** | H.264, H.265, ProRes, VP9                                                                                                                                                                                                                                                                                                                  |
| **Media Foundation (2)**   | H.264, H.265                                                                                                                                                                                                                                                                                                                               |

### Audio codecs (27)

| Group             | Codecs                                                    |
| ----------------- | --------------------------------------------------------- |
| **AAC / MPEG**    | AAC (native, FDK), MP3 (LAME, libshine), MP2 (libtwolame) |
| **Dolby**         | AC-3, E-AC-3, TrueHD, DTS, MLP                            |
| **Lossless**      | FLAC, ALAC, WavPack                                       |
| **Streaming**     | Vorbis, Opus, Speex, AMR-WB                               |
| **PCM**           | s16le, s24le, f32le, s16be, u8, A-law, Mu-law             |
| **Windows Media** | WMA v1, WMA v2                                            |
| **Other**         | ADPCM IMA (WAV)                                           |

### Pixel formats (56)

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

### Input file extensions

| Category | Extensions                                                                                                                                                                                                    |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Video    | `mp4`, `m4v`, `avi`, `mkv`, `mov`, `qt`, `flv`, `f4v`, `wmv`, `asf`, `webm`, `3gp`, `3g2`, `mpg`, `mpeg`, `mts`, `m2ts`, `ts`, `mxf`, `ogv`, `ogg`, `vob`, `divx`, `dv`, `rm`, `rmvb`, `h264`, `h265`, `hevc` |
| Audio    | `mp3`, `aac`, `wav`, `flac`, `ogg`, `opus`, `m4a`, `wma`, `alac`, `aiff`, `aif`, `au`, `caf`, `pcm`, `mid`, `midi`                                                                                            |
| Image    | `jpg`, `jpeg`, `png`, `webp`, `bmp`, `gif`, `tiff`, `tif`, `svg`, `ico`, `heic`, `heif`, `avif`, `ppm`, `pgm`, `pbm`, `xbm`                                                                                   |
| Subtitle | `srt`, `ass`, `ssa`, `vtt`, `sub`, `idx`, `smi`                                                                                                                                                               |

## Validation utilities

| Function                     | Description                | Accepted Formats                                      |
| ---------------------------- | -------------------------- | ----------------------------------------------------- |
| `isValidTime(value)`         | Validates time strings     | `HH:MM:SS`, `HH:MM:SS.mmm`, seconds as number         |
| `isValidScale(value)`        | Validates resolution/scale | `WxH`, `W:H`, percentage `1%`–`999%`, positive number |
| `isValidBitrate(value)`      | Validates bitrate strings  | e.g. `128k`, `1M`, `2000K`                            |
| `isInRange(value, min, max)` | Checks numeric range       | Any finite number                                     |

## Transcoder constants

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
