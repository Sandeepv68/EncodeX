/**
 * @fileoverview Typed helpers for driving the e2e mock `electronAPI` from specs.
 *
 * Every helper evaluates against the renderer page and reaches the test-only
 * `window.electronAPI.__test` surface installed by e2e/mocks/preload.js. Payloads
 * must be JSON-serializable.
 */

import type { Page } from 'playwright';
import type {
  ConversionProgress,
  EncoderCapabilities,
  ImageExifData,
  ImageFileInfo,
  LogEntry,
  MediaInfo,
  MuxQueueJob,
  PlayerFrame,
  QueueJob,
  ThumbnailStrip,
  WaveformData,
  BmfStatus,
} from '../../src/shared/types';
import type { WorkflowDefinition, WorkflowProgressEvent, WorkflowStartRequest } from '../../src/shared/workflows/types';
import type { McpSettings } from '../../src/shared/mcp-settings';
import type { CopilotPlan } from '../../src/shared/copilot';
import type { AiConnectTestResult, AiModelsListResult, AiSettingsUpdate, AiSettingsView } from '../../src/shared/ai/settings';

/**
 * Snapshot of mock main-process state exposed to e2e specs.
 *
 * Captures recorded IPC-driven calls and current mock queue/workflow/AI state so
 * tests can assert side effects without reaching into implementation details.
 */
export interface TestSnapshot {
  windowCalls: string[];
  loginCalls: boolean[];
  revealCalls: string[];
  queueJobs: QueueJob[];
  queueState: { paused: boolean; concurrency: number };
  closeRequestedSubscribers: number;
  termsRejectCalls: number;
  mcpSetCalls: McpSettings[];
  mcpUiToolCalls: Array<{ name: string; args: Record<string, unknown> }>;
  aiSetCalls: AiSettingsUpdate[];
  workflows: WorkflowDefinition[];
  workflowBmfStatus: BmfStatus;
  workflowSaveCalls: WorkflowDefinition[];
  workflowStartCalls: WorkflowStartRequest[];
  workflowCancelCalls: string[];
}

function invoke(page: Page, method: string, args: unknown[]): Promise<unknown> {
  return page.evaluate(
    ([m, a]) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const control = (window as any).electronAPI.__test as Record<string, (...fnArgs: unknown[]) => unknown>;
      return control[m](...a);
    },
    [method, args] as const,
  );
}

export const mockApi = {
  setSelectFile: (page: Page, v: string | null) => invoke(page, 'setSelectFile', [v]),
  setSelectFiles: (page: Page, v: string[]) => invoke(page, 'setSelectFiles', [v]),
  setSelectFolderFiles: (page: Page, v: string[], folder: string | null = null) => invoke(page, 'setSelectFolderFiles', [v, folder]),
  setCopilotPlan: (page: Page, v: CopilotPlan | null) => invoke(page, 'setCopilotPlan', [v]),
  setCopilotPlanBehavior: (page: Page, v: 'resolve' | 'reject') => invoke(page, 'setCopilotPlanBehavior', [v]),
  setAiSettingsView: (page: Page, v: Partial<AiSettingsView>) => invoke(page, 'setAiSettingsView', [v]),
  setAiConnectResult: (page: Page, v: AiConnectTestResult) => invoke(page, 'setAiConnectResult', [v]),
  setAiModelsResult: (page: Page, v: AiModelsListResult) => invoke(page, 'setAiModelsResult', [v]),
  setExpandPaths: (page: Page, v: string[]) => invoke(page, 'setExpandPaths', [v]),
  setPathForFile: (page: Page, v: string | null) => invoke(page, 'setPathForFile', [v]),
  setSelectOutput: (page: Page, v: string | null) => invoke(page, 'setSelectOutput', [v]),
  setSelectDirectory: (page: Page, v: string | null) => invoke(page, 'setSelectDirectory', [v]),
  setMediaInfo: (page: Page, v: MediaInfo | null) => invoke(page, 'setMediaInfo', [v]),
  setImageInfo: (page: Page, v: ImageExifData | null) => invoke(page, 'setImageInfo', [v]),
  setImagePreview: (page: Page, v: string | null) => invoke(page, 'setImagePreview', [v]),
  setImageFileInfo: (page: Page, v: ImageFileInfo | null) => invoke(page, 'setImageFileInfo', [v]),
  setVideoPreview: (page: Page, v: string | null) => invoke(page, 'setVideoPreview', [v]),
  setCapabilities: (page: Page, v: EncoderCapabilities | null) => invoke(page, 'setCapabilities', [v]),
  setWorkflows: (page: Page, v: WorkflowDefinition[]) => invoke(page, 'setWorkflows', [v]),
  setBmfStatus: (page: Page, v: BmfStatus) => invoke(page, 'setBmfStatus', [v]),
  setWorkflowStartRunId: (page: Page, v: string) => invoke(page, 'setWorkflowStartRunId', [v]),
  setWorkflowStartBehavior: (page: Page, v: 'resolve' | 'reject') => invoke(page, 'setWorkflowStartBehavior', [v]),
  setWorkflowCancelResult: (page: Page, v: boolean) => invoke(page, 'setWorkflowCancelResult', [v]),
  getWorkflowSaveCalls: (page: Page) => invoke(page, 'get', []).then((snapshot) => (snapshot as TestSnapshot).workflowSaveCalls ?? []),
  getWorkflowStartCalls: (page: Page) => invoke(page, 'get', []).then((snapshot) => (snapshot as TestSnapshot).workflowStartCalls ?? []),
  getWorkflowCancelCalls: (page: Page) => invoke(page, 'get', []).then((snapshot) => (snapshot as TestSnapshot).workflowCancelCalls ?? []),
  setCompressImageResult: (page: Page, v: { savingPath: string; originalSizeBytes: number; compressedSizeBytes: number } | null) =>
    invoke(page, 'setCompressImageResult', [v]),
  setConvertBehavior: (page: Page, v: 'resolve' | 'reject' | 'hold') => invoke(page, 'setConvertBehavior', [v]),
  resolveConvert: (page: Page) => invoke(page, 'resolveConvert', []),
  rejectConvert: (page: Page) => invoke(page, 'rejectConvert', []),
  setQueueJobs: (page: Page, v: QueueJob[]) => invoke(page, 'setQueueJobs', [v]),
  setMuxQueueJobs: (page: Page, v: MuxQueueJob[]) => invoke(page, 'setMuxQueueJobs', [v]),
  setMuxQueueState: (page: Page, v: Partial<{ paused: boolean; concurrency: number }>) => invoke(page, 'setMuxQueueState', [v]),
  setQueueState: (page: Page, v: Partial<{ paused: boolean; concurrency: number }>) => invoke(page, 'setQueueState', [v]),
  setPlayerFrame: (page: Page, v: PlayerFrame | null) => invoke(page, 'setPlayerFrame', [v]),
  setWaveform: (page: Page, v: WaveformData | null) => invoke(page, 'setWaveform', [v]),
  setThumbnails: (page: Page, v: ThumbnailStrip | null) => invoke(page, 'setThumbnails', [v]),
  setMcpSettings: (page: Page, v: McpSettings) => invoke(page, 'setMcpSettings', [v]),
  getMcpSetCalls: (page: Page) => invoke(page, 'get', []).then((snapshot) => (snapshot as TestSnapshot).mcpSetCalls ?? []),
  getAiSetCalls: (page: Page) => invoke(page, 'get', []).then((snapshot) => (snapshot as TestSnapshot).aiSetCalls ?? []),
  emit: (page: Page, channel: string, payload: unknown) => invoke(page, 'emit', [channel, payload]),
  reset: (page: Page) => invoke(page, 'reset', []),
  get: (page: Page) => invoke(page, 'get', []) as Promise<TestSnapshot>,
};

/**
 * Emits a conversion-progress event shaped like the real `onConversionProgress`
 * subscription payload: `{ input, output, progress }`.
 */
export function emitConversionProgress(page: Page, input: string, output: string, progress: Partial<ConversionProgress>) {
  return mockApi.emit(page, 'conversion-progress', {
    input,
    output,
    progress: {
      percent: 0,
      time: '00:00:00',
      fps: 0,
      speed: '1.0x',
      eta: '00:00:00',
      bitrate: '0k',
      ...progress,
    },
  });
}

/** Emits a queue status-change event for a job. */
export function emitQueueStatusChange(page: Page, job: QueueJob) {
  return mockApi.emit(page, 'queue-status-change', job);
}

/** Emits a queue progress event for a job. */
export function emitQueueProgress(page: Page, job: QueueJob, progress: Partial<ConversionProgress>) {
  return mockApi.emit(page, 'queue-progress', {
    job,
    progress: {
      percent: 0,
      time: '00:00:00',
      fps: 0,
      speed: '1.0x',
      eta: '00:00:00',
      bitrate: '0k',
      ...progress,
    },
  });
}

/** Emits a mux queue status-change event for a job. */
export function emitMuxQueueStatusChange(page: Page, job: MuxQueueJob) {
  return mockApi.emit(page, 'mux-queue-status-change', job);
}

/** Emits a mux queue progress event for a job. */
export function emitMuxQueueProgress(page: Page, job: MuxQueueJob, progress: Partial<ConversionProgress>) {
  return mockApi.emit(page, 'mux-queue-progress', {
    job,
    progress: {
      percent: 0,
      time: '00:00:00',
      fps: 0,
      speed: '1.0x',
      eta: '00:00:00',
      bitrate: '0k',
      ...progress,
    },
  });
}

/**
 * The sequence number handed to the next emitted log entry.
 *
 * The main process's log hub stamps every entry it distributes with a
 * monotonic sequence number, and the renderer's shared log feed uses that
 * number to order and de-duplicate entries. An emitted entry without one is
 * dropped, so the mock has to stamp it too.
 */
let logSeq = 0;

/**
 * Emits a workflow progress event through the mock electron API bridge.
 *
 * Forwards the event to the renderer's workflow progress subscription channel.
 * @param {Page} page - Renderer page hosting the mock preload.
 * @param {WorkflowProgressEvent} event - Workflow progress payload to emit.
 * @returns {Promise<unknown>} Result of the mock bridge invocation.
 */
export function emitWorkflowProgress(page: Page, event: WorkflowProgressEvent) {
  return mockApi.emit(page, 'workflow-progress', event);
}

/** Emits a log message entry to the renderer log panel. */
export function emitLogMessage(page: Page, entry: Partial<LogEntry>) {
  logSeq += 1;
  return mockApi.emit(page, 'log-message', {
    timestamp: new Date().toISOString(),
    level: 'INFO',
    text: 'mock log entry',
    source: 'main',
    seq: logSeq,
    ...entry,
  });
}
