import type { ConversionOptions } from '../../../shared/types';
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
  /** Opens the native save dialog for the given output node. */
  onBrowseOutput?: (nodeId: string) => Promise<unknown>;
}

export interface WorkflowNodePaletteProps {
  embedded?: boolean;
  collapsed?: boolean;
  layout?: 'vertical' | 'horizontal';
}

export interface WorkflowNodeLibraryProps {
  /** Orientation of the library: a side column or a strip above the canvas. */
  layout: 'vertical' | 'horizontal';
  /** Condensed (icon only) mode, applied to the current layout. */
  collapsed: boolean;
  onToggleCollapsed: () => void;
  onToggleLayout: () => void;
}

export type WorkflowDetailTab = 'inspector' | 'console';

export interface WorkflowDetailPanelProps {
  onCancel: (runId: string) => void;
  onRerun: () => void;
  onProbeInput: (path?: string) => void;
  onSelectRuntimeInput: () => void;
  /** Opens the native file dialog for the given input node. */
  onBrowseInput?: (nodeId: string) => Promise<unknown>;
  /** Opens the native save dialog for the given output node. */
  onBrowseOutput?: (nodeId: string) => Promise<unknown>;
}

export interface WorkflowLibraryDrawerProps {
  open: boolean;
  onClose: () => void;
}

export interface WorkflowOperationFieldsProps {
  node: WorkflowNode;
  defaultBackend: WorkflowBackend;
}

/** Props shared by the per-operation property forms of the workflow inspector. */
export interface WorkflowNodeOptionFieldsProps {
  /** The conversion options currently stored on the operation node. */
  options: ConversionOptions;
  /** Writes a single conversion option back onto the operation node. */
  updateOption: <K extends keyof ConversionOptions>(key: K, value: ConversionOptions[K]) => void;
}
