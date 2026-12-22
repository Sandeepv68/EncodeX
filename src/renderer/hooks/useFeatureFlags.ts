import { useEffect, useState } from 'react';
import { WORKFLOWS_PAGE_FLAG } from '../../shared/analytics/featureFlags';

const E2E_FLAGS: Record<string, boolean | string | number> = window.__ENCODEX_E2E__ === true ? { [WORKFLOWS_PAGE_FLAG]: true } : {};

/**
 * Fallback values used until the main process answers, and when the bridge is
 * unavailable. The main process owns the rollout decision for the Workflows
 * page (it knows whether the app is a packaged build), so a packaged build
 * keeps the page hidden even if the bridge never replies.
 */
const DEFAULT_FLAGS: Record<string, boolean | string | number> = {
  [WORKFLOWS_PAGE_FLAG]: import.meta.env.DEV || window.__ENCODEX_E2E__ === true,
};

let cachedFlags: Record<string, boolean | string | number> | null = null;
let inflight: Promise<Record<string, boolean | string | number>> | null = null;
let resolved = false;

async function loadFeatureFlags(): Promise<Record<string, boolean | string | number>> {
  if (cachedFlags) return cachedFlags;
  if (inflight) return inflight;
  inflight = (async () => {
    try {
      const state = await window.electronAPI?.analyticsGetState?.();
      cachedFlags = { ...DEFAULT_FLAGS, ...(state?.featureFlags ?? {}), ...E2E_FLAGS };
    } catch {
      cachedFlags = { ...DEFAULT_FLAGS, ...E2E_FLAGS };
    } finally {
      resolved = true;
      inflight = null;
    }
    return cachedFlags;
  })();
  return inflight;
}

/**
 * Returns the current feature-flag map, loading it from the main process once and caching it.
 *
 * @returns A map of feature flag names to their resolved values.
 */
export function useFeatureFlags(): Record<string, boolean | string | number> {
  const [flags, setFlags] = useState<Record<string, boolean | string | number>>(cachedFlags ?? DEFAULT_FLAGS);

  useEffect(() => {
    let mounted = true;
    void loadFeatureFlags().then((next) => {
      if (mounted) setFlags(next);
    });
    return () => {
      mounted = false;
    };
  }, []);

  return flags;
}

/**
 * Whether the flag values from the main process have arrived.
 *
 * A rollout flag is unknown until it resolves, so callers that must not act
 * on a guessed value (redirecting away from a gated route, for example) wait
 * for this before deciding.
 *
 * @returns {boolean} True once the main process answered (or the bridge failed).
 */
export function useFeatureFlagsResolved(): boolean {
  const [isResolved, setIsResolved] = useState(resolved);

  useEffect(() => {
    let mounted = true;
    void loadFeatureFlags().then(() => {
      if (mounted) setIsResolved(true);
    });
    return () => {
      mounted = false;
    };
  }, []);

  return isResolved;
}

/**
 * Reads a single boolean feature flag with a local fallback when the flag is missing or not boolean.
 *
 * @param name - Feature flag key to look up.
 * @param fallback - Value returned when the flag is unavailable or not a boolean.
 * @returns The resolved boolean flag value.
 */
export function useFeatureFlag(name: string, fallback = false): boolean {
  const flags = useFeatureFlags();
  const value = flags[name];
  return typeof value === 'boolean' ? value : fallback;
}

/**
 * Clears cached feature-flag state so tests can exercise loading behavior from a clean slate.
 */
export function resetFeatureFlagsForTests(): void {
  cachedFlags = null;
  inflight = null;
  resolved = false;
}
