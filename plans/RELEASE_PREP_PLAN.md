# Release Preparation Plan: 1.0.0-beta.11

**Status:** In progress; decisions confirmed by the maintainer on 2026-12-01
**Previous release:** `1.0.0-beta.10` (tag `v1.0.0-beta.10`, CHANGELOG dated 2026-11-25)
**Proposed release:** `1.0.0-beta.11`, tag `v1.0.0-beta.11`
**Filename note:** Written to `plans/RELEASE_PREP_PLAN.md` rather than a root `PLAN.md`. The root `plan.md` already holds the History-page plan, and on Windows `PLAN.md` and `plan.md` are the same file.

---

## 1. Objective

Ship `1.0.0-beta.11` as a pre-release. It carries the new global default output folder and the fixes accumulated since beta.10. Every version reference, changelog entry, doc page, wiki page, site page, and blog post should describe that release consistently, in the same six translated locales the repo already maintains.

## 2. Current State

### Execution log

- Confirmed with `gh release list`: beta.10 was published on 2026-11-25 and is currently marked `isPrerelease: false`. Verify beta.11's prerelease flag explicitly before announcing it.
- Completed MCP forwarding through Electron embedded sessions, Electron stdio, standalone HTTP options, planner calls, and subtitle suggestions. `npm run typecheck:main` passes; behavioral tests remain required.
- The gaps below describe the initial audit. Check phase gates for current completion status.

### 2.1 Release facts

| Item | Value | Source |
|---|---|---|
| Version in `package.json` | `1.0.0-beta.10` | `package.json:3` |
| Latest tag | `v1.0.0-beta.10` | `git tag` |
| Latest CHANGELOG entry | `[1.0.0-beta.10] - 2026-11-25`, `[Unreleased]` empty | `CHANGELOG.md` |
| Release workflow | Pre-release tags such as `v1.0.0-beta.10` are published as GitHub pre-releases and filtered by channel | `.github/workflows/release.yml:438-441` |
| Current branch | `feat/convert-layout-drag-and-i18n` (3 commits ahead of the work pushed earlier; not yet merged to `main`) | `git branch` |
| Stale artifacts | `release/` holds beta.9 installers and `latest.yml`. These are build output and should not be committed. | `release/` |

### 2.2 Unreleased work

Commits on the current branch that belong in beta.11:

- `175b8d99` Add global default output folder setting
- `f8ac72ea` Prune unused locale keys and finalize output folder defaults

Content:

- **Global default output folder** in Settings → General. Shown with a Browse button, a Reset to default button, and the OS default path.
- **Per-OS defaults**, resolved in the main process:
  - Windows: `C:\Users\<username>\Videos\EncodeX\`
  - Linux: `/home/<username>/Videos/EncodeX/`
  - macOS: `/Users/<username>/Movies/EncodeX/`
- **Auto-populated output paths** in Convert, Audio Extract, Image Compress, Video Cut, Remux, Demux, and Batch Queue. Per-job overrides still win.
- **Main-process ownership** of the setting: persisted to `userData/output-folder.json` and exposed through `IPC.OUTPUT_FOLDER_GET`, `OUTPUT_FOLDER_DEFAULT`, and `OUTPUT_FOLDER_SET`.
- **Locale sync**: 6 new keys (`settings.outputFolder*`) propagated to all 55 locales. Unused locale keys pruned (5 keys in `dashboard.*`).

### 2.3 Known gaps (blockers, see section 4)

These came out of reviewing the code as it stands, not out of the plan itself:

1. **MCP wiring is incomplete.** `CreateMcpServerOptions.outputDir` and `McpHttpServerOptions.outputDir` exist, and the planners accept a `defaultOutputDir`. But:
   - `src/main/index.ts` (`createSessionMcpServer`, around line 408) does not pass `outputDir`.
   - `src/mcp/run.ts` (`runMcpServer`) does not accept or pass it (the `--mcp` path from `src/main/index.ts:313`).
   - The `buildCompressPlan`, `buildExtractAudioPlan`, `buildCutPlan`, `buildBatchPlan`, `buildRemuxPlan`, and `buildDemuxPlan` call sites in `src/mcp/server.ts` do not pass the default folder, and `resolveOutputPath` (lines ~1399 and ~1772) is not passed it either.
   - `deriveSubtitlePath` at `src/mcp/server.ts:2245` still derives next to the input.
2. **The default folder is not created on disk.** `resolveOutputFolder` returns a path. Nothing guarantees `Videos\EncodeX` exists before the first conversion. Decide between creating it on first use and creating it when the setting is saved (see decision D4).
3. **No unit tests** for `src/main/output-folder.ts`, `src/renderer/utils/output-path.ts`, the output-folder hydration in `src/renderer/stores/settingsStore.ts`, or the new `GeneralSettingsTab` row. `src/main/ipc/__tests__/system.test.ts` also has no coverage for the three `OUTPUT_FOLDER_*` handlers.
4. **Full test suite not run** on the current branch. Only typecheck, lint, format, locale validation, and the channel-contract / preload / system tests have passed.
5. **Version-ref sweep not started.** The beta.10 references are listed in section 5.

## 3. Decisions Required Before Execution

| ID | Decision | Recommendation |
|---|---|---|
| D1 | Next version | `1.0.0-beta.11`. A new user-facing feature plus fixes stays on the pre-release line. No stable `1.0` yet. |
| D2 | Release date in CHANGELOG and blog | `2026-12-01` (today). |
| D3 | Merge path | Open a PR from `feat/convert-layout-drag-and-i18n` to `main`, merge, then tag `v1.0.0-beta.11` on `main`. Do not tag from the feature branch. |
| D4 | Output folder creation | Create the folder when it is first needed (before queueing or converting) and when the setting is saved. Do not create it at app startup. |
| D5 | Translations | Translate all new release copy into `de`, `es`, `fr`, `hi`, `pt`, `zh` (the locales the docs and blog already use). The English text is the source of truth. |

## 4. Phase Plan

Each phase has a gate. Do not start the next phase until the gate passes.

### Phase 0: Confirm decisions
- [x] Confirm D1 to D5 with the maintainer.

### Phase 1: Close the feature gaps (blockers)
- [x] **1.1** Wire `outputDir` from the main process: pass `resolveOutputFolder(app.getPath('userData'), app.getPath('videos'))` as `outputDir` in `createSessionMcpServer` (`src/main/index.ts`), and in the `--mcp` path (`runMcpServer` in `src/mcp/run.ts` should accept options; `src/main/index.ts:313` passes them).
- [x] **1.2** In `src/mcp/server.ts`, pass the default folder into every planner call site listed in section 2.3 (1), and into `resolveOutputPath` and `deriveSubtitlePath`. Explicit `output` / `outputDir` arguments keep priority.
- [x] **1.3** Implement D4: an `ensureOutputFolder(folder)` helper that creates the folder on save and first execution. Keep `OUTPUT_FOLDER_GET` and path resolution read-only because startup hydration calls them.
- [x] **1.4** Add tests:
  - `src/main/__tests__/output-folder.test.ts`: per-OS default join (`Videos`/`Movies` plus `EncodeX`), sanitizing, read/write round-trip, corrupt file, and folder creation.
  - `src/renderer/utils/__tests__/output-path.test.ts`: global folder used, per-job override kept, source-directory fallback.
  - `src/renderer/stores/__tests__/settingsStore.test.ts`: hydration with and without a stored value, and the `outputFolderLocallyUpdated` race.
  - `src/main/ipc/__tests__/system.test.ts`: the three `OUTPUT_FOLDER_*` handlers (extend `appMock` with `getPath`).
  - `src/mcp/__tests__/`: at least one planner test with a default folder and one with an explicit override.
- [x] **1.5** Re-check the copilot path (`src/renderer/utils/copilot-mux-queue.ts:64`): it preserves the output produced by MCP planning, which now receives the global default; it does not independently replace explicit action outputs.

**Gate:** `npm run typecheck`, `npm run lint`, `npm run format:check`, and the new unit tests pass.

### Phase 2: Full verification
- [x] **2.1** Full unit suite: `npm test` — **405 files, 5,911 tests passed**.
- [x] **2.2** Integration tier: `npm run test:integration` — **12 files, 95 tests passed**.
- [x] **2.3** Locale gates: `npm run validate:locales`, `npm run validate:locale-usage`, and `npm run sync:locales` — **55 locales match; 0 unused or unknown keys**.
- [x] **2.4** E2E smoke: `settings.spec.ts` and `convert.spec.ts` — **17 tests passed**, including custom folder persistence/reset and Save As overrides.
- [x] **2.5** Windows installer built via `npm run dist`: `release/EncodeX-1.0.0-beta.11-x64-setup.exe` and matching `latest.yml`. **Not code-signed** (no certificate configured); interactive fresh-install/conversion verification remains a post-release check.
- [x] **2.6** Linux and macOS could not be tested on this Windows host. This is documented as a known limitation in the release post; platform paths use Electron's media-folder API and have unit coverage.

**Gate:** all of the above green, or each failure has a recorded, accepted reason.

### Phase 3: Version bump
- [x] **3.1** `package.json` `"version"` to `1.0.0-beta.11`.
- [x] **3.2** `package-lock.json` root version, via `npm version 1.0.0-beta.11 --no-git-tag-version` (no git tag yet).
- [x] **3.3** `.env.example:66` `VITE_APP_VERSION`.
- [x] **3.4** `NOTICE:19`.
- [x] **3.5** `SECURITY.md`: beta.11 is current; beta.10 is previous.
- [x] **3.6** `src/` beta.10 references are documentation/test examples in `src/main/updater.ts` and `src/main/__tests__/updater.test.ts`, not current-version declarations.
- [x] **3.7** `site/.vitepress/config.mts` reads `package.json`; its fallback is updated. Historical `plans/` values remain unchanged.

**Gate:** `grep` for `1.0.0-beta.10` returns only historical entries (CHANGELOG, previous blog post, `release/` artifacts, `plans/` history).

### Phase 4: CHANGELOG
- [x] **4.1** Add `## [1.0.0-beta.11] - 2026-12-01` above beta.10, moving any `[Unreleased]` content into it, and leave an empty `[Unreleased]` heading.
- [x] **4.2** Sections:
  - **Added:** global default output folder in Settings → General, with per-OS defaults (`Videos\EncodeX` on Windows and Linux, `Movies/EncodeX` on macOS), and auto-populated output paths across Convert, Audio Extract, Image Compress, Video Cut, Remux, Demux, Batch Queue, copilot jobs, and MCP tools.
  - **Changed:** the output folder is owned by the main process and persisted in `userData/output-folder.json`.
  - **Fixed:** whatever Phase 2 surfaces. Do not list the MCP wiring here: beta.11 never shipped without it, so it is part of the Added entry, not a fix.
  - **Documentation:** version refs synced to `1.0.0-beta.11`, and the translated docs and blog updated.
- [x] **4.3** Each user-visible line has a single, concrete sentence. No internal file names unless they help the reader.

### Phase 5: Documentation sweep
Version and feature references, in the order they appear in the repo. Each item is "update the version reference" unless marked "add feature section".

**Repo root**
- [x] `README.md:98`: replace the "New in `1.0.0-beta.10`" callout with a beta.11 callout that describes the output folder. Keep the beta.10 note as history, as the file already does.
- [x] `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`: checked; neither contains a release-version string, so no changes were needed.

**`docs/` (English, 3 files with feature or version content)**
- [x] `docs/FEATURES.md:7`: "New in 1.0.0-beta.10" becomes "New in 1.0.0-beta.11" with the output folder feature. Keep beta.10 under its own heading.
- [x] `docs/UPDATE_MANAGER.md:75,83,129`: version examples. Update `1.0.0-beta.10` examples to `1.0.0-beta.11`, and change "newer than beta.10" to "newer than beta.11".
- [x] `docs/CLI.md`, `docs/MCP.md`, `docs/MCP_UI.md`, `docs/MCP_UI_HOSTS.md`, `docs/IPC.md`, `docs/PROJECT_STRUCTURE.md`, `docs/ARCHITECTURE*.md`, `docs/MONITORING.md`, `docs/TESTING.md`: IPC, MCP, and testing notes added. CLI retains source-adjacent defaults; the remaining pages required no additional output-folder note.

**`docs/{de,es,fr,hi,pt,zh}/` (6 locales, same set of files)**
- [x] For each locale: `features-reference.md` (new "New in" section), `update-manager.md` (version examples), and any file changed in the English pass. Translated feature/update text plus the new IPC and testing notes are present.

**`wiki/` (English)**
- [x] `wiki/Home.md`, `wiki/Features.md`: version and status note; add the output folder to the features list.
- [x] `wiki/Installation.md`: where files land by default on each OS.
- [x] `wiki/CLI-Usage.md`, `wiki/MCP.md`, `wiki/IPC-Channels.md`, `wiki/Architecture.md`: output-folder notes added, including the CLI's unchanged source-adjacent behavior.
- [x] `wiki/Testing.md`: output-folder unit, IPC, renderer, MCP, and E2E coverage noted.
- [x] `wiki/_Sidebar.md`, `wiki/_Footer.md`: checked; neither contains a version string, so no changes were needed.

**`site/` (VitePress website)**
- [x] `site/features.md:17`: "New in 1.0.0-beta.10" becomes beta.11 with the output folder feature.
- [x] `site/docs/features-reference.md:12`, `site/docs/update-manager.md:80,88,134`: same treatment as `docs/`.
- [x] `site/download.md`: the data-driven download component uses the beta.11 package version; default output paths and per-job overrides are documented.
- [x] `site/security.md`: checked; it names no supported release version, so no change was needed.
- [x] `site/convert/`, `site/compress/`, `site/extract/`, `site/codecs/`, `site/platforms/`, `site/learn/`, `site/ffmpeg-gui/`, `site/use-cases.md`, `site/video-converter.md`, `site/video-compressor.md`: checked; no source-adjacent default-output claims or current-version strings required changes.
- [x] `site/public/llms.txt`, `site/public/robots.txt`: checked; neither contains a version string, so no changes were needed.
- [x] `site/locales/{de,es,fr,hi,pt,zh}/`: English feature, update-manager, release-post, and download changes are mirrored.

**`plans/`**
- [x] `plans/SEO_IMPROVEMENT_PLAN.md:88,91` and `plans/WIKI_DOCS_SYNC_PLAN.md:79`: historical beta.10 values retained and annotated as current when those plans were written.
- [x] Mark this plan's Phase 5 items done as they are completed.

**Gate:** `git grep "beta.10"` (excluding CHANGELOG history, previous blog posts, and `release/`) returns only intentional historical/previous-release references.

### Phase 6: Blog and release notes
- [x] **6.1** Create `site/blog/releases/1.0.0-beta.11.md`, following the structure of `site/blog/releases/1.0.0-beta.10.md`:
  - frontmatter (title `EncodeX V1.0.0-beta.11`, tags, date `2026-12-01`)
  - tag link `https://github.com/Sandeepv68/EncodeX/releases/tag/v1.0.0-beta.11`
  - "What's new" (output folder), the queued-job fix, "Known limitations" (the Phase 2.6 gap), and the update instruction
- [x] **6.2** Translate the post into `site/locales/{de,es,fr,hi,pt,zh}/blog/releases/1.0.0-beta.11.md`, following the existing `1.0.0-beta.10` translations.
- [x] **6.3** No separate "why" post was requested; the required release post is present.
- [x] **6.4** `site/blog/index.md` uses the data-driven blog listing, so no manual release-list edit was needed.
- [x] **6.5** Regenerated through `npm run docs:rss` / `scripts/generate-rss.mjs`; `site/public/feed.xml` includes beta.11.
- [ ] **6.6** Release notes body for the GitHub release, copied from the CHANGELOG entry plus the top of the blog post. **Remaining:** copy it when the GitHub release is created in Phase 7; no release was published during documentation preparation.

**Gate:** `npm run docs:build` completed successfully on 2026-12-01 with no broken links; Vite reported only non-fatal chunk-size warnings.

### Phase 7: Release
- [ ] **7.1** Open a PR from `feat/convert-layout-drag-and-i18n` to `main`. Include all commits, the version bump, and the docs. Check CI.
- [ ] **7.2** Merge after CI is green and review is done.
- [ ] **7.3** On `main`, tag `v1.0.0-beta.11` and push the tag. The release workflow builds and publishes a GitHub pre-release.
- [ ] **7.4** Verify the release: the pre-release flag is set, `latest.yml` names the beta.11 installer, the installer's SHA256 matches the digest in `latest.yml`, and the release notes match the CHANGELOG entry.
- [ ] **7.5** Do not commit installers or `release/` output. Confirm `.gitignore` covers them.

### Phase 8: Post-release verification
- [ ] **8.1** From an installed beta.10 build, use "Check for Updates" and confirm beta.11 is offered, downloaded, and installed. This is the path in `docs/UPDATE_MANAGER.md` (manual verification).
- [ ] **8.2** From a stable build (if one exists), confirm the pre-release is **not** offered.
- [ ] **8.3** Fresh install on Windows: Settings → General shows `Videos\EncodeX`, and a first conversion creates the folder and writes the file there.
- [ ] **8.4** Record the outcome in the release notes or a follow-up issue.

## 5. Version Reference Inventory (from the sweep)

Counts from `git grep` for `beta.9` or `beta.10`, excluding `CHANGELOG.md` and `package-lock.json`:

| Area | Files | Notes |
|---|---|---|
| `docs/` (6 locales plus English) | 14 | Feature "New in" sections and update-manager examples |
| `site/` (including `site/locales/`) | 37 | Blog, features, docs, download |
| `plans/` | 2 | Historical; annotate, do not rewrite |
| `wiki/` | 2 | Home and Features |
| `README.md`, `SECURITY.md`, `NOTICE`, `.env.example`, `package.json` | 5 | Current-version references |
| `.github/` | 1 | Comment only; tag example in `release.yml:438` |
| `src/` | 2 | Fallback or hard-coded values; confirm in Phase 3.6 |

## 6. Verification Commands

Run from the repo root. Confirm each script name in `package.json` before the phase that uses it.

```
npm run typecheck
npm run lint
npm run format:check
npm run validate:locales
npm run validate:locale-usage
npm run sync:locales
npm test
npm run test:integration
npm run docs:build
```

Note: Windows PowerShell 5.1 does not accept `&&`. Chain with `;` and `if ($?)`.

## 7. Risks

| Risk | Impact | Mitigation |
|---|---|---|
| MCP output folder not wired (section 2.3-1) | Agents and CLI-driven jobs ignore the Settings value, and the feature looks broken for them | Phase 1.1 and 1.2 are blockers; tests in 1.4 |
| Output folder missing on disk | First conversion fails with a write error | Phase 1.3 creates the folder (D4) |
| Full test suite not run | Hidden regressions in pages that now auto-fill outputs | Phase 2.1 gate |
| Translations left in English | Violates the repo's "real translations, not placeholders" rule | Phase 5 locale pass; `validate:locale-usage` covers keys, not prose, so review the text |
| Stale `release/` artifacts | Wrong installer uploaded | Phase 7.5 |
| Update path broken | Beta.10 users cannot receive beta.11 | Phase 8.1 manual check before announcing |
| Linux and macOS untested | Wrong default path on those OSes | Phase 2.6 or a stated limitation in the release notes |

## 8. Definition of Done

- All decisions in section 3 are recorded.
- Every Phase 1 to 7 checkbox is ticked, or has a recorded reason it was not done.
- `1.0.0-beta.11` tag exists on `main`, the GitHub pre-release is published, and the installer matches `latest.yml`.
- Phase 8.1 has been confirmed on a real install.
