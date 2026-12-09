import type { WorkflowBackend, WorkflowNode } from '../../../shared/workflows/types';

export interface WorkflowToolbarProps {
  name: string;
  issueCount: number;
  isDirty: boolean;
  hasDefinition: boolean;
  onRename: (name: string) => void;
  onNew: () => void;
  onOpenLibrary: () => void;
  onSave: () => void;
  onSaveAs: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onImport: () => void;
  onExport: () => void;
  onSelectInput: () => void;
  onSettings: () => void;
  onRun: () => void;
  isRunning: boolean;
  onCancel: () => void;
}

export interface WorkflowRunPanelProps {
  onCancel: (runId: string) => void;
  onRerun: () => void;
  onProbeInput: (path?: string) => void;
  onSelectRuntimeInput: () => void;
}

export interface WorkflowLibraryDrawerProps {
  open: boolean;
  onClose: () => void;
}

export interface WorkflowOperationFieldsProps {
  node: WorkflowNode;
  defaultBackend: WorkflowBackend;
}
