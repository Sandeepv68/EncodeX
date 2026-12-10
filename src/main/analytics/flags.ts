/**
 * @fileoverview Feature-flag registry for the PostHog integration (CP4).
 *
 * Flags are defined here with an owner, default value, and intended removal
 * date so stale flags can be cleaned up. The PostHog adapter evaluates them
 * remotely (project token, no local evaluation) with a 2-second startup timeout
 * and cached values on disk.
 *
 * The flag keys live in `shared/analytics/featureFlags` so the app, the
 * registry, and the PostHog project can never drift apart.
 */

import { isDevelopmentBuild } from './buildInfo';
import type { FeatureFlagDefinition } from '../../shared/analytics/types';
import { FEATURE_FLAG_DEFAULTS as SHARED_FEATURE_FLAG_DEFAULTS } from '../../shared/analytics/featureFlagDefaults';
import { ANALYTICS_GROUP_GATE_FLAG, WORKFLOWS_PAGE_FLAG } from '../../shared/analytics/featureFlags';

export const FEATURE_FLAGS: FeatureFlagDefinition[] = [
  {
    name: ANALYTICS_GROUP_GATE_FLAG,
    owner: 'analytics',
    defaultValue: true,
    removeBy: '2027-01-01',
    purpose:
      'Remote kill switch for analytics event groups. The payload lists the group names to suppress; an empty list emits every group.',
  },
  {
    name: WORKFLOWS_PAGE_FLAG,
    owner: 'workflows',
    defaultValue: isDevelopmentBuild(),
    removeBy: '2027-06-01',
    purpose: 'Gate the Workflows page rollout; enabled in development builds, disabled by default in production.',
  },
];

export const FEATURE_FLAG_DEFAULTS: Record<string, boolean | string | number> = {
  ...SHARED_FEATURE_FLAG_DEFAULTS,
  [WORKFLOWS_PAGE_FLAG]: isDevelopmentBuild(),
};
