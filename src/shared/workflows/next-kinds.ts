/**
 * @fileoverview Selection-aware successor filtering for the workflow node palette.
 *
 * The runner compiles a workflow into a single linear sequence of executable
 * steps where each step reads the previous step's intermediate file. Clicking a
 * palette entry splices a new node after the selected node (or before a selected
 * output node), so the palette must only offer node kinds that can meaningfully
 * consume what that position in the chain actually produces.
 */

import { getExtension } from '../codec-containers';
import { AUDIO_EXTENSIONS, SUBTITLE_EXTENSIONS, VIDEO_EXTENSIONS } from '../file-extensions';
import { IMAGE_CODEC_MAP } from '../media-options';
import type { ConversionOptions, RemuxInput } from '../types';
import { workflowOperationChain } from './input-source';
import { WORKFLOW_NODE_KINDS, isExecutableWorkflowNodeKind, workflowOperationSupportsMedia } from './node-kinds';
import { WORKFLOW_KIND } from './types';
import type { WorkflowDefinition, WorkflowMediaKind, WorkflowNode, WorkflowNodeKind } from './types';
import type { ExecutableWorkflowNode, WorkflowFlowState } from './next-kinds.types';

/** FFmpeg video encoders that still produce a still image rather than a video stream. */
const IMAGE_OUTPUT_CODECS = new Set<string>([...Object.values(IMAGE_CODEC_MAP), 'libwebp_anim', 'apng']);

/**
 * Returns `kinds` ordered by the canonical `WORKFLOW_NODE_KINDS` order without duplicates.
 * @param {readonly WorkflowNodeKind[]} kinds - Candidate node kinds.
 * @returns {WorkflowNodeKind[]} Canonical-ordered, de-duplicated node kinds.
 */
function pickCanonical(kinds: readonly WorkflowNodeKind[]): WorkflowNodeKind[] {
  return WORKFLOW_NODE_KINDS.filter((kind) => kinds.includes(kind));
}

/**
 * Legacy palette filter used when nothing is selected: input/output are always
 * offered and executable kinds are filtered only by the input media kind.
 * @param {WorkflowMediaKind} effectiveMediaKind - Effective input media kind.
 * @returns {WorkflowNodeKind[]} Node kinds compatible with the workflow input.
 */
function legacyPaletteKinds(effectiveMediaKind: WorkflowMediaKind): WorkflowNodeKind[] {
  return WORKFLOW_NODE_KINDS.filter(
    (kind) =>
      !isExecutableWorkflowNodeKind(kind) || effectiveMediaKind === 'unknown' || workflowOperationSupportsMedia(kind, effectiveMediaKind),
  );
}

/**
 * Kinds offered when the input node itself is selected: never another input,
 * always an output destination, and operations compatible with the input.
 * @param {WorkflowMediaKind} inputMediaKind - Effective input media kind.
 * @returns {WorkflowNodeKind[]} Node kinds that can follow the input directly.
 */
function inputSuccessors(inputMediaKind: WorkflowMediaKind): WorkflowNodeKind[] {
  return WORKFLOW_NODE_KINDS.filter(
    (kind) => kind === WORKFLOW_KIND.OUTPUT || (kind !== WORKFLOW_KIND.INPUT && workflowOperationSupportsMedia(kind, inputMediaKind)),
  );
}

/**
 * Builds the initial media-flow state entering the first operation of a workflow.
 * @param {WorkflowMediaKind} mediaKind - Effective input media kind.
 * @returns {WorkflowFlowState} Stream flags for the workflow input.
 */
function flowForInputMediaKind(mediaKind: WorkflowMediaKind): WorkflowFlowState {
  if (mediaKind === 'audio') {
    return { mediaKind, hasVideo: false, hasAudio: true, hasSubtitle: false, chainBroken: false };
  }
  if (mediaKind === 'image') {
    return { mediaKind, hasVideo: true, hasAudio: false, hasSubtitle: false, chainBroken: false };
  }
  return { mediaKind, hasVideo: true, hasAudio: true, hasSubtitle: true, chainBroken: false };
}

/**
 * Marks a chain position that does not produce a usable single intermediate file.
 * @param {WorkflowFlowState} incoming - Flow entering the failing step.
 * @returns {WorkflowFlowState} Broken flow state.
 */
function brokenFlow(incoming: WorkflowFlowState): WorkflowFlowState {
  return {
    mediaKind: incoming.mediaKind,
    hasVideo: false,
    hasAudio: false,
    hasSubtitle: false,
    chainBroken: true,
  };
}

/**
 * Maps a post-step flow state to the operation/output kinds that can follow it.
 * Broken chains and audio-only or subtitle-only files only offer `output` as a
 * terminal sink; video flows offer video operations (plus `extractAudio` when
 * audio remains). Candidates are also checked against the workflow input media
 * kind so palette additions never trigger `unsupported_operation_for_media_kind`.
 * @param {WorkflowFlowState} flow - Flow produced by the selected node.
 * @param {WorkflowMediaKind} inputMediaKind - Effective workflow input media kind.
 * @returns {WorkflowNodeKind[]} Compatible successor node kinds.
 */
function flowSuccessors(flow: WorkflowFlowState, inputMediaKind: WorkflowMediaKind): WorkflowNodeKind[] {
  let candidates: WorkflowNodeKind[];
  if (flow.chainBroken) {
    candidates = [WORKFLOW_KIND.OUTPUT];
  } else if (flow.mediaKind === 'image') {
    candidates = [WORKFLOW_KIND.TRANSCODE, WORKFLOW_KIND.COMPRESS_IMAGE, WORKFLOW_KIND.OUTPUT];
  } else if (!flow.hasVideo) {
    candidates = [WORKFLOW_KIND.OUTPUT];
  } else {
    candidates = [WORKFLOW_KIND.TRANSCODE];
    if (flow.hasAudio) candidates.push(WORKFLOW_KIND.EXTRACT_AUDIO);
    candidates.push(WORKFLOW_KIND.CUT, WORKFLOW_KIND.REMUX, WORKFLOW_KIND.DEMUX, WORKFLOW_KIND.OUTPUT);
  }
  return pickCanonical(candidates).filter((kind) => kind === WORKFLOW_KIND.OUTPUT || workflowOperationSupportsMedia(kind, inputMediaKind));
}

/**
 * Computes the flow after a Transcode step, honoring `copy`, `videoCodec`,
 * `video`, and `audio` options against the incoming streams.
 * @param {ConversionOptions} options - Transcode node options.
 * @param {WorkflowFlowState} incoming - Flow entering the transcode step.
 * @returns {WorkflowFlowState} Flow produced by the transcode step.
 */
function transcodeFlow(options: ConversionOptions, incoming: WorkflowFlowState): WorkflowFlowState {
  if (incoming.chainBroken) return brokenFlow(incoming);
  const hasAudioOut = options.audio !== false && incoming.hasAudio;
  const hasVideoIn = incoming.hasVideo && incoming.mediaKind !== 'audio';
  const hasVideoOut = options.video !== false && hasVideoIn;

  if (!hasVideoOut) {
    if (!hasAudioOut) return brokenFlow(incoming);
    return { mediaKind: 'audio', hasVideo: false, hasAudio: true, hasSubtitle: false, chainBroken: false };
  }

  const codec = (options.videoCodec ?? '').trim().toLowerCase();
  const staysImage = incoming.mediaKind === 'image' && (options.copy === true || IMAGE_OUTPUT_CODECS.has(codec));
  if (staysImage) {
    return { mediaKind: 'image', hasVideo: true, hasAudio: false, hasSubtitle: false, chainBroken: false };
  }
  return {
    mediaKind: 'video',
    hasVideo: true,
    hasAudio: hasAudioOut,
    hasSubtitle: incoming.hasSubtitle,
    chainBroken: false,
  };
}

/**
 * Computes the flow after a Cut step, honoring the `audio` and `video` toggles.
 * @param {ConversionOptions} options - Cut node options.
 * @param {WorkflowFlowState} incoming - Flow entering the cut step.
 * @returns {WorkflowFlowState} Flow produced by the cut step.
 */
function cutFlow(options: ConversionOptions, incoming: WorkflowFlowState): WorkflowFlowState {
  if (incoming.chainBroken) return brokenFlow(incoming);
  const hasVideoOut = incoming.hasVideo && incoming.mediaKind !== 'audio' && options.video !== false;
  const hasAudioOut = incoming.hasAudio && options.audio !== false;
  if (!hasVideoOut && !hasAudioOut) return brokenFlow(incoming);
  return {
    mediaKind: hasVideoOut ? 'video' : 'audio',
    hasVideo: hasVideoOut,
    hasAudio: hasAudioOut,
    hasSubtitle: hasVideoOut ? incoming.hasSubtitle : false,
    chainBroken: false,
  };
}

/**
 * Classifies an embedded Remux track input by file extension and codec, matching
 * the track classification used by the Remux node fields UI.
 * @param {RemuxInput} entry - Additional input entry on a Remux node.
 * @returns {'video' | 'audio' | 'subtitle'} Stream kind carried by the entry.
 */
function remuxTrackKind(entry: RemuxInput): 'video' | 'audio' | 'subtitle' {
  const extension = getExtension(entry.path);
  if ((SUBTITLE_EXTENSIONS as readonly string[]).includes(extension)) return 'subtitle';
  if ((AUDIO_EXTENSIONS as readonly string[]).includes(extension)) return 'audio';
  if ((VIDEO_EXTENSIONS as readonly string[]).includes(extension)) return 'video';
  return (entry.codec ?? '').toLowerCase() === 'copy' ? 'audio' : 'subtitle';
}

/**
 * Computes the flow after a Remux step. Every non-attachment additional input is
 * mapped by `withInputMaps`, and `options.map` entries override FFmpeg default
 * stream selection whenever explicit `-map` flags are emitted.
 * @param {ConversionOptions} options - Remux node options.
 * @param {WorkflowFlowState} incoming - Flow entering the remux step.
 * @returns {WorkflowFlowState} Flow produced by the remux step.
 */
function remuxFlow(options: ConversionOptions, incoming: WorkflowFlowState): WorkflowFlowState {
  if (incoming.chainBroken) return brokenFlow(incoming);
  const mapSpecs = (options.map ?? []).map((spec) => spec.trim()).filter(Boolean);
  const extras = options.additionalInputs ?? [];
  const hasMappedExtras = extras.some((entry) => !entry.attachment);
  const hasExplicitMaps = mapSpecs.length > 0 || hasMappedExtras;

  let hasVideo = false;
  let hasAudio = false;
  let hasSubtitle = false;

  if (!hasExplicitMaps) {
    hasVideo = incoming.hasVideo && options.video !== false;
    hasAudio = incoming.hasAudio && options.audio !== false;
    hasSubtitle = incoming.hasSubtitle;
  } else {
    let selectedVideo = false;
    let selectedAudio = false;
    let selectedSubtitle = false;
    let extraVideo = false;
    let extraAudio = false;
    let extraSubtitle = false;

    for (const spec of mapSpecs) {
      const colon = spec.indexOf(':');
      const inputToken = colon >= 0 ? spec.slice(0, colon) : spec;
      const inputIndex = /^\d+$/.test(inputToken) ? Number(inputToken) : 0;
      const tag = /^\d+:([vas])/.exec(spec)?.[1];

      if (inputIndex === 0) {
        if (!tag) {
          // Untyped specs (`0` or `0:0`) may select any stream kind on the input.
          selectedVideo = true;
          selectedAudio = true;
          selectedSubtitle = true;
        } else if (tag === 'v') {
          selectedVideo = true;
        } else if (tag === 'a') {
          selectedAudio = true;
        } else {
          selectedSubtitle = true;
        }
      } else if (tag === 'v') {
        extraVideo = true;
      } else if (tag === 'a') {
        extraAudio = true;
      } else if (tag === 's') {
        extraSubtitle = true;
      }
    }

    for (const entry of extras) {
      if (entry.attachment || entry.disposition === 'attached_pic') continue;
      const kind = remuxTrackKind(entry);
      if (kind === 'video') extraVideo = true;
      else if (kind === 'audio') extraAudio = true;
      else extraSubtitle = true;
    }

    const primaryVideo = selectedVideo && incoming.hasVideo;
    const primaryAudio = selectedAudio && incoming.hasAudio;
    const primarySubtitle = selectedSubtitle && incoming.hasSubtitle;
    hasVideo = options.video !== false && (primaryVideo || extraVideo);
    hasAudio = options.audio !== false && (primaryAudio || extraAudio);
    hasSubtitle = primarySubtitle || extraSubtitle;
  }

  if (!hasVideo && !hasAudio && !hasSubtitle) return brokenFlow(incoming);
  return {
    mediaKind: hasVideo ? 'video' : hasAudio ? 'audio' : 'unknown',
    hasVideo,
    hasAudio,
    hasSubtitle,
    chainBroken: false,
  };
}

/**
 * Parses a demux `-map` spec using the exact grammar accepted by the demux
 * executor (`0:v`, `0:a:0`, `0:s:1`, ...). Non-matching specs are ignored there.
 * @param {string} spec - Trimmed non-empty `-map` spec.
 * @returns {{ kind: 'video' | 'audio' | 'subtitle'; ordinal: number } | null} Parsed stream selector or null.
 */
function parseDemuxSpec(spec: string): { kind: 'video' | 'audio' | 'subtitle'; ordinal: number } | null {
  const parts = spec.split(':');
  if (parts.length < 2 || parts.length > 3 || parts[0] !== '0') return null;
  const kind = parts[1] === 'v' ? 'video' : parts[1] === 'a' ? 'audio' : parts[1] === 's' ? 'subtitle' : null;
  if (!kind) return null;
  if (parts.length === 2) return { kind, ordinal: 0 };
  const digits = parts[2];
  if (!digits || ![...digits].every((ch) => ch >= '0' && ch <= '9')) return null;
  const ordinal = Number(digits);
  if (!Number.isSafeInteger(ordinal)) return null;
  return { kind, ordinal };
}

/**
 * Computes the flow after a Demux step. Only a single target writes the step's
 * intermediate `outputPath`; multi-target demuxes write sibling files instead,
 * and an empty target list fails, so both break downstream file chaining.
 * Single video targets drop audio (`audio: false` in `optionsForDemuxTarget`).
 * @param {ConversionOptions} options - Demux node options.
 * @param {WorkflowFlowState} incoming - Flow entering the demux step.
 * @returns {WorkflowFlowState} Flow produced by the demux step.
 */
function demuxFlow(options: ConversionOptions, incoming: WorkflowFlowState): WorkflowFlowState {
  if (incoming.chainBroken) return brokenFlow(incoming);
  const specs = (options.map ?? []).map((spec) => spec.trim()).filter(Boolean);
  const targets: Array<'video' | 'audio' | 'subtitle'> = [];
  const seen = new Set<string>();
  let uncertainOrdinal = false;

  if (specs.length > 0) {
    for (const spec of specs) {
      const parsed = parseDemuxSpec(spec);
      if (!parsed) continue;
      const present = parsed.kind === 'video' ? incoming.hasVideo : parsed.kind === 'audio' ? incoming.hasAudio : incoming.hasSubtitle;
      if (!present) continue;
      if (parsed.ordinal > 0) uncertainOrdinal = true;
      const key = `${parsed.kind}:${parsed.ordinal}`;
      if (seen.has(key)) continue;
      seen.add(key);
      targets.push(parsed.kind);
    }
  } else {
    if (incoming.hasVideo) targets.push('video');
    if (incoming.hasAudio) targets.push('audio');
    if (targets.length === 0 && incoming.hasSubtitle) targets.push('subtitle');
  }

  const explicitSplit = (options.demuxSplitChannels ?? []).some((spec) => spec.trim().length > 0);
  const hasSplitFilter = (options.audioFilters ?? []).length > 0;
  const splitUncertain = (explicitSplit || hasSplitFilter) && targets.includes('audio');

  if (targets.length !== 1 || uncertainOrdinal || splitUncertain) {
    return brokenFlow(incoming);
  }

  const target = targets[0];
  if (target === 'video') {
    return { mediaKind: 'video', hasVideo: true, hasAudio: false, hasSubtitle: false, chainBroken: false };
  }
  if (target === 'audio') {
    return { mediaKind: 'audio', hasVideo: false, hasAudio: true, hasSubtitle: false, chainBroken: false };
  }
  return { mediaKind: 'unknown', hasVideo: false, hasAudio: false, hasSubtitle: true, chainBroken: false };
}

/**
 * Computes the flow leaving a single executable node given its incoming flow.
 * @param {WorkflowNode} node - Executable workflow node.
 * @param {WorkflowFlowState} incoming - Flow entering the node.
 * @returns {WorkflowFlowState} Flow leaving the node.
 */
function flowAfterNode(node: ExecutableWorkflowNode, incoming: WorkflowFlowState): WorkflowFlowState {
  const options: ConversionOptions = 'options' in node.data ? node.data.options : {};
  switch (node.kind) {
    case WORKFLOW_KIND.TRANSCODE:
      return transcodeFlow(options, incoming);
    case WORKFLOW_KIND.CUT:
      return cutFlow(options, incoming);
    case WORKFLOW_KIND.REMUX:
      return remuxFlow(options, incoming);
    case WORKFLOW_KIND.DEMUX:
      return demuxFlow(options, incoming);
    case WORKFLOW_KIND.EXTRACT_AUDIO:
      // `conversionOptionsForStep` forces `audio: true, video: false` for extractAudio.
      return {
        mediaKind: 'audio',
        hasVideo: false,
        hasAudio: true,
        hasSubtitle: false,
        chainBroken: incoming.chainBroken,
      };
    case WORKFLOW_KIND.COMPRESS_IMAGE:
      return {
        mediaKind: 'image',
        hasVideo: true,
        hasAudio: false,
        hasSubtitle: false,
        chainBroken: incoming.chainBroken,
      };
  }
}

/**
 * Narrows a workflow node to one the runner can execute.
 * @param {WorkflowNode} node - Node to inspect.
 * @returns {boolean} True when the node's kind is executable.
 */
function isExecutableNode(node: WorkflowNode): node is ExecutableWorkflowNode {
  return isExecutableWorkflowNodeKind(node.kind);
}

/**
 * Folds the executable chain in runner order up to and including `targetId` to
 * find the media flow leaving that node.
 * @param {WorkflowDefinition} definition - Active workflow definition.
 * @param {string} targetId - Id of the node whose output flow is needed.
 * @param {WorkflowFlowState} baseFlow - Flow entering the first executable node.
 * @returns {WorkflowFlowState} Flow leaving `targetId` (or the chain end fallback).
 */
function flowAfterChainNode(definition: WorkflowDefinition, targetId: string, baseFlow: WorkflowFlowState): WorkflowFlowState {
  const chain = workflowOperationChain(definition);
  const byId = new Map(definition.graph.nodes.map((node) => [node.id, node]));
  let current = baseFlow;
  for (const id of chain) {
    const node = byId.get(id);
    if (!node || !isExecutableNode(node)) continue;
    current = flowAfterNode(node, current);
    if (id === targetId) return current;
  }
  return current;
}

/**
 * Finds the node immediately feeding `selected` in execution order so palette
 * additions (which are spliced before `output`) match what feeds that position.
 * @param {WorkflowDefinition} definition - Active workflow definition.
 * @param {WorkflowNode} selected - Selected node (typically the output node).
 * @returns {WorkflowNode | undefined} The node whose output reaches the insertion point.
 */
function insertionPredecessor(definition: WorkflowDefinition, selected: WorkflowNode): WorkflowNode | undefined {
  const byId = new Map(definition.graph.nodes.map((node) => [node.id, node]));
  const chain = workflowOperationChain(definition);
  const directSourceIds = new Set((definition.graph.edges ?? []).filter((edge) => edge.target === selected.id).map((edge) => edge.source));

  for (let index = chain.length - 1; index >= 0; index -= 1) {
    const id = chain[index];
    if (directSourceIds.has(id)) return byId.get(id);
  }

  const directNode = definition.graph.nodes.find((node) => directSourceIds.has(node.id));
  if (directNode) return directNode;

  const lastChainId = chain[chain.length - 1];
  if (lastChainId) return byId.get(lastChainId);
  return definition.graph.nodes.find((node) => node.kind === WORKFLOW_KIND.INPUT);
}

/**
 * Returns the node kinds that should be offered in the node palette for the
 * current selection and detected/input media kind.
 *
 * - Nothing selected: legacy input-media-kind filtering (keeps `input` and
 *   `output` available, filters operations by input media kind).
 * - `input` selected: every kind except `input`, filtered for the input media.
 * - `compressImage` selected: `compressImage` and `output` only.
 * - `extractAudio` (or any audio-only result) selected: `output` only.
 * - Other operations: kinds that can consume the step's output (e.g. Remux with
 *   video-only maps drops `extractAudio`; Demux selecting multiple streams only
 *   offers `output` because no single intermediate file is produced).
 * - `output` selected: kinds that can be inserted between its predecessor and
 *   itself (never `input` or another `output`).
 * @param {WorkflowDefinition | null | undefined} definition - Active workflow definition.
 * @param {string | null | undefined} selectedNodeId - Currently selected node id, if any.
 * @param {WorkflowMediaKind | null} [detectedMediaKind] - Probed input media kind, if known.
 * @returns {WorkflowNodeKind[]} Palette node kinds in canonical order.
 */
export function workflowPaletteNodeKinds(
  definition: WorkflowDefinition | null | undefined,
  selectedNodeId: string | null | undefined,
  detectedMediaKind?: WorkflowMediaKind | null,
): WorkflowNodeKind[] {
  const inputNode = definition?.graph.nodes.find((node) => node.kind === WORKFLOW_KIND.INPUT);
  const inputMediaKind: WorkflowMediaKind =
    inputNode?.data.kind === WORKFLOW_KIND.INPUT ? (inputNode.data.mediaKind ?? 'unknown') : 'unknown';
  const effectiveMediaKind: WorkflowMediaKind = detectedMediaKind && detectedMediaKind !== 'unknown' ? detectedMediaKind : inputMediaKind;

  const selected = selectedNodeId ? definition?.graph.nodes.find((node) => node.id === selectedNodeId) : undefined;

  if (!definition || !selected) {
    return legacyPaletteKinds(effectiveMediaKind);
  }

  if (selected.kind === WORKFLOW_KIND.OUTPUT) {
    const predecessor = insertionPredecessor(definition, selected);
    if (!predecessor || predecessor.kind === WORKFLOW_KIND.INPUT) {
      return inputSuccessors(effectiveMediaKind).filter((kind) => kind !== WORKFLOW_KIND.OUTPUT);
    }
    const after = flowAfterChainNode(definition, predecessor.id, flowForInputMediaKind(effectiveMediaKind));
    return flowSuccessors(after, effectiveMediaKind).filter((kind) => kind !== WORKFLOW_KIND.OUTPUT);
  }

  if (selected.kind === WORKFLOW_KIND.INPUT || !isExecutableWorkflowNodeKind(selected.kind)) {
    return inputSuccessors(effectiveMediaKind);
  }

  const after = flowAfterChainNode(definition, selected.id, flowForInputMediaKind(effectiveMediaKind));

  if (selected.kind === WORKFLOW_KIND.COMPRESS_IMAGE) {
    if (after.chainBroken) return pickCanonical([WORKFLOW_KIND.OUTPUT]);
    return pickCanonical([WORKFLOW_KIND.COMPRESS_IMAGE, WORKFLOW_KIND.OUTPUT]);
  }

  return flowSuccessors(after, effectiveMediaKind);
}
