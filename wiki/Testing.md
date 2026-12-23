# 🧪 Testing

## 📋 Commands

```bash
# Run all tests
npm test

# Watch mode
npm run test:watch

# With coverage report
npm run test:coverage

# Unit tests only (default Vitest run)
npm run test:unit

# Integration tests (builds main, then vitest.integration.config.ts)
npm run test:integration

# E2E tests (requires build; node env, 60s timeouts)
npm run test:e2e

# E2E with real FFmpeg conversion (no mocks)
npm run test:e2e:real

# E2E sub-suite used by CI (silent)
npm run test:e2e:ci

# Performance benchmarks (perf/vitest.perf.config.ts)
npm run perf
npm run perf:phase1   # conversion-benchmark + queue-concurrency + startup
npm run perf:phase2   # process-lifecycle + memory-leak + large-file
npm run perf:phase3   # ipc-overhead + cli-batch + extraction

# Generate synthetic media for perf/tests
npm run perf:generate-media
```

Coverage reports are generated in `coverage/`:

- `coverage/index.html` — browsable HTML
- `coverage/lcov.info` — LCOV for IDE integration

## ✅ Test Suite

The suite is run by Vitest 4 across **419 test/spec files** in `src/` (300 `*.test.ts`, 118 `*.test.tsx`, 1 `*.spec.tsx`), **43 test files** in `e2e/` (42 `*.spec.ts` plus one fixture test), and **12 performance suites** in `perf/`. <!-- drift:test-files=419 e2e-specs=35 --> Coverage uses the v8 provider.

Output-folder coverage includes per-OS defaults, persistence and creation in `src/main/__tests__/output-folder.test.ts`, IPC handlers in `src/main/ipc/__tests__/system.test.ts`, renderer path suggestions and settings hydration, MCP planner overrides, and the Settings/Convert E2E specs.

| Area                                      | What's Covered                                                                                                                                                                                             |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Shared (65 files)**                     | Error normalization, constants, codec/container mapping, validation, types, logger, IPC channel registry, estimation, progress, math, AI/copilot contracts, workflow definitions, video filters, remux utilities, audit |
| **Main (45 files)**                       | CLI entry, window lifecycle, encoder probing, queue semantics, process utilities, media binary resolution, power actions, preview cache, image/video preview generation, cli-logo, AI providers, analytics |
| **Main workflows (9 files)**              | Workflow runner and its branches, workflow store, temp-file handling, step executors (incl. `step-executors.demux`), event bus                                                             |
| **Main logs (2 files)**                   | Log hub and the detached logs window                                                                                                                          |
| **Main CLI**                              | CLI subcommand parsing, option handling, conversion/compress/remux/demux subcommands, utility functions, integration tests                                                                                 |
| **Main IPC (23 files)**                   | Per-channel IPC handlers, event broadcasting, error wrapping, system handlers, Copilot/AI/analytics/update, dev screenshot                                                                                 |
| **Main transcoders**                      | All three cores, hardware-acceleration flag building, ffprobe mapping, factory dispatch, transcoder interface contract                                                                                     |
| **Main player / queue / timeline**        | Rawvideo frame decoding, audio pipe, buffering, queue transfer, waveform extraction, thumbnail montage generation                                                                                          |
| **Main MCP (5 files)**                    | HTTP server (integration), GUI-parity tools, settings persistence                                                                                                                                          |
| **Standalone MCP (32 files)**             | Server wiring, the full tool catalogue (37 registrations), conversion-options mapping, job manager, safety/validation, STT/translation, stdio integration                                                  |
| **Preload (3 files)**                     | Full `electronAPI` bridge surface, every IPC method                                                                                                                                                        |
| **Renderer components (63 files)**        | Rendering, interactions, error states, accessibility for all shared UI components <!-- drift:renderer-component-tests=63 -->                                                                               |
| **Renderer workflow components (4 files)** | Workflow component branches, node properties, node fields, stream picker                                                                                          |
| **Renderer logs (1 file)**               | Detached logs window                                                                                                                                          |
| **Renderer hooks (14 files)**              | Conversion orchestration, error handling, form validation, media task lifecycle, RTL direction, keyboard shortcuts, AI connection                                                                          |
| **Renderer pages (15 files)**             | Full page flows: form state, validation, IPC invocation, settings persistence, Copilot, Remux/Demux, about/update                                                                                          |
| **Renderer stores (25 files)**            | Zustand store state transitions and persistence, terms gate, batch config, profiles, dismissed alerts, AI/audit/remux/demux                                                                                |
| **Renderer constants / utils (26 files)** | Formatting helpers, preview cache, easter egg dates, queue reorder logic, string/security/storage utils, shortcuts registry                                                                                |
| **Renderer app / misc**                   | App shell routing, color palette, session cleanup, terms debug spec                                                                                                                                        |
| **Integration**                           | Full pipeline: Error → `formatError` → store → display → clear; terms gate bootstrap; MCP stdio round-trip                                                                                                 |

## 🛠️ Test Setup

The test environment (`src/test-setup.ts`) provides:

- Mocked `useTranslation` from `react-i18next` with English key mapping and interpolation
- Mocked `electronAPI` on `globalThis` covering all IPC methods (including monitoring, analytics, MCP settings, AI settings, updates, and terms)
- Registers `@testing-library/jest-dom/vitest` matchers

## 🌐 E2E Tests

Vitest end-to-end tests live in `e2e/` (node environment, 60s timeouts), driving the packaged app through Playwright's Electron automation. The tree holds 43 test files in total: 35 `*.spec.ts` under `e2e/specs/`, 6 under `e2e/mcp/`, the root `e2e/cli.spec.ts`, and the `e2e/fixtures/__tests__/boot-budget.test.ts` fixture test. <!-- drift:e2e-specs=35 -->

| Spec File                                    | What's Covered                                                                                                                                                     |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `e2e/cli.spec.ts`                            | CLI mode: `--help`/`-h`, subcommands, legacy flat syntax, global flags                                                                                             |
| `e2e/specs/shell.spec.ts`                    | App shell: window title, `electronAPI` presence, all nav routes, drawer navigation, window controls, language menu                                                 |
| `e2e/specs/convert.spec.ts`                  | Convert page: file selection, output auto-suggestion, codec/bitrate/scale/pixel/transcoder options, lossless copy, conversion with progress, pause/resume, cancel  |
| `e2e/specs/batch.spec.ts`                    | Batch queue: empty state, add files via review dialog, queue events, live progress, cancel all, status filter, remove job, drag reorder, window close confirmation |
| `e2e/specs/audio-extract.spec.ts`            | Audio extraction: disabled button, video selection with audio streams, codec/bitrate changes, extraction with success toast                                        |
| `e2e/specs/image-compress.spec.ts`           | Image compression: dropzone, image selection with preview, format/quality/scale changes, compression with success toast                                            |
| `e2e/specs/media-info.spec.ts`               | Media info: video analysis (streams, codec details), image analysis (EXIF data)                                                                                    |
| `e2e/specs/settings.spec.ts`                 | Settings: theme cards, theme switching, always-on-top, launch-at-login, hwaccel mode persistence                                                                   |
| `e2e/specs/logs.spec.ts`                     | Logs: emit entries, level filtering, clear all, download with toast                                                                                                |
| `e2e/specs/video-cut.spec.ts`                | Video cut: disabled button, timeline + waveform + thumbnails, duration/end-time toggle, playhead scrubbing, cut with progress, cancel, clear form                  |
| `e2e/specs/profiles.spec.ts`                 | Conversion profiles: built-in catalogue, category navigation, profile application, custom profile create/edit/persist                                              |
| `e2e/specs/terms-gate.spec.ts`               | Terms & Conditions gate: first-run dialog, accept persists, reject quits                                                                                           |
| `e2e/specs/real-convert.spec.ts`             | Tier B (real): actual FFmpeg conversion without mocks (gated behind `E2E_REAL=1`)                                                                                  |
| `e2e/specs/about.spec.ts`                    | About page: version, update check, links                                                                                                                           |
| `e2e/specs/a11y.spec.ts`                     | Accessibility checks across pages                                                                                                                                  |
| `e2e/specs/boot-budget.spec.ts`              | Startup performance budget                                                                                                                                         |
| `e2e/specs/cli-hostile.spec.ts`              | CLI handling of hostile/oversized input                                                                                                                            |
| `e2e/specs/copilot.spec.ts`                  | Copilot: chat, plan review, provider gating                                                                                                                        |
| `e2e/specs/copilot-saved-chats.spec.ts`      | Saved Copilot chat persistence                                                                                                                                     |
| `e2e/specs/copilot-mcp-views.spec.ts`        | Copilot inline MCP App views                                                                                                                                       |
| `e2e/specs/copilot-responsive.spec.ts`       | Copilot responsive layout                                                                                                                                          |
| `e2e/specs/mux-queue.spec.ts`                | Mux/demux queue add, reorder, progress, and cancellation                                                                                                           |
| `e2e/specs/dashboard.spec.ts`                | Dashboard tiles and getting-started card                                                                                                                           |
| `e2e/specs/error-states.spec.ts`             | Unified toast, banner, and boundary states                                                                                                                        |
| `e2e/specs/focus-order.spec.ts`              | Keyboard focus order across the shell                                                                                                                              |
| `e2e/specs/harness-recovery.spec.ts`         | Test harness recovery from crashes                                                                                                                                 |
| `e2e/specs/hostile-bridge.spec.ts`           | Hostile preload/IPC bridge inputs                                                                                                                                  |
| `e2e/specs/ipc-abuse.spec.ts`                | IPC input validation and abuse cases                                                                                                                               |
| `e2e/specs/ipc-events.spec.ts`               | Event payload guards and coalescing                                                                                                                                |
| `e2e/specs/keyboard-shortcuts.spec.ts`       | Shortcut registry and help dialog                                                                                                                                  |
| `e2e/specs/language.spec.ts`                 | Locale switching and RTL layout                                                                                                                                    |
| `e2e/specs/navigation-drawer.spec.ts`        | Drawer navigation and active-route state                                                                                                                           |
| `e2e/specs/remux-demux-filters.spec.ts`      | Remux/Demux pages and video filter presets                                                                                                                         |
| `e2e/specs/settings-ai.spec.ts`              | AI provider settings and connection test                                                                                                                           |
| `e2e/specs/settings-mcp.spec.ts`             | Embedded MCP server settings                                                                                                                                       |
| `e2e/specs/workflows.spec.ts`               | Workflows page: definition library, node graph editing, run panel and progress events                                                                              |
| `e2e/fixtures/__tests__/boot-budget.test.ts` | Unit tests for boot-budget helper math                                                                                                                             |
| `e2e/mcp/stdio.spec.ts`                      | stdio handshake and tool catalogue                                                                                                                                 |
| `e2e/mcp/http-standalone.spec.ts`            | Standalone HTTP transport and auth                                                                                                                                 |
| `e2e/mcp/embedded-gui.spec.ts`               | Embedded HTTP server with GUI-parity tools                                                                                                                         |
| `e2e/mcp/mcp-apps.spec.ts`                   | MCP Apps UI bridge and approval flow                                                                                                                               |
| `e2e/mcp/vscode-client.spec.ts`              | VS Code MCP client configuration                                                                                                                                   |
| `e2e/mcp/vscode-ui.spec.ts`                  | VS Code UI integration                                                                                                                                             |

## 🚀 Performance Benchmarks

`perf/` holds 12 performance suites (11 `*.perf.test.ts` and 1 `*.perf.test.tsx`) run with their own Vitest config (`npm run perf`, split into three phases):

| Suite                  | What's Measured                                     |
| ---------------------- | --------------------------------------------------- |
| `conversion-benchmark` | End-to-end FFmpeg conversion throughput/latency     |
| `queue-concurrency`    | Parallel queue scaling (1–4 jobs)                   |
| `startup`              | Cold-start to ready timings                         |
| `process-lifecycle`    | Main process boot + shutdown                        |
| `memory-leak`          | Peak RSS / leak detection over repeated conversions |
| `large-file`           | Large media handling and memory bounds              |
| `ipc-overhead`         | IPC round-trip latency                              |
| `cli-batch`            | CLI batch command throughput                        |
| `extraction`           | Waveform/thumbnail extraction cost                  |
| `phase8-io`            | I/O pipeline benchmarks                             |
| `phase8-queue`         | Queue pipeline benchmarks                           |
| `job-card-render`      | Job card render cost                                |

Fixtures are generated with `npm run perf:generate-media` (`perf/fixtures/generate-media.cjs`).

## 🧪 MCP Smoke Tests

The MCP server has two headless smoke scripts that verify the stdio handshake, the 37-registration catalogue (36 model-visible plus the app-only `commit_operation`), and a live `ping`:

```bash
npm run build:main
npm run mcp:smoke            # node dist/mcp/index.js
npm run mcp:smoke:electron   # electron . --mcp  (requires a display / xvfb on Linux)
```

## ✅ Lint & Validation

```bash
npm run lint                # eslint src/renderer
npm run lint:px             # no raw px values
npm run lint:colors         # no raw hex/rgba colors
npm run lint:rem            # rem units via spacing constants
npm run lint:inline-styles  # no inline styles: style/sx props, keyframes
npm run lint:inline-styles:test  # unit test for the above rule
npm run lint:types          # no local type declarations: types live in type files
npm run lint:types:test     # unit test for the above rule
npm run lint:strings        # no hardcoded UI strings
npm run lint:strings:test   # unit test for the above rule
npm run lint:unused         # no unused declarations
npm run lint:unused:test     # unit test for the above rule
npm run lint:regex          # no super-linear backtracking regexes
npm run lint:jsdoc          # JSDoc on newly added declarations (diff-aware)
npm run lint:jsdoc:test     # unit test for the above rule
npm run validate:locales    # locale keys/values consistency
npm run typecheck           # renderer + main + preload + test + e2e + perf
npm run format:check        # prettier --check
npm run doc:drift           # documentation drift markers vs the source tree
npm run doc:drift:test      # unit tests for the drift checker
npm run audit:gate          # blocking dependency audit
```

## 🧭 Specialized Test Suites

Beyond the default Vitest run, the repo ships dedicated configs, each with its own npm script:

| Script                          | Config                           | What it covers                                     |
| ------------------------------- | -------------------------------- | -------------------------------------------------- |
| `npm run test:integration`      | `vitest.integration.config.ts`   | Cross-module integration paths (builds main first) |
| `npm run test:media-fuzz`       | `vitest.media-fuzz.config.ts`    | Corrupt-media corpus against real ffmpeg/ffprobe   |
| `npm run test:locale-matrix`    | `vitest.locale-matrix.config.ts` | 56 locales x 12 routes, RTL mirror, longest-string |
| `npm run test:a11y`             | `vitest.a11y.config.ts`          | axe matrix: 12 routes x light/dark x 320/768/1440  |
| `npm run test:big-lists`        | `vitest.big-lists.config.ts`     | Render budgets (50k log rows, 3k job cards)        |
| `npm run test:route-changes`    | `vitest.route-change.config.ts`  | 1,000 rapid route changes                          |
| `npm run test:mutate`           | `vitest.mutation.config.ts`      | Stryker mutation testing                           |
| `npm run test:coverage:perfile` | —                                | Per-file coverage floors (ratchet)                 |
| `npm run test:coverage:diff`    | —                                | Coverage delta vs the committed baseline           |
| `npm run test:flake-detect`     | —                                | Flaky-test detection report                        |

Mutation testing is ratcheted by `mutation-scope` / `mutation-delta` / `mutation-gate`, and the audit gate is enforced by `npm run audit:gate` (blocking in CI).
