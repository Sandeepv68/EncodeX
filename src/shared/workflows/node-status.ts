/**
 * @fileoverview Derives the status shown on every node of the workflow canvas.
 *
 * A run only reports statuses for the operation nodes it executes, so the
 * source and the destination node would keep their queued indicator even when
 * the workflow ran through. The editor therefore derives the status of the
 * input and the output node from the state of the graph: the input node is
 * complete once a file is selected for it, and the output node is complete
 * once every other node is complete and it has a destination.
 */

import { WORKFLOW_KIND, WORKFLOW_RUN_STATUS } from './types';
import type { WorkflowDefinition, WorkflowNode, WorkflowRunStatus } from './types';

/** True when the node carries a non-empty path. */
function hasPath(node: WorkflowNode): boolean {
  const path = node.data.kind === WORKFLOW_KIND.INPUT || node.data.kind === WORKFLOW_KIND.OUTPUT ? node.data.path : undefined;
  return typeof path === 'string' && path.trim().length > 0;
}

/**
 * Maps every node of a definition to the status shown on the canvas.
 *
 * The status of a run always wins, because a node that failed or is running
 * says more than the state of the editor. Nodes the run does not report are
 * derived: the input node is complete once a file is selected for it, and the
 * output node is complete once every other node of the graph is complete and
 * it has a destination of its own.
 *
 * @param {WorkflowDefinition} definition - The edited workflow.
 * @param {Record<string, WorkflowRunStatus>} [runStatuses] - Statuses reported
 *   by the current run, keyed by node id.
 * @returns {Map<string, WorkflowRunStatus>} The status per node id.
 */
export function workflowNodeStatuses(
  definition: WorkflowDefinition,
  runStatuses: Record<string, WorkflowRunStatus> | undefined,
): Map<string, WorkflowRunStatus> {
  const statuses = new Map<string, WorkflowRunStatus>();
  const nodes = definition.graph?.nodes ?? [];

  const isComplete = (node: WorkflowNode): boolean => {
    const runStatus = runStatuses?.[node.id];
    if (runStatus) return runStatus === WORKFLOW_RUN_STATUS.SUCCEEDED;
    return node.data.kind === WORKFLOW_KIND.INPUT && hasPath(node);
  };

  for (const node of nodes) {
    const runStatus = runStatuses?.[node.id];
    if (runStatus) {
      statuses.set(node.id, runStatus);
      continue;
    }
    if (node.data.kind === WORKFLOW_KIND.INPUT) {
      if (hasPath(node)) statuses.set(node.id, WORKFLOW_RUN_STATUS.SUCCEEDED);
      continue;
    }
    if (node.data.kind === WORKFLOW_KIND.OUTPUT) {
      const othersComplete = nodes.every((other) => other.id === node.id || isComplete(other));
      if (othersComplete && hasPath(node)) statuses.set(node.id, WORKFLOW_RUN_STATUS.SUCCEEDED);
    }
  }

  return statuses;
}
