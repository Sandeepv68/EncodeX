import type { WorkflowBackend, WorkflowNode } from '../../../shared/workflows/types';

export interface WorkflowToolbarProps {
  issueCount: number;
  isDirty: boolean;
  hasDefinition: boolean;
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
  embedded?: boolean;
  onCancel: (runId: string) => void;
  onRerun: () => void;
  onProbeInput: (path?: string) => void;
  onSelectRuntimeInput: () => void;
}

export interface WorkflowInspectorProps {
  embedded?: boolean;
  /** Opens the native file dialog for the given input node. */
  onBrowseInput?: (nodeId: string) => Promise<unknown>;
}

export interface WorkflowNodePaletteProps {
  embedded?: boolean;
  collapsed?: boolean;
}

export interface WorkflowNodeLibraryProps {
  collapsed: boolean;
  onToggleCollapsed: () => void;
}

export type WorkflowDetailTab = 'inspector' | 'console';

export interface WorkflowDetailPanelProps {
  onCancel: (runId: string) => void;
  onRerun: () => void;
  onProbeInput: (path?: string) => void;
  onSelectRuntimeInput: () => void;
  /** Opens the native file dialog for the given input node. */
  onBrowseInput?: (nodeId: string) => Promise<unknown>;
}

export interface WorkflowLibraryDrawerProps {
  open: boolean;
  onClose: () => void;
}

export interface WorkflowOperationFieldsProps {
  node: WorkflowNode;
  defaultBackend: WorkflowBackend;
}
