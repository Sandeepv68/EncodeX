import { afterEach, describe, expect, it, vi } from 'vitest';
import { expectAppLog } from '../../../test-utils/crash-tripwire';

const posthogMainProviderMock = vi.hoisted(() => ({ PostHogMainProvider: vi.fn() }));
const noopProviderMock = vi.hoisted(() => ({ NoopProvider: vi.fn() }));

vi.mock('../posthogMainProvider', () => posthogMainProviderMock);
vi.mock('../../../shared/analytics/noopProvider', () => noopProviderMock);

import { ANALYTICS_PROVIDER_ENV_VAR, POSTHOG_PROJECT_TOKEN_ENV_VAR, resolveMainAnalyticsProvider } from '../providerFactory';
import type { AnalyticsConfig } from '../../../shared/analytics/types';

function baseConfig(overrides: Partial<AnalyticsConfig> = {}): AnalyticsConfig {
  return { enabled: true, ...overrides };
}

describe('resolveMainAnalyticsProvider', () => {
  const originalProvider = process.env[ANALYTICS_PROVIDER_ENV_VAR];
  const originalToken = process.env[POSTHOG_PROJECT_TOKEN_ENV_VAR];

  afterEach(() => {
    if (originalProvider === undefined) delete process.env[ANALYTICS_PROVIDER_ENV_VAR];
    else process.env[ANALYTICS_PROVIDER_ENV_VAR] = originalProvider;
    if (originalToken === undefined) delete process.env[POSTHOG_PROJECT_TOKEN_ENV_VAR];
    else process.env[POSTHOG_PROJECT_TOKEN_ENV_VAR] = originalToken;
  });

  it('returns noop provider when provider is forced to noop', () => {
    noopProviderMock.NoopProvider.mockClear();
    const result = resolveMainAnalyticsProvider(baseConfig({ provider: 'noop' }));
    expect(result).toBeInstanceOf(noopProviderMock.NoopProvider);
  });

  it('returns PostHog provider when token is configured', () => {
    posthogMainProviderMock.PostHogMainProvider.mockClear();
    const result = resolveMainAnalyticsProvider(baseConfig({ provider: 'posthog', projectToken: 'phc_test' }));
    expect(result).toBeInstanceOf(posthogMainProviderMock.PostHogMainProvider);
  });

  it('auto-detects posthog when provider is empty but token exists', () => {
    posthogMainProviderMock.PostHogMainProvider.mockClear();
    const result = resolveMainAnalyticsProvider(baseConfig({ projectToken: 'phc_test' }));
    expect(result).toBeInstanceOf(posthogMainProviderMock.PostHogMainProvider);
  });

  it('returns null when posthog is requested but no token is available', () => {
    delete process.env[POSTHOG_PROJECT_TOKEN_ENV_VAR];
    expectAppLog('warn', 'main/analytics/providerFactory');
    const result = resolveMainAnalyticsProvider(baseConfig({ provider: 'posthog' }));
    expect(result).toBeNull();
  });

  it('returns null when nothing is configured', () => {
    delete process.env[POSTHOG_PROJECT_TOKEN_ENV_VAR];
    const result = resolveMainAnalyticsProvider(baseConfig());
    expect(result).toBeNull();
  });
});
