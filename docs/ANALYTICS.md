# Usage Analytics (PostHog)

Anonymous, categorical usage analytics for EncodeX. PostHog is the only
analytics backend; when no project token is configured, analytics run as a no-op.

> **Note:** the Aptabase backend was removed together with the Sentry error
> backend. There is no `APTABASE_APP_KEY`, no `@aptabase/electron` dependency
> and no `src/*/analytics/aptabase*Provider.ts` any more. `ANALYTICS_PROVIDER`
> now accepts `posthog` or `noop`.

## Architecture

```text
????????????????????????????????    ????????????????????????????????
?   main process               ?    ?   renderer                   ?
?  AnalyticsService (facade)   ?    ?  AnalyticsService (facade)   ?
?            ?                 ?    ?            ?                 ?
?     providerFactory          ?    ?     providerFactory          ?
?        ?????????             ?    ?        ?????????             ?
?  PostHogMainProvider  Noop   ?    ?  PostHogRendererProvider Noop?
????????????????????????????????    ????????????????????????????????
```

- Both facades share the same API/consent semantics.
- Main process owns consent (`userData/analytics-consent.json`) and the real
  PostHog client/token. Renderer receives only enabled/backend/config state via IPC.
- Renderer analytics events are forwarded to main over IPC; backend SDK details
  never leak into app code.

## Key files

- `src/shared/analytics/types.ts` / `AnalyticsService.ts` / `events.ts` / `noopProvider.ts`
- `src/main/analytics/posthogMainProvider.ts`
- `src/main/analytics/providerFactory.ts`
- `src/main/analytics/consent.ts` / `ipcBridge.ts`
- `src/renderer/analytics/posthogRendererProvider.ts`
- `src/renderer/analytics/providerFactory.ts`

## Configuration

| Variable | Purpose |
| --- | --- |
| `POSTHOG_PROJECT_TOKEN` | Enables PostHog when present (main process only). |
| `POSTHOG_HOST` | PostHog ingest host (e.g. `https://us.i.posthog.com`). |
| `POSTHOG_ENVIRONMENT` | Environment label (defaults from `NODE_ENV`). |
| `POSTHOG_DEBUG` | Set to `1` for verbose PostHog logs in local dev. |
| `ANALYTICS_PROVIDER` | Optional override: `posthog` or `noop`. |
| `ANALYTICS_GROUPS` | Optional comma-separated event-group gate. |
| `POSTHOG_LOGS_ENABLED` | Set to `false` to stop the OpenTelemetry log export. Default `true`. |
| `POSTHOG_SURVEYS_ENABLED` | Set to `true` to enable in-app surveys. Default `false`. |
| `POSTHOG_AI_CAPTURE_CONTENT` | Set to `true` to send AI prompt/completion content. Default is metadata only. |

No DSN/token is shipped in the renderer bundle; the main process owns secrets.

## Feature flags

Flags are evaluated in the main process only, with a 2-second timeout, cached to
`userData/analytics-flags.json`, and resolved to the renderer over IPC. The app
evaluates exactly two flags, both named in `src/shared/analytics/featureFlags.ts`:

| Flag | Default | Owner | Purpose |
| --- | --- | --- | --- |
| `workflows_page` | on in development builds | `workflows` | Gates the Workflows page, its nav entry, and the dashboard cards that link to it |
| `analytics_group_gate` | `true` | `analytics` | Remote-config payload listing analytics groups to suppress |

## Observability

PostHog is also the only observability backend. Uncaught exceptions and
unhandled rejections are captured in both processes, renderer exceptions relay
over `analytics-capture-exception`, AI generations are reported as
`$ai_generation` / `$ai_span`, and application log entries are exported to
PostHog as OpenTelemetry log records at `<POSTHOG_HOST>/i/v1/logs`. The in-app
Logs page shows the same entries locally. See the wiki's *Observability & Logs*
page for details.

## Consent

- Single telemetry consent stored in `userData/analytics-consent.json`.
- Default is enabled (opt-out), except Store-managed builds which default off
  until the user answers.
- IPC: `analytics-get-state`, `analytics-set-enabled`.

## Event rules

- No PII, no file paths, no raw commands, no file contents.
- Use categorical/normalized properties from `AnalyticsService` sanitization.
- Add new events/schemas in `src/shared/analytics/events.ts`.

## Verification

```powershell
npm run typecheck
npm test
```

Manual: set `POSTHOG_PROJECT_TOKEN` and `POSTHOG_HOST`, run the app, toggle
telemetry in Settings, and confirm events appear in PostHog.
