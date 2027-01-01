import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { activeWorkflowRun, currentWorkflowRun, latestWorkflowRun, useWorkflowStore } from '../workflowStore';
import { WORKFLOW_KIND, WORKFLOW_RUN_STATUS } from '../../../shared/workflows/types';
import type { WorkflowDefinition, WorkflowProgressEvent } from '../../../shared/workflows/types';
import { WORKFLOW_BACKENDS, createWorkflowDefinition } from '../../../shared/workflows/defaults';

const electronApi = window.electronAPI as unknown as Record<string, unknown>;
const originalMethods = { ...electronApi };

function definition(id: string, name: string): WorkflowDefinition {
  return createWorkflowDefinition(id, name, 1);
}

function bridge(): Record<string, unknown> {
  return window.electronAPI as unknown as Record<string, unknown>;
}

function progressEvent(overrides: Partial<WorkflowProgressEvent> = {}): WorkflowProgressEvent {
  return {
    runId: 'run-1',
    workflowId: 'workflow-1',
    nodeId: 'node-1',
    status: WORKFLOW_RUN_STATUS.RUNNING,
    progress: 42,
    ...overrides,
  };
}

describe('workflowStore', () => {
  beforeEach(() => {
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
      backendStatus: WORKFLOW_BACKENDS.reduce<Record<string, boolean>>((status, backend) => ({ ...status, [backend]: true }), {}) as Record<
        (typeof WORKFLOW_BACKENDS)[number],
        boolean
      >,
    });
  });

  afterEach(() => {
    (globalThis as unknown as { electronAPI: unknown }).electronAPI = electronApi;
    const current = bridge();
    for (const key of Object.keys(current)) {
      if (!(key in originalMethods)) delete current[key];
    }
    Object.assign(current, originalMethods);
  });

  it('creates a definition with default validation issues', () => {
    useWorkflowStore.getState().newWorkflow();
    const state = useWorkflowStore.getState();
    expect(state.activeDefinition?.version).toBe(1);
    expect(state.activeDefinition?.graph.nodes).toHaveLength(0);
    expect(state.validationIssues.map((issue) => issue.code)).toEqual(
      expect.arrayContaining(['empty_graph', 'missing_input', 'missing_output']),
    );
    expect(state.isDirty).toBe(true);
  });

  it('adds, updates, selects, and removes nodes', () => {
    const store = useWorkflowStore.getState();
    store.newWorkflow();
    const id = useWorkflowStore.getState().addNode(WORKFLOW_KIND.INPUT, { x: 0, y: 0 });
    expect(useWorkflowStore.getState().selectedNodeId).toBe(id);
    useWorkflowStore.getState().updateNode(id, { label: 'Source' });
    expect(useWorkflowStore.getState().activeDefinition?.graph.nodes[0].label).toBe('Source');
    useWorkflowStore.getState().selectNode(null);
    expect(useWorkflowStore.getState().selectedNodeId).toBeNull();
    useWorkflowStore.getState().removeNode(id);
    expect(useWorkflowStore.getState().activeDefinition?.graph.nodes).toHaveLength(0);
  });

  it('adds and removes edges without duplicates', () => {
    useWorkflowStore.getState().newWorkflow();
    const source = useWorkflowStore.getState().addNode(WORKFLOW_KIND.INPUT, { x: 0, y: 0 });
    const target = useWorkflowStore.getState().addNode(WORKFLOW_KIND.OUTPUT, { x: 1, y: 0 });
    useWorkflowStore.getState().addEdge({ id: 'edge-1', source, target });
    useWorkflowStore.getState().addEdge({ id: 'edge-2', source, target });
    expect(useWorkflowStore.getState().activeDefinition?.graph.edges).toHaveLength(1);
    useWorkflowStore.getState().removeEdge('edge-1');
    expect(useWorkflowStore.getState().activeDefinition?.graph.edges).toHaveLength(0);
  });

  it('saves and reloads an workflow definition', () => {
    useWorkflowStore.getState().newWorkflow();
    const id = useWorkflowStore.getState().activeDefinition!.id;
    useWorkflowStore.getState().renameWorkflow('Pipeline');
    useWorkflowStore.getState().saveWorkflow();
    expect(useWorkflowStore.getState().definitions).toHaveLength(1);
    expect(useWorkflowStore.getState().isDirty).toBe(false);
    useWorkflowStore.getState().newWorkflow();
    useWorkflowStore.getState().loadWorkflow(id);
    expect(useWorkflowStore.getState().activeDefinition?.name).toBe('Pipeline');
    expect(useWorkflowStore.getState().isDirty).toBe(false);
  });

  it('tracks local run progress events', () => {
    useWorkflowStore.getState().newWorkflow();
    useWorkflowStore.getState().startRun('run-1');
    expect(useWorkflowStore.getState().runs['run-1'].status).toBe(WORKFLOW_RUN_STATUS.QUEUED);
    useWorkflowStore.getState().updateRun({
      runId: 'run-1',
      workflowId: 'workflow-1',
      nodeId: 'node-1',
      status: WORKFLOW_RUN_STATUS.RUNNING,
      progress: 42,
      nodeProgress: 17,
    });
    const run = useWorkflowStore.getState().runs['run-1'];
    expect(run.status).toBe(WORKFLOW_RUN_STATUS.RUNNING);
    expect(run.progress).toBe(42);
    expect(run.nodeStatuses['node-1']).toBe(WORKFLOW_RUN_STATUS.RUNNING);
    expect(run.nodeProgress?.['node-1']).toBe(17);
  });

  it('records run metadata and meaningful log events', () => {
    useWorkflowStore.getState().newWorkflow();
    useWorkflowStore.getState().startRun('run-1', 'auto-9', 'Pipeline');
    useWorkflowStore.getState().updateRun(progressEvent());
    useWorkflowStore.getState().updateRun(progressEvent({ progress: 43 }));

    const state = useWorkflowStore.getState();
    const run = state.runs['run-1'];
    expect(run).toMatchObject({
      runId: 'run-1',
      workflowId: 'auto-9',
      workflowName: 'Pipeline',
      status: WORKFLOW_RUN_STATUS.RUNNING,
      progress: 43,
    });
    expect(state.selectedRunId).toBe('run-1');
    expect(run.events).toEqual([expect.objectContaining({ nodeId: 'node-1', status: WORKFLOW_RUN_STATUS.RUNNING })]);
  });

  it('bounds run history to the latest 20 runs', () => {
    for (let index = 0; index < 21; index += 1) {
      useWorkflowStore.getState().startRun(`run-${index}`, 'auto-1', 'Pipeline');
    }
    const state = useWorkflowStore.getState();
    expect(Object.keys(state.runs)).toHaveLength(20);
    expect(state.runs['run-0']).toBeUndefined();
    expect(state.runs['run-20']).toBeDefined();
    expect(state.selectedRunId).toBe('run-20');
  });

  it('separates inspected run selection from the latest run', () => {
    useWorkflowStore.getState().startRun('run-old');
    useWorkflowStore.getState().startRun('run-new');
    useWorkflowStore.getState().selectRun('run-old');
    const state = useWorkflowStore.getState();

    expect(currentWorkflowRun(state)?.runId).toBe('run-old');
    expect(latestWorkflowRun(state)?.runId).toBe('run-new');
  });

  it('resolves the run that is queued or running regardless of update order', () => {
    useWorkflowStore.getState().startRun('run-running');
    useWorkflowStore.getState().startRun('run-finished');
    useWorkflowStore.getState().updateRun({
      runId: 'run-finished',
      workflowId: 'auto-1',
      nodeId: '',
      status: WORKFLOW_RUN_STATUS.SUCCEEDED,
    });
    const state = useWorkflowStore.getState();

    // The finished run reported last, so it is the "latest" run, but the
    // running one is the only run that can be cancelled.
    expect(latestWorkflowRun(state)?.runId).toBe('run-finished');
    expect(activeWorkflowRun(state)?.runId).toBe('run-running');
  });

  it('reports no active run when every run reached a terminal state', () => {
    useWorkflowStore.getState().startRun('run-done');
    useWorkflowStore.getState().updateRun({
      runId: 'run-done',
      workflowId: 'auto-1',
      nodeId: '',
      status: WORKFLOW_RUN_STATUS.CANCELLED,
    });

    expect(activeWorkflowRun(useWorkflowStore.getState())).toBeUndefined();
  });

  it('keeps active runs when clearing history', () => {
    useWorkflowStore.getState().startRun('run-active');
    useWorkflowStore.getState().startRun('run-complete');
    useWorkflowStore.getState().updateRun({
      runId: 'run-complete',
      workflowId: 'workflow-1',
      nodeId: 'node-1',
      status: WORKFLOW_RUN_STATUS.SUCCEEDED,
      progress: 100,
    });
    useWorkflowStore.getState().clearRuns();
    const state = useWorkflowStore.getState();

    expect(Object.keys(state.runs)).toEqual(['run-active']);
    expect(state.selectedRunId).toBeNull();
  });

  it('clears detected media when the runtime input path changes', () => {
    useWorkflowStore.getState().setDetectedMediaKind('audio');
    useWorkflowStore.getState().setRuntimeInputPath('/clip.png');
    expect(useWorkflowStore.getState().detectedMediaKind).toBeNull();
  });

  it('clears detected media and runtime input when starting a new workflow', () => {
    useWorkflowStore.getState().newWorkflow();
    useWorkflowStore.getState().setRuntimeInputPath('/clip.png');
    useWorkflowStore.getState().setDetectedMediaKind('image');
    useWorkflowStore.getState().newWorkflow();
    const state = useWorkflowStore.getState();
    expect(state.detectedMediaKind).toBeNull();
    expect(state.runtimeInputPath).toBeNull();
    expect(state.validationIssues.map((issue) => issue.code)).toEqual(
      expect.arrayContaining(['empty_graph', 'missing_input', 'missing_output']),
    );
  });

  it('clears detected media when the input node is removed', () => {
    useWorkflowStore.getState().newWorkflow();
    const inputId = useWorkflowStore.getState().addNode(WORKFLOW_KIND.INPUT, { x: 0, y: 0 });
    useWorkflowStore.getState().setDetectedMediaKind('image');
    useWorkflowStore.getState().removeNode(inputId);
    expect(useWorkflowStore.getState().detectedMediaKind).toBeNull();
  });

  it('clears detected media when the input node data is edited', () => {
    useWorkflowStore.getState().newWorkflow();
    const inputId = useWorkflowStore.getState().addNode(WORKFLOW_KIND.INPUT, { x: 0, y: 0 });
    useWorkflowStore.getState().setDetectedMediaKind('image');
    useWorkflowStore.getState().updateNode(inputId, { data: { kind: WORKFLOW_KIND.INPUT, path: '/clip.mp4' } });
    expect(useWorkflowStore.getState().detectedMediaKind).toBeNull();
  });

  it('clears detected media and runtime input when activating another definition', async () => {
    bridge().workflowGet = vi.fn().mockResolvedValue(definition('a', 'Remote Alpha'));
    useWorkflowStore.getState().newWorkflow();
    useWorkflowStore.getState().setRuntimeInputPath('/clip.png');
    useWorkflowStore.getState().setDetectedMediaKind('image');
    await useWorkflowStore.getState().loadWorkflow('a');
    expect(useWorkflowStore.getState().detectedMediaKind).toBeNull();
    expect(useWorkflowStore.getState().runtimeInputPath).toBeNull();
  });

  it('initializes the library from the bridge', async () => {
    bridge().workflowList = vi.fn().mockResolvedValue([definition('a', 'Alpha'), definition('b', 'Beta')]);
    const definitions = await useWorkflowStore.getState().initialize();
    expect(definitions.map((item) => item.name)).toEqual(['Alpha', 'Beta']);
    expect(useWorkflowStore.getState().definitions.map((item) => item.name)).toEqual(['Alpha', 'Beta']);
    expect(useWorkflowStore.getState().isInitialized).toBe(true);
  });

  it('persists a save through the bridge and clears dirty state', async () => {
    const persist = vi.fn().mockImplementation((candidate: WorkflowDefinition) => Promise.resolve(candidate));
    bridge().workflowSave = persist;
    useWorkflowStore.getState().newWorkflow();
    useWorkflowStore.getState().renameWorkflow('Persisted');
    const saved = await useWorkflowStore.getState().saveWorkflow();
    expect(persist).toHaveBeenCalledWith(expect.objectContaining({ name: 'Persisted' }));
    expect(saved?.name).toBe('Persisted');
    expect(useWorkflowStore.getState().activeDefinition?.name).toBe('Persisted');
    expect(useWorkflowStore.getState().definitions).toHaveLength(1);
    expect(useWorkflowStore.getState().isDirty).toBe(false);
  });

  it('restores dirty state when a bridge save rejects', async () => {
    bridge().workflowSave = vi.fn().mockRejectedValue(new Error('failed'));
    useWorkflowStore.getState().newWorkflow();
    useWorkflowStore.getState().renameWorkflow('Unsaved');
    const saved = await useWorkflowStore.getState().saveWorkflow();
    expect(saved).toBeNull();
    expect(useWorkflowStore.getState().definitions).toHaveLength(0);
    expect(useWorkflowStore.getState().activeDefinition?.name).toBe('Unsaved');
    expect(useWorkflowStore.getState().isDirty).toBe(true);
  });

  it('saves a copy under a new id and name', async () => {
    const persist = vi.fn().mockImplementation((candidate: WorkflowDefinition) => Promise.resolve(candidate));
    bridge().workflowSave = persist;
    useWorkflowStore.getState().setDefinitions([definition('a', 'Alpha')]);
    useWorkflowStore.getState().loadWorkflow('a');
    const originalId = useWorkflowStore.getState().activeDefinition?.id;
    const saved = await useWorkflowStore.getState().saveWorkflowAs('Alpha Copy');
    expect(persist).toHaveBeenCalledWith(expect.objectContaining({ name: 'Alpha Copy' }));
    expect(saved?.id).not.toBe(originalId);
    expect(useWorkflowStore.getState().activeDefinition?.name).toBe('Alpha Copy');
    expect(useWorkflowStore.getState().definitions.map((item) => item.name)).toEqual(['Alpha', 'Alpha Copy']);
    expect(useWorkflowStore.getState().isDirty).toBe(false);
  });

  it('loads the authoritative definition from the bridge', async () => {
    bridge().workflowGet = vi.fn().mockResolvedValue(definition('a', 'Remote Alpha'));
    useWorkflowStore.getState().newWorkflow();
    const loaded = await useWorkflowStore.getState().loadWorkflow('a');
    expect(loaded?.name).toBe('Remote Alpha');
    expect(useWorkflowStore.getState().activeDefinition?.name).toBe('Remote Alpha');
    expect(useWorkflowStore.getState().definitions).toHaveLength(1);
    expect(useWorkflowStore.getState().isDirty).toBe(false);
  });

  it('adopts duplicated and imported definitions from the bridge', async () => {
    bridge().workflowDuplicate = vi.fn().mockResolvedValue(definition('copy', 'Alpha Copy'));
    bridge().workflowImport = vi.fn().mockResolvedValue(definition('imported', 'Imported'));
    const duplicated = await useWorkflowStore.getState().duplicateWorkflow('a');
    expect(duplicated?.name).toBe('Alpha Copy');
    expect(useWorkflowStore.getState().activeDefinition?.name).toBe('Alpha Copy');
    expect(useWorkflowStore.getState().isDirty).toBe(false);
    const imported = await useWorkflowStore.getState().importWorkflow();
    expect(imported?.name).toBe('Imported');
    expect(useWorkflowStore.getState().activeDefinition?.name).toBe('Imported');
    expect(useWorkflowStore.getState().definitions.map((item) => item.name)).toEqual(['Alpha Copy', 'Imported']);
    expect(useWorkflowStore.getState().isDirty).toBe(false);
  });

  it('exports and deletes through the bridge', async () => {
    const remove = vi.fn().mockResolvedValue(true);
    bridge().workflowExport = vi.fn().mockResolvedValue('/tmp/alpha.json');
    bridge().workflowDelete = remove;
    useWorkflowStore.getState().setDefinitions([definition('a', 'Alpha')]);
    await expect(useWorkflowStore.getState().exportWorkflow('a')).resolves.toBe('/tmp/alpha.json');
    await expect(useWorkflowStore.getState().deleteWorkflow('a')).resolves.toBe(true);
    expect(remove).toHaveBeenCalledWith('a');
    expect(useWorkflowStore.getState().definitions).toHaveLength(0);
  });

  it('returns safe values when the bridge is missing', async () => {
    (globalThis as unknown as { electronAPI: unknown }).electronAPI = undefined;
    useWorkflowStore.getState().setDefinitions([]);
    await expect(useWorkflowStore.getState().initialize()).resolves.toEqual([]);
    await expect(useWorkflowStore.getState().saveWorkflow()).resolves.toBeNull();
    await expect(useWorkflowStore.getState().loadWorkflow('a')).resolves.toBeNull();
    await expect(useWorkflowStore.getState().deleteWorkflow('a')).resolves.toBe(false);
    await expect(useWorkflowStore.getState().duplicateWorkflow('a')).resolves.toBeNull();
    await expect(useWorkflowStore.getState().importWorkflow()).resolves.toBeNull();
    await expect(useWorkflowStore.getState().exportWorkflow('a')).resolves.toBeNull();
  });
});
