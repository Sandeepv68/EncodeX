/**
 * @fileoverview Unit tests for analytics consent persistence.
 * Exercises read/write of `analytics-consent.json` inside a temp directory:
 * missing analytics file seeds from the monitoring consent file (and defaults
 * to enabled when that is also absent), explicit opt-out persists, corrupt JSON
 * degrades to the monitoring seed, and writes are idempotent.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { ANALYTICS_CONSENT_FILENAME, readAnalyticsConsent, writeAnalyticsConsent } from '../consent';
import { MONITORING_CONSENT_FILENAME, writeMonitoringConsent } from '../../monitoring/consent';
import { expectAppLog } from '../../../test-utils/crash-tripwire';

describe('analytics consent', () => {
  let dir: string;

  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'encodex-analytics-consent-'));
  });

  afterEach(() => {
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('defaults to enabled when neither consent file exists', () => {
    expect(readAnalyticsConsent(dir)).toBe(true);
  });

  it('seeds from an explicit monitoring opt-out when analytics is absent', () => {
    writeMonitoringConsent(dir, false);
    expect(readAnalyticsConsent(dir)).toBe(false);
  });

  it('seeds from an explicit monitoring opt-in when analytics is absent', () => {
    writeMonitoringConsent(dir, true);
    expect(readAnalyticsConsent(dir)).toBe(true);
  });

  it('reads an explicit opt-out', () => {
    writeAnalyticsConsent(dir, false);
    expect(JSON.parse(fs.readFileSync(path.join(dir, ANALYTICS_CONSENT_FILENAME), 'utf-8'))).toEqual({ enabled: false });
    expect(readAnalyticsConsent(dir)).toBe(false);
  });

  it('round-trips an explicit opt-in', () => {
    writeAnalyticsConsent(dir, true);
    expect(readAnalyticsConsent(dir)).toBe(true);
  });

  it('treats a corrupt analytics file as the monitoring seed', () => {
    expectAppLog('warn', 'main/analytics/consent');

    fs.writeFileSync(path.join(dir, ANALYTICS_CONSENT_FILENAME), '{not json', 'utf-8');
    writeMonitoringConsent(dir, false);
    expect(readAnalyticsConsent(dir)).toBe(false);
  });

  it('creates the directory when missing on write', () => {
    const nested = path.join(dir, 'a', 'b');
    writeAnalyticsConsent(nested, false);
    expect(readAnalyticsConsent(nested)).toBe(false);
  });

  it('leaves the monitoring consent file untouched on write', () => {
    writeMonitoringConsent(dir, true);
    writeAnalyticsConsent(dir, false);
    expect(JSON.parse(fs.readFileSync(path.join(dir, MONITORING_CONSENT_FILENAME), 'utf-8'))).toEqual({ enabled: true });
  });

  it('defaults Store builds off until monitoring consent has been answered', async () => {
    const originalPlatform = process.platform;
    const storeProcess = process as NodeJS.Process & { windowsStore?: boolean };
    const originalWindowsStore = storeProcess.windowsStore;

    try {
      Object.defineProperty(process, 'platform', { value: 'win32' });
      Object.defineProperty(process, 'windowsStore', { value: true, configurable: true });
      vi.resetModules();
      const { hasAnalyticsConsentAnswer: hasStoreAnswer, readAnalyticsConsent: readStoreConsent } = await import('../consent');
      const { writeMonitoringConsent: writeStoreMonitoringConsent } = await import('../../monitoring/consent');

      expect(hasStoreAnswer(dir)).toBe(false);
      expect(readStoreConsent(dir)).toBe(false);

      expectAppLog('warn', 'main/analytics/consent');
      fs.writeFileSync(path.join(dir, ANALYTICS_CONSENT_FILENAME), '{not json', 'utf-8');
      expect(readStoreConsent(dir)).toBe(false);

      fs.rmSync(path.join(dir, ANALYTICS_CONSENT_FILENAME));
      writeStoreMonitoringConsent(dir, true);
      expect(readStoreConsent(dir)).toBe(true);

      expectAppLog('warn', 'main/analytics/consent');
      fs.writeFileSync(path.join(dir, ANALYTICS_CONSENT_FILENAME), '{not json', 'utf-8');
      expect(readStoreConsent(dir)).toBe(true);

      expect(hasStoreAnswer(null as unknown as string)).toBe(false);

      Object.defineProperty(process, 'platform', { value: 'linux' });
      vi.resetModules();
      const { readAnalyticsConsent: readNonWindowsConsent } = await import('../consent');
      expect(readNonWindowsConsent(path.join(dir, 'missing'))).toBe(true);
    } finally {
      Object.defineProperty(process, 'platform', { value: originalPlatform });
      if (originalWindowsStore === undefined) {
        delete (storeProcess as { windowsStore?: boolean }).windowsStore;
      } else {
        Object.defineProperty(process, 'windowsStore', { value: originalWindowsStore, configurable: true });
      }
      vi.resetModules();
    }
  });
});
