/**
 * @fileoverview Probing of workflow input files for their media kind.
 *
 * Wraps the preload bridge so the editor can ask what a chosen file holds.
 * The outcome distinguishes the three cases the UI reacts to differently: the
 * file was probed, the bridge is not available in this build, or the probe
 * itself failed.
 */

import { bridgePromise } from './bridge-call';
import { inferWorkflowMediaKind } from '../../shared/workflows/media-kind';
import type { WorkflowMediaProbeResult } from './workflow-media-kind.types';

export type { WorkflowMediaProbeResult } from './workflow-media-kind.types';

/**
 * Probes a file and reports its media kind.
 * @param {string} path - Absolute path of the file to probe.
 * @returns {Promise<WorkflowMediaProbeResult>} The detected kind, or why the
 *   file could not be probed.
 */
export async function probeWorkflowMediaKind(path: string): Promise<WorkflowMediaProbeResult> {
  const probe = window.electronAPI?.getMediaInfo;
  if (!probe) return { status: 'unavailable' };
  try {
    const info = await bridgePromise(() => probe(path, 'FFMPEG'));
    return { status: 'ok', kind: inferWorkflowMediaKind(info, path) };
  } catch (error) {
    return { status: 'failed', error };
  }
}
