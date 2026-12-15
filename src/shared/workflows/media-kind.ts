/**
 * @fileoverview Media-kind detection for workflow input files.
 *
 * The editor needs to know whether a workflow input carries video, audio, or
 * images, because the palette only offers the operations that can handle the
 * detected kind. The inference lives in the shared layer so the renderer and
 * any other consumer agree on the same rules.
 */

import { isImageFile } from '../file-extensions';
import type { MediaInfo } from '../types';
import type { WorkflowMediaKind } from './types';

/**
 * Infers the media kind of a file from its probed streams and its extension.
 *
 * An image is recognised by its extension alone, because an image file has no
 * video or audio stream to look at. Everything else is decided by the streams:
 * a video stream wins over an audio one, and a file with neither is unknown.
 * @param {MediaInfo} info - Probed media information of the file.
 * @param {string} path - Path of the probed file, used for the extension check.
 * @returns {WorkflowMediaKind} The detected media kind.
 */
export function inferWorkflowMediaKind(info: MediaInfo, path: string): WorkflowMediaKind {
  if (isImageFile(path)) return 'image';
  const streams = (info.streams ?? []).filter((stream) => !stream.disposition?.includes('attached_pic'));
  if (streams.some((stream) => stream.type === 'video')) return 'video';
  if (streams.some((stream) => stream.type === 'audio')) return 'audio';
  return 'unknown';
}
