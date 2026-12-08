/**
 * @fileoverview Temp-directory and intermediate-file helpers for workflow runs.
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import type { WorkflowTempContext } from './types';

function defaultWorkflowTempRoot(context: WorkflowTempContext): string {
  if (context.settings.tempDirectoryMode === 'app-data') {
    return path.join(context.userDataDir, 'workflows', 'tmp');
  }
  return path.join(os.tmpdir(), 'encodex-workflows');
}

/** Resolves the absolute temp root used by an workflow run. */
export function resolveWorkflowTempRoot(context: WorkflowTempContext): string {
  const base = defaultWorkflowTempRoot(context);
  const requested = context.runtimeTempRoot?.trim();
  if (!requested) return base;
  const candidate = path.resolve(base, requested);
  if (candidate === base || !candidate.startsWith(`${base}${path.sep}`)) {
    throw new Error('Workflow temp root must stay within the workflow temp directory');
  }
  return candidate;
}

/** Ensures the temp directory exists and returns its absolute path. */
export function ensureWorkflowTempRoot(context: WorkflowTempContext): string {
  const root = resolveWorkflowTempRoot(context);
  fs.mkdirSync(root, { recursive: true });
  return root;
}

export function resolveWorkflowRunDirectory(context: WorkflowTempContext, runId: string): string {
  if (!runId || runId === '.' || runId === '..' || /[\\/]/.test(runId)) {
    throw new Error('Workflow run id must be a single path segment');
  }
  return path.join(resolveWorkflowTempRoot(context), runId);
}

export function ensureWorkflowRunDirectory(context: WorkflowTempContext, runId: string): string {
  const runDirectory = resolveWorkflowRunDirectory(context, runId);
  fs.mkdirSync(runDirectory, { recursive: true });
  return runDirectory;
}

export function cleanupWorkflowRunDirectory(runDirectory: string, keepIntermediateFiles: boolean): void {
  if (keepIntermediateFiles) return;
  try {
    fs.rmSync(runDirectory, { recursive: true, force: true });
  } catch {}
}

/** Removes intermediate files unless the workflow settings keep them. */
export function cleanupWorkflowIntermediates(paths: string[], keepIntermediateFiles: boolean): void {
  if (keepIntermediateFiles) return;
  for (const filePath of paths) {
    try {
      fs.rmSync(filePath, { force: true });
    } catch {
      // Best-effort cleanup: failures should not mask run status.
    }
  }
}
