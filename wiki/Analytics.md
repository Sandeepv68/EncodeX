# 📊 Usage Analytics (PostHog)

EncodeX records anonymous, **categorical-only** usage events through a
provider-agnostic analytics layer. Application code only talks to the shared
facade; PostHog is the adapter behind it.

Error capture, feature flags and application logs share the same backend and
the same consent switch — see [[Monitoring]].

> **Note:** the Aptabase backend was removed alongside Sentry in
> `1.0.0-beta.13`. There is no `APTABASE_APP_KEY`, no
> `@aptabase/electron` dependency and no `src/*/analytics/aptabase*Provider.ts`
> any more. `ANALYTICS_PROVIDER` now accepts `posthog` or `noop`.

## Architecture

```
App code ──► shared/analytics facade (initAnalytics / recordAnalyticsEvent / ...)
                  │ AnalyticsProvider interface
                  ▲
    PostHogMainProvider      NoopProvider
    (main process)           (default / consent off)
                  ▲
    PostHogRendererProvider
    (renderer → IPC → main; no token in the renderer bundle)
```

- `src/shared/analytics/types.ts` — provider contract ("port").
- `src/shared/analytics/events.ts` — **authoritative taxonomy**: 138 event
  names, categorical payloads, functional group (`ANALYTICS_EVENT_GROUP`) and
  rollout tier (`ANALYTICS_TIER`). Audit this file before adding a new event.
- `src/shared/analytics/sanitize.ts` — shared prop sanitizer used by every
  adapter.
- `src/shared/analytics/AnalyticsService.ts` — facade singleton; never throws,
  no-ops before init and while consent is off, buffers pre-init events.
- `src/shared/analytics/featureFlags.ts` — the single place flag keys are
  named, so the app and the PostHog project can never drift apart.
- `src/main/analytics/posthogMainProvider.ts` — the **only** module that
  constructs the PostHog client; also forwards AI Observability generations
  and the OpenTelemetry log export.
- `src/main/analytics/providerFactory.ts` — backend selection from config/env.
- `src/renderer/analytics/posthogRendererProvider.ts` — renderer adapter;
  events relay over `IPC.ANALYTICS_TRACK_EVENT` to the main-process provider.
  The renderer never sees a backend credential.

## Configuration

| Variable | Purpose |
| -------- | ------- |
| `POSTHOG_PROJECT_TOKEN` | Enables PostHog when present (main process only; public project token). Baked by `npm run gen:posthog-config`; the runtime env wins. |
| `POSTHOG_HOST` | PostHog ingestion host (for example `https://us.i.posthog.com`); required when PostHog is active. |
| `POSTHOG_ENVIRONMENT` | Environment label used for the release marker. |
| `POSTHOG_AI_CAPTURE_CONTENT` | Set to `true` to send AI prompt/completion content to PostHog AI Observability. Default is metadata only. |
| `POSTHOG_SURVEYS_ENABLED` | Set to `true` to enable in-app surveys. Default `false`. |
| `POSTHOG_WEB_ANALYTICS_ENABLED` | VitePress site only — not read by `src/`. |
| `ANALYTICS_PROVIDER` | Optional override: `posthog` \| `noop`; otherwise PostHog wins when its token is present. |
| `ANALYTICS_GROUPS` | Per-group emission gate (comma-separated); a noisy group can be disabled without a release. |

Groups: `lifecycle`, `onboarding`, `nav`, `convert`, `image`, `audio`, `cut`,
`queue`, `profiles`, `settings`, `mcp`, `updates`, `hw`, `cli`, `ux`.

The `analytics_group_gate` feature flag adds a second, remote way to silence
groups: its payload lists the groups to suppress, so the decision can be
changed in PostHog without shipping a build.

## Privacy & consent

- On by default, but fully user-controllable via _Settings → Usage data & error
  reporting_. Consent persists to `analytics-consent.json` in the user-data
  directory and is honored by the GUI and the CLI.
- Store-managed builds default to **off** until the user answers.
- `telemetry_opt_out` fires *before* disabling; `telemetry_opt_in` fires
  *after* re-enabling.
- **Privacy contract:** payloads are categorical-only — no media content, file
  names, folder paths, file sizes, or personal identifiers. Durations/counts
  are bucketed; the adapter strips non-serializable props as defense in depth.
  PostHog uses a random anonymous installation id persisted in `userData` for
  cross-session retention; it is not derived from hardware or accounts.
- **AI Observability is metadata-only by default** (model, latency, token
  counts, error status). Prompt/completion content is sent only when
  `POSTHOG_AI_CAPTURE_CONTENT=true` is explicitly configured.

## Event catalog & dashboards

See `src/shared/analytics/events.ts` for every event, payload schema, group,
and tier. Recommended funnels, feature-adoption and retention queries live in
`docs/ANALYTICS.md`.

A committed snapshot of the taxonomy is checked in CI by
`npm run analytics:schema-check`, so an event added to `events.ts` without
wiring it up fails the build.

## Swapping backends later

1. Add an adapter implementing `AnalyticsProvider` (main and renderer).
2. Register it in the respective `providerFactory.ts`.
3. Set `ANALYTICS_PROVIDER=<new>`.
4. Remove the adapters + package for any backend you no longer ship.

No application code, IPC surface, or consent logic changes.
