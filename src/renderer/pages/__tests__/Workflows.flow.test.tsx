/**
 * @fileoverview End-to-end user-flow tests for the Workflows page.
 *
 * The per-component and store suites already cover the individual pieces. These
 * tests walk the user-visible flow through the real page (real React Flow, real
 * store, real hook) to prove the pieces are wired together: pushed runtime
 * progress events must update the live node badges and the run console,
 * and validation issues must surface inline and block the run.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { renderPage } from '../../../test-utils/page-render';
import { useWorkflowStore } from '../../stores/workflowStore';
import { useToastStore } from '../../stores/toastStore';
import { WORKFLOW_BACKENDS, createWorkflowDefinition, createWorkflowEdge, createWorkflowNode } from '../../../shared/workflows/defaults';
import { WORKFLOW_KIND, WORKFLOW_RUN_STATUS } from '../../../shared/workflows/types';
import type { WorkflowBackend, WorkflowDefinition, WorkflowProgressEvent } from '../../../shared/workflows/types';

const electronApi = window.electronAPI as unknown as Record<string, unknown>;
const originalMethods = { ...electronApi };

function bridge(): Record<string, unknown> {
  return window.electronAPI as unknown as Record<string, unknown>;
}

function backendStatus(): Record<WorkflowBackend, boolean> {
  return WORKFLOW_BACKENDS.reduce<Record<WorkflowBackend, boolean>>(
    (status, backend) => {
      status[backend] = true;
      return status;
    },
    {} as Record<WorkflowBackend, boolean>,
  );
}

/** A definition: input -> transcode operation -> output. */
function simpleDefinition(): WorkflowDefinition {
  return createWorkflowDefinition('a', 'Alpha', 1, {
    graph: {
      nodes: [
        createWorkflowNode(
          'n1',
          WORKFLOW_KIND.INPUT,
          { x: 0, y: 0 },
          { data: { kind: WORKFLOW_KIND.INPUT, path: '/in.mp4', mediaKind: 'video' } },
        ),
        createWorkflowNode(
          'op1',
          WORKFLOW_KIND.TRANSCODE,
          { x: 2, y: 0 },
          { data: { kind: WORKFLOW_KIND.TRANSCODE, backend: 'FFMPEG', options: {} } },
        ),
        createWorkflowNode('n2', WORKFLOW_KIND.OUTPUT, { x: 3, y: 0 }, { data: { kind: WORKFLOW_KIND.OUTPUT, path: '/out.mp4' } }),
      ],
      edges: [createWorkflowEdge('n1', 'op1'), createWorkflowEdge('op1', 'n2')],
    },
  });
}

/** A definition whose output path is unsafe, triggering an inline node issue. */
function unsafeOutputDefinition(): WorkflowDefinition {
  return createWorkflowDefinition('a', 'Alpha', 1, {
    graph: {
      nodes: [
        createWorkflowNode(
          'n1',
          WORKFLOW_KIND.INPUT,
          { x: 0, y: 0 },
          { data: { kind: WORKFLOW_KIND.INPUT, path: '/in.mp4', mediaKind: 'video' } },
        ),
        createWorkflowNode('n2', WORKFLOW_KIND.OUTPUT, { x: 1, y: 0 }, { data: { kind: WORKFLOW_KIND.OUTPUT, path: '/out?.mp4' } }),
      ],
      edges: [createWorkflowEdge('n1', 'n2')],
    },
  });
}

/** A definition where an image input is transcoded to video before an image-only operation. */
function incompatibleImageChainDefinition(): WorkflowDefinition {
  return createWorkflowDefinition('a', 'Alpha', 1, {
    graph: {
      nodes: [
        createWorkflowNode(
          'n1',
          WORKFLOW_KIND.INPUT,
          { x: 0, y: 0 },
          { data: { kind: WORKFLOW_KIND.INPUT, path: '/in.png', mediaKind: 'image' } },
        ),
        createWorkflowNode(
          'op1',
          WORKFLOW_KIND.TRANSCODE,
          { x: 2, y: 0 },
          { data: { kind: WORKFLOW_KIND.TRANSCODE, backend: 'FFMPEG', options: { videoCodec: 'libx264' } } },
        ),
        createWorkflowNode(
          'op2',
          WORKFLOW_KIND.COMPRESS_IMAGE,
          { x: 4, y: 0 },
          { data: { kind: WORKFLOW_KIND.COMPRESS_IMAGE, backend: 'FFMPEG', options: {} } },
        ),
        createWorkflowNode('n2', WORKFLOW_KIND.OUTPUT, { x: 6, y: 0 }, { data: { kind: WORKFLOW_KIND.OUTPUT, path: '/out.mp4' } }),
      ],
      edges: [createWorkflowEdge('n1', 'op1'), createWorkflowEdge('op1', 'op2'), createWorkflowEdge('op2', 'n2')],
    },
  });
}

/** A definition with an empty input feeding compressImage. */
function emptyInputImageChainDefinition(): WorkflowDefinition {
  return createWorkflowDefinition('a', 'Alpha', 1, {
    graph: {
      nodes: [
        createWorkflowNode('n1', WORKFLOW_KIND.INPUT, { x: 0, y: 0 }, { data: { kind: WORKFLOW_KIND.INPUT, path: '' } }),
        createWorkflowNode(
          'op1',
          WORKFLOW_KIND.COMPRESS_IMAGE,
          { x: 2, y: 0 },
          { data: { kind: WORKFLOW_KIND.COMPRESS_IMAGE, backend: 'FFMPEG', options: {} } },
        ),
        createWorkflowNode('n2', WORKFLOW_KIND.OUTPUT, { x: 3, y: 0 }, { data: { kind: WORKFLOW_KIND.OUTPUT, path: '/out.png' } }),
      ],
      edges: [createWorkflowEdge('n1', 'op1'), createWorkflowEdge('op1', 'n2')],
    },
  });
}

/** Captures the progress listener the hook registers so a test can push events. */
function captureProgressListener(): { listeners: Array<(event: WorkflowProgressEvent) => void> } {
  const state = { listeners: [] as Array<(event: WorkflowProgressEvent) => void> };
  vi.mocked(window.electronAPI.onWorkflowProgress).mockImplementation((callback) => {
    state.listeners.push(callback);
    return () => {};
  });
  return state;
}

function pushEvent(state: { listeners: Array<(event: WorkflowProgressEvent) => void> }, event: WorkflowProgressEvent): void {
  act(() => {
    state.listeners[state.listeners.length - 1](event);
  });
}

describe('Workflows user flow', () => {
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
      backendStatus: backendStatus(),
    });
    useToastStore.setState({ toasts: [] });
    vi.mocked(window.electronAPI.onWorkflowStatus)
      .mockReset()
      .mockImplementation(() => vi.fn());
    vi.mocked(window.electronAPI.onWorkflowProgress)
      .mockReset()
      .mockImplementation(() => vi.fn());
    vi.mocked(window.electronAPI.onWorkflowEvent)
      .mockReset()
      .mockImplementation(() => vi.fn());
    bridge().getBmfStatus = vi.fn().mockResolvedValue({ available: true, missing: [] });
    bridge().workflowList = vi.fn().mockResolvedValue([]);
    bridge().workflowGet = vi.fn().mockResolvedValue(null);
    bridge().workflowSave = vi.fn().mockImplementation((candidate: WorkflowDefinition) => Promise.resolve(candidate));
    bridge().workflowDelete = vi.fn().mockResolvedValue(false);
    bridge().workflowDuplicate = vi.fn().mockResolvedValue(null);
    bridge().workflowImport = vi.fn().mockResolvedValue(null);
    bridge().workflowExport = vi.fn().mockResolvedValue(null);
    bridge().workflowStart = vi.fn().mockResolvedValue('run-flow');
    bridge().workflowCancel = vi.fn().mockResolvedValue(true);
  });

  afterEach(() => {
    const current = bridge();
    for (const key of Object.keys(current)) {
      if (!(key in originalMethods)) delete current[key];
    }
    Object.assign(current, originalMethods);
  });

  it('streams a run to success and updates node and console badges live', async () => {
    const progress = captureProgressListener();
    const start = bridge().workflowStart as ReturnType<typeof vi.fn>;
    useWorkflowStore.setState({ activeDefinition: simpleDefinition() });
    renderPage('Workflows');
    await waitFor(() => expect(useWorkflowStore.getState().isInitialized).toBe(true));
    await waitFor(() => expect(progress.listeners.length).toBeGreaterThan(0));

    fireEvent.click(screen.getByTestId('workflow-run'));
    await waitFor(() => expect(start).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(useWorkflowStore.getState().runs['run-flow']?.status).toBe(WORKFLOW_RUN_STATUS.QUEUED));

    pushEvent(progress, {
      runId: 'run-flow',
      workflowId: 'a',
      nodeId: 'op1',
      status: WORKFLOW_RUN_STATUS.RUNNING,
      progress: 50,
      message: 'encoding',
    });

    await waitFor(() => expect(useWorkflowStore.getState().runs['run-flow']?.nodeStatuses['op1']).toBe(WORKFLOW_RUN_STATUS.RUNNING));
    await waitFor(() => expect(screen.getByTestId('workflow-canvas-node-op1').textContent).toContain('workflows.status.running'));
    pushEvent(progress, {
      runId: 'run-flow',
      workflowId: 'a',
      nodeId: 'op1',
      status: WORKFLOW_RUN_STATUS.SUCCEEDED,
      progress: 100,
      outputPath: '/out.mp4',
    });

    await waitFor(() => expect(useWorkflowStore.getState().runs['run-flow']?.status).toBe(WORKFLOW_RUN_STATUS.SUCCEEDED));
    await waitFor(() => expect(screen.getByTestId('workflow-canvas-node-op1').textContent).toContain('workflows.status.succeeded'));
    await waitFor(() => expect(screen.getByTestId('workflow-run-events').textContent).toContain('workflows.status.succeeded'));
    expect(screen.queryByTestId('workflow-run-progress')).toBeNull();
  });

  it('shows an inline node validation issue and blocks the run', async () => {
    const start = bridge().workflowStart as ReturnType<typeof vi.fn>;
    useWorkflowStore.setState({ activeDefinition: unsafeOutputDefinition() });
    renderPage('Workflows');
    await waitFor(() => expect(useWorkflowStore.getState().isInitialized).toBe(true));

    fireEvent.click(screen.getByTestId('workflow-run'));

    await waitFor(() => expect(screen.getByTestId('workflow-issue-invalid_output_path_template')).toBeInTheDocument());
    expect(start).not.toHaveBeenCalled();
    expect(useWorkflowStore.getState().validationIssues).toEqual(
      expect.arrayContaining([expect.objectContaining({ code: 'invalid_output_path_template', nodeId: 'n2' })]),
    );
  });

  it('shows a readable incompatibility message on the node card and blocks the run', async () => {
    const start = bridge().workflowStart as ReturnType<typeof vi.fn>;
    useWorkflowStore.setState({ activeDefinition: incompatibleImageChainDefinition() });
    renderPage('Workflows');
    await waitFor(() => expect(useWorkflowStore.getState().isInitialized).toBe(true));

    fireEvent.click(screen.getByTestId('workflow-run'));

    await waitFor(() => expect(screen.getByTestId('workflow-issue-incompatible_node_input')).toBeInTheDocument());
    expect(screen.getByTestId('workflow-canvas-node-op2').textContent).toContain(
      'Node "op2" (compressImage) does not support the video output produced by "op1" (transcode).',
    );
    expect(useWorkflowStore.getState().validationIssues).toEqual([
      expect.objectContaining({ code: 'incompatible_node_input', nodeId: 'op2' }),
    ]);
    expect(start).not.toHaveBeenCalled();
  });

  it('does not flag compressImage as incompatible when the input has no file or media kind', async () => {
    const start = bridge().workflowStart as ReturnType<typeof vi.fn>;
    useWorkflowStore.setState({ activeDefinition: emptyInputImageChainDefinition() });
    renderPage('Workflows');
    await waitFor(() => expect(useWorkflowStore.getState().isInitialized).toBe(true));

    fireEvent.click(screen.getByTestId('workflow-run'));

    await waitFor(() => expect(start).toHaveBeenCalledTimes(1));
    expect(useWorkflowStore.getState().validationIssues).toEqual([]);
    expect(screen.queryByTestId('workflow-node-issue')).toBeNull();
  });
});
