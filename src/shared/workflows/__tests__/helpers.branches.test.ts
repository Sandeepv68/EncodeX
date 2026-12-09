import { describe, expect, it } from 'vitest';
import { isBoundedWorkflowJsonValue } from '../limits';
import { workflowOperationSupportsMedia, isExecutableWorkflowNodeKind } from '../node-kinds';
import { workflowReferences, isValidWorkflowId, resolveWorkflowReferences } from '../references';
import { validateWorkflow } from '../validate';
import { createWorkflowDefinition, createWorkflowEdge, createWorkflowNode } from '../defaults';
import type { WorkflowDefinition, WorkflowNodeData } from '../types';

function definition(): WorkflowDefinition {
  return createWorkflowDefinition('auto-1', 'Demo', 1, {
    graph: {
      nodes: [
        createWorkflowNode('input-1', 'input', { x: 0, y: 0 }, { data: { kind: 'input', path: 'C:/in.mp4' } }),
        createWorkflowNode('op-1', 'transcode', { x: 1, y: 0 }, { data: { kind: 'transcode', options: {} } }),
        createWorkflowNode('output-1', 'output', { x: 2, y: 0 }, { data: { kind: 'output', path: 'C:/out.mp4' } }),
      ],
      edges: [createWorkflowEdge('input-1', 'op-1'), createWorkflowEdge('op-1', 'output-1')],
    },
  });
}

describe('workflow helper branches', () => {
  it('rejects non-objects, oversized structures, hostile keys, and exotic objects', () => {
    expect(isBoundedWorkflowJsonValue(() => undefined)).toBe(false);
    expect(isBoundedWorkflowJsonValue(Array.from({ length: 500 }, () => Array.from({ length: 21 }, () => [])))).toBe(false);
    expect(isBoundedWorkflowJsonValue(new Array(501).fill(1))).toBe(false);
    expect(isBoundedWorkflowJsonValue(new Date())).toBe(false);

    const getterObject = Object.defineProperty({}, 'value', { get: () => 1, enumerable: true });
    expect(isBoundedWorkflowJsonValue(getterObject)).toBe(false);

    const keysThrow = new Proxy(
      {},
      {
        ownKeys: () => {
          throw new Error('blocked');
        },
      },
    );
    expect(isBoundedWorkflowJsonValue(keysThrow)).toBe(false);

    const prototypeThrows = new Proxy(
      {},
      {
        getPrototypeOf: () => {
          throw new Error('blocked');
        },
      },
    );
    expect(isBoundedWorkflowJsonValue(prototypeThrows)).toBe(false);
  });

  it('reports capability differences for executable and non-executable kinds', () => {
    expect(isExecutableWorkflowNodeKind('stage')).toBe(false);
    expect(workflowOperationSupportsMedia('stage', 'video')).toBe(false);
    expect(workflowOperationSupportsMedia('transcode', 'video')).toBe(true);
  });

  it('collects references from nested objects and deduplicates repeated tokens', () => {
    const references = workflowReferences({
      nested: { first: '{{op.output}}' },
      list: ['{{op.output}}', '{{other.mediaInfo.streams.0.codec_name}}'],
    });
    expect(references).toEqual([
      { field: 'nested', nodeId: 'op', path: 'output' },
      { field: 'list', nodeId: 'op', path: 'output' },
      { field: 'list', nodeId: 'other', path: 'mediaInfo.streams.0.codec_name' },
    ]);
    expect(isValidWorkflowId('1bad')).toBe(false);
    expect(resolveWorkflowReferences(42, {})).toBe(42);
    expect(resolveWorkflowReferences('{{op.output.deep}}', { op: { output: 'scalar' } })).toBe('{{op.output.deep}}');
  });

  it('reports invalid node ids, kinds, self-dependencies, and unsafe paths', () => {
    const invalid = definition();
    invalid.graph.nodes.push(createWorkflowNode('1bad', 'bogus' as never, { x: 9, y: 9 }));
    invalid.graph.nodes.push(createWorkflowNode('bad-kind', 'bogus' as never, { x: 10, y: 9 }));
    invalid.graph.nodes[1].data = { kind: 'transcode', options: { source: '{{op-1.output}}' } } as unknown as WorkflowNodeData;
    invalid.graph.nodes[2].data = { kind: 'output', path: 'C:/bad:name.mp4' };

    const codes = validateWorkflow(invalid).map((issue) => issue.code);
    expect(codes).toContain('invalid_node_kind');
    expect(codes).toContain('self_dependency');
    expect(codes).toContain('invalid_output_path_template');
  });

  it('skips invalid reference ids supplied by a hostile matchAll iterator', () => {
    const original = RegExp.prototype[Symbol.matchAll];
    RegExp.prototype[Symbol.matchAll] = function* () {
      yield { 1: '1bad', 2: 'output' } as unknown as RegExpMatchArray;
    } as never;
    try {
      const invalid = definition();
      invalid.graph.nodes[1].data = { kind: 'transcode', options: { source: 'ignored' } } as unknown as WorkflowNodeData;
      expect(() => validateWorkflow(invalid)).not.toThrow();
    } finally {
      RegExp.prototype[Symbol.matchAll] = original;
    }
  });
});
