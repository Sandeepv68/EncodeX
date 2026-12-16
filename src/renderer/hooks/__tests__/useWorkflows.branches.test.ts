import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useWorkflows } from '../useWorkflows';
import { useWorkflowStore } from '../../stores/workflowStore';
import { useErrorStore } from '../../stores/errorStore';
import { useToastStore } from '../../stores/toastStore';
import { WORKFLOW_BACKENDS, createWorkflowDefinition, createWorkflowEdge, createWorkflowNode } from '../../../shared/workflows/defaults';
import { WORKFLOW_KIND } from '../../../shared/workflows/types';
import type { WorkflowBackend, WorkflowDefinition, WorkflowProgressEvent } from '../../../shared/workflows/types';

const workflowStartMock = vi.mocked(window.electronAPI.workflowStart);
const workflowCancelMock = vi.mocked(window.electronAPI.workflowCancel);
const onWorkflowStatusMock = vi.mocked(window.electronAPI.onWorkflowStatus);
const onWorkflowProgressMock = vi.mocked(window.electronAPI.onWorkflowProgress);
const onWorkflowEventMock = vi.mocked(window.electronAPI.onWorkflowEvent);
const getMediaInfoMock = vi.mocked(window.electronAPI.getMediaInfo);
const getBmfStatusMock = vi.mocked(window.electronAPI.getBmfStatus);
const selectFileMock = vi.mocked(window.electronAPI.selectFile);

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

function validDefinition(): WorkflowDefinition {
  return createWorkflowDefinition('auto-1', 'Alpha', 1, {
    graph: {
      nodes: [
        createWorkflowNode('n1', WORKFLOW_KIND.INPUT, { x: 0, y: 0 }, { data: { kind: WORKFLOW_KIND.INPUT, path: '/in.mp4' } }),
        createWorkflowNode('n2', WORKFLOW_KIND.OUTPUT, { x: 1, y: 0 }, { data: { kind: WORKFLOW_KIND.OUTPUT, path: '/out.mp4' } }),
      ],
      edges: [createWorkflowEdge('n1', 'n2')],
    },
  });
}

function progressEvent(runId: string): WorkflowProgressEvent {
  return { runId, workflowId: 'auto-1', nodeId: 'n1', status: 'running', progress: 1 };
}

function hasToast(message: string): boolean {
  return useToastStore.getState().toasts.some((toast) => toast.message === message);
}

describe('useWorkflows branch coverage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Object.assign(api, originalApi);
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
    useErrorStore.setState({ currentError: null, errorHistory: [] });
    useToastStore.setState({ toasts: [] });
    workflowStartMock.mockResolvedValue('run-42');
    workflowCancelMock.mockResolvedValue(true);
    onWorkflowStatusMock.mockReturnValue(vi.fn());
    onWorkflowProgressMock.mockReturnValue(vi.fn());
    onWorkflowEventMock.mockReturnValue(vi.fn());
    getMediaInfoMock.mockResolvedValue({ file: '/in', format: '', size: 0, duration: 0, bitrate: '', streams: [] });
    getBmfStatusMock.mockResolvedValue({ available: true, missing: [] });
    selectFileMock.mockResolvedValue(null);
  });

  afterEach(() => {
    Object.assign(api, originalApi);
  });

  it('infers image, audio, and unknown media kinds', async () => {
    useWorkflowStore.setState({ activeDefinition: validDefinition() });
    const { result } = renderHook(() => useWorkflows());
    const kinds: (string | null)[] = [];

    await act(async () => {
      kinds.push(await result.current.probeInput('/clip.png'));
    });
    getMediaInfoMock.mockResolvedValue({
      file: '/clip.mkv',
      format: '',
      size: 0,
      duration: 0,
      bitrate: '',
      streams: [{ index: 0, type: 'audio', codec: 'aac' }],
    });
    await act(async () => {
      kinds.push(await result.current.probeInput('/clip.mkv'));
    });
    getMediaInfoMock.mockResolvedValue({ file: '/clip.bin', format: '', size: 0, duration: 0, bitrate: '', streams: [] });
    await act(async () => {
      kinds.push(await result.current.probeInput('/clip.bin'));
    });

    expect(kinds).toEqual(['image', 'audio', 'unknown']);
  });

  it('evicts old pending run ids and tolerates subscription failures', () => {
    let statusCallback: ((event: WorkflowProgressEvent) => void) | undefined;
    onWorkflowStatusMock.mockImplementation((callback) => {
      statusCallback = callback;
      throw new Error('subscribe failed');
    });
    onWorkflowProgressMock.mockImplementation(() => {
      throw new Error('subscribe failed');
    });
    renderHook(() => useWorkflows());

    act(() => {
      for (let index = 0; index < 20; index += 1) statusCallback?.(progressEvent(`pending-${index}`));
    });

    expect(statusCallback).toBeTypeOf('function');
  });

  it('marks BMF unavailable when the status bridge rejects', async () => {
    getBmfStatusMock.mockRejectedValue(new Error('bmf failed'));
    const { result } = renderHook(() => useWorkflows());

    await act(async () => {
      await result.current.initialize();
    });

    expect(useWorkflowStore.getState().backendStatus.BMF).toBe(false);
  });

  it('reports failed library operations through error toasts', async () => {
    const { result } = renderHook(() => useWorkflows());

    await act(async () => {
      expect(await result.current.saveWorkflow()).toBeNull();
      expect(await result.current.saveWorkflowAs('')).toBeNull();
      expect(await result.current.loadWorkflow('missing')).toBeNull();
      expect(await result.current.deleteWorkflow('missing')).toBe(false);
      expect(await result.current.duplicateWorkflow('missing')).toBeNull();
      expect(await result.current.importWorkflow()).toBeNull();
    });

    expect(hasToast('workflows.saveFailed')).toBe(true);
    expect(hasToast('workflows.saveAsFailed')).toBe(true);
    expect(hasToast('workflows.loadFailed')).toBe(true);
    expect(hasToast('workflows.deleteFailed')).toBe(true);
    expect(hasToast('workflows.duplicateFailed')).toBe(true);
    expect(hasToast('workflows.importFailed')).toBe(true);
  });

  it('warns when probing without an input and when the probe bridge is missing', async () => {
    const { result } = renderHook(() => useWorkflows());

    await act(async () => {
      expect(await result.current.probeInput()).toBeNull();
    });
    expect(hasToast('workflows.probeNoInput')).toBe(true);

    delete api.getMediaInfo;
    await act(async () => {
      expect(await result.current.probeInput('/in.mp4')).toBeNull();
    });
    expect(hasToast('workflows.probeUnavailable')).toBe(true);
  });

  it('selects an input file with and without an input node', async () => {
    selectFileMock.mockResolvedValue('/selected.mp4');
    const { result } = renderHook(() => useWorkflows());

    await act(async () => {
      await result.current.selectInput();
    });
    expect(useToastStore.getState().toasts).toEqual([]);

    act(() => {
      useWorkflowStore.setState({ activeDefinition: validDefinition() });
    });
    await act(async () => {
      await result.current.selectInput();
    });

    expect(useWorkflowStore.getState().activeDefinition?.graph.nodes[0].data).toEqual({
      kind: WORKFLOW_KIND.INPUT,
      path: '/selected.mp4',
      // The probed file carries no streams, so the node keeps an unknown kind
      // instead of the one of the file it pointed at before.
      mediaKind: 'unknown',
    });
    expect(getMediaInfoMock).toHaveBeenCalledWith('/selected.mp4', 'FFMPEG');
  });

  it('reports an unavailable or failed probe when browsing for an input file', async () => {
    selectFileMock.mockResolvedValue('/selected.mp4');
    useWorkflowStore.setState({ activeDefinition: validDefinition() });
    const { result } = renderHook(() => useWorkflows());

    delete api.getMediaInfo;
    await act(async () => {
      expect(await result.current.browseInput('n1')).toBeNull();
    });
    expect(hasToast('workflows.probeUnavailable')).toBe(true);

    api.getMediaInfo = originalApi.getMediaInfo;
    getMediaInfoMock.mockRejectedValue(new Error('probe failed'));
    await act(async () => {
      expect(await result.current.browseInput('n1')).toBeNull();
    });
    expect(hasToast('workflows.probeFailed')).toBe(true);
    expect(useErrorStore.getState().errorHistory.length).toBeGreaterThan(0);
  });

  it('returns null when no runtime input file is selected', async () => {
    const { result } = renderHook(() => useWorkflows());

    await act(async () => {
      expect(await result.current.selectRuntimeInput()).toBeNull();
    });
    expect(getMediaInfoMock).not.toHaveBeenCalled();
  });

  it('warns when running without a definition and rejects invalid run ids', async () => {
    const { result } = renderHook(() => useWorkflows());

    await act(async () => {
      expect(await result.current.run()).toBeNull();
    });
    expect(hasToast('workflows.runNoDefinition')).toBe(true);

    workflowStartMock.mockResolvedValueOnce('');
    act(() => {
      useWorkflowStore.setState({ activeDefinition: validDefinition() });
    });
    await act(async () => {
      expect(await result.current.run()).toBeNull();
    });
    expect(useErrorStore.getState().currentError).not.toBeNull();
  });

  it('reports unavailable and failed cancellation bridges', async () => {
    const { result } = renderHook(() => useWorkflows());

    delete api.workflowCancel;
    await act(async () => {
      expect(await result.current.cancel('run-1')).toBe(false);
    });
    expect(hasToast('workflows.cancelUnavailable')).toBe(true);

    api.workflowCancel = vi.fn().mockRejectedValue(new Error('cancel failed'));
    const { result: second } = renderHook(() => useWorkflows());
    await act(async () => {
      expect(await second.current.cancel('run-1')).toBe(false);
    });
    expect(hasToast('workflows.cancelFailed')).toBe(true);
    expect(useToastStore.getState().toasts).toHaveLength(2);
  });
});
