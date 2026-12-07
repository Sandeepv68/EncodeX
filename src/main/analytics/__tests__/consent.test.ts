import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { expectAppLog } from '../../../test-utils/crash-tripwire';
import { ANALYTICS_CONSENT_FILENAME, hasAnalyticsConsentAnswer, readAnalyticsConsent, writeAnalyticsConsent } from '../consent';

function makeTmpDir(): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'encodex-analytics-consent-'));
}

describe('analytics consent', () => {
  const originalPlatform = process.platform;
  const storeProcess = process as NodeJS.Process & { windowsStore?: boolean };
  const originalWindowsStore = storeProcess.windowsStore;

  afterEach(() => {
    Object.defineProperty(process, 'platform', { value: originalPlatform });
    if (originalWindowsStore === undefined) {
      delete (storeProcess as { windowsStore?: boolean }).windowsStore;
    } else {
      Object.defineProperty(process, 'windowsStore', { value: originalWindowsStore, configurable: true });
    }
  });

  it('defaults to enabled when no file exists (non-store build)', () => {
    const dir = makeTmpDir();
    Object.defineProperty(process, 'platform', { value: 'linux' });
    expect(hasAnalyticsConsentAnswer(dir)).toBe(false);
    expect(readAnalyticsConsent(dir)).toBe(true);
  });

  it('defaults to disabled for Store-managed builds until answered', () => {
    const dir = makeTmpDir();
    Object.defineProperty(process, 'platform', { value: 'win32' });
    Object.defineProperty(process, 'windowsStore', { value: true, configurable: true });
    expect(readAnalyticsConsent(dir)).toBe(false);
  });

  it('persists and reads consent', () => {
    const dir = makeTmpDir();
    writeAnalyticsConsent(dir, false);
    expect(hasAnalyticsConsentAnswer(dir)).toBe(true);
    expect(readAnalyticsConsent(dir)).toBe(false);
    expect(JSON.parse(fs.readFileSync(path.join(dir, ANALYTICS_CONSENT_FILENAME), 'utf-8'))).toEqual({ enabled: false });
  });

  it('treats corrupt file as missing/default', () => {
    const dir = makeTmpDir();
    fs.writeFileSync(path.join(dir, ANALYTICS_CONSENT_FILENAME), '{not json', 'utf-8');
    expectAppLog('warn', 'main/analytics/consent');
    expect(readAnalyticsConsent(dir)).toBe(true);
  });

  it('reports an unusable consent directory as unanswered', () => {
    expect(hasAnalyticsConsentAnswer(null as unknown as string)).toBe(false);
  });

  it('logs instead of throwing when consent cannot be persisted', () => {
    const dir = makeTmpDir();
    const blocker = path.join(dir, 'blocker');
    fs.writeFileSync(blocker, 'not a directory', 'utf-8');
    expectAppLog('warn', 'main/analytics/consent');
    expect(() => writeAnalyticsConsent(path.join(blocker, 'child'), true)).not.toThrow();
  });
});
