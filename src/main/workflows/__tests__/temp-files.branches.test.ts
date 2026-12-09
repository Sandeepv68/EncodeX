import { afterEach, describe, expect, it } from 'vitest';
import { existsSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { ensureWorkflowTempRoot, resolveWorkflowTempRoot } from '../temp-files';
import type { WorkflowTempContext } from '../types';

const systemRoot = join(tmpdir(), 'encodex-workflows');
const runtimeRoot = `branch-${process.pid}-${Date.now()}`;
const resolvedRoot = join(systemRoot, runtimeRoot);

describe('workflow temp-file branches', () => {
  afterEach(() => {
    rmSync(resolvedRoot, { recursive: true, force: true });
  });

  it('uses the system temp root and creates it on demand', () => {
    const context: WorkflowTempContext = {
      userDataDir: join(tmpdir(), 'unused-workflow-user-data'),
      settings: { tempDirectoryMode: 'system-temp', keepIntermediateFiles: false },
      runtimeTempRoot: runtimeRoot,
    };

    expect(resolveWorkflowTempRoot(context)).toBe(resolvedRoot);
    expect(ensureWorkflowTempRoot(context)).toBe(resolvedRoot);
    expect(existsSync(resolvedRoot)).toBe(true);
  });
});
