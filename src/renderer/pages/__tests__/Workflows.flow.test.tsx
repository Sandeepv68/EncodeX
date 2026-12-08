/**
 * @fileoverview End-to-end user-flow tests for the Workflows page.
 *
 * The per-component and store suites already cover the individual pieces. These
 * tests walk the user-visible flow through the real page (real React Flow, real
 * store, real hook) to prove the pieces are wired together: pushed runtime
 * progress events must update the live node/stage badges and the run console,
 * and validation issues must surface inline and block the run.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { renderPage } from '../../../test-utils/page-render';
import { useWorkflowStore } from '../../stores/workflowStore';
import { useToastStore } from '../../stores/toastStore';
import {
  WORKFLOW_BACKENDS,
  createWorkflowDefinition,
  createWorkflowEdge,
  createWorkflowNode,
} from '../../../shared/workflows/defaults';
import { WORKFLOW_KIND, WORKFLOW_RUN_STATUS } from '../../../shared/workflows/types';
import type {
  WorkflowBackend,
  WorkflowDefinition,
  WorkflowProgressEvent,
} from '../../../shared/workflows/types';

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

/**
 * A two-node definition: input -> stage(s1) wrapping a transcode operation ->
 * output. The operation carries `stageId: 's1'` so a single pushed event can
 * drive the stage badge, the node badge, the stage timeline, and the run status.
 */
function stagedDefinition(): WorkflowDefinition {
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
          's1',
          WORKFLOW_KIND.STAGE,
          { x: 1, y: 0 },
          { data: { kind: WORKFLOW_KIND.STAGE, name: 'Stage One' } },
        ),
        createWorkflowNode(
          'op1',
          WORKFLOW_KIND.TRANSCODE,
          { x: 2, y: 0 },
          { stageId: 's1', data: { kind: WORKFLOW_KIND.TRANSCODE, backend: 'FFMPEG', options: {} } },
        ),
        createWorkflowNode(
          'n2',
          WORKFLOW_KIND.OUTPUT,
          { x: 3, y: 0 },
          { data: { kind: WORKFLOW_KIND.OUTPUT, path: '/out.mp4' } },
        ),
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
        createWorkflowNode(
          'n2',
          WORKFLOW_KIND.OUTPUT,
          { x: 1, y: 0 },
          { data: { kind: WORKFLOW_KIND.OUTPUT, path: '/out?.mp4' } },
        ),
      ],
      edges: [createWorkflowEdge('n1', 'n2')],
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
    vi.mocked(window.electronAPI.onWorkflowStatus).mockReset().mockImplementation(() => vi.fn());
    vi.mocked(window.electronAPI.onWorkflowProgress).mockReset().mockImplementation(() => vi.fn());
    vi.mocked(window.electronAPI.onWorkflowEvent).mockReset().mockImplementation(() => vi.fn());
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

  it('streams a run to success and updates node, stage, and console badges live', async () => {
    const progress = captureProgressListener();
    const start = bridge().workflowStart as ReturnType<typeof vi.fn>;
    useWorkflowStore.setState({ activeDefinition: stagedDefinition() });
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
      stageId: 's1',
      status: WORKFLOW_RUN_STATUS.RUNNING,
      progress: 50,
      message: 'encoding',
    });

    await waitFor(() => expect(useWorkflowStore.getState().runs['run-flow']?.nodeStatuses['op1']).toBe(WORKFLOW_RUN_STATUS.RUNNING));
    expect(useWorkflowStore.getState().runs['run-flow']?.stageStatuses['s1']).toBe(WORKFLOW_RUN_STATUS.RUNNING);
    await waitFor(() =>
      expect(screen.getByTestId('workflow-canvas-node-op1').textContent).toContain('workflows.status.running'),
    );
    await waitFor(() =>
      expect(screen.getByTestId('workflow-canvas-node-s1').textContent).toContain('workflows.status.running'),
    );
    await waitFor(() =>
      expect(screen.getByTestId('workflow-stage-s1').textContent).toContain('workflows.status.running'),
    );

    pushEvent(progress, {
      runId: 'run-flow',
      workflowId: 'a',
      nodeId: 'op1',
      stageId: 's1',
      status: WORKFLOW_RUN_STATUS.SUCCEEDED,
      progress: 100,
      outputPath: '/out.mp4',
    });

    await waitFor(() => expect(useWorkflowStore.getState().runs['run-flow']?.status).toBe(WORKFLOW_RUN_STATUS.SUCCEEDED));
    await waitFor(() =>
      expect(screen.getByTestId('workflow-canvas-node-op1').textContent).toContain('workflows.status.succeeded'),
    );
    await waitFor(() =>
      expect(screen.getByTestId('workflow-run-status-live').textContent).toContain('workflows.status.succeeded'),
    );
    expect(screen.getByTestId('workflow-run-output-path').textContent).toContain('/out.mp4');
  });

  it('shows an inline node validation issue and blocks the run', async () => {
    const start = bridge().workflowStart as ReturnType<typeof vi.fn>;
    useWorkflowStore.setState({ activeDefinition: unsafeOutputDefinition() });
    renderPage('Workflows');
    await waitFor(() => expect(useWorkflowStore.getState().isInitialized).toBe(true));

    fireEvent.click(screen.getByTestId('workflow-run'));

    await waitFor(() =>
      expect(screen.getByTestId('workflow-issue-invalid_output_path_template')).toBeInTheDocument(),
    );
    expect(start).not.toHaveBeenCalled();
    expect(useWorkflowStore.getState().validationIssues).toEqual(
      expect.arrayContaining([expect.objectContaining({ code: 'invalid_output_path_template', nodeId: 'n2' })]),
    );
  });
});
