/**
 * @fileoverview Unit tests for monitoring consent persistence.
 * Exercises read/write of `monitoring-consent.json` inside a temp directory:
 * missing file defaults to enabled, explicit opt-out persists, corrupt JSON
 * degrades to enabled, and writes are idempotent.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { MONITORING_CONSENT_FILENAME, readMonitoringConsent, writeMonitoringConsent } from '../consent';
import { expectAppLog } from '../../../test-utils/crash-tripwire';

describe('monitoring consent', () => {
  let dir: string;

  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'encodex-consent-'));
  });

  afterEach(() => {
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('defaults to enabled when no consent file exists', () => {
    expect(readMonitoringConsent(dir)).toBe(true);
  });

  it('reads an explicit opt-out', () => {
    writeMonitoringConsent(dir, false);
    expect(JSON.parse(fs.readFileSync(path.join(dir, MONITORING_CONSENT_FILENAME), 'utf-8'))).toEqual({ enabled: false });
    expect(readMonitoringConsent(dir)).toBe(false);
  });

  it('round-trips an explicit opt-in', () => {
    writeMonitoringConsent(dir, true);
    expect(readMonitoringConsent(dir)).toBe(true);
  });

  it('treats a corrupt file as enabled', () => {
    expectAppLog('warn', 'main/monitoring/consent');

    fs.writeFileSync(path.join(dir, MONITORING_CONSENT_FILENAME), '{not json', 'utf-8');
    expect(readMonitoringConsent(dir)).toBe(true);
  });

  it('creates the directory when missing on write', () => {
    const nested = path.join(dir, 'a', 'b');
    writeMonitoringConsent(nested, false);
    expect(readMonitoringConsent(nested)).toBe(false);
  });

  it('defaults Store builds off until consent is answered, including corrupt files', async () => {
    const originalPlatform = process.platform;
    const storeProcess = process as NodeJS.Process & { windowsStore?: boolean };
    const originalWindowsStore = storeProcess.windowsStore;

    try {
      Object.defineProperty(process, 'platform', { value: 'win32' });
      Object.defineProperty(process, 'windowsStore', { value: true, configurable: true });
      vi.resetModules();
      const {
        hasMonitoringConsentAnswer: hasStoreAnswer,
        readMonitoringConsent: readStoreConsent,
        writeMonitoringConsent: writeStoreConsent,
      } = await import('../consent');

      expect(hasStoreAnswer(dir)).toBe(false);
      expect(readStoreConsent(dir)).toBe(false);

      writeStoreConsent(dir, false);
      expect(hasStoreAnswer(dir)).toBe(true);
      expect(readStoreConsent(dir)).toBe(false);

      expectAppLog('warn', 'main/monitoring/consent');
      fs.writeFileSync(path.join(dir, MONITORING_CONSENT_FILENAME), '{not json', 'utf-8');
      expect(readStoreConsent(dir)).toBe(false);

      expect(hasStoreAnswer(null as unknown as string)).toBe(false);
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
