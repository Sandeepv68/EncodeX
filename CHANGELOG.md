# Changelog

All notable changes to EncodeX are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.0.0-beta.12] - 2026-12-06

### Added

- **Microsoft Store publishing** — Windows APPX (ppx) packaging target and a Microsoft Store GitHub Actions workflow for x64/ARM64 Store artifacts.
- **Store-aware update UX** — Store-managed builds hide download/install update actions and show a Microsoft Store update notice instead.
- **First-run telemetry consent** — Store builds prompt once for telemetry consent (default off until answered) before Aptabase/PostHog/Sentry telemetry is enabled.

### Changed

- **Store-managed updates in footer** — the Store update notice is shown briefly and auto-hides after 20 seconds.
- **Store runtime hardening** — GUI launches enforce a single-instance lock and focus the existing window on second launch.

### Fixed

- **Sentry diagnostics privacy** — main-process Sentry scrubs user home paths and email addresses from messages, stack frames, breadcrumbs, and request URLs.

### Documentation

- Added docs/STORE_LOCAL_TESTING.md with a verified local Windows APPX sideload/sign/install flow.
- Updated plans/MICROSOFT_STORE_PUBLICATION_PLAN.md to reflect completed Store-readiness work and remaining submission tasks.

## [1.0.0-beta.11] - 2026-12-01

### Added

- **Global default output folder** â€” Settings â†’ General now lets you choose where converted, extracted, compressed, remuxed, demuxed, and queued files go by default. Per-job and per-batch overrides still take priority.
- **Platform-specific defaults** â€” new installations use `Videos\EncodeX` on Windows and Linux, and `Movies/EncodeX` on macOS. Output paths are suggested automatically, and the folder is created when saved or first needed by a job.
- **Consistent output behavior across workflows** â€” Convert, Audio Extract, Image Compress, Video Cut, Remux, Demux, Batch Queue, Copilot, and MCP operations use the same default when no explicit output path is supplied.
- **Persistent setting** â€” the output folder is stored by the main process in `userData/output-folder.json`, survives restarts, and can be reset to the platform default at any time.
- **Localized settings** â€” the new output-folder controls and release documentation are available in all supported locales.

### Changed

- **Batch queue defaults** â€” an empty batch output folder now follows the global setting. Changing it before the batch starts updates non-customized queued jobs without changing customized jobs or running jobs.

### Fixed

- **Output directories** â€” regular queued jobs now create missing parent directories before starting, matching direct conversions and mux jobs.

### Documentation

- Version references synchronized to `1.0.0-beta.11` across the README, docs, wiki, website, release posts, and supported-version policy.

## [1.0.0-beta.10] - 2026-11-25

### Fixed

- The updater now creates the `%TEMP%\EncodeX-updater` cache directory before writing an installer, so an update no longer fails with `ENOENT` when that directory is missing.
- A failure to create the update directory is reported as a download error instead of leaving the UI waiting on a failed write stream.
- Build and CI hardening: the PostHog sourcemap plugin is now tolerated when unavailable, Windows uses the packaged app icon for Electron windows, and the media-info IPC event-budget test is stabilized.

### Documentation

- Version references synced to `1.0.0-beta.10` across the README, docs, wiki, website, release posts and supported-version policy.

## [1.0.0-beta.9] - 2026-11-24

### Added

- Completed the PostHog rollout with privacy-aware product events, pageviews, exception capture, logs and survey targeting behind the existing consent/telemetry controls.

### Fixed

- PostHog portal views now filter to the production environment and exclude test accounts across dashboards, saved insights, cohorts, session recordings, surveys and log alerts.
- Renderer PostHog configuration now derives `environment` and `channel` the same way as main, so packaged builds report production data correctly.
- Automations is now hidden in packaged production builds even when a cached or remote PostHog flag enables it.

### Documentation

- Reorganized analytics reports and dialog-planning documents under `analytics/posthog/` and `plans/`.
- Version references synced to `1.0.0-beta.9` across the README, docs, wiki, website, release posts and supported-version policy.

## [1.0.0-beta.8] - 2026-11-20

### Fixed

- The in-app updater now forwards an available update to the renderer. The production IPC guard validated `asset.fileName`, but main sends `asset.name/url/size`, so the update-available event was silently dropped and the UI stayed on "Checking for updates".

### Documentation

- Version references synced to `1.0.0-beta.8` across the README, docs, wiki, website, release posts and supported-version policy.

## [1.0.0-beta.7] - 2026-11-20

### Fixed

- The modal close button now sits at the trailing edge of the dialog header; the title expands to fill the header and the button no longer shifts when the title is long.
- Dialog header and footer dividers use a lighter, theme-aware color, reducing the visual weight of the modal chrome in both light and dark themes.

### Documentation

- Version references synced to `1.0.0-beta.7` across the README, docs, wiki, website, release posts and supported-version policy.

## [1.0.0-beta.6] - 2026-11-19

### Added

- **Desktop notifications** - opt-in OS/taskbar notifications for batch and mux queue job completion/failure and queue summaries when running in the background/unfocused, with click-to-focus and navigation to the Batch Queue.
- **Mux queue** â€” a dedicated remux/demux queue with per-tab condense and tabular job details.
- **Remux and Demux** â€” dedicated lossless remux and stream-demux pages, surfaced in the app, CLI and MCP surfaces.
- **Video filters** â€” crop, frame rate, deinterlace, denoise, sharpen, color, grayscale, blur and custom chains across Convert, Batch, Remux, Demux, CLI and MCP, with explicit warnings when a filter forces re-encoding.
- **Standalone MCP HTTP server** (`npm run mcp:http`) â€” loopback-only transport with optional bearer auth, session cap, body-size cap and Host/Origin checks.
- **MCP AI tools** â€” `analyze_media`, `recommend_settings`, `estimate_conversion`, `validate_output`, `compress_to_target`, `analyze_folder`, `explain_error`, `advise_encoding` and `quality_report`, each returning `structuredContent` alongside the text fallback.
- **MCP Apps views** â€” inspector, plan, compression-lab and error views, plus a batch dashboard over `batch_convert` / `get_queue_state`.
- **MCP SDK 2.x** â€” the MCP server now runs on the 2.x split packages (`@modelcontextprotocol/server`, `@modelcontextprotocol/node`, `@modelcontextprotocol/ext-apps@2`), which brings the browser-side MCP Apps `App` API and React hooks used by the view pipeline.
- **MCP App views are React now** â€” the eleven interactive views were rewritten as React components authored against the app's own design system and bundled into one self-contained document, so a view looks the same in a third-party host as it does inside EncodeX.
- **Two more MCP App views** â€” `ui://encodex/profiles` (the built-in conversion profiles) and `ui://encodex/capabilities` (the encoders and hardware acceleration methods of this machine) are served and wired to their tools.
- **MCP App views in the Copilot** â€” a plan renders its views inline in the transcript: an analysis shows the inspector card, a queue-backed operation shows the live queue dashboard, which keeps updating because it talks to the same job manager the app's queue uses.
- **A host verification procedure** â€” `npm run mcp:host-check` verifies every served view document, and `docs/MCP_UI_HOSTS.md` documents how to check the views in a real host (Claude Desktop, VS Code, Cursor, ChatGPT, Goose, MCPJam).
- **Copilot AI extras** â€” transcribe, summarize, chapters, transcript search, translate and find-similar operations, wired through the operation router.
- **Copilot redesign** â€” ChatGPT-style conversation UI with a Lexical composer, suggestion placeholder, advanced popover and a provider logo-grid connect flow in Settings.
- **Auto-growing composer** â€” the Copilot input expands as you type, with route scroll reset and responsive composer polish.
- **AI provider settings** â€” model list sourced from the provider API with offline handling, retry with backoff on transient `429/5xx` responses, Connected/stale status states, key removal, and a session-only settings cache.
- **Local AI providers** â€” Ollama support alongside the hosted providers, with consistent provider glyphs and localized settings.
- **PostHog analytics** â€” privacy-aware product analytics integrated behind the existing consent/telemetry controls.
- **Copilot saved chats** â€” a side panel listing saved conversations, plus BMF availability detection and AI rules-connect wiring.
- **Logs page** â€” free-text search across stored log entries, with the page detachable into its own window.
- **Loading skeletons** for lazily loaded routes.
- **MCP E2E suites** covering the stdio, standalone HTTP and embedded GUI surfaces, plus a VS Code client-wire contract test.
- **CI gates** â€” sharded, diff-scoped mutation testing; a blocking dependency-audit gate with a documented allowlist; media-fuzz, IPC-abuse, locale-matrix, RTL, accessibility and perf-budget tiers.
- **`security.txt`** at `/.well-known/security.txt` pointing at the published security policy.

### Changed

- **Copilot saved-chats panel is now an overlay** â€” it slides in with a transform animation instead of animating its width as a layout sibling, so the conversation column is never resized, re-wrapped or re-laid out when the panel opens.
- **Saved-chat list items** now carry a 1px divider border and a theme-aware soft drop shadow (light/dark), with a stronger shadow on hover.
- Sidebar condensed by default, with the condensed/expanded state persisted to `localStorage`; page icons refreshed.
- Documentation synced with `1.0.0-beta.6` across all shipped locales.
- Website internal links, canonical tags and structured data normalized to trailing-slash URLs; legacy duplicate paths no longer appear in the sitemap or hreflang sets.
- Release packaging now receives PostHog build-time variables, and CI cleans generated app/site outputs before build, package and deploy.
- `.env.example` now mirrors every key available in local `.env`, including Copilot provider and site conversion-tag placeholders.

### Removed

- **MCP Tasks extension** â€” the MCP 2.x protocol line removes the `tasks/*` side-channel, so `convert_media` and `batch_convert` are now plain tools that return the same immediate `jobId` receipt. `get_job` / `list_jobs` polling is unchanged; only hosts that explicitly drove `tasks/get` / `tasks/result` / `tasks/cancel` / `tasks/list` are affected.

### Fixed

- Trimmed cuts no longer inherit the source chapter timeline (`-map_chapters -1` for trimmed excerpts, and when chapter copying is disabled), so cut outputs report the trimmed duration instead of the source length.
- CLI batch conversions now create the output directory when it is missing.
- Runtime FFmpeg failures are classified as `CONVERSION_FAILED` instead of `FFMPEG_NOT_FOUND`, and CLI error output no longer leaks Node.js internal stack frames.
- The embedded MCP HTTP server now serves session-less clients statelessly and normalizes unsupported `MCP-Protocol-Version` headers instead of rejecting them.
- The diff-coverage gate emits one `--coverage.include` flag per file, and the E2E runner no longer swallows a trailing spec path into `--silent`.
- Linux-only unit-test failures in the index, updater, conversion-options and hostile suites are fixed.
- The 5,000-card performance render self-skips on CI instead of exhausting the vitest worker.
- Super-linear regular expressions removed from Bearer-token extraction and the `matchMedia` stub.
- Saved-chat hover shadow styling tidied to match the project's formatting rules.
- Updater asset selection now recognizes `x86_64`/`aarch64` aliases, so Linux x64 and arm64 builds pick the correct AppImage.

### Security

- All GitHub Actions are pinned to commit SHAs, and the release workflow is scoped to least privilege (`contents: read`, write only on the publish job).
- CodeQL security and quality alerts cleared, and the updater download sink now enforces HTTPS.
- Release-workflow secrets are no longer committed; Sentry and Aptabase configuration is generated at build time instead.
- A committed IPC-abuse sweep drives every `ipcMain.handle` channel with hostile input, and no hostile argument can reach `shell.*` or `app.setLoginItemSettings`.
- Audit gate is blocking for HIGH/CRITICAL advisories not on the documented exception list; `follow-redirects` bumped to 1.16.1 to clear two advisories.
- `SECURITY.md` rewritten with supported versions, private-reporting guidance, a response timeline, disclosure policy and scope; a matching `security.txt` is published.

### Documentation

- README and per-locale READMEs document macOS notarization status, Windows SmartScreen guidance and separate Linux install instructions.
- `SECURITY.md`, `docs/UPDATE_MANAGER.md` and the site security/download/platform pages updated in all locales.
- Full documentation, wiki and website sweep for the `1.0.0-beta.6` release, including feature references, release blog posts and drift markers.

## [1.0.0-beta.5] - 2026-09-23

### Added

- Privacy-safe Aptabase analytics provider, with a `no-direct-aptabase-import` ESLint rule and an analytics guide (`docs/ANALYTICS.md`).
- Website MCP configuration and demo components, plus MCP blog posts for Claude, Cursor/VS Code workflows, batch automation and MCP privacy.
- In-app update UX improvements.
- Performance baseline (`perf/baseline.json`) with a `perf-compare` script.
- Nightly CI workflow, OpenSSF Scorecard workflow and Codecov configuration.

### Changed

- Release workflow updated with monitoring and observability, and with git secrets removed from the repository.
- Homepage redesigned for the website, with a hero section, latest-downloads card and open-source card.
- CI/CD refreshed and e2e fixes included; code formatted and unused-code linting applied.

### Fixed

- Release workflow configuration fixed (`release.yml`).

### Security

- CodeQL cleanup in the MCP and analytics surfaces.
- Sentry and Aptabase configuration moved to build-time generation scripts so credentials stay out of the repository.

### Documentation

- Wiki installation and analytics pages updated; site content and blog refresh.

## [1.0.0-beta.4] - 2026-09-20

### Added

- Rotation and mirroring â€” rotate video and images by 90Â°, 180Â° or 270Â°, and flip horizontally or vertically, from the Convert page and the Batch Queue. In stream-copy mode for MP4/MOV/MKV the rotation is stored as display metadata, so nothing is re-encoded.
- Built-in MCP server â€” 19 tools, 3 resources (`encodex://profiles`, `encodex://capabilities`, `encodex://codecs`), 4 prompt templates, and two transports: a standalone `encodex --mcp` stdio server and an embedded loopback HTTP server for GUI mode. Loopback-only, optional bearer token, clean shutdown, no uploads.
- GitHub Wiki sync workflow that keeps the wiki in sync from the `wiki/` folder.

### Changed

- Shared helpers (including a new `clamp` utility) extracted across the main process for cleaner, testable code.
- Use-case pages expanded across all 7 language versions with real workflows.

### Fixed

- E2E coverage expanded and stabilized for the batch queue and conversion flows.

### Security

- Regular expression injection in CLI output parsing fixed â€” user input can no longer alter the compiled pattern.
- Prototype-polluting function in the translation update script fixed â€” object keys are now built safely.
- Insecure temporary-file handling in the job-queue tests fixed.
- File-system race condition in image metadata lookup fixed â€” files are verified atomically before use.
- Log injection (CWE-117) fixed â€” line-breaking characters are sanitized from log arguments.
- Command injection hardened in the BMF media probe â€” the binary is invoked via `execFileSync` with explicit arguments instead of a shell string.

### Documentation

- Rotation and MCP reference pages added to every locale.

## [1.0.0-beta.3] - 2026-09-15

### Added

- 140+ built-in conversion profiles in 8 categories (Web & Social, Devices, Video, Professional, Streaming, Audio, Images, Advanced), applied from both the Convert page and the Batch Queue.
- Custom profile editor â€” create, edit and delete custom profiles, saved locally and persisted across sessions.
- First-run onboarding: a dismissible "Getting Started" card that routes to convert, compress, extract audio or trim, tracked via a local flag and respecting reduced-motion preferences.
- Batch Queue folder import â€” add a whole directory, with unsupported formats filtered out and a clear empty-state message.
- Privacy-safe product analytics riding the existing Sentry breadcrumb channel: categorical payloads only, no PII, consent-gated, and never throws.
- Vertical (2160x3840, 1080x1920, 720x1280) and square (1080x1080) resolutions in the resolution picker.
- Translation coverage expanded to 55 locales.
- Dev tooling: screenshot capture (`Ctrl+Alt+S`, `Cmd+Alt+S` on macOS) and custom ESLint rules (`no-hardcoded-strings`, `no-hardcoded-rem`, `no-inline-styles`, `text-allowlist`).

### Changed

- Website expanded with 100+ new pages across 7 language versions (en, es, fr, de, pt, zh, hi), plus RSS feed generation and updated sitemaps.
- `batchQueue` locale strings expanded for folder import and empty states.

### Documentation

- Codec guides for H.264, H.265, AV1, VP9 and ProRes.
- Format conversion guides for 20+ workflows (MKV to MP4, MOV to MKV, and more).
- Compression guides for MP4 and MKV, and platform landing pages for Windows, Mac and Linux.

## [1.0.0-beta.2] - 2026-08-23

### Added

- Website release data source (`release.data.mts` / `releaseShared.ts`) feeding the download pages, with a "Latest downloads" component and a version badge.
- Dedicated Windows and Linux download instructions in the download page and its six locale variants.
- Updater unit tests covering the release channel and install flow.

### Fixed

- Update manager fixes for release-channel detection and the download/install path.

## [1.0.0-beta.1] - 2026-08-23

### Added

- VitePress marketing website with themed landing pages, per-locale content and a Google Analytics tag.
- Sentry integration for crash and error reporting.

### Changed

- UI/UX polish across the app, including typography and dark-mode updates.
- Website performance improved via chunk-size updates and a VitePress upgrade.

## [1.0.0-beta.0] - 2026-08-20

### Added

- Core conversion workflow: video format conversion with granular codec, bitrate, resolution, pixel-format and quality controls, plus lossless stream copy.
- Audio extraction from video into AAC, MP3, AC3, FLAC, WAV, Vorbis, Opus, ALAC and other supported codecs.
- Video cutting with frame-accurate start/end and duration selection.
- Image compression with quality and resolution scaling, live preview and file-size readout.
- Batch queue for multi-file conversion, including batch job phases.
- Command-line interface (`encodex`) with startup options and batch support.
- Hardware-accelerated encoding with auto-detection of available encoder families.
- Media information probing with detailed per-stream inspection.
- Internationalisation across 35+ locales.
- Test infrastructure, end-to-end suites and CI pipelines; `any` types eliminated.
- Application update manager and release variants for Windows, macOS and Linux, with bundled FFmpeg/ffprobe media binaries.

### Changed

- Dark mode, toasts, log viewer and design-token styling updated.
- Documentation restructured and the README expanded.

### Security

- Dependency audit findings addressed.

### Documentation

- Architecture and feature documentation restructured; community files (code of conduct, contributing) added.

[Unreleased]: https://github.com/Sandeepv68/EncodeX/compare/v1.0.0-beta.10...HEAD
[1.0.0-beta.10]: https://github.com/Sandeepv68/EncodeX/compare/v1.0.0-beta.9...v1.0.0-beta.10
[1.0.0-beta.9]: https://github.com/Sandeepv68/EncodeX/compare/v1.0.0-beta.8...v1.0.0-beta.9
[1.0.0-beta.8]: https://github.com/Sandeepv68/EncodeX/compare/v1.0.0-beta.7...v1.0.0-beta.8
[1.0.0-beta.7]: https://github.com/Sandeepv68/EncodeX/compare/v1.0.0-beta.6...v1.0.0-beta.7
[1.0.0-beta.6]: https://github.com/Sandeepv68/EncodeX/compare/v1.0.0-beta.5...v1.0.0-beta.6
[1.0.0-beta.5]: https://github.com/Sandeepv68/EncodeX/compare/v1.0.0-beta.4...v1.0.0-beta.5
[1.0.0-beta.4]: https://github.com/Sandeepv68/EncodeX/compare/v1.0.0-beta.3...v1.0.0-beta.4
[1.0.0-beta.3]: https://github.com/Sandeepv68/EncodeX/compare/v1.0.0-beta.2...v1.0.0-beta.3
[1.0.0-beta.2]: https://github.com/Sandeepv68/EncodeX/compare/v1.0.0-beta.1...v1.0.0-beta.2
[1.0.0-beta.1]: https://github.com/Sandeepv68/EncodeX/compare/v1.0.0-beta.0...v1.0.0-beta.1
[1.0.0-beta.0]: https://github.com/Sandeepv68/EncodeX/releases/tag/v1.0.0-beta.0

