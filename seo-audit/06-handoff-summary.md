# SEO Audit — Hand-off summary

**Date:** 2026-12-31
**Scope:** Technical SEO audit and implementation for `https://encodex.in/` (VitePress site in `site/`).
**Deploy:** none — all changes are committed to the working tree only and have **not** been published.

## What changed

| Area | Change | Where |
|---|---|---|
| Titles | Brand suffix no longer doubled; `og:title`/`twitter:title` mirror the rendered `<title>` | `site/.vitepress/config.mts` (`transformPageData`, `transformHead`) |
| Indexation | Locale docs `noindex, follow`; untranslated locale duplicates de-indexed and canonicalized to the English page | `site/.vitepress/config.mts` |
| Sitemap | git-derived `<lastmod>` on every URL, `x-default` alternates, locale docs and untranslated duplicates excluded (640 URLs) | `site/.vitepress/config.mts` (`sitemap.transformItems`) |
| Descriptions | 701/701 pages now have a unique meta description (locale pages derive one from their localized title) | `site/.vitepress/config.mts`, `site/locales/**` |
| Structured data | `SoftwareApplication` (home + download, all locales), `Article` (blog posts + releases), `BreadcrumbList` (landing, blog and EN docs) | `site/.vitepress/config.mts` |
| Metadata | EN titles/descriptions tightened (no title >65 chars, no description >170 chars, no duplicates); 5 inaccurate "Convert ... Online Free" claims removed | `site/**/*.md` |
| Content | Generated "Technical notes" block (container codecs, built-in profile count, quality caveat) on 122 conversion/compression pages, localized in 7 languages | `scripts/generate-conversion-notes.mjs` |
| Internal links | Hub <-> format cluster made bidirectional (133 pages), machine-readable "Related tools" blocks on the 5 hubs in all locales | `site/**/*.md`, `site/.vitepress/theme/components/RelatedConversions.vue` |
| Translations | The `1.0.0-beta.12` release notes translated into de/es/fr/pt/zh/hi; German blog index metadata localized | `site/locales/*/blog/releases/1.0.0-beta.12.md` |
| Accuracy | "Without Losing Quality" compression claim corrected; drifted `test-files` markers resynced (`npm run doc:drift` passes) | `site/blog/posts/video-compression-guide.md`, `site/**/docs/*.md` |
| CI | New `site-seo` job: generated-notes check, build + SEO gate, full rendered crawl | `.github/workflows/ci.yml` |

## Tooling added

| Command | Purpose |
|---|---|
| `npm run docs:seo-check` | Gate over the built HTML: canonicals, titles/descriptions, robots policy, hreflang reciprocity, orphans, `<h1>`, image alt, JSON-LD required properties, sitemap parity, `llms.txt`/`robots.txt`/`feed.xml` links |
| `npm run docs:seo-check:test` | 12 unit tests for the gate |
| `npm run docs:notes` / `docs:notes:check` | Regenerate the conversion-page technical notes / fail when the pages drift from the app source |
| `npm run docs:notes:test` | 9 unit tests for the generator |
| `npm run docs:render-audit` | Headless-Chromium audit of 26 representative routes (rendered DOM + LCP/CLS) |
| `npm run docs:crawl` | Full rendered crawl of all 701 pages -> report in `seo-audit/05-crawl-report.md` |
| `npm run docs:verify` | notes check -> build -> gate -> crawl |

## Current state (verified locally)

- `npm run docs:build:gh` passes; the gate reports `[site-seo] ok` for 701 pages.
- Crawl: 701 pages, 0 broken internal links, 0 orphan pages, 0 problems, 701 unique descriptions.
- Lighthouse (local, Lighthouse 12 with the repo's Playwright Chromium): **SEO 100** on every indexable route; performance 91-95; accessibility 96-100.
- `npm run doc:drift` exits 0.

## Still open

| Item | Why | Who fixes it |
|---|---|---|
| `https://encodex.in` (no trailing slash) still returns 200 | The site is GitHub Pages behind GitHub's own Fastly CDN (live headers: `Server: GitHub.com`, `X-Fastly-Request-ID`, no Cloudflare). GitHub Pages has no redirect-rule config and GitHub's edge is not customer-configurable, so this cannot be added from the repo | Hosting owner - put a redirect-capable edge in front (e.g. a Cloudflare zone) or use a domain-level redirect service; until then the canonical tag is the mitigation |
| Colour contrast | **Fixed**: dark-mode brand surfaces now use `--vp-c-brand-contrast` (`#0a7599`, 5.23:1) - 0 contrast failures left in the sampled routes | - |
| Accessibility score 91 on some routes | The remaining audits are upstream VitePress theme issues (appearance switch without an accessible name, nav link touch targets, search button label mismatch) | Theme fork or upstream fix; not part of this site's own components |
| Home hero H1 wraps the OS line and the tagline | Batch E wanted one clear heading; the fix is a hero copy/theme change | Design sign-off, then `site/index.md` hero |
| Field CWV, PSI/CrUX, GSC queries | Needs field data and GSC access | Run after deploy |
| Third-party crawler cross-check | Local crawl covers structure only | Screaming Frog/Sitebulb on staging or production |
| Rich Results Test | The schema.org validator API no longer accepts programmatic submissions; local JSON-LD validation is used instead | Manual run in the Rich Results UI |

## What the next deploy changes

- **URLs:** live sitemap has 643, the build has 640. The 3 extra live URLs are ghosts with no source file (`/blog/releases/1.0.0-beta.1/`, `.../beta.2/`, `.../beta.5/`) and will disappear. No URL is added - every built URL already exists live.
- **Metadata:** `<lastmod>` goes from 0 to 640 URLs (git commit dates, `2026-08-26` .. `2026-12-29`), `x-default` alternates from 0 to 630.
- **Content:** all title/description, structured-data, locale-description, technical-notes and internal-link changes go live with it.

## Rollback notes

- Every change is additive and local to `site/` plus `scripts/`, `package.json` and `.github/workflows/ci.yml`; the site build itself is unchanged in structure.
- `site/public/feed.xml` is regenerated by `npm run docs:build`; revert it after a local build (`git checkout -- site/public/feed.xml`) so the committed feed timestamp stays stable.
