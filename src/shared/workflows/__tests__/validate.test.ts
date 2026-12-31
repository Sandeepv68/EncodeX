import { describe, it, expect } from 'vitest';
import { validateWorkflow, topologicalNodeOrder } from '../validate';
import { createWorkflowDefinition, createWorkflowEdge, createWorkflowNode } from '../defaults';
import type { ConversionOptions } from '../../types';
import type { OperationNodeData, WorkflowDefinition, WorkflowMediaKind } from '../types';

function validDefinition(): WorkflowDefinition {
  return createWorkflowDefinition('auto-1', 'Demo', 1, {
    graph: {
      nodes: [
        createWorkflowNode('input-1', 'input', { x: 0, y: 0 }, { data: { kind: 'input', path: 'C:/source.mp4' } }),
        createWorkflowNode('op-1', 'transcode', { x: 1, y: 0 }, { data: { kind: 'transcode', options: { videoCodec: 'libx264' } } }),
        createWorkflowNode('output-1', 'output', { x: 2, y: 0 }, { data: { kind: 'output', path: 'C:/out.mp4' } }),
      ],
      edges: [createWorkflowEdge('input-1', 'op-1'), createWorkflowEdge('op-1', 'output-1')],
    },
  });
}

interface ChainStep {
  id: string;
  kind: OperationNodeData['kind'];
  options?: ConversionOptions;
}

function chainDefinition(steps: ChainStep[], mediaKind: WorkflowMediaKind = 'unknown', path = 'C:/source'): WorkflowDefinition {
  const nodes = [
    createWorkflowNode('input-1', 'input', { x: 0, y: 0 }, { data: { kind: 'input', path, mediaKind } }),
    ...steps.map((step, index) =>
      createWorkflowNode(step.id, step.kind, { x: index + 1, y: 0 }, { data: { kind: step.kind, options: step.options ?? {} } }),
    ),
    createWorkflowNode('output-1', 'output', { x: steps.length + 1, y: 0 }, { data: { kind: 'output', path: 'C:/out.mp4' } }),
  ];
  const ids = nodes.map((node) => node.id);
  const edges = ids.slice(1).map((id, index) => createWorkflowEdge(ids[index], id));
  return createWorkflowDefinition('chain', 'Chain', 1, { graph: { nodes, edges } });
}

describe('validateWorkflow', () => {
  it('accepts a valid definition', () => {
    expect(validateWorkflow(validDefinition())).toEqual([]);
  });

  it('reports empty graph, missing input, and missing output', () => {
    const codes = validateWorkflow(createWorkflowDefinition('id', 'Empty', 1)).map((issue) => issue.code);
    expect(codes).toEqual(['empty_graph', 'missing_input', 'missing_output']);
  });

  it('accepts runtime input/output overrides instead of nodes', () => {
    const definition = validDefinition();
    definition.graph.nodes = definition.graph.nodes.filter((node) => node.kind === 'transcode');
    definition.graph.edges = [];
    expect(validateWorkflow(definition, { inputPath: 'C:/src.mp4', outputPath: 'C:/dst.mp4' })).toEqual([]);
  });

  it('detects duplicate node ids and invalid kinds', () => {
    const definition = validDefinition();
    definition.graph.nodes.push({ ...definition.graph.nodes[1], id: 'op-1' });
    const codes = validateWorkflow(definition).map((issue) => issue.code);
    expect(codes).toContain('duplicate_node_id');
  });

  it('detects cycles using dependency ids', () => {
    const definition = validDefinition();
    definition.graph.nodes.push(createWorkflowNode('op-2', 'cut', { x: 2, y: 1 }, { data: { kind: 'cut', options: {} } }));
    definition.graph.edges = [
      createWorkflowEdge('input-1', 'op-1'),
      createWorkflowEdge('op-1', 'op-2'),
      createWorkflowEdge('op-2', 'op-1'),
      createWorkflowEdge('op-2', 'output-1'),
    ];
    expect(validateWorkflow(definition).map((issue) => issue.code)).toContain('cycle');
    expect(topologicalNodeOrder(definition)).toHaveLength(1);
  });

  it('detects a disconnected executable node', () => {
    const definition = validDefinition();
    definition.graph.nodes.push(createWorkflowNode('loose', 'remux', { x: 9, y: 9 }, { data: { kind: 'remux', options: {} } }));
    expect(validateWorkflow(definition).map((issue) => issue.code)).toContain('disconnected_node');
  });

  it('rejects unavailable backends from runtime', () => {
    const definition = validDefinition();
    definition.graph.nodes[1].data = { kind: 'transcode', backend: 'BMF', options: {} };
    expect(validateWorkflow(definition, { availableBackends: ['FFMPEG'] }).map((issue) => issue.code)).toContain('backend_unavailable');
  });

  it('rejects unsupported media kinds at runtime', () => {
    const definition = validDefinition();
    definition.graph.nodes[1] = createWorkflowNode(
      'op-1',
      'compressImage',
      { x: 1, y: 0 },
      {
        data: { kind: 'compressImage', options: {} },
      },
    );
    expect(validateWorkflow(definition, { mediaKind: 'audio' }).map((issue) => issue.code)).toContain(
      'unsupported_operation_for_media_kind',
    );
  });

  it('reports the first executable node when it cannot consume the runtime media kind', () => {
    const definition = createWorkflowDefinition('no-input', 'NoInput', 1, {
      graph: {
        nodes: [createWorkflowNode('op-1', 'compressImage', { x: 0, y: 0 }, { data: { kind: 'compressImage', options: {} } })],
        edges: [],
      },
    });

    const issue = validateWorkflow(definition, { mediaKind: 'video' }).find(
      (entry) => entry.code === 'unsupported_operation_for_media_kind',
    );
    expect(issue).toEqual(
      expect.objectContaining({
        nodeId: 'op-1',
        message: expect.stringContaining('does not support the video input'),
      }),
    );
  });

  it('rejects invalid references and unsafe output templates', () => {
    const definition = validDefinition();
    definition.graph.nodes[1].data = {
      kind: 'transcode',
      options: { videoFilters: ['{{missing.bad}}'] },
      outputTemplate: 'C:/bad?name.mp4',
    };
    const codes = validateWorkflow(definition).map((issue) => issue.code);
    expect(codes).toContain('invalid_reference');
    expect(codes).toContain('invalid_output_path_template');
  });

  it('requires an output path', () => {
    const definition = validDefinition();
    definition.graph.nodes[2].data = { kind: 'output', path: '' };
    expect(validateWorkflow(definition).map((issue) => issue.code)).toContain('missing_required_option');
  });

  it('rejects a node that cannot consume image output from the previous node', () => {
    const issues = validateWorkflow(chainDefinition([{ id: 'op-1', kind: 'cut' }], 'image'));
    expect(issues).toEqual([
      expect.objectContaining({
        code: 'incompatible_node_input',
        nodeId: 'op-1',
        message: expect.stringContaining('image output produced by "input-1" (input)'),
      }),
    ]);
  });

  it('tracks image to video transcoding when validating downstream nodes', () => {
    const definition = chainDefinition(
      [
        { id: 'op-1', kind: 'transcode', options: { videoCodec: 'libx264' } },
        { id: 'op-2', kind: 'compressImage' },
      ],
      'image',
    );
    expect(validateWorkflow(definition)).toEqual([
      expect.objectContaining({
        code: 'incompatible_node_input',
        nodeId: 'op-2',
        message: expect.stringContaining('video output produced by "op-1" (transcode)'),
      }),
    ]);
  });

  it('accepts image-preserving transcode before compressImage', () => {
    const definition = chainDefinition(
      [
        { id: 'op-1', kind: 'transcode', options: { copy: true } },
        { id: 'op-2', kind: 'compressImage' },
      ],
      'image',
    );
    expect(validateWorkflow(definition)).toEqual([]);
  });

  it('rejects video operations after an audio-only extractAudio output', () => {
    const definition = chainDefinition([
      { id: 'op-1', kind: 'extractAudio' },
      { id: 'op-2', kind: 'cut' },
    ]);
    expect(validateWorkflow(definition)).toEqual([
      expect.objectContaining({
        code: 'incompatible_node_input',
        nodeId: 'op-2',
        message: expect.stringContaining('audio-only output produced by "op-1" (extractAudio)'),
      }),
    ]);
  });

  it('rejects downstream operations when a previous step breaks the single-file chain', () => {
    const definition = chainDefinition([
      { id: 'op-1', kind: 'transcode', options: { video: false, audio: false } },
      { id: 'op-2', kind: 'cut' },
    ]);
    expect(validateWorkflow(definition)).toEqual([
      expect.objectContaining({
        code: 'incompatible_node_input',
        nodeId: 'op-2',
        message: expect.stringContaining('does not produce a single intermediate file'),
      }),
    ]);
  });

  it('accepts compressImage when the input path and media kind are empty', () => {
    const definition = chainDefinition([{ id: 'op-1', kind: 'compressImage' }], 'unknown', '');
    expect(validateWorkflow(definition, { mediaKind: undefined })).toEqual([]);
  });

  it('emits only one runtime media-kind issue for an incompatible first operation', () => {
    const definition = chainDefinition([{ id: 'op-1', kind: 'compressImage' }], 'audio');
    const issues = validateWorkflow(definition, { mediaKind: 'audio' });
    expect(issues.filter((issue) => issue.code === 'unsupported_operation_for_media_kind')).toHaveLength(1);
    expect(issues.filter((issue) => issue.code === 'incompatible_node_input')).toHaveLength(0);
  });
});
