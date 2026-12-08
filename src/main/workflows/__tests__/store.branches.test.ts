import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { expectAppLog } from '../../../test-utils/crash-tripwire';
import { createWorkflowDefinition, createWorkflowEdge, createWorkflowNode } from '../../../shared/workflows/defaults';
import { WORKFLOW_LIMITS, WORKFLOW_STORE } from '../../../shared/workflows/limits';
import { WorkflowStore } from '../store';

function connectedDefinition(): ReturnType<typeof createWorkflowDefinition> {
  return createWorkflowDefinition('a', 'Graph', 1000, {
    graph: {
      nodes: [
        createWorkflowNode('n1', 'input', { x: 0, y: 0 }, { data: { kind: 'input', path: '/in.mp4' } }),
        createWorkflowNode('n2', 'output', { x: 1, y: 0 }, { data: { kind: 'output', path: '/out.mp4' } }),
      ],
      edges: [createWorkflowEdge('n1', 'n2')],
    },
  });
}

function oversizedDefinition(): ReturnType<typeof createWorkflowDefinition> {
  const options = () =>
    Object.fromEntries(
      Array.from({ length: WORKFLOW_LIMITS.maxOptionsKeys }, (_, index) => [
        `key-${index}`,
        'x'.repeat(WORKFLOW_LIMITS.maxStringLength),
      ]),
    );
  return createWorkflowDefinition('huge', 'Huge', 1000, {
    graph: {
      nodes: [
        createWorkflowNode('op-1', 'transcode', { x: 0, y: 0 }, { data: { kind: 'transcode', options: options() } }),
        createWorkflowNode('op-2', 'transcode', { x: 1, y: 0 }, { data: { kind: 'transcode', options: options() } }),
        createWorkflowNode('op-3', 'transcode', { x: 2, y: 0 }, { data: { kind: 'transcode', options: options() } }),
      ],
      edges: [],
    },
  });
}

describe('workflow store branch coverage', () => {
  let userDataDir: string;
  let definitionsPath: string;
  let backupPath: string;

  beforeEach(() => {
    userDataDir = mkdtempSync(join(tmpdir(), 'encodex-workflow-store-branches-'));
    definitionsPath = join(userDataDir, WORKFLOW_STORE.directory, WORKFLOW_STORE.filename);
    backupPath = `${definitionsPath}${WORKFLOW_STORE.backupSuffix}`;
  });

  afterEach(() => {
    rmSync(userDataDir, { recursive: true, force: true });
  });

  it('deep clones graph and settings payloads when duplicating', () => {
    const store = new WorkflowStore(userDataDir);
    const source = store.save(connectedDefinition());

    const copy = store.duplicate({ id: source.id });

    expect(copy).not.toBeNull();
    expect(copy?.graph.nodes).not.toBe(source.graph.nodes);
    expect(copy?.graph.nodes[0]).not.toBe(source.graph.nodes[0]);
    expect(copy?.graph.nodes[0].position).not.toBe(source.graph.nodes[0].position);
    expect(copy?.graph.nodes[0].data).not.toBe(source.graph.nodes[0].data);
    expect(copy?.graph.edges).not.toBe(source.graph.edges);
    expect(copy?.graph.edges[0]).not.toBe(source.graph.edges[0]);
    expect(copy?.settings).not.toBe(source.settings);
  });

  it('warns when backup recovery cannot replace an invalid primary snapshot', () => {
    const definition = createWorkflowDefinition('a', 'Recovered', 1000);
    mkdirSync(join(userDataDir, WORKFLOW_STORE.directory), { recursive: true });
    mkdirSync(definitionsPath);
    writeFileSync(backupPath, JSON.stringify({ version: 1, workflows: [definition] }), 'utf8');

    expectAppLog('warn', 'main/workflows/store');
    expectAppLog('warn', 'main/workflows/store');

    expect(new WorkflowStore(userDataDir).list()).toEqual([definition]);
  });

  it('rejects a store whose serialized size exceeds the character limit', () => {
    const store = new WorkflowStore(userDataDir);
    expect(() => store.save(oversizedDefinition())).toThrow();
  });
});
