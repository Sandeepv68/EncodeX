# 💻 CLI Usage

Build first, then invoke the compiled CLI via the `encodex` command (the `bin/encodex.js` launcher wraps the Electron binary). CLI mode auto-activates with `--cli`, `-h`/`--help`, any subcommand or alias name, or two or more non-flag positional arguments (input + output). Passing `--mcp` instead starts the headless MCP server over stdio (see [[MCP]]):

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

# Run the headless MCP server over stdio (see the MCP page)
encodex --mcp
```

Legacy flat usage (`encodex in.mp4 out.mp4`) is shimmed into the matching subcommand automatically once CLI mode is active. `encodex --info in.mp4` has only one positional argument, so it does not enter CLI mode by itself — use `encodex info in.mp4` or add `--cli`.

The global output folder in **Settings → General** applies to desktop and app-launched MCP operations, not CLI subcommands. Without an explicit output or `--output-dir`, CLI output remains next to each input.

To make `encodex` available globally, run `npm link` from the project root (or `npm install -g .`). The raw `npx electron . --cli ...` form still works as an alternative.

## 📋 Subcommands

| Subcommand      | Description                                                       |
| --------------- | ----------------------------------------------------------------- |
| `convert`       | Convert media (default when no subcommand matches). Alias: `c`    |
| `info`          | Show media info (human table, or `--json` for machine output)     |
| `capabilities`  | List available transcoder capabilities (table or `--json`)        |
| `compress`      | Compress an image                                                 |
| `extract-audio` | Extract the audio stream (default codec `libmp3lame`). Alias: `audio` |
| `batch`         | Convert multiple inputs (files, globs, or directories) with a queue |
| `remux`         | Stream-copy a media file into another container without re-encoding. Alias: `rmx` |
| `demux`         | Extract each stream into a separate file. Alias: `split` |

## ⚙️ Global Options

Global options can be placed before or after the subcommand name.

| Option                   | Description                                                    |
| ------------------------ | -------------------------------------------------------------- |
| `--transcoder <type>`    | Transcoder core: `FFMPEG`, `FFTOOL`, `BMF` (default: `FFMPEG`) |
| `--theme <id>`           | Logo color theme: `light`, `ocean`, `sunset`, `forest`, `lavender`, `rose`, `slate`, `dark` (default: `light`) |
| `--verbose`              | Verbose logging (routes status to stderr)                      |
| `--quiet`                | Suppress status output                                         |
| `--no-color`             | Disable ANSI colors                                            |
| `--json`                 | Machine-readable JSON output (status routed to stderr)         |
| `--timeout <seconds>`    | Conversion timeout in seconds (default: `300`)                 |

## 🔄 Convert Options

| Option                   | Description                                                    |
| ------------------------ | -------------------------------------------------------------- |
| `-v, --video-codec <codec>` | Video codec (e.g. `libx264`, `libx265`, `copy`)             |
| `-a, --audio-codec <codec>` | Audio codec (e.g. `aac`, `libmp3lame`, `copy`)              |
| `-q, --qscale <qscale>`  | Quality scale (1–31)                                           |
| `--bitrate-video <bitrate>` | Video bitrate (e.g. `1000k`)                                |
| `--bitrate-audio <bitrate>` | Audio bitrate (e.g. `192k`)                                 |
| `--pix-fmt <format>`     | Pixel format (e.g. `yuv420p`, `yuv444p`)                      |
| `-s, --scale <WxH>`      | Output resolution (e.g. `1280x720` or `50%`)                  |
| `--start-time <time>`    | Start time (`HH:MM:SS` or seconds)                            |
| `--end-time <time>`      | End time                                                      |
| `--duration <time>`      | Duration                                                      |
| `--copy`                 | Lossless stream copy                                          |
| `--no-audio`             | Exclude the audio stream from the output                      |
| `--no-video`             | Exclude the video stream from the output (audio-only)         |
| `--hwaccel / --no-hwaccel` | Toggle hardware acceleration                               |
| `--hwaccel-mode <auto\|encode>` | Hardware acceleration mode (default: `auto`)            |
| `--filters <chain>`      | Video filter chain (comma-separated)                           |
| `--preset <preset_id>`   | Curated video filter preset (repeatable)                       |
| `--info`                 | Print media info for the input and exit                        |

## 🖼️ Compress Options

| Option                   | Description                                                    |
| ------------------------ | -------------------------------------------------------------- |
| `-o, --output <file>`    | Output file                                                    |
| `-f, --format <format>`  | Output format (defaults from output extension)                 |
| `-q, --quality <qscale>` | Quality scale 1–31                                             |
| `-s, --scale <WxH>`      | Output resolution                                              |

## 🎵 Extract-audio Options

| Option                   | Description                                                    |
| ------------------------ | -------------------------------------------------------------- |
| `-o, --output <file>`    | Output file                                                    |
| `-a, --audio-codec <codec>` | Audio codec (default: `libmp3lame`)                         |
| `--bitrate-audio <bitrate>` | Audio bitrate (e.g. `192k`)                                 |

## 📋 Batch Options

| Option                   | Description                                                    |
| ------------------------ | -------------------------------------------------------------- |
| `--concurrency <n>`      | Max parallel conversions (default: `4`, clamped 1–4)           |
| `--output-dir <dir>`     | Output directory for converted files                           |
| `--suffix <s>`           | Suffix appended to derived output names (default: `_encodex_converted`) |

Batch also accepts all convert encoding options (`-v/--video-codec`, `-a/--audio-codec`, `--bitrate-video`, `--bitrate-audio`, `-q/--qscale`, `--pix-fmt`, `-s/--scale`, `--copy`, `--no-audio`, `--no-video`, `--filters`, `--preset`) and applies them to every job.

## 🔀 Remux Options

| Option                   | Description                                                    |
| ------------------------ | -------------------------------------------------------------- |
| `-o, --output <file>`    | Output file (defaults to the input path with the target extension) |
| `-f, --format <container>` | Target container (e.g. `mkv`, `mp4`, `mov`)                  |
| `--map <spec>`           | Stream to copy as `0:<type>:<ordinal>` (repeatable; default: all streams) |
| `--add-subtitle <file[::codec]>` | Embed an external subtitle file (repeatable)           |
| `--add-audio <file>`     | Embed an external audio file (repeatable)                      |
| `--thumbnail <image>`    | Embed cover art (MKV/WebM attach, MP4/MOV disposition)         |
| `--chapters <file>`      | Import chapters from an FFMETADATA file                        |
| `--no-chapters`          | Drop the source chapters instead of copying them               |
| `--subtitle-codec <codec>` | Subtitle codec for added subtitles (default: the container's first choice) |
| `--no-subtitles`         | Drop source subtitle streams                                   |
| `--audio-sync <seconds>` | Shift the primary file's audio (positive = later)              |
| `--set-sync <seconds>`   | Shift the preceding `--add-subtitle`/`--add-audio` input (repeatable) |
| `--filters <chain>`      | Video filter chain (comma-separated, repeatable). Filters force a re-encode instead of a lossless copy |

## ✂️ Demux Options

| Option                   | Description                                                    |
| ------------------------ | -------------------------------------------------------------- |
| `--output-dir <dir>`     | Directory to write the extracted streams into (created when missing) |
| `--video`                | Extract video streams only                                     |
| `--audio`                | Extract audio streams only                                     |
| `--subtitles`            | Extract subtitle streams only                                  |
| `--all`                  | Extract every stream kind (default)                            |
| `--video-container <ext>` | Re-encode video into this container (e.g. `mp4`, `mkv`)      |
| `--audio-codec <codec>`  | Re-encode audio with this encoder (e.g. `mp3`, `flac`, `aac`)  |
| `--subtitle-format <format>` | Convert text subtitles to this format (`srt`, `ass`, `copy`) |
| `--video-filters <chain>` | Video filter chain for the re-encoded video stream (comma-separated, repeatable) |

## 🚪 Exit Codes

| Code | Constant                     | Meaning                                        |
| ---- | ---------------------------- | ---------------------------------------------- |
| `0`  | `EXIT_CODES.SUCCESS`         | Clean success                                  |
| `1`  | `EXIT_CODES.ERROR`           | Generic error                                  |
| `2`  | `EXIT_CODES.USAGE`           | Invalid/incomplete arguments                   |
| `3`  | `EXIT_CODES.CANCELLED`       | Operation cancelled by the user                |
| `4`  | `EXIT_CODES.NOT_FOUND`       | Input file, FFmpeg, or FFprobe not found       |
| `5`  | `EXIT_CODES.TIMEOUT`         | Conversion exceeded `--timeout`                |

## 🔌 MCP Mode

`encodex --mcp` starts the Model Context Protocol server in non-interactive stdio mode, exposing 36 model-visible tools (37 registrations including the app-only `commit_operation`) to MCP hosts while keeping stdout reserved for JSON-RPC protocol messages (all logs route to stderr). The Electron main process runs headless: Chromium's GPU acceleration is disabled and no windows are spawned. Equivalently, the compiled entry can be started directly with `node dist/mcp/index.js`. See the [[MCP]] page for the tool catalogue, client configuration, and the embedded HTTP variant.
