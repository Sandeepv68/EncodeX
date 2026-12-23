# Procesos, sistema de compilación y arranque

<!-- drift:video-codecs=51 audio-codecs=27 pixel-formats=56 log-constants=599 ipc-channels=135 -->

## Modelo de procesos

### Proceso principal (`src/main/`)

Entorno Node.js. Posee el ciclo de vida de la aplicación y todas las capacidades privilegiadas:

- Crea las ventanas `BrowserWindow` de splash y principal, y registra los manejadores IPC (`index.ts`).
- Aloja el punto de entrada de la CLI (`cli/`).
- Resuelve la ruta de los binarios FFmpeg/FFprobe y sondea las capacidades de los codificadores (`capabilities.ts`, `process-utils.ts`).
- Implementa los núcleos transcoder (`transcoders/`).
- Ejecuta la cola por lotes con concurrencia limitada (1-4 trabajos en paralelo) (`queue/job-queue.ts`).
- Persiste definiciones de workflow versionadas con escrituras atómicas y copia de seguridad (`workflows/store.ts`) y ejecuta canalizaciones compiladas de forma secuencial (`workflows/runner.ts`, `workflows/step-executors.ts`), con directorios temporales acotados por ejecución (`workflows/temp-files.ts`), una política de conflictos y un bus de eventos tipado (`workflows/events.ts`). Los resultados finales de una ejecución se registran en el historial de operaciones con la familia `workflow`.
- Decodifica fotogramas de vídeo y audio PCM para el reproductor integrado (`player/frame-decoder.ts`).
- Extrae formas de onda y montajes de miniaturas (`timeline/timeline-media.ts`).
- Lee datos EXIF, histogramas, dimensiones de imagen y vistas previas (`image-*.ts`, `video-preview.ts`).
- Aloja el pipeline de planificación de Copilot y los conectores de proveedores de IA (`ai/`), el backend de observabilidad basado en PostHog (`analytics/`), la política de seguridad (`security/`) y el servidor MCP integrado (`mcp/`). Ya no existe un subsistema de monitorización: los árboles `src/main/monitoring/`, `src/renderer/monitoring/` y `src/shared/monitoring/`, los canales IPC `MONITORING_*` y el archivo `userData/monitoring-consent.json` han desaparecido.
- Posee el hub de logs en memoria compartido y la ventana de Logs separada (`logs/`), y conecta la salida `console` del renderer con él (`patchConsole` en `index.ts`).

### Script preload (`src/preload/index.ts`)

Se ejecuta en un contexto aislado. Usa `contextBridge.exposeInMainWorld('electronAPI', api)` para exponer al renderer una API reducida y tipada. Cada método es un envoltorio fino sobre `ipcRenderer.invoke` (petición/respuesta) o `ipcRenderer.send` (disparar y olvidar), y cada suscripción a eventos devuelve una función de limpieza que elimina su listener. Nada más de Electron o Node se filtra al renderer.

### Proceso renderer (`src/renderer/`)

Entorno de navegador servido por Vite en desarrollo y cargado desde `dist/renderer/index.html` en producción. React puro — sin APIs de Node. Interactúa con el proceso principal únicamente a través de `window.electronAPI` (tipado en `electron-api.d.ts`).

### Capa compartida (`src/shared/`)

TypeScript puro, importado por los tres procesos. Contiene el registro de canales IPC, tipos de dominio, sistema de errores, logger, constantes, listas de códecs, helpers de validación, plantillas de mensajes de log, los contratos de Copilot/IA (`ai/`, `copilot.ts`), el catálogo de filtros de vídeo (`video-filters.ts`), las utilidades de remux (`remux-utils.ts`), el contrato del registro de auditoría (`audit.ts`), el modelo de dominio de workflows (tipos de nodo, validación, compilación, límites, esquemas), la fachada de analítica independiente del proveedor (`analytics/`) y los contratos de configuración y UI del MCP. Como `package.json` no usa límites de paquete separados, este directorio se referencia mediante imports relativos desde la raíz de cada proceso.

## Sistema de compilación

Tres proyectos TypeScript más Vite producen tres carpetas de salida:

| Script                   | Compila                    | Salida            |
| ------------------------ | --------------------------- | ----------------- |
| `build:renderer`         | `vite build`                | `dist/renderer/`  |
| `build:main`             | `tsc -p tsconfig.main.json` | `dist/main/`      |
| `build:preload`          | `tsc -p tsconfig.preload.json` | `dist/preload/` |

`npm run build` ejecuta los tres en secuencia. El proceso principal carga el preload desde `dist/preload/index.js` y el renderer desde `dist/renderer/index.html` (producción) o el servidor de desarrollo de Vite (desarrollo, flag `--dev` o `NODE_ENV=development`).

Electron-builder empaqueta la app para Windows (NSIS), macOS (DMG) y Linux (AppImage), incluyendo `ffmpeg-static` y `ffprobe-static` como `extraResources` para que los binarios viajen con la app. El workflow de release de CI descarga los binarios precompilados para cada plataforma/arquitectura destino mediante `scripts/fetch-media-binaries.mjs`.

### Resolución de binarios

Toda la resolución de binarios FFmpeg/FFprobe está centralizada en `src/main/media-binaries.ts` (`getFfmpegPath` / `getFfprobePath`), consumida por todos los transcoders, el decodificador de fotogramas, timeline media, la vista previa de imagen/vídeo y la CLI. La cadena de respaldo es:

1. **App empaquetada**: los binarios incluidos como `extraResources` bajo el directorio `resources` de Electron (`resources/ffmpeg-static/...` y `resources/ffprobe-static/...`, este último usando la subruta específica de plataforma/arquitectura).
2. **Sin empaquetar (dev/CLI/pruebas)**: los binarios instalados en `node_modules/ffmpeg-static` y `node_modules/ffprobe-static` (resueltos vía la clave `import` del mapa `exports` de cada paquete, así también funciona desde ESM).
3. El comando del sistema (`ffmpeg` / `ffprobe`) desde `PATH`.

## Secuencia de arranque

1. Se ejecuta `main/index.ts`. Inspecciona `process.argv` en `isCliMode()`.
2. **Modo CLI** (`--cli` explícito, `-h`/`--help`, cualquier nombre de subcomando o alias, o >=2 argumentos posicionales que no sean flags): no registra ventanas. En `app.whenReady()`, llama a `runCli()` y sale con códigos `SUCCESS` o `ERROR`.
3. **Modo MCP** (`--mcp`): no inicia ventanas ni la CLI; ejecuta el servidor MCP stdio hasta que se cierra stdin.
4. **Modo GUI**: habilita el switch `autoplay-policy`, crea una ventana splash no interactiva (mostrada de inmediato) y luego la ventana principal sin marco (`show: false`).
5. `registerIpcHandlers(mainWindow)` conecta todos los módulos IPC, incluidos `registerWorkflowHandlers` (CRUD de la biblioteca, import/export, start/cancel y reenvío de eventos del runner) y el puente de analítica; la ventana principal se suscribe al hub de logs compartido, y `patchConsole` reemplaza `console.*` para reenviar los logs del proceso principal al renderer por el canal `log-message`.
6. La ventana principal se muestra en `ready-to-show`, momento en el que se cierra el splash.
7. En producción el renderer se carga desde `dist/renderer/index.html`; en desarrollo desde `http://localhost:5173` con DevTools abiertas.

## Modo CLI

`src/main/cli/cli.ts` usa **commander** con subcomandos. Cuando se ejecuta `runCli()`:

1. Una vez activo el modo CLI, un shim heredado mapea el uso plano (`encodex in.mp4 out.mp4` -> `convert`, `encodex --info in.mp4` -> `info`) al subcomando correspondiente. (`encodex --info in.mp4` solo tiene un argumento posicional, así que abre la GUI a menos que también se pase `--cli`.)
2. Cada subcomando analiza sus propias opciones más las globales compartidas (`--transcoder`, `--theme`, `--verbose`, `--quiet`, `--no-color`, `--json`, `--timeout`).
3. `info`/`capabilities` imprimen tablas legibles por defecto y JSON con `--json`.
4. `convert`/`compress`/`extract-audio`/`remux`/`demux`/`batch` construyen objetos `ConversionOptions` y llaman a `transcoder.convert(...)`; remux y demux construyen primero planes de flujos validados, y batch maneja un `JobQueue` en memoria con un `MultiBar`.
5. El progreso va a `stdout` (con un timeout watchdog), las líneas de estado/éxito respetan el enrutamiento `--json`/`--quiet`/`--verbose`, y el proceso sale vía `mapCliErrorToExitCode` (usage=2, cancelled=3, not-found=4, timeout=5, success=0).

La CLI reutiliza exactamente el mismo pipeline de transcoders que la GUI — no hay una ruta de codificación separada que mantener.

## 🤖 Tiempo de ejecución de workflows

La ejecución de workflows nunca ocurre en el renderer. El editor modifica una `WorkflowDefinition` versionada; `workflow-save` la persiste mediante `WorkflowStore` en `userData/workflows/definitions.json` (escrituras atómicas más una copia `.bak`), mientras que `workflow-start` entrega la definición y una sobrescritura opcional de `WorkflowRuntime` al `WorkflowRunner` de todo el proceso.

La superficie IPC vive en `src/main/ipc/workflows.ts`: nueve canales de invocación (`workflow-list`, `workflow-get`, `workflow-save`, `workflow-delete`, `workflow-duplicate`, `workflow-import`, `workflow-export`, `workflow-start`, `workflow-cancel`) y tres canales push (`workflow-status`, `workflow-progress`, `workflow-event`). La página Workflows está protegida por el feature flag de PostHog `workflows_page`.

```mermaid
flowchart LR
    A["Página Workflows<br/>useWorkflows + workflowStore"] -->|"workflowSave / workflowStart"| B["preload electronAPI"]
    B --> C["ipc/workflows.ts<br/>handlers validados con zod"]
    C --> D["WorkflowStore<br/>definitions.json + backup"]
    C --> E["WorkflowRunner.start<br/>parse / compile / comprobación BMF"]
    E --> F["executePlan<br/>lista ordenada de WorkflowStep"]
    F --> G["executeWorkflowStep<br/>fábrica de transcoders por paso"]
    G --> H["eventos progress / end / error"]
    H --> I["WorkflowEventBus<br/>status / progress / event"]
    I -->|"workflow-status / workflow-progress / workflow-event"| J["useWorkflows.applyRunEvent"]
    J --> K["workflowStore.updateRun<br/>badges / línea de tiempo de nodos / consola del run"]
```

- `parseWorkflowDefinition` aplica los límites compartidos (número de nodos/aristas, longitudes de cadena, profundidad y tamaño del JSON, claves prohibidas) antes de cualquier persistencia o ejecución; `compileWorkflow` valida el grafo, ordena topológicamente los nodos ejecutables, resuelve las referencias <code>&#123;&#123;nodeId.field&#125;&#125;</code> y asigna una ruta temporal de salida por paso.
- Una ejecución se comprueba de antemano contra la disponibilidad de BMF cuando algún paso selecciona ese backend (`BMF_NOT_AVAILABLE` si faltan las herramientas) y luego emite los estados `queued` y `running` antes de recorrer el plan de forma secuencial.
- Cada paso obtiene un `ITranscoder` de la fábrica inyectada, traduce su tipo de nodo a `ConversionOptions` (`step-executors.ts`) y alimenta el progreso con `aggregateProgress`, de modo que el porcentaje de la ejecución refleja los pasos completados más el porcentaje del paso activo.
- La ajuste `conflictPolicy` (`overwrite`, `unique-suffix` o `prompt`) decide qué ocurre cuando la ruta de salida resuelta ya existe.
- `workflow-cancel` llama al callback de cancelación del paso activo y marca como `cancelled` el nodo actual y todos los restantes; el manejador de cierre de la app llama a `cancelAllWorkflowRuns()` para que ningún transcoder quede huérfano.
- Cada ejecución recibe un directorio temporal acotado (`app-data/workflows/tmp` o el área temporal del sistema); los archivos intermedios se eliminan en `finally` salvo que se active `keepIntermediateFiles`.
- `forwardWorkflowEvents` refleja el bus de eventos en los tres canales push `workflow-*`. El renderer almacena en búfer los eventos de ejecuciones que aún no ha registrado y los vacía cuando `startRun` crea el registro local.
- Una ejecución terminal se anota en el historial de operaciones con la familia `workflow`.

## 📊 Logs y observabilidad

La observabilidad vive en un solo sitio: `src/main/analytics/`.

- `posthogMainProvider.ts` es el único módulo que construye el cliente de PostHog. Además de los eventos de uso, se encarga de la captura de excepciones, de AI Observability y de una exportación de logs OTLP de OpenTelemetry a `<POSTHOG_HOST>/i/v1/logs`.
- `providerFactory.ts` elige el proveedor, `consent.ts` persiste el único documento de consentimiento `userData/analytics-consent.json`, `ipcBridge.ts` expone la superficie de analítica al renderer, `flags.ts` guarda los dos feature flags (`workflows_page`, `analytics_group_gate`), `groups.ts` y `groupGate.ts` gestionan los grupos de analítica, y `hardware.ts` / `buildInfo.ts` aportan propiedades gruesas sin PII.
- `src/renderer/analytics/posthogRendererProvider.ts` solo retransmite por IPC: el renderer nunca ve el token del proyecto.
- Los antiguos árboles `src/main/monitoring/`, `src/renderer/monitoring/` y `src/shared/monitoring/`, los canales IPC `MONITORING_*` y el archivo `userData/monitoring-consent.json` ya no existen; no queda código de Sentry ni de Aptabase en `src/`.

El registro de logs es independiente de la analítica y permanece local:

- `src/main/logs/log-hub.ts` mantiene un anillo en memoria acotado (2000 entradas) de `{ timestamp, level, text, source, seq }` en el que ambos procesos publican y del que ambos leen.
- `src/main/logs/logs-window.ts` gestiona la ventana de Logs separada; `src/main/ipc/logs.ts` expone los manejadores; `src/renderer/logs/detached.ts` refleja el hub en el renderer.
- No se escribe nada en disco: el log solo vive en memoria, y la página Logs puede exportar las entradas visibles como archivo `.txt`.

## Capa de código compartido

La decisión arquitectónica más importante es que todos los contratos entre procesos viven en `src/shared/`:

- **`types.ts`** — `ConversionOptions`, `MediaInfo`, `MediaStreamInfo`, `QueueJob`, `ConversionProgress`, `PlayerFrame`, `PlayerAudioChunk`, `WaveformData`, `ThumbnailStrip`, `EncoderCapabilities`, `LogEntry`, `FileItem`, `ConversionOperation`, `UpdateInfo`, `UpdateAsset`, `UpdateProgress`, `PendingInstall`, `AuditEntry`.
- **`workflows/`** — los tipos versionados de definición/plan/evento, los esquemas zod y las guardas de JSON acotado, las capacidades por tipo de nodo, la resolución de referencias, el validador, el compilador, los valores por defecto y la tipificación del puente para el renderer que comparten el editor y el runner del proceso principal.
- **`analytics/`** — la fachada de analítica independiente del proveedor (`AnalyticsService`, eventos tipados, sanitización) más las claves compartidas de feature flags (`workflows_page`, `analytics_group_gate`).
- **`ipc-channels.ts`** — el objeto constante `IPC`, única fuente de verdad para cada string de canal (135 canales). Main, preload y renderer importan todos de él, así el nombre de un canal nunca puede divergir entre procesos.
- **`errors.ts`** — el sistema de errores tipado (ver [Manejo de errores](/es/docs/architecture-renderer#error-handling)).
- **`constants.ts` / `app-constants.ts`** — límites numéricos y valores de layout de la UI (tamaños de ventana, buckets de forma de onda, dimensiones de miniaturas, tope del historial de errores, etc.).
- **`transcoder-constants.ts` / `hwaccel-settings.ts`** — flags de FFmpeg, valores por defecto, patrones de progreso y ajustes de aceleración por hardware.
- **`media-options.ts` / `codec-containers.ts` / `codec-classification.ts`** — las listas curadas de 51 códecs de vídeo, 27 códecs de audio, 56 formatos de píxel, reglas de compatibilidad de contenedores y helpers de familias de códecs.
- **`validation.ts`** — funciones puras para validación de tiempo/escala/bitrate/rango, usadas tanto por los formularios del renderer como por la CLI.
- **`logger.ts` / `log-constants.ts`** — un logger con marcas de tiempo más 599 plantillas compartidas de mensajes de log para que los logs sean consistentes entre procesos.
