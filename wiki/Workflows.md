# 🔀 Workflows

Workflows are EncodeX's visual pipeline editor: build a graph of media
operations on a canvas, run it as one job, and watch each node report its own
progress.

> **Note:** this feature was previously called *Automations*. The rename
> landed in `1.0.0-beta.13` (commit `refactor: rename Automations feature to
> Workflows`), and the old **stage** concept was removed entirely — a workflow
> is now a plain graph of nodes and edges.

## The editor

The Workflows page (`/workflows`) is a three-pane editor:

```
┌──────────────────────────────────────────────────────────┐
│ Toolbar: new · library · save · save as · duplicate ·    │
│          delete · import · export · settings · run       │
├───────────────┬──────────────────────────┬───────────────┤
│ Node library  │  Canvas (React Flow)     │ Detail dock   │
│ palette       │  nodes, edges, minimap,   │ Console /    │
│ (collapsible, │  zoom controls,           │ Inspector     │
│  vertical or  │  drag-to-connect          │ tabs         │
│  horizontal)  │                           │               │
└───────────────┴──────────────────────────┴───────────────┘
```

- **Node library** — `WorkflowNodeLibrary` groups the palette and can be
  collapsed, and switched between a vertical and a horizontal layout.
- **Palette** — `WorkflowNodePalette` lists the node kinds and filters the
  operation kinds by the media kind detected from the current input.
- **Canvas** — `WorkflowCanvas` renders the graph with a mini-map, zoom
  controls, and drag-and-drop from the palette. Nodes show an icon per kind,
  a label, a summary, a media preview, and a run-status ring.
- **Detail dock** — `WorkflowDetailPanel` merges the run console and the node
  inspector into two tabs.
- **Library drawer** — `WorkflowLibraryDrawer` lists the saved definitions on
  disk with new / save / duplicate / delete / import / export actions.
- **Edges** — `WorkflowEdge` draws a custom edge with a selection toolbar
  (reroute or delete).

## Node kinds

Eight kinds are defined in `src/shared/workflows/types.ts` (`WORKFLOW_KIND`):

| Kind | Identifier | What it does |
| ---- | ---------- | ------------ |
| Input | `input` | The source file the chain starts from |
| Transcode | `transcode` | Re-encode video/audio, mirroring the Convert page |
| Extract audio | `extractAudio` | Pull an audio track out, mirroring the Audio Extract page |
| Cut | `cut` | Trim a segment, mirroring the Video Cut page |
| Remux | `remux` | Change container / add tracks, mirroring the Remux page |
| Demux | `demux` | Split into per-stream outputs, mirroring the Demux page |
| Compress image | `compressImage` | Compress an image, mirroring the Image Compress page |
| Output | `output` | The final destination |

`WORKFLOW_OPERATION_MEDIA_KINDS` declares which operations apply to which
media kind, so the palette only offers what the current input supports. The
executable subset is `EXECUTABLE_WORKFLOW_NODE_KINDS` (everything except
`input` and `output`).

## Per-node property forms

Each operation node exposes a property form that mirrors the corresponding
page, so a node's controls read exactly like the standalone tool:

| Node | Form | Mirrors |
| ---- | ---- | ------- |
| Transcode | `WorkflowTranscodeFields` | `pages/Convert.tsx` — lossless copy, hardware acceleration, codecs, bitrates, qscale, scale, pixel format, rotation/mirror, video filter chain |
| Extract audio | `WorkflowExtractAudioFields` | `pages/AudioExtract.tsx` — audio codec and bitrate presets |
| Cut | `WorkflowCutFields` | `pages/VideoCut.tsx` — start/end time, duration switch, include audio |
| Remux | `WorkflowRemuxFields` | `pages/Remux.tsx` — `-map` specs, added tracks, cover art, chapters, audio delay, filters |
| Demux | `WorkflowDemuxFields` | `pages/Demux.tsx` — stream selection, per-kind targets, channel splitting, filters |
| Compress image | `WorkflowCompressImageFields` | `pages/ImageCompress.tsx` — format, qscale, scale, keep aspect ratio |

`WorkflowStreamPicker` probes the file the node chain starts from and shows a
checkbox table of its streams, falling back to a raw `-map` text field.

Transcode nodes can also pick a **conversion profile**, and each node kind
carries sensible default options.

## Validation

`validateWorkflow` in `src/shared/workflows/validate.ts` produces issues that
the toolbar shows as a chip and the console lists in full. There are 14 issue
codes:

`empty_graph`, `missing_input`, `missing_output`, `duplicate_node_id`,
`invalid_node_kind`, `unknown_dependency`, `self_dependency`, `cycle`,
`disconnected_node`, `unsupported_operation_for_media_kind`,
`backend_unavailable`, `invalid_reference`, `invalid_output_path_template`,
`missing_required_option`.

`compileWorkflow` turns a validated definition into a linear plan
(`topologicalNodeOrder` decides the order) with resolved output paths and
`{{nodeId.field}}` references expanded.

## Running a workflow

`WorkflowRunner` in `src/main/workflows/runner.ts` executes the compiled plan:

1. The definition is parsed, a run id is generated, and a per-run temp
   directory is created.
2. The conflict policy is applied to the final output path.
3. If any step uses the `BMF` backend, BMF availability is checked first and
   the run fails with `BMF_NOT_AVAILABLE` otherwise.
4. The run is registered, `queued` status and 0 % progress are emitted, and
   the plan executes asynchronously — each step reads the previous step's
   output.
5. Progress is reported per node and in aggregate.
6. Cancel marks the current and remaining steps `cancelled`; a failure marks
   the failing step `failed` and cancels the rest.
7. Terminal runs are recorded in history with `family: 'workflow'`.
8. The run directory is removed unless *Keep intermediate files* is on.

### Settings

The Workflows settings dialog configures:

| Setting | Values |
| ------- | ------ |
| Backend | `FFMPEG`, `FFTOOL`, `BMF` |
| Temp directory mode | `app-data` (`<userData>/workflows/tmp`), `system-temp` (`os.tmpdir()/encodex-workflows`) |
| Conflict policy | `overwrite`, `unique-suffix`, `prompt` |
| Keep intermediate files | on / off |

### Persistence

Definitions are stored as JSON in `<userData>/workflows/definitions.json`, with
a `.bak` sibling. Limits are enforced by `WORKFLOW_LIMITS` (100 workflows,
200 nodes and 500 edges per graph, 4 MiB per file). Imports and exports use a
portable JSON envelope with a `Workflow JSON` file filter.

## IPC channels

| Channel | Direction | Purpose |
| ------- | --------- | ------- |
| `workflow-list` | renderer → main | List persisted definitions |
| `workflow-get` | renderer → main | Read one definition |
| `workflow-save` | renderer → main | Create or update a definition |
| `workflow-delete` | renderer → main | Delete a definition |
| `workflow-duplicate` | renderer → main | Duplicate a definition |
| `workflow-import` | renderer → main | Import a portable JSON export |
| `workflow-export` | renderer → main | Export a definition to JSON |
| `workflow-start` | renderer → main | Start a run |
| `workflow-cancel` | renderer → main | Cancel an active run |
| `workflow-status` | main → renderer | Run status changes |
| `workflow-progress` | main → renderer | Per-node progress updates |
| `workflow-event` | main → renderer | Generic lifecycle events |

## Feature flag

The page is gated by the `workflows_page` PostHog feature flag
(`src/shared/analytics/featureFlags.ts`). When the flag is off, the route
redirects away, the nav entry is hidden, and the dashboard cards that link to
the page are filtered out. The default is on in development builds and off in
production, so it can be enabled remotely.

## Where the code lives

| Path | Contents |
| ---- | -------- |
| `src/shared/workflows/` | Types, node kinds, defaults, validation, compiler, limits, Zod schemas, references, mux option mapping |
| `src/main/workflows/` | Runner, store, step executors, event bus, temp files, output-path resolution |
| `src/main/ipc/workflows.ts` | The IPC handlers |
| `src/renderer/components/workflows/` | Canvas, edges, library, palette, inspector, detail panel, run panel, node cards, per-node property forms |
| `src/renderer/stores/workflowStore.ts` | The renderer store |
| `src/renderer/hooks/useWorkflows.ts` | The page-facing hook |
