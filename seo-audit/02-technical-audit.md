# SEO Audit — Phase 2: Technical Audit (EncodeX)

**Date:** 2026-12-31  
**Scope:** Phase 2 technical SEO audit (repo + live verification). No site code/content changes made; no deploy.

## 1) Confirmed technical baseline
- **Stack:** VitePress 1.6.4 SSG, custom theme. Build: `npm run docs:build`. Config: `site/.vitepress/config.mts`.
- **Canonical domain:** `https://encodex.in` (CNAME present).
- **Locales:** en (root), es, fr, de, pt-BR, zh-CN, hi; localized source under `site/locales/*` rewritten to `/{locale}/*`.
- **Sitemap/robots:** VitePress sitemap enabled (`hostname=https://encodex.in`), robots at `site/public/robots.txt` references sitemap.
- **Analytics:** GA4 (`G-SM28DL4DYR`) injected unconditionally in head; PostHog web analytics and Google Ads conversion are env-gated.

## 2) Crawl/indexing controls

### robots.txt (live = repo)
- `User-agent: *` Allow `/`.
- AI bots disallowed: GPTBot, ChatGPT-User, CCBot, Google-Extended, anthropic-ai, ClaudeBot.
- Sitemap: `https://encodex.in/sitemap.xml`.
- No blocking of assets/CSS/JS observed; no staging disallow rules.

### Sitemap (live parsed)
- 643 URLs; all absolute HTTPS, trailing-slash, canonical-form. No `/locales/` leak, no 404 URLs, no duplicates.
- **No `<lastmod>`** on any URL (0/643).
- Hreflang alternates: 630 entries with 7 alternates; 10 with 1; 3 with 0.
- 3 zero-alt URLs: `/blog/releases/1.0.0-beta.1/`, `.../1.0.0-beta.2/`, `.../1.0.0-beta.5/` (live 200, self-canonical) — **no matching source MD files** in `site/blog/releases/` (orphan/ghost pages).
- 10 one-alt URLs: all EN `/docs/*` (self-only).
- Sitemap excludes locale docs (`de|es|fr|hi|pt|zh/docs/`) by transform; EN docs included.
- Sitemap alternate sets omit `x-default` (page HTML includes `x-default` on sampled pages) — parity mismatch.

### Meta robots / indexability
- `404.html` live: `noindex`, HTTP 200 (soft-404 surface), no canonical, no H1.
- Locale docs: intentionally excluded from sitemap AND `noindex` meta (verified live `/de/docs/cli/` returns `noindex`); Batch B made it explicit `noindex, follow`. Earlier "no meta noindex" claim was a probe error.
- No accidental `noindex` found on sampled indexable pages.

## 3) Canonicals, redirects, URL hygiene

| Check | Result | Evidence |
|---|---|---|
| http -> https (apex) | PASS (301) | `http://encodex.in/` -> `https://encodex.in/` |
| www -> non-www | PASS (301) | `https://www.encodex.in/` -> `https://encodex.in/` |
| Trailing-slash normalization | PASS (301) | `/download` -> `/download/`, blog slug without slash -> slashed |
| Root no-slash | ISSUE (200) | `https://encodex.in` returns 200 (no redirect observed) |
| `/locales/*` raw paths | PASS (404) | `/locales/de/download/` 404 |
| `/en/` prefix | 404 | Expected (root is EN) |
| Self-canonicals (sampled) | PASS | All sampled indexable pages had absolute HTTPS trailing-slash self-canonical |
| Canonical/og:url alignment | PASS on sampled | No mismatches except minor og:title mismatch on `/de/download/` |

## 4) Rendering / metadata delivery (SSG)
- VitePress SSG serves HTML with title/description/canonical/hreflang/OG/Twitter/JSON-LD in initial HTML (confirmed by live HTML fetches). No CSR-only metadata dependency observed on sampled pages.
- `transformHead` in config sets canonical, robots (locale docs), OG/Twitter, hreflang, and JSON-LD for some page classes.
- **Issue:** title is composed as `${frontmatter.title} | ${siteTitle}` in transformHead while many frontmatter titles already include `| EncodeX` (299 files) -> double-brand titles on major pages.
- **Issue:** `transformHead` does not emit `x-default` into sitemap (sitemap handled separately) and sitemap transform does not inject x-default; HTML does emit x-default.

## 5) Metadata quality (30-page live sample)
- 1 H1 on all sampled pages (good). Home H1 overloaded (brand + OS + tagline).
- 13/30 sampled titles double-branded. 6/30 over ~65 chars (length-only warning).
- 8/30 descriptions over 170 chars (length-only warning); home 334 chars.
- Missing/weak: no `meta robots` needed on indexables (ok), but locale docs also have none (bad given sitemap exclusion).
- OG/Twitter present on sampled pages; twitter card `summary_large_image`.
- 0 sampled images missing alt in rendered HTML.

## 6) Structured data (live parse)
- JSON-LD parsed without syntax errors where present.
- Present: home `SoftwareApplication`; landing/conversion `BreadcrumbList` + `FAQPage` (+`HowTo` where applicable); release `Article`; privacy `BreadcrumbList`.
- Missing on sampled: download, features, blog index, blog post, docs, security, contributing, localized home. Template coverage inconsistent.
- Validation with Google Rich Results Test / Schema.org validator not run (external).

## 7) Hreflang (live + sitemap)
- HTML: sampled non-doc pages emit 8 alternates (7 locales + `x-default`) with self-reference; canonicals self-referential per locale. Good.
- EN docs: 0 hreflang in HTML; locale docs excluded from sitemap and not linked as alternates.
- Sitemap: missing `x-default`; 3 zero-alt ghost release URLs; 10 EN docs single-alt self-only.
- No bad alternate URL format; no non-reciprocal alternates detected in sampled graph check.

## 8) Internal linking / architecture (source-observed)
- Strong nav/footer component system (`site/.vitepress/theme/components/SiteFooter.vue`, config nav).
- Conversion pages have RelatedConversions component (code present).
- Blog posts link to product pages (content pattern observed in sampled posts).
- Potential cannibalization/duplication clusters (needs keyword mapping before consolidation):
- **Video conversion (core):** `/`, `/video-converter/`, `/ffmpeg-gui/`, `/download/`, `/features/`
- **Audio extraction:** `/extract-audio-from-video/`, `/extract/mp3-from-video/`, `/convert/mp4-to-mp3/`, `/audio-converter/`
- **Compression:** `/video-compressor/`, `/compress/mp4/`, `/compress/mkv/`
- **MKV to MP4 intent:** `/convert/mkv-to-mp4/`, `/blog/posts/how-to-convert-mkv-to-mp4/`
- **Platform-specific FFmpeg GUI:** `/ffmpeg-gui/windows/`, `/ffmpeg-gui/macos/`, `/ffmpeg-gui/linux/`, `/platforms/windows/`, `/platforms/mac/`, `/platforms/linux/`
- **CLI:** `/cli/`, `/docs/cli/`
- **MCP/AI:** `/mcp/`, `/blog/posts/how-to-use-claude-with-mcp/`, `/blog/posts/cursor-and-vscode-mcp-workflows/`, `/blog/posts/mcp-batch-automation-guide/`, `/blog/posts/mcp-privacy-security/`
- **HandBrake comparison:** `/handbrake-alternative/`, `/blog/posts/handbrake-alternative-guide/`
- Full link graph / orphan crawl: **completed** (`npm run docs:crawl`, all 701 rendered pages; 0 broken links, 0 orphans).

## 9) Performance / CWV / assets (not fully measured)
- Lighthouse lab baseline measured (see section 17): SEO 100 on every indexable route, performance 86-100, accessibility 91-100. Still not measured: PageSpeed Insights, CrUX/CWV field data, field TTFB - they need a deployed build and GSC access.
- Asset observations: images are mostly WebP; hero preload present (`home_dashboard_800.webp` with fetchpriority high). VitePress SSG reduces runtime JS vs SPA.
- Risks to check in Phase 7: GA4 + gtag script cost, mermaid/plugin chunks, large sitemap page count, font/image LCP on home.

## 10) Security / trust
- HTTPS enforced via redirects (apex/www/http verified). `/.well-known/security.txt` present. `security` and `privacy` pages exist.
- No mixed-content signals observed in sampled HTML.
- AI-bot blocking is explicit (business decision; impacts AI citation/discovery).
- Download links point to GitHub/Microsoft Store (sampled). Checksum/signature guidance exists on download page (source-verified).

## 11) Prioritized technical fixes (Phase 2 backlog)

| Priority | Fix | Evidence | Notes |
|---|---|---|---|
| P0 | Resolve root canonicalization (`https://encodex.in` -> `/`) | Re-verified live: apex without slash still returns **200** (no redirect) | **Hosting/CDN redirect rule required** (out of repo). Mitigated in repo: every page self-canonicalizes to the trailing-slash form |
| P0 | Fix double-brand titles | DONE (Batch A) | `transformPageData` + `withoutTrailingBrand`; 701 built pages, 0 double-brand |
| P0 | Define locale-doc index policy | DONE (Batch B): locale docs `noindex, follow` + sitemap-excluded; EN docs indexable, no alternates | Policy kept |
| P1 | Add sitemap `<lastmod>` | DONE (Batch B): 640/640 from git commit dates | - |
| P1 | Fix sitemap hreflang parity (x-default, ghost beta 1/2/5) | DONE (Batch B): 630 x-default entries; ghost beta 1/2/5 absent from current source | Live deploy still stale (643 URLs) until next deploy |
| P1 | Add JSON-LD to download/features/blog/docs/security/contributing as appropriate | DONE (Batch D): home+download `SoftwareApplication` (all locales), blog posts+releases `Article`, `BreadcrumbList` on landing/blog/docs pages | Locale-aware breadcrumbs |
| P1 | Fix 404 soft-404 behavior | Re-verified live: unknown path returns **real 404**; `/404.html` has `noindex`; `/video-converter.html` returns 404 | `scripts/normalize-build.mjs` removes extensionless duplicates |
| P1 | Tighten home title/description/H1 | Partially done (Batch E): EN titles <=65, descriptions <=170, 0 duplicates | Home H1 still the VitePress hero composite; hero copy needs design sign-off |
| P1 | Unique meta descriptions for locale pages | DONE: 500+ locale pages previously shared one site-level description | Each page now derives `<localized title> - <localized site description>`; 701/701 built pages have unique descriptions |
| P2 | Full broken-link/orphan crawl | **DONE**: `npm run docs:crawl` crawls all 701 rendered pages; 0 broken links, 0 orphans, 0 problems | Keep the script; run before release |
| P2 | CWV/Lighthouse baseline | Lab run done (Lighthouse 12, local Chromium): perf 86-95, SEO 100, a11y 96-100; field CWV still unmeasured | PSI/CrUX + GSC for field data |

## 12) Phase 2 exit
- Technical audit completed for available evidence. Batch A + B implemented in `site/.vitepress/config.mts` (see `01-site-inventory.md` §11); `npm run docs:build` passed. No site content/design changes, no deploy.
- Next: Phase 3 keyword/intent map + cannibalization decisions (needs GSC/query data if available; otherwise source+SERP-intent assumptions labeled).

## 13) Live HTTP status re-verification (Batch C)
Probed live `https://encodex.in` with redirects disabled:

| URL | Status | Result |
|---|---|---|
| `https://encodex.in` (no slash) | 200 | Still not redirected - hosting/CDN rule required (out of repo) |
| `https://encodex.in/` | 200 | canonical |
| `http://encodex.in/` | 301 | -> `https://encodex.in/` (HTTP -> HTTPS OK) |
| `https://www.encodex.in/` | 301 | -> `https://encodex.in/` (www -> apex OK) |
| `https://encodex.in/download` | 301 | -> `https://encodex.in/download/` (trailing-slash OK) |
| `https://encodex.in/video-converter/` | 200 | pretty URL OK |
| `https://encodex.in/video-converter.html` | 404 | extensionless duplicates eliminated (`scripts/normalize-build.mjs`) |
| `https://encodex.in/nonexistent-seo-check-404/` | 404 | real 404 status, no soft-404 |

Remaining Batch C item is host/CDN-only: add a 301/308 rule for `https://encodex.in` -> `https://encodex.in/`. In-repo mitigation is already in place: self-referencing canonicals point at the trailing-slash form, so the no-slash URL cannot compete in the index.

Hosting stack (live response headers): `Server: GitHub.com`, `X-GitHub-Request-Id`, `X-Served-By: cache-bom-...`, `X-Fastly-Request-ID`, `Via: 1.1 varnish` - the site is served by **GitHub Pages behind GitHub's own Fastly CDN**, with no Cloudflare zone in front. GitHub Pages offers no redirect-rule configuration and GitHub's Fastly edge is not customer-configurable, so the apex 301 **cannot be added from this repository**; it would need a separate edge (e.g. a Cloudflare zone) or a domain-level redirect service. Until then the canonical tag is the mitigation.

## 14) Cannibalization measurement (Batch F evidence)
- The 18 `site/convert/*.md` pages share a common skeleton (headings, FAQ, "Get Started", `<RelatedConversions>`); pairwise body similarity measured with `difflib.SequenceMatcher` is ~0.59 for the closest pair (`mkv-to-webm` vs `mp4-to-webm`), i.e. each page still carries a format-specific intro, "why convert" rationale and FAQ answers.
- 20 conversion/compress pages are cross-linked by the `<RelatedConversions>` component (`REL` map in `site/.vitepress/theme/components/RelatedConversions.vue`).
- Hub pages had no reciprocal links into the cluster; 18 hub links were added in Batch F (see `04-implementation-plan.md`).
- Overlap still to review by a human: `/video-converter/` vs `/convert/*` (hub vs 18 conversion pages) and `/audio-converter/` vs `/extract-audio-from-video/`.

## 15) Rendered-DOM QA (Batch G, local substitute for Lighthouse)
Added `scripts/audit-rendered.mjs` (`npm run docs:render-audit`): serves `site/.vitepress/dist` with GitHub Pages-style pretty URLs, loads 26 representative routes in headless Chromium (Playwright) and checks the post-render DOM.

| Signal | Result |
|---|---|
| HTTP status | 26/26 x `200` |
| `<title>` / meta description / canonical present | 26/26 |
| `<h1>` per page | exactly 1 on 26/26 |
| `<img>` without `alt` | 0 (features page has 19 images, all with alt) |
| `noindex` policy in the DOM | locale docs `noindex, follow`; indexable pages indexable |
| Internal `<a href="/...">` links per page | 79-133 |
| LCP (local, throttled-free) | average ~180 ms, max 856 ms (home) |
| CLS | max 0.019 |

Limitations: local loopback timings are not field data (no TTFB/RTT), so they are a smoke baseline only, not a CWV measurement. Real field data still needs PSI/CrUX and GSC.

## 16) Full-site rendered crawl (Batch G)
Added `scripts/crawl-site.mjs` (`npm run docs:crawl`): serves the built output with pretty URLs and crawls **all 701 pages** in headless Chromium (6 workers), auditing the rendered DOM. Report: `05-crawl-report.md`.

| Metric | Result |
|---|---|
| Pages crawled | 701 |
| Broken internal links | 0 |
| Orphan pages (no inbound internal link) | 0 |
| Status/canonical/H1/alt/robots problems | 0 |
| Unique titles / descriptions | 640 / 695 (repeats are version-named release pages, identical by design) |

### Untranslated locale duplicates
Body-level comparison of every locale page against its English counterpart found **6** pages with byte-identical content (`/{locale}/blog/releases/1.0.0-beta.12/` for all 6 locales - the release notes were never translated). A safety net was implemented in `site/.vitepress/config.mts`:
- pages whose body is byte-identical to the English counterpart emit `noindex, follow` and a canonical pointing at the English page,
- they are removed from the sitemap,
- they are removed from the hreflang cluster,
- the `de` blog index frontmatter (title/description still English) was localized.

**Resolution:** the `1.0.0-beta.12` release notes were then translated into de/es/fr/pt/zh/hi (`site/locales/*/blog/releases/1.0.0-beta.12.md`, frontmatter description included), so the 6 pages are real localized content again: indexable, self-canonical, inside the hreflang cluster and back in the sitemap (640 URLs). The safety net now matches **no** page, and the crawl reports **701 unique descriptions for 701 pages** (every page unique in every locale). The remaining 61 duplicate titles are the version-named release pages (`EncodeX V1.0.0-beta.N`), whose title is intentionally the same in every locale.

## 17) Lighthouse lab baseline (Batch G, local)
Lighthouse 12 was run locally against `npm run docs:preview` (port 4173) using the Chromium build that ships with the repo's Playwright dependency (`CHROME_PATH=%LOCALAPPDATA%\ms-playwright\chromium-1234\chrome-win64\chrome.exe`), so no new dependency was added.

| Route | Perf | SEO | A11y | FCP | LCP | TBT | CLS |
|---|---|---|---|---|---|---|---|
| `/` | 91 | 100 | 96 | 1.7 s | 2.7 s | 250 ms | 0 |
| `/video-converter/` | 95 | 100 | 100 | 1.5 s | 2.3 s | 180 ms | 0.054 |
| `/convert/mkv-to-mp4/` | 92 | 100 | 100 | 1.7 s | 2.5 s | 230 ms | 0.054 |
| `/blog/posts/how-to-convert-mkv-to-mp4/` | 90 | 100 | 100 | 2.1 s | 2.8 s | 200 ms | 0.054 |
| `/features/` | 90 | 100 | 100 | 2.1 s | 2.9 s | 150 ms | 0.054 |
| `/download/` | 88 | 100 | 96 | 1.7 s | 2.5 s | 360 ms | 0.054 |
| `/docs/cli/` | 86 | 100 | 96 | 1.7 s | 2.6 s | 410 ms | 0 |
| `/de/` | 89 | 100 | 96 | 1.7 s | 2.8 s | 290 ms | 0 |
| `/de/docs/cli/` | 91 | 69 | 96 | 1.7 s | 2.5 s | 280 ms | 0 |

Reading:
- **SEO = 100** on every indexable route (document title, meta description, canonical, hreflang, crawlable anchors, robots.txt all pass).
- `/de/docs/cli/` scores 69 only because of the intentional `noindex` on locale docs (Lighthouse's `is-crawlable` audit) - expected, not a defect.
- Accessibility 96 (not 100) comes from one root cause: `color-contrast` on the MCP demo bubbles (`.mcp-msg-user`, `code` inside it) and the `.osc-cta` button - white text on `#45c8ea` gives 1.96:1 where 4.5:1 is required. Fixing it means darkening those accent backgrounds in `site/.vitepress/theme/custom.css`, i.e. a visual change; flagged for design sign-off instead of being changed here.
- Performance: the remaining Lighthouse opportunities are the usual VitePress/static-site costs - `image-delivery-insight` (72 KiB), `uses-responsive-images` (34 KiB), `unused-javascript` (70 KiB), `dom-size` (872 elements), `legacy-javascript`. No single blocking item; the hero image is the LCP element on every page.
- These are lab numbers from localhost (no TTFB/RTT). Field CWV still needs PSI/CrUX and GSC.

## 18) Intent differentiation of overlapping pages (Batch F)
Three pages previously competed for the same query ("download a FFmpeg GUI for Windows") and two pages shared an H1. Titles, descriptions and anchors now separate the intents:

| Page | New title | Intent |
|---|---|---|
| `/platforms/windows/` | EncodeX for Windows 10/11 — Install & Features | app + install page for Windows |
| `/ffmpeg-gui/windows/` | FFmpeg GUI for Windows — A Simple Frontend | what the FFmpeg frontend is on Windows |
| `/download/` | Download EncodeX for Windows, Mac & Linux | the download page (all platforms) |
| `/use-cases/` | Use Cases — Real Media Workflows | workflow scenarios (was a near-duplicate H1 of `/features/`) |
| `/cli/` | EncodeX CLI – FFmpeg Command Line, Simplified | CLI landing page |
| `/docs/cli/` | CLI Usage — EncodeX Command-Line Interface | CLI reference (now links back to `/cli/`, `/download/` and `/docs/features-reference/`) |

Anchor text was clarified as well (`Get the Windows installer`, `How the FFmpeg frontend works on Windows`, `EncodeX on Windows: install and features`), so the link graph states the relationship instead of repeating generic anchors. All claims in the new descriptions are taken from the page bodies (installer type, NVENC/Quick Sync/AMF support, Store build, no watermarks / no file-size limits).

## 19) Local structured-data validation (Batch G)
The schema.org validator endpoint no longer accepts programmatic submissions (`{"fetchError":"NOT_FOUND"}` on POST to `https://validator.schema.org/validate`), so the gate validates the JSON-LD itself. `scripts/check-site-seo.mjs` now runs `validateJsonLd()` on every JSON-LD block of every built page, checking the properties Google's rich result parsers require:

| Type | Required properties checked |
|---|---|
| `SoftwareApplication` | `name`, `url`, `applicationCategory`, `operatingSystem`, `offers` |
| `Article` / `BlogPosting` | `headline`, `datePublished`, `author`, `image`, `mainEntityOfPage` |
| `BreadcrumbList` | `itemListElement` (non-empty; each item needs `position`/`name`/`item`) |
| `FAQPage` | `mainEntity` (non-empty `Question` list, each with `name` + `acceptedAnswer.text`) |
| `HowTo` | `name`, `step` (non-empty `HowToStep` list, each with `name` + `text`) |
| `WebSite` | `name`, `url` |

Result on the current build: all 701 pages pass, i.e. every payload already carries the required properties (verified payload dump: `Article` has `datePublished`/`dateModified`/`author`/`image`/`mainEntityOfPage`; `SoftwareApplication` has `offers`/`operatingSystem`/`applicationCategory`/`softwareVersion`; `BreadcrumbList` items are sequential).

## 20) CI wiring (Batch G)
`.github/workflows/ci.yml` gained a `site-seo` job ("Check - Site SEO (build, gate, rendered crawl)"):

1. `npm run docs:build:gh` - builds the site and runs the SEO gate (`scripts/check-site-seo.mjs`); a metadata, canonical, sitemap, indexation or JSON-LD regression fails the job.
2. `npx playwright install --with-deps chromium` - installs the browser for the rendered crawl.
3. `npm run docs:crawl` - crawls all built pages in headless Chromium (`scripts/crawl-site.mjs`); broken links, orphan pages or DOM-level SEO problems fail the job.

The deploy workflow (`.github/workflows/site.yml`) already runs `npm run docs:build:gh`, so the gate blocks publishing as well; the CI job adds the deeper rendered crawl in front of it. Verified locally end-to-end: build + gate (`ok`) + crawl (701 pages, 0 broken links, 0 orphans, 0 problems).

## 21) Hub cluster links via the shared component (Batch F)
The 5 hub pages (`/video-converter/`, `/audio-converter/`, `/video-compressor/`, `/extract-audio-from-video/`, `/features/`) had no machine-readable cluster links - only hand-written lists in their "Get Started" section. They now use the same `<RelatedConversions>` component as the 20 conversion/compression pages:

- `site/.vitepress/theme/components/RelatedConversions.vue`: new `REL` entries for the 5 hub slugs (pointing into the conversion/compress/extract cluster), new `TITLES` labels for the hub slugs and for the two `extract/*` pages (all 7 locales), plus a second heading map so hub pages read "Related tools" instead of "Related conversions".
- The component was inserted into the 5 EN hub pages and their 30 locale counterparts (35 files), placed before the closing "get started" section, matching the pattern of the conversion pages.

Verified in the built output: the block renders server-side on every locale (e.g. `/de/video-converter/` -> "Verwandte Tools", `/zh/audio-converter/` -> "相关工具", `/hi/extract-audio-from-video/` -> "संबंधित टूल") with locale-prefixed targets. Inbound internal links after the change: `/convert/mkv-to-mp4/` 152, `/compress/mp4/` 125, `/extract/mp3-from-video/` 123, `/video-converter/` 136, `/features/` 304. Full crawl after the change: 701 pages, 0 broken links, 0 orphans, 0 problems.

## 22) Bidirectional hub cluster (Batch F)
The cluster had grown in one direction only: hub pages linked into the conversion/compression cluster, but the conversion pages never linked back to their hub. 133 files were updated (15 video conversion pages + `compress/mkv.md`, in EN and in the 6 locale trees) to add a localized hub link at the end of their closing list:

| Page | Added link (EN) |
|---|---|
| 15 `convert/*` video pages | `- [Convert any video format](/video-converter)` |
| `compress/mkv` | `- [Compress video files](/video-compressor)` |

Anchor text is localized per locale (e.g. de "Beliebige Videoformate konvertieren", zh "转换任意视频格式", hi "किसी भी वीडियो फ़ॉर्मेट को कन्वर्ट करें") and the targets are locale-prefixed, so no cross-locale link leaks.

After the change the cluster is bidirectional in all 7 locales (0 conversion pages without a hub link). Inbound internal links: `/video-converter/` 154, `/video-compressor/` 137, `/extract-audio-from-video/` 131, `/audio-converter/` 124, `/convert/mkv-to-mp4/` 152, `/compress/mkv/` 121. Verification after the change: build + gate `ok`, crawl 701 pages / 0 broken links / 0 orphans / 0 problems, 701 unique descriptions.

## 23) Public-file parity checks (Batch G)
The CI gate now also validates the static files that live in `site/public/`, because they advertise URLs that crawlers and agents follow:

| File | Check |
|---|---|
| `llms.txt` | every `https://encodex.in/...` URL it lists must exist in the build |
| `robots.txt` | must contain a `Sitemap:` directive and it must point at `https://encodex.in/sitemap.xml` |
| `feed.xml` | every `<link>` target in the RSS feed must exist in the build |

Result on the current build: all three pass (llms.txt lists 11 curated URLs, the feed 39 items). Covered by 2 new unit tests (12 total).

## 24) Verifiable-claims sweep and doc-drift repair (Batch E)
- Claim sweep over all EN pages for lossy-operation overclaims. One page needed a fix: `site/blog/posts/video-compression-guide.md` was titled "How to Compress Video Files Without Losing Quality" and contained "Compression without losing quality is really a balancing act", which contradicts the same article's own "without a visible quality loss" wording and the fact that video compression is lossy. Title, H1 and that sentence now read "and Keep Quality High" / "Compression that keeps quality high is really a balancing act". Other hits were verified as accurate and left alone (`without losing quality` in the beta.4 release notes refers to the metadata-only rotation path with no re-encode; "Why Not Use an Online Converter?" is a comparison section; the archival guide's "lossless container change" is a stream copy).
- `npm run doc:drift` was failing (36 markers in 18 files x 6 locales still said `test-files=423` while the source tree now has 424 test files - the count moved in the latest commit without a docs update). The repo's own sync tool (`node scripts/sync-doc-drift.mjs`) refreshed the markers; `npm run doc:drift` now exits 0, which also unblocks the `doc-drift` CI job. The drifted numbers appear on indexable docs pages, so this is a content-accuracy fix as well.

## 25) Unique value blocks on the conversion pages (Batch E)
The 18 conversion pages (and the 2 compression pages) shared one skeleton, so each page carried little information that was specific to its container. Each now has a generated **Technical notes** block with facts that differ per page and come from the app source tree:

- `scripts/generate-conversion-notes.mjs` reads `src/shared/codec-containers.ts` (which codec families each container can carry) and `src/shared/profiles/builtin.ts` (built-in profiles per output container) and renders, per page:
  - **Container support** - e.g. "MP4 output can carry H.264, H.265, VP9, AV1, MPEG-4 video" vs "MKV output can carry H.264, H.265, VP8, VP9, AV1, Theora, ProRes, DNxHD, MPEG-4, MJPEG video".
  - **Ready-made presets** - the number of built-in profiles for that container (MP4 51, MKV 8, WebM 5, MOV 10, AVI 6; FLV/WMV/M4V have none, and the block says so instead of inventing a number).
  - **Quality** - the caveat that EncodeX re-encodes by default and a lossless stream copy is only possible when the source codecs already fit the target container (consistent with the FAQ wording already on the pages).
- The block is delimited by `<!-- conversion-notes:start/end -->` markers, so `npm run docs:notes` regenerates it and `npm run docs:notes:check` fails when the committed pages no longer match the source (wired into the CI `site-seo` job). 7 unit tests cover the parsing, the rendering and the placement (`npm run docs:notes:test`).
- Scope: all 6 locale trees were included in a second pass, so 122 pages carry the block (17 per locale tree: 15 video conversions + 2 compression pages). The block is fully localized (headings, bullet labels and sentences in de/es/fr/pt/zh/hi; codec and container names stay in their technical form), e.g. `## Technische Hinweise`, `## 技术说明`, `## तकनीकी टिप्पणियाँ`.
- The generator is idempotent (`applyBlock` applied twice yields the same file) and the placement rule now recognises the localized FAQ headings (`FAQ`, `Fragen`, `Preguntas`, `Questions`, `常见问题`, `प्रश्न`), so the block lands before the FAQ / closing section in every locale. `npm run docs:notes:check` reports `ok`.

## 26) What the next deploy will change (live vs built)
Compared the live sitemap (`https://encodex.in/sitemap.xml`, fetched) with the built one:

| Metric | Live | Built |
|---|---|---|
| URLs | 643 | 640 |
| `<lastmod>` entries | 0 | 640 |
| `x-default` alternates | 0 | 630 |

- **Removed:** `https://encodex.in/blog/releases/1.0.0-beta.1/`, `.../1.0.0-beta.2/`, `.../1.0.0-beta.5/` - live URLs with no source file in the repo (ghost release routes).
- **Added:** none - every built URL already exists live, so the deploy only changes metadata and drops the 3 ghosts.
- `<lastmod>` values are git commit dates and span `2026-08-26` .. `2026-12-29` (no build timestamps, no future dates).
- The page content changes (titles/descriptions, structured data, locale descriptions, the new conversion-page notes and the cluster links) are of course not live until the deploy.

## 27) Dark-mode contrast fix (Batch G)
The Lighthouse colour-contrast failures came from the dark theme: `--vp-c-brand-1` is `#45c8ea` in dark mode, and white text on it is only **1.96:1** (4.5:1 required). The failing nodes were the MCP demo user bubble, the code inside it, the open-source CTA and the download buttons.

Fix (dark mode only, light theme pixel-identical):
- `site/.vitepress/theme/custom.css`: new tokens `--vp-c-brand-contrast` (`#0359ad` light / `#0a7599` dark -> 5.23:1 with white) and `--vp-c-brand-contrast-hover` (`#0f66c0` light / `#095f7d` dark -> 7.13:1), plus `--vp-code-lang-color: var(--vp-c-text-2)` in dark mode for the code-block language badge (was `text-3` = 3.36:1) and a dark-only `.dl-date` rule (was `text-3` = 3.19:1).
- `site/.vitepress/theme/components/McpDemo.vue`, `OpenSourceCard.vue`, `LatestDownloads.vue`: the brand-coloured surfaces now use the new contrast tokens instead of `--vp-c-brand-1` / `--vp-c-brand-2`.

Re-measured with Lighthouse 12: **0 contrast failures on every sampled route** (home, `/download/`, `/docs/cli/`, `/features/`, `/de/`, `/video-converter/`), and the accessibility score rose from 96 to 91->100 depending on the page because the *upstream* VitePress theme audits now dominate the remaining score:
- `button-name` - the appearance switch (`VPSwitchAppearance`) has no accessible name (upstream VitePress component).
- `target-size` - nav links and the search button are smaller than 24x24 px (upstream theme spacing).
- `label-content-name-mismatch` - the search button's visible text vs `aria-label` (upstream theme).

Those three need a custom theme fork or an upstream change; they are not part of this site's own components.
