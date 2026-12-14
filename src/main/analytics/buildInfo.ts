/**
 * @fileoverview Single source of truth for the build type of the running app.
 *
 * The main process, the renderer-facing PostHog config, and the feature-flag
 * registry must all agree on whether this is a development build, because the
 * answer decides which analytics environment is reported and therefore which
 * feature-flag release conditions match.
 *
 * The rule is:
 * - `NODE_ENV=development` is an explicit statement that this is a dev run.
 * - An unpackaged build is development unless `NODE_ENV=production` says
 *   otherwise. A local `electron .` run leaves `NODE_ENV` unset, so it must
 *   not be reported as production.
 * - A packaged build without an explicit development statement is production.
 *
 * The values are resolved per call rather than at import time so a runtime
 * change (tests, and any future re-configuration) is observed.
 */

import { app } from 'electron';

/**
 * True when this process runs a development build.
 * @returns {boolean} Whether the current run is a development build.
 */
export function isDevelopmentBuild(): boolean {
  if (process.env.NODE_ENV === 'development') return true;
  return !app.isPackaged && process.env.NODE_ENV !== 'production';
}

/**
 * The analytics environment label reported to PostHog and used by flag
 * release conditions. `POSTHOG_ENVIRONMENT` overrides the derived value.
 * @returns {string} `development` or `production`, or an explicit override.
 */
export function resolveAnalyticsEnvironment(): string {
  const override = process.env.POSTHOG_ENVIRONMENT?.trim();
  return override ? override : isDevelopmentBuild() ? 'development' : 'production';
}

/**
 * The analytics channel label reported to PostHog.
 * @returns {'dev' | 'prod'} The channel label.
 */
export function resolveAnalyticsChannel(): 'dev' | 'prod' {
  return isDevelopmentBuild() ? 'dev' : 'prod';
}
