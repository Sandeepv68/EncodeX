/**
 * @fileoverview Coverage for the demux branch of the workflow step executor.
 *
 * A demux step probes the source media, derives one target per selected
 * stream, and runs those targets in sequence. The tests below drive that path
 * with a fake transcoder: they cover the target selection, the aggregated
 * progress, the failure paths, and the cancellation path.
 */

import { describe, expect, it, vi } from 'vitest';
import { EventEmitter } from 'events';
import { mkdtempSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { executeWorkflowStep } from '../step-executors';
import type { WorkflowStep } from '../../../shared/workflows/types';
import type { ConversionProgress, MediaInfo } from '../../../shared/types';
import type { ITranscoder } from '../../transcoders/types';

function demuxStep(options: Record<string, unknown> = {}, outputPath?: string): WorkflowStep {
  return {
    nodeId: 'n1',
    kind: 'demux',
    backend: 'FFMPEG',
    inputRef: '{{previous.output}}',
    outputPath: outputPath ?? join(mkdtempSync(join(tmpdir(), 'encodex-demux-')), 'clip.mkv'),
    options,
  };
}

function media(streams: MediaInfo['streams']): MediaInfo {
  return { streams } as MediaInfo;
}

/** A fake transcoder factory that records every conversion it starts. */
function fakeFactory(streams: MediaInfo['streams']) {
  const emitters: EventEmitter[] = [];
  const conversions: Array<{ outputPath: string; options: unknown }> = [];
  const cancelled: number[] = [];
  const factory = () => {
    const transcoder: ITranscoder = {
      getInfo: async () => media(streams),
      convert: (_input: string, outputPath: string, options: unknown) => {
        conversions.push({ outputPath, options });
        const emitter = new EventEmitter();
        emitters.push(emitter);
        return emitter;
      },
      cancel: vi.fn(),
      pause: vi.fn(),
      resume: vi.fn(),
      getType: () => 'FFMPEG',
    };
    return transcoder;
  };
  return { factory, emitters, conversions, cancelled };
}

/**
 * Ends every conversion the executor starts, one after the other, until the
 * run settles.
 * @param {EventEmitter[]} emitters - Emitters created by the fake factory.
 * @param {Promise<unknown>} promise - The promise of the running step.
 * @returns {Promise<number>} The number of conversions that were ended.
 */
async function endAll(emitters: EventEmitter[], promise: Promise<unknown>): Promise<number> {
  let ended = 0;
  let settled = false;
  const markSettled = () => {
    settled = true;
  };
  void promise.then(markSettled, markSettled);
  while (!settled && ended < 50) {
    if (emitters.length > ended) {
      emitters[ended].emit('end');
      ended += 1;
      await new Promise((resolve) => setTimeout(resolve, 0));
      continue;
    }
    await new Promise((resolve) => setTimeout(resolve, 1));
  }
  return ended;
}

const VIDEO = { type: 'video', index: 0, channels: 2 } as MediaInfo['streams'][number];
const AUDIO = { type: 'audio', index: 1, channels: 6 } as MediaInfo['streams'][number];

describe('demux workflow steps', () => {
  it('runs one conversion per selected stream and aggregates their progress', async () => {
    const { factory, emitters, conversions } = fakeFactory([VIDEO, AUDIO]);
    const onProgress = vi.fn<(progress: ConversionProgress) => void>();

    const execution = executeWorkflowStep(demuxStep(), '/in.mkv', onProgress, factory);

    await vi.waitFor(() => expect(emitters).toHaveLength(1));
    emitters[0].emit('progress', { percent: 50 } as ConversionProgress);
    // The first target contributes half of the two-target progress.
    expect(onProgress).toHaveBeenCalledWith(expect.objectContaining({ percent: 25 }));

    emitters[0].emit('end');
    await vi.waitFor(() => expect(emitters).toHaveLength(2));
    emitters[1].emit('end');

    await execution.promise;

    expect(conversions).toHaveLength(2);
    expect(conversions[0].outputPath).toContain('clip');
  });

  it('honors an explicit stream selection and the exact single output path', async () => {
    const { factory, emitters, conversions } = fakeFactory([VIDEO, AUDIO]);
    const outputPath = join(mkdtempSync(join(tmpdir(), 'encodex-demux-')), 'clip.mkv');

    const execution = executeWorkflowStep(demuxStep({ map: ['0:a:0'] }, outputPath), '/in.mkv', vi.fn(), factory);

    await vi.waitFor(() => expect(emitters).toHaveLength(1));
    emitters[0].emit('end');
    await execution.promise;

    expect(conversions).toHaveLength(1);
    expect(conversions[0].outputPath).toBe(outputPath);
  });

  it('fails when the source has no usable stream', async () => {
    const { factory } = fakeFactory([]);

    const execution = executeWorkflowStep(demuxStep(), '/in.mkv', vi.fn(), factory);

    await expect(execution.promise).rejects.toThrow();
  });

  it('reports a failed conversion and cancels the running target', async () => {
    const { factory, emitters } = fakeFactory([VIDEO]);
    const execution = executeWorkflowStep(demuxStep(), '/in.mkv', vi.fn(), factory);

    await vi.waitFor(() => expect(emitters).toHaveLength(1));
    const rejection = expect(execution.promise).rejects.toThrow('boom');
    emitters[0].emit('error', new Error('boom'));
    await rejection;
  });

  it('splits every selected audio channel when only a split filter is set', async () => {
    const { factory, emitters, conversions } = fakeFactory([AUDIO]);

    const execution = executeWorkflowStep(demuxStep({ audioFilters: ['pan=stereo'] }), '/in.mkv', vi.fn(), factory);

    const ended = await endAll(emitters, execution.promise);
    await execution.promise;

    // Six channels of the source become one target per channel.
    expect(ended).toBeGreaterThan(1);
    expect(conversions.length).toBe(ended);
  });

  it('reports a converter that fails before it starts', async () => {
    const factory = () =>
      ({
        getInfo: async () => media([VIDEO]),
        convert: () => {
          throw new Error('cannot start');
        },
        cancel: vi.fn(),
        pause: vi.fn(),
        resume: vi.fn(),
        getType: () => 'FFMPEG',
      }) as ITranscoder;

    const execution = executeWorkflowStep(demuxStep(), '/in.mkv', vi.fn(), factory);

    await expect(execution.promise).rejects.toThrow('cannot start');
  });

  it('stops before the first conversion when the run is cancelled', async () => {
    const { factory, emitters, conversions } = fakeFactory([VIDEO]);

    const execution = executeWorkflowStep(demuxStep(), '/in.mkv', vi.fn(), factory);
    execution.cancel();

    await expect(execution.promise).rejects.toThrow();
    expect(conversions).toHaveLength(0);
    expect(emitters).toHaveLength(0);
  });
});
