# SEO Audit — Phase 4: Implementation Plan

**Date:** 2026-12-31  
**Status:** Batches A, B, D implemented and build-verified; Batch E (EN titles/descriptions + unique locale descriptions), Batch F (hub cluster links + intent differentiation) implemented; Batch G shipped as tooling (SEO gate + unit tests, rendered audit, full crawl, local JSON-LD validation, Lighthouse lab baseline) and wired into CI as the `site-seo` job. `npm run docs:build:gh` passes end-to-end; the crawl reports 701 pages, 0 broken links, 0 orphans, 0 problems. Remaining: Batch C apex 301 (host/CDN only), deeper content work (home hero H1, thin-page value blocks), external QA (Screaming Frog, PSI/CrUX, GSC).

## Batch A — P0 technical metadata fixes (DONE)
**Files:** `site/.vitepress/config.mts`. Implemented `withoutTrailingBrand` + `transformPageData` (strip trailing `| EncodeX` before VitePress appends brand once) and `og:title`/`twitter:title` = `context.title`. Verified 701 built pages: 0 double-brand suffixes, 0 og/twitter mismatches.
- Fix double-brand titles: in `transformHead`, detect when `frontmatter.title` already contains site brand (`EncodeX`) or ends with a brand suffix; avoid appending `| ${siteTitle}` twice. Prefer a single rule: if title already includes brand, use as-is; else append brand.
- Add `titleTemplate`/consistent title policy for pages without frontmatter title.
- Keep canonical/OG/Twitter title in sync with resolved title.
- Do **not** change page content yet; verify with local build and spot-check rendered titles.

## Batch B — P0/P1 indexation policy (DONE)
**Files:** `site/.vitepress/config.mts`. Locale docs explicit `noindex, follow` + sitemap-excluded (re-verified live `noindex` before edit; earlier report claim corrected). EN docs indexable, `links: []` in sitemap matching HTML (0 hreflang). Sitemap adds git-derived `<lastmod>` (640/640) and `x-default` alternates for all non-doc pages (630 with 8 hreflang). Ghost release URLs `beta.1/2/5` are absent from current source (live deploy stale).
- Decide and implement one policy for locale docs:
  - Option 1 (recommended initial): keep locale docs live but `noindex,follow` meta + keep excluded from sitemap until translated docs are intentionally localized/optimized.
  - Option 2: include locale docs in sitemap and add full hreflang/canonical parity; only if docs are truly maintained per locale.
- EN docs: keep indexable if intended, but ensure hreflang strategy is explicit (either no alternates because no localized docs, or alternates once locale docs indexed).
- Add `<lastmod>` in sitemap transform where reliable (git last commit date per source file) — avoid build timestamp.
- Remove/handle ghost release URLs in sitemap (`1.0.0-beta.1/2/5`) by either adding source pages/redirects or excluding generated ghost routes.
- Add `x-default` parity in sitemap alternates if VitePress supports it cleanly; otherwise keep HTML x-default and document mismatch.

## Batch C - P0 URL canonicalization (VERIFIED: only 1 hosting-level item left)
**Files:** hosting/CDN config (GitHub Pages/Cloudflare/Vercel/Netlify - verify deployment). Live re-probe results in `02-technical-audit.md` section 13.
- Enforce `https://encodex.in` (no slash) -> `https://encodex.in/` (301/308). **Open**: apex without slash still returns 200; needs a host/CDN redirect rule (out of repo, no deploy). Canonical tags already point at the trailing-slash form.
- Confirm apex/www/http/trailing-slash rules remain consistent after deploy. Verified: http -> https 301, www -> apex 301, `/download` -> `/download/` 301, `.html` variants -> 404.
- Ensure 404 returns real 404 status (not 200 soft 404). Verified live: unknown path -> 404; `404.html` keeps `noindex`.

## Batch D - P1 structured data coverage (DONE in repo)
**Files:** `site/.vitepress/config.mts`. Implemented (build-verified):
- Home (all locales): `SoftwareApplication` JSON-LD (was EN-only).
- Download (all locales): `SoftwareApplication` + existing `BreadcrumbList`.
- Blog posts (`blog/posts/*` with `date`): `Article` JSON-LD (was missing; releases already had it).
- Blog posts/releases: added `BreadcrumbList` (Home > Blog > post).
- Added `download/features/security/contributing/blog` to landing breadcrumb map; breadcrumb home link now locale-aware.
- EN docs (`docs/*`, indexable): `BreadcrumbList` (Home > Docs > page). Locale docs are `noindex, follow` and intentionally get no BreadcrumbList.
Status: the full crawl found no missing page-type schema, and the JSON-LD payloads are validated locally against the rich-result requirements (section 19). Still pending: an external Rich Results Test run in the browser UI.

## Batch E - P1 on-page metadata/content (PARTIAL: EN titles/descriptions + locale descriptions)
**Files:** EN page markdown first (`site/index.md`, `site/download.md`, `site/video-converter.md`, `site/ffmpeg-gui.md`, `site/mcp.md`, `site/video-compressor.md`, `site/extract-audio-from-video.md`, `site/handbrake-alternative.md`, `site/features.md`, `site/security.md`, `site/cli.md`, `site/contributing.md`).
Implemented (build-verified): tightened EN frontmatter titles/descriptions across landing, conversion, codec, extract, docs and blog pages; all 101 EN pages now have 0 titles >65 chars, 0 descriptions >170 chars, 0 duplicate titles/descriptions, 0 double-brand titles. Removed 5 inaccurate "Convert ... Online Free" claims from conversion titles (app is offline desktop software) and brand duplication from doc titles. H1s and body copy unchanged.
Also implemented: locale pages without frontmatter (500+ pages across 6 locales) previously all rendered the same locale-wide meta description. `transformPageData` now derives a per-page description from the localized title + localized site description (clipped to ~160 chars); 701/701 built pages now have unique descriptions.
- One primary intent per page; rewrite titles/descriptions/H1s to be specific, non-duplicative, and verifiable.
- Remove brand from frontmatter titles if template provides brand (after Batch A rule chosen).
- Fix home H1 to one clear heading; move OS/supporting line to subtitle/hero text.
- Add unique value blocks for conversion pages (format differences, codec/container notes, quality caveats). Done for the 18 EN `convert/*` pages plus `compress/mp4` and `compress/mkv`: a generated "Technical notes" block with the container's supported codec families, the number of built-in profiles for that container and the re-encode/stream-copy caveat. The block is generated from `src/shared/codec-containers.ts` and `src/shared/profiles/builtin.ts` by `scripts/generate-conversion-notes.mjs`; `npm run docs:notes:check` fails when the pages drift from the source and is wired into the CI `site-seo` job (7 unit tests). The 6 locale trees were included in a second pass (122 pages total, fully localized block).
- Keep claims verifiable (no "no quality loss" for lossy re-encode, no unsupported platform/codec claims). Partially done: the "Convert ... Online Free" titles were removed (5 conversion pages), the "How to Compress Video Files Without Losing Quality" blog title/H1/body sentence were corrected to "and Keep Quality High" / "Compression that keeps quality high ...", and the drifted `test-files` numbers in the docs markers were resynced so `npm run doc:drift` passes again. The home hero H1 still wraps the OS line and the tagline (see `02-technical-audit.md` section 24) - that needs a hero copy/theme change, i.e. design sign-off.

## Batch F - P1 internal links / cannibalization (PARTIAL)
**Files:** page content + theme nav/footer/components. Implemented (build-verified): added 18 hub/cluster links across 7 EN pages (`video-converter.md`, `video-compressor.md`, `extract-audio-from-video.md`, `audio-converter.md`, `features.md`, `cli.md`, `ffmpeg-gui/windows.md`), differentiating `/cli/` from `/docs/cli/` and `/platforms/windows/` from `/ffmpeg-gui/windows/` + `/download/`. Verified 0 broken internal links in EN built HTML. Existing `<RelatedConversions>` already links 20 conversion/compress pages.
Second pass: titles/descriptions/H1 of the overlapping pages were rewritten so each targets one intent (`/platforms/windows/`, `/ffmpeg-gui/windows/`, `/download/`, `/use-cases/` vs `/features/`, `/cli/` vs `/docs/cli/`), anchor text was clarified, and `/docs/cli/` now links back to `/cli/`, `/download/` and `/docs/features-reference/`. Details in `02-technical-audit.md` section 18.
Third pass: the 5 hub pages (`/video-converter/`, `/audio-converter/`, `/video-compressor/`, `/extract-audio-from-video/`, `/features/`) and their 30 locale counterparts now render the shared `<RelatedConversions>` component (new hub entries + `extract/*` labels in `REL`/`TITLES`, "Related tools" heading for hubs), so the hub <-> format <-> compression/extract cluster is machine-readable in all 7 locales.
Fourth pass: the cluster was still one-directional (hubs linked down, format pages never linked back). 133 files (15 video conversion pages + `compress/mkv.md`, in EN and all 6 locale trees) now carry a localized link to their hub page, so hub <-> format is bidirectional everywhere.
- Implement cluster linking: converter hub <-> format pages <-> compression/extract/audio pages.
- Differentiate `/cli/` (landing) vs `/docs/cli/` (reference), `/platforms/windows/` vs `/ffmpeg-gui/windows/` vs `/download/`.
- Add "Related conversions" / "Next step" blocks where missing.
- After content review, mark truly thin duplicates as `noindex` or merge+301.

## Batch G - P2 measurement & QA (PARTIAL: CI SEO regression gate)
Implemented: `scripts/check-site-seo.mjs` wired into `docs:build:gh` (used by `.github/workflows/site.yml`) checks duplicate EN titles/descriptions, title/description length, missing/mismatched canonicals, double-brand suffixes, JSON-LD validity, indexation rules (money pages indexable, locale docs `noindex`), locale home presence, one `<h1>` per page, `<img>` alt attributes, hreflang reciprocity, orphan pages (no inbound internal link) and sitemap/URL parity (`<lastmod>`, `x-default`, no 404 or locale docs). Passes on both flat and normalized builds (`[site-seo] ok`, 701 pages, 0 orphans, 0 reciprocity breaks). Added `scripts/check-site-seo.test.mjs` (`npm run docs:seo-check:test`, 8 tests passing) plus `docs:seo-check` / `docs:seo-check:test` npm scripts.
Also implemented: `scripts/audit-rendered.mjs` (`npm run docs:render-audit`) serves the built output with pretty URLs, loads 26 representative routes in headless Chromium (Playwright) and audits the rendered DOM (title/description/canonical/robots, one `<h1>`, image alt, internal link counts) plus LCP/CLS baselines. Result: 26/26 pass, 0 images without alt, max CLS 0.019.

Also implemented: `scripts/crawl-site.mjs` (`npm run docs:crawl`) crawls **all 701 built pages** in headless Chromium and audits the rendered DOM. Result: 701 pages, **0 broken internal links, 0 orphan pages, 0 problems**; report written to `seo-audit/05-crawl-report.md`. The crawl found 6 locale pages whose body was byte-identical to the English original (the `1.0.0-beta.12` release notes were never translated): a safety net now de-indexes such pages (`noindex, follow` + canonical to the English page), drops them from the sitemap and removes them from the hreflang cluster. Those 6 pages were then translated (de/es/fr/pt/zh/hi), so they are indexable localized content again and the crawl now reports **701 unique descriptions for 701 pages**. The `de` blog index frontmatter was localized.

Lighthouse lab baseline added (no new dependency - run with the repo's Playwright Chromium via `CHROME_PATH`): SEO **100** on every indexable route; perf 86-95; a11y 96-100 (one `color-contrast` defect in the MCP demo bubbles and the `.osc-cta` button, needing a CSS color change = design sign-off). Full numbers in `02-technical-audit.md` section 17.

Rich Results Test substitute: the schema.org validator API no longer accepts programmatic submissions, so `scripts/check-site-seo.mjs` validates every JSON-LD payload locally against the properties Google's rich result parsers require (`SoftwareApplication`, `Article`, `BreadcrumbList`, `FAQPage`, `HowTo`, `WebSite`). All 701 pages pass.

Public-file parity: the gate also checks `llms.txt` (every listed URL must exist), `robots.txt` (must point at `https://encodex.in/sitemap.xml`) and `feed.xml` (every item link must exist). Covered by 2 new unit tests (12 total).

CI wiring: `.github/workflows/ci.yml` gained a `site-seo` job that builds the site (running the gate), installs Chromium and runs the full rendered crawl, so metadata, canonical, sitemap, JSON-LD, link and orphan regressions fail CI. The deploy workflow already runs the gate via `docs:build:gh`.

Still pending: third-party crawler cross-check (Screaming Frog/Sitebulb), PSI/CrUX + GSC CWV (field data), GSC query export validation. The `color-contrast` defect is fixed (section 27); what is left is the upstream VitePress theme audits (`button-name`, `target-size`, `label-content-name-mismatch`), which need a theme fork or an upstream change. Note: the schema.org validator POST endpoint now answers `{"fetchError":"NOT_FOUND"}` for programmatic submissions, so JSON-LD validation was done locally (parse + type checks) instead.
- Run full crawler (Screaming Frog/Sitebulb) on staging/production.
- Run Rich Results Test for representative templates.
- Run PSI/Lighthouse + check GSC CWV when access available.
- Export GSC queries/pages and validate keyword map assumptions.
- Add CI check: duplicate titles/descriptions, missing canonicals, sitemap/url parity, noindex rules.

## Verification checklist (for any batch)
- `npm run docs:build` passes.
- Spot-check rendered HTML for title/canonical/robots/hreflang/OG/JSON-LD.
- Confirm no accidental noindex on money pages.
- Confirm sitemap contains only canonical 200 indexable URLs.
- Confirm redirects (301/308) for changed/variant URLs.
- No deploy unless explicitly requested.
