/**
 * @fileoverview Helpers for the payload of a workflow output node.
 */

import { getExtension } from '../codec-containers';
import type { OutputNodeData } from './types';

/**
 * Builds the payload of an output node for a destination path.
 *
 * The extension is derived from the path whenever the path names one, so
 * picking a destination through the native save dialog fills the extension in
 * automatically. A path without an extension keeps the extension that was
 * already configured, which the compiler appends to the final path.
 *
 * @param {string} path - Destination path of the final file.
 * @param {string} [extension] - Extension currently configured on the node.
 * @returns {OutputNodeData} The output-node payload for that path.
 */
export function outputNodeData(path: string, extension?: string): OutputNodeData {
  const derived = getExtension(path);
  return { kind: 'output', path, extension: derived || extension || undefined };
}
