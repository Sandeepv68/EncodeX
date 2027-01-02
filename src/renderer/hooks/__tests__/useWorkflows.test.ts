import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useWorkflows } from '../useWorkflows';
import { useWorkflowStore } from '../../stores/workflowStore';
import { useErrorStore } from '../../stores/errorStore';
import { useToastStore } from '../../stores/toastStore';
import { WORKFLOW_BACKENDS, createWorkflowDefinition, createWorkflowEdge, createWorkflowNode } from '../../../shared/workflows/defaults';
import { WORKFLOW_KIND, WORKFLOW_RUN_STATUS } from '../../../shared/workflows/types';
import type { WorkflowBackend, WorkflowDefinition, WorkflowProgressEvent } from '../../../shared/workflows/types';
import type { MediaInfo } from '../../../shared/types';

const workflowStartMock = vi.mocked(window.electronAPI.workflowStart);
const workflowCancelMock = vi.mocked(window.electronAPI.workflowCancel);
const onWorkflowStatusMock = vi.mocked(window.electronAPI.onWorkflowStatus);
const onWorkflowProgressMock = vi.mocked(window.electronAPI.onWorkflowProgress);
const onWorkflowEventMock = vi.mocked(window.electronAPI.onWorkflowEvent);
const getMediaInfoMock = vi.mocked(window.electronAPI.getMediaInfo);
const getBmfStatusMock = vi.mocked(window.electronAPI.getBmfStatus);
const selectFileMock = vi.mocked(window.electronAPI.selectFile);

function validDefinition(): WorkflowDefinition {
  const definition = createWorkflowDefinition('auto-1', 'Alpha', 1);
  definition.graph = {
    nodes: [
      createWorkflowNode(
        'n1',
        WORKFLOW_KIND.INPUT,
        { x: 0, y: 0 },
        {
          data: { kind: WORKFLOW_KIND.INPUT, path: '/in.mp4', mediaKind: 'video' },
        },
      ),
      createWorkflowNode(
        'n2',
        WORKFLOW_KIND.OUTPUT,
        { x: 1, y: 0 },
        {
          data: { kind: WORKFLOW_KIND.OUTPUT, path: '/out.mp4' },
        },
      ),
    ],
    edges: [createWorkflowEdge('n1', 'n2')],
  };
  return definition;
}

function event(overrides: Partial<WorkflowProgressEvent> = {}): WorkflowProgressEvent {
  return {
    runId: 'run-1',
    workflowId: 'auto-1',
    nodeId: 'n1',
    status: WORKFLOW_RUN_STATUS.RUNNING,
    progress: 42,
    message: 'working',
    ...overrides,
  };
}

function mediaInfo(streams: MediaInfo['streams']): MediaInfo {
  return { file: '/in.mp4', format: 'mp4', size: 1024, duration: 60, bitrate: '1000k', streams };
}

function hasToast(message: string): boolean {
  return useToastStore.getState().toasts.some((toast) => toast.message === message);
}

describe('useWorkflows runtime bridge', () => {
  beforeEach(() => {
    vi.clearAllMocks();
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
      backendStatus: WORKFLOW_BACKENDS.reduce<Record<WorkflowBackend, boolean>>(
        (status, backend) => ({ ...status, [backend]: true }),
        {} as Record<WorkflowBackend, boolean>,
      ),
    });
    useErrorStore.setState({ currentError: null, errorHistory: [] });
    useToastStore.setState({ toasts: [] });
    workflowStartMock.mockResolvedValue('run-42');
    workflowCancelMock.mockResolvedValue(true);
    onWorkflowStatusMock.mockReturnValue(vi.fn());
    onWorkflowProgressMock.mockReturnValue(vi.fn());
    onWorkflowEventMock.mockReturnValue(vi.fn());
    getMediaInfoMock.mockReset().mockResolvedValue(mediaInfo([{ index: 0, type: 'video', codec: 'h264' }]));
    getBmfStatusMock.mockReset().mockResolvedValue({ available: true, missing: [] });
    selectFileMock.mockReset().mockResolvedValue(null);
  });

  it('subscribes to all workflow push channels and cleans them up on unmount', () => {
    const offStatus = vi.fn();
    const offProgress = vi.fn();
    const offEvent = vi.fn();
    onWorkflowStatusMock.mockReturnValue(offStatus);
    onWorkflowProgressMock.mockReturnValue(offProgress);
    onWorkflowEventMock.mockReturnValue(offEvent);

    const { unmount } = renderHook(() => useWorkflows());
    expect(onWorkflowStatusMock).toHaveBeenCalledOnce();
    expect(onWorkflowProgressMock).toHaveBeenCalledOnce();
    expect(onWorkflowEventMock).toHaveBeenCalledOnce();

    unmount();
    expect(offStatus).toHaveBeenCalledOnce();
    expect(offProgress).toHaveBeenCalledOnce();
    expect(offEvent).toHaveBeenCalledOnce();
  });

  it('buffers push events received before the run exists', () => {
    let statusCb: ((data: WorkflowProgressEvent) => void) | undefined;
    onWorkflowStatusMock.mockImplementation((cb) => {
      statusCb = cb;
      return vi.fn();
    });
    const { result } = renderHook(() => useWorkflows());

    act(() => {
      statusCb?.(event());
    });
    expect(useWorkflowStore.getState().runs).toEqual({});

    act(() => {
      result.current.startRun('run-1');
    });
    expect(useWorkflowStore.getState().runs['run-1']).toMatchObject({
      runId: 'run-1',
      status: WORKFLOW_RUN_STATUS.RUNNING,
      progress: 42,
      message: 'working',
    });
  });

  it('cancels every run that is still going', async () => {
    useWorkflowStore.setState({
      activeDefinition: validDefinition(),
      runs: {
        'run-active': {
          runId: 'run-active',
          workflowId: 'auto-1',
          workflowName: 'Alpha',
          status: WORKFLOW_RUN_STATUS.RUNNING,
          progress: 20,
          startedAt: 1,
          updatedAt: 5,
          nodeStatuses: {},
          events: [],
        },
        'run-newer': {
          runId: 'run-newer',
          workflowId: 'auto-1',
          workflowName: 'Alpha',
          status: WORKFLOW_RUN_STATUS.QUEUED,
          progress: 0,
          startedAt: 2,
          updatedAt: 9,
          nodeStatuses: {},
          events: [],
        },
        'run-done': {
          runId: 'run-done',
          workflowId: 'auto-1',
          workflowName: 'Alpha',
          status: WORKFLOW_RUN_STATUS.SUCCEEDED,
          progress: 100,
          startedAt: 0,
          updatedAt: 3,
          nodeStatuses: {},
          events: [],
        },
      },
    });
    const { result } = renderHook(() => useWorkflows());
    let cancelled = false;

    await act(async () => {
      cancelled = await result.current.cancelActiveRuns();
    });

    expect(cancelled).toBe(true);
    expect(workflowCancelMock).toHaveBeenCalledTimes(2);
    expect(workflowCancelMock).toHaveBeenCalledWith('run-active');
    expect(workflowCancelMock).toHaveBeenCalledWith('run-newer');
    expect(workflowCancelMock).not.toHaveBeenCalledWith('run-done');
    expect(useWorkflowStore.getState().runs['run-active']?.status).toBe(WORKFLOW_RUN_STATUS.CANCELLED);
    expect(useWorkflowStore.getState().runs['run-newer']?.status).toBe(WORKFLOW_RUN_STATUS.CANCELLED);
    expect(useWorkflowStore.getState().runs['run-done']?.status).toBe(WORKFLOW_RUN_STATUS.SUCCEEDED);
  });

  it('does nothing when no run is going', async () => {
    const { result } = renderHook(() => useWorkflows());
    let cancelled = true;

    await act(async () => {
      cancelled = await result.current.cancelActiveRuns();
    });

    expect(cancelled).toBe(false);
    expect(workflowCancelMock).not.toHaveBeenCalled();
  });

  it('starts a run with the active definition and resolved runtime', async () => {
    useWorkflowStore.setState({ activeDefinition: validDefinition() });
    const { result } = renderHook(() => useWorkflows());
    const ids: (string | null)[] = [];

    await act(async () => {
      ids.push(await result.current.run());
    });

    expect(ids).toEqual(['run-42']);
    expect(workflowStartMock).toHaveBeenCalledWith({
      definition: expect.objectContaining({ id: 'auto-1' }),
      runtime: {
        inputPath: '/in.mp4',
        outputPath: '/out.mp4',
        mediaKind: 'video',
        availableBackends: WORKFLOW_BACKENDS,
      },
    });
    expect(useWorkflowStore.getState().runs['run-42']).toMatchObject({ runId: 'run-42', status: WORKFLOW_RUN_STATUS.QUEUED });
    expect(hasToast('workflows.runQueued')).toBe(true);
  });

  it('reports a failed start through both sinks', async () => {
    workflowStartMock.mockRejectedValue(new Error('boom'));
    useWorkflowStore.setState({ activeDefinition: validDefinition() });
    const { result } = renderHook(() => useWorkflows());
    const ids: (string | null)[] = [];

    await act(async () => {
      ids.push(await result.current.run());
    });

    expect(ids).toEqual([null]);
    expect(hasToast('workflows.runFailed')).toBe(true);
    expect(useToastStore.getState().toasts).toHaveLength(1);
    expect(useErrorStore.getState().currentError).not.toBeNull();
  });

  it('cancels a run and marks it cancelled locally', async () => {
    useWorkflowStore.setState({ activeDefinition: validDefinition() });
    const { result } = renderHook(() => useWorkflows());
    const results: boolean[] = [];

    await act(async () => {
      result.current.startRun('run-1');
      results.push(await result.current.cancel('run-1'));
    });

    expect(results).toEqual([true]);
    expect(workflowCancelMock).toHaveBeenCalledWith('run-1');
    expect(useWorkflowStore.getState().runs['run-1']).toMatchObject({ status: WORKFLOW_RUN_STATUS.CANCELLED });
    expect(hasToast('workflows.runCancelled')).toBe(true);
  });

  it('reports a false cancel result', async () => {
    workflowCancelMock.mockResolvedValue(false);
    const { result } = renderHook(() => useWorkflows());
    const results: boolean[] = [];

    await act(async () => {
      results.push(await result.current.cancel('run-1'));
    });

    expect(results).toEqual([false]);
    expect(hasToast('workflows.cancelFailed')).toBe(true);
  });

  it('reports an unavailable start bridge', async () => {
    const api = window.electronAPI as unknown as Record<string, unknown>;
    const original = api.workflowStart;
    api.workflowStart = undefined;
    useWorkflowStore.setState({ activeDefinition: validDefinition() });
    const { result } = renderHook(() => useWorkflows());
    const ids: (string | null)[] = [];

    try {
      await act(async () => {
        ids.push(await result.current.run());
      });
      expect(ids).toEqual([null]);
      expect(hasToast('workflows.runUnavailable')).toBe(true);
    } finally {
      api.workflowStart = original;
    }
  });

  it('probes the active input and stores the inferred media kind', async () => {
    useWorkflowStore.setState({ activeDefinition: validDefinition() });
    const { result } = renderHook(() => useWorkflows());
    let kind: string | null = null;

    await act(async () => {
      kind = await result.current.probeInput();
    });

    expect(kind).toBe('video');
    expect(getMediaInfoMock).toHaveBeenCalledWith('/in.mp4', 'FFMPEG');
    expect(useWorkflowStore.getState().detectedMediaKind).toBe('video');
    expect(hasToast('workflows.inputProbed')).toBe(true);
  });

  it('uses runtime overrides for input path and media kind', async () => {
    useWorkflowStore.setState({
      activeDefinition: validDefinition(),
      runtimeInputPath: '/override.png',
      detectedMediaKind: 'image',
    });
    const { result } = renderHook(() => useWorkflows());

    await act(async () => {
      await result.current.run();
    });

    expect(workflowStartMock).toHaveBeenCalledWith({
      definition: expect.objectContaining({ id: 'auto-1' }),
      runtime: expect.objectContaining({ inputPath: '/override.png', mediaKind: 'image' }),
    });
  });

  it('selects a runtime input file and probes it', async () => {
    selectFileMock.mockResolvedValue('/override.mov');
    getMediaInfoMock.mockResolvedValue(mediaInfo([{ index: 0, type: 'video', codec: 'h264' }]));
    useWorkflowStore.setState({ activeDefinition: validDefinition() });
    const { result } = renderHook(() => useWorkflows());

    await act(async () => {
      await result.current.selectRuntimeInput();
    });

    expect(selectFileMock).toHaveBeenCalled();
    expect(useWorkflowStore.getState().runtimeInputPath).toBe('/override.mov');
    expect(useWorkflowStore.getState().detectedMediaKind).toBe('video');
  });

  it('clears stale media detection when a probe fails', async () => {
    getMediaInfoMock.mockRejectedValue(new Error('probe failed'));
    useWorkflowStore.setState({ activeDefinition: validDefinition(), detectedMediaKind: 'image' });
    const { result } = renderHook(() => useWorkflows());

    await act(async () => {
      await result.current.probeInput();
    });

    expect(useWorkflowStore.getState().detectedMediaKind).toBeNull();
    expect(hasToast('workflows.probeFailed')).toBe(true);
  });

  it('points the output node at the picked destination and fills in its extension', async () => {
    const selectOutputMock = vi.mocked(window.electronAPI.selectOutput);
    selectOutputMock.mockResolvedValue('/movies/final.mkv');
    useWorkflowStore.setState({ activeDefinition: validDefinition() });
    const { result } = renderHook(() => useWorkflows());

    await act(async () => {
      expect(await result.current.browseOutput('n2')).toBe('/movies/final.mkv');
    });

    const output = useWorkflowStore.getState().activeDefinition?.graph.nodes.find((node) => node.id === 'n2');
    expect(output?.data).toEqual({ kind: WORKFLOW_KIND.OUTPUT, path: '/movies/final.mkv', extension: 'mkv' });
  });

  it('keeps the output node untouched when the destination dialog is cancelled', async () => {
    const selectOutputMock = vi.mocked(window.electronAPI.selectOutput);
    selectOutputMock.mockResolvedValue(null);
    useWorkflowStore.setState({ activeDefinition: validDefinition() });
    const { result } = renderHook(() => useWorkflows());

    await act(async () => {
      expect(await result.current.browseOutput('n2')).toBeNull();
    });

    const output = useWorkflowStore.getState().activeDefinition?.graph.nodes.find((node) => node.id === 'n2');
    expect(output?.data).toEqual({ kind: WORKFLOW_KIND.OUTPUT, path: '/out.mp4' });
  });

  it('applies backend availability during initialization', async () => {
    getBmfStatusMock.mockResolvedValue({ available: false, missing: ['bmf'] });
    const { result } = renderHook(() => useWorkflows());

    await act(async () => {
      await result.current.initialize();
    });

    expect(useWorkflowStore.getState().backendStatus.BMF).toBe(false);
  });
});
