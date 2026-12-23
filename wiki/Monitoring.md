# 🛡️ Observability & Logs (PostHog)

EncodeX has a **single** observability backend: [PostHog](https://posthog.com).
Error capture, product analytics, feature flags, AI Observability and
application logs all flow through the same consent-gated pipeline.

> **Note:** the standalone Sentry error-monitoring layer was removed in
> `1.0.0-beta.13` (commit `chore: remove sentry and aptabase integrations`).
> There is no `SENTRY_DSN`, no `MONITORING_PROVIDER`, no
> `src/*/monitoring/` directory and no `userData/monitoring-consent.json`
> any more. Error reporting now rides on PostHog's `captureException`.

## Architecture

```
App code ──► shared/analytics facade (AnalyticsService)
                  │ AnalyticsProvider interface
                  ▲
    PostHogMainProvider        NoopProvider
    (main process, posthog-node) (default / consent off)
                  ▲
    PostHogRendererProvider
    (renderer → IPC → main; no token in the renderer bundle)

Console output ──► log hub (main) ──► Logs page + detached window
                              └───► OpenTelemetry OTLP export → PostHog
```

- `src/shared/analytics/AnalyticsService.ts` — facade singleton; never throws,
  no-ops before init and while consent is off.
- `src/main/analytics/posthogMainProvider.ts` — the **only** module that
  constructs the PostHog client; also owns exception capture, AI Observability
  generations, and the log-export observer.
- `src/renderer/analytics/posthogRendererProvider.ts` — renderer adapter;
  events travel over IPC so **the project token never enters the renderer
  bundle**.
- `src/main/logs/log-hub.ts` — the in-memory broadcast hub shared by both
  processes.
- `src/renderer/pages/Logs.tsx` — the in-app log viewer.

## What gets reported

| Signal | How it reaches PostHog |
| ------ | ---------------------- |
| Uncaught exceptions / unhandled rejections (main) | `posthog-node` `enableExceptionAutocapture` |
| Renderer exceptions | `posthog-js` exception autocapture + the `analytics-capture-exception` IPC relay |
| Errors logged via `Logger.error(...)` | The log hub exports ERROR-level entries as OpenTelemetry log records |
| AI generations & spans | `$ai_generation` / `$ai_span` (metadata only by default) |
| Product events | `capture()` with categorical payloads — see [[Analytics]] |
| Page views | `$pageview` + `$screen`, one per route change |
| All log output | OpenTelemetry OTLP log export (`POSTHOG_LOGS_ENABLED`, default on) |

Plain `console.log` output is **not** reported as an error, but it *is* visible
in the Logs page and in the OTLP log stream.

### OpenTelemetry log export

The main process exports the log hub's entries to PostHog as OTel log
records. Records are posted to `<POSTHOG_HOST>/i/v1/logs` with a bearer token
and carry the attributes `app.version`, `app.channel`, `app.environment`,
`posthogDistinctId`, `sessionId`, `log.source`, `log.seq` and
`log.timestamp`. Bodies are flattened and sanitized, and truncated at 4000
characters.

## Configuration

| Variable | Purpose |
| -------- | ------- |
| `POSTHOG_PROJECT_TOKEN` | Enables PostHog when present (main process only; public project token). Baked by `npm run gen:posthog-config`; the runtime env wins. |
| `POSTHOG_HOST` | Ingestion host (for example `https://us.i.posthog.com`); required when PostHog is active. |
| `POSTHOG_ENVIRONMENT` | Environment label used for the release marker and OTel attributes. |
| `POSTHOG_LOGS_ENABLED` | Set to `false` to stop the OpenTelemetry log export. Default `true`. |
| `POSTHOG_SURVEYS_ENABLED` | Set to `true` to enable in-app surveys. Default `false`. |
| `POSTHOG_AI_CAPTURE_CONTENT` | Set to `true` to send AI prompt/completion content. Default is metadata only. |
| `LOG_LEVEL` | Minimum level for the shared `Logger` (`DEBUG` \| `INFO` \| `WARN` \| `ERROR`). Default `DEBUG`. |
| `ANALYTICS_PROVIDER` | Optional override: `posthog` \| `noop`. |

## The Logs page

The Logs page (`/logs`) is the local diagnostic surface:

- **Levels** — filter by `DEBUG`, `INFO`, `WARN`, `ERROR`, or show everything.
- **Search** — free-text over timestamp, level, source and text.
- **Clear** — empties the shared hub and every window at once.
- **Export** — downloads the *filtered* entries as
  `encodex-logs-<timestamp>.txt`, one line per entry.
- **Detach** — opens the Logs page in its own window, which keeps streaming
  while the main window is busy.
- **Audit panel** — the most recent mutating operations, side by side with
  the log stream.
- **Hotkeys** — `Ctrl+L` clear, `Ctrl+Shift+D` download, `F` focus search.

Log entries are `{ timestamp, level, text, source: 'main' | 'renderer', seq }`.
The hub keeps a bounded ring of the **2000** most recent entries and the
renderer store keeps the same cap, truncating text at 2000 characters.
**Nothing is written to disk** — logs are in-memory only, and the only
persisted export is the `.txt` file the user downloads. The only on-disk
analytics artifacts are `analytics-consent.json`, `analytics-flags.json`,
`analytics-release-marker.json` and `analytics-install-id.txt`.

### IPC channels

| Channel | Direction | Purpose |
| ------- | --------- | ------- |
| `log-message` | main → renderer | Push a live log entry |
| `logs-history` | renderer → main | Fetch the buffered history |
| `logs-publish` | renderer → main | Publish a renderer entry to the hub |
| `logs-clear` | renderer → main | Clear the shared history |
| `logs-cleared` | main → renderer | Notify every window the history was cleared |
| `logs-window-open` | renderer → main | Open the detached Logs window |
| `logs-window-state` | main → renderer | Push the detached window's id (or `null`) |

## Privacy & consent

- Reporting is **on by default** but fully user-controllable via _Settings →
  Usage data & error reporting_. The toggle persists to
  `userData/analytics-consent.json` and is honored by both the GUI and the CLI.
- Store-managed builds default to **off** until the user answers.
- Turning it off closes the backend at runtime; nothing is captured afterwards.
- **Privacy contract:** payloads are categorical-only — no media content, file
  names, folder paths, file sizes, or personal identifiers. Durations and
  counts are bucketed. PostHog uses a random anonymous installation id
  persisted in `userData`; it is not derived from hardware or accounts.

## Feature flags

Flags are evaluated **only in the main process** (with a 2-second timeout),
cached to `userData/analytics-flags.json`, and resolved to the renderer over
IPC. The app evaluates exactly two flags:

| Flag | Default | Owner | Purpose |
| ---- | ------- | ----- | ------- |
| `workflows_page` | on in development builds | `workflows` | Gates the Workflows page, its nav entry, and the dashboard cards that link to it |
| `analytics_group_gate` | `true` | `analytics` | Remote-config payload listing analytics groups to suppress |

## Adding another backend later

The `AnalyticsProvider` interface is still a port, so a new backend is a
contained change:

1. Add an adapter implementing `AnalyticsProvider` (main and renderer side).
2. Register it in the respective `providerFactory.ts`.
3. Set `ANALYTICS_PROVIDER=<new>`.
4. Remove the adapters + package for any backend you no longer ship.

No application code, IPC surface, or consent logic changes.
