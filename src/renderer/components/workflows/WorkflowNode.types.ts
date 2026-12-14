/**
 * @fileoverview Types shared by Workflows React Flow components.
 */

import type { Node } from '@xyflow/react';
import type { WorkflowIssueCode, WorkflowNode, WorkflowNodeKind, WorkflowRunStatus } from '../../../shared/workflows/types';

/** MIME type used to move node kinds from the palette onto the canvas. */
export const WORKFLOW_DND_MIME = 'application/x-encodex-workflow-node';

/** MIME type used to reposition an existing stage by dragging it onto the canvas. */
export const WORKFLOW_STAGE_DND_MIME = 'application/x-encodex-workflow-stage';

/** Data attached to every custom React Flow node. */
export interface WorkflowFlowNodeData extends Record<string, unknown> {
  workflowNode: WorkflowNode;
  label: string;
  status?: WorkflowRunStatus;
  issueCodes: WorkflowIssueCode[];
}

/** React Flow node specialised for the workflow editor. */
export type WorkflowFlowNode = Node<WorkflowFlowNodeData, WorkflowNodeKind>;

/** Props received by every custom workflow node component. */
export type WorkflowNodeComponentProps = { data: WorkflowFlowNodeData; selected?: boolean };
