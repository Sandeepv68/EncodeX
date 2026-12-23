# 🚀 Installation

## 📌 Prerequisites

- [Node.js](https://nodejs.org/) 22+ (enforced via the `engines` field in `package.json`)
- [FFmpeg](https://ffmpeg.org/) — bundled via `ffmpeg-static`; falls back to system `ffmpeg` if the bundled binary is unavailable

## 📦 Install

```bash
npm install
```

This installs all dependencies including `ffmpeg-static` and `ffprobe-static`, which download platform-specific binaries during their postinstall scripts. The `prepare` hook also runs `npm run gen:posthog-config`, which bakes any configured PostHog credentials (if present in `.env`) into a git-ignored file under `src/main/generated/`.

## 📁 Output files

EncodeX suggests output paths in a shared folder: `C:\Users\<username>\Videos\EncodeX\` on Windows, `/home/<username>/Videos/EncodeX/` on Linux, and `/Users/<username>/Movies/EncodeX/` on macOS. Change it in **Settings → General → Output folder**; each job or batch can override it. The folder is created when you save the setting or first run a job that needs it.

## 🧑‍💻 Development

```bash
# Start Vite dev server + tsc watch (no Electron window)
npm run dev

# Full dev environment with Electron window
npm run electron:dev

# Quick start (build then launch)
npm run dev:start
```

`npm run dev` starts two processes concurrently:

1. **Vite** — serves the React renderer on `http://localhost:5173` with HMR
2. **tsc** — watches and compiles the main process TypeScript to `dist/main/`

`npm run electron:dev` waits for Vite to be ready, compiles both main and preload, then launches Electron with the `--dev` flag pointing at the Vite dev server URL. DevTools open automatically.

## 🔨 Build

```bash
# Production build (renderer + main + preload)
npm run build

# Package for current platform (no installer)
npm run pack

# Create distributable installer
npm run dist
```

The MCP server entry (`dist/mcp/index.js`) is produced by `npm run build:main` and shipped in the packaged app, so `encodex --mcp` works out of the box.

### Build Scripts

| Script                        | Description                                                 |
| ----------------------------- | ----------------------------------------------------------- |
| `npm run dev:renderer`        | Vite dev server only                                        |
| `npm run dev:main`            | `tsc -p tsconfig.main.json --watch`                         |
| `npm run build:renderer`      | Vite production build — outputs to `dist/renderer/`         |
| `npm run build:main`          | `tsc -p tsconfig.main.json` — outputs to `dist/main/`       |
| `npm run build:preload`       | `tsc -p tsconfig.preload.json` — outputs to `dist/preload/` |
| `npm run build`               | All three in sequence (after `gen:posthog-config`)          |
| `npm run start`               | Launch compiled app from `dist/` via `electron .`           |
| `npm run electron:dev`        | Vite + Electron dev environment                             |
| `npm run dev:start`           | Build then launch                                           |
| `npm run format`              | `prettier --write` on `src`, `e2e`, `perf`, `scripts`, `bin` |
| `npm run format:check`        | `prettier --check` on the same patterns                     |
| `npm run pack`                | Build + electron-builder `--dir`                            |
| `npm run dist`                | Build + electron-builder (NSIS/DMG/AppImage)                |
| `npm run icons:generate`      | Regenerate desktop icons from the app icon                  |
| `npm run gen:posthog-config`  | Bake the PostHog build config into `src/main/generated/`    |
| `npm run fetch:binaries`      | Download the platform ffmpeg/ffprobe binaries               |
| `npm run mcp`                 | Run the standalone MCP server (`node dist/mcp/index.js`)    |
| `npm run mcp:http`            | Run the standalone MCP HTTP transport (`dist/mcp/http-server.js`) |
| `npm run mcp:smoke`           | Smoke-test the standalone stdio MCP server                  |
| `npm run mcp:smoke:electron`  | Smoke-test `--mcp` through Electron (needs display/xvfb)    |
| `npm run mcp:full-test`       | Full MCP tool-catalogue regression run                      |
| `npm run audit:gate`          | Blocking dependency-audit gate (allowlist in `scripts/audit-allowlist.json`) |
| `npm run doc:drift`           | Verify documentation drift markers against the source tree  |
| `npm run docs:dev`            | VitePress dev server for the public site                    |
| `npm run docs:build`          | Build the public site                                       |

The [Testing page](Testing) covers the full testing script list; the [Contributing page](Contributing) covers lint/typecheck.

## 🧰 Tech Stack

| Layer      | Technology |
| ---------- | ---------- |
| Framework  | Electron 43 |
| UI         | React 19, MUI 9 |
| Routing    | react-router-dom 7 |
| State      | Zustand 5 |
| Build      | Vite 8, TypeScript 5 |
| Testing    | Vitest 4, Playwright |
| Media      | FFmpeg (bundled via ffmpeg-static) |
| i18n       | i18next (56 locales, 36 base language subtags) <!-- drift: locales=56 --> <!-- drift: locale-subtags=36 --> |
| AI         | @modelcontextprotocol/server + /node (MCP server) |
| Observability | PostHog (analytics, exceptions, feature flags, log export) |
