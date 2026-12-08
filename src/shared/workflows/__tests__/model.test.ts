import { describe, it, expect } from 'vitest';
import { createWorkflowDefinition, createWorkflowEdge, createWorkflowNode, createWorkflowSettings } from '../defaults';
import { isExecutableWorkflowNodeKind, workflowOperationSupportsMedia } from '../node-kinds';
import type { WorkflowDefinition } from '../types';

function makeValidDefinition(): WorkflowDefinition {
  return createWorkflowDefinition('auto-1', 'Demo', 1, {
    graph: {
      nodes: [
        createWorkflowNode('input-1', 'input', { x: 0, y: 0 }, { data: { kind: 'input', path: 'C:/source.mp4' } }),
        createWorkflowNode('stage-1', 'stage', { x: 1, y: 0 }, { data: { kind: 'stage', name: 'Normalize' } }),
        createWorkflowNode(
          'op-1',
          'transcode',
          { x: 2, y: 0 },
          { stageId: 'stage-1', data: { kind: 'transcode', options: { videoCodec: 'libx264' } } },
        ),
        createWorkflowNode('output-1', 'output', { x: 3, y: 0 }, { data: { kind: 'output', path: 'C:/out.mp4' } }),
      ],
      edges: [createWorkflowEdge('input-1', 'op-1'), createWorkflowEdge('op-1', 'output-1')],
    },
  });
}

describe('workflow defaults and node kinds', () => {
  it('creates independent default settings', () => {
    const first = createWorkflowSettings();
    const second = createWorkflowSettings({ defaultBackend: 'BMF' });
    expect(first.defaultBackend).toBe('FFMPEG');
    expect(second.defaultBackend).toBe('BMF');
    expect(first).not.toBe(second);
  });

  it('creates a valid empty definition', () => {
    const definition = createWorkflowDefinition('id', 'Name', 42);
    expect(definition).toMatchObject({ version: 1, createdAt: 42, updatedAt: 42 });
    expect(definition.graph).toEqual({ nodes: [], edges: [] });
  });

  it('identifies executable nodes and media compatibility', () => {
    expect(isExecutableWorkflowNodeKind('transcode')).toBe(true);
    expect(isExecutableWorkflowNodeKind('input')).toBe(false);
    expect(workflowOperationSupportsMedia('compressImage', 'image')).toBe(true);
    expect(workflowOperationSupportsMedia('extractAudio', 'image')).toBe(false);
  });

  it('builds a fully connected valid definition fixture', () => {
    expect(makeValidDefinition().graph.nodes).toHaveLength(4);
  });
});
