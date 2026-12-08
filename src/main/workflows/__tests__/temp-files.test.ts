import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { closeSync, existsSync, mkdirSync, mkdtempSync, openSync, rmSync, writeFileSync, writeSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import {
  cleanupWorkflowIntermediates,
  cleanupWorkflowRunDirectory,
  ensureWorkflowRunDirectory,
  resolveWorkflowRunDirectory,
  resolveWorkflowTempRoot,
} from '../temp-files';
import type { WorkflowTempContext } from '../types';

function writeFixture(filePath: string, contents: string): void {
  const fd = openSync(filePath, 'wx', 0o600);
  try {
    writeSync(fd, Buffer.from(contents, 'utf8'));
  } finally {
    closeSync(fd);
  }
}

describe('workflow temp files', () => {
  let userDataDir: string;
  let context: WorkflowTempContext;

  beforeEach(() => {
    userDataDir = mkdtempSync(join(tmpdir(), 'encodex-workflow-temp-'));
    context = {
      userDataDir,
      settings: { tempDirectoryMode: 'app-data', keepIntermediateFiles: false },
    };
  });

  afterEach(() => {
    rmSync(userDataDir, { recursive: true, force: true });
  });

  it('resolves a run directory without creating any temp directories', () => {
    const root = resolveWorkflowTempRoot(context);
    const runDirectory = resolveWorkflowRunDirectory(context, 'run-1');

    expect(runDirectory).toBe(join(root, 'run-1'));
    expect(existsSync(root)).toBe(false);
  });

  it('rejects escaping temp roots and invalid run ids without touching the filesystem', () => {
    expect(() => resolveWorkflowTempRoot({ ...context, runtimeTempRoot: '../escape' })).toThrow(/temp root/);
    expect(() => resolveWorkflowRunDirectory(context, '../escape')).toThrow(/run id/);
    expect(existsSync(join(userDataDir, 'workflows', 'tmp'))).toBe(false);
  });

  it('removes the whole run directory on cleanup', () => {
    const runDirectory = ensureWorkflowRunDirectory(context, 'run-clean');
    mkdirSync(join(runDirectory, 'nested'), { recursive: true });
    writeFixture(join(runDirectory, 'nested', 'artifact.bin'), 'data');
    expect(existsSync(runDirectory)).toBe(true);

    cleanupWorkflowRunDirectory(runDirectory, false);

    expect(existsSync(runDirectory)).toBe(false);
    expect(existsSync(join(userDataDir, 'workflows', 'tmp'))).toBe(true);
  });

  it('keeps the whole run directory when intermediates are retained', () => {
    const runDirectory = ensureWorkflowRunDirectory(context, 'run-keep');
    writeFixture(join(runDirectory, 'artifact.bin'), 'data');

    cleanupWorkflowRunDirectory(runDirectory, true);

    expect(existsSync(join(runDirectory, 'artifact.bin'))).toBe(true);
  });

  it('still removes individual intermediate files through the legacy helper', () => {
    const kept = join(userDataDir, 'kept.bin');
    const removed = join(userDataDir, 'removed.bin');
    writeFileSync(kept, 'data', 'utf8');
    writeFileSync(removed, 'data', 'utf8');

    cleanupWorkflowIntermediates([kept, removed], true);
    expect(existsSync(kept)).toBe(true);
    expect(existsSync(removed)).toBe(true);

    cleanupWorkflowIntermediates([removed], false);
    expect(existsSync(kept)).toBe(true);
    expect(existsSync(removed)).toBe(false);
  });
});
