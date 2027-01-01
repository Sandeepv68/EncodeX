import type { WorkflowDefinition, WorkflowMediaKind, WorkflowRuntime } from '../../shared/workflows/types';
import type { WorkflowState } from '../stores/types';

/** Public API returned by the workflows hook, combining store state with async workflow actions. */
export type UseWorkflowsResult = Omit<
  WorkflowState,
  | 'initialize'
  | 'saveWorkflow'
  | 'saveWorkflowAs'
  | 'loadWorkflow'
  | 'deleteWorkflow'
  | 'duplicateWorkflow'
  | 'importWorkflow'
  | 'exportWorkflow'
> & {
  initialize: () => Promise<WorkflowDefinition[]>;
  saveWorkflow: () => Promise<WorkflowDefinition | null>;
  saveWorkflowAs: (name: string) => Promise<WorkflowDefinition | null>;
  loadWorkflow: (id: string) => Promise<WorkflowDefinition | null>;
  deleteWorkflow: (id: string) => Promise<boolean>;
  duplicateWorkflow: (id: string) => Promise<WorkflowDefinition | null>;
  importWorkflow: () => Promise<WorkflowDefinition | null>;
  exportWorkflow: (id: string) => Promise<string | null>;
  selectInput: () => Promise<void>;
  browseInput: (nodeId: string) => Promise<WorkflowMediaKind | null>;
  browseOutput: (nodeId: string) => Promise<string | null>;
  selectRuntimeInput: () => Promise<WorkflowMediaKind | null>;
  probeInput: (pathOverride?: string) => Promise<WorkflowMediaKind | null>;
  run: (override?: Partial<WorkflowRuntime>) => Promise<string | null>;
  rerun: () => Promise<string | null>;
  cancel: (runId: string) => Promise<boolean>;
  cancelActiveRuns: () => Promise<boolean>;
};
