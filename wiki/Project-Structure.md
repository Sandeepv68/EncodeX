# ??? Project Structure

```
src/
+-- test-setup.ts                      # Vitest global setup: jest-dom matchers + i18n/electronAPI mocks
+-- test-setup.crash.ts                # Vitest setup that trips the crash tripwire
+-- test-utils/                        # Shared test helpers (not test files themselves)
¦   +-- axe.ts                         # axe-core rule configuration + page scan helper
¦   +-- crash-tripwire.ts              # Fails a test when the app crashes mid-run
¦   +-- deferred.ts                    # Deferred promise helper
¦   +-- hostile-api.ts                 # Hostile/malformed electronAPI payloads
¦   +-- listener-probe.ts              # IPC listener leak probe
¦   +-- media-corpus.ts                # Synthetic + corrupt media corpus helpers
¦   +-- page-render.tsx                # Shared page render helper for renderer tests
+-- main/                              # Electron main process
¦   +-- index.ts                       # Entry: --mcp branch, CLI detection, splash + main window, console bridging
¦   +-- capabilities.ts                # Encoder probing (ffmpeg -encoders / -hwaccels)
¦   +-- process-utils.ts               # Child-process helpers (spawn, suspend, resume, kill)
¦   +-- spawn-timeout.ts               # Spawn helpers with timeout/abort handling
¦   +-- media-binaries.ts              # Resolves ffmpeg/ffprobe binary paths (static fallback ? system)
¦   +-- media-files.ts                 # Supported media file discovery/extensions
¦   +-- power-actions.ts               # Shut down / sleep / hibernate helpers (shutdown, pmset, systemctl)
¦   +-- preview-cache.ts               # LRU cache for image/video previews
¦   +-- cli-logo.ts                    # ASCII art + logo theme colors for CLI output
¦   +-- image-info.ts                  # EXIF extraction + RGB/luma histogram via ffmpeg
¦   +-- image-preview.ts               # Downscaled base64 image previews
¦   +-- image-file-info.ts             # Image dimensions/size probing
¦   +-- video-preview.ts               # Single-frame video thumbnails
¦   +-- updater.ts                     # GitHub Releases update checker, download, install
¦   +-- ffprobe-static.d.ts            # Module declaration for ffprobe-static
¦   +-- generated/                     # Build-time generated configs (git-ignored)
¦   ¦   +-- posthogBuildConfig.ts      # PostHog app key + host (npm run gen:posthog-config)
¦   +-- cli/                           # Commander-based CLI entry (subcommands)
¦   ¦   +-- cli.ts                     # Entry: legacy shim, subcommand dispatch, exit codes
¦   ¦   +-- cli-options.ts             # Shared global options + CliExitError
¦   ¦   +-- cli-ui.ts                  # Colors, spinners, progress bars, tables
¦   ¦   +-- cli-util.ts                # Glob expansion, output derivation, formatting
¦   ¦   +-- cli-convert.ts             # convert subcommand
¦   ¦   +-- cli-info.ts                # info + capabilities subcommands
¦   ¦   +-- cli-compress.ts            # compress + extract-audio subcommands
¦   ¦   +-- cli-batch.ts               # batch subcommand (JobQueue + MultiBar)
¦   ¦   +-- cli-remux.ts               # remux subcommand (stream copy + tracks/chapters/sync)
¦   ¦   +-- cli-demux.ts               # demux subcommand (per-stream extraction)
¦   ¦   +-- types.ts                   # CLI flag and parameter shapes
¦   +-- ipc/                           # IPC handler modules (error-wrapped)
¦   ¦   +-- handlers.ts                # Central registration + error wrapper
¦   ¦   +-- dialogs.ts                 # select-file / select-files / select-folder-files / select-output / select-directory / expand-paths
¦   ¦   +-- conversion.ts              # convert / cancel / pause / resume
¦   ¦   +-- copilot.ts                 # copilot-plan handler
¦   ¦   +-- workflows.ts               # workflow library CRUD/import/export + start/cancel + event forwarding
¦   ¦   +-- queue.ts                   # queue CRUD + cancel-all + move/update/export/import
¦   ¦   +-- mux-queue.ts               # mux-queue CRUD + cancel-all + move (remux/demux queue)
¦   ¦   +-- player.ts                  # player open / seek / close / get-frame
¦   ¦   +-- timeline.ts                # extract-waveform / extract-thumbnails
¦   ¦   +-- history.ts                 # history list / detail / thumbnail queries
¦   ¦   +-- image.ts                   # image info / preview / file info
¦   ¦   +-- capabilities.ts            # get-capabilities / get-bmf-status
¦   ¦   +-- window.ts                  # minimize / maximize / close / always-on-top / terms-reject / close-confirmation
¦   ¦   +-- updater.ts                 # check / download / install / schedule-install-on-restart
¦   ¦   +-- system.ts                  # queue-reveal / set-launch-at-login
¦   ¦   +-- notifications.ts           # notification permission + delivery handlers
¦   ¦   +-- logs.ts                    # log buffer query / clear / download handlers
¦   ¦   +-- dev.ts                     # dev-capture-screenshot (dev mode only)
¦   ¦   +-- send.ts                    # Event broadcast helpers
¦   ¦   +-- types.ts                   # Type-safe main->renderer sender signature
¦   +-- ai/                            # Copilot AI providers and routing
¦   ¦   +-- connectors.ts              # Provider connectors (OpenAI, Anthropic, Gemini, local)
¦   ¦   +-- intelligence.ts            # Analysis / plan generation
¦   ¦   +-- model-resolution.ts        # Model aliases and defaults
¦   ¦   +-- models.ts                  # Model catalogue
¦   ¦   +-- operation-router.ts        # Maps planned actions to engine operations
¦   ¦   +-- provider-registry.ts       # Provider registration / selection
¦   ¦   +-- settings.ts                # AI settings persistence + secret encryption
¦   ¦   +-- settings-ipc.ts            # ai-settings-* / ai-connect-test / ai-models-list bridge
¦   ¦   +-- types.ts                   # AI provider, model and operation contracts
¦   +-- analytics/                     # PostHog usage-analytics adapters
¦   ¦   +-- posthogMainProvider.ts     # PostHog provider
¦   ¦   +-- providerFactory.ts         # Provider selection
¦   ¦   +-- consent.ts                 # userData analytics-consent.json load/save
¦   ¦   +-- ipcBridge.ts               # analytics-get-state / analytics-set-enabled handlers
¦   ¦   +-- flags.ts                   # Feature-flag evaluation for the main process
¦   ¦   +-- groups.ts                  # Analytics group traits (device/app identity)
¦   ¦   +-- groupGate.ts               # Gate that decides when a group trait may be sent
¦   ¦   +-- hardware.ts                # Hardware profile traits for analytics
¦   ¦   +-- buildInfo.ts               # Build/version traits for analytics
¦   ¦   +-- types.ts                   # Analytics consent file shape
¦   ¦   +-- __tests__/                 # Provider, consent and trait tests
¦   +-- security/
¦   ¦   +-- csp.ts                     # Content-Security-Policy headers
¦   +-- mcp/                           # Embedded MCP server (GUI mode)
¦   ¦   +-- http-server.ts             # Streamable HTTP transport (127.0.0.1, DNS-rebinding guard, bearer token)
¦   ¦   +-- gui-tools.ts               # 6 GUI-parity tools (queue state, preview, timeline, system info, updates)
¦   ¦   +-- settings.ts                # userData/mcp-settings.json persistence (BOM-tolerant, clamped)
¦   ¦   +-- settings-ipc.ts            # mcp-settings-get / mcp-settings-set IPC bridge
¦   ¦   +-- types.ts                   # GUI-tool deps, HTTP server and local-client contracts
¦   +-- logs/                          # Buffered app logs + detached log window
¦   ¦   +-- log-hub.ts                 # Central log buffer, subscribers and file sink
¦   ¦   +-- log-hub.types.ts           # Log entry, level and sink contracts
¦   ¦   +-- logs-window.ts             # Detached log viewer window (main side)
¦   ¦   +-- __tests__/                 # Log hub and log-window tests
¦   +-- player/
¦   ¦   +-- frame-decoder.ts           # Rawvideo frame + PCM audio pipe decoder
¦   ¦   +-- types.ts                   # Decoded frame/audio structures + config types
¦   +-- queue/
¦   ¦   +-- job-queue.ts               # Concurrency-capped batch queue (1-4 parallel jobs) with EventEmitter
¦   ¦   +-- mux-queue.ts               # Concurrency-capped remux/demux queue with EventEmitter
¦   ¦   +-- mux-job-runner.ts          # Sequential target runner for one mux job (progress aggregation)
¦   ¦   +-- output-claims.ts           # Cross-queue output-path claims (batch <-> mux collision guard)
¦   ¦   +-- queue-utils.ts             # Shared clamp/ordering helpers for both queue engines
¦   ¦   +-- persistence.ts             # Durable queue snapshots (queue-state.json, mux-queue-state.json) save/restore
¦   ¦   +-- queue-transfer.ts          # Queue export/import (JSON) + validation
¦   ¦   +-- types.ts                   # Queue snapshot, persistence and export shapes
¦   +-- timeline/
¦   ¦   +-- timeline-media.ts          # Waveform + thumbnail-montage extraction
¦   +-- workflows/                     # Workflow runtime: plan execution + definition persistence
¦   ¦   +-- runner.ts                  # WorkflowRunner: executes a compiled plan step by step
¦   ¦   +-- store.ts                   # WorkflowStore: persists to <userData>/workflows/definitions.json
¦   ¦   +-- step-executors.ts          # Node kind -> ConversionOptions -> ITranscoder call
¦   ¦   +-- events.ts                  # WorkflowEventBus: typed run status/progress events
¦   ¦   +-- temp-files.ts              # Per-run temp root/path resolution and cleanup
¦   ¦   +-- output-path.ts             # Output path resolution for workflow steps
¦   ¦   +-- types.ts                   # Runner, event bus and store contracts
¦   ¦   +-- index.ts                   # Public runtime exports
¦   ¦   +-- __tests__/                 # Runner, store, temp-file and executor tests
¦   +-- transcoders/
¦       +-- types.ts                   # ITranscoder contract + raw ffprobe JSON shapes
¦       +-- factory.ts                 # Transcoder factory (FFMPEG | FFTOOL | BMF)
¦       +-- ffmpeg-core.ts             # fluent-ffmpeg API core
¦       +-- fftool-core.ts             # Direct CLI invocation via child_process
¦       +-- bmf-core.ts                # BMF framework CLI wrapper
¦       +-- bmf-availability.ts        # Probes PATH for bmf_ffmpeg / bmf_ffprobe
¦       +-- ffmpeg-utils.ts            # Shared command/flag builders
¦       +-- ffprobe-mapper.ts          # ffprobe JSON -> MediaInfo normalization
¦       +-- hwaccel.ts                 # Hardware-acceleration filter/flag resolution
¦   +-- types.ts                       # Shared main-process types (CLI flags, updater, preview cache)
+-- mcp/                               # Standalone MCP server (Node entry, shared with --mcp)
¦   +-- index.ts                       # Entry: stdio handshake, tool/resources/prompts registration
¦   +-- run.ts                         # Raw fd 0/1 stdio transport + server startup/shutdown
¦   +-- server.ts                      # Server wiring: tools, resources, prompts, protocol lifecycle
¦   +-- operations.ts                  # MCP tool implementations (convert, analyze, plan, batch, …)
¦   +-- conversion-options.ts          # MCP call -> ConversionOptions mapping + arg parsing
¦   +-- safety.ts                      # Tool safety tiers + batch envelope limits
¦   +-- http.ts                        # Streamable HTTP transport primitives
¦   +-- http-server.ts                 # Standalone HTTP server entry (npm run mcp:http)
¦   +-- local-model-client.ts          # On-device model runtime client (local AI provider)
¦   +-- stt-engine.ts                  # Speech-to-text engine (whisper adapter)
¦   +-- translate-engine.ts            # Translation engine adapter
¦   +-- frame-sampler.ts               # Sampled frame extraction for thumbnails/highlights
¦   +-- ui/                            # MCP Apps approval bridge + UI resource registry
¦   ¦   +-- registry.ts                # UI resource registry
¦   ¦   +-- resources.ts               # UI resource payloads
¦   ¦   +-- approval.ts                # User approval flow for MCP-initiated operations
¦   ¦   +-- bundle.ts                  # Bundled single-file view documents
¦   ¦   +-- types.ts                   # MCP Apps view registry contracts
¦   +-- jobs/
¦       +-- manager.ts                 # In-memory async job manager (shared with GUI queue in embedded mode)
¦   ¦   +-- types.ts                   # Async job manager contracts
¦   +-- types.ts                       # MCP tool request/response contracts
+-- preload/
¦   +-- index.ts                       # contextBridge exposes electronAPI to renderer
¦   +-- types.ts                       # Preload drop-log payload types
+-- renderer/                          # React UI (served by Vite, root: src/renderer)
¦   +-- main.tsx                       # React entry: analytics bootstrap + HashRouter + DirectionProvider + I18nextProvider
¦   +-- App.tsx                        # Root layout: TitleBar, Drawer, routes, snackbar, toasts
¦   +-- ColorModeContext.tsx           # Dark/light theme context
¦   +-- useLanguageDirection.ts        # RTL/LTR detection hook
¦   +-- sessionCleanup.ts              # Queue/terms/theme persistence + session cleanup
¦   +-- electron-api.d.ts              # Global Window.electronAPI type declaration
¦   +-- analytics/                     # PostHog usage-analytics adapters
¦   ¦   +-- posthogRendererProvider.ts # Renderer PostHog adapter (events flow to main)
¦   ¦   +-- providerFactory.ts         # Renderer provider selection (queries consent from main)
¦   ¦   +-- __tests__/                 # Renderer provider tests
¦   +-- logs/                          # Detached log-viewer window support
¦   ¦   +-- detached.ts                # Detached-window bootstrap for the log viewer
¦   ¦   +-- __tests__/                 # Detached window tests
¦   +-- dev/
¦   ¦   +-- useDevScreenshot.ts        # Dev-only window screenshot capture
¦   +-- mcp-views/                     # MCP Apps React views shared with external hosts (13 views)
¦   ¦   +-- host.ts                    # McpViewHost contract every view talks to
¦   ¦   +-- registry.tsx               # View id -> React component
¦   ¦   +-- views/                     # Batch, Capabilities, Confirm, Convert, Error, Inspector, Job, Lab, MediaInfo, Plan, Profiles, Queue, Workflow
¦   ¦   +-- kit/                       # Shared view primitives
¦   ¦   +-- standalone/                # Entry external hosts run in their iframe
¦   +-- components/                    # Shared UI components (104 modules: 59 top-level + copilot/, history/, settings/ and workflows/ subfolders) <!-- drift:renderer-components=104 --> <!-- drift:renderer-components-top=59 --> <!-- drift:renderer-component-tests=63 -->
¦   ¦   +-- types.ts                   # Shared component prop shapes
¦   ¦   +-- workflows/                 # Visual workflow editor components
¦   ¦   ¦   +-- WorkflowCanvas.tsx     # React Flow canvas with custom nodes/edges
¦   ¦   ¦   +-- WorkflowEdge.tsx       # Custom edge renderer between workflow nodes
¦   ¦   ¦   +-- WorkflowInspector.tsx  # Selected node options editor
¦   ¦   ¦   +-- WorkflowDetailPanel.tsx # Node detail side panel
¦   ¦   ¦   +-- WorkflowRunPanel.tsx   # Run timeline, node badges and run console
¦   ¦   ¦   +-- WorkflowNodeLibrary.tsx # Node catalogue browser
¦   ¦   ¦   +-- WorkflowNodePalette.tsx # Drag-and-drop node palette
¦   ¦   ¦   +-- WorkflowLibraryDrawer.tsx # Saved-definition library drawer
¦   ¦   ¦   +-- WorkflowOperationFields.tsx # Per-operation option fields
¦   ¦   ¦   +-- WorkflowToolbar.tsx    # Save/load/run/cancel toolbar
¦   ¦   ¦   +-- workflowKindIcons.ts   # Node-kind -> icon mapping
¦   ¦   ¦   +-- Workflow.types.ts      # Workflow component/view-model types
¦   ¦   ¦   +-- WorkflowNode.types.ts  # Workflow node prop shapes
¦   ¦   ¦   +-- nodes/                 # Input, operation and output node renderers
¦   ¦   ¦   ¦   +-- WorkflowNodeCard.tsx # Shared node card shell
¦   ¦   ¦   ¦   +-- WorkflowNodeStatus.tsx # Node status badge
¦   ¦   ¦   ¦   +-- InputNode.tsx      # Input node renderer
¦   ¦   ¦   ¦   +-- OperationNode.tsx  # Operation node renderer
¦   ¦   ¦   ¦   +-- OutputNode.tsx     # Output node renderer
¦   ¦   ¦   +-- fields/                # Per-operation option field groups
¦   ¦   ¦   ¦   +-- WorkflowTranscodeFields.tsx # Transcode option fields
¦   ¦   ¦   ¦   +-- WorkflowExtractAudioFields.tsx # Extract-audio option fields
¦   ¦   ¦   ¦   +-- WorkflowCutFields.tsx # Cut option fields
¦   ¦   ¦   ¦   +-- WorkflowRemuxFields.tsx # Remux option fields
¦   ¦   ¦   ¦   +-- WorkflowRemuxFields.types.ts # Remux field contracts
¦   ¦   ¦   ¦   +-- WorkflowDemuxFields.tsx # Demux option fields
¦   ¦   ¦   ¦   +-- WorkflowCompressImageFields.tsx # Image-compress option fields
¦   ¦   ¦   ¦   +-- WorkflowStreamPicker.tsx # Stream selection picker
¦   ¦   ¦   ¦   +-- WorkflowStreamPicker.types.ts # Stream picker contracts
¦   ¦   ¦   +-- __tests__/             # Workflow component tests
¦   +-- constants/
¦   ¦   +-- shortcuts.ts               # 71 keyboard shortcuts registry (11 sections) + tooltip hints <!-- drift:shortcuts=71 --> <!-- drift:shortcut-sections=11 -->
¦   ¦   +-- types.ts                   # Shortcut and hotkey contracts
¦   +-- hooks/                         # useConversion, useErrorHandler, useFormErrors, useMediaTask, useCapabilities, useHotkeys, useFieldId, useMuxQueueStatus, useWorkflows
¦   ¦   +-- types.ts                   # Codec option + progress subset types
¦   ¦   +-- useWorkflows.ts            # Workflow editor actions + run-event subscription
¦   ¦   +-- useWorkflows.types.ts      # Workflow hook result contracts
¦   +-- i18n/                          # i18next config, RTL provider, 56 locales (36 base language subtags) <!-- drift:locales=56 --> <!-- drift:locale-subtags=36 -->
¦   ¦   +-- types.ts                   # Locale metadata + flag component types
¦   +-- pages/                         # 15 code-split page components (Convert, Remux, Demux, Copilot, BatchQueue, Dashboard, MediaInfo, ImageCompress, AudioExtract, VideoCut, Workflows, Settings, Logs, About) <!-- drift:renderer-pages=15 -->
¦   ¦   +-- types.ts                   # Page-level prop and view-model types
¦   +-- stores/                        # 25 Zustand stores (queue, muxQueue, conversion, settings, profile, terms, batchConfig, audioExtract, videoCut, logs, errors, toasts, update, task, dismissedAlerts, aiSettings, aiConnection, audit, copilotChats, remux, demux, workflow) <!-- drift:renderer-stores=25 -->
¦   ¦   +-- types.ts                   # Zustand store state shapes + actions
¦   ¦   +-- workflowStore.ts           # Workflow editor + run state (Zustand)
¦   +-- styles/                        # Extracted MUI style constants per component (84 modules + Copilot/Settings subfolders) <!-- drift:renderer-styles=84 -->
¦   +-- utils/                         # formatters, preview cache helpers, easter egg dates, batch options
¦   ¦   +-- types.ts                   # Shared renderer utility types
¦   +-- types.ts                       # Color mode / theme context types
+-- shared/                            # Code shared between processes
    +-- app-constants.ts               # App-wide constants
    +-- constants.ts                   # Numeric/string constants
    +-- errors.ts                      # ErrorCode enum, AppError, formatError()
    +-- ipc-channels.ts                # All IPC channel name constants (135 channels: MCP/workflows/analytics/terms/dev) <!-- drift:ipc-channels=135 -->
    +-- ipc-guards.ts                  # Runtime payload validation for IPC handlers
    +-- csp.ts                         # Content-Security-Policy directives
    +-- types.ts                       # Domain interfaces (ConversionOptions, MediaInfo, ...)
    +-- terms.ts                       # Versioned Terms & Conditions (TERMS_VERSION)
    +-- logger.ts                      # Timestamped logger (main/renderer)
    +-- log-constants.ts               # Shared log message constants (599 exported) <!-- drift:log-constants=599 -->
    +-- validation.ts                  # Time/scale/bitrate/range validation helpers
    +-- math.ts                        # Math helpers (clamp, round, percent)
    +-- progress.ts                    # Progress/ETA computation helpers
    +-- estimate.ts                    # Output-size estimation helpers
    +-- media-options.ts               # Media option normalization helpers
    +-- codec-classification.ts        # Codec family/encoder-type classification
    +-- codec-containers.ts            # Codec <-> container compatibility mapping
    +-- file-extensions.ts             # Supported extension lists + category grouping
    +-- hwaccel-settings.ts            # Hardware-acceleration settings types/constants
    +-- transcoder-constants.ts        # Transcoder flags, defaults, labels
    +-- mcp-settings.ts                # MCP settings contract + port constants/sanitizers
    +-- mcp-ui.ts                      # MCP Apps UI resource contract
    +-- copilot.ts                     # Copilot plan request/result contracts
    +-- video-filters.ts               # Curated video filter presets + chain normalization
    +-- remux-utils.ts                 # Remux/demux argument builders and validation
    +-- demux-utils.ts                 # Demux target -> ConversionOptions builders
    +-- audit.ts                       # Mutating-operation audit entry contract + guard
    +-- ai/                            # Copilot/AI contracts and planners (analyze, recommend, workflow, STT, translation, …)
    ¦   +-- index.ts                   # Barrel export for the AI planner modules
    ¦   +-- types.ts                   # Shared AI contracts (provider, intent, constraints)
    ¦   +-- settings.ts                # AiSettingsView / AiSettingsUpdate / connect-test results
    ¦   +-- provider.ts                # Provider interface + capabilities
    ¦   +-- connector.ts               # Connector contract
    ¦   +-- llm.ts                     # LLM request/response helpers
    ¦   +-- connect-error.ts           # Normalized provider connection errors
    ¦   +-- analyze.ts                 # Media analysis (compat / quality / size)
    ¦   +-- advisor.ts                 # Encoder/hardware-path advice
    ¦   +-- agent.ts                   # Agent planning over a folder of media
    ¦   +-- chapters.ts                # Chapter generation
    ¦   +-- edit.ts                    # Edit/clip planning
    ¦   +-- error-explain.ts           # Error explanation + fixes
    ¦   +-- estimate.ts                # Output-size estimation
    ¦   +-- folder.ts                  # Folder-level analysis
    ¦   +-- highlight.ts               # Scene/highlight detection
    ¦   +-- media-facts.ts             # Shared media fact extraction
    ¦   +-- quality.ts                 # Output quality reports
    ¦   +-- recommend.ts               # Setting recommendations
    ¦   +-- similarity.ts              # Duplicate / near-duplicate detection
    ¦   +-- social.ts                  # Social-platform packaging plans
    ¦   +-- stt.ts                     # Speech-to-text contracts
    ¦   +-- subtitles.ts               # Subtitle contracts
    ¦   +-- summarize.ts               # Summarization + topics
    ¦   +-- target-size.ts             # Compress-to-target ladder
    ¦   +-- text.ts                    # Shared text utilities
    ¦   +-- transcript.ts              # Transcript contracts
    ¦   +-- transcript-search.ts       # Transcript search + spans
    ¦   +-- translate.ts               # Translation contracts
    ¦   +-- units.ts                   # Unit conversions
    ¦   +-- validate.ts                # Output validation checks
    ¦   +-- workflow.ts                # Multi-step workflow plans
    +-- profiles/                      # Conversion profiles
    ¦   +-- builtin.ts                 # 115 built-in profiles across 8 categories <!-- drift:builtin-profiles=115 --> <!-- drift:profile-categories=8 -->
    ¦   +-- categories.ts              # Profile category metadata (web-social, devices, video, professional, streaming, audio, images, advanced)
    ¦   +-- index.ts                   # Profile types + helpers
    ¦   +-- types.ts                   # Profile category metadata types
    +-- workflows/                     # Workflow model shared by renderer, preload and main
    ¦   +-- types.ts                   # Definition, plan, step and run-event types
    ¦   +-- node-kinds.ts              # Node kinds, executable kinds and media compatibility
    ¦   +-- defaults.ts                # Empty graphs, default settings and ids
    ¦   +-- references.ts              # {{nodeId.field}} reference resolution
    ¦   +-- validate.ts                # Graph validation + topological ordering
    ¦   +-- compile.ts                 # Validator -> ordered steps + temp path compiler
    ¦   +-- limits.ts                  # Bounded JSON limits + store paths
    ¦   +-- input-source.ts            # Input source parsing and normalization
    ¦   +-- mux-options.ts             # Mux option builders for workflow steps
    ¦   +-- schema.ts                  # zod schemas + parse helpers for all IPC/disk payloads
    ¦   +-- media-kind.ts              # Media kind classification helpers
    ¦   +-- node-status.ts             # Node run status values and transitions
    ¦   +-- output.ts                  # Output target resolution helpers
    ¦   +-- electron-api.types.ts      # Renderer bridge typings
    ¦   +-- index.ts                   # Public shared-model exports
    ¦   +-- __tests__/                 # Model, schema, validate and compile tests
    +-- analytics/                     # Lightweight analytics service + events
        +-- AnalyticsService.ts        # Facade singleton (initAnalytics / recordAnalyticsEvent / …)
        +-- types.ts                   # AnalyticsProvider contract ("port")
        +-- events.ts                  # Authoritative event taxonomy (names, payloads, groups, tiers)
        +-- analytics-summaries.ts     # Aggregate/summary helpers for dashboards
        +-- featureFlags.ts            # Feature-flag definitions and evaluation
        +-- featureFlagDefaults.ts     # Default feature-flag values
        +-- personProperties.ts        # Person-property normalization for analytics
        +-- sanitize.ts                # Event/property sanitization before sending
        +-- noopProvider.ts            # Safe no-op fallback

e2e/                                  # Vitest end-to-end tests (Playwright drives the packaged Electron app)
+-- vitest.e2e.config.ts              # Vitest config for e2e (node env, 60s timeout)
+-- vitest.e2e.real.config.ts         # Vitest config for real conversion tests
+-- helpers.ts                         # E2E helper utilities
+-- cli.spec.ts                        # CLI binary e2e tests
+-- hostile-preload.d.ts               # Types for the hostile preload fixture
+-- quarantine.json                    # Quarantined (known-flaky) e2e specs
+-- fixtures/
¦   +-- app.ts                         # Electron app launch/teardown helpers
+-- mocks/
¦   +-- control.ts                     # Typed helpers for driving mock electronAPI
¦   +-- main-store.js                  # In-memory state backing the mock preload
¦   +-- preload.js                     # Mock preload (replaces real preload in test mode)
+-- mcp/                               # MCP end-to-end specs
¦   +-- stdio.spec.ts                  # stdio handshake + tool catalogue
¦   +-- http-standalone.spec.ts        # Standalone HTTP transport + auth
¦   +-- embedded-gui.spec.ts           # Embedded HTTP server with GUI-parity tools
¦   +-- mcp-apps.spec.ts               # MCP Apps UI bridge + approval flow
¦   +-- vscode-client.spec.ts          # VS Code MCP client configuration
¦   +-- vscode-ui.spec.ts              # VS Code UI integration
+-- quarantine/                        # Quarantined spec bodies (see quarantine.json)
+-- specs/                             # 35 E2E spec files (43 e2e files total) <!-- drift:e2e-specs=35 -->
    +-- shell.spec.ts
    +-- convert.spec.ts
    +-- batch.spec.ts
    +-- workflows.spec.ts
    +-- audio-extract.spec.ts
    +-- image-compress.spec.ts
    +-- media-info.spec.ts
    +-- settings.spec.ts
    +-- logs.spec.ts
    +-- video-cut.spec.ts
    +-- profiles.spec.ts              # Conversion profile selection + custom profiles
    +-- terms-gate.spec.ts            # Terms & Conditions gate (accept / reject)
    +-- real-convert.spec.ts

perf/                                 # Performance benchmarks (Vitest config perf/vitest.perf.config.ts)
+-- baseline.json                     # Committed perf baseline for npm run perf:compare
+-- cli-batch.perf.test.ts            # CLI batch throughput
+-- conversion-benchmark.perf.test.ts # End-to-end conversion benchmarks
+-- extraction.perf.test.ts           # Waveform/thumbnail extraction
+-- ipc-overhead.perf.test.ts         # IPC round-trip latency
+-- job-card-render.perf.test.tsx     # Job card render cost
+-- large-file.perf.test.ts           # Large media handling
+-- memory-leak.perf.test.ts          # Peak RSS / leak detection
+-- phase8-io.perf.test.ts            # I/O pipeline benchmarks
+-- phase8-queue.perf.test.ts         # Queue pipeline benchmarks
+-- process-lifecycle.perf.test.ts    # Main process boot/shutdown
+-- queue-concurrency.perf.test.ts    # Parallel queue scaling
+-- startup.perf.test.ts              # Cold-start timings
+-- test-utils.ts                     # Shared benchmark helpers
+-- fixtures/generate-media.cjs       # Synthetic media generators

bin/                                  # Packaged CLI entry points
+-- encodex.js                        # `encodex` launcher (wraps the Electron binary)

scripts/                              # Build/CI helper scripts (lint configs, gates, generators)
+-- check-doc-drift.mjs               # Documentation drift checker (wiki/docs/site vs source)
+-- validate-locales.mjs              # Locale key/value consistency gate
+-- sync-locale-keys.mjs              # Locale key backfill/sync
+-- audit-gate.mjs                    # Blocking dependency-audit gate
+-- coverage-floor-gate.mjs           # Per-file coverage ratchet
+-- coverage-baseline.mjs             # Coverage baseline generation
+-- coverage-diff.mjs                 # Coverage delta report
+-- mutation-scope.mjs                # Mutation scope computation
+-- mutation-delta.mjs                # Mutation delta vs baseline
+-- flake-detect.mjs                  # Flaky test detection
+-- mcp-smoke.mjs                     # MCP stdio smoke test
+-- mcp-full-test.mjs                 # MCP tool-catalogue regression run
+-- perf-compare.mjs                  # Perf baseline comparison
+-- generate-posthog-config.mjs        # Bakes the PostHog app key into src/main/generated/
+-- generate-blog.mjs                 # Generates the release blog index
+-- generate-rss.mjs                  # Generates the site feed
+-- normalize-build.mjs               # Normalizes the built docs site
+-- fetch-media-binaries.mjs          # Downloads platform ffmpeg/ffprobe binaries
+-- locale-backfill.mjs               # Backfills missing locale keys
+-- update-translations.mjs           # Applies translation updates
+-- generate-desktop-icons.mjs        # Generates desktop icons from the app icon
+-- capture-screens.mjs               # Captures app screenshots for the site
+-- add-ogimage.mjs                   # Generates social preview images
+-- eslint.*.config.mjs               # Per-rule ESLint configurations

eslint-rules/                         # Custom ESLint rule implementations (+ node:test suites)

assets/                               # Icons and other static app assets
```

> **Note:** the former `src/main/monitoring/`, `src/renderer/monitoring/` and
> `src/shared/monitoring/` trees (Sentry error monitoring) were removed, together
> with the Aptabase providers. Usage analytics are handled by PostHog in
> `src/main/analytics/`, `src/renderer/analytics/` and `src/shared/analytics/`.