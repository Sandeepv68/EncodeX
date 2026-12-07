/**
 * @fileoverview Provider factory for main-process analytics.
 *
 * Selection rules:
 *  1. `ANALYTICS_PROVIDER` env var wins when set ('noop' | 'posthog').
 *  2. Otherwise PostHog is selected when its project token is present.
 *  3. Anything unrecognized falls back to null -> facade uses noop.
 */

import { NoopProvider } from '../../shared/analytics/noopProvider';
import { Logger } from '../../shared/logger';
import type { AnalyticsProvider, AnalyticsConfig } from '../../shared/analytics/types';
import { PostHogMainProvider } from './posthogMainProvider';

/** Per-module logger for the main analytics provider factory. @const {Logger} */
const log = new Logger('main/analytics/providerFactory');

/** Environment variable overriding automatic provider selection. */
export const ANALYTICS_PROVIDER_ENV_VAR = 'ANALYTICS_PROVIDER';

/** Environment variable carrying the PostHog public project token. */
export const POSTHOG_PROJECT_TOKEN_ENV_VAR = 'POSTHOG_PROJECT_TOKEN';

/**
 * Resolves the concrete main-process provider for the given configuration.
 * Consent (`config.enabled`) is enforced by the facade; this factory only
 * picks the backend type.
 */
export function resolveMainAnalyticsProvider(config: AnalyticsConfig): AnalyticsProvider | null {
  const requested = (process.env[ANALYTICS_PROVIDER_ENV_VAR] || config.provider || '').toLowerCase();

  if (requested === 'noop') {
    return new NoopProvider(true);
  }

  const projectToken = config.projectToken || process.env[POSTHOG_PROJECT_TOKEN_ENV_VAR];
  if ((requested === 'posthog' || requested === '') && projectToken) {
    return new PostHogMainProvider();
  }
  if (requested === 'posthog') {
    log.warn('ANALYTICS_PROVIDER=posthog but no POSTHOG_PROJECT_TOKEN is configured.');
  }

  return null;
}
