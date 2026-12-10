import { afterEach, describe, expect, it, vi } from 'vitest';

const appMock = vi.hoisted(() => ({ isPackaged: false }));

vi.mock('electron', () => ({ app: appMock }));

describe('feature flags', () => {
  const originalNodeEnv = process.env.NODE_ENV;

  afterEach(() => {
    if (originalNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = originalNodeEnv;
    appMock.isPackaged = false;
    vi.resetModules();
  });

  it('has defaults for all flags', async () => {
    const { FEATURE_FLAGS, FEATURE_FLAG_DEFAULTS } = await import('../flags');
    for (const flag of FEATURE_FLAGS) {
      expect(FEATURE_FLAG_DEFAULTS[flag.name]).toBe(flag.defaultValue);
    }
  });

  it('enables workflows_page by default in development', async () => {
    process.env.NODE_ENV = 'development';
    vi.resetModules();
    const { FEATURE_FLAG_DEFAULTS } = await import('../flags');
    expect(FEATURE_FLAG_DEFAULTS.workflows_page).toBe(true);
  });

  it('enables workflows_page in an unpackaged run without NODE_ENV', async () => {
    delete process.env.NODE_ENV;
    vi.resetModules();
    const { FEATURE_FLAG_DEFAULTS } = await import('../flags');
    expect(FEATURE_FLAG_DEFAULTS.workflows_page).toBe(true);
  });

  it('disables workflows_page by default in production', async () => {
    process.env.NODE_ENV = 'production';
    vi.resetModules();
    const { FEATURE_FLAG_DEFAULTS } = await import('../flags');
    expect(FEATURE_FLAG_DEFAULTS.workflows_page).toBe(false);
  });

  it('disables workflows_page by default in a packaged build', async () => {
    appMock.isPackaged = true;
    vi.resetModules();
    const { FEATURE_FLAG_DEFAULTS } = await import('../flags');
    expect(FEATURE_FLAG_DEFAULTS.workflows_page).toBe(false);
  });

  it('keeps the analytics group gate enabled by default', async () => {
    const { FEATURE_FLAG_DEFAULTS } = await import('../flags');
    expect(FEATURE_FLAG_DEFAULTS.analytics_group_gate).toBe(true);
  });

  it('flag names are unique', async () => {
    const { FEATURE_FLAGS } = await import('../flags');
    const names = FEATURE_FLAGS.map((f) => f.name);
    expect(new Set(names).size).toBe(names.length);
  });

  it('registers exactly the flags the app evaluates', async () => {
    const { FEATURE_FLAGS } = await import('../flags');
    const { FEATURE_FLAG_KEYS } = await import('../../../shared/analytics/featureFlags');
    expect(FEATURE_FLAGS.map((f) => f.name).sort()).toEqual([...FEATURE_FLAG_KEYS].sort());
  });
});
