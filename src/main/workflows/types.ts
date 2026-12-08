/**
 * @fileoverview Types for main-process workflow runtime modules.
 */

import type { IpcSender } from '../ipc/types';
import type { ITranscoder } from '../transcoders/types';
import type { WorkflowProgressEvent, WorkflowSettings } from '../../shared/workflows/types';
import type { HistoryRecorderLike } from '../../shared/history/types';
import type { TranscoderType } from '../../shared/types';

export type WorkflowEventKind = 'status' | 'progress' | 'event';

export interface WorkflowBusEvent {
  kind: WorkflowEventKind;
  payload: WorkflowProgressEvent;
}

export interface ActiveWorkflowRun {
  runId: string;
  workflowId: string;
  workflowName?: string;
  inputPath?: string;
  outputPath?: string;
  stepCount?: number;
  startedAt: number;
  runDirectory: string;
  keepIntermediateFiles: boolean;
  cancelled: boolean;
  terminal: boolean;
  cancelCurrent?: () => void;
}

export type WorkflowTranscoderFactory = (type: TranscoderType) => ITranscoder;

export interface WorkflowStepExecution {
  promise: Promise<void>;
  cancel: () => void;
}

export interface WorkflowTempContext {
  userDataDir: string;
  settings: Pick<WorkflowSettings, 'tempDirectoryMode' | 'keepIntermediateFiles'>;
  runtimeTempRoot?: string;
}

export interface WorkflowRunnerOptions {
  userDataDir: string;
  historyRecorder?: HistoryRecorderLike;
  eventBus?: import('./events').WorkflowEventBus;
  transcoderFactory?: WorkflowTranscoderFactory;
  checkBmfAvailability?: () => { available: boolean; missing: string[] };
  runIdGenerator?: () => string;
}

export type WorkflowForwardSender = IpcSender;
