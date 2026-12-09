import { describe, it, expect } from 'vitest';
import { applyWorkflowOutputExtension, compileWorkflow, resolveWorkflowOutputTemplate, workflowTempPath } from '../compile';
import { resolveWorkflowReferences, workflowReferences, isValidWorkflowId } from '../references';
import { createWorkflowDefinition, createWorkflowEdge, createWorkflowNode } from '../defaults';
import type { WorkflowDefinition } from '../types';

function twoStageDefinition(): WorkflowDefinition {
  return createWorkflowDefinition('auto-1', 'Two stage', 1, {
    graph: {
      nodes: [
        createWorkflowNode('input-1', 'input', { x: 0, y: 0 }, { data: { kind: 'input', path: 'C:/source.mov' } }),
        createWorkflowNode('stage-1', 'stage', { x: 1, y: 0 }, { stageId: 'stage-1', data: { kind: 'stage', name: 'Normalize' } }),
        createWorkflowNode(
          'op-1',
          'transcode',
          { x: 2, y: 0 },
          { stageId: 'stage-1', data: { kind: 'transcode', options: { videoCodec: 'libx264' } } },
        ),
        createWorkflowNode('stage-2', 'stage', { x: 3, y: 0 }, { stageId: 'stage-2', data: { kind: 'stage', name: 'Deliver' } }),
        createWorkflowNode(
          'op-2',
          'extractAudio',
          { x: 4, y: 0 },
          { stageId: 'stage-2', data: { kind: 'extractAudio', options: { audioCodec: 'aac' } } },
        ),
        createWorkflowNode('output-1', 'output', { x: 5, y: 0 }, { data: { kind: 'output', path: 'C:/final.m4a' } }),
      ],
      edges: [createWorkflowEdge('input-1', 'op-1'), createWorkflowEdge('op-1', 'op-2'), createWorkflowEdge('op-2', 'output-1')],
    },
  });
}

describe('compileWorkflow', () => {
  it('produces a deterministic topological plan with temp intermediates and a final output', () => {
    const runtime = { tempRoot: 'C:/tmp/workflows' };
    const plan = compileWorkflow(twoStageDefinition(), runtime);
    expect(plan.valid).toBe(true);
    expect(plan.issues).toEqual([]);
    expect(plan.steps.map((step) => step.nodeId)).toEqual(['op-1', 'op-2']);
    expect(plan.steps.map((step) => step.stageId)).toEqual(['stage-1', 'stage-2']);
    expect(plan.steps[0].outputPath).toBe('C:/tmp/workflows/step-000-op-1.bin');
    expect(plan.steps[1].outputPath).toBe('C:/final.m4a');
    expect(plan.inputPath).toBe('C:/source.mov');
    expect(plan.summary).toContain('transcode -> extractAudio');
  });

  it('uses runtime input/output overrides and references', () => {
    const plan = compileWorkflow(twoStageDefinition(), { inputPath: 'C:/override.mov', outputPath: 'C:/override.m4a' });
    expect(plan.inputPath).toBe('C:/override.mov');
    expect(plan.outputPath).toBe('C:/override.m4a');
    expect(plan.steps[1].outputPath).toBe('C:/override.m4a');
  });

  it('resolves placeholder references from earlier steps', () => {
    const definition = twoStageDefinition();
    definition.graph.nodes[4].data = {
      kind: 'extractAudio',
      options: { videoFilters: ['{{op-1.output}}'] },
    };
    const plan = compileWorkflow(definition, { tempRoot: 'tmp' });
    expect(plan.steps[1].options.videoFilters).toEqual(['tmp/step-000-op-1.bin']);
  });

  it('returns no steps when validation fails', () => {
    const definition = createWorkflowDefinition('id', 'Bad', 1);
    const plan = compileWorkflow(definition);
    expect(plan.valid).toBe(false);
    expect(plan.steps).toEqual([]);
    expect(plan.issues.map((issue) => issue.code)).toContain('empty_graph');
  });

  it('builds deterministic temp paths and sanitizes intermediate extensions', () => {
    expect(workflowTempPath({ tempRoot: 'tmp/' }, 'node-1', 2)).toBe('tmp/step-002-node-1.bin');
    expect(workflowTempPath({ tempRoot: 'tmp/' }, 'node-1', 2, 'mp4')).toBe('tmp/step-002-node-1.mp4');
    expect(workflowTempPath({ tempRoot: 'tmp/' }, 'node-1', 2, '.MKV')).toBe('tmp/step-002-node-1.mkv');
    expect(workflowTempPath({ tempRoot: 'tmp/' }, 'node-1', 2, '../bad')).toBe('tmp/step-002-node-1.bin');
    expect(workflowTempPath({}, 'node-1', 0)).toBe('workflows/step-000-node-1.bin');
  });

  it('uses the sanitized output-node extension for intermediate step outputs', () => {
    const definition = twoStageDefinition();
    definition.graph.nodes.find((node) => node.id === 'output-1')!.data = { kind: 'output', path: 'C:/final.m4a', extension: 'M4A' };
    const plan = compileWorkflow(definition, { tempRoot: 'C:/tmp/workflows' });
    expect(plan.steps[0].outputPath).toBe('C:/tmp/workflows/step-000-op-1.m4a');
    expect(plan.steps[1].outputPath).toBe('C:/final.m4a');
  });

  it('appends the output-node extension to a final path without one', () => {
    const definition = twoStageDefinition();
    definition.graph.nodes.find((node) => node.id === 'output-1')!.data = { kind: 'output', path: 'C:/final', extension: 'MP4' };
    const plan = compileWorkflow(definition, { tempRoot: 'C:/tmp/workflows' });
    expect(plan.outputPath).toBe('C:/final.mp4');
    expect(plan.steps[1].outputPath).toBe('C:/final.mp4');
  });

  it('leaves final paths unchanged when they already have an extension or the extension is unusable', () => {
    expect(applyWorkflowOutputExtension('C:/final.m4a', 'mp4')).toBe('C:/final.m4a');
    expect(applyWorkflowOutputExtension('C:/final', '../bad')).toBe('C:/final');
    expect(applyWorkflowOutputExtension('C:/final', undefined)).toBe('C:/final');
    expect(applyWorkflowOutputExtension(undefined, 'mp4')).toBeUndefined();
  });

  it('applies a normalized per-node output template for intermediate steps', () => {
    const definition = twoStageDefinition();
    definition.graph.nodes.find((node) => node.id === 'op-1')!.data = {
      kind: 'transcode',
      options: {},
      outputTemplate: '{{inputName}}-{{stageId}}-{{nodeId}}.{{ext}}',
    };
    const plan = compileWorkflow(definition, { tempRoot: 'C:/tmp/workflows' });
    expect(plan.steps[0].outputPath).toBe('C:/tmp/workflows/source-stage-1-op-1.bin');
  });

  it('keeps output templates inside the temp root and appends a missing extension', () => {
    expect(resolveWorkflowOutputTemplate('../../evil/{{nodeId}}', { nodeId: 'op-1' })).toBe('evil/op-1');
    expect(resolveWorkflowOutputTemplate('{{workflowName}}/clip', { workflowName: 'a/b' })).toBe('a/b/clip');
    expect(resolveWorkflowOutputTemplate('', {})).toBeUndefined();

    const definition = twoStageDefinition();
    definition.graph.nodes.find((node) => node.id === 'output-1')!.data = { kind: 'output', path: 'C:/final.m4a', extension: 'mp4' };
    definition.graph.nodes.find((node) => node.id === 'op-1')!.data = {
      kind: 'transcode',
      options: {},
      outputTemplate: 'nested/{{nodeId}}',
    };
    const plan = compileWorkflow(definition, { tempRoot: 'C:/tmp/workflows' });
    expect(plan.steps[0].outputPath).toBe('C:/tmp/workflows/nested/op-1.mp4');
  });
});

describe('workflow references', () => {
  it('validates ids and extracts de-duplicated references', () => {
    expect(isValidWorkflowId('op-1')).toBe(true);
    expect(isValidWorkflowId('1op')).toBe(false);
    const refs = workflowReferences({ a: '{{op-1.output}}', b: ['{{op-1.mediaInfo.duration}}'] });
    expect(refs.map((ref) => `${ref.nodeId}.${ref.path}`)).toEqual(['op-1.output', 'op-1.mediaInfo.duration']);
  });

  it('resolves nested placeholder values and preserves unknown ones', () => {
    expect(resolveWorkflowReferences({ path: '{{op-1.output}}' }, { 'op-1': { output: 'C:/a.mp4' } })).toEqual({
      path: 'C:/a.mp4',
    });
    expect(resolveWorkflowReferences('{{missing.output}}', {})).toBe('{{missing.output}}');
  });
});
