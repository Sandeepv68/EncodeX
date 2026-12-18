/**
 * @fileoverview Maps workflow operation nodes to safe transcoder executions.
 */

import { EventEmitter } from 'events';
import { createTranscoder } from '../transcoders/factory';
import { isConversionOptionsLike } from '../../shared/mux-queue-guards';
import { createError, ErrorCode, ERROR_MESSAGES } from '../../shared/errors';
import { getExtension } from '../../shared/codec-containers';
import type { ConversionOptions, ConversionProgress } from '../../shared/types';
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

/** Runs one workflow step through the injected transcoder factory. */
export function executeWorkflowStep(
  step: WorkflowStep,
  inputPath: string,
  onProgress: (progress: ConversionProgress) => void,
  transcoderFactory: WorkflowTranscoderFactory = createTranscoder,
): WorkflowStepExecution {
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
