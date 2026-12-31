/**
 * @fileoverview Types shared by Workflows React Flow components.
 */

import type { Node } from '@xyflow/react';
import type { ReactNode } from 'react';
import type {
  WorkflowBackend,
  WorkflowIssueCode,
  WorkflowNode,
  WorkflowNodeKind,
  WorkflowRunStatus,
} from '../../../shared/workflows/types';

/** MIME type used to move node kinds from the palette onto the canvas. */
export const WORKFLOW_DND_MIME = 'application/x-encodex-workflow-node';

/** Data attached to every custom React Flow node. */
export interface WorkflowFlowNodeData extends Record<string, unknown> {
  workflowNode: WorkflowNode;
  label: string;
  status?: WorkflowRunStatus;
  issueCodes: WorkflowIssueCode[];
  /** Human-readable validation messages for the issues on this node. */
  issueMessages?: string[];
  /** Progress of this node's own work, as a percentage of that node. */
  progress?: number;
  /** Backend the node runs on, resolved against the workflow default. */
  backend?: WorkflowBackend;
}

/** React Flow node specialised for the workflow editor. */
export type WorkflowFlowNode = Node<WorkflowFlowNodeData, WorkflowNodeKind>;

/** Props received by every custom workflow node component. */
export type WorkflowNodeComponentProps = { data: WorkflowFlowNodeData; selected?: boolean };

/** Props received by the shared canvas node card. */
export interface WorkflowNodeCardProps {
  /** Id of the node, used for the card's test id. */
  id: string;
  /** Data attached to the node by the canvas. */
  data: WorkflowFlowNodeData;
  /** True while the node is selected on the canvas. */
  selected?: boolean;
  /** React Flow handles rendered inside the card. */
  children?: ReactNode;
}

/** Props received by the circular run-status indicator of a node. */
export interface WorkflowNodeStatusProps {
  /** Current run status of the node. */
  status: WorkflowRunStatus;
  /** Progress of the node's own work, as a percentage. */
  progress?: number;
}
