# Usage Analytics (PostHog)

Anonymous, categorical usage analytics for EncodeX. PostHog is the only
analytics backend; when no project token is configured, analytics run as a no-op.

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

No DSN/token is shipped in the renderer bundle; the main process owns secrets.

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
