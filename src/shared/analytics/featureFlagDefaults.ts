/**
 * @fileoverview Fallback feature-flag values used when no backend could
 * resolve them.
 *
 * Only flags whose default does not depend on the build type live here. The
 * Workflows page default is build-dependent (development on, production off),
 * so the main process owns it - see `src/main/analytics/flags.ts`.
 */

import { ANALYTICS_GROUP_GATE_FLAG } from './featureFlags';

export const FEATURE_FLAG_DEFAULTS: Record<string, boolean | string | number> = {
  // The gate is enabled by default: an empty payload suppresses nothing, so
  // every analytics group is emitted until someone lists a group remotely.
  [ANALYTICS_GROUP_GATE_FLAG]: true,
};
