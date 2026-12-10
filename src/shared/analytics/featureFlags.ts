/**
 * @fileoverview Shared feature-flag vocabulary.
 *
 * Every flag the app evaluates is named here, so the key set can never drift
 * between the PostHog project, the main-process registry, and the renderer.
 *
 * Two flags exist:
 *
 * - {@link WORKFLOWS_PAGE_FLAG} gates the Workflows page. It is a plain
 *   boolean rollout: on in development builds, off in production until the
 *   production rollout percentage is raised.
 * - {@link ANALYTICS_GROUP_GATE_FLAG} is a remote-configuration flag whose
 *   payload lists the analytics groups to suppress. One flag covers every
 *   group, so adding a group to the taxonomy does not add a flag.
 *
 * Both are evaluated in the main process only. The renderer never talks to
 * PostHog for flags: it reads the resolved values over IPC.
 */

import { ANALYTICS_GROUPS } from './events';

/** Key of the flag that gates the Workflows page. @const {string} */
export const WORKFLOWS_PAGE_FLAG = 'workflows_page';

/** Key of the remote-configuration flag that suppresses analytics groups. @const {string} */
export const ANALYTICS_GROUP_GATE_FLAG = 'analytics_group_gate';

/** Every flag key the app evaluates. @const {readonly string[]} */
export const FEATURE_FLAG_KEYS: readonly string[] = [WORKFLOWS_PAGE_FLAG, ANALYTICS_GROUP_GATE_FLAG];

/**
 * Payload of {@link ANALYTICS_GROUP_GATE_FLAG}: the groups whose events are
 * suppressed while the flag is enabled.
 * @typedef {object} AnalyticsGroupGatePayload
 * @property {string[]} [disabled_groups] - Analytics group names to suppress.
 */
export interface AnalyticsGroupGatePayload {
  disabled_groups?: string[];
}

/**
 * Reads the suppressed-group list out of a gate payload.
 *
 * The payload arrives from PostHog already decoded, but a JSON string is
 * accepted too. It is parsed defensively: a malformed payload, or one naming
 * a group that does not exist, disables nothing beyond what is valid, so the
 * app keeps emitting every group.
 *
 * @param {unknown} payload - Raw payload as delivered by the SDK.
 * @returns {Set<string>} Group names to suppress; empty when unknown.
 */
export function parseDisabledAnalyticsGroups(payload: unknown): Set<string> {
  let parsed: unknown = payload;
  if (typeof parsed === 'string') {
    try {
      parsed = JSON.parse(parsed);
    } catch {
      return new Set();
    }
  }
  if (typeof parsed !== 'object' || parsed === null) return new Set();
  const groups = (parsed as AnalyticsGroupGatePayload).disabled_groups;
  if (!Array.isArray(groups)) return new Set();
  return new Set(groups.filter((group): group is string => typeof group === 'string' && ANALYTICS_GROUPS.includes(group)));
}
