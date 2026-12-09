/**
 * @fileoverview Constants describing the workflow node kinds and the
 * executable/media-aware capabilities of each kind.
 */

import type { WorkflowNodeKind, WorkflowMediaKind } from './types';

/** All node kinds in the canonical workflow model. */
export const WORKFLOW_NODE_KINDS = [
  'input',
  'stage',
  'transcode',
  'extractAudio',
  'cut',
  'remux',
  'demux',
  'compressImage',
  'output',
] as const;

/** Operation node kinds that the main-process runner can execute. */
export const EXECUTABLE_WORKFLOW_NODE_KINDS = ['transcode', 'extractAudio', 'cut', 'remux', 'demux', 'compressImage'] as const;

/** Media kinds each executable operation supports. */
export const WORKFLOW_OPERATION_MEDIA_KINDS: Record<(typeof EXECUTABLE_WORKFLOW_NODE_KINDS)[number], readonly WorkflowMediaKind[]> = {
  transcode: ['video', 'audio', 'image', 'unknown'],
  extractAudio: ['video', 'audio', 'unknown'],
  cut: ['video', 'audio', 'unknown'],
  remux: ['video', 'audio', 'unknown'],
  demux: ['video', 'audio', 'unknown'],
  compressImage: ['image', 'unknown'],
};

/** True when a node kind is executable by the workflow runner. */
export function isExecutableWorkflowNodeKind(kind: WorkflowNodeKind): boolean {
  return (EXECUTABLE_WORKFLOW_NODE_KINDS as readonly string[]).includes(kind);
}

/** True when an operation supports the supplied media kind. */
export function workflowOperationSupportsMedia(kind: WorkflowNodeKind, mediaKind: WorkflowMediaKind): boolean {
  if (!isExecutableWorkflowNodeKind(kind)) return false;
  return WORKFLOW_OPERATION_MEDIA_KINDS[kind as (typeof EXECUTABLE_WORKFLOW_NODE_KINDS)[number]].includes(mediaKind);
}
