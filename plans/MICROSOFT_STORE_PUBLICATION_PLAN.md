# Microsoft Store Publication Plan: EncodeX (Windows)

**Status:** Draft, ready for review
**Owner:** Maintainer (Sandeep Vattapparambil / Sandeepv68)
**Created:** 2026-12-02
**Target channel:** Microsoft Store, Windows 10 1809+ and Windows 11, x64 + ARM64
**App version at time of writing:** `1.0.0-beta.11` (`package.json:3`)
**Related plans:** `plans/RELEASE_PREP_PLAN.md`, `plans/PRODUCT_LAUNCH_GROWTH_PLAN.md`, `plans/CI_CD_EXPANSION_PLAN.md`

---

## 1. Objective

Ship EncodeX as a **free, Store-distributed Windows desktop app** while keeping the current GitHub/NSIS release channel untouched.

Success means:

1. EncodeX is reserved in Partner Center as a Store product.
2. A signed-for-test, Store-uploadable package builds reproducibly from this repo.
3. The Store build passes certification with no runtime differences that break the core conversion workflow.
4. Store users get updates through the Store, not the in-app GitHub updater.
5. The Store listing (assets, copy, privacy, support) is complete and accurate.

Non-goals for the first submission:

- Replacing or retiring the GitHub Releases NSIS installer.
- Publishing to the Store for macOS/Linux (not applicable).
- Paid features, in-app purchases, or licensing.
- File associations and protocol handlers (deferred; see D10).

---

## 2. Status Legend and Progress Tracker

Status legend:

- `[ ]` Not started
- `[/]` In progress
- `[x]` Done
- `(manual)` Requires action outside the repo (Partner Center, portal, legal review)

| #   | Workstream                                                                      | Status       |
| --- | ------------------------------------------------------------------------------- | ------------ |
| 0   | Partner Center account, name reservation, identity values                       | [/] (manual) |
| 1   | Packaging route decision and build configuration                                | [x]          |
| 2   | Runtime changes for Store behavior (updater, AUMID, telemetry, single instance) | [/]          |
| 3   | Package branding assets (tiles/logos) and listing assets                        | [/]          |
| 4   | Local package build + install/smoke verification                                | [/]          |
| 5   | CI job that produces Store packages                                             | [/]          |
| 6   | Partner Center submission (packages, listing, age rating, pricing)              | [ ] (manual) |
| 7   | Certification, fixes, resubmission                                              | [ ] (manual) |
| 8   | Release, flights, post-launch monitoring                                        | [ ]          |

---

## 3. Recommended Route (Decision Summary)

**Primary route:** use the **electron-builder `appx` target already present in the installed toolchain** (electron-builder `26.18.1`) to produce a Windows Store package, and let Microsoft Store sign it. Do **not** require an EV/OV code-signing certificate for Store submission.

**Why this route:**

- The repo already depends on `electron-builder@^26.15.3` (`package.json:184`) and `node_modules/app-builder-lib/out/targets/AppxTarget.js` exists. The `appx` target is Windows-only and can run on `windows-latest` CI.
- With no signing certificate configured, electron-builder explicitly treats the build as a "Windows Store only build" and does not sign it (`node_modules/app-builder-lib/out/codeSign/windowsSignToolManager.js:103`). The Store re-signs uploaded packages.
- The existing renderer/main build pipeline, `extraResources` (FFmpeg, NOTICE, LICENSES), and `files` globs are reused as-is.
- The only new build-level inputs are Partner Center identity values and package assets.

**Fallback route (only if Partner Center rejects the raw `.appx`):** repackage the same staged payload as `.msix` with `makeappx` and a Store identity manifest, or use current MSIX tooling. Validate the accepted format in Phase 1 with a throwaway upload before investing further.

**Explicitly rejected for v1:**

- The Microsoft Store "app type" that downloads a Win32 installer at first run. Store policy disallows apps that fetch and run their own installer/updater.
- Self-updating MSIX/APPX. The Store owns updates.

---

## 4. Current-State Audit (What Exists Today)

### 4.1 Build facts

| Item                             | Value                                        | Source                                                   |
| -------------------------------- | -------------------------------------------- | -------------------------------------------------------- |
| Product name                     | `EncodeX`                                    | `package.json:211`                                       |
| App id                           | `com.encodex.app`                            | `package.json:210`                                       |
| Current Windows target           | `nsis` only                                  | `package.json:249`                                       |
| Windows artifact name            | `EncodeX-<version>-<arch>-setup.exe`         | `package.json:251`                                       |
| CI release targets               | NSIS x64 + ARM64, DMG, AppImage              | `.github/workflows/release.yml:311-338`                  |
| Installed electron-builder       | `26.18.1`                                    | `node_modules/electron-builder/package.json`             |
| Electron                         | `43.8.3`                                     | `node_modules/electron/package.json`                     |
| Installed AppX target            | present                                      | `node_modules/app-builder-lib/out/targets/AppxTarget.js` |
| Bundle size (current NSIS)       | ~401 MB                                      | `release/EncodeX-1.0.0-beta.11-x64-setup.exe`            |
| `author` field in `package.json` | absent                                       | `package.json`                                           |
| `homepage`/`repository` fields   | absent                                       | `package.json`                                           |
| Existing Windows icon            | `assets/icons/icon.ico`                      | `package.json:250`                                       |
| Existing AppX tile assets        | none                                         | no `build/appx/` directory                               |
| License                          | MIT (app), GPL-3.0-or-later (bundled FFmpeg) | `LICENSE`, `LICENSES/`, `NOTICE`                         |
| Privacy policy page              | exists                                       | `site/privacy.md`                                        |

### 4.2 Runtime facts that affect Store behavior

| Concern                     | Current behavior                                                | Location                                                               |
| --------------------------- | --------------------------------------------------------------- | ---------------------------------------------------------------------- |
| App User Model ID           | Hard-coded `com.encodex.app` on Windows                         | `src/main/index.ts:292`, `:307`                                        |
| Single-instance enforcement | **Not implemented**                                             | no `requestSingleInstanceLock` in `src/main`                           |
| In-app updater              | Checks GitHub Releases, downloads installer, launches it        | `src/main/updater.ts`                                                  |
| Launch at login             | Calls `app.setLoginItemSettings`                                | `src/main/ipc/system.ts:71`                                            |
| Telemetry consent           | **On by default**, opt-out                                      | `src/main/analytics/consent.ts`, `src/main/monitoring/consent.ts`      |
| Analytics/monitoring        | Aptabase, PostHog, Sentry                                       | `src/main/analytics/`, `src/main/monitoring/`, `src/shared/analytics/` |
| Volatile writes             | `userData`, `app.getPath('temp')`, `os.tmpdir()` — safe         | `src/main/updater.ts:734`, `src/main/automations/temp-files.ts:14`     |
| Read-only resource access   | `process.resourcesPath`, `app.getAppPath()` — safe              | `src/main/media-binaries.ts`, `src/main/paths.ts`                      |
| `.env` loading              | Loads `.env` from the current working directory at every launch | `src/main/index.ts:24-27`                                              |
| CLI mode                    | Activated by args/subcommands                                   | `src/main/index.ts:280-288`, `:327`                                    |
| MCP stdio mode              | Activated by `--mcp`                                            | `src/main/index.ts:298`                                                |
| MCP HTTP server             | Optional, binds localhost, off by default                       | `src/main/mcp/http-server.ts`                                          |
| Frameless/custom window     | Yes                                                             | `src/main/index.ts:498`, `:548`                                        |
| First-run Terms gate        | Yes                                                             | renderer flow referenced in `README.md`                                |

### 4.3 Known gaps that must be closed before submission

1. No `appx` configuration, no Partner Center identity values, no `author`/`publisherDisplayName`.
2. No tile/logo assets for AppX; electron-builder would fall back to generic sample assets.
3. `app.setAppUserModelId('com.encodex.app')` will not match the packaged AUMID, breaking taskbar grouping and toast notifications. _(fixed in code; packaged verification still required)_
4. No single-instance lock; Start-menu activation can spawn duplicate instances/windows. _(fixed in code; packaged verification still required)_
5. In-app updater violates Store update policy for Store-distributed apps. _(fixed in code)_
6. Opt-out telemetry must be disclosed accurately and reviewed against Store privacy requirements and the Store listing's "Privacy" section. _(first-run consent/default-off implemented for Store builds; listing/privacy disclosure still required)_
7. `dotenv` loads a working-directory `.env` even in packaged builds �?" a config-injection and telemetry-consent side channel. _(fixed in code)_
8. Launch-at-login uses a Win32 API path that packaged apps do not honor without a manifest startup task. _(hidden in Store builds)_
9. Store package version must be four numeric fields; the current `1.0.0-beta.11` collapses to `1.0.0.0` unless a build number is supplied.

---

## 5. Decisions Log

Record final choices here so later phases do not re-litigate them.

| ID  | Decision                      | Recommendation                                                                                                             | Rationale                                            |
| --- | ----------------------------- | -------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| D1  | Package format                | electron-builder `appx`; fall back to MSIX only if Partner Center rejects it                                               | Already in toolchain; least new infrastructure       |
| D2  | Who signs                     | Microsoft Store re-signs; no cert for submission                                                                           | electron-builder skips signing for Store-only builds |
| D3  | Local test install            | Self-signed test cert installed into `Trusted People`, or Developer Mode with a matching cert                              | AppX must be signed to sideload                      |
| D4  | Store updates                 | Disable the GitHub updater when `process.windowsStore === true`; show "Updates are delivered by Microsoft Store"           | Store policy                                         |
| D5  | AUMID                         | Do not override with `com.encodex.app` in Store builds; let the package identity govern (verify toasts)                    | Correct notification identity                        |
| D6  | Telemetry                     | Keep opt-out for GitHub builds; add a **first-run, explicit consent screen for Store builds**, or make Store builds opt-in | Lowest certification/legal risk                      |
| D7  | Version scheme                | `appx.setBuildNumber: true` + a dedicated monotonic `BUILD_NUMBER`; never regress                                          | 4-part Store version, unique per submission          |
| D8  | CLI/MCP in Store build        | Ship GUI + embedded MCP HTTP; do not promise stdio CLI unless an execution alias is added                                  | MSIX launch semantics                                |
| D9  | Launch at login               | Hide the setting in Store builds for v1                                                                                    | Needs a manifest StartupTask                         |
| D10 | CLI/MCP in Store build        | No app execution alias in v1; CLI/stdio MCP stay in GitHub/portable builds. Store build keeps GUI startup clean and embedded MCP HTTP server off by default/loopback-only when enabled. | Avoid unsupported Store shell surface                 |
| D11 | File associations / protocols | Defer to a later version                                                                                                   | Extra manifest surface and activation code           |
| D12 | Architecture                  | Ship x64 and ARM64 packages                                                                                                | Matches existing CI matrix                           |
| D13 | Store channel                 | First submit to a **private flight**, then public                                                                          | Limits blast radius                                  |
| D14 | Store listing languages       | Start with English + the six maintained locales; expand later                                                              | Listing work is separate from runtime i18n           |
| D15 | Automation                    | Manual Partner Center upload for v1; automate with the Microsoft Store Developer CLI later                                 | Fewer moving parts for first certification           |

---

## 5A. Dual-Channel Release Flow (GitHub Releases + Microsoft Store)

Both channels ship **from the same commit and the same source tree**. They are two packaging pipelines with different runtime behavior and different version numbers; there is no fork and no cherry-picking.

### 5A.1 Channel matrix

| Concern          | GitHub channel                              | Microsoft Store channel                                                  |
| ---------------- | ------------------------------------------- | ------------------------------------------------------------------------ |
| Trigger          | `git tag v<semver>` → `release.yml`         | Manual `workflow_dispatch` of `store.yml` against the same tag/ref (§11) |
| Build target     | NSIS x64/ARM64, DMG, AppImage               | `appx` x64/ARM64 only                                                    |
| Version          | `package.json` semver, e.g. `1.0.0-beta.11` | Four fields: `major.minor.patch.<BUILD_NUMBER>`                          |
| Signing          | Existing Windows signing, if configured     | Unsigned package for Store; Store re-signs (D2)                          |
| Updates          | In-app GitHub updater active                | Updater disabled; Store owns updates (D4)                                |
| Telemetry        | Opt-out, as today                           | Explicit first-run consent (D6)                                          |
| AUMID            | `com.encodex.app`                           | Package identity AUMID (D5)                                              |
| Login at startup | Existing toggle                             | Hidden (D9)                                                              |
| CLI / stdio MCP  | Full support                                | Limited or via execution alias (D8)                                      |
| Publication      | GitHub draft release → publish draft        | Partner Center submission → private flight → public                      |

### 5A.2 Day-one sequence

1. Finish all gates on `main`, then cut `v<semver>` exactly as today. `release.yml`'s `validate-version` still checks the tag against `package.json`; do **not** change `package.json.version` to a four-part Store version.
2. `release.yml` packages and uploads the draft GitHub release; publish the draft when ready. This channel is unaffected by Store work.
3. Run `store.yml` manually with `ref = refs/tags/v<semver>` and `build_number = <next monotonic value>`. It checks out that exact tag, so the Store package contains the same source as the GitHub release.
4. Sign the generated `.appx` with a local test certificate and run the Phase 4 verification matrix.
5. Rebuild with the Partner Center publisher identity and upload the x64 + ARM64 packages to a **private flight**; submit for certification.
6. After certification and a clean flight smoke test, expand to public rollout. Record the Store package version in `CHANGELOG.md` alongside the GitHub tag.

The two pipelines can run on the same day. They do **not** complete on the same day: Store certification adds external review time, so the Store build typically trails the GitHub release by days. Document this on the download page and in release notes.

### 5A.3 Version synchronization rule

- `BUILD_NUMBER` is the only Store-specific version input; keep it in a monotonic source (e.g. a GitHub Actions variable `STORE_BUILD_NUMBER` or a committed `store/build-number` file that CI bumps).
- Never submit a version lower than or equal to the last accepted Store version; Partner Center rejects regressions.
- Because electron-builder's AppX version writer drops the `-beta.N` suffix, two GitHub betas need different `BUILD_NUMBER` values if both are submitted to the Store.
- Keep `package.json.version` for the GitHub channel and the semver changelog. The mapping is: `v1.0.0-beta.11` + `BUILD_NUMBER=11` → Store package `1.0.0.11`.

### 5A.4 Artifact isolation

- Both jobs write into `release/`. On GitHub-hosted runners each job has a fresh workspace, so there is no collision; `store.yml` uploads only `release/*.appx` and `release.yml` stages only executables/disk images.
- Locally, either clean `release/` between channels or pass `--out` to electron-builder for the Store build so NSIS artifacts are never mixed into a Store upload.
- Never attach `.appx` files to the GitHub release unless intentional; users who install from GitHub should keep the GitHub updater behavior.

### 5A.5 Single-tag automation (optional, later)

To make one tag trigger both pipelines automatically:

- [ ] Add `on: workflow_run` to `store.yml`, filtered to successful `Release` workflow runs on tags, plus a `build_number` input/variable.
- [ ] Add Microsoft Store Developer CLI credentials (tenant/seller/client secret) as Actions secrets and a manual approval environment before `msstore submit`.
- [ ] Keep the manual submit gate for the first several releases; automate only after certification is predictable.

### 5A.6 Dual-channel release checklist

- [ ] Tag matches `package.json.version` for GitHub.
- [ ] `BUILD_NUMBER` increment recorded and greater than the last Store submission.
- [ ] `store.yml` dispatched against the exact release tag.
- [ ] Store artifacts verified (manifest identity/version, no secrets, licenses included).
- [ ] GitHub draft published.
- [ ] Store private flight submitted and certified.
- [ ] Store rollout percentage set.
- [ ] Store version + release tag linked in `CHANGELOG.md` and on `https://encodex.in/download`.
- [ ] Monitoring tags distinguish `store` from `nsis` environments.

---

## 6. Phase 0 — Account, Reservation, and Identity (manual)

### 6.1 Partner Center setup

- [ ] Create or confirm a Microsoft Partner Center developer account (individual or company).
  - Individual accounts are acceptable for free apps; company accounts require verification documents and may take longer.
- [ ] Complete payout/tax profile if required by the account type (required even for free apps in some regions).
- [ ] Confirm the account is allowed to publish "Apps and games" for Windows.

### 6.2 Reserve the app name

- [ ] Partner Center → **Apps and games** → **New product** → choose the **MSIX or PWA app** option for a packaged desktop app.
- [ ] Reserve the name **EncodeX** (or an available variant, e.g. `EncodeX Media Converter`).
  - The reserved name becomes the Store product name and constrains the package identity.
- [x] Record the reserved name and Store ID.

### 6.3 Capture identity values (fill this table)

These values are required verbatim in the package manifest. Get them from Partner Center → **Product management** → **Product identity**.

| Value                                         | Where it comes from               | Fill in                                                                                 |
| --------------------------------------------- | --------------------------------- | --------------------------------------------------------------------------------------- |
| Package/Identity/Name                         | Product identity                  | `EncodeX.in.EncodeXMediaConverter`                                                      |
| Package/Identity/Publisher                    | Product identity (`CN=...`)       | `CN=635BAB0A-5264-4464-953A-A52AB92786B4`                                               |
| Package/Properties/PublisherDisplayName       | Product identity                  | `EncodeX.in`                                                                            |
| Store ID                                      | Product identity                  | `9NWL11S50L1F`                                                                          |
| Package SID                                   | Product identity                  | `S-1-15-2-3549400665-2592762198-3455251587-1986952017-3509914800-2024720116-1748431211` |
| Package family name (derived, for AUMID)      | `<IdentityName>_<publisher hash>` | `EncodeX.in.EncodeXMediaConverter_dn1dv6e2parkm`                                        |
| Seller ID / tenant (only if automating later) | Account settings                  | `____________________`                                                                  |

> Note: The publisher `CN=` value is **not** something you invent. It is assigned by Partner Center and must match the manifest exactly or the upload fails validation.

### 6.4 Claim the storefront metadata

- [ ] Confirm the public privacy policy URL: `https://encodex.in/privacy` (source: `site/privacy.md`).
- [ ] Confirm the public support URL (GitHub Issues or `https://encodex.in/support`).
- [ ] Confirm the public website URL: `https://encodex.in`.
- [ ] Decide the support contact email to publish.

---

## 7. Phase 1 — Build Configuration

### 7.1 Add package metadata

Add the missing metadata to `package.json` (top level, not under `build`):

```jsonc
{
  "author": {
    "name": "Sandeep Vattapparambil",
    "email": "<support email>",
  },
  "homepage": "https://encodex.in",
  "repository": {
    "type": "git",
    "url": "https://github.com/Sandeepv68/EncodeX.git",
  },
  "buildVersion": "1.0.0", // optional; see D7 before adding
}
```

`author` (or `appx.publisherDisplayName`) is required by the AppX manifest writer. Without it the build fails with `Please specify "author" ... or "appx.publisherDisplayName"`.

### 7.2 Add the `appx` block

Do **not** add `appx` to `build.win.target`; keep `nsis` as the default so GitHub Releases are unchanged. Build Store packages by passing the target explicitly.

```jsonc
{
  "build": {
    "directories": {
      "output": "release",
      "buildResources": "build",
    },
    "appx": {
      "applicationId": "EncodeX",
      "identityName": "<Package/Identity/Name from Partner Center>",
      "publisher": "<Package/Identity/Publisher CN=... from Partner Center>",
      "publisherDisplayName": "Sandeep Vattapparambil",
      "displayName": "EncodeX",
      "languages": ["en-US"],
      "capabilities": ["runFullTrust"],
      "setBuildNumber": true,
      "backgroundColor": "#1F1F1F",
      "artifactName": "${productName}-${version}-${arch}.${ext}",
    },
  },
}
```

Notes:

- `runFullTrust` is auto-added for Electron apps, but declaring it explicitly documents the capability for reviewers.
- Add `privateNetworkClientServer` **only if** the MCP HTTP server must be reachable from other processes on the machine. Test whether it is needed; every extra capability is a review surface.
- `setBuildNumber: true` makes the package version `major.minor.patch.<BUILD_NUMBER>` (from `build.buildNumber` or a `BUILD_NUMBER`-family env var). See D7.

- [x] Add `build.appx` with the Partner Center identity, publisher, display names, `runFullTrust`, and build-number support.

### 7.3 Add build scripts

```jsonc
{
  "scripts": {
    "dist:store": "npm run build && electron-builder --win appx --x64 --publish never",
    "dist:store:arm64": "npm run build && electron-builder --win appx --arm64 --publish never",
    "dist:store:all": "npm run build && electron-builder --win appx --x64 --arm64 --publish never",
  },
}
```

When building in CI, run the media-binary staging step first so the bundled FFmpeg/ffprobe match the target arch:

```powershell
node scripts/fetch-media-binaries.mjs --platform=win32 --arch=x64
node scripts/fetch-media-binaries.mjs --platform=win32 --arch=arm64
npm run dist:store:all
```

The release workflow already does this per architecture (`.github/workflows/release.yml:363-366`); reuse that step for Store builds.

- [x] Add `dist:store`, `dist:store:arm64`, and `dist:store:all` without changing the default NSIS/DMG/AppImage targets.

### 7.4 Build-time Store flag

Introduce a single build-time boolean so runtime code can branch without `process.windowsStore` being the only signal (useful for local testing and for the renderer):

Option A (preferred): rely on Electron's built-in `process.windowsStore`, which is `true` only for packaged Store apps.

Option B: add a generated constant, e.g. `src/shared/generated/storeBuildConfig.ts`, emitted by a script from `ENCODEX_STORE_BUILD=1`, and expose it through the existing preload/IPC pattern.

Do not read `process.env` directly in the renderer.

### 7.5 Tile and logo assets

electron-builder looks for user AppX assets in `<buildResources>/appx/` (i.e. `build/appx/`). Create branded assets from the existing 1024px master (`assets/icons/Assets.xcassets/AppIcon.appiconset/1024.png`).

Required base files:

| File                               | Size    | Purpose                  |
| ---------------------------------- | ------- | ------------------------ |
| `build/appx/StoreLogo.png`         | 50×50   | Store listing tile       |
| `build/appx/Square44x44Logo.png`   | 44×44   | Taskbar/Start small tile |
| `build/appx/Square150x150Logo.png` | 150×150 | Start medium tile        |
| `build/appx/Wide310x150Logo.png`   | 310×150 | Wide tile                |

Recommended scale variants (so Windows renders crisply; also triggers `resources.pri` generation):

- `StoreLogo.scale-100/125/150/200/400.png`
- `Square44x44Logo.targetsize-16/24/32/48.png`
- `Square150x150Logo.scale-100/125/150/200/400.png`
- `Wide310x150Logo.scale-100/125/150/200/400.png`

Keep transparency where appropriate, and keep the logo legible at 44×44. Do not reuse the in-app splash image.

- [x] Add `scripts/generate-store-assets.mjs` and `npm run icons:store`; generate all 23 base, scale, and target-size assets in `build/appx/`.

### 7.6 Verify the toolchain works

- [x] Run `npm run dist:store` locally on Windows.
- [x] Confirm `release/EncodeX-<version>-x64.appx` exists.
- [x] Confirm the log line `AppX is not signed` / `Windows Store only build` appears (expected with no cert).
- [x] Unzip the `.appx` and inspect `AppxManifest.xml`: identity name, publisher, display name, version, arch, capabilities, executable path.
- [x] Build the ARM64 package and verify its manifest reports version `1.0.0.11` and architecture `arm64`.
- [ ] Verify FFmpeg/ffprobe conversion on ARM64 Windows: the upstream media packages have no Windows ARM64 assets, so `fetch-media-binaries.mjs` currently stages the x64 emulation fallback.

---

## 8. Phase 2 — Runtime Changes

All changes below must run **only** for Store builds so the NSIS/GitHub channel is unaffected.

### 8.1 Single source of truth

Add a small helper (suggested: `src/shared/store.ts` or extend `src/main/ipc/dev.ts`):

```ts
export function isStoreManagedBuild(): boolean {
  return process.platform === 'win32' && (process as NodeJS.Process & { windowsStore?: boolean }).windowsStore === true;
}
```

Expose it to the renderer through the existing preload/IPC bridge so Settings can hide Store-incompatible controls.

- [x] Expose `isStoreManagedBuild()` through the preload bridge and renderer API declaration.
- [x] Add a renderer-safe call guard so older or hostile bridges without the method fail closed.

### 8.2 Disable the in-app updater (D4)

- [x] In `src/main/index.ts`, skip `checkForUpdate` / `autoInstallPendingUpdate` when `isStoreManagedBuild()`.
- [x] In `src/main/updater.ts`, add an early guard that returns a "managed by Store" result instead of throwing.
- [x] In the renderer update surfaces (Footer, About, UpdateDialog; no Settings → Updates section exists), replace the updater with static text: "Updates are delivered by Microsoft Store."
- [x] Remove the GitHub-release polling timer; do not perform network calls to `api.github.com` from Store builds.
- [x] Keep the update code path intact for non-Store builds.
- [x] Guard every update IPC handler in `src/main/ipc/updater.ts` so a forged renderer call cannot reach the updater.

Store policy reference: apps distributed through the Store must not install updates from any other source.

### 8.3 Fix the App User Model ID (D5)

Current code at `src/main/index.ts:292` and `:307`:

```ts
if (process.platform === 'win32') {
  app.setAppUserModelId('com.encodex.app');
}
```

Change to:

```ts
if (process.platform === 'win32' && !isStoreManagedBuild()) {
  app.setAppUserModelId('com.encodex.app');
}
```

- [x] Skip `app.setAppUserModelId('com.encodex.app')` for Store builds.

For Store builds, the packaged identity provides the AUMID (`<PackageFamilyName>!<ApplicationId>`). Verify toast notifications, taskbar grouping, and the batch-completion notification (`src/main/notifications/`) after installation. If toasts fail, either:

- Remove the explicit override and rely on Electron's packaged-app default, or
- Bake the exact `<PackageFamilyName>!EncodeX` string into the build and set it explicitly.

### 8.4 Add single-instance enforcement

Implemented in `src/main/index.ts` before GUI window creation (CLI/MCP one-shot paths bypass the lock).

- [x] Add a GUI-only `app.requestSingleInstanceLock()` / `second-instance` handler that restores, shows, and focuses the existing window.
- [x] Ensure `--cli` / `--mcp` invocations bypass the lock.
- [x] Add tests covering second-instance focus/restore and lock-not-acquired quit behavior (`src/main/__tests__/index.test.ts`).
- [ ] Verify in an installed Store package that a second Start-menu launch focuses the existing window with no duplicate windows.

### 8.5 Telemetry consent (D6)

Store builds now default telemetry/monitoring to **off until answered**. Non-Store builds keep the existing opt-out default.

- [x] Add a first-run consent step (`src/renderer/components/TelemetryConsentDialog.tsx`, mounted in `src/renderer/App.tsx`) that states what is collected (usage events, error reports, app version/OS, no media content) and links `https://encodex.in/privacy`.
- [x] Persist consent before providers initialize. `src/main/index.ts` reads consent via `readAnalyticsConsent(app.getPath('userData'))` and bootstraps analytics/monitoring before `app.whenReady()`; GUI also answers via `ANALYTICS_SET_ENABLED` / `MONITORING_SET_ENABLED`.
- [x] Default Store builds to off until answered (`src/main/analytics/consent.ts`, `src/main/monitoring/consent.ts` use `process.windowsStore`; renderer shows the dialog when `telemetryConsentAnswered` is false).
- [x] Audit Sentry scrub rules for paths/usernames/emails (`src/main/monitoring/sentryMainProvider.ts` redacts win/posix paths and emails recursively).
- [x] Make the first-run dialog unavoidable (no close/Escape path; only Allow/Decline).
- [x] Ensure Settings clearly labels the toggle (`settings.telemetry` / `settings.telemetryHint` in all locales).
- [ ] Verify that declining disables Aptabase, PostHog, and Sentry in both GUI and CLI paths in an installed Store build (manual smoke; automated unit coverage exists).
- [ ] Complete the Store listing Privacy section with exact data categories and purposes.

### 8.6 Stop loading `.env` from the working directory in packaged builds

`src/main/index.ts:24-27` loads `.env` unconditionally. In a Store install, the working directory may be user-writable, allowing silent injection of analytics/monitoring config. Change to load dotenv only in development (`!app.isPackaged`) or only from a known non-writable location.

- [x] Load the repo-root `.env` only when `!app.isPackaged`.

### 8.7 Launch at login (D9)

`app.setLoginItemSettings` (`src/main/ipc/system.ts:71`) is not reliable for packaged apps without a manifest startup task. For v1:

- [x] Hide the "Launch at login" toggle in Store builds (expose `isStoreManagedBuild()` to the renderer).
- [ ] Optionally add a `uap5:StartupTask` extension later via `appx.customExtensionsPath`.

### 8.8 CLI and MCP (D8)

- [ ] Confirm the GUI still starts when launched from the Start menu with no args.
- [x] Decide whether to expose an app execution alias (`uap5:Extension` with `AppExecutionAlias`) so `encodex` can be invoked from a terminal. Decision: no alias; CLI/stdio MCP remain in GitHub/portable builds only.
  - If yes: add a custom extensions XML via `appx.customExtensionsPath`, and test `encodex --help` and `encodex convert ...` against the installed package.
  - If no: document that CLI and stdio MCP are available in the GitHub/portable builds, and that the Store build exposes MCP through the embedded HTTP server only.
- [ ] Test the embedded MCP HTTP server from the Store build. If loopback connections fail, add `privateNetworkClientServer` and retest; ensure the server remains **off by default**.
- [ ] Verify the `--mcp` stdio path does not write to stdout before JSON-RPC is reserved (`src/main/mcp-stdio-bootstrap.ts` is imported first today; keep that ordering).

### 8.9 Window, splash, and paths

- [ ] Verify the frameless splash loads from inside the package (`app.getAppPath()`), since `Program Files\WindowsApps` is read-only but readable.
- [ ] Verify the window icon resolves (`resolveWindowIconPath`).
- [ ] Verify default output folder creation under `Videos\EncodeX` works (full-trust packaged apps have normal file access).
- [ ] Verify writes never target the install directory.

### 8.10 Security review for packaged distribution

- [ ] Audit generated config files (`src/main/generated/*BuildConfig.ts`) to ensure only public client tokens are baked in, not upload/admin secrets.
- [ ] Keep `POSTHOG_API_KEY`/source-map upload credentials out of the package (they currently self-disable when unset; verify).
- [ ] Confirm CSP installation (`src/main/security/csp.ts`) still applies in the packaged renderer.
- [ ] Confirm no `--no-sandbox`, remote module, or `nodeIntegration` regressions are introduced for the Store build.

---

## 9. Phase 3 — Store Assets and Listing Copy

### 9.1 Package assets

Covered in 7.5. Also verify the Store listing logo separately:

| Asset               | Requirement                                             |
| ------------------- | ------------------------------------------------------- |
| Store logo          | 300×300 PNG, transparent background allowed             |
| Screenshots         | At least 1; 1366×768 or 1920×1080 PNG/JPG; desktop only |
| Hero art (optional) | 1920×1080                                               |

The repo has a screenshot capture script (`scripts/capture-screens.mjs`) and existing images under `screenshots/` and `site/public/images/`. Capture fresh 1920×1080 screenshots of:

1. Home dashboard
2. Convert queue with a job in progress
3. Batch queue with multiple jobs
4. Image compression with histogram/EXIF
5. Video cutting timeline

Avoid showing personal file paths, usernames, or third-party media you do not have rights to display.

### 9.2 Store listing fields

| Field               | Value                                                                                          |
| ------------------- | ---------------------------------------------------------------------------------------------- |
| Product name        | Reserved name (e.g. **EncodeX**)                                                               |
| Short description   | "Free, open-source FFmpeg GUI. Convert, compress, trim, and extract media locally on your PC." |
| Categories          | Photo & video                                                                                  |
| Age rating          | Complete IARC questionnaire; expected Everyone / PEGI 3                                        |
| Pricing             | Free                                                                                           |
| Privacy policy URL  | `https://encodex.in/privacy`                                                                   |
| Support URL         | GitHub Issues or `https://encodex.in/support`                                                  |
| Website             | `https://encodex.in`                                                                           |
| System requirements | Windows 10 1809+ or Windows 11; x64 or ARM64; ~1 GB free disk; 4 GB RAM recommended            |
| Accessibility       | Declare what is true (keyboard shortcuts, screen-reader labels); do not overclaim              |

### 9.3 Feature bullets (suggested)

- Convert between 51 video codecs, 27 audio codecs, and 56 pixel formats.
- Batch-process folders with a parallel queue and power actions.
- Hardware acceleration for NVIDIA, Intel, AMD, and Apple Silicon (macOS builds).
- Extract audio, compress images, trim video, remux/demux containers.
- No account, no watermarks, no file-size limits; media stays on your PC.
- Open source (MIT); FFmpeg powered.

### 9.4 What to disclose in the listing

- Telemetry is collected to improve the app; describe categories and the opt-out (or opt-in) mechanism.
- The optional Copilot feature sends prompts to a cloud AI provider **only** if the user configures a provider and supplies a key; the default provider is offline (`rules`).
- The optional embedded MCP server is off by default and binds to localhost only when enabled.
- The app bundles FFmpeg; license texts ship in `LICENSES/` and `NOTICE`.

---

## 10. Phase 4 — Local Package Verification

### 10.1 Build and sign for local testing

Store uploads do not need a signature, but **sideloaded packages do**. For local installation:

1. Enable **Settings → System → For developers → Developer Mode**.
2. Create a self-signed code-signing certificate whose subject matches your test `appx.publisher` value.
3. Sign the `.appx` with `signtool sign /fd SHA256 /f <pfx> /p <password> <appx>`.
4. Install the certificate into **Trusted People** on the test machine.
5. Double-click the `.appx` (or use `Add-AppxPackage`) to install.

- [x] Add `scripts/gen-store-test-cert.mjs` and `npm run gen:store-test-cert` to generate/export/install a self-signed test cert.
- [x] Generate a local test cert, sign a locally built `.appx`, and verify sideload install on a Windows test machine. See `docs/STORE_LOCAL_TESTING.md`.

Alternatively, build with a test `appx.publisher` value and a matching self-signed cert (set via `win.publisherName` / `win.certificateFile`), then repeat the final build with the Partner Center publisher for submission.

### 10.2 Verification matrix

Run on a clean Windows 10 22H2 VM and a clean Windows 11 VM, for both x64 (and ARM64 where available):

| Area                 | Checks                                                                                      |
| -------------------- | ------------------------------------------------------------------------------------------- |
| Install              | Installs without admin prompt; appears in Start menu; uninstall is clean                    |
| Launch               | Starts from Start menu, taskbar, and after reboot; no crash on first run                    |
| Permissions          | No unexpected UAC prompt; file open/save dialogs work                                       |
| Conversion           | Convert a sample video, audio, and image; verify output opens                               |
| FFmpeg               | Bundled `ffmpeg`/`ffprobe` resolve from the package; no fallback to system binaries         |
| Batch                | Multi-job queue, pause/resume, reorder, power actions                                       |
| Trim / Remux / Demux | Core flows complete                                                                         |
| Notifications        | Batch-complete toast appears; clicking focuses the app                                      |
| Single instance      | Second launch focuses the existing window; no duplicate windows                             |
| Updates              | Update UI says "Updates are delivered by Microsoft Store."; no GitHub network calls         |
| Telemetry            | Consent screen appears; decline disables network telemetry; accept produces expected events |
| Settings             | Launch-at-login is hidden; theme, output folder, MCP settings persist across restarts       |
| MCP                  | Embedded HTTP server starts only when enabled; GUI parity tools work                        |
| Locales/RTL          | Spot-check English, German, Hindi, Arabic (RTL), Chinese                                    |
| Uninstall            | Removes app; user data behavior is documented                                               |

### 10.3 Inspect the package before upload

- [x] `AppxManifest.xml` identity matches Partner Center exactly.
- [x] Version is four numeric fields (`1.0.0.11` for the local verification packages); confirm it is greater than any previously submitted version before each upload.
- [x] `runFullTrust` present; no extra capabilities declared.
- [x] `LICENSES/` and `NOTICE` are inside the package.
- [ ] No `.env`, source maps, test fixtures, coverage output, or credentials inside the package.
- [x] Package size is understood (about 555 MB x64 and 615 MB ARM64 for local verification); Store differential download applies.

---

## 11. Phase 5 — CI Integration

Add a dedicated workflow so Store packaging does not disturb the GitHub release job.

### 11.1 Workflow: `.github/workflows/store.yml`

- [x] Add manual `workflow_dispatch` inputs for the exact release `ref` and monotonic `build_number`.
- [x] Validate that the selected commit has the exact `v<package.json.version>` tag and that the build number is a positive integer.
- [x] Build x64 and ARM64 in separate `windows-latest` jobs so each package receives the intended media-binary staging step.
- [x] Pin third-party Actions to commit SHAs, matching `.github/workflows/release.yml`.
- [x] Upload only `release/*.appx`, with separate architecture/build-number artifact names; do not attach them to GitHub Releases.
- [ ] Dispatch the workflow against the release tag and inspect the uploaded packages before Partner Center submission.

Dispatch with `ref = refs/tags/v<version>` and the next Store build number. Partner Center upload remains manual for v1 (D14). Optionally sign test builds in CI with a stored test certificate; never store a production private key in the repo.

### 11.2 Optional later automation

The Microsoft Store Developer CLI (`msstore`) can upload submissions through the Microsoft Store submission API. It requires:

- Azure AD application registration,
- tenant ID,
- seller/account ID,
- client secret,
- the Store product ID.

Defer until the manual submission process is stable (D14).

---

## 12. Phase 6 — Partner Center Submission

### 12.1 Create the submission

- [ ] Product → **Packages** → upload the `.appx` for x64 and the `.appx` for ARM64 (or the accepted bundle format).
- [ ] Resolve any validation errors (identity mismatch, version regression, invalid capabilities, missing assets).
- [ ] Device family: **Windows.Desktop**.
- [ ] Minimum OS: Windows 10 version 1809 (build 17763) or later; maximum tested: set to the current Windows 11 release.
- [ ] Architecture: x64 and ARM64.

### 12.2 Store listing

- [ ] Fill every required field from Phase 3.
- [ ] Upload the 300×300 Store logo and screenshots.
- [ ] Provide localized listing text for English plus the six maintained locales if time allows.
- [ ] Set the privacy policy URL and support URL.
- [ ] Complete the IARC age-rating questionnaire truthfully.

### 12.3 Properties and policies

- [ ] Category: Photo & video.
- [ ] Declare any accessibility features accurately.
- [ ] Confirm the app does not collect data not disclosed in the privacy policy.
- [ ] Confirm no in-app purchase or account system is present.
- [ ] Confirm all third-party content (FFmpeg, fonts, icons) is licensed for redistribution; keep `NOTICE`/`LICENSES` inside the package.
- [ ] Provide a "Written offer" or source link for the GPL FFmpeg binaries in `NOTICE` (the binaries are invoked as separate processes).

### 12.4 Certification notes (paste into the submission)

Write reviewer-facing notes that cover:

- What the app does and that it works fully offline.
- No account or sign-in is required.
- Exactly what telemetry is collected and how to disable it, with the privacy policy URL.
- That the in-app updater is disabled in the Store build and updates are delivered by the Store.
- That FFmpeg is bundled and invoked as a separate executable; license files are included.
- That the optional AI features require a user-supplied API key and are off/unconfigured by default.
- That the optional MCP server is off by default and localhost-only when enabled.
- Any non-obvious UI (e.g. the first-run Terms dialog, the file-format selection flow).
- Test media location if needed (or state that the app ships no sample media).

### 12.5 Submission options

- [ ] Submit to a **private flight/audience** first (D12).
- [ ] Choose a staged rollout percentage after certification.
- [ ] Configure availability by market only if legally required; otherwise all markets.

---

## 13. Phase 7 — Certification and Resubmission

### 13.1 Common failure causes to pre-empt

| Failure                                    | Mitigation                                                        |
| ------------------------------------------ | ----------------------------------------------------------------- |
| Self-update / downloader behavior          | Updater disabled and UI updated (D4)                              |
| Undisclosed data collection                | Explicit consent + privacy policy + accurate listing              |
| Crash on launch in clean VM                | Test unsigned assets, read-only paths, AV false positives         |
| Missing/incorrect package identity         | Copy identity values verbatim from Partner Center                 |
| Version regression                         | Monotonic 4-part version                                          |
| Capability justification                   | Declare only `runFullTrust` unless proven necessary               |
| Accessibility failures                     | Verify keyboard navigation and labels; declare only true claims   |
| Age-rating mismatch                        | Complete IARC accurately; media tools are not mature-content apps |
| Large package                              | Expected; ensure upload completes; store handles differentials    |
| Antivirus false positive on bundled FFmpeg | Report to Microsoft; ensure no packed/obfuscated payloads         |

### 13.2 If rejected

- [ ] Read the certification report and reproduce the exact failure in a clean VM.
- [ ] Fix, increment `BUILD_NUMBER`, rebuild, and resubmit.
- [ ] Do not argue policy in the submission; change behavior or provide precise reviewer notes.
- [ ] For policy questions, use Partner Center support rather than repeated resubmissions.

---

## 14. Phase 8 — Release and Post-Launch

### 14.1 Release sequence

1. Private flight passes certification.
2. Install from the Store on clean VMs; rerun the Phase 4 matrix.
3. Verify the public listing renders correctly (screenshots, descriptions, privacy links).
4. Expand to a small public rollout (e.g. 10%).
5. Monitor crash-free sessions, conversion failures, and Store ratings for 48–72 hours.
6. Expand to 100%.

### 14.2 Monitoring

- [ ] Watch Sentry for new error signatures in Store builds (tag the environment, e.g. `store`).
- [ ] Watch PostHog/Aptabase for activation and conversion completion rates.
- [ ] Watch Store analytics: acquisitions, installs, crashes, ratings, reviews.
- [ ] Add a Store-specific log marker (package identity/version) to diagnostics.
- [ ] Confirm the GitHub channel's `latest.yml` and updater are unaffected.

### 14.3 Keep channels consistent

- [ ] Document on the website download page that EncodeX is also on the Microsoft Store.
- [ ] Add the Store badge/link to `README.md`, `site/`, and release notes.
- [ ] Keep version numbers aligned or clearly mapped between Store and GitHub builds.
- [ ] Ensure support responses explain which channel the user installed from.

---

## 15. Test Matrix (Minimum)

| Test                                     | GitHub NSIS | Store x64    | Store ARM64  |
| ---------------------------------------- | ----------- | ------------ | ------------ |
| First launch and Terms dialog            | yes         | yes          | yes          |
| Convert MP4 → MKV, MKV → MP4             | yes         | yes          | yes          |
| Extract audio, compress image            | yes         | yes          | yes          |
| Trim, remux, demux                       | yes         | yes          | yes          |
| Batch queue (4 concurrent), pause/resume | yes         | yes          | yes          |
| Bundled FFmpeg resolution                | yes         | yes          | yes          |
| Hardware acceleration detection          | yes         | yes          | yes          |
| Toast notifications                      | yes         | yes          | yes          |
| Single instance focus                    | n/a         | yes          | yes          |
| Updater disabled / Store message         | n/a         | yes          | yes          |
| Telemetry consent and opt-out            | yes         | yes          | yes          |
| MCP embedded HTTP server                 | yes         | yes          | yes          |
| CLI (`--cli`, subcommands)               | yes         | n/a or alias | n/a or alias |
| RTL locale render                        | yes         | yes          | yes          |
| Uninstall cleanliness                    | n/a         | yes          | yes          |

---

## 16. Risk Register

| ID  | Risk                                       | Likelihood     | Impact     | Mitigation                                                               |
| --- | ------------------------------------------ | -------------- | ---------- | ------------------------------------------------------------------------ |
| R1  | Partner Center rejects `.appx`             | Low/Medium     | High       | Validate early with a throwaway upload; fall back to MSIX packaging (D1) |
| R2  | Telemetry/opt-out flagged in certification | Medium         | High       | Explicit first-run consent, accurate listing, privacy policy (D6)        |
| R3  | In-app updater flagged                     | High if missed | High       | Disable for Store builds, update UI (D4)                                 |
| R4  | Notifications broken due to AUMID          | Medium         | Medium     | Remove override in Store builds; test toasts (D5)                        |
| R5  | Duplicate instances from Start menu        | Medium         | Low/Medium | Add single-instance lock and focus handler                               |
| R6  | Version regression / duplicate version     | Medium         | High       | Dedicated monotonic `BUILD_NUMBER` (D7)                                  |
| R7  | FFmpeg GPL compliance challenge            | Low            | Medium     | Keep license texts + source offer; legal review before submission        |
| R8  | Package size slows certification/upload    | Low            | Low        | Expected; Store deltas; consider future size work                        |
| R9  | MCP HTTP blocked by firewall/capability    | Medium         | Low        | Keep off by default; add capability only if required; document           |
| R10 | CLI/MCP stdio unusable from Store install  | High           | Medium     | Document limitation or add execution alias (D8)                          |
| R11 | `.env` injection at launch                 | Low/Medium     | Medium     | Load dotenv only in development (8.6)                                    |
| R12 | Secrets accidentally baked into package    | Low            | High       | Audit generated configs; CI secret review (8.10)                         |
| R13 | Launch-at-login silently fails             | Medium         | Low        | Hide setting for Store v1 (D9)                                           |
| R14 | Store listing assets fail validation       | Low            | Low        | Follow size table; capture fresh screenshots                             |

---

## 17. Microsoft Store Policy Mapping

This is a practical checklist, not legal advice. Confirm against the current [Microsoft Store Policies](https://learn.microsoft.com/windows/apps/publish/store-policies) before submission.

| Policy area                    | EncodeX requirement                                               |
| ------------------------------ | ----------------------------------------------------------------- |
| 10.1 Distinct function & value | Describe the converter clearly; avoid keyword stuffing            |
| 10.2 Security                  | No malware, no obfuscated payloads, no downloading executables    |
| 10.3 Installability            | Clean install/uninstall; no admin elevation requirement           |
| 10.4 Privacy                   | Privacy policy URL; accurate data disclosure; user control        |
| 10.5 Financial transactions    | Free; no IAP; no external payment links                           |
| 10.6 Notifications             | User-initiated/batch-complete notifications only (current design) |
| 10.7 Advertising               | None                                                              |
| 10.8 Updates                   | Store-managed only; disable in-app updater                        |
| 10.9 Content                   | Media tooling; no bundled mature content                          |
| 11.1 Accessibility             | Declare only features that work; keep keyboard shortcuts          |
| 11.2 Third-party software      | FFmpeg/other components licensed; notices included                |

---

## 18. Timeline and Effort Estimate

Assumes one maintainer and no blocking Partner Center verification delays.

| Phase | Work                         | Estimate                                |
| ----- | ---------------------------- | --------------------------------------- |
| 0     | Account/name/identity        | 1–3 days (verification may take longer) |
| 1     | Config, scripts, tile assets | 1–2 days                                |
| 2     | Runtime changes + tests      | 3–5 days                                |
| 3     | Listing copy and screenshots | 1–2 days                                |
| 4     | Local verification           | 1–2 days                                |
| 5     | CI workflow                  | 0.5 day                                 |
| 6     | Submission preparation       | 0.5–1 day                               |
| 7     | Certification                | 1–7 days (external)                     |
| 8     | Rollout and monitoring       | 2–3 days                                |

Critical path: Partner Center account verification → package identity → runtime guiderails → certification.

---

## Appendix A — Commands

```powershell
# Build the renderer/main/preload
npm run build

# Stage correct FFmpeg/ffprobe for a target before packaging
node scripts/fetch-media-binaries.mjs --platform=win32 --arch=x64
node scripts/fetch-media-binaries.mjs --platform=win32 --arch=arm64

# Build Store packages (add BUILD_NUMBER for a unique 4-part version)
$env:BUILD_NUMBER = "1"
npm run dist:store:all

# Output
Get-ChildItem release\*.appx

# Inspect the manifest (rename .appx to .zip, or use makeappx unpack)
# makeappx unpack /p release\EncodeX-1.0.0.1-x64.appx /d .\appx-unpacked

# Local sideload (test cert required)
Add-AppxPackage -Path .\release\EncodeX-1.0.0.1-x64.appx
```

---

## Appendix B — Identity Checklist (copy into the PR/issue)

- [x] `package.json` has `author` and `homepage`.
- [x] `build.appx.identityName` equals Partner Center `Package/Identity/Name`.
- [x] `build.appx.publisher` equals Partner Center `Package/Identity/Publisher` (`CN=...`).
- [x] `build.appx.publisherDisplayName` matches the account publisher display name.
- [x] `build.appx.applicationId` is valid (`EncodeX`).
- [ ] Store version is 4 numeric fields and greater than the last submitted version.
- [x] `build/appx/` contains all required tile assets.
- [ ] Store listing privacy/support/website URLs resolve publicly.
- [x] `LICENSES/` and `NOTICE` are in the package.
- [ ] No secrets or source maps are in the package.

---

## Appendix C — Files Expected To Change

| File                          | Change                                                                       |
| ----------------------------- | ---------------------------------------------------------------------------- |
| `package.json`                | Add `author`, `homepage`, `repository`, `build.appx`, Store scripts          |
| `build/appx/*`                | New tile/logo assets                                                         |
| `src/main/index.ts`           | Store flag, disable updater, AUMID guard, single-instance lock, dotenv guard |
| `src/main/updater.ts`         | Store-managed early return                                                   |
| `src/main/ipc/system.ts`      | Hide/disable launch-at-login for Store                                       |
| `src/main/__tests__/...`      | Single-instance, updater guard, AUMID tests                                  |
| `src/shared/...`              | `isStoreManagedBuild()` helper and renderer exposure                         |
| `.github/workflows/store.yml` | New manual Store packaging workflow                                          |
| `NOTICE` / `LICENSES/`        | Verify FFmpeg source offer and redistribution language                       |
| `README.md`, `site/`          | "Available on Microsoft Store" link and install note                         |

---

## Appendix D — References

- Microsoft Store policies: https://learn.microsoft.com/windows/apps/publish/store-policies
- Partner Center app submission: https://learn.microsoft.com/windows/apps/publish/
- MSIX overview: https://learn.microsoft.com/windows/msix/
- App capability declarations: https://learn.microsoft.com/windows/uwp/packaging/app-capability-declarations
- electron-builder AppX options: https://www.electron.build/appx
- Electron `process.windowsStore`: https://www.electronjs.org/docs/latest/api/process#processwindowsstore-readonly
- Electron Windows Store guide: https://www.electronjs.org/docs/latest/tutorial/windows-store-guide
- Microsoft Store Developer CLI: https://learn.microsoft.com/windows/apps/publish/msstore-dev-cli/overview
