---
title: "CLI Usage — EncodeX Command-Line Interface"
description: "EncodeX CLI reference: subcommands, options, batch processing, format conversion, and automation scripting via the command line."
---

<!-- drift:cli-subcommands=8 -->

# CLI Usage

Build first, then invoke the compiled CLI via the `encodex` command (the `bin/encodex.js` launcher wraps the Electron binary). CLI mode activates explicitly with `--cli`, `-h`/`--help`, or any subcommand/alias name, or automatically when at least two non-flag positional arguments (input + output) are given:

```bash
# Convert a file (subcommand form)
encodex convert input.mp4 output.avi --video-codec libx265 --audio-codec aac

# Convert a file (legacy flat form — still works)
encodex input.mp4 output.avi --video-codec libx265 --audio-codec aac

# Show media info as a human table
encodex info input.mp4

# Show media info as JSON
encodex info input.mp4 --json

# List transcoder capabilities
encodex capabilities
encodex capabilities --json

# Lossless copy to different container
encodex convert input.mkv output.mp4 --copy

# Cut a segment
encodex convert input.mp4 output.mp4 --start-time 00:01:00 --end-time 00:02:30

# Compress an image
encodex compress photo.png -f jpg -q 30

# Extract audio (mp3 by default)
encodex extract-audio input.mp4

# Batch-convert several files / globs
encodex batch 'videos/**/*.mov' --concurrency 2 --output-dir converted

# Use a specific transcoder core
encodex convert input.mp4 output.mp4 --transcoder FFTOOL
```

Once CLI mode is active, legacy flat usage (`encodex in.mp4 out.mp4`, `encodex --info in.mp4`) is shimmed into the matching subcommand. `encodex --info in.mp4` on its own has one positional argument and opens the GUI unless `--cli` is also passed.

To make `encodex` available globally, run `npm link` from the project root (or `npm install -g .`). The raw `npx electron . --cli ...` form still works as an alternative.

## Subcommands

| Subcommand         | Description                                                       |
| ------------------ | ----------------------------------------------------------------- |
| `convert`          | Convert media (default when no subcommand matches). Alias: `c`    |
| `info`             | Show media info (human table, or `--json` for machine output)     |
| `capabilities`     | List available transcoder capabilities (table or `--json`)        |
| `compress`         | Compress an image                                                 |
| `extract-audio`    | Extract the audio stream (default codec `libmp3lame`). Alias: `audio` |
| `batch`            | Convert multiple inputs (files, globs, or directories) with a queue |
| `remux`            | Stream-copy a file into another container without re-encoding. Alias: `rmx` |
| `demux`            | Extract each stream of a file into a separate file. Alias: `split` |

## Global Options

Global options can be placed before or after the subcommand name.

| Option                      | Description                                                    |
| --------------------------- | -------------------------------------------------------------- |
| `--transcoder <type>`       | Transcoder core: `FFMPEG`, `FFTOOL`, `BMF` (default: `FFMPEG`) |
| `--theme <id>`              | Logo color theme: `light`, `ocean`, `sunset`, `forest`, `lavender`, `rose`, `slate`, `dark` (default: `light`) |
| `--verbose`                 | Verbose logging (routes status to stderr)                      |
| `--quiet`                   | Suppress status output                                         |
| `--no-color`                | Disable ANSI colors                                            |
| `--json`                    | Machine-readable JSON output (status routed to stderr)         |
| `--timeout <seconds>`       | Conversion timeout in seconds (default: `300`)                 |

## Convert Options

| Option                      | Description                                                    |
| --------------------------- | -------------------------------------------------------------- |
| `-o, --output <file>`       | Output file (overrides the positional output)                  |
| `-v, --video-codec <codec>` | Video codec (e.g. `libx264`, `libx265`, `copy`)                |
| `-a, --audio-codec <codec>` | Audio codec (e.g. `aac`, `libmp3lame`, `copy`)                 |
| `-q, --qscale <qscale>`     | Quality scale (1–31)                                           |
| `--bitrate-video <bitrate>` | Video bitrate (e.g. `1000k`)                                   |
| `--bitrate-audio <bitrate>` | Audio bitrate (e.g. `192k`)                                    |
| `--pix-fmt <format>`        | Pixel format (e.g. `yuv420p`, `yuv444p`)                       |
| `-s, --scale <WxH>`         | Output resolution (e.g. `1280x720` or `50%`)                   |
| `--start-time <time>`       | Start time (`HH:MM:SS` or seconds)                             |
| `--end-time <time>`         | End time                                                       |
| `--duration <time>`         | Duration                                                       |
| `--copy`                    | Lossless stream copy                                           |
| `--no-audio`                | Exclude the audio stream from the output                       |
| `--no-video`                | Exclude the video stream from the output (audio-only)          |
| `--hwaccel`                 | Enable hardware acceleration                                   |
| `--hwaccel-mode <auto\\|encode>` | Hardware acceleration mode (default: `auto`)             |
| `--filters <chain>`         | Video filter chain (comma-separated)                           |
| `--preset <preset_id>`      | Curated video filter preset (repeatable)                       |
| `--info`                    | Print media info for the input and exit                        |

## Compress Options

| Option                      | Description                                                    |
| --------------------------- | -------------------------------------------------------------- |
| `-o, --output <file>`       | Output file                                                    |
| `-f, --format <format>`     | Output format (defaults from output extension)                 |
| `-q, --quality <qscale>`    | Quality scale 1–31                                             |
| `-s, --scale <WxH>`         | Output resolution                                              |

## Extract-audio Options

| Option                      | Description                                                    |
| --------------------------- | -------------------------------------------------------------- |
| `-o, --output <file>`       | Output file                                                    |
| `-a, --audio-codec <codec>` | Audio codec (default: `libmp3lame`)                            |
| `--bitrate-audio <bitrate>` | Audio bitrate (e.g. `192k`)                                    |

## Remux Options

| Option                          | Description                                                    |
| ------------------------------- | -------------------------------------------------------------- |
| `-o, --output <file>`           | Output file (defaults to the input path with the target extension) |
| `-f, --format <container>`      | Target container (e.g. `mkv`, `mp4`, `mov`)                    |
| `--map <spec>`                  | Stream to copy as `0:<type>:<ordinal>` (repeatable; default: all streams) |
| `--add-subtitle <file[::codec]>`| Embed an external subtitle file (repeatable); optional per-file codec |
| `--add-audio <file>`            | Embed an external audio file (repeatable)                      |
| `--thumbnail <image>`           | Embed cover art (MKV/WebM attach, MP4/MOV disposition)         |
| `--chapters <file>`             | Import chapters from an FFMETADATA file                        |
| `--no-chapters`                 | Drop the source chapters instead of copying them               |
| `--subtitle-codec <codec>`      | Subtitle codec for added subtitles (default: the container's first choice) |
| `--no-subtitles`                | Drop source subtitle streams                                   |
| `--audio-sync <seconds>`        | Shift the primary file's audio (positive = later)              |
| `--set-sync <seconds>`          | Shift the preceding added subtitle/audio input (repeatable)    |
| `--filters <chain>`             | Video filter chain (repeatable); filters force a re-encode     |

## Demux Options

| Option                          | Description                                                    |
| ------------------------------- | -------------------------------------------------------------- |
| `--output-dir <dir>`            | Directory for extracted streams (created when missing)         |
| `--video`                       | Extract video streams only                                     |
| `--audio`                       | Extract audio streams only                                     |
| `--subtitles`                   | Extract subtitle streams only                                  |
| `--all`                         | Extract every stream kind (default)                            |
| `--video-container <ext>`       | Re-encode video into this container (e.g. `mp4`, `mkv`)        |
| `--audio-codec <codec>`         | Re-encode audio with this encoder (e.g. `mp3`, `flac`, `aac`)  |
| `--subtitle-format <format>`    | Convert text subtitles to this format (`srt`, `ass`, `copy`)   |
| `--video-filters <chain>`       | Filter chain for the re-encoded video stream (repeatable)      |

## Batch Options

| Option                      | Description                                                    |
| --------------------------- | -------------------------------------------------------------- |
| `--concurrency <n>`         | Max parallel conversions (default: `4`, clamped 1–4)           |
| `--output-dir <dir>`        | Output directory for converted files                           |
| `--suffix <s>`              | Suffix appended to derived output names (default: `_encodex_converted`) |

Batch also accepts all convert encoding options (`-v/--video-codec`, `-a/--audio-codec`, `--bitrate-video`, `--bitrate-audio`, `-q/--qscale`, `--pix-fmt`, `-s/--scale`, `--copy`, `--no-audio`, `--no-video`, `--filters`, `--preset`) and applies them to every job.

## MCP Server Mode {#mcp-server-mode}

EncodeX can run as a headless [Model Context Protocol](https://modelcontextprotocol.io) server so MCP hosts (Claude Desktop, Claude Code, VS Code, Cursor, custom agents) can drive conversions. This is a **mode**, not a subcommand: pass `--mcp` and the app skips the GUI and CLI branches and speaks JSON-RPC over stdio.

```bash
# Packaged app
encodex --mcp

# Source checkout (compiled Node entry point — run npm run build:main first)
node dist/mcp/index.js

# Raw Electron form
npx electron . --mcp
```

stdout is reserved for MCP JSON-RPC messages; all status and logging output is redirected to stderr, and the process stays alive until stdin closes. The stdio server exposes 36 model-visible tools (37 registrations, including the app-only `commit_operation`) with 3 resources and 4 prompts. The embedded HTTP surface adds 6 GUI tools for 42 model-visible tools (43 registrations) — see the [feature reference](/docs/features-reference#mcp-server) for the full catalogue.

| Option  | Description                                                          |
| ------- | -------------------------------------------------------------------- |
| `--mcp` | Run as a stdio MCP server (no GUI, no CLI subcommand, no `app.exit`) |

A second, opt-in surface is the **embedded HTTP server** inside the running GUI (`http://127.0.0.1:8765/mcp`), which adds live queue, preview, timeline, system, and update tools on top of the same core. Enable it in **Settings → MCP Server**; see the [feature reference](/docs/features-reference#mcp-server) for the security model.

## Exit Codes

| Code | Constant                     | Meaning                                        |
| ---- | ---------------------------- | ---------------------------------------------- |
| `0`  | `EXIT_CODES.SUCCESS`         | Clean success                                  |
| `1`  | `EXIT_CODES.ERROR`           | Generic error                                  |
| `2`  | `EXIT_CODES.USAGE`           | Invalid/incomplete arguments                   |
| `3`  | `EXIT_CODES.CANCELLED`       | Operation cancelled by the user                |
| `4`  | `EXIT_CODES.NOT_FOUND`       | Input file, FFmpeg, or FFprobe not found       |
| `5`  | `EXIT_CODES.TIMEOUT`         | Conversion exceeded `--timeout`                |

## Where to go next

- [EncodeX CLI overview](/cli) — what the CLI is and how to get it.
- [Download EncodeX for free](/download) — the CLI ships with every install.
- [Feature reference](/docs/features-reference) — supported formats, codecs and validation tools.
