/**
 * @fileoverview Resolves the final output path of a workflow run according to
 * the persisted conflict policy.
 *
 * The workflow model lets users pick `overwrite`, `unique-suffix`, or `prompt`.
 * Interactive prompting is not available on the headless run path, so `prompt`
 * refuses to replace an existing file and reports a clear error instead of
 * silently overwriting it. `unique-suffix` appends `-1`, `-2`, ... until an
 * unused name is found, keeping the original extension intact.
 */

import { existsSync } from 'fs';
import { extname } from 'path';
import { outputExistsError } from '../../shared/errors';
import type { WorkflowSettings } from '../../shared/workflows/types';

/** Upper bound for unique-suffix probing to avoid unbounded loops. */
const MAX_SUFFIX_ATTEMPTS = 1000;

/**
 * Resolves an output path against the workflow conflict policy.
 * @param {string | undefined} outputPath - Planned final output path.
 * @param {WorkflowSettings['conflictPolicy']} policy - Conflict policy.
 * @param {(path: string) => boolean} [exists] - Existence check (overridable for tests).
 * @returns {string | undefined} The path to write, or `undefined` when no path was planned.
 * @throws {AppError} When the policy is `prompt` and the file exists, or when no
 *   unique suffix can be found.
 */
export function resolveWorkflowOutputPath(
  outputPath: string | undefined,
  policy: WorkflowSettings['conflictPolicy'],
  exists: (path: string) => boolean = existsSync,
): string | undefined {
  if (!outputPath) return outputPath;
  if (!exists(outputPath)) return outputPath;
  if (policy === 'overwrite') return outputPath;
  if (policy === 'prompt') {
    throw outputExistsError(
      `${outputPath}: the workflow conflict policy is "prompt", but interactive prompting is not available in this build. Choose overwrite or unique-suffix, or pick a different output path.`,
    );
  }

  const extension = extname(outputPath);
  const base = extension ? outputPath.slice(0, -extension.length) : outputPath;
  for (let suffix = 1; suffix <= MAX_SUFFIX_ATTEMPTS; suffix += 1) {
    const candidate = `${base}-${suffix}${extension}`;
    if (!exists(candidate)) return candidate;
  }
  throw outputExistsError(`${outputPath}: could not find an available unique output file name.`);
}
