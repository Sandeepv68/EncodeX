# प्रोसेस, बिल्ड सिस्टम और स्टार्टअप

<!-- drift:video-codecs=51 audio-codecs=27 pixel-formats=56 log-constants=599 ipc-channels=135 -->

## प्रोसेस मॉडल

### मुख्य प्रोसेस (`src/main/`)

Node.js वातावरण। एप्लिकेशन लाइफ़साइकल और सभी विशेषाधिकार प्राप्त क्षमताओं का मालिक:

- splash और मुख्य `BrowserWindow` बनाता है और IPC हैंडलर रजिस्टर करता है (`index.ts`)।
- CLI एंट्री पॉइंट को होस्ट करता है (`cli/`)।
- FFmpeg/FFprobe बाइनरी पथ को रिज़ॉल्व करता है और एनकोडर क्षमताओं का प्रोब करता है (`capabilities.ts`, `process-utils.ts`)।
- transcoder कोर को लागू करता है (`transcoders/`)।
- कंकरेंसी-कैप्ड बैच क्यू (1-4 समानांतर जॉब) चलाता है (`queue/job-queue.ts`)।
- संस्करणित workflow definitions को atomic writes और backup के साथ persist करता है (`workflows/store.ts`) तथा compiled pipelines को क्रम से execute करता है (`workflows/runner.ts`, `workflows/step-executors.ts`), प्रति-run सीमित temp directories (`workflows/temp-files.ts`), एक output conflict policy और एक typed event bus (`workflows/events.ts`) के साथ। Run के terminal outcome operation history में `workflow` family के साथ दर्ज होते हैं।
- बिल्ट-इन प्लेयर के लिए वीडियो फ़्रेम और ऑडियो PCM डिकोड करता है (`player/frame-decoder.ts`)।
- वेवफ़ॉर्म और थंबनेल मोंटाज निकालता है (`timeline/timeline-media.ts`)।
- EXIF डेटा, हिस्टोग्राम, इमेज आयाम और पूर्वावलोकन पढ़ता है (`image-*.ts`, `video-preview.ts`)।
- Copilot planning pipeline और AI provider connectors (`ai/`), PostHog-आधारित observability backend (`analytics/`), security policy (`security/`) और embedded MCP server (`mcp/`) को होस्ट करता है। अब कोई अलग monitoring सबसिस्टम नहीं है: `src/main/monitoring/`, `src/renderer/monitoring/` और `src/shared/monitoring/` ट्री, `MONITORING_*` IPC चैनल और `userData/monitoring-consent.json` फ़ाइल हटा दी गई हैं।
- साझा in-memory log hub और अलग Logs विंडो (`logs/`) का मालिक है, और renderer के `console` आउटपुट को उसी से जोड़ता है (`index.ts` में `patchConsole`)।

### Preload स्क्रिप्ट (`src/preload/index.ts`)

एक अलग कॉन्टेक्स्ट में चलता है। renderer को एक curated, टाइप किया हुआ API उजागर करने के लिए `contextBridge.exposeInMainWorld('electronAPI', api)` का उपयोग करता है। हर विधि `ipcRenderer.invoke` (request/response) या `ipcRenderer.send` (fire-and-forget) पर एक पतला wrapper है, और हर इवेंट सदस्यता एक क्लीनअप फ़ंक्शन लौटाती है जो उसका listener हटा देती है। Electron या Node का कोई अन्य भाग renderer तक नहीं पहुँचता।

### Renderer प्रोसेस (`src/renderer/`)

ब्राउज़र वातावरण — डेवलपमेंट में Vite द्वारा serve किया जाता है और प्रोडक्शन में `dist/renderer/index.html` से लोड होता है। शुद्ध React — कोई Node APIs नहीं। मुख्य प्रोसेस से केवल `window.electronAPI` (इलेक्ट्रॉन-api.d.ts में टाइप) के माध्यम से इंटरैक्ट करता है।

### साझा लेयर (`src/shared/`)

शुद्ध TypeScript, जिसे तीनों प्रोसेस आयात करती हैं। इसमें IPC चैनल रजिस्ट्री, डोमेन प्रकार, एरर सिस्टम, logger, कॉन्स्टेंट्स, कोडेक सूचियाँ, वैलिडेशन helpers, लॉग संदेश कॉन्स्टेंट, Copilot/AI contracts (`ai/`, `copilot.ts`), video-filter catalog (`video-filters.ts`), remux utilities (`remux-utils.ts`), audit-log contract (`audit.ts`), workflow domain model (node kinds, validation, compilation, limits, schemas), provider-agnostic analytics facade (`analytics/`) और MCP settings/UI contracts शामिल हैं। चूँकि `package.json` अलग पैकेज सीमाओं का उपयोग नहीं करता, यह निर्देशिका प्रत्येक प्रोसेस रूट से सापेक्ष imports के माध्यम से संदर्भित होती है।

## बिल्ड सिस्टम

तीन TypeScript प्रोजेक्ट plus Vite तीन आउटपुट फ़ोल्डर बनाते हैं:

| स्क्रिप्ट                | कंपाइल                      | आउटपुट            |
| ------------------------ | --------------------------- | ----------------- |
| `build:renderer`         | `vite build`                | `dist/renderer/`  |
| `build:main`             | `tsc -p tsconfig.main.json` | `dist/main/`      |
| `build:preload`          | `tsc -p tsconfig.preload.json` | `dist/preload/` |

`npm run build` तीनों को क्रम में चलाता है। मुख्य प्रोसेस preload को `dist/preload/index.js` से और renderer को `dist/renderer/index.html` (प्रोडक्शन) या Vite dev सर्वर (डेवलपमेंट, `--dev` flag या `NODE_ENV=development`) से लोड करता है।

Electron-builder ऐप को Windows (NSIS), macOS (DMG), और Linux (AppImage) के लिए पैकेज करता है, `ffmpeg-static` और `ffprobe-static` को `extraResources` के रूप में बंडल करता है ताकि बाइनरी ऐप के साथ यात्रा करें। CI रिलीज़ वर्कफ़्लो प्रत्येक लक्ष्य प्लेटफ़ॉर्म/आर्किटेक्चर के लिए पहले से बनी बाइनरी को `scripts/fetch-media-binaries.mjs` के माध्यम से डाउनलोड करता है।

### बाइनरी रेज़ोल्यूशन

सभी FFmpeg/FFprobe बाइनरी रेज़ोल्यूशन `src/main/media-binaries.ts` (`getFfmpegPath` / `getFfprobePath`) में केंद्रीकृत है, जिसका उपभोग हर transcoder, फ़्रेम डिकोडर, timeline media, इमेज/वीडियो पूर्वावलोकन और CLI द्वारा किया जाता है। फ़ॉलबैक श्रृंखला:

1. **पैकेज किया गया ऐप**: Electron की `resources` निर्देशिका के अंतर्गत `extraResources` के रूप में बंडल की गई बाइनरी (`resources/ffmpeg-static/...` और `resources/ffprobe-static/...`, बाद वाला प्लेटफ़ॉर्म/आर्किटेक्चर-विशिष्ट subpath का उपयोग करता है)।
2. **अनपैकेज्ड (dev/CLI/tests)**: इंस्टॉल की गई `node_modules/ffmpeg-static` और `node_modules/ffprobe-static` बाइनरी (प्रत्येक पैकेज के `exports` मैप पर `import` कुंजी से रिज़ॉल्व, इसलिए ESM से भी काम करता है)।
3. `PATH` से सिस्टम कमांड (`ffmpeg` / `ffprobe`)।

## स्टार्टअप अनुक्रम

1. `main/index.ts` चलता है। यह `isCliMode()` में `process.argv` की जाँच करता है।
2. **CLI मोड** (स्पष्ट `--cli`, `-h`/`--help`, कोई भी subcommand या alias नाम, या 2+ non-flag पोज़िशनल args): कोई विंडो रजिस्टर नहीं करता। `app.whenReady()` पर `runCli()` कॉल करता है और `SUCCESS` या `ERROR` कोड के साथ बाहर निकलता है।
3. **MCP मोड** (`--mcp`): न विंडो शुरू करता है न CLI; stdin बंद होने तक stdio MCP server चलाता है।
4. **GUI मोड**: `autoplay-policy` स्विच सक्षम करता है, एक नॉन-इंटरैक्टिव splash विंडो बनाता है (तुरंत दिखाई देती है), फिर फ़्रेमलेस मुख्य विंडो (`show: false`)।
5. `registerIpcHandlers(mainWindow)` सभी IPC मॉड्यूल को वायर करता है, जिसमें `registerWorkflowHandlers` (library CRUD, import/export, start/cancel और runner event forwarding) और analytics bridge शामिल हैं; मुख्य विंडो साझा log hub को subscribe करती है, और `patchConsole` `console.*` को बदल देता है ताकि मुख्य प्रोसेस लॉग `log-message` चैनल पर renderer को फ़ॉरवर्ड हों।
6. `ready-to-show` पर मुख्य विंडो दिखाई जाती है, उस समय splash बंद हो जाती है।
7. प्रोडक्शन में renderer `dist/renderer/index.html` से लोड होता है; डेवलपमेंट में DevTools खोलकर `http://localhost:5173` से।

## CLI मोड

`src/main/cli/cli.ts` सबकमांड्स के साथ **commander** का उपयोग करता है। जब `runCli()` निष्पादित होता है:

1. CLI मोड सक्रिय होने के बाद एक legacy shim फ़्लैट उपयोग (`encodex in.mp4 out.mp4` -> `convert`, `encodex --info in.mp4` -> `info`) को संगत सबकमांड पर मैप करता है। (`encodex --info in.mp4` में केवल एक पोज़िशनल argument है, इसलिए `--cli` पास न करने पर यह GUI खोलता है।)
2. प्रत्येक सबकमांड अपने विकल्प plus साझा globals (`--transcoder`, `--theme`, `--verbose`, `--quiet`, `--no-color`, `--json`, `--timeout`) parse करता है।
3. `info`/`capabilities` डिफ़ॉल्ट रूप से मानव-पठनीय तालिकाएँ और `--json` के साथ JSON प्रिंट करते हैं।
4. `convert`/`compress`/`extract-audio`/`remux`/`demux`/`batch` `ConversionOptions` ऑब्जेक्ट बनाते हैं और `transcoder.convert(...)` कॉल करते हैं; remux और demux पहले validated stream plans बनाते हैं, और batch एक in-memory `JobQueue` को `MultiBar` के साथ चलाता है।
5. प्रगति `stdout` पर जाती है (watchdog timeout के साथ), status/success लाइनें `--json`/`--quiet`/`--verbose` रूटिंग का सम्मान करती हैं, और प्रोसेस `mapCliErrorToExitCode` के माध्यम से समाप्त होती है (usage=2, cancelled=3, not-found=4, timeout=5, success=0)।

CLI GUI के समान transcoder pipeline का पुन: उपयोग करता है — बनाए रखने के लिए कोई अलग एनकोडिंग पथ नहीं है।

## Workflow रनटाइम

Workflow निष्पादन renderer में कभी नहीं होता। एडिटर एक versioned `WorkflowDefinition` संपादित करता है; `workflow-save` उसे `WorkflowStore` के माध्यम से `userData/workflows/definitions.json` में persist करता है (atomic writes के साथ `.bak` recovery copy), जबकि `workflow-start` definition और एक वैकल्पिक `WorkflowRuntime` override को process-wide `WorkflowRunner` को सौंपता है।

IPC सतह `src/main/ipc/workflows.ts` में है: नौ invoke चैनल (`workflow-list`, `workflow-get`, `workflow-save`, `workflow-delete`, `workflow-duplicate`, `workflow-import`, `workflow-export`, `workflow-start`, `workflow-cancel`) और तीन push चैनल (`workflow-status`, `workflow-progress`, `workflow-event`)। Workflows पेज PostHog feature flag `workflows_page` के पीछे gated है।

```mermaid
flowchart LR
    A["Workflows पेज<br/>useWorkflows + workflowStore"] -->|"workflowSave / workflowStart"| B["preload electronAPI"]
    B --> C["ipc/workflows.ts<br/>zod-validated handlers"]
    C --> D["WorkflowStore<br/>definitions.json + backup"]
    C --> E["WorkflowRunner.start<br/>parse / compile / BMF check"]
    E --> F["executePlan<br/>क्रमबद्ध WorkflowStep सूची"]
    F --> G["executeWorkflowStep<br/>हर step के लिए transcoder factory"]
    G --> H["progress / end / error events"]
    H --> I["WorkflowEventBus<br/>status / progress / event"]
    I -->|"workflow-status / workflow-progress / workflow-event"| J["useWorkflows.applyRunEvent"]
    J --> K["workflowStore.updateRun<br/>badges / node timeline / run console"]
```

- `parseWorkflowDefinition` किसी भी persistence या execution से पहले साझा limits (node/edge संख्या, string लंबाई, JSON depth और आकार, निषिद्ध keys) लागू करता है; `compileWorkflow` graph को validate करता है, निष्पादन योग्य nodes को topologically क्रमबद्ध करता है, <code>&#123;&#123;nodeId.field&#125;&#125;</code> references हल करता है और हर step के लिए एक अस्थायी output path सौंपता है।
- यदि कोई step वह backend चुनता है तो run की BMF उपलब्धता पहले जाँची जाती है (उपकरण न मिलने पर `BMF_NOT_AVAILABLE`), फिर plan को क्रम से चलाने से पहले `queued` और `running` states emit किए जाते हैं।
- हर step injected factory से `ITranscoder` लेता है, अपने node kind को `ConversionOptions` में बदलता है (`step-executors.ts`) और प्रगति को `aggregateProgress` से भेजता है, ताकि run-level प्रतिशत पूर्ण steps और सक्रिय step के प्रतिशत का योग दर्शाए।
- `conflictPolicy` सेटिंग (`overwrite`, `unique-suffix` या `prompt`) तय करती है कि हल किया गया output path पहले से मौजूद हो तो क्या हो।
- `workflow-cancel` सक्रिय step का cancel callback बुलाता है और मौजूदा तथा शेष सभी nodes को `cancelled` चिह्नित करता है; ऐप का close handler `cancelAllWorkflowRuns()` कॉल करता है ताकि कोई transcoder अनाथ न रहे।
- हर run को एक सीमित temp directory मिलती है (`app-data/workflows/tmp` या system temp क्षेत्र); `keepIntermediateFiles` सेट न होने पर अंतरिम फ़ाइलें `finally` में हटा दी जाती हैं।
- `forwardWorkflowEvents` event bus को तीन `workflow-*` push चैनलों पर प्रतिबिंबित करता है। renderer उन runs के events buffer करता है जो अभी पंजीकृत नहीं हैं, और `startRun` के स्थानीय run रिकॉर्ड बनाने पर उन्हें फ़्लश कर देता है।
- terminal run operation history में `workflow` family के साथ दर्ज होता है।

## लॉग और observability

Observability एक ही जगह रहता है: `src/main/analytics/`।

- `posthogMainProvider.ts` PostHog client बनाने वाला एकमात्र मॉड्यूल है। usage events के अलावा यह exception capture, AI Observability और `<POSTHOG_HOST>/i/v1/logs` पर OpenTelemetry OTLP log export संभालता है।
- `providerFactory.ts` provider चुनता है, `consent.ts` एकमात्र सहमति दस्तावेज़ `userData/analytics-consent.json` persist करता है, `ipcBridge.ts` analytics सतह renderer को देता है, `flags.ts` दो feature flags (`workflows_page`, `analytics_group_gate`) रखता है, `groups.ts` और `groupGate.ts` analytics groups संभालते हैं, और `hardware.ts` / `buildInfo.ts` ग粗粒ाना, बिना PII वाले properties देते हैं।
- `src/renderer/analytics/posthogRendererProvider.ts` केवल IPC के माध्यम से relay करता है — renderer कभी project token नहीं देखता।
- पुरानी `src/main/monitoring/`, `src/renderer/monitoring/` और `src/shared/monitoring/` ट्री, `MONITORING_*` IPC चैनल और `userData/monitoring-consent.json` फ़ाइल अब मौजूद नहीं हैं; `src/` में Sentry या Aptabase का कोई कोड शेष नहीं है।

लॉगिंग analytics से अलग है और स्थानीय रहती है:

- `src/main/logs/log-hub.ts` `{ timestamp, level, text, source, seq }` का एक सीमित in-memory ring (2000 एंट्री) रखता है जिसमें दोनों प्रोसेस publish करते हैं और पढ़ते हैं।
- `src/main/logs/logs-window.ts` अलग Logs विंडो संभालता है; `src/main/ipc/logs.ts` handlers देता है; `src/renderer/logs/detached.ts` hub को renderer side पर mirror करता है।
- डिस्क पर कुछ नहीं लिखा जाता — लॉग केवल मेमोरी में रहता है, और Logs पेज दिखाई देने वाली एंट्री को `.txt` फ़ाइल के रूप में export कर सकता है।

## साझा कोड लेयर

सबसे महत्वपूर्ण आर्किटेक्चरल निर्णय यह है कि सभी क्रॉस-प्रोसेस अनुबंध `src/shared/` में रहते हैं:

- **`types.ts`** — `ConversionOptions`, `MediaInfo`, `MediaStreamInfo`, `QueueJob`, `ConversionProgress`, `PlayerFrame`, `PlayerAudioChunk`, `WaveformData`, `ThumbnailStrip`, `EncoderCapabilities`, `LogEntry`, `FileItem`, `ConversionOperation`, `UpdateInfo`, `UpdateAsset`, `UpdateProgress`, `PendingInstall`, `AuditEntry`।
- **`workflows/`** — versioned definition/plan/event types, zod schemas और bounded-JSON guards, node-kind capabilities, reference resolution, validator, compiler, defaults, तथा renderer bridge typings जो editor और main-process runner दोनों साझा करते हैं।
- **`analytics/`** — provider-agnostic analytics facade (`AnalyticsService`, typed events, sanitization) के साथ साझा feature-flag keys (`workflows_page`, `analytics_group_gate`)।
- **`ipc-channels.ts`** — `IPC` कॉन्स्टेंट ऑब्जेक्ट, प्रत्येक चैनल स्ट्रिंग का अद्वितीय सत्य स्रोत (135 चैनल)। main, preload और renderer सभी इससे import करते हैं, इसलिए चैनल नाम कभी भी प्रोसेस के बीच नहीं बदल सकता।
- **`errors.ts`** — टाइप किया हुआ एरर सिस्टम ([एरर हैंडलिंग](/hi/docs/architecture-renderer#error-handling) देखें)।
- **`constants.ts` / `app-constants.ts`** — संख्यात्मक सीमाएँ और UI लेआउट मान (विंडो आकार, waveform buckets, थंबनेल आयाम, error-history कैप आदि)।
- **`transcoder-constants.ts` / `hwaccel-settings.ts`** — FFmpeg flags, डिफ़ॉल्ट, progress पैटर्न और हार्डवेयर एक्सेलेरेशन सेटिंग्स।
- **`media-options.ts` / `codec-containers.ts` / `codec-classification.ts`** — 51 वीडियो कोडेक, 27 ऑडियो कोडेक, 56 पिक्सेल फ़ॉर्मेट, container-compatibility नियमों और codec-family helpers की curated सूचियाँ।
- **`validation.ts`** — time/scale/bitrate/range वैलिडेशन के लिए शुद्ध फ़ंक्शन, renderer फ़ॉर्म और CLI दोनों द्वारा उपयोग किए जाते हैं।
- **`logger.ts` / `log-constants.ts`** — timestamped logger plus 599 साझा लॉग संदेश templates ताकि लॉग प्रोसेस के बीच सुसंगत रहें।
