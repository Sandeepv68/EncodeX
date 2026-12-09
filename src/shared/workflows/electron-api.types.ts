/**
 * @fileoverview Renderer bridge typings for the workflow library and run APIs.
 *
 * Augments the exported `ElectronAPI` interface without editing renderer files.
 */

import type { WorkflowDefinition, WorkflowDuplicateRequest, WorkflowProgressEvent, WorkflowStartRequest } from './types';

/** Workflow methods added to `window.electronAPI`. */
export interface WorkflowElectronApi {
  workflowList(): Promise<WorkflowDefinition[]>;
  workflowGet(id: string): Promise<WorkflowDefinition | null>;
  workflowSave(definition: WorkflowDefinition): Promise<WorkflowDefinition>;
  workflowDelete(id: string): Promise<boolean>;
  workflowDuplicate(request: WorkflowDuplicateRequest): Promise<WorkflowDefinition | null>;
  workflowImport(): Promise<WorkflowDefinition | null>;
  workflowExport(id: string): Promise<string | null>;
  workflowStart(request: WorkflowStartRequest): Promise<string>;
  workflowCancel(runId: string): Promise<boolean>;
  onWorkflowStatus(cb: (event: WorkflowProgressEvent) => void): () => void;
  onWorkflowProgress(cb: (event: WorkflowProgressEvent) => void): () => void;
  onWorkflowEvent(cb: (event: WorkflowProgressEvent) => void): () => void;
}

declare module '../../renderer/electron-api' {
  interface ElectronAPI extends WorkflowElectronApi {}
}
