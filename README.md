<div align="center">
  <img src="assets/banner.png" alt="EncodeX Logo" width="900" />
  <h3>FFmpeg power. Without the command line.</h3>
  <p><strong>EncodeX</strong> — the free, open-source <strong>FFmpeg GUI</strong> for Windows, macOS &amp; Linux.</p>
  <p style="font-size: 18px;">
    <a href="https://encodex.in/download"><strong>Download</strong></a> ·
    <a href="https://encodex.in">Website</a> ·
    <a href="https://encodex.in/docs/architecture">Documentation</a>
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

[English](./README.md) | [Deutsch](./docs/de/README.md) | [Español](./docs/es/README.md) | [Français](./docs/fr/README.md) | [हिन्दी](./docs/hi/README.md) | [Português](./docs/pt/README.md) | [简体中文](./docs/zh/README.md)

</div>

## 👋 Introduction

EncodeX brings the full power of **FFmpeg** to a modern, intuitive desktop app — no command line required. Convert video and audio between formats, extract music from videos, trim clips, compress images, and batch-process whole folders. Developer? The same engine is available headless through the **EncodeX CLI**.

Want to chain several operations together? The built-in **Workflows** editor lets you build a visual pipeline on a node canvas — transcode, remux, demux, cut, extract audio — and run the whole chain as one job.

Want an AI assistant to do the work? EncodeX also ships a built-in **MCP server**, so tools like Claude Desktop, Cursor, VS Code, and custom agents can convert and manage your media for you over the [Model Context Protocol](https://modelcontextprotocol.io) — still entirely on your own machine.

Conversion runs **locally on your computer** — no accounts, no media uploads, no watermarks, no subscriptions. The Copilot assistant contacts a cloud AI provider only if you configure one.

## Why EncodeX?

- ✅ **Free forever** — open source (MIT), no paid tier
- ✅ **Local conversion** — media is processed on your machine
- ✅ **No account, no sign-up**
- ✅ **Opt-out telemetry** — error reporting and usage analytics are on by default and can be turned off in Settings
- ✅ **No watermarks, no file-size limits, no ads**
- ✅ **FFmpeg powered** — 51 video codecs, 27 audio codecs, 56 pixel formats
- ✅ **Hardware acceleration** — NVIDIA, Intel, AMD, Apple Silicon for fast encodes
- ✅ **Batch processing** — convert whole folders at once
- ✅ **Visual workflows** — chain media operations on a node canvas and run them as one job
- ✅ **AI-ready MCP server** — drive EncodeX from Claude, Cursor, VS Code, and custom agents
- ✅ **Cross-platform** — Windows, macOS, and Linux (x64 and arm64)
- ✅ **56 locales** with RTL support

## ✨ Features

- **🔄 Media Conversion** — 51 video codecs, 27 audio codecs, 56 pixel formats with codec/bitrate/scale/quality controls
- **🔀 Workflows** — visual pipeline editor: a node canvas with 8 node kinds (input, transcode, extract audio, cut, remux, demux, compress image, output), per-node property forms that mirror the standalone pages, per-node progress in a run console, and a saved-definition library with JSON import/export
- **🌀 Rotation & Mirror** — Rotate videos and images 90°, 180°, or 270° clockwise and flip them horizontally or vertically; in stream-copy mode, MP4/MOV/MKV outputs store rotation as lossless metadata
- **🎛️ Conversion Profiles** — 115 pre-configured presets across 8 categories (YouTube, Instagram, TikTok, Apple, Android, ProRes, HLS, and more) with custom profile creation and recently-used tracking
- **⚡ Hardware Acceleration** — NVIDIA NVENC, Intel QSV, AMD AMF, VAAPI, Apple VideoToolbox, Media Foundation, auto-detected
- **✂️ Video Cutting** — Frame-accurate trimming with a built-in player (rawvideo + PCM pipes, Canvas + Web Audio) and zoomable timeline (waveform + thumbnail montage)
- **🤖 Copilot** — AI assistant page (`/copilot`) with 13 operations; AI provider is `rules` (offline, default), OpenAI, Anthropic, Gemini, or a local model
- **🎞️ Remux & Demux** — change containers with stream copy, add subtitles, audio, cover art, or chapters, or extract individual streams
- **🎛️ Video Filters** — 8 filter presets (crop, framerate, deinterlace, denoise, sharpen, color, grayscale, blur) plus custom filter chains
- **🧭 Getting Started** — dashboard card with six goals: Ask Copilot, Convert, Compress, Extract audio, Trim, Remux
- **📜 Terms & Conditions** — a first-run terms dialog gates the app
- **📋 Batch Queue** — Parallel processing (up to 4 concurrent jobs, default 1) with real-time progress, per-job errors, pause/resume, drag-and-drop reordering, job option editing, status filters, JSON export/import, and when-done power actions (shutdown/sleep/hibernate)
- **🧾 Logs** — In-app log viewer for both processes with level filtering, full-text search, an audit panel, `.txt` export, and a detach-into-own-window mode
- **Desktop notifications** - Opt-in OS/taskbar alerts for batch and mux queue completion/failure when the app is in the background, with click-to-focus and queue navigation.
- **🖼️ Image Compression** — JPEG/PNG/WebP/BMP/GIF/TIFF with quality/scale, EXIF viewer, RGB/luma histograms
- **🎵 Audio Extraction** — Any of 27 audio codecs from any video file
- **ℹ️ Media Info** — Full per-stream probe: codec, profile, resolution, color metadata, frame rate, etc.
- **⌨️ CLI Mode** — Headless scripting with subcommands (`convert`, `info`, `capabilities`, `compress`, `extract-audio`, `remux`, `demux`, `batch`)
- **🤖 MCP Server** — Built-in [Model Context Protocol](https://modelcontextprotocol.io) server: 36 model-visible tools, 3 resources, and 4 prompts over stdio (`encodex --mcp`), plus an optional embedded localhost HTTP endpoint (off by default) that adds 6 GUI-parity tools (live queue, preview, timeline, system info, updates, cancel all jobs) for 42 model-visible tools in total. Run one-off conversions or manage async jobs from Claude Desktop, Claude Code, Cursor, VS Code, or any MCP client
- **⚙️ 3 Transcoder Cores** — FFmpeg API (fluent-ffmpeg), FFmpeg CLI (child_process), BMF Framework
- **🌍 56 Locales** — with RTL support (Arabic, Hebrew)
- **⌨️ Keyboard Shortcuts** — 71 shortcuts in 11 help sections, with an in-app help dialog (`Ctrl+/`) that groups them by section
- **🔄 In-App Updates** — Checks GitHub Releases, downloads the platform installer when you ask (never installed automatically), real-time progress
- **🛡️ Error Handling** — 29 typed error codes, global snackbar, inline banners, React error boundaries
- **🌗 Dark/Light Theme** — System-aware with manual toggle, persistent preferences

See [docs/FEATURES.md](docs/FEATURES.md) for the full feature breakdown, supported formats, and codec lists.

> **New in `1.0.0-beta.13`:** the **Workflows** editor — a visual node canvas that chains transcode, remux, demux, cut, extract-audio and compress-image operations into one run, with per-node property forms, per-node progress, and saved definitions you can import and export. The Sentry and Aptabase backends are also gone: error capture, feature flags, AI Observability and application logs now all run through PostHog. For `1.0.0-beta.12` and earlier, see `1.0.0-beta.12`, `1.0.0-beta.10` and `1.0.0-beta.9`.

> **New in `1.0.0-beta.12`:** set one default output folder for all operations in Settings → General. It defaults to `Videos\EncodeX` on Windows and Linux, or `Movies/EncodeX` on macOS, with per-job overrides still available. For the beta.10 updater fix and earlier changes, see `1.0.0-beta.10` and `1.0.0-beta.9`.

## 📸 Screenshots

<div align="center">
  <img src="assets/marketting/dashboard_readme_asset.png" alt="Home Dashboard" width="800" />
  <p><strong>🏠 Home Dashboard</strong></p>
</div>

<table>
  <tr>
    <td align="center">
      <img src="assets/marketting/convert_readme_asset.png" alt="Media Conversion" /><br />
      <strong>🔄 Media Conversion</strong>
    </td>
    <td align="center">
      <img src="assets/marketting/copilot_readme_asset.png" alt="Copilot" /><br />
      <strong>🤖 Copilot</strong>
    </td>
  </tr>
  <tr>
    <td align="center">
      <img src="assets/marketting/batch_queue_readme_asset.png" alt="Batch Queue" /><br />
      <strong>📋 Batch Queue</strong>
    </td>
    <td align="center">
      <img src="assets/marketting/cut_video_readme_asset.png" alt="Video Cutting" /><br />
      <strong>✂️ Video Cutting</strong>
    </td>
  </tr>
  <tr>
    <td align="center">
      <img src="assets/marketting/extract_audio_readme_asset.png" alt="Audio Extraction" /><br />
      <strong>🎵 Audio Extraction</strong>
    </td>
    <td align="center">
      <img src="assets/marketting/remux_readme_asset.png" alt="Remux" /><br />
      <strong>🔀 Remux</strong>
    </td>
  </tr>
  <tr>
    <td align="center">
      <img src="assets/marketting/demux_readme_asset.png" alt="Demux" /><br />
      <strong>🧩 Demux</strong>
    </td>
    <td align="center">
      <img src="assets/marketting/mux_queue_readme_asset.png" alt="Mux Queue" /><br />
      <strong>🎬 Mux Queue</strong>
    </td>
  </tr>
  <tr>
    <td align="center">
      <img src="assets/marketting/logs_readme_asset.png" alt="Logs" /><br />
      <strong>🧾 Logs</strong>
    </td>
    <td align="center">
      <img src="assets/marketting/settings_readme_asset.png" alt="Settings" /><br />
      <strong>⚙️ Settings</strong>
    </td>
  </tr>
</table>

## 💻 CLI Usage

Simple enough for everyday users. Powerful enough for developers. The GUI and CLI share the same engine:

```bash
encodex convert input.mp4 output.avi --video-codec libx265 --audio-codec aac
encodex info input.mp4 --json
encodex compress photo.png -f jpg -q 30
encodex extract-audio input.mp4
encodex batch 'videos/**/*.mov' --concurrency 2 --output-dir converted

# Run as an MCP server for AI assistants and automation
encodex --mcp
```

See [docs/CLI.md](docs/CLI.md) for all subcommands, options, and exit codes.

## 📥 Downloads

Pre-built installers are available on the [Releases](https://github.com/Sandeepv68/EncodeX/releases) page — or the friendly version at **[encodex.in/download](https://encodex.in/download)**.

### macOS

> EncodeX releases are not code-signed and not notarized (no Apple Developer account). macOS Gatekeeper will block the app on first open.

**Option 1 — Right-click to open:**

1. Right-click (or Control-click) the EncodeX app and select **Open**
2. Click **Open** in the confirmation dialog

**Option 2 — Remove quarantine via Terminal:**

```bash
xattr -cr /Applications/EncodeX.app
```

### Windows

Download the `.exe` installer from the [Releases](https://github.com/Sandeepv68/EncodeX/releases) page and run it.

> EncodeX releases are not code-signed, so Windows SmartScreen may show a "Windows protected your PC" warning with an "Unknown publisher" message. This is expected and does not mean the download is corrupt.

**To run the installer:**

1. Click **More info** in the SmartScreen warning
2. Click **Run anyway**

SmartScreen cannot confirm who published the file, because there is no code signature on the build.

### Linux

Download the `.AppImage` installer from the [Releases](https://github.com/Sandeepv68/EncodeX/releases) page and run it.

## 📌 Prerequisites (for contributors)

- [Node.js](https://nodejs.org/) 22+
- [FFmpeg](https://ffmpeg.org/) — bundled via `ffmpeg-static`; falls back to system `ffmpeg` if the bundled binary is unavailable

## 🚀 Install (from source)

```bash
npm install
```

## 🧑‍💻 Development

```bash
# Start Vite dev server + tsc watch (no Electron window)
npm run dev

# Full dev environment with Electron window
npm run electron:dev

# Quick start (compile main/preload, then launch with Vite renderer)
npm run dev:start
```

`npm run dev` starts two processes concurrently:

1. **Vite** — serves the React renderer on `http://localhost:5173` with HMR
2. **tsc** — watches and compiles the main process TypeScript to `dist/main/`

`npm run electron:dev` waits for Vite to be ready, compiles both main and preload, then launches Electron with the `--dev` flag pointing at the Vite dev server URL. DevTools open automatically.

`npm run dev:start` compiles the main and preload TypeScript once, then runs the Vite renderer and Electron concurrently. It does not run the production `build` pipeline.

## 🔨 Build

```bash
# Production build (renderer + main + preload)
npm run build

# Package for current platform (no installer)
npm run pack

# Create distributable installer
npm run dist
```

| Script                   | Description                                                 |
| ------------------------ | ----------------------------------------------------------- |
| `npm run dev:renderer`   | Vite dev server only                                        |
| `npm run dev:main`       | `tsc -p tsconfig.main.json --watch`                         |
| `npm run build:renderer` | Vite production build — outputs to `dist/renderer/`         |
| `npm run build:main`     | `tsc -p tsconfig.main.json` — outputs to `dist/main/`       |
| `npm run build:preload`  | `tsc -p tsconfig.preload.json` — outputs to `dist/preload/` |
| `npm run build`          | All three in sequence                                       |
| `npm run start`          | Launch compiled app from `dist/` via `electron .`           |
| `npm run electron:dev`   | Vite + Electron dev environment                             |
| `npm run dev:start`      | Compile main/preload, then launch with Vite renderer        |
| `npm run format`         | `prettier --write` on TypeScript/JS in `src`, `e2e`, `perf`, `scripts`, `bin`, and root |
| `npm run format:check`   | `prettier --check` on the same patterns                     |
| `npm run pack`           | Build + electron-builder `--dir`                            |
| `npm run dist`           | Build + electron-builder (NSIS/DMG/AppImage)                |

## 🧪 Testing

```bash
npm test           # Run unit tests (419 test/spec files under src/)
npm run test:watch
npm run test:coverage
npm run test:unit
npm run test:integration
npm run test:e2e   # Requires build
```

See [docs/TESTING.md](docs/TESTING.md) for the full test suite breakdown, test setup, and E2E specs.

## 🌐 Website & Docs

- **[encodex.in](https://encodex.in)** — product site, features tour, and release blog
- **Guides** — [FFmpeg GUI](https://encodex.in/ffmpeg-gui), [Video converter](https://encodex.in/video-converter), [Compressor](https://encodex.in/video-compressor), [Extract audio](https://encodex.in/extract-audio-from-video)

## 📚 Documentation

| Document | Description |
| -------- | ----------- |
| [docs/FEATURES.md](docs/FEATURES.md) | Features, supported media formats, codec tables, validation utilities |
| [docs/CLI.md](docs/CLI.md) | CLI usage, subcommands, all option tables, exit codes |
| [docs/MCP.md](docs/MCP.md) | MCP server tool catalogue, client configs, embedded HTTP server, security |
| [docs/TESTING.md](docs/TESTING.md) | Test suite, test setup, E2E specs |
| [docs/IPC.md](docs/IPC.md) | IPC channels, electronAPI bridge, all methods and events |
| [docs/PROJECT_STRUCTURE.md](docs/PROJECT_STRUCTURE.md) | Full directory tree with annotations |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Internal architecture overview and links to deep dives |
| [docs/ARCHITECTURE_PROCESSES.md](docs/ARCHITECTURE_PROCESSES.md) | Process model, build system, startup sequence, CLI mode |
| [docs/ARCHITECTURE_TRANSCODERS.md](docs/ARCHITECTURE_TRANSCODERS.md) | Transcoder abstraction, FFmpeg/BMF cores, hardware acceleration |
| [docs/ARCHITECTURE_RENDERER.md](docs/ARCHITECTURE_RENDERER.md) | Render tree, pages, stores, queue, player, i18n, theming |
| [docs/ANALYTICS.md](docs/ANALYTICS.md) | Usage analytics, event taxonomy, feature flags, consent |
| [docs/UPDATE_MANAGER.md](docs/UPDATE_MANAGER.md) | In-app update manager implementation details |
| [Wiki](https://github.com/Sandeepv68/EncodeX/wiki) | Community wiki (mirrors the docs in a browsable form) |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Contribution guidelines |
| [SECURITY.md](SECURITY.md) | Vulnerability reporting |
| [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) | Code of conduct |

## 🧰 Tech Stack

<p align="center"><img src="assets/stack.png" alt="EncodeX tech stack"></p>

## 🤝 Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines. All contributions are welcome — please open an issue first for significant changes.

This project is governed by a [Code of Conduct](CODE_OF_CONDUCT.md).

## 🔒 Security

Report security vulnerabilities to the project maintainers via the security advisory process. See [SECURITY.md](SECURITY.md).

## 📄 License

MIT