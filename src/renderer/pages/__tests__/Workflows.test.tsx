import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { StrictMode } from 'react';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderPage } from '../../../test-utils/page-render';
import { useWorkflowStore } from '../../stores/workflowStore';
import { useToastStore } from '../../stores/toastStore';
import { WORKFLOW_BACKENDS, createWorkflowDefinition, createWorkflowEdge, createWorkflowNode } from '../../../shared/workflows/defaults';
import { WORKFLOW_KIND, WORKFLOW_RUN_STATUS } from '../../../shared/workflows/types';
import type { WorkflowBackend, WorkflowDefinition, WorkflowProgressEvent } from '../../../shared/workflows/types';
import type { MediaInfo } from '../../../shared/types';

const electronApi = window.electronAPI as unknown as Record<string, unknown>;
const originalMethods = { ...electronApi };
const getMediaInfoMock = vi.mocked(window.electronAPI.getMediaInfo);
const defaultMediaInfo: MediaInfo = {
  file: '/in.mp4',
  format: 'mp4',
  size: 100,
  duration: 5,
  bitrate: '100k',
  streams: [{ index: 0, type: 'video', codec: 'h264' }],
};

function definition(id: string, name: string): WorkflowDefinition {
  return createWorkflowDefinition(id, name, 1);
}

function runnableDefinition(): WorkflowDefinition {
  const candidate = definition('a', 'Alpha');
  candidate.graph = {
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
  return candidate;
}

/** Single input node with no detected media kind, so the palette stays unfiltered. */
function libraryDefinition(): WorkflowDefinition {
  const candidate = definition('a', 'Alpha');
  candidate.graph = {
    nodes: [
      createWorkflowNode(
        'n1',
        WORKFLOW_KIND.INPUT,
        { x: 0, y: 0 },
        {
          data: { kind: WORKFLOW_KIND.INPUT, path: '/in.mp4', mediaKind: 'unknown' },
        },
      ),
    ],
    edges: [],
  };
  return candidate;
}

function bmfDefinition(): WorkflowDefinition {
  const candidate = runnableDefinition();
  const transcode = createWorkflowNode('n3', 'transcode', { x: 1, y: 0 }, { data: { kind: 'transcode', backend: 'BMF', options: {} } });
  const output = candidate.graph.nodes.find((node) => node.kind === WORKFLOW_KIND.OUTPUT);
  if (output) output.position = { x: 2, y: 0 };
  candidate.graph.nodes.splice(1, 0, transcode);
  candidate.graph.edges = [createWorkflowEdge('n1', 'n3'), createWorkflowEdge('n3', 'n2')];
  return candidate;
}

function bridge(): Record<string, unknown> {
  return window.electronAPI as unknown as Record<string, unknown>;
}

function hasToast(message: string): boolean {
  return useToastStore.getState().toasts.some((toast) => toast.message === message);
}

/**
 * Opens a MUI select and picks the option whose visible text matches.
 * The settings dialog renders its selects with a label, so the combobox is
 * looked up inside the select's own container.
 */
async function chooseSettingsOption(testId: string, optionText: string): Promise<void> {
  fireEvent.mouseDown(within(screen.getByTestId(testId)).getByRole('combobox'));
  const options = await screen.findAllByRole('option');
  const option = options.find((candidate) => candidate.textContent === optionText);
  fireEvent.click(option ?? options[0]);
}

describe('Workflows page', () => {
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
      backendStatus: WORKFLOW_BACKENDS.reduce<Record<WorkflowBackend, boolean>>(
        (status, backend) => {
          status[backend] = true;
          return status;
        },
        {} as Record<WorkflowBackend, boolean>,
      ),
    });
    useToastStore.setState({ toasts: [] });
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
    getMediaInfoMock.mockReset().mockResolvedValue(defaultMediaInfo);
    vi.mocked(window.electronAPI.onWorkflowProgress)
      .mockReset()
      .mockImplementation(() => vi.fn());
  });

  it('renders the editor shell and creates an empty definition', async () => {
    renderPage('Workflows');
    expect(screen.getByRole('heading', { name: 'workflows.title' })).toBeInTheDocument();
    expect(screen.getByLabelText('workflows.libraryPanelLabel')).toBeInTheDocument();
    expect(screen.getByRole('tablist', { name: 'workflows.detailTabsLabel' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'workflows.inspectorTitle' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'workflows.runPanelTitle' })).toBeInTheDocument();
    await waitFor(() => expect(useWorkflowStore.getState().activeDefinition).not.toBeNull());
  });

  it('adds a node from the palette', async () => {
    renderPage('Workflows');
    await waitFor(() => expect(useWorkflowStore.getState().activeDefinition).not.toBeNull());
    const input = screen.getAllByText('workflows.node.input')[0];
    fireEvent.click(input);
    await waitFor(() => expect(useWorkflowStore.getState().activeDefinition?.graph.nodes).toHaveLength(1));
  });

  it('initializes the library from the bridge before creating a blank definition', async () => {
    bridge().workflowList = vi.fn().mockResolvedValue([definition('a', 'Alpha')]);
    renderPage('Workflows');
    await waitFor(() => expect(useWorkflowStore.getState().definitions.map((item) => item.name)).toEqual(['Alpha']));
    await waitFor(() => expect(useWorkflowStore.getState().activeDefinition).not.toBeNull());
    expect(useWorkflowStore.getState().activeDefinition?.id).not.toBe('a');
  });

  it('initializes once under React StrictMode', async () => {
    const list = vi.fn().mockResolvedValue([]);
    bridge().workflowList = list;
    renderPage('Workflows', { wrap: (children) => <StrictMode>{children}</StrictMode> });
    await waitFor(() => expect(useWorkflowStore.getState().activeDefinition).not.toBeNull());
    expect(list).toHaveBeenCalledTimes(1);
  });

  it('keeps an existing active definition when initializing', async () => {
    const active = definition('a', 'Alpha');
    useWorkflowStore.setState({ activeDefinition: active });
    renderPage('Workflows');
    await waitFor(() => expect(bridge().workflowList).toHaveBeenCalled());
    expect(useWorkflowStore.getState().activeDefinition?.id).toBe('a');
  });

  it('saves the active definition and clears the dirty flag', async () => {
    const persist = vi.fn().mockImplementation((candidate: WorkflowDefinition) => Promise.resolve(candidate));
    bridge().workflowSave = persist;
    useWorkflowStore.setState({ activeDefinition: definition('a', 'Alpha'), isDirty: true });
    renderPage('Workflows');
    fireEvent.click(screen.getByRole('button', { name: 'workflows.save' }));
    const dialog = await screen.findByTestId('workflow-save-dialog');
    fireEvent.click(within(dialog).getByTestId('workflow-save-confirm'));
    await waitFor(() => expect(persist).toHaveBeenCalledWith(expect.objectContaining({ name: 'Alpha' })));
    expect(useWorkflowStore.getState().isDirty).toBe(false);
    expect(hasToast('workflows.saveSuccess')).toBe(true);
  });

  it('renames the workflow through the save dialog', async () => {
    const persist = vi.fn().mockImplementation((candidate: WorkflowDefinition) => Promise.resolve(candidate));
    bridge().workflowSave = persist;
    useWorkflowStore.setState({ activeDefinition: definition('a', 'Alpha'), isDirty: true });
    renderPage('Workflows');
    fireEvent.click(screen.getByRole('button', { name: 'workflows.save' }));
    const dialog = await screen.findByTestId('workflow-save-dialog');
    fireEvent.change(within(dialog).getByLabelText('workflows.fields.name'), { target: { value: 'Renamed' } });
    fireEvent.click(within(dialog).getByTestId('workflow-save-confirm'));
    await waitFor(() => expect(persist).toHaveBeenCalledWith(expect.objectContaining({ name: 'Renamed' })));
    expect(useWorkflowStore.getState().activeDefinition?.name).toBe('Renamed');
    expect(useWorkflowStore.getState().isDirty).toBe(false);
  });

  it('closes the save dialog from the backdrop and cancel button', async () => {
    useWorkflowStore.setState({ activeDefinition: definition('a', 'Alpha'), isDirty: true });
    renderPage('Workflows');
    fireEvent.click(screen.getByRole('button', { name: 'workflows.save' }));
    await screen.findByTestId('workflow-save-dialog');
    fireEvent.click(document.querySelector('.MuiBackdrop-root') as Element);
    await waitFor(() => expect(screen.queryByTestId('workflow-save-dialog')).not.toBeInTheDocument());

    fireEvent.click(screen.getByRole('button', { name: 'workflows.save' }));
    const dialog = await screen.findByTestId('workflow-save-dialog');
    fireEvent.click(within(dialog).getByTestId('workflow-save-cancel'));
    await waitFor(() => expect(screen.queryByTestId('workflow-save-dialog')).not.toBeInTheDocument());
    expect(bridge().workflowSave).not.toHaveBeenCalled();
  });

  it('updates workflow settings from the settings dialog', async () => {
    renderPage('Workflows');
    await waitFor(() => expect(useWorkflowStore.getState().activeDefinition).not.toBeNull());

    fireEvent.click(screen.getByTestId('workflow-settings'));
    const dialog = await screen.findByTestId('workflow-settings-dialog');
    expect(within(dialog).getByText('workflows.settingsHints.defaultBackend')).toBeInTheDocument();
    expect(within(dialog).getByText('workflows.settingsHints.tempDirectoryMode')).toBeInTheDocument();
    expect(within(dialog).getByText('workflows.settingsHints.conflictPolicy')).toBeInTheDocument();
    expect(within(dialog).getByText('workflows.settingsHints.keepIntermediateFiles')).toBeInTheDocument();
    fireEvent.click(within(dialog).getByTestId('workflow-settings-keep-intermediate'));

    expect(useWorkflowStore.getState().activeDefinition?.settings.keepIntermediateFiles).toBe(true);
    expect(useWorkflowStore.getState().isDirty).toBe(true);
  });

  it('asks for confirmation before resetting a dirty canvas with the New button', async () => {
    const active = definition('a', 'Alpha');
    useWorkflowStore.setState({ activeDefinition: active, isDirty: true });
    renderPage('Workflows');

    fireEvent.click(screen.getByTestId('workflow-new'));
    const dialog = await screen.findByTestId('confirm-dialog');
    expect(useWorkflowStore.getState().activeDefinition?.id).toBe('a');

    fireEvent.click(within(dialog).getByTestId('confirm-cancel'));
    await waitFor(() => expect(screen.queryByTestId('confirm-dialog')).not.toBeInTheDocument());
    expect(useWorkflowStore.getState().activeDefinition?.id).toBe('a');

    fireEvent.click(screen.getByTestId('workflow-new'));
    fireEvent.click(within(await screen.findByTestId('confirm-dialog')).getByTestId('confirm-confirm'));
    await waitFor(() => expect(useWorkflowStore.getState().activeDefinition?.id).not.toBe('a'));
  });

  it('creates a blank workflow without confirmation when the canvas is clean', async () => {
    const active = definition('a', 'Alpha');
    useWorkflowStore.setState({ activeDefinition: active, isDirty: false });
    renderPage('Workflows');

    fireEvent.click(screen.getByTestId('workflow-new'));
    await waitFor(() => expect(useWorkflowStore.getState().activeDefinition?.id).not.toBe('a'));
    expect(screen.queryByTestId('confirm-dialog')).not.toBeInTheDocument();
  });

  it('applies the backend, temp mode, and conflict policy selected in the settings dialog', async () => {
    renderPage('Workflows');
    await waitFor(() => expect(useWorkflowStore.getState().activeDefinition).not.toBeNull());

    fireEvent.click(screen.getByTestId('workflow-settings'));
    const dialog = await screen.findByTestId('workflow-settings-dialog');

    await chooseSettingsOption('workflow-settings-backend', 'BMF');
    await chooseSettingsOption('workflow-settings-temp-mode', 'workflows.tempDirectoryOption.systemTemp');
    await chooseSettingsOption('workflow-settings-conflict-policy', 'workflows.conflictPolicyOption.overwrite');

    expect(useWorkflowStore.getState().activeDefinition?.settings).toMatchObject({
      defaultBackend: 'BMF',
      tempDirectoryMode: 'system-temp',
      conflictPolicy: 'overwrite',
    });
    expect(useWorkflowStore.getState().isDirty).toBe(true);
    expect(dialog).toBeInTheDocument();
  });

  it('closes the settings dialog from the backdrop and the close button', async () => {
    renderPage('Workflows');
    await waitFor(() => expect(useWorkflowStore.getState().activeDefinition).not.toBeNull());

    fireEvent.click(screen.getByTestId('workflow-settings'));
    await screen.findByTestId('workflow-settings-dialog');
    fireEvent.click(document.querySelector('.MuiBackdrop-root') as Element);
    await waitFor(() => expect(screen.queryByTestId('workflow-settings-dialog')).not.toBeInTheDocument());

    fireEvent.click(screen.getByTestId('workflow-settings'));
    await screen.findByTestId('workflow-settings-dialog');
    fireEvent.click(screen.getByTestId('workflow-settings-close'));
    await waitFor(() => expect(screen.queryByTestId('workflow-settings-dialog')).not.toBeInTheDocument());
  });

  it('saves a copy from the Save As dialog', async () => {
    const persist = vi.fn().mockImplementation((candidate: WorkflowDefinition) => Promise.resolve(candidate));
    bridge().workflowSave = persist;
    useWorkflowStore.setState({ activeDefinition: definition('a', 'Alpha'), definitions: [definition('a', 'Alpha')] });
    bridge().workflowList = vi.fn().mockResolvedValue([definition('a', 'Alpha')]);
    renderPage('Workflows');
    fireEvent.click(screen.getByRole('button', { name: 'workflows.saveAs' }));
    const dialog = await screen.findByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText('workflows.fields.name'), { target: { value: 'Alpha Copy' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'workflows.saveAsConfirm' }));
    await waitFor(() => expect(useWorkflowStore.getState().activeDefinition?.name).toBe('Alpha Copy'));
    expect(persist).toHaveBeenCalledWith(expect.objectContaining({ name: 'Alpha Copy' }));
    expect(useWorkflowStore.getState().definitions.map((item) => item.name)).toEqual(['Alpha', 'Alpha Copy']);
    expect(useWorkflowStore.getState().isDirty).toBe(false);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('loads a saved definition from the library drawer', async () => {
    const get = vi.fn().mockResolvedValue(null);
    bridge().workflowGet = get;
    useWorkflowStore.setState({
      definitions: [definition('a', 'Alpha')],
      activeDefinition: definition('b', 'Beta'),
      isDirty: true,
    });
    bridge().workflowList = vi.fn().mockResolvedValue([definition('a', 'Alpha')]);
    renderPage('Workflows');
    fireEvent.click(screen.getByRole('button', { name: 'workflows.openLibrary' }));
    fireEvent.click(await screen.findByText('Alpha'));
    await waitFor(() => expect(get).toHaveBeenCalledWith('a'));
    expect(useWorkflowStore.getState().activeDefinition?.id).toBe('a');
    expect(useWorkflowStore.getState().isDirty).toBe(false);
  });

  it('duplicates the active definition', async () => {
    const duplicate = vi.fn().mockResolvedValue(definition('copy', 'Alpha Copy'));
    bridge().workflowDuplicate = duplicate;
    useWorkflowStore.setState({ activeDefinition: definition('a', 'Alpha'), definitions: [definition('a', 'Alpha')] });
    bridge().workflowList = vi.fn().mockResolvedValue([definition('a', 'Alpha')]);
    renderPage('Workflows');
    fireEvent.click(screen.getByRole('button', { name: 'workflows.duplicate' }));
    await waitFor(() => expect(useWorkflowStore.getState().activeDefinition?.id).toBe('copy'));
    expect(duplicate).toHaveBeenCalledWith({ id: 'a' });
    expect(useWorkflowStore.getState().definitions.map((item) => item.name)).toEqual(['Alpha', 'Alpha Copy']);
    expect(useWorkflowStore.getState().isDirty).toBe(false);
    expect(hasToast('workflows.duplicateSuccess')).toBe(true);
  });

  it('imports a definition from the bridge', async () => {
    const importDefinition = vi.fn().mockResolvedValue(definition('imported', 'Imported'));
    bridge().workflowImport = importDefinition;
    renderPage('Workflows');
    fireEvent.click(screen.getByRole('button', { name: 'workflows.import' }));
    await waitFor(() => expect(useWorkflowStore.getState().activeDefinition?.id).toBe('imported'));
    expect(importDefinition).toHaveBeenCalled();
    expect(useWorkflowStore.getState().isDirty).toBe(false);
  });

  it('exports the active definition', async () => {
    const exportDefinition = vi.fn().mockResolvedValue('/tmp/alpha.json');
    bridge().workflowExport = exportDefinition;
    useWorkflowStore.setState({ activeDefinition: definition('a', 'Alpha') });
    renderPage('Workflows');
    fireEvent.click(screen.getByRole('button', { name: 'workflows.export' }));
    await waitFor(() => expect(exportDefinition).toHaveBeenCalledWith('a'));
    expect(hasToast('workflows.exportSuccess')).toBe(true);
  });

  it('shows an error toast when an export bridge call fails', async () => {
    bridge().workflowExport = vi.fn().mockRejectedValue(new Error('failed'));
    useWorkflowStore.setState({ activeDefinition: definition('a', 'Alpha') });
    renderPage('Workflows');
    fireEvent.click(screen.getByRole('button', { name: 'workflows.export' }));
    await waitFor(() => expect(hasToast('workflows.exportFailed')).toBe(true));
  });

  it('starts a run from the toolbar and records it in the run panel', async () => {
    const start = vi.fn().mockResolvedValue('run-page');
    bridge().workflowStart = start;
    useWorkflowStore.setState({ activeDefinition: runnableDefinition() });
    renderPage('Workflows');

    fireEvent.click(screen.getByRole('button', { name: 'workflows.run' }));
    await waitFor(() => expect(start).toHaveBeenCalledWith(expect.objectContaining({ definition: expect.any(Object) })));
    await waitFor(() => expect(useWorkflowStore.getState().runs['run-page']?.status).toBe(WORKFLOW_RUN_STATUS.QUEUED));
    expect(hasToast('workflows.runQueued')).toBe(true);
  });

  it('cancels and reruns from the run console', async () => {
    const start = vi.fn().mockResolvedValue('run-page');
    const cancel = vi.fn().mockResolvedValue(true);
    bridge().workflowStart = start;
    bridge().workflowCancel = cancel;
    useWorkflowStore.setState({ activeDefinition: runnableDefinition() });
    renderPage('Workflows');

    fireEvent.click(screen.getByRole('button', { name: 'workflows.run' }));
    await waitFor(() => expect(useWorkflowStore.getState().runs['run-page']?.status).toBe(WORKFLOW_RUN_STATUS.QUEUED));
    fireEvent.click(screen.getAllByRole('button', { name: 'workflows.cancelRun' })[0]);
    await waitFor(() => expect(cancel).toHaveBeenCalledWith('run-page'));
    fireEvent.click(screen.getByRole('button', { name: 'workflows.rerun' }));
    await waitFor(() => expect(start).toHaveBeenCalledTimes(2));
  });

  it('cancels the run that is actually running when another run reported last', async () => {
    const cancel = vi.fn().mockResolvedValue(true);
    bridge().workflowCancel = cancel;
    useWorkflowStore.setState({
      activeDefinition: runnableDefinition(),
      runs: {
        'run-active': {
          runId: 'run-active',
          workflowId: 'a',
          workflowName: 'Alpha',
          status: WORKFLOW_RUN_STATUS.RUNNING,
          progress: 40,
          startedAt: 1,
          updatedAt: 5,
          nodeStatuses: {},
          events: [],
        },
        'run-finished': {
          runId: 'run-finished',
          workflowId: 'a',
          workflowName: 'Alpha',
          status: WORKFLOW_RUN_STATUS.SUCCEEDED,
          progress: 100,
          startedAt: 2,
          updatedAt: 9,
          nodeStatuses: {},
          events: [],
        },
      },
    });
    renderPage('Workflows');

    fireEvent.click(screen.getAllByRole('button', { name: 'workflows.cancelRun' })[0]);

    await waitFor(() => expect(cancel).toHaveBeenCalledWith('run-active'));
    expect(cancel).not.toHaveBeenCalledWith('run-finished');
  });

  it('blocks a second run while one is already running', async () => {
    const start = vi.fn().mockResolvedValue('run-page');
    bridge().workflowStart = start;
    useWorkflowStore.setState({
      activeDefinition: runnableDefinition(),
      runs: {
        'run-active': {
          runId: 'run-active',
          workflowId: 'a',
          workflowName: 'Alpha',
          status: WORKFLOW_RUN_STATUS.RUNNING,
          progress: 10,
          startedAt: 1,
          updatedAt: 2,
          nodeStatuses: {},
          events: [],
        },
      },
    });
    renderPage('Workflows');
    await waitFor(() => expect(useWorkflowStore.getState().isInitialized).toBe(true));

    expect(screen.getByTestId('workflow-run')).toBeDisabled();
  });

  it('probes the runtime input from the run console', async () => {
    const info: MediaInfo = {
      file: '/override.mov',
      format: 'mov',
      size: 100,
      duration: 5,
      bitrate: '100k',
      streams: [{ index: 0, type: 'video', codec: 'h264' }],
    };
    getMediaInfoMock.mockResolvedValue(info);
    useWorkflowStore.setState({
      activeDefinition: runnableDefinition(),
      runtimeInputPath: '/override.mov',
    });
    renderPage('Workflows');

    fireEvent.click(screen.getByRole('button', { name: 'workflows.probeInput' }));
    await waitFor(() => expect(getMediaInfoMock).toHaveBeenCalledWith('/override.mov', 'FFMPEG'));
    expect(useWorkflowStore.getState().detectedMediaKind).toBe('video');
  });

  it('shows run history events without the status detail section', async () => {
    const definition = runnableDefinition();
    const nodeId = definition.id;
    useWorkflowStore.setState({
      activeDefinition: definition,
      selectedRunId: 'run-history',
      runs: {
        'run-history': {
          runId: 'run-history',
          workflowId: definition.id,
          workflowName: 'Alpha',
          startedAt: 1,
          updatedAt: 2,
          status: WORKFLOW_RUN_STATUS.FAILED,
          progress: 75,
          runtimeInputPath: '/in.mp4',
          outputPath: '/out.mp4',
          error: 'boom',
          nodeStatuses: { [nodeId]: WORKFLOW_RUN_STATUS.FAILED },
          events: [
            {
              timestamp: 2,
              status: WORKFLOW_RUN_STATUS.FAILED,
              message: 'step failed',
              nodeId,
            },
          ],
        },
      },
    });
    renderPage('Workflows');
    await waitFor(() => expect(useWorkflowStore.getState().isInitialized).toBe(true));

    expect(screen.getByText('workflows.runEvents')).toBeInTheDocument();
    expect(screen.getByText('/out.mp4')).toBeInTheDocument();
    expect(screen.queryByText('boom')).toBeNull();
    expect(screen.getByText('step failed')).toBeInTheDocument();
    expect(screen.queryByTestId('workflow-run-progress')).toBeNull();
  });

  it('filters palette operations by the selected media kind', async () => {
    const definition = runnableDefinition();
    const input = definition.graph.nodes.find((node) => node.kind === WORKFLOW_KIND.INPUT);
    if (input?.data.kind === WORKFLOW_KIND.INPUT) input.data.mediaKind = 'audio';
    useWorkflowStore.setState({ activeDefinition: definition });
    renderPage('Workflows');
    await waitFor(() => expect(useWorkflowStore.getState().isInitialized).toBe(true));

    expect(screen.getByRole('button', { name: 'workflows.node.input' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'workflows.node.compressImage' })).not.toBeInTheDocument();
    expect(screen.getByText('workflows.paletteFilteredHint')).toBeInTheDocument();
  });

  it('shows all palette nodes again after deleting the input node', async () => {
    useWorkflowStore.setState({ activeDefinition: runnableDefinition(), detectedMediaKind: 'audio', selectedNodeId: null });
    renderPage('Workflows');
    await waitFor(() => expect(useWorkflowStore.getState().isInitialized).toBe(true));

    expect(screen.queryByTestId('workflow-palette-compressImage')).not.toBeInTheDocument();
    expect(screen.getByTestId('workflow-palette-filtered-hint')).toBeInTheDocument();

    act(() => useWorkflowStore.setState({ selectedNodeId: 'n1' }));
    fireEvent.click(screen.getByTestId('workflow-delete-node'));

    expect(useWorkflowStore.getState().detectedMediaKind).toBeNull();
    expect(screen.getByTestId('workflow-palette-compressImage')).toBeInTheDocument();
    expect(screen.getByTestId('workflow-palette-extractAudio')).toBeInTheDocument();
    expect(screen.queryByTestId('workflow-palette-filtered-hint')).not.toBeInTheDocument();
  });

  it('shows all palette nodes again after clearing the canvas with the New button', async () => {
    useWorkflowStore.setState({
      activeDefinition: runnableDefinition(),
      detectedMediaKind: 'audio',
      runtimeInputPath: '/clip.mp3',
      isDirty: true,
    });
    renderPage('Workflows');
    await waitFor(() => expect(useWorkflowStore.getState().isInitialized).toBe(true));

    expect(screen.queryByTestId('workflow-palette-compressImage')).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId('workflow-new'));
    fireEvent.click(within(await screen.findByTestId('confirm-dialog')).getByTestId('confirm-confirm'));

    expect(useWorkflowStore.getState().detectedMediaKind).toBeNull();
    expect(useWorkflowStore.getState().runtimeInputPath).toBeNull();
    expect(screen.getByTestId('workflow-palette-compressImage')).toBeInTheDocument();
    expect(screen.getByTestId('workflow-palette-extractAudio')).toBeInTheDocument();
    expect(screen.queryByTestId('workflow-palette-filtered-hint')).not.toBeInTheDocument();
  });

  it('deletes a definition from the library', async () => {
    const remove = vi.fn().mockResolvedValue(true);
    bridge().workflowDelete = remove;
    useWorkflowStore.setState({ activeDefinition: definition('a', 'Alpha'), definitions: [definition('a', 'Alpha')] });
    bridge().workflowList = vi.fn().mockResolvedValue([definition('a', 'Alpha')]);
    renderPage('Workflows');
    fireEvent.click(screen.getByRole('button', { name: 'workflows.delete' }));
    await waitFor(() => expect(remove).toHaveBeenCalledWith('a'));
    expect(useWorkflowStore.getState().definitions).toHaveLength(0);
    expect(useWorkflowStore.getState().activeDefinition?.id).not.toBe('a');
    expect(useWorkflowStore.getState().isDirty).toBe(true);
  });

  it('exposes translated canvas controls and supports keyboard activation', async () => {
    const user = userEvent.setup();
    renderPage('Workflows');
    await waitFor(() => expect(useWorkflowStore.getState().activeDefinition).not.toBeNull());

    const canvas = screen.getByTestId('workflow-canvas');
    const controls = within(canvas).getByTestId('rf__controls');
    expect(controls).toHaveAttribute('aria-label', 'workflows.canvasControlsLabel');

    const zoomIn = within(controls).getByRole('button', { name: 'workflows.canvasZoomIn' });
    const zoomOut = within(controls).getByRole('button', { name: 'workflows.canvasZoomOut' });
    const fitView = within(controls).getByRole('button', { name: 'workflows.canvasFitView' });

    zoomIn.focus();
    expect(zoomIn).toHaveFocus();
    await user.keyboard('{Enter}');
    await user.tab();
    expect(zoomOut).toHaveFocus();
    await user.tab();
    expect(fitView).toHaveFocus();

    const miniMapLabel = 'workflows.canvasMiniMapLabel';
    const miniMapToggle = within(canvas).getByTestId('workflow-minimap-toggle');
    expect(miniMapToggle).toHaveAttribute('aria-pressed', 'true');
    expect(within(canvas).getAllByLabelText(miniMapLabel)).toHaveLength(2);

    await user.click(miniMapToggle);
    expect(miniMapToggle).toHaveAttribute('aria-pressed', 'false');
    expect(within(canvas).getAllByLabelText(miniMapLabel)).toHaveLength(1);

    await user.click(miniMapToggle);
    expect(miniMapToggle).toHaveAttribute('aria-pressed', 'true');
    expect(within(canvas).getAllByLabelText(miniMapLabel)).toHaveLength(2);
  });

  it('keeps run status in the event log without a separate status or progress section', async () => {
    const listeners: Array<(event: WorkflowProgressEvent) => void> = [];
    vi.mocked(window.electronAPI.onWorkflowProgress).mockImplementation((callback) => {
      listeners.push(callback);
      return () => {};
    });
    useWorkflowStore.setState({ activeDefinition: runnableDefinition() });
    renderPage('Workflows');
    await waitFor(() => expect(listeners.length).toBeGreaterThan(0));

    fireEvent.click(screen.getByTestId('workflow-run'));
    await waitFor(() => expect(useWorkflowStore.getState().runs['run-page']?.status).toBe(WORKFLOW_RUN_STATUS.QUEUED));
    expect(screen.queryByTestId('workflow-run-status-live')).toBeNull();
    expect(screen.queryByTestId('workflow-run-progress')).toBeNull();

    act(() => {
      listeners[listeners.length - 1]({
        runId: 'run-page',
        workflowId: 'a',
        nodeId: '',
        status: WORKFLOW_RUN_STATUS.RUNNING,
        progress: 50,
        message: 'halfway',
      });
    });
    const event = await screen.findByTestId('workflow-event-0');
    expect(event).toHaveTextContent('workflows.status.running');
    expect(event).toHaveTextContent('halfway');
  });

  it('disables an unavailable BMF backend during validation', async () => {
    bridge().getBmfStatus = vi.fn().mockResolvedValue({ available: false, missing: ['bmf_ffmpeg'] });
    useWorkflowStore.setState({ activeDefinition: bmfDefinition() });
    renderPage('Workflows');
    await waitFor(() => expect(useWorkflowStore.getState().backendStatus.BMF).toBe(false));

    fireEvent.click(screen.getByTestId('workflow-run'));
    await waitFor(() => expect(screen.getByTestId('workflow-issue-backend_unavailable')).toBeInTheDocument());
    expect(bridge().workflowStart).not.toHaveBeenCalled();
  });

  it('browses for an input file and fills in the media kind of that file', async () => {
    vi.mocked(window.electronAPI.selectFile).mockResolvedValue('/movies/clip.mkv');
    renderPage('Workflows');
    await waitFor(() => expect(useWorkflowStore.getState().activeDefinition).not.toBeNull());

    fireEvent.click(screen.getByTestId('workflow-palette-input'));
    await waitFor(() => expect(useWorkflowStore.getState().selectedNodeId).not.toBeNull());

    fireEvent.click(screen.getByTestId('workflow-browse-input'));
    await waitFor(() => {
      const input = useWorkflowStore.getState().activeDefinition?.graph.nodes.find((node) => node.kind === WORKFLOW_KIND.INPUT);
      expect(input?.data).toMatchObject({ kind: 'input', path: '/movies/clip.mkv', mediaKind: 'video' });
    });
  });

  it('collapses the library into icon-only entries with tooltips', async () => {
    useWorkflowStore.setState({ activeDefinition: libraryDefinition() });
    renderPage('Workflows');
    await waitFor(() => expect(useWorkflowStore.getState().activeDefinition).not.toBeNull());

    const toggle = screen.getByTestId('workflow-library-toggle');
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(toggle).toHaveAttribute('aria-label', 'workflows.collapseLibrary');
    expect(screen.getByText('workflows.libraryPanelTitle')).toBeInTheDocument();
    expect(screen.getByText('workflows.paletteTitle')).toBeInTheDocument();
    expect(screen.getByText('workflows.paletteHint')).toBeInTheDocument();

    fireEvent.click(toggle);

    expect(screen.getByTestId('workflow-library-toggle')).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByTestId('workflow-library-toggle')).toHaveAttribute('aria-label', 'workflows.expandLibrary');
    expect(screen.queryByText('workflows.libraryPanelTitle')).not.toBeInTheDocument();
    expect(screen.queryByText('workflows.paletteHint')).not.toBeInTheDocument();

    // The rail drops the panel title and the "Nodes" section header, and the
    // node labels survive as accessible names.
    expect(screen.queryByText('workflows.paletteTitle')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'workflows.node.input' })).toBeInTheDocument();
    expect(screen.getByTestId('workflow-palette-hint')).toHaveAttribute('aria-label', 'workflows.paletteHint');
  });

  it('adds a node from the collapsed palette and expands the library again', async () => {
    useWorkflowStore.setState({ activeDefinition: libraryDefinition() });
    renderPage('Workflows');
    await waitFor(() => expect(useWorkflowStore.getState().activeDefinition).not.toBeNull());

    fireEvent.click(screen.getByTestId('workflow-library-toggle'));
    fireEvent.click(screen.getByRole('button', { name: 'workflows.node.input' }));
    await waitFor(() => expect(useWorkflowStore.getState().activeDefinition?.graph.nodes).toHaveLength(2));

    fireEvent.click(screen.getByTestId('workflow-library-toggle'));
    expect(screen.getByTestId('workflow-library-toggle')).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('workflows.paletteTitle')).toBeInTheDocument();
  });

  it('switches the node library between the vertical and horizontal layouts', async () => {
    useWorkflowStore.setState({ activeDefinition: libraryDefinition() });
    renderPage('Workflows');
    await waitFor(() => expect(useWorkflowStore.getState().activeDefinition).not.toBeNull());

    const library = screen.getByRole('complementary', { name: 'workflows.libraryPanelLabel' });
    expect(library).toHaveAttribute('data-layout', 'vertical');

    const layoutButton = screen.getByTestId('workflow-library-layout');
    expect(layoutButton).toHaveAttribute('aria-label', 'workflows.switchToHorizontalLayout');

    fireEvent.click(layoutButton);

    const horizontalLibrary = screen.getByRole('complementary', { name: 'workflows.libraryPanelLabel' });
    expect(horizontalLibrary).toHaveAttribute('data-layout', 'horizontal');
    expect(screen.getByTestId('workflow-library-layout')).toHaveAttribute('aria-label', 'workflows.switchToVerticalLayout');
    // The horizontal library keeps the node entries reachable.
    expect(screen.getByRole('button', { name: 'workflows.node.input' })).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('workflow-library-layout'));
    expect(screen.getByRole('complementary', { name: 'workflows.libraryPanelLabel' })).toHaveAttribute('data-layout', 'vertical');
  });

  it('condenses the horizontal library into icon-only entries', async () => {
    useWorkflowStore.setState({ activeDefinition: libraryDefinition() });
    renderPage('Workflows');
    await waitFor(() => expect(useWorkflowStore.getState().activeDefinition).not.toBeNull());

    fireEvent.click(screen.getByTestId('workflow-library-layout'));
    fireEvent.click(screen.getByTestId('workflow-library-toggle'));

    expect(screen.getByTestId('workflow-library-toggle')).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByTestId('workflow-library-toggle')).toHaveAttribute('aria-label', 'workflows.expandLibrary');
    expect(screen.getByRole('button', { name: 'workflows.node.input' })).toBeInTheDocument();
    expect(screen.getByTestId('workflow-palette-hint')).toHaveAttribute('aria-label', 'workflows.paletteHint');

    // The vertical layout keeps its own condensed state, so switching back
    // returns the library to the expanded column.
    fireEvent.click(screen.getByTestId('workflow-library-layout'));
    expect(screen.getByTestId('workflow-library-toggle')).toHaveAttribute('aria-expanded', 'true');
  });

  it('keeps the keyboard focus on the layout switch after a layout change', async () => {
    useWorkflowStore.setState({ activeDefinition: libraryDefinition() });
    renderPage('Workflows');
    await waitFor(() => expect(useWorkflowStore.getState().activeDefinition).not.toBeNull());

    screen.getByTestId('workflow-library-layout').focus();
    fireEvent.click(screen.getByTestId('workflow-library-layout'));

    await waitFor(() => expect(screen.getByTestId('workflow-library-layout')).toHaveFocus());
  });
});
