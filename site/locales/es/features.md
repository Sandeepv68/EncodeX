---
title: "Funciones — Conversión de vídeo, extracción de audio, recorte y más"
description: "Explora todas las funciones de EncodeX: convierte formatos de vídeo y audio, extrae MP3 de vídeo, recorta clips, comprime imágenes, procesa archivos por lotes, codificación con aceleración por hardware y un servidor MCP integrado para asistentes de IA."
---

# ¿Qué puede hacer EncodeX?

EncodeX es una aplicación gratuita para tu computadora que resuelve problemas comunes de archivos en pocos clics:

- **Cambiar el formato de un vídeo** para que se reproduzca en cualquier dispositivo
- **Extraer el audio de un vídeo** y guardarlo como MP3
- **Recortar un vídeo** conservando solo lo que te interesa
- **Reducir el peso de las fotos** para enviarlas o subirlas fácilmente

Funciona en Windows, Mac y Linux, es completamente gratis y su interfaz está disponible en 56 localizaciones.

---

## Novedades en 1.0.0-beta.13

- **Flujos de trabajo visuales** — la función Automatizaciones ahora es un editor de pipelines: arrastra nodos al lienzo, conéctalos y ejecuta todo el grafo como un único trabajo, con progreso por nodo. Remux, Demux, Corte, Transcodificar y Extraer audio también están disponibles como nodos.
- **Un único backend de analítica** — las integraciones de Sentry y Aptabase han desaparecido. Los informes de errores, las banderas de funciones, la observabilidad de IA y los registros de la aplicación pasan ahora todos por PostHog, y la página de Logs ganó búsqueda de texto completo, un panel de auditoría y una exportación OpenTelemetry.
- **Un panel más acogedor** — las burbujas de *primeros pasos* estilo tarjeta de crédito guían a los nuevos usuarios por las herramientas principales, y un saludo rotatorio te recibe en una de cinco ubicaciones aleatorias antes de fijarse en tu idioma.
- **Un poco de pulido** — el diálogo de atajos de la aplicación (`Ctrl+/`) muestra ahora un icono por sección.

## Novedades en 1.0.0-beta.12

- **Una carpeta de salida para todo** — elige en Configuración → General dónde guarda EncodeX los vídeos convertidos, el audio extraído, las imágenes comprimidas, los archivos remultiplexados y los resultados por lotes. Las ubicaciones predeterminadas son `Videos\EncodeX` en Windows y Linux, o `Movies/EncodeX` en macOS.
- **Sin configuración adicional** — EncodeX propone la ruta y crea la carpeta al guardar la configuración o ejecutar un trabajo. Puedes seguir eligiendo otra ubicación para cualquier trabajo.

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

## Cambiar formatos de vídeo y audio

<ThemeImage light="/images/convert.webp" dark="/images/convert_dark.webp" alt="Conversión multimedia" />

**El problema:** alguien te envió un vídeo, pero tu teléfono, TV o editor no lo abre.

**La solución:** arrastra el archivo a EncodeX, elige dónde quieres reproducirlo (o simplemente elige MP4, la opción segura) y pulsa Convertir. Eso es todo.

Puedes convertir entre prácticamente todos los formatos de vídeo y audio que encontrarás: MP4, MKV, AVI, MOV, WebM, MP3, WAV, FLAC y decenas más. Si no sabes qué elegir, los ajustes predeterminados son un gran punto de partida.

## Elige un perfil y listo

¿No quieres complicarte con los ajustes? EncodeX incluye 115 perfiles de conversión listos para usar, cada uno un preajuste para un caso concreto. ¿Exportar un vídeo para YouTube en 1080p? Hay un perfil para eso. ¿Un Reel de Instagram con el formato correcto? A un clic de distancia. ¿ProRes para un editor de vídeo? Resuelto.

Los perfiles están organizados en 8 categorías: Web y Social (YouTube, Instagram, TikTok, Facebook, X), Dispositivos (iPhone, iPad, Apple TV, Android, consolas de juego), Vídeo, Profesional (ProRes, DNxHR, CineForm y más), Streaming (HLS, DASH), Audio, Imágenes y Avanzado. Elige uno y todos los ajustes correctos se completan automáticamente: códec, bitrate, calidad, resolución y más. Después de aplicar un perfil, puedes modificar lo que quieras.

Si usas los mismos ajustes una y otra vez, guárdalos como tu propio perfil. Puedes crear, editar y eliminar perfiles personalizados, y EncodeX recuerda los 5 más usados recientemente para acceso rápido.

## Extraer solo el audio de un vídeo

<ThemeImage light="/images/extract_audio.webp" dark="/images/extract_audio_dark.webp" alt="Extracción de audio" />

¿Encontraste una clase, un podcast, una entrevista o un concierto en vídeo y solo quieres el sonido? Arrastra el vídeo, elige MP3 (u otro formato de audio) y obtendrás un archivo de música para escuchar en cualquier lugar.

Si un vídeo tiene varias pistas de audio (como idiomas distintos), puedes elegir cuál conservar. Al elegir una entrada se abre una vista previa `MediaPlayer` en paralelo para que puedas revisar el clip mientras decides.

## Recortar vídeos

<ThemeImage light="/images/cut_video.webp" dark="/images/cut_video_dark.webp" alt="Recorte de vídeo" />

Elimina las partes aburridas. EncodeX muestra el vídeo con una línea de tiempo debajo: arrastra los controles para marcar dónde empieza y termina la parte buena, revisa la vista previa y guarda.

Puedes acercar la línea de tiempo para ser preciso hasta una fracción de segundo, con miniaturas y ondas de sonido para ubicar el momento exacto.

## Reducir el tamaño de las fotos

<ThemeImage light="/images/image_compress.webp" dark="/images/image_compress_dark.webp" alt="Compresión de imágenes" />

Las fotos grandes son geniales... hasta que tienes que enviarlas. EncodeX reduce su tamaño para que pesen menos y suban más rápido, con una vista previa en vivo del resultado antes de guardar.

Compatible con los formatos habituales: JPG, PNG, WebP, GIF, BMP, TIFF y más. También puedes ver la información oculta de cada foto (ajustes de cámara, fecha, etc.).

## Rotar vídeos y corregir clips laterales

<ThemeImage light="/images/convert.webp" dark="/images/convert_dark.webp" alt="Rotación y espejo" />

¿Grabaste un vídeo con el móvil en la posición equivocada? EncodeX rota cualquier vídeo o foto 90°, 180° o 270° en el sentido de las agujas del reloj y lo refleja horizontal o verticalmente: clips laterales, selfies invertidos o vídeos verticales que quieres en horizontal se corrigen con un clic.

En modo de copia de flujos, para archivos MP4, MOV o MKV, la rotación se guarda como metadatos sin pérdida y sin recodificar. En todos los demás casos (otros formatos, espejo o una conversión normal), los fotogramas se recodifican. La rotación también funciona en la cola por lotes.

## Filtros de vídeo

Además de la rotación, EncodeX incluye 8 preajustes de filtros de vídeo: recorte, frecuencia de fotogramas, desentrelazado, reducción de ruido, nitidez, color, escala de grises y desenfoque. También puedes escribir una cadena de filtros personalizada para tener más control.

## Convertir muchos archivos a la vez

<ThemeImage light="/images/batch_process.webp" dark="/images/batch_process_dark.webp" alt="Cola por lotes" />

¿Tienes 50 vídeos? No los conviertas uno por uno. Arrástralos todos a la cola y EncodeX los procesará automáticamente mostrando el progreso de cada archivo.

- Añade archivos mientras funciona
- Pausa, reanuda o cancela cuando quieras
- Reordena la lista arrastrando
- Se avisa al terminar — o apaga, suspende o hiberna la computadora automáticamente al acabar la cola

## Remux y demux

¿Necesitas otro contenedor, no otra codificación? **Remux** copia los flujos existentes a un contenedor nuevo (por ejemplo, de MP4 a MKV) y puede añadir subtítulos, pistas de audio extra, carátula o capítulos. **Demux** hace lo contrario: extrae flujos individuales de vídeo, audio o subtítulos de un archivo, con conversión opcional para cada uno.

En cuanto eliges una entrada, ambas páginas abren una vista previa `MediaPlayer` en paralelo, con tiradores para arrastrar y redimensionar, un botón ocultar/mostrar y un restablecimiento del diseño de la cabecera.

## Monta pipelines visualmente

Algunos trabajos tienen más de un paso: extrae el audio, recorta un fragmento y luego recodifícalo para la web. La página **Workflows** te permite construir eso como un grafo: arrastra un nodo de entrada, las operaciones que necesites y un nodo de salida al lienzo, conéctalos y configura cada paso con los mismos controles que ya conoces de cada página.

- **Ocho tipos de nodo** — entrada, transcodificar, extraer audio, cortar, remux, demux, comprimir imagen, salida
- **Ajustes por paso** — cada nodo expone las opciones de su propia página, incluidos perfiles de conversión para transcodificar y un selector de flujos para remux y demux
- **Una consola de ejecución en vivo** — problemas de validación, progreso por nodo, historial de ejecuciones y la posibilidad de cancelar o repetir en cualquier momento
- **Definiciones guardadas** — guarda tus pipelines en una biblioteca que puedes duplicar, borrar, importar y exportar como JSON portátil

## Pregunta a Copilot

La página **Copilot** integrada convierte una petición en lenguaje sencillo en trabajos de EncodeX. Puede poner en cola conversiones, remux, demux, extracción de audio, compresión de imágenes y recortes de vídeo, y puede analizar, resumir o traducir medios. Funciona sin conexión de forma predeterminada con un enrutador de reglas integrado. Opcionalmente puedes conectar OpenAI, Anthropic, Gemini o un modelo local.

## Deja que un asistente de IA trabaje

EncodeX incluye un **servidor MCP** integrado — el estándar abierto [Model Context Protocol](https://modelcontextprotocol.io) que permite a los asistentes de IA usar tus aplicaciones. Conecta Claude Desktop, Claude Code, Cursor, VS Code o cualquier cliente compatible con MCP, y simplemente pide en lenguaje sencillo: convertir un archivo, extraer audio, comprimir una carpeta de fotos o consultar un trabajo por lotes.

Hay dos formas de conectarte:

- **Servidor stdio independiente** — ejecuta `encodex --mcp` (o `node dist/mcp/index.js`). Ideal para apps de IA de escritorio que inician un servidor bajo demanda.
- **Servidor local integrado** — actívalo en **Ajustes → Servidor MCP** mientras la GUI está en ejecución y apunta los clientes a `http://127.0.0.1:8765/mcp`. Este modo añade herramientas de cola en vivo, vista previa, línea de tiempo, sistema y actualizaciones sobre el mismo núcleo.

El servidor independiente expone **36 herramientas**; el integrado expone **42** (las mismas 36 más 6 herramientas de GUI). Ambos también ofrecen **3 recursos** (perfiles, capacidades, códecs) y **4 plantillas de prompt** (convertir vídeo, extraer audio, comprimir imagen, convertir por lotes). Las conversiones se ejecutan de forma asíncrona, así un asistente puede iniciar un trabajo largo y consultar su estado más tarde.

### Privado y seguro por diseño

- El servidor integrado se vincula solo a `127.0.0.1` — nunca es accesible desde otros equipos.
- Las peticiones de origen cruzado se rechazan salvo que vengan de la app local.
- Un token de acceso opcional puede exigir autenticación en cada petición.
- Tus archivos multimedia nunca se suben a ningún sitio; todo se ejecuta en tu propia máquina.

[Leer la documentación del servidor MCP →](/es/docs/cli#mcp-server-mode)

## Espiar dentro de cualquier archivo

<ThemeImage light="/images/media_info.webp" dark="/images/media_info_dark.webp" alt="Información multimedia" />

¿Curioso por un archivo? EncodeX te lo cuenta todo en términos claros: duración, resolución (por ejemplo 1080p), tamaño, fotogramas por segundo, canales de audio y más. Útil cuando un archivo no se reproduce y quieres saber por qué.

## Velocidad sin esfuerzo

En computadoras con una GPU compatible, EncodeX detecta los codificadores de hardware disponibles (NVIDIA NVENC, Intel Quick Sync, AMD AMF, VAAPI en Linux o Apple VideoToolbox) y los usa para vídeo. No tienes que configurar nada. La codificación por hardware se aplica solo a vídeo; las conversiones solo de audio se ejecutan por software.

## Se adapta a ti

- **Modo claro u oscuro** — sigue tu sistema o cámbialo manualmente
- **56 localizaciones** — español, francés, alemán, hindi, chino, japonés, árabe y hebreo (con diseño de derecha a izquierda)
- **Atajos de teclado** — para quien prefiere no usar el ratón
- **Te mantiene al día** — EncodeX consulta las versiones de GitHub y te avisa cuando hay una nueva. Tú eliges descargarla e instalarla, o instalarla en el próximo reinicio. Las actualizaciones no se instalan automáticamente.

## Privado por diseño

Todo ocurre en tu propia computadora y tus archivos nunca salen de ella. No hay cuentas ni subidas. Los informes de errores y los datos de uso están activados de forma predeterminada, usan eventos anónimos y categóricos, y se pueden desactivar en Ajustes.

Detrás de ellos solo queda PostHog: las antiguas integraciones de Sentry y Aptabase se eliminaron. Se registran 138 eventos de producto en 15 grupos, y nunca contienen contenido multimedia, nombres de archivo, rutas ni tamaños.

---

## Para los curiosos: bajo el capó

EncodeX funciona con [FFmpeg](https://ffmpeg.org), el motor probado detrás de muchas apps conocidas, envuelto en una interfaz amigable. Si disfrutas los detalles técnicos:

- Aceleración por hardware con NVIDIA NVENC, Intel QSV, AMD AMF, VAAPI, Apple VideoToolbox y Media Foundation
- Interfaz de línea de comandos para automatización
- Copia de flujos sin pérdida para cambiar contenedores sin recodificar

Los desarrolladores pueden consultar la [documentación técnica](/es/docs/architecture) o el código fuente en [GitHub](https://github.com/Sandeepv68/EncodeX).

<RelatedConversions slug="features" />
