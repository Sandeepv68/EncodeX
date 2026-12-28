/**
 * @fileoverview Resolves an executable's absolute path from the system PATH.
 *
 * Lookup uses `where` on Windows and `which` everywhere else, with no shell
 * involved. The helper is shared by the BMF availability check and the
 * transcoder backend status report so both agree on what "on PATH" means.
 */

import { spawnSync } from 'child_process';
import { CAPABILITY_PROBE_TIMEOUT_MS } from '../../shared/constants';

/**
 * Resolves an executable from the system PATH.
 * @param {string} command - Executable name without extension (e.g. `'ffmpeg'`).
 * @returns {string | null} Absolute path of the first match, or null when the
 *   executable is not on PATH.
 */
export function resolveOnPath(command: string): string | null {
  const lookup = process.platform === 'win32' ? 'where' : 'which';
  const result = spawnSync(lookup, [command], {
    encoding: 'utf-8',
    timeout: CAPABILITY_PROBE_TIMEOUT_MS,
    windowsHide: true,
  });
  if (result.status !== 0) return null;
  const first = (result.stdout ?? '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find((line) => line.length > 0);
  return first ?? null;
}
