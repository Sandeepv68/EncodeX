import { describe, expect, it } from 'vitest';
import { workflowNodeStatuses } from '../node-status';
import { createWorkflowDefinition, createWorkflowEdge, createWorkflowNode } from '../defaults';
import { WORKFLOW_KIND, WORKFLOW_RUN_STATUS } from '../types';
import type { WorkflowDefinition } from '../types';

function definition(): WorkflowDefinition {
  return createWorkflowDefinition('auto-1', 'Demo', 1, {
    graph: {
      nodes: [
        createWorkflowNode('input-1', WORKFLOW_KIND.INPUT, { x: 0, y: 0 }, { data: { kind: WORKFLOW_KIND.INPUT, path: '/in.mp4' } }),
        createWorkflowNode('op-1', WORKFLOW_KIND.TRANSCODE, { x: 1, y: 0 }, { data: { kind: WORKFLOW_KIND.TRANSCODE, options: {} } }),
        createWorkflowNode('output-1', WORKFLOW_KIND.OUTPUT, { x: 2, y: 0 }, { data: { kind: WORKFLOW_KIND.OUTPUT, path: '/out.mp4' } }),
      ],
      edges: [createWorkflowEdge('input-1', 'op-1'), createWorkflowEdge('op-1', 'output-1')],
    },
  });
}

describe('workflow node statuses', () => {
  it('marks the input node complete once a file is selected for it', () => {
    const statuses = workflowNodeStatuses(definition(), undefined);
    expect(statuses.get('input-1')).toBe(WORKFLOW_RUN_STATUS.SUCCEEDED);
    expect(statuses.has('op-1')).toBe(false);
    expect(statuses.has('output-1')).toBe(false);
  });

  it('leaves the input node pending while it has no file', () => {
    const graph = definition();
    graph.graph.nodes[0].data = { kind: WORKFLOW_KIND.INPUT };
    const statuses = workflowNodeStatuses(graph, undefined);
    expect(statuses.has('input-1')).toBe(false);
  });

  it('marks the output node complete once every other node is complete', () => {
    const statuses = workflowNodeStatuses(definition(), { 'op-1': WORKFLOW_RUN_STATUS.SUCCEEDED });
    expect(statuses.get('output-1')).toBe(WORKFLOW_RUN_STATUS.SUCCEEDED);
  });

  it('keeps the output node pending while an operation is still running or failed', () => {
    expect(workflowNodeStatuses(definition(), { 'op-1': WORKFLOW_RUN_STATUS.RUNNING }).has('output-1')).toBe(false);
    expect(workflowNodeStatuses(definition(), { 'op-1': WORKFLOW_RUN_STATUS.FAILED }).has('output-1')).toBe(false);
  });

  it('keeps the output node pending while it has no destination', () => {
    const graph = definition();
    graph.graph.nodes[2].data = { kind: WORKFLOW_KIND.OUTPUT, path: '' };
    const statuses = workflowNodeStatuses(graph, { 'op-1': WORKFLOW_RUN_STATUS.SUCCEEDED });
    expect(statuses.has('output-1')).toBe(false);
  });

  it('prefers the status reported by the run over the derived one', () => {
    const statuses = workflowNodeStatuses(definition(), { 'input-1': WORKFLOW_RUN_STATUS.FAILED });
    expect(statuses.get('input-1')).toBe(WORKFLOW_RUN_STATUS.FAILED);
  });
});
