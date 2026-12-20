/**
 * @fileoverview Maps workflow Remux/Demux node options onto the same
 * `ConversionOptions` the standalone Remux/Demux pages produce.
 *
 * The standalone pages build their conversion options through the shared plan
 * builders (`buildRemuxPlan`, `optionsForDemuxTarget`); a workflow node stores
 * the raw settings instead, so the same mapping is applied here before the
 * step runs. Without it the workflow executor's blanket `copy: true` silently
 * ignored video filters, added-track codecs, the lossless audio-sync trick,
 * and the per-kind demux targets.
 */

import { buildRemuxPlan } from '../remux-utils';
import { DEFAULT_VIDEO_ENCODERS, getExtension } from '../codec-containers';
import { DEMUX_CHANNEL_SPLIT_FILTER } from '../transcoder-constants';
import type { ConversionOptions, RemuxInput } from '../types';

/**
 * Extracts the stream kind of a `-map` spec (`0:v:0` -> video, `0:a:1` ->
 * audio, `0:s:0` -> subtitle). An untyped spec selects every stream.
 * @param {string} spec - The `-map` spec.
 * @returns {'video' | 'audio' | 'subtitle' | undefined} The selected kind, or undefined for an untyped spec.
 */
function kindOfMapSpec(spec: string): 'video' | 'audio' | 'subtitle' | undefined {
  const kind = /^\d+:([vas])/.exec(spec.trim())?.[1];
  if (kind === 'v') return 'video';
  if (kind === 'a') return 'audio';
  if (kind === 's') return 'subtitle';
  return undefined;
}

/**
 * Determines which stream kinds a demux step selects. An empty selection
 * means "FFmpeg default", which picks the best video and audio stream and no
 * subtitles, so those two kinds are assumed.
 * @param {string[]} map - The step's `-map` specs.
 * @returns {{ video: boolean; audio: boolean; subtitle: boolean }} The selected kinds.
 */
function selectedKinds(map: readonly string[]): { video: boolean; audio: boolean; subtitle: boolean } {
  if (map.length === 0) return { video: true, audio: true, subtitle: false };
  const kinds = { video: false, audio: false, subtitle: false };
  for (const spec of map) {
    const kind = kindOfMapSpec(spec);
    if (kind) kinds[kind] = true;
    else {
      kinds.video = true;
      kinds.audio = true;
      kinds.subtitle = true;
    }
  }
  return kinds;
}

/**
 * Assigns the `-map` spec of every embedded input to that input's own index.
 *
 * The input-index contract of `ConversionOptions` is: the PRIMARY input is
 * `0` and each `additionalInputs` entry consumes the next index (`1..N`) in
 * array order; attachments (MKV/WebM cover art) are attached instead of
 * mapped and therefore consume no index. Without a per-input `-map` spec an
 * embedded file is read but never muxed into the output, so this mirrors what
 * the Remux page does when it adds a subtitle, an audio track, or cover art.
 * @param {RemuxInput[]} entries - The embedded inputs, in array order.
 * @returns {RemuxInput[]} The same entries with their `-map` specs assigned.
 */
function withInputMaps(entries: readonly RemuxInput[]): RemuxInput[] {
  let nextIndex = 1;
  return entries.map((entry) => {
    if (entry.attachment) return { ...entry, map: [] };
    return { ...entry, map: [`${nextIndex++}:0`] };
  });
}

/**
 * Derives the conversion options of a workflow Remux step from its stored
 * settings, using the same plan builder as the Remux page:
 *  - a non-empty video-filter chain flips the step into a re-encode,
 *  - the lossless audio-sync shift is applied as the primary file's re-read,
 *  - the chapters file / source-chapter copy flags are emitted as configured,
 *  - every added subtitle / audio track / cover art is mapped into the output.
 * @param {ConversionOptions} options - The options stored on the Remux node.
 * @param {{ inputPath: string; container: string }} context - The step's input path and target container.
 * @returns {ConversionOptions} The options to run the step with.
 */
export function remuxNodeOptions(options: ConversionOptions, context: { inputPath: string; container: string }): ConversionOptions {
  const plan = buildRemuxPlan({
    input: context.inputPath,
    container: context.container,
    maps: options.map,
    additionalInputs: withInputMaps(options.additionalInputs ?? []),
    chaptersFile: options.chaptersFile,
    copyChapters: options.copyChapters,
    audioSyncSeconds: context.inputPath ? options.audioSyncSeconds : undefined,
    videoFilters: options.videoFilters,
  });
  const next: ConversionOptions = { ...options, ...plan.options };
  // The shift is applied by the plan as a re-read of the primary input, so the
  // raw value must not reach the backend a second time.
  next.audioSyncSeconds = undefined;
  return next;
}

/**
 * Derives the conversion options of a workflow Demux step from its stored
 * settings, mirroring the per-kind targets of the Demux page:
 *  - a kind stays stream-copied unless its target asks for a conversion,
 *  - a video target re-encodes the video with that container's default encoder
 *    (and is the only case where video filters apply),
 *  - splitting audio channels always re-encodes the audio (FLAC by default),
 *  - a subtitle target converts the subtitle stream.
 *
 * A workflow node writes a single output file, so the per-kind targets apply to
 * the streams of that one file instead of to one file per stream, and the video
 * target selects the encoder rather than the output container (the container
 * comes from the workflow's output node).
 * @param {ConversionOptions} options - The options stored on the Demux node.
 * @returns {ConversionOptions} The options to run the step with.
 */
export function demuxNodeOptions(options: ConversionOptions): ConversionOptions {
  const kinds = selectedKinds(options.map ?? []);
  const videoTarget = options.videoCodec?.toLowerCase().replace(/^\./, '');
  const audioTarget = options.audioCodec?.toLowerCase();
  const subtitleTarget = options.subtitleCodec?.toLowerCase();
  const splitChannels = (options.audioFilters ?? []).length > 0 || (options.demuxSplitChannels ?? []).length > 0;
  const videoFilters = options.videoFilters ?? [];

  const convertsVideo = kinds.video && Boolean(videoTarget);
  const convertsAudio = kinds.audio && Boolean(audioTarget || splitChannels);
  const convertsSubtitle = kinds.subtitle && Boolean(subtitleTarget);

  const next: ConversionOptions = { ...options };

  if (!convertsVideo && !convertsAudio && !convertsSubtitle) {
    // Every kind stays a stream copy, so the blanket `-c copy` of the copy mode
    // applies and no per-kind encoder is emitted.
    next.copy = true;
    next.videoCodec = undefined;
    next.audioCodec = undefined;
    next.subtitleCodec = undefined;
    next.videoFilters = undefined;
    return next;
  }

  // One kind converts, so the copy mode is off and every selected kind states
  // its own encoder (an explicit `copy` keeps the other kinds untouched).
  next.copy = false;
  next.videoCodec = convertsVideo ? (DEFAULT_VIDEO_ENCODERS[videoTarget as string] ?? 'libx264') : kinds.video ? 'copy' : undefined;
  next.audioCodec = convertsAudio ? (audioTarget ?? 'flac') : kinds.audio ? 'copy' : undefined;
  next.subtitleCodec = convertsSubtitle ? subtitleTarget : kinds.subtitle ? 'copy' : undefined;
  next.videoFilters = convertsVideo ? videoFilters : undefined;
  if (splitChannels && !next.audioFilters?.length) {
    // The "Split Channels" column marks the streams to split; the mono filter
    // is what turns the selected channels into their own outputs.
    next.audioFilters = [DEMUX_CHANNEL_SPLIT_FILTER];
  }
  return next;
}
