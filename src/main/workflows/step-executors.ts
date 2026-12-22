/**
 * @fileoverview Maps workflow operation nodes to safe transcoder executions.
 */

import { EventEmitter } from 'events';
import { basename, dirname, extname, join } from 'path';
import { createTranscoder } from '../transcoders/factory';
import { isConversionOptionsLike } from '../../shared/mux-queue-guards';
import { createError, ErrorCode, ERROR_MESSAGES, cancelledError } from '../../shared/errors';
import { buildDemuxTargets, getExtension } from '../../shared/codec-containers';
import { ensureOutputDirectory } from '../fs/ensure-output-dir';
import { optionsForDemuxTarget } from '../../shared/demux-utils';
import { aggregateProgress } from '../queue/mux-job-runner';
import type { ConversionOptions, ConversionProgress, MediaInfo } from '../../shared/types';
import type { WorkflowStep } from '../../shared/workflows/types';
import { demuxNodeOptions, remuxNodeOptions } from '../../shared/workflows/mux-options';
import type { WorkflowStepExecution, WorkflowTranscoderFactory } from './types';

function defaultAudioCodec(options: ConversionOptions): string | undefined {
  return options.audioCodec ?? 'mp3';
}

/**
 * Converts an workflow step into safe ConversionOptions for the backend.
 * @param {WorkflowStep} step - The step to convert.
 * @param {string} [inputPath] - Absolute path of the step's input file, used by the remux audio-sync shift.
 * @returns {ConversionOptions} The options to run the step with.
 */
export function conversionOptionsForStep(step: WorkflowStep, inputPath = ''): ConversionOptions {
  if (!isConversionOptionsLike(step.options)) {
    throw createError(ErrorCode.INVALID_FORMAT, ERROR_MESSAGES.INVALID_FORMAT, `Step ${step.nodeId} has invalid options`);
  }
  const options: ConversionOptions = { ...step.options };

  switch (step.kind) {
    case 'transcode':
    case 'cut':
      return options;
    case 'extractAudio':
      return {
        ...options,
        audio: true,
        video: false,
        copy: false,
        audioCodec: defaultAudioCodec(options),
      };
    case 'remux':
      return remuxNodeOptions(options, { inputPath, container: getExtension(step.outputPath) });
    case 'demux':
      return demuxNodeOptions(options);
    case 'compressImage':
      return {
        ...options,
        video: false,
        audio: false,
      };
    default:
      throw createError(ErrorCode.INVALID_FORMAT, ERROR_MESSAGES.INVALID_FORMAT, `Unsupported workflow step kind: ${step.kind}`);
  }
}

function toError(err: unknown): Error {
  return err instanceof Error ? err : new Error(String(err));
}

function isCancelled(err: unknown): boolean {
  return typeof err === 'object' && err !== null && (err as { code?: string }).code === ErrorCode.CANCELLED;
}

async function probeStreams(inputPath: string, factory: WorkflowTranscoderFactory, backend: WorkflowStep['backend']): Promise<MediaInfo> {
  const transcoder = factory(backend ?? 'FFMPEG');
  return transcoder.getInfo(inputPath);
}

function splitChannelIndexSet(options: ConversionOptions, selectedStreams: MediaInfo['streams'] = []): ReadonlySet<number> {
  const explicit = (options.demuxSplitChannels ?? []).map((spec) => spec.trim()).filter(Boolean);
  const specs = new Set(explicit);
  const hasSplitFilter = (options.audioFilters ?? []).length > 0;
  if (specs.size === 0 && !hasSplitFilter) return new Set<number>();

  const result = new Set<number>();
  const kindCounts: Record<string, number> = { video: 0, audio: 0, subtitle: 0 };
  for (const stream of selectedStreams) {
    const ordinal = kindCounts[stream.type] ?? 0;
    kindCounts[stream.type] = ordinal + 1;
    const spec = `0:${stream.type[0]}:${ordinal}`;
    if (specs.has(spec)) result.add(stream.index);
  }

  // Legacy/fallback: split filter enabled but no explicit per-stream specs means split all selected audio.
  if (result.size === 0 && hasSplitFilter) {
    for (const stream of selectedStreams) {
      if (stream.type === 'audio' && (stream.channels ?? 0) > 1) result.add(stream.index);
    }
  }
  return result;
}

function buildDemuxStepTargets(step: WorkflowStep, inputPath: string, media: MediaInfo) {
  const options = conversionOptionsForStep(step, inputPath);
  const streams = (media.streams ?? []).filter((stream) => !stream.disposition?.includes('attached_pic'));
  const selectedSpecs = (options.map ?? []).map((spec) => spec.trim()).filter(Boolean);
  const selected =
    selectedSpecs.length > 0
      ? selectedSpecs
          .map((spec) => {
            const match = /^0:([vas])(?::(\d+))?$/.exec(spec);
            if (!match) return undefined;
            const kind = match[1] === 'v' ? 'video' : match[1] === 'a' ? 'audio' : 'subtitle';
            const ordinal = match[2] ? Number(match[2]) : 0;
            const ofKind = streams.filter((stream) => stream.type === kind);
            return ofKind[ordinal];
          })
          .filter((stream): stream is NonNullable<typeof stream> => Boolean(stream))
      : (() => {
          const firstVideo = streams.find((stream) => stream.type === 'video');
          const firstAudio = streams.find((stream) => stream.type === 'audio');
          const picks = [firstVideo, firstAudio].filter(Boolean) as NonNullable<typeof firstVideo>[];
          return picks.length > 0 ? picks : streams;
        })();

  const uniqueSelected = selected.filter((stream, index) => selected.indexOf(stream) === index);
  const split = splitChannelIndexSet(step.options as ConversionOptions, uniqueSelected);
  const ext = extname(step.outputPath);
  const base = basename(step.outputPath, ext) || 'demux';
  const outDir = dirname(step.outputPath) || '.';

  const targets = buildDemuxTargets(inputPath, base, uniqueSelected, step.options as ConversionOptions, split).map((target) => ({
    ...target,
    output: join(outDir, target.output),
  }));

  // Single demux output should honor the exact workflow output path.
  if (targets.length === 1) {
    return [{ ...targets[0], output: step.outputPath }];
  }
  return targets;
}

function runOne(
  backend: WorkflowStep['backend'],
  inputPath: string,
  outputPath: string,
  options: ConversionOptions,
  onProgress: (progress: ConversionProgress) => void,
  transcoderFactory: WorkflowTranscoderFactory,
): WorkflowStepExecution {
  const transcoder = transcoderFactory(backend ?? 'FFMPEG');
  let emitter: EventEmitter;
  try {
    emitter = transcoder.convert(inputPath, outputPath, options);
  } catch (err) {
    throw toError(err);
  }

  const promise = new Promise<void>((resolve, reject) => {
    let settled = false;
    emitter.on('progress', (progress: ConversionProgress) => {
      if (!settled) onProgress(progress);
    });
    emitter.on('error', (err: unknown) => {
      if (settled) return;
      settled = true;
      reject(toError(err));
    });
    emitter.on('end', () => {
      if (settled) return;
      settled = true;
      resolve();
    });
  });

  return { promise, cancel: () => transcoder.cancel() };
}

function executeDemuxWorkflowStep(
  step: WorkflowStep,
  inputPath: string,
  onProgress: (progress: ConversionProgress) => void,
  transcoderFactory: WorkflowTranscoderFactory,
): WorkflowStepExecution {
  let currentCancel: (() => void) | undefined;
  let cancelled = false;

  const promise = (async () => {
    const media = await probeStreams(inputPath, transcoderFactory, step.backend);
    const targets = buildDemuxStepTargets(step, inputPath, media);
    if (targets.length === 0) {
      throw createError(ErrorCode.STREAM_NOT_FOUND, ERROR_MESSAGES.STREAM_NOT_FOUND, `No demux targets for ${step.nodeId}`);
    }

    for (let index = 0; index < targets.length; index += 1) {
      if (cancelled) throw cancelledError();
      const target = targets[index];
      ensureOutputDirectory(target.output);
      const options = optionsForDemuxTarget(target);
      const execution = runOne(
        step.backend,
        inputPath,
        target.output,
        options,
        (progress) => {
          onProgress({ ...progress, percent: aggregateProgress(index, targets.length, progress.percent ?? 0) });
        },
        transcoderFactory,
      );
      currentCancel = execution.cancel;
      try {
        await execution.promise;
      } catch (err) {
        if (cancelled || isCancelled(err)) throw cancelledError();
        throw toError(err);
      } finally {
        if (currentCancel === execution.cancel) currentCancel = undefined;
      }
    }
  })();

  return {
    promise,
    cancel: () => {
      cancelled = true;
      currentCancel?.();
    },
  };
}

/** Runs one workflow step through the injected transcoder factory. */
export function executeWorkflowStep(
  step: WorkflowStep,
  inputPath: string,
  onProgress: (progress: ConversionProgress) => void,
  transcoderFactory: WorkflowTranscoderFactory = createTranscoder,
): WorkflowStepExecution {
  if (step.kind === 'demux') {
    return executeDemuxWorkflowStep(step, inputPath, onProgress, transcoderFactory);
  }

  const backend = step.backend ?? 'FFMPEG';
  const transcoder = transcoderFactory(backend);
  const options = conversionOptionsForStep(step, inputPath);
  let emitter: EventEmitter;

  try {
    emitter = transcoder.convert(inputPath, step.outputPath, options);
  } catch (err) {
    throw err instanceof Error ? err : new Error(String(err));
  }

  const promise = new Promise<void>((resolve, reject) => {
    let settled = false;
    emitter.on('progress', (progress: ConversionProgress) => {
      if (!settled) onProgress(progress);
    });
    emitter.on('error', (err: unknown) => {
      if (settled) return;
      settled = true;
      reject(err instanceof Error ? err : new Error(String(err)));
    });
    emitter.on('end', () => {
      if (settled) return;
      settled = true;
      resolve();
    });
  });

  return { promise, cancel: () => transcoder.cancel() };
}
