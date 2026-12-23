# Renderer, estado y subsistemas

<!-- drift: audio-codecs=27 copilot-operations=13 locales=56 renderer-pages=15 renderer-stores=25 renderer-components=104 error-codes=29 -->

## Arquitectura del renderer

### Árbol de renderizado

Las quince páginas se dividen con una `import()` dinámica y se cargan bajo un `ErrorBoundary` por página. Mientras se carga el fragmento de una página, la ruta muestra el esqueleto de carga de esa misma página: <!-- drift: renderer-pages=15 -->

| Página          | Ruta            | Propósito                                                        |
| --------------- | -------------- | -------------------------------------------------------------- |
| Dashboard       | `/`            | Tarjetas de acciones rápidas                                             |
| Convert         | `/convert`     | Formulario de conversión multimedia (códec, bitrate, escala, hwaccel, ...)    |
| MediaInfo       | `/media-info`  | Sondeo + tabla de detalle por stream                                |
| ImageCompress   | `/image-compress` | Compresión de imágenes + EXIF + histogramas                       |
| AudioExtract    | `/audio-extract` | Extracción de pistas de audio con cualquiera de 27 códecs                     |
| VideoCut        | `/video-cut`   | Reproductor + línea de tiempo ampliable + recorte                              |
| Remux           | `/remux`       | Cambio de contenedor con copia de flujo + flujos/capítulos añadidos     |
| Demux           | `/demux`       | Extracción por flujo con conversión opcional por tipo                    |
| BatchQueue      | `/batch`       | Gestión de la cola (añadir/quitar/cancelar todo)                       |
| Workflows       | `/workflows`   | Editor visual de pipelines (paleta, canvas, inspector, panel de ejecución) — condicionado por el flag `workflows_page` |
| Copilot         | `/copilot`     | Planificación en lenguaje natural con proveedores de IA opcionales      |
| Logs            | `/logs`        | Visor de logs en vivo con filtro por nivel, búsqueda, exportación y ventana separada |
| History         | `/history`     | Historial de operaciones consultable con búsqueda, filtros y detalles   |
| Settings        | `/settings`    | Tema, telemetría, servidor MCP, proveedor de IA, hwaccel                  |
| About           | `/about`       | Información de la app, créditos, botón "Buscar actualizaciones"                  |

### Hooks

- `useConversion` — orquesta una conversión desde la página Convert.
- `useMediaTask` — ciclo de vida compartido (suscribirse a `onConversionProgress` -> ejecutar tarea -> `COMPLETED_PROGRESS` o `showError`). Un gate con `useRef` descarta eventos de progreso de ejecuciones obsoletas.
- `useErrorHandler` — utilidades de manejo de errores.
- `useFormErrors` — errores de validación a nivel de campo.
- `useCapabilities` — obtiene las capacidades de los codificadores y aplica filtros por tipo de codificador / hwaccel a los selectores de códecs.
- `useWorkflows` — única superficie de acciones del editor de workflows: edición del grafo, validación, IPC de la biblioteca, inicio/cancelación/repetición de una ejecución, sondeo de medios y suscripción a los eventos de progreso.

## Gestión de estado

Stores de Zustand en `src/renderer/stores/`:

| Store             | Responsabilidad                                                      |
| ----------------- | ------------------------------------------------------------------- |
| `conversionStore` | Estado del formulario de conversión                                               |
| `audioExtractStore` | Estado del formulario de extracción de audio                                       |
| `errorStore`      | `currentError` + `errorHistory` (tope 50), `showError`, `showErrorMessage`, acciones de limpieza |
| `queueStore`      | Refleja los trabajos de la cola por lotes a partir de eventos del proceso principal                   |
| `workflowStore`   | Definición de workflow activa, edición del grafo, validación, disponibilidad de backend, historial de ejecuciones y estado por nodo |
| `settingsStore`   | Ajustes + persistencia en `localStorage` (`encodex-theme`, etc.)       |
| `logStore`        | Entradas de log agregadas (tope 2000), estado del filtro, descarga           |
| `historyStore`    | Entradas del historial de operaciones, estado de búsqueda/filtro, entrada seleccionada, caché de miniaturas |
| `toastStore`      | Cola de toasts                                                         |
| `updateStore`     | Estado del ciclo de vida de actualizaciones (check, available, downloading, downloaded, restart-scheduled, error) |
| `remuxStore`      | Plan de remux (contenedor destino, flujos añadidos, capítulos, carátula, sincronización) |
| `demuxStore`      | Selección de flujos de demux y opciones de conversión por tipo          |
| `copilotChats`    | Conversaciones guardadas de Copilot e historial de planes                    |
| `aiSettingsStore` / `aiConnectionStore` | Ajustes del proveedor de IA y estado de la prueba de conectividad |
| `profileStore`    | Selección de perfiles integrados/personalizados y perfiles usados recientemente    |
| `termsStore`      | Estado de aceptación de Términos y condiciones                             |
| `auditStore`      | Entradas de auditoría de operaciones mutadoras emitidas desde main        |

Los stores son el único lugar donde cambia el estado de la UI; los componentes se suscriben con `useXStore(selector)`.

## Copilot e IA

La página Copilot (`pages/Copilot.tsx`) convierte un objetivo en lenguaje natural sobre archivos y carpetas en un plan revisable. Los planes admiten 13 operaciones: seis respaldadas por la cola (`convert`, `remux`, `demux`, `extract_audio`, `compress_image`, `cut`) y siete operaciones de inteligencia multimedia de solo lectura (`analyze`, `transcribe`, `summarize`, `chapters`, `search_transcript`, `translate`, `find_similar`). La planificación usa por defecto el motor determinista `rules` sin conexión, o uno de los proveedores `openai`, `anthropic`, `gemini` o `local`. Al confirmar un plan se reutiliza la cola por lotes; los resultados de solo lectura se quedan en el panel. Las claves de API se envían al proceso principal, se cifran antes de almacenarse y nunca se devuelven al renderer: los ajustes solo exponen si existe una clave y una pista enmascarada.

## Cola por lotes

`src/main/queue/job-queue.ts` es un procesador FIFO con concurrencia limitada que extiende `EventEmitter`:

- `addJob` asigna un `randomUUID`, añade un `QueueJob` (estado `QUEUED`, progreso 0), emite `added` y arranca `processNext()`.
- `processNext()` es el único lugar donde se inician trabajos: lanza nuevos trabajos `QUEUED` mientras haya menos de `concurrency` conversiones en vuelo (rastreadas por `activeJobs`), de modo que como máximo `concurrency` (1–4) trabajos corren en paralelo. Cada trabajo iniciado pasa a `RUNNING`, recibe un transcoder de la fábrica y conecta `progress`/`error`/`end`; al llegar a estados terminales se libera su hueco y `processNext()` lo rellena. Cambiar el tope de concurrencia en plena ejecución rellena los huecos en cola actuales.
- `cancelJob` cancela el transcoder de un trabajo y lo elimina; `cancelAll` cancela todos los transcoders activos, vacía la cola y emite `cancelled`. La cola además soporta pausa/reanudación, reordenamiento move-to, edición de opciones para trabajos en cola, exportar/importar, limpiar completados, acciones de energía al terminar y persistencia duradera en `queue-state.json` (`src/main/queue/persistence.ts`).

La capa IPC (`ipc/queue.ts`) simplemente reenvía los eventos de la cola al renderer a través de `queue-added`, `queue-removed`, `queue-status-change`, `queue-progress` y `queue-cancelled`, y el `queueStore` los refleja en estado de React.

## 🔀 Editor de workflows

`pages/Workflows.tsx` renderiza la ruta `/workflows` dentro de un `ReactFlowProvider`. `components/workflows/` aporta `WorkflowToolbar` (biblioteca, guardar, ejecutar/cancelar), `WorkflowNodePalette` (origen de arrastre), `WorkflowNodeLibrary` (definiciones guardadas), `WorkflowCanvas` (canvas de React Flow con la `WorkflowEdge` propia), los renderizadores de nodo en `nodes/` (`InputNode`, `OperationNode`, `OutputNode`, más los comunes `WorkflowNodeCard` y `WorkflowNodeStatus`), `WorkflowInspector` (opciones del nodo y backend), `WorkflowDetailPanel` (detalles del nodo seleccionado), los formularios de propiedades por nodo en `fields/` (transcode, extracción de audio, corte, remux, demux, compresión de imagen y el `WorkflowStreamPicker` común), `WorkflowRunPanel` (línea de tiempo de nodos, distintivos de nodo, consola de la ejecución, repetir y override de la entrada en tiempo de ejecución) y `WorkflowLibraryDrawer`.

El modelo tiene ocho tipos de nodo — `input`, `transcode`, `extractAudio`, `cut`, `remux`, `demux`, `compressImage`, `output` — de los cuales seis son ejecutables. El antiguo tipo de nodo "stage" ya no existe: cada paso entre la entrada y la salida es un nodo de operación.

`hooks/useWorkflows.ts` envuelve las ediciones de `workflowStore` con validación y llamadas al bridge, convierte los fallos en toasts/errores de app y se suscribe a `onWorkflowStatus` / `onWorkflowProgress` / `onWorkflowEvent`. El progreso de una ejecución que aún no se ha registrado localmente se almacena en búfer (acotado por ejecución y por id de ejecución) y se libera cuando `startRun` crea el registro local. `probeInput` llama a `getMediaInfo` para deducir el tipo de medio y filtrar dinámicamente las operaciones, y BMF se desactiva cuando `getBmfStatus()` indica que faltan las herramientas.

`stores/workflowStore.ts` mantiene la definición activa, el estado sucio, los problemas de validación, la disponibilidad de backends y un historial acotado de ejecuciones con un mapa de estado por nodo; `updateRun()` incorporate cada `WorkflowProgressEvent` en ese estado. Las definiciones se persisten en el proceso principal, no en `localStorage`.

## Reproductor de vídeo

El reproductor de la página Video Cut está construido sobre `FrameDecoder` (`src/main/player/frame-decoder.ts`), que lanza FFmpeg con dos pipes de salida:

```
FFmpeg: input (with -re realtime and -copyts)
  -> video: -map 0:v:0 -f rawvideo -pix_fmt rgb24 -s {w}x{h} -an -sn -dn -> pipe:1 (stdout)
  -> audio: -map 0:a:0 -f s16le -ac {channels} -ar {sampleRate} -> pipe:3 (extra stdio fd)
  -> frame timestamps parsed from the -vf showinfo log on stderr (pts_time)
```

- Los fotogramas de vídeo se reensamblan desde el stream rawvideo (`width x height x 3` bytes) y se emparejan con valores `pts_time` parseados de stderr. Si las marcas de tiempo se detienen, un flush de emergencia emite fotogramas con una estimación monotónica de PTS para que la reproducción nunca se bloquee permanentemente.
- El audio se emite en chunks S16LE de tamaño fijo (~50 ms a la tasa de muestreo solicitada, por defecto 48 kHz / 2 canales).
- `seek()` mata y relanza el decodificador en la nueva marca de tiempo. Un contador `generation` compartido aumenta en cada open/seek; los fotogramas con generación obsoleta son descartados por el renderer.
- `ipc/player.ts` ejecuta **dos** decodificadores (vídeo + audio) para que la contrapresión en un stream no pueda bloquear al otro, limita la resolución de decodificación y reenvía frames/chunks por `player-frame` / `player-audio`.
- El renderer (`components/MediaPlayer.tsx`) vuelca los fotogramas en un Canvas HTML e inyecta el PCM convertido a float en la Web Audio API con sincronización A/V basada en reloj, coalescencia de seeks y detección de paradas.

## Medios de la línea de tiempo

`timeline/timeline-media.ts` alimenta la línea de tiempo ampliable de la página Video Cut:

- **Forma de onda** — decodifica el stream de audio seleccionado a 8 kHz y calcula buckets min/max de amplitud (40/s, hasta 24,000 buckets) sobre una ventana de 30 s. La extracción se divide en segmentos FFmpeg en paralelo, los huecos entre segmentos se interpolan (`fillWaveformGaps`) y todos los procesos lanzados pasan por un pool global de slots `MAX_CONCURRENT_FFMPEG`.
- **Montaje de miniaturas** — decodifica hasta 100 miniaturas (160x90) en un único montaje PNG (10 columnas) y luego lo codifica en base64 como una sola URL `data:`. La codificación PNG se hace en proceso (`crc32`, `pngChunk`, `encodePng`), sin necesidad de librerías de imagen.

El renderer (`components/VideoTimeline.tsx`) dibuja forma de onda + montaje como una tira ampliable y navegable con sombreado keep/dim y tiradores de arrastre para recortar.

## Procesamiento de imágenes

Los archivos `src/main/image-*.ts` atienden la página Image Compress:

- `image-info.ts` — extrae EXIF mediante `exifr` y calcula histogramas RGB + luma pasando la imagen por FFmpeg hacia datos crudos de píxeles.
- `image-preview.ts` — produce vistas previas base64 reducidas.
- `image-file-info.ts` — lee dimensiones y tamaño de archivo.
- `video-preview.ts` — produce una miniatura de un solo fotograma para archivos de vídeo.

La *compresión de imágenes en sí* es solo una conversión: la página Image Compress construye unas `ConversionOptions` (códec, qscale, escala) y las ejecuta por el mismo pipeline de transcoders usado para vídeo/audio, restringido a códecs de imagen.

## Manejo de errores

El sistema de errores (`src/shared/errors.ts`) define 29 códigos tipados <!-- drift: error-codes=29 --> — `FILE_NOT_FOUND`, `FFMPEG_NOT_FOUND`, `FFPROBE_NOT_FOUND`, `CONVERSION_FAILED`, `INVALID_FORMAT`, `PROBE_FAILED`, `QUEUE_ERROR`, `PLAYER_ERROR`, `CANCELLED`, `BMF_NOT_AVAILABLE`, `OUTPUT_NOT_SPECIFIED`, `INPUT_NOT_SPECIFIED`, `OUTPUT_EXISTS`, `INVALID_QUEUE_FILE`, `INVALID_WORKFLOW_FILE`, `FILTERS_REQUIRE_RE_ENCODE`, `INVALID_VIDEO_FILTERS`, `STREAM_NOT_FOUND`, `INCOMPATIBLE_CONTAINER`, `AUXILIARY_INPUT_NOT_FOUND`, `PERMISSION_DENIED`, `OPERATION_TIMED_OUT`, `UNSAFE_ARGUMENTS`, `TRANSCRIPTION_UNAVAILABLE`, `TRANSLATION_UNAVAILABLE`, `AI_NOT_CONFIGURED`, `AI_CONNECTOR_FAILED`, `AI_RESPONSE_INVALID`, `UNKNOWN` — cada uno con un mensaje predeterminado orientado al usuario.

El flujo es siempre el mismo:

```mermaid
flowchart TD
    T["throw new Error(...)"] --> F["formatError(err)<br/>shared/errors.ts"]
    F -->|"normalizes to AppError with code / message / detail / timestamp<br/>infers code from message keywords or system errno (ENOENT, EACCES, ...)"| S["errorStore.showError()<br/>stores in currentError + errorHistory (cap 50)"]
    S --> SN["ToastContainer<br/>unified toast viewport, 4s default"]
    S --> BA["ErrorBanner<br/>inline per-page, closable"]
    S --> BO["ErrorBoundary<br/>React crash catch-all,<br/>nested per-page + per-component"]
```

Los manejadores IPC envuelven cada operación en `try/catch` y relanzan `formatError(err)`, así los códigos de error sobreviven al límite entre procesos y el renderer siempre recibe un `AppError` tipado.

## Logging

Un `Logger` con marcas de tiempo (`src/shared/logger.ts`) se usa en todos los procesos, y cada línea de log se genera a partir de una constante de plantilla compartida (`log-constants.ts`) para que los textos sean consistentes y buscables.

Los dos procesos no comparten memoria, así que `src/main/logs/log-hub.ts` es el único punto de encuentro: un anillo en memoria acotado (2000 entradas) de `{ timestamp, level, text, source, seq }` por el que pasa cada entrada.

- El proceso principal publica su propia salida de `console` en el hub (`patchConsole` en `index.ts`).
- El renderer refleja su propia salida de consola en el hub (`src/renderer/logs/detached.ts`), que además siembra el store de una ventana con el historial del hub y lo mantiene al día.
- Cada entrada recibe un `seq` monótono, de modo que un consumidor puede ordenar entradas de varias fuentes y descartar las que ya aplicó.
- `src/main/logs/logs-window.ts` gestiona una ventana de Logs separada que carga el mismo bundle del renderer con el marcador `detached=1` y se suscribe al hub; `src/main/ipc/logs.ts` expone los manejadores.

No se escribe nada en disco: el log solo existe en memoria.

La página Logs (`pages/Logs.tsx`) ofrece filtrado por nivel (DEBUG/INFO/WARN/ERROR), búsqueda de texto libre, un botón de limpieza que además vacía el historial compartido, una exportación `.txt` de las entradas visibles, un botón para separar la ventana y un panel de auditoría. Atajos: `Ctrl+L` (enfocar la página Logs), `Ctrl+Shift+D` (separar la ventana) y `F` (buscar).

## Observabilidad

La observabilidad es cosa del proceso principal; el renderer nunca guarda una credencial.

- `src/main/analytics/posthogMainProvider.ts` es el único módulo que construye el cliente de PostHog. También captura excepciones, expone AI Observability y exporta los logs de la aplicación a `<POSTHOG_HOST>/i/v1/logs` mediante un exportador OTLP de OpenTelemetry.
- `src/renderer/analytics/posthogRendererProvider.ts` solo retransmite por IPC: el token del proyecto nunca llega al renderer.
- Los antiguos árboles `src/main/monitoring/`, `src/renderer/monitoring/` y `src/shared/monitoring/`, los canales IPC `MONITORING_*` y el archivo `userData/monitoring-consent.json` han desaparecido; no queda código de Sentry ni de Aptabase en `src/`.
- Los feature flags (`workflows_page`, `analytics_group_gate`) se evalúan en el proceso principal y se exponen al renderer a través del puente de analítica; la página Workflows solo aparece cuando `workflows_page` está activo.

## Internacionalización y RTL

- i18next se inicializa en `renderer/i18n/config.ts` con 56 locales.
- `DirectionProvider` (caché Emotion con `stylis-plugin-rtl`) voltea el layout a RTL para los locales árabes y hebreos (`ar-SA`, `ar-AE`, `ar-JO`, `he-IL`).
- `useLanguageDirection` detecta la dirección del locale actual; la dirección de la app se deriva de ella y cambia automáticamente al alternar idiomas.
- `localeMeta.ts` guarda metadatos de locales y banderas para el `LanguageMenu`.

## Temas

- `ColorModeContext` ofrece modo oscuro/claro consciente del sistema con toggle manual; la preferencia persiste en `localStorage` bajo la clave `encodex-theme`.
- `theme.ts` define los temas claro/oscuro de MUI; `colors.ts` contiene la paleta compartida.
- El estilo usa Emotion (motor por defecto de MUI) con constantes de estilo por componente extraídas a `renderer/styles/`.

## Referencia de flujos de datos clave

### Conversión (GUI)

```mermaid
flowchart LR
    A["React page"] --> B["Zustand store"] --> C["electronAPI.convertFile"] --> D3["ipcMain.handle(convert-file)"] --> E["factory.createTranscoder(type)"] --> F["ITranscoder.convert()"] --> G["FFmpeg process"] --> H["progress events"] --> I["send(conversion-progress)"] --> J["onConversionProgress"] --> K["useMediaTask"] --> L["ProgressBar"]
```

### Cola por lotes

```mermaid
flowchart LR
    A["QueueJob card"] --> B["electronAPI.queueAdd"] --> C["JobQueue.addJob"] --> D4["processNext()"] --> E["transcoder.convert()"] --> F["progress / end / error events"] --> G["queue events"] --> H["IPC events"] --> I["queueStore"] --> J["QueueJobCard"]
```

### Reproducción de vídeo

```mermaid
flowchart LR
    A["VideoCut page"] --> B["playerOpen"] --> C["FrameDecoder.spawnFfmpeg<br/>video pipe:1 + audio pipe:3"] --> D5["frame / audio events"] --> E["send(player-frame / player-audio)"] --> G["onPlayerFrame / onPlayerAudio"] --> H["MediaPlayer<br/>Canvas + Web Audio,<br/>A/V sync"]
```

### Línea de tiempo

```mermaid
flowchart LR
    A["VideoCut page"] --> B["extractWaveform + extractThumbnails"] --> C["timeline-media.ts<br/>parallel FFmpeg segments, throttled"] --> D6["WaveformData / ThumbnailStrip"] --> E["VideoTimeline.tsx<br/>zoom / trim / scrub"]
```

### Actualizaciones integradas

```mermaid
flowchart LR
    A["About page"] --> B["updateStore.checkForUpdates"] --> C["electronAPI.checkForUpdates"] --> D7["updater.ts fetches GitHub Releases API"] --> E7["compares semver precedence incl. pre-release identifiers"] --> F7["send(update-available / update-not-available)"] --> G7["updateStore"] --> H7["UpdateDialog"] --> I7["downloadUpdate -> installer to temp dir, verify GitHub digest when present"] --> J7["send(update-progress) -> percent / transferred / total"] --> K7["send(update-downloaded) -> Install & Restart or Install on Restart"] --> L7["installUpdate -> shell.openPath(installer) + app.quit()"]
```
