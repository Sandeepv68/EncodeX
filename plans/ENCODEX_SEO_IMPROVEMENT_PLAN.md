# EncodeX Website SEO Improvement Plan
## Detailed, AI-executable implementation and audit brief

**Project:** EncodeX — https://encodex.in/  
**Repository:** https://github.com/Sandeepv68/EncodeX (verify this is still the canonical website repository before editing)  
**Plan date:** 2026-12-30  
**Primary objective:** Improve qualified organic search visibility, communicate the product accurately, and convert relevant visitors into downloads, installs, GitHub visits, and MCP adoption.

---

## 0. Instructions for the AI agent using this plan

You are acting as a senior technical SEO consultant, content strategist, and frontend engineer working on the EncodeX website.

### Mandatory working rules

1. **Audit before changing anything.** Inspect the current repository, deployed website, route structure, content, metadata, build process, and deployment configuration. Do not assume the site still matches this plan or any previous audit.
2. **Crawl every public route.** Build an inventory of all indexable and non-indexable pages, including localized pages, conversion pages, blog posts, documentation, download pages, and utility pages.
3. **Do not invent product capabilities.** Verify every feature, platform, codec, format, integration, performance claim, privacy claim, pricing claim, and compatibility statement against the current application, documentation, release notes, or source code.
4. **Do not invent SEO data.** Search volume, keyword difficulty, rankings, traffic, Core Web Vitals, backlinks, indexing status, and conversion rates must come from a named measurement source. Label estimates clearly.
5. **Preserve the existing design system.** Reuse the current visual language and components. Do not redesign the website wholesale unless the audit demonstrates a clear need.
6. **Avoid doorway pages and thin content.** Conversion pages must answer genuinely different user questions. Do not generate near-identical pages by swapping format names.
7. **Avoid keyword stuffing.** Write for the visitor first. Use one clear primary search intent per page, with natural supporting terminology.
8. **Keep the site technically maintainable.** Prefer shared metadata helpers, reusable templates, typed content models, and automated validation over manually duplicated metadata.
9. **Protect existing URLs.** Do not change routes casually. If a URL must change, implement a permanent redirect and update internal links, sitemap, canonical tags, and hreflang references.
10. **Make changes in small, reviewable batches.** Before each batch, state the intended changes and files affected. After each batch, run the build, tests, link checks, and relevant SEO checks.
11. **Do not claim success without verification.** Report what was changed, what was tested, what remains unverified, and any assumptions.
12. **Do not publish automatically.** Prepare changes for review unless the user explicitly authorizes deployment.

### Expected deliverables

- Complete route and page inventory.
- Technical SEO audit with evidence and severity.
- Page-by-page SEO recommendations.
- Keyword-to-URL mapping.
- Revised titles, descriptions, H1s, and page outlines.
- Internal-linking plan.
- Structured-data implementation plan and validation.
- International SEO review.
- Performance and image optimization plan.
- Content calendar with briefs.
- Prioritized implementation backlog.
- Validation report and regression checklist.
- Optional implementation PR or patch, only after approval.

---

# 1. Product and positioning context

EncodeX is a desktop media-processing application built around FFmpeg. The website should accurately communicate its current supported operating systems, media features, workflow capabilities, CLI support, and AI/MCP integrations.

The website should not imply that EncodeX is a browser-based converter if processing is performed locally by the desktop application.

## 1.1 Positioning pillars to validate

Treat these as candidate differentiators, not automatically verified claims:

- Desktop media conversion and processing.
- Graphical interface for FFmpeg-powered workflows.
- Video and audio conversion.
- Video compression.
- Audio extraction.
- Batch processing, if supported.
- Visual workflows, if supported.
- CLI automation, if supported.
- GPU acceleration, with supported hardware and codecs clearly specified.
- Local processing and privacy, accurately qualified.
- MCP integration and AI-assisted media workflows, if currently shipped.
- Open-source availability and repository access.
- Windows, macOS, and Linux availability, only where current releases support them.

## 1.2 Positioning principle

Do not position EncodeX as merely another generic “free online video converter.” A more differentiated positioning direction is:

> A free, open-source desktop media toolkit that makes FFmpeg-powered conversion and media workflows accessible through a graphical interface, with automation capabilities where supported.

Refine this statement after verifying the actual product and current release.

## 1.3 Audience groups

Create content for distinct audiences:

1. **Everyday users:** want to convert, compress, trim, or extract media without learning command-line syntax.
2. **Power users:** want control over formats, codecs, quality, presets, and batch processing.
3. **Developers and technical users:** want FFmpeg, CLI, workflow, or automation capabilities.
4. **AI/MCP users:** want to connect media-processing actions to compatible AI clients and tools.
5. **Open-source evaluators:** want to understand licensing, source availability, maintenance, releases, and contribution options.

Do not force all audiences into one homepage message. The homepage should communicate the core product quickly and route visitors to the relevant details.

---

# 2. Phase 1 — Establish the baseline and crawl the entire site

**Priority:** P0  
**Goal:** Know exactly what exists before changing metadata, content, or URLs.

## 2.1 Inspect the project

Determine:

- Framework and version.
- Build tool and scripts.
- Routing mechanism.
- Static generation or client-side rendering behavior.
- Hosting and deployment workflow.
- Domain and HTTPS configuration.
- Locale and translation implementation.
- Blog and documentation content sources.
- Sitemap and robots.txt generation.
- Existing SEO components or metadata utilities.
- Image pipeline and asset formats.
- Analytics and consent implementation, if any.

Inspect package scripts and project configuration first. Do not assume a particular framework architecture.

## 2.2 Build a complete route inventory

Crawl the deployed site and the local route definitions. Reconcile the two lists.

Include:

- Homepage.
- Product and feature overview.
- Features.
- Use cases.
- Download.
- Platform-specific download content.
- Video converter.
- Video compressor.
- Audio converter.
- Extract audio.
- FFmpeg GUI.
- HandBrake alternative.
- MCP server / AI integration.
- Every format conversion landing page.
- Blog index.
- Every blog post.
- Documentation index.
- Every public documentation page.
- Legal, privacy, contact, about, and support pages.
- Every translated equivalent.
- Any pages linked from the footer or sitemap but not the main navigation.

For each URL record:

| Field | Description |
|---|---|
| URL | Absolute canonical URL |
| Route | Application route |
| Page type | Homepage, feature, tool, conversion, blog, docs, legal |
| Locale | Language code |
| HTTP status | Expected 200 for valid public pages |
| Indexability | Index, noindex, blocked, or unknown |
| Canonical | Actual canonical target |
| Title | Current title |
| Meta description | Current description |
| H1 | Primary heading |
| H2 outline | Main section headings |
| Word/content depth | Approximate useful content, not a quality score |
| Internal links in | Number and source |
| Internal links out | Important destinations |
| Images | Count, format, dimensions, alt coverage |
| Structured data | Types present |
| Last updated | Actual content/release date where available |
| Notes | Duplicates, errors, gaps, or risks |

Do not limit the crawl to the navigation. Use sitemap discovery, internal-link crawling, route source inspection, and Search Console URL data if provided.

## 2.3 Crawl and technical checks

For every route check:

- HTTP status and redirect chain.
- HTTPS consistency.
- `www` versus non-`www` consistency.
- Trailing-slash consistency.
- Title and description presence.
- Duplicate or overly similar titles.
- H1 presence and duplication.
- Canonical URL.
- Robots meta directives.
- X-Robots-Tag response header where relevant.
- Open Graph and Twitter metadata.
- Structured data validity.
- Broken internal links.
- Broken external links where practical.
- Images returning errors.
- Orphan pages.
- Pagination and archive behavior.
- Query-string duplicate URLs.
- Locale alternates and hreflang reciprocity.
- Sitemap inclusion and last-modified correctness.

## 2.4 Baseline measurements

Capture before implementation:

- Google Search Console clicks, impressions, CTR, and average position by page and query.
- Indexed pages and excluded pages.
- Search appearance and rich-result errors.
- Organic landing-page sessions, if analytics exists.
- Download CTA clicks and outbound GitHub/Microsoft Store clicks, if tracked.
- Core Web Vitals field data where available.
- Lighthouse lab results for representative page types.
- Page size, JavaScript payload, image payload, and request count.
- Current backlink/referring-domain snapshot, if an approved tool is available.

Record date range and data source. Do not compare mismatched periods.

### Phase 1 acceptance criteria

- Every discovered public route is in the inventory.
- Every sitemap URL has been checked.
- Every route linked internally has a known status.
- All high-impact crawl and indexing errors are documented.
- A baseline report exists before changes begin.

---

# 3. Phase 2 — Technical SEO foundations

**Priority:** P0  
**Goal:** Make pages crawlable, indexable, unambiguous, and technically reliable.

## 3.1 Titles and descriptions

Implement a centralized metadata system.

Requirements:

- Unique title for every indexable page.
- Unique, useful description for every important indexable page.
- Accurate product wording.
- Natural keyword use.
- No repeated sitewide boilerplate that consumes most of the title.
- No fake dates, unsupported “best” claims, or unsupported superlatives.
- Keep titles concise enough to communicate the page topic; Google may rewrite titles, so prioritize clarity over rigid character counts.
- Descriptions should summarize the actual page and its value. They are not a guaranteed ranking factor or guaranteed snippet.

Suggested pattern:

`{Primary topic} – {Useful differentiator} | EncodeX`

Do not force this pattern where it creates awkward titles.

## 3.2 Canonical URLs

For each indexable page:

- Use an absolute canonical URL.
- Prefer one consistent hostname and slash convention.
- Set self-referencing canonicals unless a deliberate consolidation is required.
- Ensure canonical targets return 200 and are indexable.
- Do not canonicalize every page to the homepage.
- Do not use canonical tags as a substitute for redirects.
- Check translated pages carefully: translated equivalents normally need their own canonical URLs, with hreflang connecting them.

## 3.3 Robots.txt and indexing

Review:

- `https://encodex.in/robots.txt`
- Sitemap reference in robots.txt.
- Whether CSS, JS, and important assets are crawlable.
- Whether public product pages are accidentally blocked.
- Whether staging, preview, test, or duplicate routes are excluded.
- Whether noindex is used only where intended.

Do not block a URL in robots.txt if Google needs to crawl it to see a noindex directive. Avoid indexing internal search, filter, or parameter variants unless there is a specific strategy.

## 3.4 XML sitemap

Generate sitemap data from the actual route/content source rather than maintaining a stale manual list.

Requirements:

- Include canonical, indexable, 200-status URLs only.
- Exclude redirects, 404s, noindex pages, and canonical duplicates.
- Include all valid localized URLs.
- Use correct XML escaping.
- Use meaningful `lastmod` values based on substantive page updates, not build time.
- Split into sitemap index files if the URL count requires it.
- Keep sitemap and hreflang information consistent.
- Validate sitemap XML and fetchability after deployment.

## 3.5 Redirects and URL hygiene

- Identify duplicate URL variants.
- Choose a canonical hostname and path convention.
- Redirect legacy URLs with 301/308 as supported by the host.
- Avoid redirect chains and loops.
- Update all internal links to final destinations.
- Preserve backlinks and indexed URL equity when changing routes.
- Keep a redirect mapping file under version control.

## 3.6 Rendering and crawlability

Verify that critical content and metadata are present in the initial HTML or rendered HTML accessible to crawlers.

For client-rendered routes:

- Ensure each route has unique title, description, canonical, and H1.
- Avoid rendering the same generic shell metadata for all routes.
- Ensure important content is not hidden behind user-only interactions.
- Ensure navigation links are real crawlable anchors.
- Avoid relying exclusively on click handlers for navigation.
- Check that content remains available when JavaScript is delayed or fails, where practical.

## 3.7 Structured data

Use JSON-LD where it accurately describes visible content.

Candidate types:

### Organization
Potential fields:
- `name`
- `url`
- `logo`
- `sameAs` for verified official profiles and repository links

### SoftwareApplication
Use only if the page visibly describes the software and all values are accurate:
- `name`
- `applicationCategory`
- `operatingSystem`
- `description`
- `url`
- `downloadUrl`, where a stable official download URL exists
- `softwareVersion`, if current and maintained
- `offers`, only when pricing/licensing data is accurate and represented correctly
- `screenshot`, if the URL is public and stable

Do not claim a rating or review count unless it is genuine, visible, and compliant with search-engine policies.

### Article / BlogPosting
Use on actual articles:
- headline
- description
- image
- author
- datePublished
- dateModified
- mainEntityOfPage
- publisher

Dates must reflect real publication and substantive update dates.

### BreadcrumbList
Use where a meaningful hierarchy is visible to users.

### WebSite
Use for site identity. Do not add a search action unless a functioning site-search endpoint exists.

### FAQPage
Only add where a genuine FAQ section is visible. Do not promise FAQ rich results; Google limits FAQ rich-result display.

Validate with Schema.org validator and Google Rich Results Test where applicable. Structured data must not contain hidden or misleading claims.

## 3.8 Social metadata

Add or validate:

- `og:title`
- `og:description`
- `og:type`
- `og:url`
- `og:image`
- `og:site_name`
- `twitter:card`
- `twitter:title`
- `twitter:description`
- `twitter:image`

Create branded social preview images for major landing pages and blog articles. Ensure images are accessible, correctly sized, and represent the page.

## 3.9 Security and trust basics

- HTTPS everywhere.
- No mixed content.
- Clear privacy policy.
- Clear licensing and open-source links.
- Official download links only.
- Explain local processing accurately.
- Avoid absolute privacy guarantees unless technically justified.
- Ensure external links to downloads and repositories are maintained.
- Add contact/support information that users can verify.

---

# 4. Phase 3 — Page-by-page content and on-page SEO

**Priority:** P0–P1  
**Goal:** Give each page a clear search intent and useful reason to exist.

The following are strategic recommendations. Confirm actual page names, URLs, capabilities, and existing content before applying them.

## 4.1 Homepage

### Primary intent
Understand what EncodeX is and decide whether to explore or download it.

### Candidate primary topic
Free open-source desktop video converter / FFmpeg GUI.

### Candidate title
`EncodeX – Free Video Converter & FFmpeg GUI for Desktop`

### Candidate H1
`A Powerful, Open-Source Desktop Toolkit for Video and Audio`

Alternative if search data supports a more direct category-led heading:
`Free Video Converter and FFmpeg GUI for Windows, macOS and Linux`

### Recommended structure
1. Clear product proposition.
2. Short explanation of desktop/local processing.
3. Primary download CTA.
4. Supported operating systems and current availability.
5. Core tasks: convert, compress, extract audio, trim, etc. — only verified features.
6. Screenshot or short product demonstration.
7. Why EncodeX: FFmpeg, open source, workflow, automation — verified differentiators.
8. AI/MCP capability teaser linking to dedicated page.
9. Use-case links.
10. Trust section: source code, license, release information, privacy.
11. FAQ based on real user questions.
12. Final download CTA.

### Homepage requirements
- Brand is prominent.
- Visitor understands it is desktop software.
- Avoid calling it an online/browser converter unless a real browser product exists.
- Do not overload the hero with every advanced feature.
- One primary CTA, with secondary links for source code and documentation.
- Add meaningful alt text to informative screenshots.
- Keep the first screen fast and visually clear.

## 4.2 Features page

### Search intent
Explore the complete capabilities of EncodeX.

### Recommended outline
- What EncodeX does.
- Video conversion.
- Video compression.
- Audio conversion and extraction.
- Trimming or editing features, if supported.
- Batch operations, if supported.
- Codec and format support.
- GPU acceleration, including hardware/codec limitations.
- Workflow features.
- CLI capabilities.
- MCP and AI integrations.
- Privacy and local processing.
- Supported platforms.
- Links to detailed feature pages.

Add a contents list with anchor links if the page is long.

Use feature-specific headings, but avoid unnatural keyword repetitions.

## 4.3 Use Cases page

### Search intent
Find a tool to solve a particular media task.

For each use case include:
1. User problem.
2. When the task is useful.
3. How EncodeX performs it.
4. Relevant settings and trade-offs.
5. A genuine screenshot or example.
6. Link to the dedicated tool page.
7. Download or try CTA.

Potential use cases, subject to verification:
- Reduce video file size.
- Convert videos for device compatibility.
- Convert multiple files.
- Extract audio from video.
- Prepare video for sharing.
- Automate repeatable media tasks.
- Use a graphical interface instead of manually writing FFmpeg commands.

Avoid duplicating entire tool-page content.

## 4.4 Download page

### Search intent
Download and install EncodeX.

### Candidate title
`Download EncodeX – Free Desktop Video Converter`

### Candidate H1
`Download EncodeX for Windows, macOS and Linux`

### Recommended structure
- Current stable/beta release status.
- Platform cards.
- Exact supported architectures.
- Installer/package type.
- Minimum OS requirements.
- Installation steps.
- First-launch guidance.
- Update instructions.
- Verification/signature/checksum instructions, if available.
- Troubleshooting.
- Microsoft Store option, if currently available and valid.
- GitHub releases option, if official.
- Link to documentation.

### Important
- Clearly label beta, preview, and stable releases.
- Ensure version numbers agree across the site.
- Do not show an unsupported platform as downloadable.
- Do not use stale links.
- Explain platform-specific installation warnings honestly.
- Make download buttons accessible and descriptive.

## 4.5 FFmpeg GUI page

### Search intent
Find a graphical interface for FFmpeg or use FFmpeg without manually composing commands.

### Candidate title
`FFmpeg GUI – A Graphical Interface for Media Processing | EncodeX`

### Candidate H1
`Use FFmpeg Through a Powerful Graphical Interface`

### Recommended outline
- What FFmpeg is.
- Why some users prefer a GUI.
- What EncodeX adds.
- Common workflows.
- Format and codec control.
- Batch/automation features, if supported.
- CLI relationship and limitations.
- Screenshots.
- Comparison with command-line FFmpeg.
- FAQ.
- Download CTA.

Do not imply that EncodeX replaces every FFmpeg capability unless that is true. Explain whether it exposes selected functionality or arbitrary command options.

## 4.6 Video Converter page

### Search intent
Convert video files using desktop software.

### Recommended content
- Supported input/output formats, verified from product.
- Container versus codec explanation.
- Common conversion scenarios.
- Presets and customization.
- Quality and bitrate options, if supported.
- Batch conversion, if supported.
- Hardware acceleration, with caveats.
- Step-by-step conversion guide.
- Screenshots.
- FAQ.
- Links to specific format pages.

## 4.7 Video Compressor page

### Search intent
Reduce video size while balancing quality.

### Recommended content
- What video compression means.
- How file size is affected by codec, bitrate, resolution, frame rate, and duration.
- H.264/H.265/AV1 support only if verified.
- How to compress with EncodeX.
- Quality trade-offs.
- Example settings with transparent assumptions.
- Common scenarios: sharing, storage, upload limits.
- FAQ.
- Link to relevant conversion pages.

Never promise “no quality loss” for lossy re-encoding. Distinguish lossless, visually transparent, and lossy compression.

## 4.8 Audio Converter page

### Recommended content
- Supported audio formats.
- Codec versus container explanation where useful.
- Bitrate/sample-rate/channel settings if supported.
- Batch conversion if supported.
- Step-by-step guide.
- Audio quality trade-offs.
- Screenshots.
- FAQ.

## 4.9 Extract Audio page

### Recommended content
- Extracting an existing audio stream versus re-encoding.
- Supported input containers and output audio formats.
- Preserve original quality when stream-copy is supported.
- How to select audio tracks if supported.
- Step-by-step workflow.
- Common troubleshooting.
- FAQ.

Do not claim that all extraction is lossless; it depends on whether the original stream is copied or re-encoded.

## 4.10 HandBrake Alternative page

### Search intent
Compare EncodeX with HandBrake and decide which is suitable.

### Candidate title
`HandBrake Alternative – Compare Desktop Video Tools | EncodeX`

### Candidate H1
`Looking for a HandBrake Alternative? Explore EncodeX`

### Required content
- Fair explanation of HandBrake.
- What EncodeX is.
- Feature comparison based on current verified releases.
- Strengths of HandBrake.
- Strengths of EncodeX.
- Differences in workflow and interface.
- Platform support.
- Encoding and preset differences.
- CLI and automation differences.
- MCP integration, if shipped.
- When a user should choose HandBrake.
- When a user should evaluate EncodeX.
- Screenshots of both products only where rights and accuracy allow.
- Download CTA.

Do not use misleading claims or imply that EncodeX has feature parity where it does not. Keep the comparison maintained as either product changes.

## 4.11 MCP Server page

### Search intent
Find a media-processing MCP server or connect media operations to an AI client.

### Candidate title
`EncodeX MCP Server – AI-Assisted Media Processing`

### Candidate H1
`Connect Media Processing Workflows to AI Tools with EncodeX MCP`

### Required content
- What MCP is, in plain language.
- What EncodeX's MCP implementation actually exposes.
- Supported clients and versions.
- Installation/setup steps.
- Configuration examples.
- Example tools and actions.
- Permissions and local execution model.
- Security considerations.
- Troubleshooting.
- Compatibility matrix with last-verified dates.
- Links to source code and technical documentation.

Potential dedicated integration guides, only after verifying support:
- EncodeX MCP with Claude Desktop.
- EncodeX MCP with Cursor.
- EncodeX MCP with VS Code.
- EncodeX MCP with Claude Code.
- Other clients supported by the implementation.

Do not create a guide for a client until the integration is tested. Include exact configuration examples from current documentation.

## 4.12 Format conversion landing pages

Potential routes include examples such as:
- MKV to MP4.
- MOV to MP4.
- AVI to MP4.
- FLV to MP4.
- WMV to MP4.
- M4V to MP4.
- WebM to MP4.
- MP4 to MKV.
- MP4 to WebM.
- MP4 to MP3.
- MKV to MP3.

First inventory all actual routes. Do not assume this list is complete or that every route should be indexed.

### Minimum unique value required for each conversion page

1. Explain the source format and target format.
2. Explain why users commonly perform this conversion.
3. Explain whether container remuxing or re-encoding may be required.
4. Explain relevant codec compatibility.
5. Explain whether subtitles, chapters, metadata, and multiple audio tracks are preserved, where applicable.
6. Provide accurate EncodeX steps.
7. Explain quality implications.
8. Include relevant screenshots or diagrams.
9. Link to related conversions and the main converter.
10. Answer format-specific FAQs.

### Thin-page decision framework

For each route choose one:

- **Keep and improve:** distinct intent and enough useful detail.
- **Merge:** same intent as another page; consolidate content and redirect if appropriate.
- **Noindex:** useful for users but not a strong search landing page.
- **Remove:** obsolete or redundant, with a redirect if a replacement exists.

Do not create a page simply because a keyword phrase exists.

## 4.13 Blog index and articles

### Blog index
- Make the page's editorial purpose clear.
- Group articles into meaningful categories.
- Use descriptive article cards.
- Show accurate publication dates.
- Provide pagination or crawlable category navigation where needed.
- Avoid indexing low-value tag/search archives without a reason.

### Article requirements
Each article should have:
- A distinct search intent.
- Clear title and H1.
- Useful introduction that answers the question.
- Original explanation and practical steps.
- Accurate screenshots/examples.
- Relevant links to EncodeX feature pages.
- Sources for external technical claims.
- Author/editor information where appropriate.
- Accurate published and updated dates.
- Article structured data.
- A helpful next step, not an aggressive sales pitch.

### Candidate evergreen article topics

Prioritize after keyword and Search Console research:

1. How to Convert MKV to MP4 Without Unnecessary Quality Loss.
2. How to Compress MP4 Videos While Preserving Visual Quality.
3. H.264 vs H.265 vs AV1: Differences, Compatibility, and File Size.
4. How to Batch Convert Videos with FFmpeg.
5. How to Use FFmpeg Without Writing Commands Manually.
6. How to Extract Audio from a Video File.
7. How to Convert MOV to MP4 on Desktop.
8. How to Choose a Video Bitrate.
9. What Is the Difference Between a Video Codec and Container?
10. How to Automate Media Processing with MCP.
11. FFmpeg GUI Applications: What to Look for.
12. HandBrake vs FFmpeg-Based Desktop Workflows.

Do keyword research first. These are editorial ideas, not claims about search volume.

## 4.14 Documentation

Separate documentation into:

### User-facing, potentially indexable
- Installation.
- Getting started.
- Conversion tutorials.
- Supported formats.
- CLI guide.
- MCP setup.
- Troubleshooting.
- FAQ.

### Developer/contributor documentation
- Architecture.
- Project structure.
- Internal APIs.
- IPC details.
- Build system.
- Contribution guidelines.

Decide indexability based on usefulness, demand, duplication, and whether the page is intended for public discovery. Do not automatically noindex all developer documentation.

---

# 5. Phase 4 — Keyword research and mapping

**Priority:** P1  
**Goal:** Assign one clear primary search intent to each important URL and prevent cannibalization.

## 5.1 Research sources

Use:
- Google Search Console query and page reports.
- Google autocomplete and related searches.
- Google Trends where relevant.
- Keyword research tools available to the user.
- Competitor page analysis.
- Search-result intent inspection.
- Customer/support questions.
- GitHub issues and discussions for technical questions.

Record source, date, locale, and whether metrics are measured or estimated.

## 5.2 Keyword map template

Create a spreadsheet or Markdown table with:

| Keyword/query | Intent | Target URL | Primary/secondary | Locale | Evidence | Current position | Impressions | Priority |
|---|---|---|---|---|---|---|---|---|

Intent labels:
- Informational.
- Commercial investigation.
- Transactional.
- Navigational.

## 5.3 Candidate topic clusters

These are hypotheses to validate, not guaranteed high-volume keywords.

### Core desktop software
- free video converter
- desktop video converter
- open source video converter
- video converter for Windows
- video converter for macOS
- video converter for Linux

### FFmpeg GUI
- FFmpeg GUI
- FFmpeg graphical interface
- FFmpeg frontend
- use FFmpeg without command line
- FFmpeg desktop application

### Compression
- video compressor
- compress MP4
- reduce video file size
- compress video without losing quality
- H.264 vs H.265

### Audio
- audio converter
- extract audio from video
- MP4 to MP3
- MKV to MP3

### Format conversions
- MKV to MP4
- MOV to MP4
- AVI to MP4
- WebM to MP4
- MP4 to MKV

### Comparison
- HandBrake alternative
- HandBrake vs FFmpeg
- FFmpeg GUI alternatives

### AI / developer
- FFmpeg MCP server
- MCP server for video processing
- media processing MCP
- automate FFmpeg with AI
- AI media workflow automation

## 5.4 Cannibalization checks

Look for multiple pages targeting the same intent. Resolve by:
- Differentiating intent and content.
- Consolidating overlapping pages.
- Improving internal-link signals.
- Updating titles and headings.
- Redirecting obsolete duplicates when appropriate.

Do not separate pages solely because the wording of a query differs slightly.

---

# 6. Phase 5 — Internal linking and information architecture

**Priority:** P1

## 6.1 Linking principles

- Link from high-authority/high-traffic pages to important conversion and product pages.
- Use descriptive anchor text naturally.
- Link between related conversion pages where helpful.
- Link tutorials to the relevant tool page.
- Link product pages to installation and download instructions.
- Link MCP guides to the MCP overview and relevant documentation.
- Ensure important pages are reachable through ordinary HTML links.
- Avoid excessive sitewide exact-match anchor text.

## 6.2 Suggested linking paths

Examples:

- Homepage → Video Converter, Video Compressor, FFmpeg GUI, Download, MCP.
- Features → individual feature pages.
- Use Cases → relevant tool pages.
- Video Converter → conversion-specific pages.
- Conversion pages → main Video Converter and related format conversions.
- Blog tutorials → corresponding product feature and download page.
- MCP page → client-specific guides and developer docs.
- Download → installation docs and troubleshooting.

## 6.3 Breadcrumbs

Add visible breadcrumbs on nested pages where they help users understand location. Keep breadcrumb hierarchy consistent with the information architecture and structured data.

---

# 7. Phase 6 — International SEO and localization

**Priority:** P1

The site has been observed with language options including English, Spanish, French, German, Portuguese, Chinese, and Hindi. Verify the currently deployed locale set and URL implementation before making changes.

## 7.1 Hreflang

For each translated page:
- Use the correct language and region codes where appropriate.
- Include reciprocal alternate references.
- Include the page itself in its alternate set.
- Use fully qualified canonical URLs.
- Ensure translated pages are indexable.
- Do not point every locale to its homepage.
- Use `x-default` only when a suitable default-language or language-selector page exists.

## 7.2 Translation quality

- Translate titles and descriptions naturally.
- Localize headings and instructions.
- Keep product names and technical terms consistent.
- Check format names, codec names, and commands.
- Do not use machine translation without review for important pages.
- Avoid mixing languages on a page.
- Ensure the language selector maps to the corresponding page when a translation exists.

## 7.3 Locale-specific keyword research

Do not directly translate English keywords and assume search behavior is identical. Research search intent in each target language and region.

---

# 8. Phase 7 — Images, accessibility, and performance

**Priority:** P1–P2

## 8.1 Image SEO

For each meaningful image:
- Use a descriptive filename.
- Use concise, accurate alt text.
- Add intrinsic width and height.
- Use responsive image sources.
- Prefer AVIF/WebP where supported, with suitable fallback.
- Compress without visible quality loss.
- Lazy-load below-the-fold images.
- Do not lazy-load the main hero/LCP image if that harms loading.
- Use `fetchpriority="high"` only for the true critical image where appropriate.
- Avoid text baked into images when the same content can be HTML text.

Decorative images should use empty alt text.

## 8.2 Product screenshots

Use genuine current EncodeX screenshots:
- Main interface.
- Conversion workflow.
- Compression settings.
- Audio extraction.
- Workflow/automation.
- MCP interaction, if available.

Keep screenshots current with the release. Do not use fabricated UI.

## 8.3 Core Web Vitals

Measure field data first. Optimize:
- LCP: server response, hero image, fonts, critical CSS.
- INP: JavaScript execution, long tasks, event handlers, hydration.
- CLS: reserve image/ad/embed dimensions, avoid layout shifts, stabilize fonts.
- TTFB: hosting/CDN/cache configuration.
- Total page weight and third-party scripts.

Use:
- PageSpeed Insights.
- Lighthouse.
- Chrome DevTools.
- Search Console Core Web Vitals report.

Do not optimize to a Lighthouse score alone. Prioritize real-user performance.

## 8.4 Accessibility

SEO and accessibility often reinforce each other. Check:
- Semantic heading hierarchy.
- Keyboard navigation.
- Visible focus states.
- Form labels.
- Contrast.
- Descriptive link text.
- Alt text.
- Accessible download controls.
- Reduced-motion support.
- Language attributes.
- Screen-reader announcements for interactive UI.

---

# 9. Phase 8 — Trust, authority, and external presence

**Priority:** P1–P2

## 9.1 Trust content

Make it easy to find:
- About EncodeX.
- Maintainer/team information, where appropriate.
- Official source repository.
- License.
- Release history.
- Changelog.
- Security reporting/contact.
- Privacy policy.
- Support channels.
- Platform requirements.

Do not fabricate testimonials, ratings, awards, user counts, or performance benchmarks.

## 9.2 Open-source authority

Where relevant:
- Link to the canonical GitHub repository.
- Link to releases and issue tracker.
- Explain how to report bugs.
- Explain contribution process.
- Keep repository README and website messaging aligned.
- Ensure repository description and topics are accurate.
- Use release notes that clearly identify changes and supported platforms.

## 9.3 External promotion

Potential legitimate channels:
- Relevant developer communities.
- FFmpeg and open-source communities, following their rules.
- Product launch communities.
- Technical tutorials and demos.
- GitHub discussions.
- Relevant forums where the content genuinely answers a question.

Avoid paid or manipulative link schemes, mass directory submissions, spam comments, and irrelevant guest posts.

---

# 10. Phase 9 — Analytics and conversion measurement

**Priority:** P1

SEO is not only rankings. Measure whether organic visitors take useful actions.

## 10.1 Events to consider

Track only with appropriate privacy and consent practices:

- `download_click`
- `github_click`
- `microsoft_store_click`
- `documentation_click`
- `mcp_guide_click`
- `platform_download_select`
- `primary_cta_click`
- `outbound_link_click`

Use event parameters such as:
- page path
- locale
- platform selection
- CTA placement
- release channel

Do not send personal or sensitive data.

## 10.2 Funnel

Measure:

1. Organic landing page.
2. Product/feature engagement.
3. Download CTA interaction.
4. Download destination.
5. Install/activation, only if the application provides a privacy-respecting and consent-compliant measurement method.

Do not assume a download click equals an install.

## 10.3 Reporting

Monthly report:
- Organic clicks and impressions.
- CTR by important query/page.
- Position trends.
- Top landing pages.
- New indexed pages.
- Pages losing impressions/clicks.
- Download and GitHub click conversion rates.
- Core Web Vitals.
- Technical issues.
- Content published and refreshed.

---

# 11. Phase 10 — Editorial roadmap

**Priority:** P1–P2

Build a sustainable editorial calendar rather than publishing large quantities of thin AI-generated content.

## 11.1 Recommended first 90 days

### Month 1: foundation
- Complete crawl and route inventory.
- Fix technical SEO errors.
- Rewrite homepage metadata and hero content.
- Fix version/release inconsistencies.
- Improve Download page.
- Improve Video Converter and Video Compressor pages.
- Create keyword map from Search Console and research.

### Month 2: high-intent content
- Improve FFmpeg GUI page.
- Improve HandBrake Alternative page with fair comparison.
- Improve audio pages.
- Improve highest-value conversion pages.
- Publish 2–4 well-researched tutorials.
- Add contextual internal links.

### Month 3: developer and international growth
- Improve MCP landing page.
- Publish tested MCP integration guides.
- Review hreflang and translations.
- Publish 2–4 additional tutorials.
- Improve screenshots and performance.
- Review Search Console results and revise priorities.

The publication volume is a planning suggestion, not a target to meet at the expense of quality.

## 11.2 Article brief template

For every planned article, produce:

- Working title.
- Primary query.
- Search intent.
- Target audience.
- Target URL.
- Supporting queries.
- Existing pages that may overlap.
- Unique value proposition.
- Outline.
- Required product verification.
- Screenshots needed.
- External sources needed.
- Internal links to add.
- CTA.
- Author/reviewer.
- Publication date.
- Update trigger.

---

# 12. Prioritized implementation backlog

Use this as the initial backlog. Reprioritize after the audit reveals actual issues.

| ID | Task | Priority | Effort | Dependencies | Acceptance criteria |
|---|---|---:|---:|---|---|
| SEO-001 | Crawl all public routes | P0 | M | None | Complete route inventory and status report |
| SEO-002 | Inspect current metadata implementation | P0 | S | SEO-001 | Identify shared and route-level metadata behavior |
| SEO-003 | Audit robots.txt and sitemap | P0 | S | SEO-001 | All intended pages crawlable and sitemap valid |
| SEO-004 | Audit canonical and redirects | P0 | M | SEO-001 | No accidental duplicate canonical/indexing patterns |
| SEO-005 | Resolve release/version inconsistencies | P0 | S | Product release source | All public references match current release status |
| SEO-006 | Fix homepage title, description, H1 | P0 | S | Product verification | Unique, accurate metadata and clear proposition |
| SEO-007 | Fix misleading page wording | P0 | S | Product verification | No false implication of browser-based processing |
| SEO-008 | Create metadata utility/template | P1 | M | SEO-002 | Unique metadata supported across all routes |
| SEO-009 | Improve Download page | P1 | M | Platform verification | Clear platform, package, version, install guidance |
| SEO-010 | Improve Video Converter page | P1 | M | Feature verification | Useful unique content and links |
| SEO-011 | Improve Video Compressor page | P1 | M | Codec verification | Accurate settings, trade-offs, examples |
| SEO-012 | Improve FFmpeg GUI page | P1 | M | Feature verification | Accurate GUI/CLI explanation and examples |
| SEO-013 | Improve HandBrake comparison | P1 | M | Current product comparison | Fair, evidence-based comparison |
| SEO-014 | Improve MCP landing page | P1 | M | MCP verification | Working setup, supported clients, security details |
| SEO-015 | Audit conversion page quality | P1 | M | SEO-001 | Keep/improve/merge/noindex decision per route |
| SEO-016 | Add structured data | P1 | M | Content model | Valid JSON-LD matches visible page content |
| SEO-017 | Add/repair hreflang | P1 | M | Locale inventory | Reciprocal, correct locale alternates |
| SEO-018 | Improve internal links | P1 | M | Page inventory | Important pages linked contextually |
| SEO-019 | Optimize images | P2 | M | Asset inventory | Responsive optimized images and accurate alt text |
| SEO-020 | Measure Core Web Vitals | P1 | M | Live site access | Baseline and prioritized fixes documented |
| SEO-021 | Add conversion event tracking | P1 | M | Analytics decision | Key CTA interactions measurable |
| SEO-022 | Publish evergreen tutorials | P1 | L | Keyword map | Original, verified, useful articles |
| SEO-023 | Review docs indexability | P2 | M | Docs inventory | Indexing policy documented per docs type |
| SEO-024 | Establish monthly SEO report | P2 | S | GSC/analytics access | Repeatable monthly report |

Effort guide: S = small, M = medium, L = large. Adjust after inspecting the codebase.

---

# 13. Quality assurance and release checklist

Before merging or deploying SEO changes:

## Content
- [ ] Product claims verified.
- [ ] Platform support verified.
- [ ] Codec/format claims verified.
- [ ] No unsupported performance claims.
- [ ] No misleading privacy guarantees.
- [ ] No thin or duplicated pages.
- [ ] Titles and descriptions unique.
- [ ] One clear primary H1 per page.
- [ ] Headings describe actual sections.
- [ ] CTAs work and point to official destinations.
- [ ] Screenshots match the current application.

## Technical
- [ ] Production build succeeds.
- [ ] Tests pass.
- [ ] All important routes return 200.
- [ ] Redirects are intentional and tested.
- [ ] Canonicals are correct.
- [ ] Robots directives are correct.
- [ ] Sitemap is valid and current.
- [ ] No broken internal links.
- [ ] No accidental noindex.
- [ ] JSON-LD validates.
- [ ] Hreflang is reciprocal.
- [ ] Social metadata is correct.
- [ ] Mobile layout is usable.
- [ ] No major accessibility regressions.
- [ ] Core Web Vitals have been checked.

## Post-deployment
- [ ] Fetch live robots.txt.
- [ ] Fetch live sitemap.
- [ ] Inspect representative pages with URL Inspection.
- [ ] Submit sitemap in Search Console if needed.
- [ ] Validate rich results where applicable.
- [ ] Check redirects and canonical URLs on production.
- [ ] Monitor indexing and crawl errors.
- [ ] Record deployment date and changes.

---

# 14. What not to do

Avoid these common SEO mistakes:

1. Do not create hundreds of format pages with identical text.
2. Do not repeat the same keyword unnaturally in every heading.
3. Do not use “online converter” if the product is desktop-only.
4. Do not claim lossless conversion when re-encoding is lossy.
5. Do not claim universal GPU support.
6. Do not claim all codecs or formats are supported without testing.
7. Do not claim every AI client is supported without testing.
8. Do not publish fake reviews or aggregate ratings.
9. Do not add structured data for content that users cannot see.
10. Do not use a generic homepage canonical on every route.
11. Do not noindex pages just because they are technical.
12. Do not index every tag, search, or parameter URL automatically.
13. Do not change URLs without a redirect plan.
14. Do not replace useful human documentation with generic AI text.
15. Do not treat a high Lighthouse score as proof of strong SEO.
16. Do not expect metadata changes to guarantee rankings.
17. Do not buy backlinks or participate in link schemes.
18. Do not publish unverified compatibility or security statements.

---

# 15. Final execution sequence for an AI coding agent

Work through the following sequence and stop for review at the end of each major phase.

### Step A — Discovery
1. Inspect repository and deployment.
2. Identify all routes and locales.
3. Crawl production website.
4. Read current page content.
5. Generate route inventory.
6. Identify existing SEO infrastructure.
7. Report missing access or evidence.

**Output:** `seo-audit/01-site-inventory.md`

### Step B — Technical audit
1. Check titles/descriptions.
2. Check canonical and robots.
3. Check sitemap.
4. Check redirects.
5. Check structured data.
6. Check hreflang.
7. Check rendering and crawlability.
8. Check links and images.
9. Check performance.

**Output:** `seo-audit/02-technical-audit.md`

### Step C — Strategy
1. Group pages by intent.
2. Research keywords.
3. Map keywords to URLs.
4. Identify cannibalization.
5. Decide which conversion pages should remain indexable.
6. Define internal linking.

**Output:** `seo-audit/03-keyword-and-page-map.md`

### Step D — Content specifications
1. Write page-by-page title recommendations.
2. Write page-by-page descriptions.
3. Define H1 and heading outlines.
4. Define required unique content.
5. Identify product claims requiring verification.
6. Create article briefs.

**Output:** `seo-audit/04-content-plan.md`

### Step E — Implementation
1. Implement shared metadata handling.
2. Fix technical SEO issues.
3. Improve homepage and highest-priority pages.
4. Improve conversion pages.
5. Improve MCP and comparison pages.
6. Add structured data.
7. Improve internal linking.
8. Improve images and performance.
9. Update localization metadata.

**Output:** code changes and `seo-audit/05-implementation-log.md`

### Step F — Validation
1. Run build and tests.
2. Crawl local build or preview.
3. Check all metadata.
4. Validate sitemap and robots.
5. Validate structured data.
6. Validate hreflang.
7. Test redirects.
8. Compare performance.
9. Review content claims.
10. Prepare deployment checklist.

**Output:** `seo-audit/06-validation-report.md`

### Step G — Monitor
1. Record deployment date.
2. Monitor Search Console.
3. Compare clicks, impressions, CTR, and positions.
4. Monitor indexing and crawl errors.
5. Review download CTA performance.
6. Refresh pages based on evidence.

**Output:** monthly SEO report.

---

# 16. First prompt to give another AI tool

Copy the prompt below when starting work in an AI coding agent with the EncodeX repository connected:

> You are the technical SEO lead and implementation engineer for EncodeX, the desktop media-processing application at https://encodex.in/.
>
> Read the complete `ENCODEX_SEO_IMPROVEMENT_PLAN.md` before making changes. Start with Phase 1 only. Inspect the repository and crawl the live website. Build a complete inventory of every public route, including localized pages, conversion pages, blog posts, and documentation. Inspect actual production HTML, metadata, canonical tags, robots directives, sitemap, structured data, hreflang, internal links, images, and rendering behavior.
>
> Do not modify files yet. Do not assume that the plan's example URLs or product features are current. Verify all claims against the codebase and current product documentation. Do not invent traffic, keyword volume, rankings, or performance metrics.
>
> Create `seo-audit/01-site-inventory.md` and report:
> 1. All discovered routes and their page types.
> 2. Current title, meta description, H1, canonical, robots/indexability, locale, and status for each route.
> 3. Missing, duplicate, or incorrect metadata.
> 4. Broken links, orphan pages, and duplicate URL variants.
> 5. Sitemap, robots.txt, hreflang, and structured-data findings.
> 6. Any access limitations or items that could not be verified.
> 7. The ten highest-impact issues, ranked by severity and evidence.
>
> Preserve the existing design and architecture. Do not deploy. Stop after Phase 1 and present the findings for review before proceeding.

---

# 17. Success criteria

The project should be considered successful when:

- Every important page has a distinct, accurate search purpose.
- Search engines can crawl and index the intended pages.
- Duplicate and thin pages are resolved intentionally.
- Metadata is unique, accurate, and maintainable.
- Structured data matches visible content.
- Localized pages are correctly connected.
- Important pages have strong contextual internal links.
- Product screenshots and technical explanations are accurate.
- The website clearly communicates desktop/local processing and verified differentiators.
- Organic search visibility and qualified visits improve over time.
- Visitors arriving from search can confidently choose the right feature and reach the correct download or documentation page.

**Final principle:** Optimize EncodeX for the right visitors, not merely more indexed URLs. The best SEO outcome is qualified users discovering a product whose actual capabilities match the promise made in the search result.
