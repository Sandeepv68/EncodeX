/**
 * @fileoverview Canonical, versioned data model for Workflows pipelines.
 *
 * These types describe the persisted graph and its compiled execution plan.
 * They are deliberately independent of React Flow view-model types and of the
 * Electron IPC boundary so definitions can be validated and compiled in pure
 * shared code and reused by both renderer and main process.
 */

import type { ConversionOptions } from '../types';
import type { TRANSCODER_TYPES } from '../transcoder-constants';

/** Stable node-kind identifiers, exported so renderer code avoids literal copy. */
export const WORKFLOW_KIND = {
  INPUT: 'input',
  TRANSCODE: 'transcode',
  EXTRACT_AUDIO: 'extractAudio',
  CUT: 'cut',
  REMUX: 'remux',
  DEMUX: 'demux',
  COMPRESS_IMAGE: 'compressImage',
  OUTPUT: 'output',
} as const;

/** Stable run-status identifiers. */
export const WORKFLOW_RUN_STATUS = {
  QUEUED: 'queued',
  RUNNING: 'running',
  SUCCEEDED: 'succeeded',
  FAILED: 'failed',
  CANCELLED: 'cancelled',
} as const;

/** Backend identifiers available to workflow operations. */
export type WorkflowBackend = (typeof TRANSCODER_TYPES)[number];

/** Terminal/active states reported for an workflow run or one of its nodes. */
export type WorkflowRunStatus = 'queued' | 'running' | 'succeeded' | 'failed' | 'cancelled';

/** Stable codes for workflow validation issues. */
export type WorkflowIssueCode =
  | 'empty_graph'
  | 'missing_input'
  | 'missing_output'
  | 'duplicate_node_id'
  | 'invalid_node_kind'
  | 'unknown_dependency'
  | 'self_dependency'
  | 'cycle'
  | 'disconnected_node'
  | 'unsupported_operation_for_media_kind'
  | 'incompatible_node_input'
  | 'backend_unavailable'
  | 'invalid_reference'
  | 'invalid_output_path_template'
  | 'missing_required_option';

/** Media categories used to filter compatible operations in the editor. */
export type WorkflowMediaKind = 'video' | 'audio' | 'image' | 'unknown';

/** A node's position on the visual canvas. */
export interface WorkflowPosition {
  x: number;
  y: number;
}

/** Payload for the source-media node. Paths are untrusted defaults until run time. */
export interface InputNodeData {
  kind: 'input';
  path?: string;
  mediaKind?: WorkflowMediaKind;
}

/** Payload for an executable operation node. */
export interface OperationNodeData {
  kind: 'transcode' | 'extractAudio' | 'cut' | 'remux' | 'demux' | 'compressImage';
  backend?: WorkflowBackend;
  options: ConversionOptions;
  outputTemplate?: string;
}

/** Payload for the final destination node. */
export interface OutputNodeData {
  kind: 'output';
  path: string;
  extension?: string;
}

/** Discriminated payload carried by an workflow node. */
export type WorkflowNodeData = InputNodeData | OperationNodeData | OutputNodeData;

/** Node kinds understood by the model, validator, and compiler. */
export type WorkflowNodeKind = WorkflowNodeData['kind'];

/** One node in an workflow graph. */
export interface WorkflowNode {
  id: string;
  kind: WorkflowNodeKind;
  label: string;
  position: WorkflowPosition;
  data: WorkflowNodeData;
}

/** A directed media/data-flow connection between two nodes. */
export interface WorkflowEdge {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string;
  targetHandle?: string;
}

/** A visual workflow graph. */
export interface WorkflowGraph {
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
}

/** Execution and output settings stored with an workflow definition. */
export interface WorkflowSettings {
  defaultBackend: WorkflowBackend;
  tempDirectoryMode: 'app-data' | 'system-temp';
  keepIntermediateFiles: boolean;
  conflictPolicy: 'overwrite' | 'unique-suffix' | 'prompt';
}

/** A saved, versioned workflow definition. */
export interface WorkflowDefinition {
  id: string;
  name: string;
  description?: string;
  version: 1;
  createdAt: number;
  updatedAt: number;
  graph: WorkflowGraph;
  settings: WorkflowSettings;
}

/** The versioned on-disk collection of workflow definitions. */
export interface WorkflowStore {
  version: 1;
  workflows: WorkflowDefinition[];
}

/** Payload accepted by the duplicate-library operation. */
export interface WorkflowDuplicateRequest {
  id: string;
  name?: string;
}

/** A `{{nodeId.field}}` placeholder found inside an options payload. */
export interface WorkflowReference {
  field: string;
  nodeId: string;
  path: string;
}

/** Portable JSON export envelope for one workflow definition. */
export interface WorkflowExport {
  format: 'workflow';
  version: 1;
  exportedAt: number;
  workflow: WorkflowDefinition;
}

/** A validation problem with a stable, testable code. */
export interface WorkflowIssue {
  code: WorkflowIssueCode;
  message: string;
  nodeId?: string;
}

/** Runtime inputs that can override persisted defaults at execution time. */
export interface WorkflowRuntime {
  inputPath?: string;
  outputPath?: string;
  availableBackends?: WorkflowBackend[];
  mediaKind?: WorkflowMediaKind;
  tempRoot?: string;
}

/** Request payload for starting an workflow run. */
export interface WorkflowStartRequest {
  definition: WorkflowDefinition;
  runtime?: WorkflowRuntime;
}

/** Request payload for cancelling an workflow run. */
export interface WorkflowCancelRequest {
  runId: string;
}

/** One normalized step in a compiled execution plan. */
export interface WorkflowStep {
  nodeId: string;
  kind: WorkflowNodeKind;
  backend?: WorkflowBackend;
  inputRef: string;
  outputPath: string;
  options: Record<string, unknown>;
}

/** Result of compiling a definition into a runnable step list. */
export interface WorkflowPlan {
  valid: boolean;
  steps: WorkflowStep[];
  issues: WorkflowIssue[];
  inputPath?: string;
  outputPath?: string;
  summary: string;
}

/** A timestamped status/message event recorded during a workflow run. */
export interface WorkflowRunLogEntry {
  /** Unix timestamp (ms) when the event was recorded. */
  timestamp: number;
  /** Run or node status associated with the event. */
  status: WorkflowRunStatus;
  /** Optional human-readable message describing the event. */
  message?: string;
  /** Node identifier the event relates to, when node-specific. */
  nodeId?: string;
}

/** Snapshot of a workflow run's current status, progress, and event history. */
export interface WorkflowRunState {
  /** Unique identifier for this run. */
  runId: string;
  /** Aggregate status of the run. */
  status: WorkflowRunStatus;
  /** Overall run progress as a percentage (0-100). */
  progress: number;
  /** Identifier of the workflow definition being executed. */
  workflowId: string;
  /** Display name of the workflow at the time the run started. */
  workflowName: string;
  /** Unix timestamp (ms) when the run started. */
  startedAt: number;
  /** Unix timestamp (ms) of the latest run state update. */
  updatedAt: number;
  /** Optional current status message. */
  message?: string;
  /** Resolved runtime input path used for this run, when applicable. */
  runtimeInputPath?: string;
  /** Final or current output path produced by the run, when known. */
  outputPath?: string;
  /** Top-level error message when the run failed. */
  error?: string;
  /** Per-node status map keyed by workflow node id. */
  nodeStatuses: Record<string, WorkflowRunStatus>;
  /** Progress of each node in the run, as a percentage of that node's own work. */
  nodeProgress?: Record<string, number>;
  /** Chronological log of run/node events. */
  events: WorkflowRunLogEntry[];
}

/** Progress/status event pushed from the main process to the renderer. */
export interface WorkflowProgressEvent {
  runId: string;
  workflowId: string;
  nodeId: string;
  status: WorkflowRunStatus;
  /** Progress of the whole run, as a percentage of the compiled plan. */
  progress?: number;
  /** Progress of the node this event belongs to, as a percentage of its own work. */
  nodeProgress?: number;
  message?: string;
  outputPath?: string;
  error?: string;
}
