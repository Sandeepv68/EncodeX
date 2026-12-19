/**
 * @fileoverview Coverage for resolving which file feeds a workflow operation
 * node, which is what the source-stream picker probes.
 */

import { describe, expect, it } from 'vitest';
import { createWorkflowDefinition, createWorkflowNode, createWorkflowEdge } from '../defaults';
import { WORKFLOW_KIND } from '../types';
import { nodeReadsWorkflowInput, workflowOperationChain, workflowSourceFilePath } from '../input-source';

/** Builds a definition with an input node and the given operation chain. */
function definitionWith(path: string | undefined, operationIds: string[]): ReturnType<typeof createWorkflowDefinition> {
  const nodes = [
    createWorkflowNode(
      'input-1',
      WORKFLOW_KIND.INPUT,
      { x: 0, y: 0 },
      {
        data: { kind: WORKFLOW_KIND.INPUT, path },
      },
    ),
    ...operationIds.map((id, index) =>
      createWorkflowNode(
        id,
        WORKFLOW_KIND.TRANSCODE,
        { x: index + 1, y: 0 },
        {
          data: { kind: WORKFLOW_KIND.TRANSCODE, options: {} },
        },
      ),
    ),
  ];
  const edges = operationIds.map((id, index) => createWorkflowEdge(index === 0 ? 'input-1' : operationIds[index - 1], id));
  return createWorkflowDefinition('auto-1', 'Pipeline', 1, { graph: { nodes, edges } });
}

describe('workflow input source', () => {
  it('prefers the runtime input path over the stored one', () => {
    const definition = definitionWith('/stored.mkv', ['op-1']);

    expect(workflowSourceFilePath(definition, '/runtime.mkv')).toBe('/runtime.mkv');
    expect(workflowSourceFilePath(definition, null)).toBe('/stored.mkv');
    expect(workflowSourceFilePath(definition, undefined)).toBe('/stored.mkv');
  });

  it('reports no source when the workflow has no input path', () => {
    expect(workflowSourceFilePath(definitionWith(undefined, ['op-1']))).toBeUndefined();
    expect(workflowSourceFilePath(null)).toBeUndefined();
  });

  it('lists the executable nodes in execution order', () => {
    const definition = definitionWith('/in.mkv', ['op-1', 'op-2']);

    expect(workflowOperationChain(definition)).toEqual(['op-1', 'op-2']);
    expect(workflowOperationChain(null)).toEqual([]);
  });

  it('knows which node reads the workflow input directly', () => {
    const definition = definitionWith('/in.mkv', ['op-1', 'op-2']);

    expect(nodeReadsWorkflowInput(definition, 'op-1')).toBe(true);
    expect(nodeReadsWorkflowInput(definition, 'op-2')).toBe(false);
  });
});
