import { describe, expect, it, vi } from 'vitest';
import { EventEmitter } from 'events';
import { conversionOptionsForStep, executeWorkflowStep } from '../step-executors';
import type { WorkflowStep } from '../../../shared/workflows/types';
import type { ConversionProgress } from '../../../shared/types';
import type { ITranscoder } from '../../transcoders/types';

function step(kind: WorkflowStep['kind'], options: Record<string, unknown> = {}): WorkflowStep {
  return {
    nodeId: 'n1',
    kind,
    backend: 'FFMPEG',
    inputRef: '{{previous.output}}',
    outputPath: '/out',
    options,
  };
}

function fakeTranscoder(emitter: EventEmitter, convertError?: unknown): ITranscoder {
  return {
    getInfo: async () => ({}) as never,
    convert: () => {
      if (convertError !== undefined) throw convertError;
      return emitter;
    },
    cancel: vi.fn(),
    pause: vi.fn(),
    resume: vi.fn(),
    getType: () => 'FFMPEG',
  };
}

describe('workflow step executors', () => {
  it('rejects invalid and unsupported step options', () => {
    expect(() => conversionOptionsForStep(step('transcode', null as never))).toThrow();
    expect(() => conversionOptionsForStep(step('transcode', { videoCodec: 1 as never }))).toThrow();
  });

  it('normalizes conversion options for each executable operation', () => {
    expect(conversionOptionsForStep(step('cut', { videoCodec: 'x' }))).toEqual({ videoCodec: 'x' });
    expect(conversionOptionsForStep(step('extractAudio', {}))).toEqual({
      audio: true,
      video: false,
      copy: false,
      audioCodec: 'mp3',
    });
    expect(conversionOptionsForStep(step('extractAudio', { audioCodec: 'aac' }))).toEqual({
      audioCodec: 'aac',
      audio: true,
      video: false,
      copy: false,
    });
    expect(conversionOptionsForStep(step('remux', {}))).toMatchObject({ copy: true });
    expect(conversionOptionsForStep(step('demux', {}))).toEqual({ copy: true });
    expect(conversionOptionsForStep(step('compressImage', {}))).toEqual({ video: false, audio: false });
  });

  it('maps remux node settings onto the remux page plan', () => {
    const options = conversionOptionsForStep(
      step('remux', {
        map: ['0:v:0', '0:a:0'],
        additionalInputs: [{ path: '/subs.srt', map: [], codec: 'subrip' }],
        copyChapters: false,
        videoFilters: ['fps=30'],
      }),
      '/in.mkv',
    );

    // A video-filter chain forces the re-encode the Remux page performs.
    expect(options.copy).toBe(false);
    expect(options.videoFilters).toEqual(['fps=30']);
    expect(options.copyChapters).toBe(false);
    // The added subtitle is mapped into the output as the first extra input.
    expect(options.additionalInputs).toEqual([{ path: '/subs.srt', map: ['1:0'], codec: 'subrip' }]);
  });

  it('maps demux node settings onto the demux page targets', () => {
    const options = conversionOptionsForStep(step('demux', { map: ['0:v:0', '0:a:0'], videoCodec: 'mkv', audioCodec: 'mp3' }));

    expect(options.copy).toBe(false);
    expect(options.videoCodec).toBe('libx264');
    expect(options.audioCodec).toBe('mp3');
  });

  it('converts synchronous and emitted non-Error failures into Error instances', async () => {
    expect(() => executeWorkflowStep(step('transcode'), '/in', vi.fn(), () => fakeTranscoder(new EventEmitter(), 'bad'))).toThrow('bad');

    const emitter = new EventEmitter();
    const execution = executeWorkflowStep(step('transcode'), '/in', vi.fn(), () => fakeTranscoder(emitter));
    const rejected = expect(execution.promise).rejects.toThrow('bad');
    emitter.emit('error', 'bad');
    await rejected;
  });

  it('ignores progress after settlement and cancels through the transcoder', async () => {
    const emitter = new EventEmitter();
    const cancel = vi.fn();
    const onProgress = vi.fn();
    const transcoder = fakeTranscoder(emitter, undefined);
    transcoder.cancel = cancel;
    const execution = executeWorkflowStep(step('transcode'), '/in', onProgress, () => transcoder);

    emitter.emit('end');
    emitter.emit('progress', { percent: 50 } as ConversionProgress);
    execution.cancel();

    await execution.promise;
    expect(onProgress).not.toHaveBeenCalled();
    expect(cancel).toHaveBeenCalledTimes(1);
  });
});
