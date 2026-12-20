/**
 * @fileoverview Coverage for the workflow Remux/Demux option mapping onto the
 * conversion options the standalone Remux/Demux pages produce.
 */

import { describe, expect, it } from 'vitest';
import { demuxNodeOptions, remuxNodeOptions } from '../mux-options';

describe('workflow mux option mapping', () => {
  it('keeps a remux step a stream copy when nothing converts', () => {
    const options = remuxNodeOptions({ map: ['0:v:0', '0:a:0'] }, { inputPath: '/in.mkv', container: 'mkv' });

    expect(options.copy).toBe(true);
    expect(options.map).toEqual(['0:v:0', '0:a:0']);
    expect(options.copyChapters).toBe(true);
  });

  it('re-encodes a remux step when video filters are set', () => {
    const options = remuxNodeOptions({ videoFilters: ['fps=30'] }, { inputPath: '/in.mkv', container: 'mkv' });

    expect(options.copy).toBe(false);
    expect(options.videoFilters).toEqual(['fps=30']);
  });

  it('maps every added track into the remux output', () => {
    const options = remuxNodeOptions(
      {
        additionalInputs: [
          { path: '/subs.srt', map: [], codec: 'subrip' },
          { path: '/extra.m4a', map: [], codec: 'copy' },
          { path: '/art.png', map: [], attachment: true },
        ],
      },
      { inputPath: '/in.mkv', container: 'mkv' },
    );

    expect(options.additionalInputs).toEqual([
      { path: '/subs.srt', map: ['1:0'], codec: 'subrip' },
      { path: '/extra.m4a', map: ['2:0'], codec: 'copy' },
      { path: '/art.png', map: [], attachment: true },
    ]);
  });

  it('applies the lossless audio-sync shift as a re-read of the input', () => {
    const options = remuxNodeOptions({ map: ['0:v:0', '0:a:0'], audioSyncSeconds: 0.5 }, { inputPath: '/in.mkv', container: 'mkv' });

    expect(options.audioSyncSeconds).toBeUndefined();
    expect(options.map).toEqual(['0:v:0']);
    expect(options.additionalInputs).toEqual([{ path: '/in.mkv', map: ['1:a:0'], syncOffsetSeconds: 0.5 }]);
    expect(options.extraArgs).toEqual(['-c:a', 'copy']);
  });

  it('keeps a demux step a stream copy while every target is copy', () => {
    const options = demuxNodeOptions({ map: ['0:v:0', '0:a:0'] });

    expect(options.copy).toBe(true);
    expect(options.videoCodec).toBeUndefined();
    expect(options.audioCodec).toBeUndefined();
  });

  it('converts only the demux kinds that have a target', () => {
    const options = demuxNodeOptions({ map: ['0:v:0', '0:a:0'], audioCodec: 'mp3' });

    expect(options.copy).toBe(false);
    expect(options.audioCodec).toBe('mp3');
    expect(options.videoCodec).toBe('copy');
  });

  it('re-encodes demux video with the target container encoder and applies the filters', () => {
    const options = demuxNodeOptions({ map: ['0:v:0'], videoCodec: 'webm', videoFilters: ['fps=30'] });

    expect(options.copy).toBe(false);
    expect(options.videoCodec).toBe('libvpx-vp9');
    expect(options.videoFilters).toEqual(['fps=30']);
  });

  it('drops the demux filters when the video stream stays a copy', () => {
    const options = demuxNodeOptions({ map: ['0:v:0'], audioCodec: 'flac', videoFilters: ['fps=30'] });

    expect(options.videoFilters).toBeUndefined();
  });

  it('re-encodes split demux audio even without an audio target', () => {
    const options = demuxNodeOptions({ map: ['0:a:0'], audioFilters: ['pan=mono|c0=c0'] });

    expect(options.copy).toBe(false);
    expect(options.audioCodec).toBe('flac');
    expect(options.audioFilters).toEqual(['pan=mono|c0=c0']);
  });

  it('re-encodes demux audio for a stream selected in the split channels column', () => {
    const options = demuxNodeOptions({ map: ['0:a:0'], demuxSplitChannels: ['0:a:0'] });

    expect(options.copy).toBe(false);
    expect(options.audioCodec).toBe('flac');
    expect(options.audioFilters).toEqual(['pan=mono|c0=c0']);
  });

  it('treats an untyped demux map spec as selecting every stream kind', () => {
    const options = demuxNodeOptions({ map: ['0'] });

    expect(options.copy).toBe(true);
    expect(options.videoCodec).toBeUndefined();
    expect(options.audioCodec).toBeUndefined();
    expect(options.subtitleCodec).toBeUndefined();
  });

  it('ignores unknown demux map spec kinds without selecting them', () => {
    const options = demuxNodeOptions({ map: ['0:d:0'] });

    expect(options.copy).toBe(true);
  });
});
