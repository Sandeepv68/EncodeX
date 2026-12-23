# Características

<!-- drift: video-codecs=51 audio-codecs=27 pixel-formats=56 builtin-profiles=115 profile-categories=8 shortcuts=71 shortcut-sections=11 locales=56 locale-subtags=36 error-codes=29 copilot-operations=13 video-filter-presets=8 mcp-tools=36 mcp-registrations=37 mcp-gui-tools=6 -->

EncodeX es una herramienta multiplataforma de conversión multimedia que lleva la potencia de FFmpeg a una interfaz de escritorio moderna e intuitiva. Construida con Electron, React y TypeScript, permite convertir medios entre formatos, extraer audio, cortar vídeos y comprimir imágenes — todo mediante una UI limpia y receptiva con cola por lotes, un editor visual de flujos de trabajo, aceleración por hardware, modo CLI e internacionalización completa.

## Novedades en 1.0.0-beta.13

- **Flujos de trabajo** — la característica Automatizaciones se renombra y se reconstruye como un editor visual de pipelines: un lienzo de nodos con ocho tipos de nodo, formularios de propiedades por nodo que replican las páginas individuales, una consola de ejecución con progreso por nodo y una biblioteca de definiciones guardadas con importación/exportación.
- **Flujos de trabajo en todas partes** — Remux, Demux, Cut, Transcode y Extract Audio también existen ahora como nodos de flujo de trabajo, con los mismos valores por defecto y ayudas que sus páginas.
- **Observabilidad solo con PostHog** — los backends de Sentry y Aptabase se eliminan. La captura de errores, las banderas de funciones, AI Observability y los registros de la aplicación pasan por PostHog, y la página de Logs ganó búsqueda, un panel de auditoría y una exportación OpenTelemetry.
- **Renovación del dashboard** — el dashboard incorpora burbujas de *primeros pasos* estilo tarjeta de crédito y un saludo de bienvenida rotatorio.
- **Ayuda de atajos mejorada** — el diálogo de atajos de la aplicación muestra ahora un icono por sección.

## Novedades en 1.0.0-beta.12

- **Carpeta de salida global** — elige una carpeta predeterminada compartida para todas las operaciones en Configuración → General. La ubicación inicial es `Videos\EncodeX` en Windows y Linux, o `Movies/EncodeX` en macOS, y se crea automáticamente al guardar la configuración o cuando se necesita por primera vez. Cada operación puede seguir utilizando una carpeta diferente.
- **Sugerencias coherentes** — las rutas de salida se completan automáticamente en Convertir, Extraer audio, Comprimir imágenes, Cortar vídeo, Remux, Demux, la Cola por lotes y las operaciones MCP.

## Novedades en 1.0.0-beta.10

- **Corrección del actualizador** — el directorio de caché de actualizaciones ahora se crea antes de la descarga, por lo que las actualizaciones ya no fallan con `ENOENT` en Windows.

## Novedades en 1.0.0-beta.9

- **Despliegue de PostHog** — los eventos de producto, las vistas de página, las excepciones y los registros ahora pasan por la canalización de analytics con consentimiento.
- **Portal solo de producción** — paneles, insights, cohortes, grabaciones, segmentación de encuestas y alertas de registros se filtran a producción y excluyen cuentas de prueba.

## Novedades en 1.0.0-beta.8

- **Corrección del actualizador** — ahora se reenvía una actualización disponible al renderer, de modo que **Buscar actualizaciones** ya no se queda atascado en «Buscando actualizaciones».

## Novedades en 1.0.0-beta.7

- **Ajustes de diálogo** — el botón de cierre ahora está al final de la cabecera y las líneas divisoras de la cabecera y el pie usan un color más claro según el tema.

## Novedades en 1.0.0-beta.6

- **Actualización de Copilot** — interfaz de conversación rediseñada, chats guardados, proveedor local Ollama, descubrimiento de modelos y manejo de reintentos, además de operaciones de transcripción, resumen, capítulos, traducción y búsqueda de similares.
- **MCP 2.x Apps** — vistas de React MCP App que se renderizan dentro de EncodeX y de hosts de terceros, paneles de Copilot integrados, un transporte HTTP loopback independiente y un procedimiento de verificación del host.
- **Remux, demux y filtros de vídeo** — flujos de trabajo dedicados sin pérdida y cadenas de filtros curadas en la app, la CLI y las superficies MCP.
- **Cola y notificaciones** — una cola de mux dedicada, condensación por pestaña, detalles de trabajos en formato tabular, una página de registros desacoplable y notificaciones de escritorio opcionales para los resultados de trabajos en segundo plano.
- **Seguridad y documentación** — acciones fijadas, compuertas de auditoría/IPC/fuzz que bloquean y una actualización sincronizada de la documentación, la wiki y el sitio web con URL canónicas.

## Resumen de características

### Conversión multimedia

Convierte entre formatos de vídeo/audio con control granular sobre la selección de códecs (51 códecs de vídeo entre familias de codificadores por software y hardware, 27 códecs de audio), bitrate, resolución de salida (con conservación opcional de la relación de aspecto), formato de píxel (56 formatos agrupados por profundidad de bits), escala de calidad (qscale), inclusión de pista de audio y selección del núcleo transcoder y filtros de vídeo (8 preajustes curados: recorte, tasa de fotogramas, desentrelazado, reducción de ruido, nitidez, color, escala de grises y desenfoque). Se pueden poner varios archivos en cola mediante la Cola por lotes (ver abajo).

### Rotación y espejo multimedia

Rota vídeos e imágenes 90°, 180° o 270° en el sentido de las agujas del reloj y refleja horizontal o verticalmente — desde la página Convertir y la cola por lotes (paneles de transcodificación y compresión de imágenes, además del diálogo de opciones por tarea). La rotación usa el filtro `transpose` de FFmpeg (`transpose=1` / `transpose=2,transpose=2` / `transpose=2`), combinado con `hflip`/`vflip` en una sola cadena de filtros `-vf` junto a `scale`; el reflejo siempre recodifica. En el modo de copia de flujo, la rotación se guarda sin pérdida como `-metadata:s:v rotate=N` solo para salidas MP4/MOV/MKV; otros contenedores y salidas de imagen siempre usan el camino de píxeles (recodificación).

### Perfiles de conversión

Aplica preconfiguraciones de codificación para rellenar al instante los ajustes de conversión. Los perfiles encapsulan una configuración de codificación completa — formato de contenedor, códec de vídeo, códec de audio, bitrate, CRF/calidad, escala, formato de píxel y argumentos FFmpeg avanzados — para que no tengas que configurar cada ajuste manualmente.

- **115 perfiles integrados** en 8 categorías: Web y Social (YouTube, Instagram, TikTok, Facebook, X), Dispositivos (Apple: iPhone, iPad y Apple TV; Android; consolas de juego), Códecs de vídeo, Profesional (ProRes, DNxHD/HR, FFV1), Streaming (HLS, DASH), Audio, Imágenes y Avanzado
- **Perfiles personalizados** — crea, edita y elimina tus propios perfiles; guardados en el almacenamiento local
- **Uso reciente** — acceso rápido a los últimos 5 perfiles aplicados
- **Filtrado por categoría** — navega por categoría con insignias de iconos
- **Compatibilidad con lotes** — aplica perfiles a trabajos por lotes individuales o a toda la cola

Los perfiles están disponibles en la página de Conversión y en la Cola por lotes. Seleccionar un perfil rellena automáticamente todos los campos de codificación relevantes, y aun así permite sobrescribir manualmente.

### Copilot (asistente de IA)

La página Copilot (`/copilot`) planifica trabajo a partir de un objetivo en lenguaje natural sobre archivos y carpetas. Admite 13 operaciones: seis respaldadas por la cola (`convert`, `remux`, `demux`, `extract_audio`, `compress_image`, `cut`) y siete operaciones de inteligencia multimedia de solo lectura (`analyze`, `transcribe`, `summarize`, `chapters`, `search_transcript`, `translate`, `find_similar`). Los planes pueden generarse con el motor determinista `rules` sin conexión (por defecto) o con OpenAI, Anthropic, Gemini o un entorno de ejecución local. Confirmar un plan reutiliza la cola por lotes; las claves de API se envían al proceso principal, se cifran antes de almacenarse y nunca se devuelven al renderer.

### Copia sin pérdida

Copia de stream de las pistas de vídeo o audio sin recodificar (`-c copy`). Útil para cambios rápidos de contenedor, remuxing o cuando preservar la calidad es crítico.

### Remux y demux

- **Remux** — cambia el contenedor copiando los streams (sin recodificar), con mapeo de streams opcional, subtítulos o audio añadidos, carátula, importación o eliminación de capítulos, selección del códec de subtítulos y desfases de sincronización de audio.
- **Demux** — extrae cada stream de vídeo, audio o subtítulo en su propio archivo, con conversión opcional por tipo (contenedor de vídeo, códec de audio, formato de subtítulos) y filtros de vídeo para el vídeo recodificado.

Ambas páginas — y la **Extracción de audio** — abren un panel de vista previa `MediaPlayer` lado a lado cuando se selecciona una entrada. El panel tiene tiradores de arrastre y redimensión, un conmutador de cerrar/mostrar y un restablecimiento del diseño de la cabecera.

### Aceleración por hardware

Codificación acelerada por hardware con detección automática de las familias de codificadores disponibles. Soporta codificadores NVIDIA NVENC, Intel QSV, AMD AMF, VAAPI, Apple VideoToolbox y Microsoft Media Foundation. La aceleración se puede activar, con un selector de modo — `auto` añade los flags `-hwaccel` correspondientes de FFmpeg para la familia de codificadores por hardware elegida, `encode` confía en la aceleración propia del codificador — y un filtro de tipo de codificador (`auto` / `hardware` / `software`) que reduce el selector de códecs de vídeo a todos, solo GPU o solo CPU. Los codificadores disponibles se sondean desde el binario FFmpeg incluido en tiempo de ejecución y los selectores de códecs se filtran a lo que el binario ofrece realmente.

### Información multimedia

Sondea archivos multimedia e inspecciona información detallada por stream: códec, perfil, nivel, resolución, relación de aspecto de visualización, formato de píxel, profundidad de bits, color range/space/transfer/primaries, tasa de fotogramas, bitrate, tasa de muestreo, formato de muestra, número/disposición de canales, duración, tiempo de inicio, número de fotogramas, idioma y tags. Funciona con streams de vídeo, audio y subtítulos.

### Compresión de imágenes

Comprime imágenes (JPEG, PNG, WebP, BMP, GIF, TIFF, PPM, PGM, PBM) con escala de calidad y escalado de resolución configurables usando los códecs de imagen de FFmpeg. Incluye una vista previa en vivo, lectura del tamaño del archivo y — para entradas JPEG/PNG/WebP — un panel completo de metadatos EXIF con histogramas RGB y luma.

### Extracción de audio

Extrae pistas de audio de archivos de vídeo. Salida como AAC, MP3, AC3, FLAC, WAV, Vorbis, Opus, ALAC o cualquiera de los 27 códecs de audio soportados. El stream de audio de origen es seleccionable cuando hay varias pistas presentes.

### Corte de vídeo

Previsualiza y corta segmentos de vídeo con selección de hora de inicio/fin o duración precisa al fotograma. Incluye un reproductor integrado que decodifica fotogramas de vídeo (mediante un pipe rawvideo de FFmpeg hacia un elemento Canvas HTML) y audio (mediante un pipe PCM S16LE separado convertido a float e inyectado en la Web Audio API) al mismo ritmo, con una línea de tiempo multipista ampliable: montaje de miniaturas de vídeo, forma de onda de audio, sombreado keep/dim de regiones, tiradores de arrastre para recortar y cabezal de reproducción navegable.

### Cola por lotes

Procesa múltiples archivos con operaciones configurables (transcodificar, extraer audio, comprimir imagen). Los trabajos se añaden mediante un diálogo de revisión donde los nombres de salida y las opciones se pueden ajustar antes de entrar en la cola.

- **Procesamiento en paralelo** — ejecuta hasta 4 trabajos simultáneos (`MAX_QUEUE_CONCURRENCY = 4`); el tope de concurrencia es configurable en tiempo de ejecución y persistente.
- **Ciclo de vida de la cola** — iniciar, pausar y reanudar toda la cola; cancelar todo; limpiar trabajos completados/fallidos; eliminar trabajos individuales.
- **Reordenamiento** — reordenamiento arrastrar-y-soltar de los trabajos en cola (con área de soltado), respaldado por un canal `QUEUE_MOVE_TO` que informa la nueva posición del trabajo.
- **Edición de trabajos** — reemplaza las opciones (y opcionalmente la ruta de salida) de cualquier trabajo en cola antes de que arranque (`QUEUE_UPDATE_OPTIONS`).
- **Exportar / importar** — guarda la cola en un archivo JSON y vuelve a importarla más tarde (`QUEUE_EXPORT` / `QUEUE_IMPORT`), validada con un código de error dedicado `INVALID_QUEUE_FILE`.
- **Persistencia** — la instantánea de la cola (trabajos + concurrencia) se guarda de forma duradera en `queue-state.json` en el directorio de datos del usuario y se restaura al arrancar.
- **Filtros de estado** — filtra la lista de trabajos por queued / running / done / failed, más un campo de búsqueda enfocable.
- **Acciones de energía al terminar** — opcionalmente apaga, suspende o hiberna la máquina cuando la cola se vacía (`shutdown`, `pmset` o `systemctl` según plataforma; Windows respeta un flag de cierre forzado).
- **Feedback en vivo** — progreso en tiempo real por trabajo (porcentaje, tiempo, velocidad, ETA) transmitido por IPC, manejo de errores por trabajo y una insignia de conteo en la navegación mostrando el trabajo pendiente.

### Flujos de trabajo

La página **Workflows** (`/workflows`) es un editor visual de pipelines. Construye un grafo de operaciones multimedia sobre un lienzo y ejecútalo como un único trabajo, con progreso por nodo. Sustituye a la antigua característica *Automatizaciones*, y el concepto de *etapa* ya no existe: un flujo de trabajo es ahora un grafo simple de nodos y aristas.

- **Editor de tres paneles** — una biblioteca de nodos (plegable, con disposición vertical u horizontal), un lienzo React Flow (minimapa, controles de zoom, aristas por arrastre, anillos de estado de ejecución por nodo) y un panel de detalle con pestañas **Consola** e **Inspector**. Los acompañan un cajón de biblioteca con las definiciones guardadas y una barra de herramientas (nuevo, biblioteca, guardar, guardar como, duplicar, eliminar, importar, exportar, seleccionar entrada, ajustes, ejecutar, cancelar).
- **Ocho tipos de nodo** — `input`, `transcode`, `extractAudio`, `cut`, `remux`, `demux`, `compressImage`, `output`.
- **Formularios de propiedades por nodo** — cada nodo de operación expone controles que replican su página individual (Convertir, Extraer audio, Corte de vídeo, Remux, Demux, Comprimir imágenes), incluido un selector de perfil de conversión en el nodo de transcodificación y un selector de streams de origen en los nodos remux/demux (una tabla de casillas que recurre a un campo `-map` en bruto).
- **Validación** — 14 códigos de problema cubren grafos vacíos, entrada/salida ausentes, ids duplicados, ciclos, nodos desconectados, medios incompatibles, backends no disponibles, referencias inválidas y opciones que faltan.
- **Ejecución** — los pasos se ejecutan en secuencia, cada uno leyendo la salida del anterior; la política de conflictos (sobrescribir / sufijo único / preguntar), el modo de directorio temporal (datos de la app o temporal del sistema), *conservar archivos intermedios* y la cancelación son configurables, y las ejecuciones finales se registran en el historial con la familia `workflow`.
- **Definiciones guardadas** — se almacenan en `workflows/definitions.json` (con un `.bak` hermano) y pueden duplicarse, eliminarse, importarse y exportarse como JSON portátil. Cada carga tiene límites acotados: 100 flujos de trabajo, 200 nodos, 500 aristas y 4 MiB por archivo.
- **Tras una bandera de función** — la página está controlada por la bandera `workflows_page` de PostHog; la ruta, la entrada de navegación y las tarjetas del dashboard la respetan.

### Múltiples núcleos transcoder

- **FFmpeg API** — bindings Node.js de fluent-ffmpeg con eventos de progreso programáticos
- **FFmpeg CLI** — invocación directa de la CLI vía proceso hijo, sin bindings nativos
- **Framework BMF** — herramientas CLI de BMF para escenarios avanzados de pipeline (requiere instalación separada)

### Ajustes

Página de ajustes dedicada para tema, aceleración por hardware (activar/desactivar, modo, tipo de codificador), ventana siempre visible, lanzar al inicio, concurrencia de la cola por lotes y la acción de energía al terminar. Las preferencias persisten en `localStorage` y surten efecto al arrancar.

### Servidor MCP {#mcp-server}

EncodeX puede actuar como un servidor [Model Context Protocol](https://modelcontextprotocol.io) para que los asistentes de IA y los clientes de automatización lo operen directamente. Hay dos superficies disponibles:

- **Servidor stdio independiente** — se lanza con `encodex --mcp` (o `node dist/mcp/index.js`), hablando JSON-RPC por stdio con stdout reservado para los mensajes del protocolo. Es el modo que usan los hosts MCP que inician un proceso de servidor.
- **Servidor HTTP integrado** — un endpoint Streamable HTTP opcional en `http://127.0.0.1:8765/mcp`, activado desde **Ajustes → Servidor MCP** mientras la GUI está en ejecución. Comparte el mismo núcleo de herramientas y la cola de trabajos de la app en ejecución.

La superficie stdio expone 36 herramientas visibles para el modelo (37 registros, incluida `commit_operation`, disponible solo en la app); la superficie HTTP integrada añade 6 herramientas de paridad con la GUI (`get_queue_state`, `cancel_all_jobs`, `get_timeline`, `extract_preview`, `get_system_info`, `check_for_updates`) para un total de 42 herramientas visibles para el modelo (43 registros). Ambas superficies exponen 3 recursos (`encodex://profiles`, `encodex://capabilities`, `encodex://codecs`) y 4 plantillas de prompt (`convert-video`, `extract-audio`, `compress-image`, `batch-convert`). Las conversiones son asincrónicas: inicia un trabajo y luego consulta `get_job` o `list_jobs` para ver el progreso y los resultados.

El servidor integrado se vincula solo a loopback, valida la cabecera `Origin`, soporta un token bearer opcional (comparado en tiempo constante) y acepta únicamente `GET`, `POST` y `DELETE` en `/mcp`. Todas las sesiones se cierran a la fuerza cuando el servidor se detiene o la app se cierra. Los ajustes MCP (activado, puerto, token) persisten en `mcp-settings.json` en el directorio de datos del usuario.

### Atajos de teclado

Un registro central de atajos (`src/renderer/constants/shortcuts.ts`) define 71 atajos en once secciones (global, convert, media info, image compress, audio extract, video cut, remux, demux, batch queue, logs, dashboard). Aspectos destacados:

- `Ctrl+/` — abrir el diálogo de ayuda de atajos
- `Alt+0`…`Alt+9` — saltar directamente a una página (incluido Remux en `Alt+0`)
- `Ctrl+O` / `Ctrl+Shift+S` / `Ctrl+Enter` — elegir entrada / elegir salida / iniciar el trabajo (consistente entre páginas)
- `Ctrl+Shift+P` / `Ctrl+Shift+C` — pausar / cancelar el trabajo activo
- Cola por lotes: `Ctrl+E` exportar, `Ctrl+I` importar, `1`–`5` filtros de estado, `F` enfocar búsqueda
- Logs: `Ctrl+L` limpiar, `Ctrl+Shift+D` descargar
- Reproductor de video cut: `Space` reproducir/pausar, `M` silenciar, teclas de flecha para desplazarse

Las combinaciones se emparejan por `event.code`, así funcionan independientemente de la distribución del teclado. Los tooltips toman su texto de ayuda del mismo registro, y el diálogo de ayuda de la aplicación agrupa los atajos por sección con un icono por sección.

### Indicadores de actividad y popover de trabajos

Mientras se ejecuta una conversión, extracción de audio o corte de vídeo, aparece un indicador parpadeante en la fila de navegación correspondiente; la fila de la Cola por lotes muestra un conteo en vivo de trabajos pendientes. Al pasar el ratón (o enfocar con teclado) un indicador se abre un popover anclado a él con el título del trabajo, el estado localizado (incluido el estado pausado y la insignia de concurrencia paralela), la miniatura del archivo de origen, el nombre del archivo y una barra de progreso en vivo — además de una pila de miniaturas de trabajos pendientes mientras avanza un lote. El popover usa una sombra suave y su flecha apunta al indicador.

### Confirmación de cierre

Cerrar la ventana con trabajos activos pasa por un flujo de confirmación: el proceso principal pregunta al renderer (`WINDOW_CLOSE_REQUESTED`), que muestra un diálogo enumerando el trabajo activo antes de confirmar el cierre (`WINDOW_CONFIRM_CLOSE`). Se muestra una pantalla splash al arrancar mientras la ventana principal carga.

### Dashboard

Una página de inicio con mosaicos de acción rápida para cada herramienta (las teclas numéricas `1`–`6` saltan directo a ellas) y branding de huevos de pascua estacionales (ver abajo). El dashboard también incorpora burbujas de *primeros pasos* estilo tarjeta de crédito — un fondo plano de burbujas con tres círculos grandes en color de acento — que guían al usuario nuevo por las herramientas principales, y un saludo de bienvenida rotatorio que recorre cinco locales aleatorios con una transición de desvanecimiento antes de fijarse en el idioma del usuario (se reproduce una vez por ejecución de la app).

### Huevos de pascua

En fechas festivas el Dashboard cambia el logo predeterminado de la app por arte navideño — Navidad, Halloween, Año Nuevo, 4 de julio, Pascua, Diwali y Holi. Cada festival está activo durante una ventana de 7 días alrededor de su fecha; Diwali y Holi siguen el calendario lunisolar hindú mediante fechas curadas (2026–2035) con un cálculo astronómico de respaldo para otros años.

### Logs

La página de **Logs** (`/logs`) agrega la salida de consola tanto del proceso principal como del renderer por IPC. Admite filtrado por nivel (DEBUG/INFO/WARN/ERROR), búsqueda de texto completo, limpieza y exportación de las entradas filtradas como archivo `.txt`. La página puede desacoplarse en su propia ventana, que sigue recibiendo datos mientras la ventana principal está ocupada, y muestra las entradas de auditoría más recientes junto al flujo de registros. Atajos: `Ctrl+L` limpia, `Ctrl+Shift+D` descarga el log filtrado y `F` enfoca el campo de búsqueda.

Las entradas son `{ timestamp, level, text, source, seq }` y se mantienen en un anillo en memoria con las 2000 más recientes — no se escribe nada en disco salvo que el usuario lo exporte. La implementación vive en `src/main/logs/log-hub.ts`, `src/main/logs/logs-window.ts` y `src/renderer/logs/detached.ts`.

### Monitorización de errores

Captura de errores respaldada por PostHog con consentimiento controlable por el usuario en Ajustes. Las excepciones no capturadas y las promesas rechazadas se capturan en ambos procesos, los errores del renderer se reenvían por el canal `analytics-capture-exception` y la salida de `Logger.error()` se conecta al mismo flujo.

PostHog es el único backend: los backends de Sentry y Aptabase han desaparecido, junto con los canales IPC `MONITORING_*`, el archivo `userData/monitoring-consent.json` y las variables de entorno `SENTRY_*` / `APTABASE_*`. El informe de excepciones (`captureException`), AI Observability, las banderas de funciones y una exportación de logs OpenTelemetry OTLP pasan todos por PostHog.

### Analítica de uso

Analítica de uso categórica y agnostic al proveedor (PostHog) impulsada por el mismo interruptor de consentimiento de Ajustes que la captura de errores. 138 eventos en 15 grupos; los eventos nunca contienen contenido multimedia, nombres de archivo, rutas ni tamaños. Una compuerta de emisión por grupo (`ANALYTICS_GROUPS`) y la bandera remota `analytics_group_gate` pueden silenciar grupos ruidosos sin una nueva versión. AI Observability es solo metadatos salvo que se active explícitamente `POSTHOG_AI_CAPTURE_CONTENT=true`. Hay dos banderas de funciones en total: `workflows_page` y `analytics_group_gate`.

### Notificaciones

Notificaciones toast (success/info/warning/error) con duración configurable para feedback no bloqueante, superpuestas sobre la snackbar global de errores.

### Marco de ventana personalizado

Ventana de aplicación sin marco con barra de título personalizada que proporciona controles minimizar / maximizar-restaurar / cerrar, una región arrastrable y soporte siempre visible. Se muestra una pantalla splash no interactiva mientras la ventana principal carga.

### Tema oscuro / claro

Detección de tema consciente del sistema con toggle manual. La preferencia de tema persiste en `localStorage` (clave `encodex-theme`).

### Soporte RTL

Soporte de layout de derecha a izquierda para los locales árabe y hebreo (`ar-SA`, `ar-AE`, `ar-JO`, `he-IL`). La dirección cambia automáticamente al alternar idiomas mediante un plugin RTL de Emotion.

### Internacionalización

56 locales:

| Idioma      | Locales                                    |
| ----------- | ------------------------------------------ |
| Inglés      | `en-US`, `en-GB`, `en-IN`, `en-CA`, `en-AU`, `en-SG`, `en-ZA`, `en-NZ`, `en-IE` |
| Español     | `es-ES`, `es-MX`, `es-AR`, `es-CL`         |
| Francés     | `fr-FR`, `fr-CA`, `fr-BE`                  |
| Hindi       | `hi-IN`                                    |
| Alemán      | `de-DE`, `de-BE`                           |
| Italiano    | `it-IT`                                    |
| Neerlandés | `nl-NL`, `nl-BE`                           |
| Sueco       | `sv-SE`                                    |
| Noruego     | `nb-NO`                                    |
| Portugués   | `pt-BR`, `pt-PT`                           |
| Ucraniano   | `uk-UA`                                    |
| Ruso        | `ru-RU`                                    |
| Polaco      | `pl-PL`                                    |
| Tailandés   | `th-TH`                                    |
| Cingalés    | `si-LK`                                    |
| Mongol      | `mn-MN`                                    |
| Malayo      | `ms-MY`, `ms-SG`                           |
| Chino       | `zh-SG`, `zh-TW`                           |
| Japonés     | `ja-JP`                                    |
| Coreano     | `ko-KR`                                    |
| Indonesio   | `id-ID`                                    |
| Filipino    | `fil-PH`, `tl-PH`                          |
| Afrikáans   | `af-ZA`                                    |
| Hebreo      | `he-IL`                                    |
| Árabe       | `ar-SA`, `ar-AE`, `ar-JO`                  |
| Nepalí      | `ne-NP`                                    |
| Jemer       | `km-KH`                                    |
| Vietnamita  | `vi-VN`                                    |
| Lao         | `lo-LA`                                    |
| Maorí       | `mi-NZ`                                    |
| Islandés    | `is-IS`                                    |
| Groenlandés | `kl-GL`                                    |
| Irlandés    | `ga-IE`                                    |
| Finés       | `fi-FI`                                    |
| Danés       | `da-DK`                                    |

### Actualizaciones integradas

Gestor de actualizaciones personalizado que revisa GitHub Releases en busca de versiones nuevas, notifica al usuario de su disponibilidad, descarga el instalador específico de la plataforma (`.exe` / `.dmg` / `.AppImage`) dentro de la app con reporte de progreso en tiempo real y permite instalar de inmediato o programar la instalación para el siguiente reinicio. La comparación de versiones sigue la precedencia de semver, incluidos los identificadores de pre-release; los metadatos de build se ignoran. Cuando GitHub publica un digest SHA-256 o SHA-512 del asset, la descarga se verifica contra él. No hay firma de código ni notarización, y las actualizaciones nunca se instalan automáticamente. En Windows, el instalador descargado activa por ello la advertencia de SmartScreen "Windows protected your PC" con el mensaje "Editor desconocido", y el usuario tiene que hacer clic en **Más información** → **Ejecutar de todas formas**; en macOS, el bloqueo equivalente en el primer inicio viene de Gatekeeper. Ambas advertencias son esperadas en una compilación sin firmar y no significan que la descarga esté dañada. El flujo de actualización está totalmente integrado en la página About con un botón "Buscar actualizaciones" y un diálogo global.

### Manejo de errores

Sistema de errores estructurado con 29 códigos de error tipados (`ErrorCode`), mensajes localizados orientados al usuario, snackbar global de errores, banners de error en línea, notificaciones toast, React error boundaries anidados y un historial de errores dentro de la app (tope 50). Todos los errores se normalizan mediante `formatError()` y se propagan a través de IPC.

### MCP Apps y modelos locales

- **Vistas interactivas (MCP Apps)**: 11 vistas `ui://` autónomas (cola, trabajo, info multimedia, conversión, confirmación, inspector, plan, laboratorio, error, lote, flujo). Las herramientas que modifican el estado devuelven primero una propuesta; el trabajo solo se ejecuta tras la aprobación del usuario.
- **Ejecución de modelos locales**: el proveedor local (`src/mcp/local-model-client.ts`, `ENCODEX_LOCAL_MODEL_URL`, `ENCODEX_LOCAL_MODEL_MODEL`), la transcripción de voz (`src/mcp/stt-engine.ts`, `ENCODEX_WHISPER_BIN`, `ENCODEX_WHISPER_MODEL`) y la traducción (`src/mcp/translate-engine.ts`) funcionan en el propio dispositivo; sin motor configurado lanzan errores tipados (`TRANSCRIPTION_UNAVAILABLE`, `TRANSLATION_UNAVAILABLE`).
- **Estimación del tamaño de salida**: `src/shared/estimate.ts` estima el tamaño de salida antes de convertir: un límite superior experimental, siempre etiquetado como estimación.
- **Registro de auditoría**: cada operación que modifica el estado (conversiones, cambios en la cola, confirmaciones de plan) escribe entradas estructuradas a través de `src/shared/audit.ts` y del canal IPC `audit-entry`.


## Formatos multimedia soportados

### Códecs de vídeo (51)

| Grupo                      | Códecs                                                                                                                                                                                                                                                                                                                                     |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Software (28)**          | H.264 (libx264, libx264rgb), H.265/HEVC (libx265, Kvazaar), VP8 (libvpx), VP9 (libvpx-vp9), AV1 (libaom-av1, SVT-AV1, rav1e), MPEG-4 (libxvid, mpeg4), MPEG-1, MPEG-2, Theora, JPEG 2000 (libopenjpeg), WebP (libwebp, libwebp_anim), ProRes (prores, prores_ks), Huffyuv, FFV1, Ut Video, MJPEG, PNG, TIFF, VC-2, AVS (libxavs, libxavs2) |
| **NVIDIA NVENC (3)**       | H.264 (h264_nvenc), H.265 (hevc_nvenc), AV1 (av1_nvenc)                                                                                                                                                                                                                                                                                    |
| **Intel QSV (5)**          | H.264, H.265, MPEG-2, VP9, AV1                                                                                                                                                                                                                                                                                                             |
| **AMD AMF (3)**            | H.264, H.265, AV1                                                                                                                                                                                                                                                                                                                          |
| **VAAPI (6)**              | H.264, H.265, MJPEG, VP8, VP9, AV1                                                                                                                                                                                                                                                                                                         |
| **Apple VideoToolbox (4)** | H.264, H.265, ProRes, VP9                                                                                                                                                                                                                                                                                                                  |
| **Media Foundation (2)**   | H.264, H.265                                                                                                                                                                                                                                                                                                                               |

### Códecs de audio (27)

| Grupo             | Códecs                                                    |
| ----------------- | --------------------------------------------------------- |
| **AAC / MPEG**    | AAC (native, FDK), MP3 (LAME, libshine), MP2 (libtwolame) |
| **Dolby**         | AC-3, E-AC-3, TrueHD, DTS, MLP                            |
| **Sin pérdida**   | FLAC, ALAC, WavPack                                       |
| **Streaming**     | Vorbis, Opus, Speex, AMR-WB                               |
| **PCM**           | s16le, s24le, f32le, s16be, u8, A-law, Mu-law             |
| **Windows Media** | WMA v1, WMA v2                                            |
| **Otros**         | ADPCM IMA (WAV)                                           |

### Formatos de píxel (56)

| Grupo               | Formatos                                                                                |
| ------------------- | -------------------------------------------------------------------------------------- |
| **YUV 8-bit**       | yuv420p, yuv422p, yuv444p, yuv410p, yuv411p, yuv440p, yuvj420p, yuvj422p, yuvj444p     |
| **YUV 10-bit**      | yuv420p10le, yuv422p10le, yuv444p10le                                                  |
| **YUV 12-bit**      | yuv420p12le, yuv422p12le, yuv444p12le                                                  |
| **YUV 16-bit**      | yuv420p16le, yuv444p16le                                                               |
| **YUV Semi-planar** | nv12, nv21, nv16, nv20le                                                               |
| **YUV con Alpha**   | yuva420p, yuva422p, yuva444p, yuva420p10le, yuva444p10le, yuva444p16le                 |
| **RGB Empaquetado** | rgb24, bgr24, rgb0, bgr0, rgba, bgra, argb, abgr, rgb48le, bgr48le, rgba64le, bgra64le |
| **RGB Planar**      | gbrp, gbrp10le, gbrp12le, gbrp16le, gbrap, gbrap10le, gbrap16le                        |
| **Monocromo**       | gray, gray10le, gray12le, gray16le, grayf32le, ya8, ya16le                             |
| **HDR**             | p010le, p016le, x2rgb10le                                                              |

### Extensiones de archivo de entrada

| Categoría | Extensiones                                                                                                                                                                                                    |
| -------- | --------------------------------------------------------------------------------------------------------------------------------                                                                             |
| Vídeo    | `mp4`, `m4v`, `avi`, `mkv`, `mov`, `qt`, `flv`, `f4v`, `wmv`, `asf`, `webm`, `3gp`, `3g2`, `mpg`, `mpeg`, `mts`, `m2ts`, `ts`, `mxf`, `ogv`, `ogg`, `vob`, `divx`, `dv`, `rm`, `rmvb`, `h264`, `h265`, `hevc` |
| Audio    | `mp3`, `aac`, `wav`, `flac`, `ogg`, `opus`, `m4a`, `wma`, `alac`, `aiff`, `aif`, `au`, `caf`, `pcm`, `mid`, `midi`                                                                                            |
| Imagen   | `jpg`, `jpeg`, `png`, `webp`, `bmp`, `gif`, `tiff`, `tif`, `svg`, `ico`, `heic`, `heif`, `avif`, `ppm`, `pgm`, `pbm`, `xbm`                                                                                   |
| Subtítulos | `srt`, `ass`, `ssa`, `vtt`, `sub`, `idx`, `smi`                                                                                                                                                               |

## Utilidades de validación

| Función                      | Descripción                 | Formatos aceptados                                      |
| ---------------------------- | -------------------------- | ----------------------------------------------------- |
| `isValidTime(value)`         | Valida strings de tiempo     | `HH:MM:SS`, `HH:MM:SS.mmm`, segundos como número         |
| `isValidScale(value)`        | Valida resolución/escala | `WxH`, `W:H`, porcentaje `1%`–`999%`, número positivo |
| `isValidBitrate(value)`      | Valida strings de bitrate  | p. ej. `128k`, `1M`, `2000K`                            |
| `isInRange(value, min, max)` | Comprueba rango numérico       | Cualquier número finito                                     |

## Constantes de transcoder

| Constante                                         | Valor                                                                                                                                                             |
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
