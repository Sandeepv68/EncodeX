import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, screen, waitFor } from '@testing-library/react';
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
import type { WorkflowBackend, WorkflowDefinition } from '../../../shared/workflows/types';
import type { MediaInfo } from '../../../shared/types';

const electronApi = window.electronAPI as unknown as Record<string, unknown>;
const originalMethods = { ...electronApi };
const selectFileMock = vi.mocked(window.electronAPI.selectFile);
const getMediaInfoMock = vi.mocked(window.electronAPI.getMediaInfo);
const defaultMediaInfo: MediaInfo = {
  file: '/in.mp4',
  format: 'mp4',
  size: 100,
  duration: 5,
  bitrate: '100k',
  streams: [{ index: 0, type: 'video', codec: 'h264' }],
};

function bridge(): Record<string, unknown> {
  return window.electronAPI as unknown as Record<string, unknown>;
}

function definition(id: string, name: string): WorkflowDefinition {
  return createWorkflowDefinition(id, name, 1);
}

function runnableDefinition(): WorkflowDefinition {
  return createWorkflowDefinition('a', 'Alpha', 1, {
    graph: {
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
    },
  });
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

describe('Workflows page branch coverage', () => {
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
    selectFileMock.mockReset().mockResolvedValue(null);
    getMediaInfoMock.mockReset().mockResolvedValue(defaultMediaInfo);
    vi.mocked(window.electronAPI.onWorkflowStatus)
      .mockReset()
      .mockImplementation(() => vi.fn());
    vi.mocked(window.electronAPI.onWorkflowEvent)
      .mockReset()
      .mockImplementation(() => vi.fn());
    vi.mocked(window.electronAPI.onWorkflowProgress)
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
    bridge().workflowStart = vi.fn().mockResolvedValue('run-page');
    bridge().workflowCancel = vi.fn().mockResolvedValue(true);
  });

  afterEach(() => {
    const current = bridge();
    for (const key of Object.keys(current)) {
      if (!(key in originalMethods)) delete current[key];
    }
    Object.assign(current, originalMethods);
    selectFileMock.mockReset().mockResolvedValue(null);
    getMediaInfoMock.mockReset().mockResolvedValue(defaultMediaInfo);
  });

  it('creates a new definition from the toolbar and closes the library', async () => {
    const active = definition('a', 'Alpha');
    useWorkflowStore.setState({ activeDefinition: active, definitions: [active] });
    bridge().workflowList = vi.fn().mockResolvedValue([active]);
    renderPage('Workflows');

    fireEvent.click(screen.getByTestId('workflow-open-library'));
    fireEvent.click(screen.getByTestId('workflow-new'));

    await waitFor(() => expect(useWorkflowStore.getState().activeDefinition?.id).not.toBe('a'));
    await waitFor(() => expect(screen.queryByLabelText('workflows.libraryTitle')).not.toBeInTheDocument());
  });

  it('selects an input file from the toolbar', async () => {
    selectFileMock.mockResolvedValue('/dialog.mp4');
    useWorkflowStore.setState({ activeDefinition: runnableDefinition() });
    renderPage('Workflows');

    fireEvent.click(screen.getByTestId('workflow-select-input'));

    await waitFor(() => expect(selectFileMock).toHaveBeenCalled());
    await waitFor(() => expect(useWorkflowStore.getState().activeDefinition?.graph.nodes[0].data).toMatchObject({ path: '/dialog.mp4' }));
  });

  it('selects a runtime input file from the run console', async () => {
    selectFileMock.mockResolvedValue('/runtime.mov');
    useWorkflowStore.setState({ activeDefinition: runnableDefinition() });
    renderPage('Workflows');

    fireEvent.click(screen.getByTestId('workflow-browse-runtime-input'));

    await waitFor(() => expect(useWorkflowStore.getState().runtimeInputPath).toBe('/runtime.mov'));
  });

  it('cancels the selected run from the run console', async () => {
    const cancel = vi.fn().mockResolvedValue(true);
    bridge().workflowCancel = cancel;
    useWorkflowStore.setState({
      activeDefinition: runnableDefinition(),
      selectedRunId: 'run-panel',
      runs: {
        'run-panel': {
          runId: 'run-panel',
          workflowId: 'a',
          workflowName: 'Alpha',
          startedAt: 1,
          updatedAt: 2,
          status: WORKFLOW_RUN_STATUS.RUNNING,
          progress: 25,
          nodeStatuses: {},
          stageStatuses: {},
          events: [],
        },
      },
    });
    renderPage('Workflows');

    fireEvent.click(screen.getByTestId('workflow-cancel-run-panel'));

    await waitFor(() => expect(cancel).toHaveBeenCalledWith('run-panel'));
  });

  it('closes the Save As dialog from the backdrop and the cancel button', async () => {
    useWorkflowStore.setState({ activeDefinition: definition('a', 'Alpha') });
    renderPage('Workflows');

    fireEvent.click(screen.getByTestId('workflow-save-as'));
    await screen.findByRole('dialog');
    fireEvent.click(document.querySelector('.MuiBackdrop-root') as Element);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    fireEvent.click(screen.getByTestId('workflow-save-as'));
    await screen.findByRole('dialog');
    fireEvent.click(screen.getByTestId('workflow-save-as-cancel'));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });
});
