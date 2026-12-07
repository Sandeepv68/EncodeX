import { describe, expect, it, vi } from 'vitest';

const posthogRendererProviderMock = vi.hoisted(() => ({ PostHogRendererProvider: vi.fn() }));

vi.mock('../posthogRendererProvider', () => posthogRendererProviderMock);

import { resolveRendererAnalyticsProvider } from '../providerFactory';
import type { AnalyticsConfig } from '../../../shared/analytics/types';

function baseConfig(overrides: Partial<AnalyticsConfig> = {}): AnalyticsConfig {
  return { enabled: true, ...overrides };
}

describe('resolveRendererAnalyticsProvider', () => {
  it('returns PostHogRendererProvider when provider is "posthog"', () => {
    posthogRendererProviderMock.PostHogRendererProvider.mockClear();
    const result = resolveRendererAnalyticsProvider(baseConfig({ provider: 'posthog' }));
    expect(result).toBeInstanceOf(posthogRendererProviderMock.PostHogRendererProvider);
  });

  it('returns null for noop/unknown providers', () => {
    expect(resolveRendererAnalyticsProvider(baseConfig({ provider: 'noop' }))).toBeNull();
    expect(resolveRendererAnalyticsProvider(baseConfig())).toBeNull();
  });
});
