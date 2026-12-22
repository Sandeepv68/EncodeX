/**
 * @fileoverview Types for main-process workflow runtime modules.
 */

import type { IpcSender } from '../ipc/types';
import type { ITranscoder } from '../transcoders/types';
import type { WorkflowProgressEvent, WorkflowSettings } from '../../shared/workflows/types';
import type { HistoryRecorderLike } from '../../shared/history/types';
import type { TranscoderType } from '../../shared/types';

/**
 * Event channel category emitted by the workflow runner event bus.
 */
export type WorkflowEventKind = 'status' | 'progress' | 'event';

/**
 * Envelope for a workflow event bus message.
 */
export interface WorkflowBusEvent {
  /** Which channel the payload belongs to. */
  kind: WorkflowEventKind;
  /** Progress/status payload associated with the event. */
  payload: WorkflowProgressEvent;
}

/**
 * Mutable runtime state for a workflow run currently managed by the runner.
 */
export interface ActiveWorkflowRun {
  /** Unique run identifier. */
  runId: string;
  /** Identifier of the workflow definition being executed. */
  workflowId: string;
  /** Human-readable workflow name, when provided. */
  workflowName?: string;
  /** Resolved primary input path for the run. */
  inputPath?: string;
  /** Resolved final output path for the run. */
  outputPath?: string;
  /** Number of executable steps in the compiled plan. */
  stepCount?: number;
  /** Epoch milliseconds when execution started. */
  startedAt: number;
  /** Absolute temp directory allocated to this run. */
  runDirectory: string;
  /** Whether intermediate artifacts should be preserved after completion. */
  keepIntermediateFiles: boolean;
  /** Whether cancellation has been requested. */
  cancelled: boolean;
  /** Whether the run has reached a terminal state. */
  terminal: boolean;
  /** Cancels the currently executing step, when one is in flight. */
  cancelCurrent?: () => void;
}

/**
 * Factory that creates a transcoder implementation for a workflow step backend.
 */
export type WorkflowTranscoderFactory = (type: TranscoderType) => ITranscoder;

/**
 * Handle for an executing workflow step.
 */
export interface WorkflowStepExecution {
  /** Resolves when the step finishes; rejects on execution failure. */
  promise: Promise<void>;
  /** Requests cancellation of the in-flight step. */
  cancel: () => void;
}

/**
 * Inputs required to resolve workflow temp directories.
 */
export interface WorkflowTempContext {
  /** Application user-data directory used for app-owned temp storage. */
  userDataDir: string;
  /** Workflow temp/cleanup settings affecting temp-root selection. */
  settings: Pick<WorkflowSettings, 'tempDirectoryMode' | 'keepIntermediateFiles'>;
  /** Optional runtime-supplied temp root override, validated against the base root. */
  runtimeTempRoot?: string;
}

/**
 * Dependency injection options for constructing a {@link WorkflowRunner}.
 */
export interface WorkflowRunnerOptions {
  /** Application user-data directory used for workflow temp storage. */
  userDataDir: string;
  /** Optional history recorder used to persist terminal run outcomes. */
  historyRecorder?: HistoryRecorderLike;
  /** Optional event bus instance; a new bus is created when omitted. */
  eventBus?: import('./events').WorkflowEventBus;
  /** Optional transcoder factory override for step execution. */
  transcoderFactory?: WorkflowTranscoderFactory;
  /** Optional BMF availability probe; defaults to the main-process checker. */
  checkBmfAvailability?: () => { available: boolean; missing: string[] };
  /** Optional run-id generator; defaults to a workflow run id helper. */
  runIdGenerator?: () => string;
}

/**
 * IPC sender function used to forward workflow events to renderer listeners.
 */
export type WorkflowForwardSender = IpcSender;
