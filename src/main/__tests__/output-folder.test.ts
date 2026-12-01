import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import {
  ensureOutputFolder,
  outputFolderFilePath,
  readStoredOutputFolder,
  resolveOutputFolder,
  sanitizeOutputFolder,
  writeStoredOutputFolder,
} from '../output-folder';
import { expectAppLog } from '../../test-utils/crash-tripwire';

describe('global output folder', () => {
  let userDataDir: string;

  beforeEach(() => {
    userDataDir = mkdtempSync(join(tmpdir(), 'encodex-output-folder-'));
  });

  afterEach(() => {
    rmSync(userDataDir, { recursive: true, force: true });
  });

  it('adds the EncodeX subdirectory to the platform media folder', () => {
    expect(resolveOutputFolder(userDataDir, join('media', 'Videos'))).toBe(join('media', 'Videos', 'EncodeX'));
    expect(resolveOutputFolder(userDataDir, join('media', 'Movies'))).toBe(join('media', 'Movies', 'EncodeX'));
  });

  it('does not create the default folder while resolving it', () => {
    const videos = join(userDataDir, 'Videos');
    resolveOutputFolder(join(userDataDir, 'settings'), videos);
    expect(existsSync(videos)).toBe(false);
  });

  it('sanitizes invalid and whitespace-only values', () => {
    expect(sanitizeOutputFolder(null)).toBe('');
    expect(sanitizeOutputFolder('  ')).toBe('');
    expect(sanitizeOutputFolder('  /out/EncodeX  ')).toBe('/out/EncodeX');
  });

  it('persists a folder and prefers it over the platform default', () => {
    const custom = join(userDataDir, 'custom');
    expect(writeStoredOutputFolder(userDataDir, custom)).toBe(custom);
    expect(readStoredOutputFolder(userDataDir)).toBe(custom);
    expect(resolveOutputFolder(userDataDir, join(userDataDir, 'Videos'))).toBe(custom);
  });

  it('falls back to the platform default when the persisted value is empty', () => {
    writeStoredOutputFolder(userDataDir, '');
    expect(resolveOutputFolder(userDataDir, join(userDataDir, 'Movies'))).toBe(join(userDataDir, 'Movies', 'EncodeX'));
  });

  it('treats corrupt persisted JSON as an unset folder', () => {
    expectAppLog('warn', 'main/output-folder');
    writeFileSync(outputFolderFilePath(userDataDir), '{invalid', 'utf-8');
    expect(readStoredOutputFolder(userDataDir)).toBe('');
  });

  it('logs instead of throwing when ensureOutputFolder cannot create a folder', () => {
    expectAppLog('warn', 'main/output-folder');
    const file = join(userDataDir, 'file.txt');
    writeFileSync(file, 'x');
    expect(() => ensureOutputFolder(join(file, 'out'))).not.toThrow();
  });

  it('logs instead of throwing when writeStoredOutputFolder cannot persist', () => {
    expectAppLog('warn', 'main/output-folder');
    const file = join(userDataDir, 'file.txt');
    writeFileSync(file, 'x');
    expect(() => writeStoredOutputFolder(file, '/out')).not.toThrow();
  });

  it('creates the saved folder on demand and tolerates repeated calls', () => {
    const custom = join(userDataDir, 'nested', 'outputs');
    ensureOutputFolder(custom);
    expect(existsSync(custom)).toBe(true);
    expect(() => ensureOutputFolder(custom)).not.toThrow();
    expect(() => ensureOutputFolder('  ')).not.toThrow();
    expect(existsSync(outputFolderFilePath(userDataDir))).toBe(false);
  });
});
