/**
 * @fileoverview Shared helpers for batch queue encoding-option editing.
 *
 * The batch page and the per-job options dialog must compute a job's options
 * and output path identically to add-time code, so these functions centralize
 * that logic:
 *  - {@link buildBatchOptions} mirrors the page's old inline builder, producing
 *    the exact `ConversionOptions` payload for a batch operation.
 *  - {@link inferJobOperation} recovers which batch operation a job was created
 *    under by inspecting its baked options (needed because a job does not store
 *    the operation itself).
 *  - {@link recomputeJobOutput} swaps a queued job's output extension when the
 *    user changes the container/format, only when the new container is actually
 *    compatible with the job's codecs.
 */

import { QueueJob, ConversionOptions, HwAccelMode } from '../../shared/types';
import { BATCH_OPERATIONS, IMAGE_FORMATS } from '../../shared/media-options';
import {
  getAudioCodecContainers,
  getVideoCodecContainer,
  suggestedExtensionForAudioCodec,
  suggestedExtensionForVideoCodec,
} from '../../shared/codec-containers';
import { basename, dirname as getSourceDir, stem as getSourceStem } from './path-utils';
import { effectiveOutputFolder } from './output-path';
import type { BatchEncodingValues, BatchHwSettings } from './types';

export type { BatchEncodingValues, BatchHwSettings };

/**
 * Compares two option records field by field.
 *
 * The records are flat, with at most one array field, so a field-by-field
 * comparison is enough - and unlike a JSON comparison it does not depend on
 * the key order, which differs between the page and the main process.
 * @param {object} left - The first record.
 * @param {object} right - The second record.
 * @returns {boolean} True when both records carry the same values.
 */
export function sameBatchOptions(left: object, right: object): boolean {
  const leftRecord = left as Record<string, unknown>;
  const rightRecord = right as Record<string, unknown>;
  const keys = new Set([...Object.keys(leftRecord), ...Object.keys(rightRecord)]);
  for (const key of keys) {
    const a = leftRecord[key];
    const b = rightRecord[key];
    if (Array.isArray(a) || Array.isArray(b)) {
      if (!Array.isArray(a) || !Array.isArray(b)) return false;
      if (a.length !== b.length) return false;
      if (a.some((value, index) => value !== b[index])) return false;
      continue;
    }
    if (a !== b) return false;
  }
  return true;
}

/**
 * Builds the queued `ConversionOptions` for a batch operation from the shared
 * encoding field values and the hardware-acceleration settings. 'transcode'
 * keeps video and audio codecs plus video/audio bitrate, scale, pixel format,
 * and the ordered video-filter chain; 'extract_audio' keeps only audio (with
 * audio bitrate); 'compress_image' keeps only image encoding (qscale, scale,
 * and rotation, no video/audio codecs). Rotation and mirroring apply to both
 * 'transcode' and 'compress_image'.
 * @param {string} operation - The batch operation value.
 * @param {BatchEncodingValues} values - The shared encoding field values.
 * @param {BatchHwSettings} hw - Current hardware-acceleration settings.
 * @returns {Object} The options payload for the job.
 */
export function buildBatchOptions(
  operation: string,
  values: BatchEncodingValues,
  hw: BatchHwSettings,
): {
  videoCodec?: string;
  audioCodec?: string;
  videoBitrate?: string;
  audioBitrate?: string;
  qscale?: number;
  scale?: string;
  rotate?: ConversionOptions['rotate'];
  flipH?: boolean;
  flipV?: boolean;
  pixelFormat?: string;
  videoFilters?: string[];
  hardwareAcceleration: boolean;
  hwaccelMode: HwAccelMode;
} {
  const { videoCodec, audioCodec, videoBitrate, audioBitrate, quality, scale, rotate, flipH, flipV, pixelFormat, videoFilters } = values;
  const appliesGeometry = operation === 'transcode' || operation === 'compress_image';
  return {
    videoCodec: operation === 'transcode' ? videoCodec : undefined,
    audioCodec: operation === 'transcode' || operation === 'extract_audio' ? audioCodec : undefined,
    videoBitrate: operation === 'transcode' ? videoBitrate || undefined : undefined,
    audioBitrate: operation === 'transcode' || operation === 'extract_audio' ? audioBitrate || undefined : undefined,
    qscale: operation === 'compress_image' && quality ? Number(quality) : undefined,
    scale: appliesGeometry ? scale || undefined : undefined,
    rotate: appliesGeometry ? ((rotate || undefined) as ConversionOptions['rotate']) : undefined,
    flipH: appliesGeometry ? flipH || undefined : undefined,
    flipV: appliesGeometry ? flipV || undefined : undefined,
    pixelFormat: operation === 'transcode' ? pixelFormat : undefined,
    videoFilters: operation === 'transcode' && videoFilters.length > 0 ? videoFilters : undefined,
    hardwareAcceleration: hw.hardwareAcceleration,
    hwaccelMode: hw.hwaccelMode,
  };
}

/**
 * Derives a batch job's output path by inserting the configured suffix before
 * the chosen extension, inside the optional output folder when one is set. The
 * extension is the container value when present, otherwise the per-operation
 * default (audio-codec container for 'extract_audio', the source extension or
 * video-codec container for 'transcode', the source extension otherwise),
 * falling back to 'mp4'.
 * @param {Object} args - Derivation inputs.
 * @param {string} args.file - The source file path.
 * @param {string} args.operation - The batch operation value.
 * @param {string} args.sourceExt - The source file's extension.
 * @param {string} args.container - The shared container/format value.
 * @param {string} args.audioCodec - The shared audio codec value.
 * @param {string} args.videoCodec - The shared video codec value.
 * @param {string} args.outputDir - Per-batch override ('' = global folder, then source-adjacent).
 * @param {string} args.suffix - The name-suffix to insert (e.g. `_encodex_converted`).
 * @returns {string} The computed output path.
 */
export function buildOutputPath(args: {
  file: string;
  operation: string;
  sourceExt: string;
  container: string;
  audioCodec: string;
  videoCodec: string;
  outputDir: string;
  suffix: string;
}): string {
  const { file, operation, sourceExt, container, audioCodec, videoCodec, outputDir, suffix } = args;
  const chosenDir = outputDir || effectiveOutputFolder();
  const sourceDir = chosenDir.length > 0 ? chosenDir.replace(/\\/g, '/').replace(/\/+$/, '') : getSourceDir(file).replace(/\\/g, '/');
  const stem = getSourceStem(file);
  let ext = container;
  if (!ext) {
    if (operation === 'extract_audio') ext = suggestedExtensionForAudioCodec(audioCodec) || sourceExt;
    else if (operation === 'transcode') ext = sourceExt || suggestedExtensionForVideoCodec(videoCodec);
    else ext = sourceExt;
  }
  if (!ext) ext = 'mp4';
  return `${sourceDir ? sourceDir + '/' : ''}${stem}${suffix}.${ext}`;
}

/**
 * Recovers which batch operation a job was created under by inspecting its
 * baked options. A job does not store its operation, so it is inferred from the
 * option markers: a video codec implies 'transcode', audio-only implies
 * 'extract_audio', and an image qscale implies 'compress_image'. Options with
 * none of these markers (e.g. imported jobs with empty options) fall back to the
 * first batch operation ('transcode').
 * @param {ConversionOptions} options - The job's current options.
 * @returns {string} The inferred batch operation value.
 */
export function inferJobOperation(options: ConversionOptions): string {
  if (options.videoCodec) return 'transcode';
  if (options.audioCodec) return 'extract_audio';
  if (options.qscale !== undefined) return 'compress_image';
  return BATCH_OPERATIONS[0].value;
}

/**
 * True when a job's options mark it as a mux-style job: a stream copy
 * (`copy: true`) or a per-stream map.
 *
 * Such a job cannot be expressed by the batch queue's encoding panel, so its
 * options must survive an edit untouched: rebuilding them from the panel's
 * fields would drop the copy flag or the map and silently turn a lossless
 * stream copy into a re-encode.
 * @param {ConversionOptions} options - The job's current options.
 * @returns {boolean} True when the job is a stream copy or a mapped extraction.
 */
export function isMuxStyleJob(options: ConversionOptions): boolean {
  if (options.copy === true) return true;
  return Array.isArray(options.map) && options.map.length > 0;
}

/**
 * Swaps a queued job's output extension to `container` when that container is
 * compatible with the job's codecs. The current output extension is preserved
 * when the requested container is empty, incompatible with the job's codec, or
 * the job's operation cannot be inferred. Used when the container/format
 * selection changes so already-queued jobs keep their outputs in sync.
 * @param {QueueJob} job - The queued job whose output should be recomputed.
 * @param {string} container - The requested container/format value (no leading
 *   dot; empty keeps the current extension).
 * @returns {string} The updated output path, or the job's current output when
 *   nothing changes.
 */
export function recomputeJobOutput(job: QueueJob, container: string): string {
  if (!container) return job.output;
  const ext = container.replace(/^\./, '');
  const operation = inferJobOperation(job.options);
  if (operation === 'compress_image') {
    if (!IMAGE_FORMATS.some((f) => f.value === ext)) return job.output;
  } else if (job.options.videoCodec) {
    if (!getVideoCodecContainer(job.options.videoCodec).containers.includes(ext)) return job.output;
  } else if (job.options.audioCodec) {
    if (!getAudioCodecContainers(job.options.audioCodec).includes(ext)) return job.output;
  } else {
    return job.output;
  }
  const base = job.output.replace(/\.[^/\\]*$/, '');
  if (base === job.output) return job.output;
  return `${base}.${ext}`;
}

/**
 * Moves a queued job's output path into the given output directory. An empty
 * override resolves through the global output folder, and only falls back to
 * source-adjacent when no global folder is configured. The job's output basename
 * (filename including extension and suffix) is preserved; only the parent
 * directory changes. Used when the batch output folder setting changes so
 * queued jobs follow the new directory before the batch starts.
 * @param {QueueJob} job - The queued job whose output should be recomputed.
 * @param {string} outputDir - The new override; empty means the global folder.
 * @returns {string} The updated output path, or the job's current output when
 *   the target directory already matches.
 */
export function recomputeJobOutputDir(job: QueueJob, outputDir: string): string {
  const chosenDir = outputDir || effectiveOutputFolder();
  const targetDir = chosenDir.length > 0 ? chosenDir.replace(/\\/g, '/').replace(/\/+$/, '') : getSourceDir(job.input).replace(/\\/g, '/');
  const currentDir = getSourceDir(job.output).replace(/\\/g, '/');
  if (targetDir === currentDir) return job.output;
  return `${targetDir}/${basename(job.output)}`;
}
