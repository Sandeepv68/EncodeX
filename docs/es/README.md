<div align="center">

<!-- drift: shortcuts=71 shortcut-sections=11 locales=56 locale-subtags=36 -->
  <img src="../../assets/banner.png" alt="Logotipo de EncodeX" width="900" />
  <h3>El poder de FFmpeg. Sin la línea de comandos.</h3>
  <p><strong>EncodeX</strong> — la interfaz gráfica de <strong>FFmpeg</strong> gratuita y de código abierto para Windows, macOS y Linux.</p>
  <p style="font-size: 18px;">
    <a href="https://encodex.in/download"><strong>Descargar</strong></a> ·
    <a href="https://encodex.in">Sitio web</a> ·
    <a href="https://encodex.in/docs/architecture">Documentación</a>
  </p>
</div>

<div align="center">

[![Ask DeepWiki](https://img.shields.io/badge/Ask_DeepWiki-10B981?style=for-the-badge)](https://deepwiki.com/Sandeepv68/EncodeX)
![CI](https://img.shields.io/github/actions/workflow/status/Sandeepv68/EncodeX/ci.yml?style=for-the-badge)
[![codecov](https://img.shields.io/codecov/c/github/Sandeepv68/EncodeX?style=for-the-badge&token=UVW4DMY7CB)](https://codecov.io/gh/Sandeepv68/EncodeX)
![License](https://img.shields.io/github/license/Sandeepv68/EncodeX?style=for-the-badge)
![Release](https://img.shields.io/github/v/release/Sandeepv68/EncodeX?style=for-the-badge)
![Downloads](https://img.shields.io/github/downloads/Sandeepv68/EncodeX/total?style=for-the-badge&logo=github&logoColor=white)
![Stars](https://img.shields.io/github/stars/Sandeepv68/EncodeX?style=for-the-badge)
![Forks](https://img.shields.io/github/forks/Sandeepv68/EncodeX?style=for-the-badge)
![Watchers](https://img.shields.io/github/watchers/Sandeepv68/EncodeX?style=for-the-badge)
![Issues](https://img.shields.io/github/issues/Sandeepv68/EncodeX?style=for-the-badge)
![Pull Requests](https://img.shields.io/github/issues-pr/Sandeepv68/EncodeX?style=for-the-badge)
![Last Commit](https://img.shields.io/github/last-commit/Sandeepv68/EncodeX?style=for-the-badge)
![Contributors](https://img.shields.io/github/contributors/Sandeepv68/EncodeX?style=for-the-badge)
![Repo Size](https://img.shields.io/github/repo-size/Sandeepv68/EncodeX?style=for-the-badge)
![Languages](https://img.shields.io/github/languages/count/Sandeepv68/EncodeX?style=for-the-badge)
![Top Language](https://img.shields.io/github/languages/top/Sandeepv68/EncodeX?style=for-the-badge)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Electron](https://img.shields.io/badge/Electron-47848F?style=for-the-badge&logo=electron&logoColor=white)
![React](https://img.shields.io/badge/React-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![MUI](https://img.shields.io/badge/MUI-007FFF?style=for-the-badge&logo=mui&logoColor=white)
![FFmpeg](https://img.shields.io/badge/FFmpeg-007808?style=for-the-badge&logo=ffmpeg&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-6E9F18?style=for-the-badge&logo=vitest&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js%2022-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen?style=for-the-badge)

</div>

<div align="center">

[English](../../README.md) | [Deutsch](../de/README.md) | [Español](./README.md) | [Français](../fr/README.md) | [हिन्दी](../hi/README.md) | [Português](../pt/README.md) | [简体中文](../zh/README.md)

</div>

## 👋 Introducción

EncodeX es la interfaz gráfica gratuita y de código abierto de FFmpeg que lleva todo su poder a una interfaz de escritorio moderna e intuitiva. Te permite convertir medios entre formatos, extraer audio, cortar vídeos y comprimir imágenes: todo a través de una interfaz limpia y receptiva con cola por lotes, aceleración por hardware, modo CLI y una internacionalización completa.

¿Quieres encadenar varias operaciones? El **editor de Workflows** integrado te permite construir un pipeline visual en un lienzo de nodos — transcodificar, remux, demux, recortar, extraer audio — y ejecutar toda la cadena como una sola tarea.

¿Quieres que un asistente de IA haga el trabajo? EncodeX también incluye un **servidor MCP** integrado, para que herramientas como Claude Desktop, Cursor, VS Code y agentes personalizados puedan convertir y gestionar tus archivos multimedia por ti mediante el [Model Context Protocol](https://modelcontextprotocol.io) — sin salir de tu propia máquina.

La conversión se ejecuta **en tu propio equipo** — sin cuentas, sin subidas de medios, sin marcas de agua, sin suscripciones. El asistente Copilot solo contacta con un proveedor de IA en la nube si tú lo configuras.

## ¿Por qué EncodeX?

- ✅ **Gratis para siempre** — código abierto (MIT), sin nivel de pago
- ✅ **Conversión local** — los medios se procesan en tu equipo
- ✅ **Sin cuenta, sin registro**
- ✅ **Telemetría de exclusión voluntaria** — activada por defecto; se puede desactivar en Ajustes con la opción «Datos de uso e informes de errores»
- ✅ **Sin marcas de agua, sin límites de tamaño de archivo, sin anuncios**
- ✅ **Potenciado por FFmpeg** — 51 códecs de vídeo, 27 códecs de audio, 56 formatos de píxel
- ✅ **Aceleración por hardware** — NVIDIA, Intel, AMD, Apple Silicon para codificaciones rápidas
- ✅ **Procesamiento por lotes** — convierte carpetas completas a la vez
- ✅ **Flujos de trabajo visuales** — encadena operaciones multimedia en un lienzo de nodos y ejecútalas como una sola tarea
- ✅ **Servidor MCP listo para IA** — usa EncodeX desde Claude, Cursor, VS Code y agentes personalizados
- ✅ **Multiplataforma** — Windows, macOS y Linux (x64 y arm64)
- ✅ **56 configuraciones regionales** con soporte RTL

## ✨ Características

- **🔄 Conversión multimedia** — 51 códecs de vídeo, 27 códecs de audio, 56 formatos de píxel con controles de códec/bitrate/escala/calidad
- **🔀 Workflows** — editor de pipelines visuales: un lienzo de nodos con 8 tipos de nodo (entrada, transcodificación, extracción de audio, recorte, remux, demux, compresión de imagen, salida), formularios de propiedades por nodo que reflejan las páginas independientes, progreso por nodo en una consola de ejecución y una biblioteca de definiciones guardadas con importación/exportación JSON
- **🌀 Rotación y espejo** — Rota vídeos e imágenes 90°, 180° o 270° en el sentido de las agujas del reloj y reflejalos horizontal o verticalmente; en el modo de copia de flujo, las salidas MP4/MOV/MKV guardan la rotación como metadatos sin pérdida de calidad
- **🎛️ Perfiles de conversión** — 115 preconfiguraciones en 8 categorías (YouTube, Instagram, TikTok, Apple, Android, ProRes, HLS y más) con creación de perfiles personalizados y seguimiento de uso reciente
- **⚡ Aceleración por hardware** — NVIDIA NVENC, Intel QSV, AMD AMF, VAAPI, Apple VideoToolbox, Media Foundation
- **✂️ Corte de vídeo** — Recorte con precisión de fotograma gracias a un reproductor integrado (conductos rawvideo + PCM, Canvas + Web Audio) y una línea de tiempo ampliable (onda de forma + montaje de miniaturas)
- **🤖 Copilot** — página de asistente IA (`/copilot`) con 13 operaciones; el proveedor de IA es `rules` (sin conexión, por defecto), OpenAI, Anthropic, Gemini o un modelo local
- **🎞️ Remux y Demux** — cambia de contenedor con copia de flujo, añade subtítulos, audio, carátula o capítulos, o extrae flujos individuales
- **🎛️ Filtros de vídeo** — 8 preajustes de filtro (recorte, tasa de fotogramas, desentrelazado, reducción de ruido, nitidez, color, escala de grises, desenfoque) más cadenas de filtros personalizadas
- **🧭 Primeros pasos** — tarjeta del panel con seis objetivos: Preguntar a Copilot, Convertir, Comprimir, Extraer audio, Recortar y Remux
- **📜 Términos y condiciones** — un diálogo de términos en el primer inicio bloquea la aplicación
- **📋 Cola por lotes** — Procesamiento en paralelo (hasta 4 tareas simultáneas, 1 por defecto) con progreso en tiempo real, errores por tarea, pausa/reanudación, reordenamiento por arrastrar y soltar, edición de opciones de tarea, filtros por estado, exportación/importación JSON y acciones de energía al terminar (apagado/suspensión/hibernación)
- **🧾 Registros** — visor de registros en la aplicación para ambos procesos con filtro por nivel, búsqueda de texto completo, un panel de auditoría, exportación a `.txt` y un modo para desacoplar en su propia ventana
- **🖼️ Compresión de imágenes** — JPEG/PNG/WebP/BMP/GIF/TIFF con calidad/escala, visor EXIF, histogramas RGB/luma
- **🎵 Extracción de audio** — Cualquiera de los 27 códecs de audio a partir de cualquier archivo de vídeo
- **ℹ️ Información multimedia** — Sondeo completo por flujo: códec, perfil, resolución, metadatos de color, frecuencia de fotogramas, etc.
- **⌨️ Modo CLI** — Scripting sin interfaz gráfica con subcomandos (`convert`, `info`, `capabilities`, `compress`, `extract-audio`, `remux`, `demux`, `batch`)
- **🤖 Servidor MCP** — servidor [Model Context Protocol](https://modelcontextprotocol.io) integrado: 36 herramientas visibles para el modelo, 3 recursos y 4 prompts mediante stdio (`encodex --mcp`), además de un endpoint HTTP local opcional (desactivado por defecto) que añade 6 herramientas de paridad con la GUI (cola en vivo, vista previa, línea de tiempo, información del sistema, actualizaciones, cancelar todos los trabajos) para un total de 42 herramientas visibles para el modelo. Ejecuta conversiones puntuales o gestiona trabajos asíncronos desde Claude Desktop, Claude Code, Cursor, VS Code o cualquier cliente MCP
- **⚙️ 3 núcleos de transcodificación** — API de FFmpeg (fluent-ffmpeg), CLI de FFmpeg (child_process), plataforma BMF
- **🌍 56 configuraciones regionales** — con soporte RTL (árabe, hebreo)
- **⌨️ Atajos de teclado** — 71 atajos en 11 secciones de ayuda, con un diálogo de ayuda integrado (`Ctrl+/`) que los agrupa por sección
- **🔔 Blips de actividad** — Indicadores de navegación en vivo con ventanas emergentes al pasar el cursor que muestran el progreso de cada tarea de un vistazo
- **🛡️ Confirmación de cierre** — Advierte antes de cerrar la ventana mientras haya tareas en ejecución
- **🎉 Huevos de pascua** — Logotipos temáticos de la aplicación en fechas especiales
- **🔄 Actualizaciones integradas** — Comprueba las versiones de GitHub Releases, descarga el instalador de la plataforma cuando lo solicites (nunca se instala automáticamente), progreso en tiempo real
- **🛡️ Manejo de errores** — 29 códigos de error tipados, snackbar global, banners integrados, limites de error de React
- **🌗 Tema oscuro/claro** — Consciente del sistema con conmutador manual y preferencias persistentes

Consulta [Referencia de características](./features-reference.md) para conocer el desglose completo de las características, los formatos compatibles y las listas de códecs.

> **Nuevo en `1.0.0-beta.13`:** el **editor de Workflows** — un lienzo de nodos visual que encadena operaciones de transcodificación, remux, demux, recorte, extracción de audio y compresión de imágenes en una sola ejecución, con formularios de propiedades por nodo, progreso por nodo y definiciones guardadas que puedes importar y exportar. Los backends de Sentry y Aptabase también han desaparecido: la captura de errores, las feature flags, AI Observability y los registros de la aplicación ahora pasan todos por PostHog. Para `1.0.0-beta.12` y anteriores, consulta `1.0.0-beta.12`, `1.0.0-beta.10` y `1.0.0-beta.9`.

## 📸 Capturas de pantalla

<div align="center">
  <img src="../../assets/marketting/dashboard_readme_asset.png" alt="Panel principal" width="800" />
  <p><strong>🏠 Panel principal</strong></p>
</div>

<table>
  <tr>
    <td align="center">
      <img src="../../assets/marketting/convert_readme_asset.png" alt="Conversión multimedia" /><br />
      <strong>🔄 Conversión multimedia</strong>
    </td>
    <td align="center">
      <img src="../../assets/marketting/copilot_readme_asset.png" alt="Copilot" /><br />
      <strong>🤖 Copilot</strong>
    </td>
  </tr>
  <tr>
    <td align="center">
      <img src="../../assets/marketting/batch_queue_readme_asset.png" alt="Cola por lotes" /><br />
      <strong>📋 Cola por lotes</strong>
    </td>
    <td align="center">
      <img src="../../assets/marketting/cut_video_readme_asset.png" alt="Corte de vídeo" /><br />
      <strong>✂️ Corte de vídeo</strong>
    </td>
  </tr>
  <tr>
    <td align="center">
      <img src="../../assets/marketting/extract_audio_readme_asset.png" alt="Extracción de audio" /><br />
      <strong>🎵 Extracción de audio</strong>
    </td>
    <td align="center">
      <img src="../../assets/marketting/remux_readme_asset.png" alt="Remux" /><br />
      <strong>🔀 Remux</strong>
    </td>
  </tr>
  <tr>
    <td align="center">
      <img src="../../assets/marketting/demux_readme_asset.png" alt="Demux" /><br />
      <strong>🧩 Demux</strong>
    </td>
    <td align="center">
      <img src="../../assets/marketting/mux_queue_readme_asset.png" alt="Cola de multiplexación" /><br />
      <strong>🎬 Cola de multiplexación</strong>
    </td>
  </tr>
  <tr>
    <td align="center">
      <img src="../../assets/marketting/logs_readme_asset.png" alt="Registros" /><br />
      <strong>🧾 Registros</strong>
    </td>
    <td align="center">
      <img src="../../assets/marketting/settings_readme_asset.png" alt="Ajustes" /><br />
      <strong>⚙️ Ajustes</strong>
    </td>
  </tr>
</table>

## 📌 Requisitos previos

- [Node.js](https://nodejs.org/) 22+
- [FFmpeg](https://ffmpeg.org/) — incluido a través de `ffmpeg-static` y `ffprobe-static` (binarios precompilados); recurre al `ffmpeg` del sistema si el binario incluido no está disponible

## 📥 Descargas

Los instaladores precompilados están disponibles en la página de [Releases](https://github.com/Sandeepv68/EncodeX/releases).

### macOS

> Las versiones de EncodeX no están firmadas con código ni notarizadas (sin cuenta de desarrollador de Apple). Gatekeeper de macOS bloqueará la aplicación en la primera apertura.

**Opción 1 — Clic derecho para abrir:**

1. Haz clic derecho (o Control-clic) en la aplicación EncodeX y selecciona **Abrir**
2. Haz clic en **Abrir** en el diálogo de confirmación

**Opción 2 — Elimina la cuarentena mediante Terminal:**

```bash
xattr -cr /Applications/EncodeX.app
```

### Windows

Descarga el instalador `.exe` desde la página de [Releases](https://github.com/Sandeepv68/EncodeX/releases) y ejecútalo.

> Las versiones de EncodeX no están firmadas con código, por lo que Windows SmartScreen puede mostrar una advertencia de "Windows protected your PC" con el mensaje "Editor desconocido". Es algo previsto y no significa que la descarga esté dañada.

**Para ejecutar el instalador:**

1. Haz clic en **Más información** en la advertencia
2. Haz clic en **Ejecutar de todas formas**

SmartScreen no puede confirmar el editor, porque la compilación no lleva ninguna firma de código.

### Linux

Descarga el instalador `.AppImage` desde la página de [Releases](https://github.com/Sandeepv68/EncodeX/releases) y ejecútalo.

## 🚀 Instalación (desde el código fuente)

```bash
npm install
```

## 🧑‍💻 Desarrollo

```bash
# Inicia el servidor de desarrollo de Vite + observador de tsc (sin ventana de Electron)
npm run dev

# Entorno de desarrollo completo con ventana de Electron
npm run electron:dev

# Inicio rápido (compila y luego ejecuta)
npm run dev:start
```

`npm run dev` inicia dos procesos de forma concurrente:

1. **Vite** — sirve el renderizador de React en `http://localhost:5173` con HMR
2. **tsc** — observa y compila el TypeScript del proceso principal en `dist/main/`

`npm run electron:dev` espera a que Vite esté listo, compila tanto el proceso principal como el preload y luego inicia Electron con la bandera `--dev` apuntando a la URL del servidor de desarrollo de Vite. DevTools se abre automáticamente.

## 🔨 Compilación

```bash
# Compilación de producción (renderizador + principal + preload)
npm run build

# Empagueta para la plataforma actual (sin instalador)
npm run pack

# Crea el instalador distribuible
npm run dist
```

| Script                   | Descripción                                                  |
| ------------------------ | ------------------------------------------------------------ |
| `npm run dev:renderer`   | Solo el servidor de desarrollo de Vite                       |
| `npm run dev:main`       | `tsc -p tsconfig.main.json --watch`                          |
| `npm run build:renderer` | Compilación de producción de Vite: salida en `dist/renderer/` |
| `npm run build:main`     | `tsc -p tsconfig.main.json` — salida en `dist/main/`         |
| `npm run build:preload`  | `tsc -p tsconfig.preload.json` — salida en `dist/preload/`   |
| `npm run build`          | Los tres en secuencia                                        |
| `npm run start`          | Ejecuta la aplicación compilada desde `dist/` mediante `electron .` |
| `npm run electron:dev`   | Entorno de desarrollo de Vite + Electron                     |
| `npm run dev:start`      | Compila y luego ejecuta                                      |
| `npm run format`         | `prettier --write` sobre TypeScript/JS en `src`, `e2e`, `perf`, `scripts`, `bin` y la raíz |
| `npm run format:check`   | `prettier --check` sobre los mismos patrones                 |
| `npm run pack`           | Compila + electron-builder `--dir`                           |
| `npm run dist`           | Compila + electron-builder (NSIS/DMG/AppImage)               |

## 💻 Uso de la CLI

Compila primero y luego invoca a través de `encodex`:

```bash
encodex convert input.mp4 output.avi --video-codec libx265 --audio-codec aac
encodex info input.mp4 --json
encodex compress photo.png -f jpg -q 30
encodex extract-audio input.mp4
encodex batch 'videos/**/*.mov' --concurrency 2 --output-dir converted

# Ejecutar como servidor MCP para asistentes de IA y automatización
encodex --mcp
```

Consulta [Uso de la CLI](./cli.md) para conocer todos los subcomandos, opciones y ejemplos.

## 🧪 Pruebas

```bash
npm test           # Ejecuta las pruebas unitarias (419 archivos de prueba/spec en src/)
npm run test:watch
npm run test:coverage
npm run test:unit
npm run test:integration
npm run test:e2e   # Requiere compilación previa
```

Consulta [Pruebas](./testing.md) para conocer el desglose completo de la suite de pruebas, la configuración de las pruebas y las especificaciones E2E.

## 📚 Documentación

| Documento | Descripción |
| --------- | ----------- |
| [Referencia de características](./features-reference.md) | Características, formatos multimedia compatibles, tablas de códecs, utilidades de validación |
| [Uso de la CLI](./cli.md) | Uso de la CLI, subcomandos, tablas de todas las opciones, códigos de salida |
| [Servidor MCP](../MCP.md) | Catálogo de herramientas del servidor MCP, configuraciones de cliente, servidor HTTP integrado, seguridad |
| [Pruebas](./testing.md) | Suite de pruebas, configuración de las pruebas, especificaciones E2E |
| [Canales IPC](./ipc.md) | Canales IPC, puente electronAPI, todos los métodos y eventos |
| [Estructura del proyecto](./project-structure.md) | Árbol de directorios completo con anotaciones |
| [Resumen de la arquitectura](./architecture.md) | Panorama de la arquitectura interna y enlaces a análisis detallados |
| [Arquitectura de procesos](./architecture-processes.md) | Modelo de procesos, sistema de compilación, secuencia de inicio, modo CLI |
| [Arquitectura de transcodificadores](./architecture-transcoders.md) | Abstracción de transcodificador, núcleos FFmpeg/BMF, aceleración por hardware |
| [Arquitectura del renderizador](./architecture-renderer.md) | Árbol de renderizado, páginas, almacenes, cola, reproductor, i18n, temas |
| [Analíticas](../ANALYTICS.md) | Análisis de uso, taxonomía de eventos, feature flags, consentimiento |
| [Gestor de actualizaciones](./update-manager.md) | Detalles de implementación del gestor de actualizaciones integrado |
| [Wiki](https://github.com/Sandeepv68/EncodeX/wiki) | Wiki de la comunidad (refleja los documentos en un formato navegable) |
| [Sitio de documentación](https://encodex.in/es/) | Sitio de VitePress con recorrido por las características, guías y blog de versiones |
| [Contribuir](./CONTRIBUTING.md) | Guía de contribuciones |
| [Seguridad](../../SECURITY.md) | Reporte de vulnerabilidades |
| [Código de conducta](../../CODE_OF_CONDUCT.md) | Código de conducta |

## 🧰 Pila tecnológica

<p align="center"><img src="../../assets/stack.png" alt="Pila tecnológica de EncodeX"></p>

## 🤝 Contribuir

Consulta [Contribuir](./CONTRIBUTING.md) para conocer las guías. Todas las contribuciones son bienvenidas: abre primero una incidencia para los cambios significativos.

Este proyecto se rige por un [Código de conducta](../../CODE_OF_CONDUCT.md).

## 🔒 Seguridad

Reporta las vulnerabilidades de seguridad a los mantenedores del proyecto mediante el proceso de asesorías de seguridad. Consulta [Seguridad](../../SECURITY.md).

## 📄 Licencia

MIT