/**
 * @fileoverview Factory helpers for creating valid empty workflow
 * definitions, nodes, and default settings.
 */

import type {
  WorkflowBackend,
  WorkflowDefinition,
  WorkflowEdge,
  WorkflowNode,
  WorkflowNodeData,
  WorkflowNodeKind,
  WorkflowPosition,
  WorkflowSettings,
} from './types';
import { TRANSCODER_TYPES, CONVERSION_DEFAULTS } from '../transcoder-constants';

/** Default name for a newly created workflow. */
export const DEFAULT_WORKFLOW_NAME = 'New Workflow';

let idSequence = 0;

/** Creates a monotonic id with a caller-supplied prefix. */
function nextId(prefix: string): string {
  idSequence += 1;
  return `${prefix}-${Date.now().toString(36)}-${idSequence}`;
}

/** Creates a unique workflow definition id. */
export function newWorkflowId(): string {
  return nextId('workflow');
}

/** Creates a unique graph node id. */
export function newWorkflowNodeId(): string {
  return nextId('node');
}

/** Creates a unique run id. */
export function newWorkflowRunId(): string {
  return nextId('run');
}

/** Default settings applied to new workflows. */
export const DEFAULT_WORKFLOW_SETTINGS: WorkflowSettings = {
  defaultBackend: 'FFMPEG',
  tempDirectoryMode: 'app-data',
  keepIntermediateFiles: false,
  conflictPolicy: 'unique-suffix',
};

/** All backends recognized by the workflow model. */
export const WORKFLOW_BACKENDS: readonly WorkflowBackend[] = TRANSCODER_TYPES;

const DEFAULT_LABELS: Record<WorkflowNodeKind, string> = {
  input: 'Input',
  transcode: 'Transcode',
  extractAudio: 'Extract Audio',
  cut: 'Cut',
  remux: 'Remux',
  demux: 'Demux',
  compressImage: 'Compress Image',
  output: 'Output',
};

/** Creates a fresh settings object so callers never share the default instance. */
export function createWorkflowSettings(overrides: Partial<WorkflowSettings> = {}): WorkflowSettings {
  return { ...DEFAULT_WORKFLOW_SETTINGS, ...overrides };
}

/** Creates default payload data for a node kind. */
export function createWorkflowNodeData(kind: WorkflowNodeKind): WorkflowNodeData {
  switch (kind) {
    case 'input':
      return { kind: 'input' };
    case 'output':
      return { kind: 'output', path: '' };
    case 'transcode':
      return {
        kind,
        options: {
          videoCodec: CONVERSION_DEFAULTS.VIDEO_CODEC,
          audioCodec: CONVERSION_DEFAULTS.AUDIO_CODEC,
          videoBitrate: CONVERSION_DEFAULTS.VIDEO_BITRATE,
          audioBitrate: CONVERSION_DEFAULTS.AUDIO_BITRATE,
          qscale: CONVERSION_DEFAULTS.QSCALE,
          scale: CONVERSION_DEFAULTS.SCALE,
          pixelFormat: CONVERSION_DEFAULTS.PIXEL_FORMAT,
        },
      };
    case 'extractAudio':
      return { kind, options: { audioCodec: 'libmp3lame', audioBitrate: '192k' } };
    case 'cut':
      return { kind, options: { startTime: '00:00:00', audio: true } };
    case 'remux':
      return { kind, options: { copyChapters: true } };
    case 'demux':
      return { kind, options: { copy: true } };
    case 'compressImage':
      return { kind, options: { videoCodec: 'mjpeg', qscale: CONVERSION_DEFAULTS.QSCALE, keepAspectRatio: true } };
    default:
      return { kind, options: {} };
  }
}

/** Creates an workflow node with a stable id and default payload. */
export function createWorkflowNode(
  id: string,
  kind: WorkflowNodeKind,
  position: WorkflowPosition,
  overrides: Partial<WorkflowNode> = {},
): WorkflowNode {
  return {
    id,
    kind,
    label: DEFAULT_LABELS[kind],
    position,
    data: createWorkflowNodeData(kind),
    ...overrides,
  };
}

/** Creates a new, empty workflow definition. */
export function createWorkflowDefinition(
  id: string,
  name: string,
  now: number = Date.now(),
  overrides: Partial<WorkflowDefinition> = {},
): WorkflowDefinition {
  return {
    id,
    name,
    version: 1,
    createdAt: now,
    updatedAt: now,
    graph: { nodes: [], edges: [] },
    settings: createWorkflowSettings(),
    ...overrides,
  };
}

/** Creates an workflow edge with an auto-generated id. */
export function createWorkflowEdge(source: string, target: string, id: string = `${source}->${target}`): WorkflowEdge {
  return { id, source, target };
}
