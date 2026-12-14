import { describe, it, expect } from 'vitest';
import { ANALYTICS_GROUPS } from '../events';
import { ANALYTICS_GROUP_GATE_FLAG, FEATURE_FLAG_KEYS, WORKFLOWS_PAGE_FLAG, parseDisabledAnalyticsGroups } from '../featureFlags';

describe('feature flag vocabulary', () => {
  it('lists every flag the app evaluates', () => {
    expect(FEATURE_FLAG_KEYS).toEqual([WORKFLOWS_PAGE_FLAG, ANALYTICS_GROUP_GATE_FLAG]);
    expect(WORKFLOWS_PAGE_FLAG).toBe('workflows_page');
    expect(ANALYTICS_GROUP_GATE_FLAG).toBe('analytics_group_gate');
  });
});

describe('parseDisabledAnalyticsGroups', () => {
  it('reads valid groups from an object payload', () => {
    const group = ANALYTICS_GROUPS[0];
    expect(parseDisabledAnalyticsGroups({ disabled_groups: [group] })).toEqual(new Set([group]));
  });

  it('accepts a JSON string payload', () => {
    const group = ANALYTICS_GROUPS[0];
    expect(parseDisabledAnalyticsGroups(JSON.stringify({ disabled_groups: [group] }))).toEqual(new Set([group]));
  });

  it('returns an empty set for malformed JSON', () => {
    expect(parseDisabledAnalyticsGroups('{not json')).toEqual(new Set());
  });

  it('returns an empty set for non-object payloads', () => {
    expect(parseDisabledAnalyticsGroups(undefined)).toEqual(new Set());
    expect(parseDisabledAnalyticsGroups(null)).toEqual(new Set());
    expect(parseDisabledAnalyticsGroups(42)).toEqual(new Set());
  });

  it('returns an empty set when disabled_groups is missing or not an array', () => {
    expect(parseDisabledAnalyticsGroups({})).toEqual(new Set());
    expect(parseDisabledAnalyticsGroups({ disabled_groups: 'all' })).toEqual(new Set());
  });

  it('drops unknown and non-string groups', () => {
    const group = ANALYTICS_GROUPS[0];
    expect(parseDisabledAnalyticsGroups({ disabled_groups: [group, 'unknown_group', 7, null] })).toEqual(new Set([group]));
  });
});
