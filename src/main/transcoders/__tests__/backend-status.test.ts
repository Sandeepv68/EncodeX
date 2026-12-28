import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TRANSCODER_COMMANDS } from '../../../shared/transcoder-constants';

const { spawnSyncMock, resolveBundledFfmpegMock, resolveBundledFfprobeMock } = vi.hoisted(() => ({
  spawnSyncMock: vi.fn(),
  resolveBundledFfmpegMock: vi.fn(),
  resolveBundledFfprobeMock: vi.fn(),
}));

vi.mock('child_process', () => ({
  spawnSync: spawnSyncMock,
  default: { spawnSync: spawnSyncMock },
}));

vi.mock('../../media-binaries', () => ({
  resolveBundledFfmpeg: resolveBundledFfmpegMock,
  resolveBundledFfprobe: resolveBundledFfprobeMock,
}));

const { getTranscoderBackendStatuses } = await import('../backend-status');

/**
 * Makes the PATH lookup resolve the given commands to the given paths.
 * @param {Record<string, string>} resolved - Command name to absolute path.
 * @returns {void}
 */
function resolveOnPathMock(resolved: Record<string, string>): void {
  spawnSyncMock.mockImplementation((_lookup: string, args: string[]) => {
    const hit = resolved[args[0]];
    return hit ? { status: 0, stdout: `${hit}\n` } : { status: 1, stdout: '' };
  });
}

describe('getTranscoderBackendStatuses', () => {
  beforeEach(() => {
    spawnSyncMock.mockReset();
    resolveBundledFfmpegMock.mockReset();
    resolveBundledFfprobeMock.mockReset();
    resolveBundledFfmpegMock.mockReturnValue(null);
    resolveBundledFfprobeMock.mockReturnValue(null);
    resolveOnPathMock({});
  });

  it('reports the bundled FFmpeg binaries for both FFmpeg-backed cores', () => {
    resolveBundledFfmpegMock.mockReturnValue('/app/resources/ffmpeg-static/ffmpeg');
    resolveBundledFfprobeMock.mockReturnValue('/app/resources/ffprobe-static/bin/ffprobe');

    const statuses = getTranscoderBackendStatuses();

    expect(statuses.map((status) => status.type)).toEqual(['FFMPEG', 'FFTOOL', 'BMF']);
    expect(statuses[0]).toEqual({
      type: 'FFMPEG',
      available: true,
      missing: [],
      binaries: [
        { command: TRANSCODER_COMMANDS.FFMPEG, path: '/app/resources/ffmpeg-static/ffmpeg', source: 'bundled' },
        { command: TRANSCODER_COMMANDS.FFPROBE, path: '/app/resources/ffprobe-static/bin/ffprobe', source: 'bundled' },
      ],
    });
    expect(statuses[1].available).toBe(true);
  });

  it('falls back to the system PATH when nothing is bundled', () => {
    resolveOnPathMock({ ffmpeg: '/usr/bin/ffmpeg', ffprobe: '/usr/bin/ffprobe' });

    const statuses = getTranscoderBackendStatuses();

    expect(statuses[0].available).toBe(true);
    expect(statuses[0].binaries[0]).toEqual({
      command: TRANSCODER_COMMANDS.FFMPEG,
      path: '/usr/bin/ffmpeg',
      source: 'path',
    });
  });

  it('marks a backend unavailable and names the missing executables', () => {
    resolveOnPathMock({ ffmpeg: '/usr/bin/ffmpeg' });

    const statuses = getTranscoderBackendStatuses();

    expect(statuses[0].available).toBe(false);
    expect(statuses[0].missing).toEqual([TRANSCODER_COMMANDS.FFPROBE]);
    expect(statuses[0].binaries[1]).toEqual({
      command: TRANSCODER_COMMANDS.FFPROBE,
      path: null,
      source: 'missing',
    });
  });

  it('resolves the BMF tools from the PATH only', () => {
    resolveOnPathMock({
      bmf_ffmpeg: '/opt/bmf/bin/bmf_ffmpeg',
      bmf_ffprobe: '/opt/bmf/bin/bmf_ffprobe',
    });

    const statuses = getTranscoderBackendStatuses();
    const bmf = statuses[2];

    expect(bmf.type).toBe('BMF');
    expect(bmf.available).toBe(true);
    expect(bmf.binaries.map((binary) => binary.source)).toEqual(['path', 'path']);
  });

  it('reports BMF as unavailable when its tools are missing', () => {
    resolveOnPathMock({});

    const bmf = getTranscoderBackendStatuses()[2];

    expect(bmf.available).toBe(false);
    expect(bmf.missing).toEqual([TRANSCODER_COMMANDS.BMF_FFMPEG, TRANSCODER_COMMANDS.BMF_FFPROBE]);
  });
});
