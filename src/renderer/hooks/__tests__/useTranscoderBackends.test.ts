import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useTranscoderBackends } from '../useTranscoderBackends';
import type { TranscoderBackendStatus } from '../../../shared/types';

/**
 * Builds a backend status entry for hook tests.
 * @param {TranscoderBackendStatus['type']} type - Backend identifier.
 * @param {boolean} available - Whether the backend is usable.
 * @returns {TranscoderBackendStatus} The status entry.
 */
function status(type: TranscoderBackendStatus['type'], available: boolean): TranscoderBackendStatus {
  return {
    type,
    available,
    missing: available ? [] : ['ffprobe'],
    binaries: [
      { command: 'ffmpeg', path: available ? '/app/ffmpeg' : null, source: available ? 'bundled' : 'missing' },
      { command: 'ffprobe', path: available ? '/app/ffprobe' : null, source: available ? 'bundled' : 'missing' },
    ],
  };
}

describe('useTranscoderBackends', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(window.electronAPI.getTranscoderStatus).mockResolvedValue([status('FFMPEG', true)]);
  });

  it('loads the backend statuses while active', async () => {
    const { result } = renderHook(() => useTranscoderBackends(true));

    await waitFor(() => expect(result.current.statuses).toHaveLength(1));
    expect(result.current.statuses[0].type).toBe('FFMPEG');
    expect(result.current.failed).toBe(false);
    expect(window.electronAPI.getTranscoderStatus).toHaveBeenCalledTimes(1);
  });

  it('does not probe while inactive', async () => {
    renderHook(() => useTranscoderBackends(false));

    await act(async () => {
      await Promise.resolve();
    });
    expect(window.electronAPI.getTranscoderStatus).not.toHaveBeenCalled();
  });

  it('keeps its state untouched when the bridge returns an empty report', async () => {
    vi.mocked(window.electronAPI.getTranscoderStatus).mockResolvedValue([]);
    const { result } = renderHook(() => useTranscoderBackends(true));

    await waitFor(() => expect(window.electronAPI.getTranscoderStatus).toHaveBeenCalled());
    await act(async () => {
      await Promise.resolve();
    });
    expect(result.current.statuses).toEqual([]);
    expect(result.current.failed).toBe(false);
  });

  it('marks the probe as failed when the bridge rejects', async () => {
    vi.mocked(window.electronAPI.getTranscoderStatus).mockRejectedValue(new Error('ipc down'));
    const { result } = renderHook(() => useTranscoderBackends(true));

    await waitFor(() => expect(result.current.failed).toBe(true));
    expect(result.current.statuses).toEqual([]);
  });

  it('marks the probe as failed when the bridge throws synchronously', async () => {
    vi.mocked(window.electronAPI.getTranscoderStatus).mockImplementation(() => {
      throw new Error('preload broken');
    });
    const { result } = renderHook(() => useTranscoderBackends(true));

    await waitFor(() => expect(result.current.failed).toBe(true));
  });

  it('ignores a stale rejection arriving after a newer probe succeeded', async () => {
    let rejectFirst!: (reason: Error) => void;
    const first = new Promise<TranscoderBackendStatus[]>((_, reject) => {
      rejectFirst = reject;
    });
    vi.mocked(window.electronAPI.getTranscoderStatus)
      .mockReturnValueOnce(first)
      .mockResolvedValueOnce([status('FFMPEG', true)]);

    const { result } = renderHook(() => useTranscoderBackends(true));
    await waitFor(() => expect(window.electronAPI.getTranscoderStatus).toHaveBeenCalledTimes(1));

    act(() => {
      result.current.refresh();
    });
    await waitFor(() => expect(result.current.statuses).toHaveLength(1));

    await act(async () => {
      rejectFirst(new Error('stale failure'));
      await Promise.resolve();
    });
    expect(result.current.failed).toBe(false);
  });

  it('ignores a stale success arriving after a newer probe failed', async () => {
    let resolveFirst!: (value: TranscoderBackendStatus[]) => void;
    const first = new Promise<TranscoderBackendStatus[]>((resolve) => {
      resolveFirst = resolve;
    });
    vi.mocked(window.electronAPI.getTranscoderStatus).mockReturnValueOnce(first).mockRejectedValueOnce(new Error('newer failure'));

    const { result } = renderHook(() => useTranscoderBackends(true));
    await waitFor(() => expect(window.electronAPI.getTranscoderStatus).toHaveBeenCalledTimes(1));

    act(() => {
      result.current.refresh();
    });
    await waitFor(() => expect(result.current.failed).toBe(true));

    await act(async () => {
      resolveFirst([status('BMF', false)]);
      await Promise.resolve();
    });
    expect(result.current.statuses).toEqual([]);
    expect(result.current.failed).toBe(true);
  });

  it('clears a previous failure on a successful refresh', async () => {
    vi.mocked(window.electronAPI.getTranscoderStatus)
      .mockRejectedValueOnce(new Error('ipc down'))
      .mockResolvedValueOnce([status('FFMPEG', true)]);
    const { result } = renderHook(() => useTranscoderBackends(true));

    await waitFor(() => expect(result.current.failed).toBe(true));

    act(() => {
      result.current.refresh();
    });
    await waitFor(() => expect(result.current.failed).toBe(false));
    expect(result.current.statuses).toHaveLength(1);
  });
});
