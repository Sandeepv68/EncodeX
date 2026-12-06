# Release Preparation Plan: 1.0.0-beta.12

**Status:** In progress
**Previous release:** `1.0.0-beta.11` (tag `v1.0.0-beta.11`)
**Proposed release:** `1.0.0-beta.12`, tag `v1.0.0-beta.12`

## Objective

Ship `1.0.0-beta.12` as a pre-release containing Microsoft Store publishing support and Store/telemetry hardening since beta.11.

## Included since v1.0.0-beta.11

- Microsoft Store APPX packaging (`appx`) and Store build workflow.
- Store-managed update behavior (no in-app download/install; Store delivers updates).
- First-run telemetry consent dialog (default off until answered for Store builds).
- Sentry scrubbing for user paths/emails in Store/main diagnostics.
- Single-instance GUI lock / second-instance focus.
- Footer Store-managed update notice auto-hides after 20 seconds.
- Local Windows APPX sideload testing guide and cert-script fix.

## Release gates

- [ ] PR #383 merged to `master` (or included in release branch).
- [ ] Version bumped to `1.0.0-beta.12` (`package.json`, lockfile, NOTICE, .env.example, docs/site/wiki refs as needed).
- [ ] CHANGELOG updated with `1.0.0-beta.12`.
- [ ] Full CI green on release commit/tag.
- [ ] Create and push tag `v1.0.0-beta.12` from `master`.
- [ ] Run `Microsoft Store` workflow on `refs/tags/v1.0.0-beta.12` with a new monotonic `build_number`.
- [ ] Confirm ARM64 Store package contains native ARM64 ffmpeg/ffprobe (no x64 fallback) before Store submission.
- [ ] Complete Store packaged smoke, Partner Center metadata/privacy/IARC, then submit.
