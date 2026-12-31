---
title: "Features — Convert, Extract, Trim & More"
description: "Convert video and audio, extract MP3, trim clips, compress images, batch process files, use hardware acceleration, and drive jobs via a built-in MCP server."
---

# What Can EncodeX Do?

EncodeX is a free app for your computer that fixes common file problems in a few clicks:

- **Change a video's format** so it plays on any device
- **Pull the audio out of a video** and save it as an MP3
- **Trim a video** to keep only the parts you want
- **Make photos smaller** so they're easy to email or upload

It works on Windows, Mac, and Linux, it's completely free, and its interface is available in 56 locales.

## New in 1.0.0-beta.13

- **Visual workflows** — the Automations feature is now a pipeline editor: drop nodes on a canvas, wire them together, and run the whole graph as one job with per-node progress. Remux, Demux, Cut, Transcode and Extract Audio are all available as nodes.
- **One analytics backend** — the Sentry and Aptabase integrations are gone. Error reports, feature flags, AI observability and application logs now all run through PostHog, and the Logs page gained full-text search, an audit panel and an OpenTelemetry export.
- **A friendlier dashboard** — credit-card *getting started* bubbles walk new users through the core tools, and a rotating welcome greeting greets you in one of five random locales before settling on your own language.
- **Small polish** — the in-app shortcuts dialog (`Ctrl+/`) now shows an icon for each section.

## New in 1.0.0-beta.12

- **One output folder for everything** — choose where EncodeX saves converted videos, extracted audio, compressed images, remuxed files, and batch results in Settings → General. Defaults are `Videos\EncodeX` on Windows and Linux, or `Movies/EncodeX` on macOS.
- **No extra setup** — EncodeX suggests the path and creates the folder when you save the setting or run a job. You can still choose a different location for any job.

## New in 1.0.0-beta.10

- **Updater fix** — the update cache directory is now created before downloading, so updates no longer fail with `ENOENT` on Windows.

## New in 1.0.0-beta.9

- **PostHog rollout** — privacy-aware product events, pageviews, exception capture and logs now run through the consent-gated analytics pipeline.
- **Production-only analytics portal** — dashboards, insights, cohorts, replays, survey targeting and log alerts are filtered to production and exclude test accounts.

## New in 1.0.0-beta.8

- **Updater fix** — an available update is now forwarded to the renderer, so **Check for Updates** no longer gets stuck on "Checking for updates".

## New in 1.0.0-beta.7

- **Dialog polish** — the modal close button now sits at the trailing edge of the header, and header/footer dividers use a lighter, theme-aware color.

## New in 1.0.0-beta.6

- **A smarter Copilot** — a cleaner chat layout, saved conversations, local Ollama support, and AI actions like transcribe, summarize, chapters and translate.
- **MCP Apps everywhere** — interactive MCP views now render inside EncodeX and compatible AI hosts, with live job dashboards in the Copilot.
- **More lossless workflows** — dedicated Remux and Demux pages, video filter presets, and a separate mux queue.
- **Better background work** — desktop notifications, a detachable Logs window, and clearer job details.
- **Safer and easier to find** — stronger CI security gates plus refreshed documentation and cleaner search-friendly URLs.

## Change Video & Audio Formats

<ThemeImage light="/images/convert.webp" dark="/images/convert_dark.webp" alt="Media Conversion" />

**The problem:** someone sends you a video, but your phone, TV, or editing app won't open it.

**The fix:** drop the file into EncodeX, pick what you want to play it on (or just pick MP4 — the safe choice), and click Convert. That's it.

You can convert between virtually every video and audio format you'll ever run into — MP4, MKV, AVI, MOV, WebM, MP3, WAV, FLAC, and dozens more. If you're not sure what to pick, the default settings are a great place to start.

## Pick a Profile and Go

Don't want to fiddle with settings? EncodeX comes with 115 ready-made conversion profiles — each one a preset for a specific use case. Want to export a video for YouTube at 1080p? There's a profile for that. Need an Instagram Reel in the right format? That's one click away. Rendering ProRes for a video editor? Covered.

Profiles are organized into 8 categories: Web & Social (YouTube, Instagram, TikTok, Facebook, X), Devices (iPhone, iPad, Apple TV, Android, gaming consoles), Video, Professional (ProRes, DNxHR, CineForm, and more), Streaming (HLS, DASH), Audio, Images, and Advanced. Pick one, and all the right settings fill in automatically — codec, bitrate, quality, resolution, and more. You can still tweak anything after applying a profile.

If you find yourself using the same custom settings over and over, save them as your own profile. You can create, edit, and delete custom profiles, and EncodeX remembers your 5 most recently used ones for quick access.

## Save Just the Audio From a Video

<ThemeImage light="/images/extract_audio.webp" dark="/images/extract_audio_dark.webp" alt="Audio Extraction" />

Found a lecture, podcast, interview, or concert video and only want the sound? Drop the video in, choose MP3 (or another audio type), and you'll get a music file you can listen to anywhere — even with the screen off.

If a video has several audio tracks (like different languages), you can pick which one to keep. Pick an input and a `MediaPlayer` preview opens beside the form, so you can scrub through the clip while you pick the track.

## Trim Videos

<ThemeImage light="/images/cut_video.webp" dark="/images/cut_video_dark.webp" alt="Video Cutting" />

Cut out the boring parts. EncodeX shows you the video with a timeline underneath — drag the handles to mark where the good part starts and ends, watch a preview to double-check, then save.

You can zoom into the timeline to be precise down to a fraction of a second, and you'll see a picture-in-picture strip of thumbnails plus sound waves to help you find the exact moment you're looking for.

## Make Photos Smaller

<ThemeImage light="/images/image_compress.webp" dark="/images/image_compress_dark.webp" alt="Image Compression" />

Big photos are great until you have to send one. EncodeX shrinks photos so they take up less space and upload faster — with a live preview so you can see exactly how the smaller version will look before saving.

Works with all the common photo types: JPG, PNG, WebP, GIF, BMP, TIFF, and more. You can also see hidden info stored inside photos (like the camera settings and date taken).

## Rotate Videos and Fix Sideways Clips

<ThemeImage light="/images/convert.webp" dark="/images/convert_dark.webp" alt="Rotation and Mirror" />

Shot a video with your phone held the wrong way? EncodeX rotates any video or photo 90°, 180°, or 270° clockwise and mirrors it horizontally or vertically — sideways clips, flipped selfies, and portrait video you want in landscape are fixed in a click.

In stream-copy mode, for MP4, MOV, or MKV files, the rotation is saved as lossless metadata with no re-encoding. In every other case (other formats, mirroring, or a normal conversion), the frames are re-encoded. Rotation also works in the batch queue.

## Video Filters

Beyond rotation, EncodeX includes 8 video filter presets: crop, frame rate, deinterlace, denoise, sharpen, color, grayscale, and blur. You can also write a custom filter chain for more control.

## Convert Many Files at Once

<ThemeImage light="/images/batch_process.webp" dark="/images/batch_process_dark.webp" alt="Batch Queue" />

Have 50 videos to convert? Don't do them one by one. Drag them all into the queue, and EncodeX works through them automatically — showing progress for each file as it goes.

- Add files while it's running
- Pause, resume, or cancel anytime
- Reorder the list by dragging
- Get notified when everything's done — or have the computer shut down, sleep, or hibernate when the queue finishes

## Remux and Demux

Need a different container, not a different encoding? **Remux** copies the existing streams into a new container (for example MP4 to MKV), and can add subtitles, extra audio tracks, cover art, or chapters. **Demux** goes the other way: it pulls individual video, audio, or subtitle streams out of a file, with optional conversion for each one.

Set up a remux or demux and **Add to Queue** instead of starting it right away. Your job waits in the **Mux Queue** tab next to the batch queue, where you can see the progress of every remux and demux at once, reorder them, and start them together when you're ready. The Remux and Demux pages always show you what's already queued, so you can queue a second variant of the same file without losing the first one.

Both pages open a side-by-side `MediaPlayer` preview once you select an input — drag and resize it, collapse it, or reset the header layout to get out of the way.

<ThemeImage light="/images/remux.webp" dark="/images/remux_dark.webp" alt="Remux page" />

<ThemeImage light="/images/demux.webp" dark="/images/demux_dark.webp" alt="Demux page" />

<ThemeImage light="/images/batch_queue_mux.webp" dark="/images/batch_queue_mux_dark.webp" alt="Mux Queue with queued remux and demux jobs" />

## Build Pipelines Visually

Some jobs are more than one step: extract the audio, cut a highlight, then re-encode it for the web. The **Workflows** page lets you build that as a graph — drag an input node, the operations you need, and an output node onto the canvas, connect them, and configure each step with the same controls you know from the standalone pages.

- **Eight node types** — input, transcode, extract audio, cut, remux, demux, compress image, output
- **Per-step settings** — each node exposes the options of its own page, including conversion profiles for transcoding and a stream picker for remux and demux
- **A live run console** — validation issues, per-node progress, run history, and cancel or re-run at any time
- **Saved definitions** — keep your pipelines in a library you can duplicate, delete, import and export as portable JSON

## Ask Copilot

The built-in **Copilot** page takes a plain-language request and turns it into EncodeX jobs. It can queue conversions, remux, demux, extract audio, compress images, and cut videos, and it can analyze, summarize, or translate media. It works offline by default with a built-in rules router. You can optionally connect OpenAI, Anthropic, Gemini, or a local model.

<ThemeImage light="/images/copilot.webp" dark="/images/copilot_dark.webp" alt="Copilot chat page" />

<ThemeImage light="/images/copilot_progress.webp" dark="/images/copilot_progress_dark.webp" alt="Copilot job progress" />

## Let an AI Assistant Drive

EncodeX includes a built-in **MCP server** — the open [Model Context Protocol](https://modelcontextprotocol.io) standard that lets AI assistants use your apps. Connect Claude Desktop, Claude Code, Cursor, VS Code, or any MCP-compatible client, then just ask in plain language: convert a file, extract audio, compress a folder of photos, or check on a batch job.

There are two ways to connect:

- **Standalone stdio server** — run `encodex --mcp` (or `node dist/mcp/index.js`). Ideal for desktop AI apps that launch a server on demand.
- **Embedded localhost server** — turn it on in **Settings → MCP Server** while the GUI is running, then point clients at `http://127.0.0.1:8765/mcp`. This mode adds live queue, preview, timeline, system, and update tools on top of the same core.

The standalone server exposes **36 tools**; the embedded server exposes **42** (the same 36 plus 6 GUI tools). Both also provide **3 resources** (profiles, capabilities, codecs) and **4 prompt templates** (convert video, extract audio, compress image, batch convert). Conversions run asynchronously, so an assistant can start a long job and check back on it later.

### Private and safe by design

- The embedded server binds to `127.0.0.1` only — it is never reachable from other computers.
- Cross-origin requests are rejected unless they come from the local app.
- An optional access token can require every request to be authenticated.
- Your media is never uploaded anywhere; everything still runs on your own machine.

[Read the MCP server documentation →](/docs/cli#mcp-server-mode)

## Peek Inside Any Media File

<ThemeImage light="/images/media_info.webp" dark="/images/media_info_dark.webp" alt="Media Information" />

Curious about a file? EncodeX can tell you everything about it in plain terms — how long it is, its resolution (like 1080p), file size, frame rate, audio channels, and more. Handy when a file won't play and you want to know why.

## Speed That Feels Effortless

On computers with a supported GPU, EncodeX detects the hardware encoders available (NVIDIA NVENC, Intel Quick Sync, AMD AMF, Linux VAAPI, or Apple VideoToolbox) and uses them for video. You don't have to configure anything. Hardware encoding applies to video only; audio-only conversions run in software.

## It Fits Your Style

- **Light or dark look** — follows your system, or switch manually
- **56 locales** — including Spanish, French, German, Hindi, Chinese, Japanese, Arabic, and Hebrew (with proper right-to-left layout)
- **Keyboard shortcuts** — for those who prefer not to touch the mouse, with a per-section cheat sheet at `Ctrl+/`
- **Keeps you up to date** — EncodeX checks GitHub Releases and tells you when a new version is ready. You choose to download and install it, or install on the next restart. Updates are not installed automatically.

## Logs and Settings

Every job is recorded in the **Logs** window, which you can detach into its own window to keep an eye on background work. Filter by level (DEBUG/INFO/WARN/ERROR), search the text, and download what you're looking at as a `.txt` file — the entries are kept in memory only, never written to disk unless you export them. The page also shows the most recent audit trail next to the log stream. **Settings** covers general behavior, AI providers, and advanced options — including hardware acceleration, updates, and the embedded MCP server.

<ThemeImage light="/images/logs.webp" dark="/images/logs_dark.webp" alt="Logs window" />

<ThemeImage light="/images/settings_general.webp" dark="/images/settings_general_dark.webp" alt="General settings" />

<ThemeImage light="/images/settings_ai_provider.webp" dark="/images/settings_ai_provider_dark.webp" alt="AI provider settings" />

<ThemeImage light="/images/settings_ai.webp" dark="/images/settings_ai_dark.webp" alt="AI settings" />

<ThemeImage light="/images/settings_advanced.webp" dark="/images/settings_advanced_dark.webp" alt="Advanced settings" />

## Private by Design

Everything runs on your own computer, and your files never leave it. There are no accounts and no uploads. Error reporting and usage analytics are on by default, use anonymous categorical events, and can be turned off in Settings.

PostHog is the only backend behind them — the old Sentry and Aptabase integrations were removed. 138 product events across 15 groups are tracked, and they never contain media content, file names, paths, or sizes.

## For the Curious: Under the Hood

EncodeX is powered by [FFmpeg](https://ffmpeg.org) — the same battle-tested engine behind many well-known media apps — wrapped in a friendly interface. If you enjoy technical details, there's plenty more to explore:

- Hardware-accelerated encoding via NVIDIA NVENC, Intel QSV, AMD AMF, VAAPI, Apple VideoToolbox, and Media Foundation
- A command-line interface for automation and scripting
- Lossless stream copy for remuxing without quality loss

Developers can dig into the [technical docs](/docs/architecture) or the source code on [GitHub](https://github.com/Sandeepv68/EncodeX).

## Get Started

- [Download EncodeX for free](/download) — available for Windows, Mac, and Linux
- [Read the blog](/blog/) — release notes, tips, and guides
- [Contribute to the project](/contributing) — report bugs, suggest features, or submit code

## Explore the Tools

- [Video converter](/video-converter) — convert between formats
- [Video compressor](/video-compressor) — shrink file size with quality control
- [Extract audio from video](/extract-audio-from-video) — pull out MP3, M4A, FLAC or WAV
- [Audio converter](/audio-converter) — convert audio files between formats
- [EncodeX CLI](/cli) — automate conversions from the terminal

<RelatedConversions slug="features" />
