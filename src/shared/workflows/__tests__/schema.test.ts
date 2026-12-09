import { describe, expect, it } from 'vitest';
import { createWorkflowDefinition } from '../defaults';
import { WORKFLOW_LIMITS, isBoundedWorkflowJsonValue } from '../limits';
import {
  isWorkflowDefinition,
  parseWorkflowCancelRequest,
  parseWorkflowDefinition,
  parseWorkflowDuplicateRequest,
  parseWorkflowStartRequest,
  parseWorkflowStoreJson,
} from '../schema';

describe('workflow schema bounds', () => {
  const definition = createWorkflowDefinition('auto-1', 'Valid', 1000);

  it('accepts a canonical definition and store', () => {
    expect(parseWorkflowDefinition(definition)).toEqual(definition);
    expect(isWorkflowDefinition(definition)).toBe(true);
    expect(parseWorkflowStoreJson(JSON.stringify({ version: 1, workflows: [definition] })).workflows).toEqual([definition]);
  });

  it('rejects oversized raw JSON before parsing', () => {
    expect(() => parseWorkflowStoreJson('x'.repeat(WORKFLOW_LIMITS.maxJsonChars + 1))).toThrow(/size limit/);
  });

  it('rejects unbounded option payloads', () => {
    const hostile = {
      ...definition,
      graph: {
        nodes: [
          {
            id: 'n1',
            kind: 'transcode',
            label: 'Transcode',
            position: { x: 0, y: 0 },
            data: { kind: 'transcode', options: JSON.parse('{"__proto__":{"polluted":true}}') as Record<string, unknown> },
          },
        ],
        edges: [],
      },
    };
    expect(() => parseWorkflowDefinition(hostile)).toThrow();
  });

  it('rejects cyclic and deeply nested untrusted values', () => {
    const cyclic: Record<string, unknown> = {};
    cyclic.self = cyclic;
    expect(isBoundedWorkflowJsonValue(cyclic)).toBe(false);

    let nested: unknown = 0;
    for (let index = 0; index <= WORKFLOW_LIMITS.maxJsonDepth + 1; index += 1) nested = { nested };
    expect(isBoundedWorkflowJsonValue(nested)).toBe(false);
  });

  it('rejects huge positions and too many graph nodes', () => {
    const hugePosition = {
      ...definition,
      graph: {
        nodes: [{ id: 'n1', kind: 'input', label: 'Input', position: { x: 1e20, y: 0 }, data: { kind: 'input' } }],
        edges: [],
      },
    };
    expect(() => parseWorkflowDefinition(hugePosition)).toThrow();

    const manyNodes = {
      ...definition,
      graph: {
        nodes: Array.from({ length: WORKFLOW_LIMITS.maxNodesPerGraph + 1 }, (_, index) => ({
          id: `n${index}`,
          kind: 'input',
          label: 'Input',
          position: { x: 0, y: 0 },
          data: { kind: 'input' },
        })),
        edges: [],
      },
    };
    expect(() => parseWorkflowDefinition(manyNodes)).toThrow();
  });

  it('rejects hostile duplicate requests with extra keys', () => {
    expect(parseWorkflowDuplicateRequest({ id: 'auto-1', name: 'Copy' })).toEqual({ id: 'auto-1', name: 'Copy' });
    expect(() => parseWorkflowDuplicateRequest({ id: 'auto-1', name: 'Copy', admin: true })).toThrow();
  });

  it('parses start/cancel runtime requests with bounded strings and enums', () => {
    expect(
      parseWorkflowStartRequest({
        definition,
        runtime: {
          inputPath: 'C:/in.mov',
          outputPath: 'C:/out.mp4',
          availableBackends: ['FFMPEG'],
          mediaKind: 'video',
          tempRoot: 'custom',
        },
      }),
    ).toMatchObject({ definition, runtime: { mediaKind: 'video', tempRoot: 'custom' } });
    expect(parseWorkflowCancelRequest({ runId: 'run-1' })).toEqual({ runId: 'run-1' });

    expect(() => parseWorkflowStartRequest({ definition, runtime: { tempRoot: 'C:/tmp' } })).toThrow(/temp root/);
    expect(() => parseWorkflowStartRequest({ definition, runtime: { tempRoot: '../escape' } })).toThrow(/temp root/);
    expect(() => parseWorkflowStartRequest({ definition, runtime: { availableBackends: ['BAD'] } })).toThrow();
    expect(() => parseWorkflowStartRequest({ definition, runtime: { mediaKind: 'document' } })).toThrow();
    expect(() => parseWorkflowCancelRequest({ runId: 'run-1', extra: true })).toThrow();
  });

  it('treats structured-clone undefined optional fields as absent', () => {
    expect(isBoundedWorkflowJsonValue({ present: undefined })).toBe(true);

    const seen = parseWorkflowStartRequest({
      definition,
      runtime: { inputPath: 'C:/in.mov', outputPath: 'C:/out.mp4', mediaKind: undefined },
    });
    expect(seen.runtime?.mediaKind).toBeUndefined();

    expect(isWorkflowDefinition({ ...definition, description: undefined })).toBe(true);
  });
});
