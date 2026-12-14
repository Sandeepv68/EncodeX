import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { resetFeatureFlagsForTests, useFeatureFlag, useFeatureFlags, useFeatureFlagsResolved } from '../useFeatureFlags';

describe('useFeatureFlag', () => {
  beforeEach(() => {
    resetFeatureFlagsForTests();
    delete (window as any).__ENCODEX_E2E__;
    (window as any).electronAPI = {
      analyticsGetState: vi.fn().mockResolvedValue({ enabled: true, backend: 'posthog', featureFlags: { workflows_page: false } }),
    };
  });

  it('returns fallback then resolved flag value', async () => {
    const { result } = renderHook(() => useFeatureFlag('workflows_page', true));
    expect(result.current).toBe(true);
    await waitFor(() => {
      expect(result.current).toBe(false);
    });
  });

  it('reports the flags as unresolved until the main process answers', async () => {
    const { result } = renderHook(() => useFeatureFlagsResolved());
    expect(result.current).toBe(false);
    await waitFor(() => {
      expect(result.current).toBe(true);
    });
  });

  it('reports the flags as resolved when the state bridge rejects', async () => {
    (window as any).electronAPI.analyticsGetState = vi.fn().mockRejectedValue(new Error('bridge boom'));
    const { result } = renderHook(() => useFeatureFlagsResolved());
    await waitFor(() => {
      expect(result.current).toBe(true);
    });
  });

  it('falls back to defaults when the state bridge rejects', async () => {
    (window as any).electronAPI.analyticsGetState = vi.fn().mockRejectedValue(new Error('bridge boom'));
    const { result } = renderHook(() => useFeatureFlags());
    await waitFor(() => {
      expect(result.current).toEqual({ workflows_page: import.meta.env.DEV });
    });
  });

  it('enables workflows in E2E builds even when the bridge reports it off', async () => {
    (window as any).__ENCODEX_E2E__ = true;
    const { result } = renderHook(() => useFeatureFlag('workflows_page'));
    await waitFor(() => {
      expect(result.current).toBe(true);
    });
  });
});
