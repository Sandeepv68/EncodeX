# SEO Audit — Phase 3: Keyword / Intent Map (decisions applied)

**Date:** 2026-12-31  
**Basis:** source page inventory + live metadata sample + EN route structure.  
**Not available:** GSC queries/clicks/impressions, keyword volumes, ranking data, analytics conversions. All keyword targets below are **intent hypotheses** (not volume/ranking claims).

## 1) Primary page map (EN canonical URLs)

| URL | Page type | Primary intent | Primary keyword theme (hypothesis) | Secondary themes | Notes / cannibalization |
|---|---|---|---|---|---|
| `/` | home | Mixed (brand + category) | free ffmpeg gui / free video converter desktop | open source, windows mac linux, local, no command line | Overlaps with /video-converter/ and /ffmpeg-gui/; keep home broad, route specific intents to dedicated pages. |
| `/download/` | landing/product | Transactional | download encodex | windows/mac/linux download, microsoft store, checksums | High-intent; keep indexable; add clear platform/version trust. |
| `/video-converter/` | landing/product | Commercial/Transactional | video converter desktop | convert mp4 mkv mov avi webm, offline, batch | Should own generic "video converter" intent; differentiate from home. |
| `/video-compressor/` | landing/product | Commercial/Transactional | video compressor / reduce video file size | compress mp4, shrink video, quality tradeoff | Keep distinct from conversion; add real compression guidance. |
| `/audio-converter/` | landing/product | Commercial/Transactional | audio converter desktop | mp3 flac wav m4a aac ogg | Distinct from extract-audio flow. |
| `/extract-audio-from-video/` | landing/product | Transactional/How-to | extract audio from video | video to mp3/m4a/wav, save audio track | Overlaps with /extract/mp3-from-video/ and /convert/mp4-to-mp3/; this page should target broad intent. |
| `/ffmpeg-gui/` | landing/product | Commercial investigation | ffmpeg gui | ffmpeg frontend desktop, no command line | Core differentiator page; avoid duplicating home copy. |
| `/handbrake-alternative/` | comparison | Commercial investigation | handbrake alternative | handbrake vs encodex, ffmpeg gui alternative | Must stay fair/verifiable. Overlaps with blog comparison post. |
| `/mcp/` | landing/product | Commercial investigation / developer | ffmpeg mcp server / media mcp server | ai media automation, claude/cursor/vscode mcp | Strong niche differentiator; keep technical accuracy. |
| `/use-cases/` | hub | Informational/commercial | video conversion use cases | compress/share/convert/extract workflows | Hub page; avoid thin links-only content. |
| `/features/` | hub | Commercial investigation | encodex features | formats, batch, trim, workflow, mcp, cli | Support page; not primary keyword landing. |
| `/cli/` | landing/product | Developer/informational | encodex cli / ffmpeg cli wrapper | batch cli, automation | Overlaps with /docs/cli/; landing = marketing/use-case, docs = reference. |
| `/blog/` | blog-index | Informational hub | encodex blog/guides | tutorials, releases | Index only; avoid tag spam. |
| `/privacy/` | utility | Navigational/trust | encodex privacy policy | offline/local processing privacy | Keep indexable. |
| `/security/` | utility | Navigational/trust | encodex security | vulnerability reporting, checksums | Keep indexable; link .well-known/security.txt. |
| `/contributing/` | utility | Navigational/community | contribute to encodex | open source contribution | Indexable ok. |

## 2) Conversion landing pages (format intent)

| URL | Primary intent | Keep/merge/noindex (initial) | Rationale |
|---|---|---|---|
| `/convert/mkv-to-mp4/` | MKV to MP4 converter | Keep + improve | High common intent; page has FAQ/HowTo/schema pattern. |
| `/convert/mov-to-mp4/` | MOV to MP4 converter | Keep + improve | Common Apple/phone compatibility intent. |
| `/convert/avi-to-mp4/` | AVI to MP4 converter | Keep + improve | Legacy format conversion intent. |
| `/convert/webm-to-mp4/` | WebM to MP4 converter | Keep + improve | Web video compatibility intent. |
| `/convert/mp4-to-mp3/` | MP4 to MP3 converter | Keep but differentiate | Overlaps with extract-audio pages; target "convert file to mp3" intent. |
| `/convert/mkv-to-mp3/` | MKV to MP3 converter | Keep + improve | Audio extraction from MKV-specific intent. |
| `/convert/mov-to-mp3/` | MOV to MP3 converter | Keep + improve | Audio extraction from MOV-specific intent. |
| `/convert/mp4-to-mkv/` | MP4 to MKV converter | Review | Useful but lower intent; ensure unique value (subs/tracks/containers). |
| `/convert/mp4-to-webm/` | MP4 to WebM converter | Review | Niche/web publishing intent; keep only if unique guidance. |
| `/convert/mkv-to-webm/` | MKV to WebM converter | Review | Niche; may be thin/overlapping. |
| `/convert/mov-to-mkv/` | MOV to MKV converter | Review | Niche; needs unique reason. |
| `/convert/webm-to-mkv/` | WebM to MKV converter | Review | Niche; needs unique reason. |
| `/convert/avi-to-mkv/` | AVI to MKV converter | Review | Niche; needs unique reason. |
| `/convert/flv-to-mkv/` | FLV to MKV converter | Review | Legacy+niche; consider merge/noindex if thin. |
| `/convert/wmv-to-mkv/` | WMV to MKV converter | Review | Legacy+niche. |
| `/convert/flv-to-mp4/` | FLV to MP4 converter | Keep + improve | Legacy but clear compatibility intent. |
| `/convert/wmv-to-mp4/` | WMV to MP4 converter | Keep + improve | Legacy Windows format intent. |
| `/convert/m4v-to-mp4/` | M4V to MP4 converter | Review | Very similar container case; must explain real difference/DRM caveat. |

## 3) Supporting pages

| URL | Primary intent | Decision |
|---|---|---|
| `/compress/mp4/` | compress mp4 | Keep; differentiate from /video-compressor/ with MP4-specific steps/examples |
| `/compress/mkv/` | compress mkv | Review; similar to mp4 compress page |
| `/extract/mp3-from-video/` | extract mp3 from video | Keep; differentiate from broad extract-audio page |
| `/extract/wav-from-video/` | extract wav from video | Keep if real WAV use-case content exists |
| `/codecs/h264/` | h264 converter/settings | Keep; informational + product workflow |
| `/codecs/h265/` | h265/hevc converter | Keep; compatibility/performance tradeoff intent |
| `/codecs/av1/` | av1 converter | Keep; emerging intent |
| `/codecs/vp9/` | vp9 converter | Review; niche |
| `/codecs/prores/` | prores converter | Review; pro workflow niche but useful |
| `/platforms/windows/` | video converter for windows / ffmpeg gui windows | Review overlap with /ffmpeg-gui/windows/ and /download/ |
| `/platforms/mac/` | video converter for mac | Review overlap |
| `/platforms/linux/` | video converter for linux | Review overlap |
| `/ffmpeg-gui/windows/` | ffmpeg gui windows | Keep; strong platform+tool intent |
| `/ffmpeg-gui/macos/` | ffmpeg gui mac | Keep |
| `/ffmpeg-gui/linux/` | ffmpeg gui linux | Keep |
| `/learn/what-is-ffmpeg/` | what is ffmpeg | Keep informational; link to ffmpeg-gui/download |
| `/learn/what-format-to-use/` | best video format to use | Keep informational; avoid generic AI filler |
| `/docs/cli/` | encodex cli reference | Keep indexable (EN) but differentiate from /cli/ landing |
| `/docs/* other` | technical reference | EN indexable now; locale docs excluded from sitemap but live 200 — resolve policy |

## 4) Cannibalization clusters (action needed)

### Video conversion (core)
- `/`
- `/video-converter/`
- `/ffmpeg-gui/`
- `/download/`
- `/features/`

### Audio extraction
- `/extract-audio-from-video/`
- `/extract/mp3-from-video/`
- `/convert/mp4-to-mp3/`
- `/audio-converter/`

### Compression
- `/video-compressor/`
- `/compress/mp4/`
- `/compress/mkv/`

### MKV to MP4 intent
- `/convert/mkv-to-mp4/`
- `/blog/posts/how-to-convert-mkv-to-mp4/`

### Platform-specific FFmpeg GUI
- `/ffmpeg-gui/windows/`
- `/ffmpeg-gui/macos/`
- `/ffmpeg-gui/linux/`
- `/platforms/windows/`
- `/platforms/mac/`
- `/platforms/linux/`

### CLI
- `/cli/`
- `/docs/cli/`

### MCP/AI
- `/mcp/`
- `/blog/posts/how-to-use-claude-with-mcp/`
- `/blog/posts/cursor-and-vscode-mcp-workflows/`
- `/blog/posts/mcp-batch-automation-guide/`
- `/blog/posts/mcp-privacy-security/`

### HandBrake comparison
- `/handbrake-alternative/`
- `/blog/posts/handbrake-alternative-guide/`

**Rule:** one primary intent per URL. If two URLs serve same intent, either differentiate (scope/audience) or consolidate with 301 + internal link updates.

## 5) Priority mapping (next 2 weeks, no GSC)

| Priority | URL | Action |
|---|---|---|
| P0 | `/` | Tighten title/H1/description around "free FFmpeg GUI/video converter desktop" + verified differentiators |
| P0 | `/download/` | Own transactional download intent; add schema, clearer platform/version CTAs, keep release freshness |
| P0 | `/video-converter/` | Primary "video converter" landing; remove double brand; distinct from home |
| P0 | `/ffmpeg-gui/` | Primary "ffmpeg gui" landing; strong screenshots/how-it-works/limits |
| P0 | `/mcp/` | Primary "ffmpeg/media MCP server" landing; verified clients/config/security |
| P1 | `/video-compressor/` | Compression-specific guidance + honest quality claims |
| P1 | `/extract-audio-from-video/` | Broad extract intent; link to mp3-from-video and mp4-to-mp3 |
| P1 | `/handbrake-alternative/` | Fair comparison table, verified only |
| P1 | `/convert/mkv-to-mp4/` | Top format page template; unique content blocks |
| P1 | `/blog/posts/how-to-convert-mkv-to-mp4/` | Differentiate as tutorial (step-by-step) vs landing page (conversion intent) |
| P2 | `Platform/codec/compress/extract variants` | Keep where unique; noindex/merge thin duplicates after content review |

## 6) Decisions applied (Batch E/F implementation)
The map above was used as the source of truth for the metadata and linking work; these are the decisions that were implemented:

| Overlap | Decision taken | Result |
|---|---|---|
| `/platforms/windows/` vs `/ffmpeg-gui/windows/` vs `/download/` | Platform page = app + install; FFmpeg page = what the frontend is; download page = the download | Titles/descriptions rewritten, anchors clarified (`Get the Windows installer`, `How the FFmpeg frontend works on Windows`), pages now link each other |
| `/cli/` vs `/docs/cli/` | Landing = what the CLI is; reference = full syntax | `/cli/` links the reference, `/docs/cli/` links back to `/cli/`, `/download/` and `/docs/features-reference/` |
| `/features/` vs `/use-cases/` | Features = tool tour; use cases = real workflows | H1 of `/use-cases/` changed to "EncodeX Use Cases: Real Media Workflows" (it duplicated the features H1) |
| `/video-converter/` vs `/convert/*` | Hub owns the generic intent, format pages own the specific one | 15 video conversion pages now link the hub; every hub renders a "Related tools" block; both directions exist in all 7 locales |
| `/audio-converter/` vs `/extract-audio-from-video/` vs `/convert/mp4-to-mp3/` | Audio files vs audio from video vs format pair | Already differentiated by title/H1; the audio pages keep their cross-links |
| `/handbrake-alternative/` vs the blog comparison post | Landing = comparison; post = tutorial | Left as is: both keep their own angle and link each other |
| `/video-compressor/` vs `/compress/mp4/`, `/compress/mkv/` | Hub = compression guidance; format pages = container specifics | Compression pages now carry the generated technical notes and link the hub |
| 18 conversion pages (templated skeleton) | Every page needs information specific to its container | Generated "Technical notes" block (container codecs, built-in profile count, quality caveat) in 7 languages |

## 7) Measurement needed to validate this map
- GSC query/page export (last 3 months + YoY) for actual impressions/clicks/positions.
- Current top landing pages and queries by locale.
- Conversion events by landing page (download/GitHub/Microsoft Store clicks).
- SERP inspection for top 10 target queries (US + key locales) to confirm intent type.
