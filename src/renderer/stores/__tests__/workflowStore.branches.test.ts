import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useWorkflowStore } from '../workflowStore';
import {
  WORKFLOW_BACKENDS,
  createWorkflowDefinition,
  createWorkflowEdge,
  createWorkflowNode,
} from '../../../shared/workflows/defaults';
import { WORKFLOW_KIND } from '../../../shared/workflows/types';
import type { WorkflowBackend, WorkflowDefinition } from '../../../shared/workflows/types';

const api = window.electronAPI as unknown as Record<string, unknown>;
const originalApi = { ...api };

function backendStatus(): Record<WorkflowBackend, boolean> {
  return WORKFLOW_BACKENDS.reduce<Record<WorkflowBackend, boolean>>(
    (status, backend) => {
      status[backend] = true;
      return status;
    },
    {} as Record<WorkflowBackend, boolean>,
  );
}

function graphDefinition(): WorkflowDefinition {
  return createWorkflowDefinition('a', 'Alpha', 1, {
    graph: {
      nodes: [
        createWorkflowNode('n1', WORKFLOW_KIND.INPUT, { x: 0, y: 0 }, { data: { kind: WORKFLOW_KIND.INPUT, path: '/in' } }),
        createWorkflowNode('n2', WORKFLOW_KIND.OUTPUT, { x: 1, y: 0 }, { data: { kind: WORKFLOW_KIND.OUTPUT, path: '/out' } }),
      ],
      edges: [createWorkflowEdge('n1', 'n2')],
    },
  });
}

function resetStore(): void {
  useWorkflowStore.setState({
    definitions: [],
    activeDefinition: null,
    selectedNodeId: null,
    validationIssues: [],
    isDirty: false,
    isInitialized: false,
    runs: {},
    runtimeInputPath: null,
    detectedMediaKind: null,
    selectedRunId: null,
    backendStatus: backendStatus(),
  });
}

describe('workflowStore branch coverage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Object.assign(api, originalApi);
    resetStore();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    Object.assign(api, originalApi);
  });

  it('deep-clones graph nodes and edges while saving', async () => {
    const source = graphDefinition();
    useWorkflowStore.setState({ activeDefinition: source });
    const saved = await useWorkflowStore.getState().saveWorkflow();
    expect(saved?.graph.nodes).toHaveLength(2);
    expect(saved?.graph.edges).toHaveLength(1);

    if (saved) {
      saved.graph.nodes[0].position.x = 99;
      saved.graph.edges[0].id = 'changed';
    }
    expect(source.graph.nodes[0].position.x).toBe(0);
    expect(source.graph.edges[0].id).toBe('n1->n2');
  });

  it('ignores graph mutations when no definition is active', () => {
    const store = useWorkflowStore.getState();
    expect(store.addNode(WORKFLOW_KIND.INPUT, { x: 0, y: 0 })).toBe('');
    store.removeNode('missing');
    store.updateNode('missing', { label: 'x' });
    store.addEdge({ id: 'edge', source: 'a', target: 'b' });
    store.removeEdge('edge');
    expect(store.addStage('Stage')).toBe('');
    expect(useWorkflowStore.getState().activeDefinition).toBeNull();
  });

  it('rejects initialization when an existing definition is malformed', async () => {
    useWorkflowStore.setState({ definitions: [null as unknown as WorkflowDefinition] });
    await expect(useWorkflowStore.getState().initialize()).rejects.toThrow();
  });

  it('falls back when initialization or loading rejects', async () => {
    api.workflowList = vi.fn().mockRejectedValue(new Error('list failed'));
    await expect(useWorkflowStore.getState().initialize()).resolves.toEqual([]);

    api.workflowGet = vi.fn().mockRejectedValue(new Error('get failed'));
    await expect(useWorkflowStore.getState().loadWorkflow('a')).resolves.toBeNull();
  });

  it('returns local definitions when the bridge is absent', async () => {
    delete api.workflowSave;
    delete api.workflowGet;
    delete api.workflowList;
    useWorkflowStore.setState({ activeDefinition: graphDefinition() });

    await expect(useWorkflowStore.getState().saveWorkflow()).resolves.toMatchObject({ id: 'a' });
    await expect(useWorkflowStore.getState().saveWorkflowAs('Copy')).resolves.toMatchObject({ name: 'Copy' });
    useWorkflowStore.setState({ definitions: [graphDefinition()] });
    await expect(useWorkflowStore.getState().loadWorkflow('a')).resolves.toMatchObject({ name: 'Alpha' });
    await expect(useWorkflowStore.getState().initialize()).resolves.toMatchObject([{ id: 'a' }]);
  });

  it('returns null for empty save-as requests and active-less validation', async () => {
    await expect(useWorkflowStore.getState().saveWorkflowAs('   ')).resolves.toBeNull();
    expect(useWorkflowStore.getState().validate()).toEqual([]);
  });

  it('restores state after failed save-as operations', async () => {
    api.workflowSave = vi.fn().mockRejectedValue(new Error('save failed'));
    useWorkflowStore.setState({ activeDefinition: graphDefinition(), isDirty: true });
    await expect(useWorkflowStore.getState().saveWorkflowAs('Copy')).resolves.toBeNull();
    expect(useWorkflowStore.getState().activeDefinition?.name).toBe('Alpha');
    expect(useWorkflowStore.getState().isDirty).toBe(true);
  });

  it('handles false and rejected library results safely', async () => {
    api.workflowDelete = vi.fn().mockResolvedValue(false);
    api.workflowDuplicate = vi.fn().mockResolvedValue(null);
    api.workflowImport = vi.fn().mockResolvedValue(null);
    await expect(useWorkflowStore.getState().deleteWorkflow('a')).resolves.toBe(false);
    await expect(useWorkflowStore.getState().duplicateWorkflow('a')).resolves.toBeNull();
    await expect(useWorkflowStore.getState().importWorkflow()).resolves.toBeNull();

    api.workflowDelete = vi.fn().mockRejectedValue(new Error('delete failed'));
    api.workflowDuplicate = vi.fn().mockRejectedValue(new Error('duplicate failed'));
    api.workflowImport = vi.fn().mockRejectedValue(new Error('import failed'));
    api.workflowExport = vi.fn().mockRejectedValue(new Error('export failed'));
    await expect(useWorkflowStore.getState().deleteWorkflow('a')).resolves.toBe(false);
    await expect(useWorkflowStore.getState().duplicateWorkflow('a')).resolves.toBeNull();
    await expect(useWorkflowStore.getState().importWorkflow()).resolves.toBeNull();
    await expect(useWorkflowStore.getState().exportWorkflow('a')).resolves.toBeNull();
  });

  it('validates an active definition and ignores unknown run updates', () => {
    useWorkflowStore.setState({ activeDefinition: graphDefinition() });
    expect(useWorkflowStore.getState().validate()).toEqual([]);
    expect(() =>
      useWorkflowStore.getState().updateRun({
        runId: 'missing',
        workflowId: 'a',
        nodeId: 'n1',
        status: 'running',
      }),
    ).not.toThrow();
  });

  it('tolerates a missing window object', async () => {
    vi.stubGlobal('window', undefined);
    await expect(useWorkflowStore.getState().initialize()).resolves.toEqual([]);
  });
});
