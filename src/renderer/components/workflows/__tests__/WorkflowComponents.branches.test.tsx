import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { ThemeProvider } from '@mui/material/styles';
import type { ComponentProps } from 'react';
import { WORKFLOW_BACKENDS, createWorkflowDefinition, createWorkflowEdge, createWorkflowNode } from '../../../../shared/workflows/defaults';
import { WORKFLOW_KIND, WORKFLOW_RUN_STATUS } from '../../../../shared/workflows/types';
import type { WorkflowBackend, WorkflowDefinition } from '../../../../shared/workflows/types';
import { createAppTheme } from '../../../../shared/theme/theme';
import { useWorkflowStore } from '../../../stores/workflowStore';
import WorkflowCanvas from '../WorkflowCanvas';
import WorkflowDetailPanel from '../WorkflowDetailPanel';
import WorkflowInspector from '../WorkflowInspector';
import WorkflowLibraryDrawer from '../WorkflowLibraryDrawer';
import WorkflowNodeLibrary from '../WorkflowNodeLibrary';
import WorkflowNodePalette from '../WorkflowNodePalette';
import WorkflowOperationFields from '../WorkflowOperationFields';
import WorkflowRunPanel from '../WorkflowRunPanel';
import WorkflowStageList from '../WorkflowStageList';
import WorkflowToolbar from '../WorkflowToolbar';
import StageNode from '../nodes/StageNode';

const flow = vi.hoisted(() => ({ props: {} as Record<string, unknown> }));

vi.mock('@xyflow/react', async () => {
  const React = await import('react');
  const passthrough = ({ children }: { children?: React.ReactNode }) => React.createElement('div', null, children);
  return {
    ReactFlow: (props: Record<string, unknown>) => {
      flow.props = props;
      return React.createElement('div', { 'data-testid': 'react-flow' });
    },
    Background: passthrough,
    Controls: passthrough,
    MiniMap: passthrough,
    useReactFlow: () => ({ screenToFlowPosition: (point: { x: number; y: number }) => ({ x: point.x + 10, y: point.y + 20 }) }),
    Handle: () => React.createElement('div'),
    Position: { Left: 'left', Right: 'right' },
  };
});

interface CanvasProps {
  onNodesChange?: (changes: Array<Record<string, unknown>>) => void;
  onEdgesChange?: (changes: Array<Record<string, unknown>>) => void;
  onConnect?: (connection: Record<string, unknown>) => void;
  onDragOver?: (event: Record<string, unknown>) => void;
  onDrop?: (event: Record<string, unknown>) => void;
  onNodeClick?: (event: unknown, node: { id: string }) => void;
  onPaneClick?: () => void;
  onNodeDragStart?: () => void;
  onNodeDragStop?: () => void;
  nodes?: Array<{ id: string; position: { x: number; y: number } }>;
  ariaLabelConfig?: Record<string, unknown>;
  deleteKeyCode?: unknown;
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

function graphDefinition(): WorkflowDefinition {
  return createWorkflowDefinition('auto-1', 'Pipeline', 1, {
    graph: {
      nodes: [
        createWorkflowNode(
          'input-1',
          WORKFLOW_KIND.INPUT,
          { x: 0, y: 0 },
          {
            data: { kind: WORKFLOW_KIND.INPUT, path: '/in.mp4', mediaKind: 'video' },
          },
        ),
        createWorkflowNode(
          'stage-1',
          WORKFLOW_KIND.STAGE,
          { x: 1, y: 0 },
          {
            data: { kind: WORKFLOW_KIND.STAGE, name: 'Stage A' },
          },
        ),
        createWorkflowNode(
          'op-1',
          WORKFLOW_KIND.TRANSCODE,
          { x: 2, y: 0 },
          {
            data: { kind: WORKFLOW_KIND.TRANSCODE, backend: 'FFMPEG', options: {} },
          },
        ),
        createWorkflowNode(
          'output-1',
          WORKFLOW_KIND.OUTPUT,
          { x: 3, y: 0 },
          {
            data: { kind: WORKFLOW_KIND.OUTPUT, path: '/out.mp4' },
          },
        ),
      ],
      edges: [createWorkflowEdge('input-1', 'op-1', 'edge-1')],
    },
  });
}

function resetStore(definition: WorkflowDefinition | null = graphDefinition()): void {
  useWorkflowStore.setState({
    definitions: definition ? [definition] : [],
    activeDefinition: definition,
    selectedNodeId: null,
    validationIssues: [],
    isDirty: false,
    isInitialized: true,
    runs: {},
    runtimeInputPath: null,
    detectedMediaKind: null,
    selectedRunId: null,
    backendStatus: backendStatus(),
  });
}

async function chooseSelect(testId: string, optionName?: string, optionIndex = 0): Promise<void> {
  fireEvent.mouseDown(within(screen.getByTestId(testId)).getByRole('combobox'));
  const options = await screen.findAllByRole('option');
  fireEvent.click(
    optionName ? (options.find((option) => option.textContent === optionName) ?? options[optionIndex]) : options[optionIndex],
  );
}

function inputFor(testId: string): HTMLElement {
  return within(screen.getByTestId(testId)).getByRole('textbox');
}

describe('workflow component branches', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetStore();
  });

  it('forces the canvas color mode to follow the app theme', () => {
    // React Flow paints its chrome with `light-dark()`, which resolves against
    // the OS preference unless the flow container is told which mode to use.
    render(
      <ThemeProvider theme={createAppTheme('dark', 'ltr')}>
        <WorkflowCanvas />
      </ThemeProvider>,
    );
    expect((flow.props as { forceColorMode?: string }).forceColorMode).toBe('dark');
  });

  it('commits canvas node, edge, connect, drop, click, and accessibility callbacks', () => {
    render(<WorkflowCanvas />);
    const props = flow.props as CanvasProps;
    expect(props.deleteKeyCode).toBe('Delete');

    act(() => {
      props.onNodesChange?.([
        { id: 'stage-1', type: 'position', position: { x: 9, y: 8 } },
        { id: 'stage-1', type: 'select', selected: true },
        { id: 'stage-1', type: 'select', selected: false },
        { id: 'op-1', type: 'remove' },
      ]);
      props.onEdgesChange?.([{ id: 'edge-1', type: 'remove' }]);
      props.onConnect?.({ source: undefined, target: 'output-1' });
      props.onConnect?.({ source: 'input-1', target: 'output-1', sourceHandle: 'out', targetHandle: 'in' });
      props.onNodeClick?.(null, { id: 'input-1' });
      props.onPaneClick?.();
    });

    const state = useWorkflowStore.getState();
    expect(state.activeDefinition?.graph.nodes.find((node) => node.id === 'stage-1')?.position).toEqual({ x: 9, y: 8 });
    expect(state.selectedNodeId).toBeNull();
    expect(state.activeDefinition?.graph.nodes.some((node) => node.id === 'op-1')).toBe(false);
    expect(state.activeDefinition?.graph.edges.some((edge) => edge.id === 'edge-1')).toBe(false);
    expect(state.activeDefinition?.graph.edges).toHaveLength(1);

    const preventDefault = vi.fn();
    const dropEffect = { value: 'none' };
    act(() => {
      props.onDragOver?.({
        preventDefault,
        dataTransfer: {
          get dropEffect() {
            return dropEffect.value;
          },
          set dropEffect(value: string) {
            dropEffect.value = value;
          },
        },
      });
      props.onDrop?.({
        preventDefault,
        clientX: 4,
        clientY: 6,
        dataTransfer: { getData: () => '' },
      });
      props.onDrop?.({
        preventDefault,
        clientX: 4,
        clientY: 6,
        dataTransfer: { getData: () => WORKFLOW_KIND.CUT },
      });
    });

    expect(preventDefault).toHaveBeenCalledTimes(3);
    expect(dropEffect.value).toBe('move');
    expect(useWorkflowStore.getState().activeDefinition?.graph.nodes.at(-1)?.position).toEqual({ x: 14, y: 26 });

    act(() => {
      props.onDrop?.({
        preventDefault,
        clientX: 4,
        clientY: 6,
        dataTransfer: {
          getData: (mime: string) => (mime === 'application/x-encodex-workflow-stage' ? 'stage-1' : ''),
        },
      });
    });

    expect(useWorkflowStore.getState().activeDefinition?.graph.nodes.find((node) => node.id === 'stage-1')?.position).toEqual({
      x: 14,
      y: 26,
    });
    expect(useWorkflowStore.getState().selectedNodeId).toBe('stage-1');
    expect(
      (props.ariaLabelConfig?.['node.a11yDescription.ariaLiveMessage'] as (value: unknown) => unknown)({
        direction: 'up',
        x: 1,
        y: 2,
      }),
    ).toBe('workflows.canvasNodeMove');
  });

  it('edits inspector fields for input, stage, output, and operation nodes', async () => {
    render(<WorkflowInspector />);

    act(() => useWorkflowStore.setState({ selectedNodeId: 'input-1' }));
    fireEvent.change(inputFor('workflow-node-label'), { target: { value: 'Source' } });
    fireEvent.change(inputFor('workflow-input-path'), { target: { value: '/new.mp4' } });
    await chooseSelect('workflow-media-kind', 'workflows.mediaKind.audio');

    act(() => useWorkflowStore.setState({ selectedNodeId: 'stage-1' }));
    fireEvent.change(inputFor('workflow-stage-name'), { target: { value: 'Stage B' } });

    act(() => useWorkflowStore.setState({ selectedNodeId: 'output-1' }));
    fireEvent.change(inputFor('workflow-output-path'), { target: { value: '/final.m4a' } });
    fireEvent.change(inputFor('workflow-output-extension'), { target: { value: 'm4a' } });

    const nodes = useWorkflowStore.getState().activeDefinition?.graph.nodes ?? [];
    expect(nodes[0]).toMatchObject({ label: 'Source', data: { kind: 'input', path: '/new.mp4', mediaKind: 'audio' } });
    expect(nodes[1].data).toEqual({ kind: 'stage', name: 'Stage B' });
    expect(nodes[3].data).toEqual({ kind: 'output', path: '/final.m4a', extension: 'm4a' });
    expect(nodes.some((node) => node.id === 'op-1')).toBe(true);
  });

  it('deletes the selected node from the inspector', () => {
    render(<WorkflowInspector />);
    act(() => useWorkflowStore.setState({ selectedNodeId: 'op-1' }));
    fireEvent.click(screen.getByTestId('workflow-delete-node'));

    expect(useWorkflowStore.getState().activeDefinition?.graph.nodes.some((node) => node.id === 'op-1')).toBe(false);
    expect(useWorkflowStore.getState().selectedNodeId).toBeNull();
  });

  it('inserts a palette node downstream of the selected node', () => {
    render(<WorkflowNodePalette />);
    act(() => useWorkflowStore.setState({ selectedNodeId: 'input-1' }));
    fireEvent.click(screen.getByTestId('workflow-palette-transcode'));

    const state = useWorkflowStore.getState();
    const created = state.activeDefinition?.graph.nodes.at(-1);
    expect(created?.kind).toBe('transcode');
    const edges = state.activeDefinition?.graph.edges ?? [];
    expect(edges.some((edge) => edge.source === 'input-1' && edge.target === created?.id)).toBe(true);
    expect(edges.some((edge) => edge.source === created?.id && edge.target === 'op-1')).toBe(true);
    expect(edges.some((edge) => edge.source === 'input-1' && edge.target === 'op-1')).toBe(false);
  });

  it('does not expose the stage kind in the palette', () => {
    render(<WorkflowNodePalette />);

    expect(screen.queryByTestId('workflow-palette-stage')).toBeNull();
    expect(screen.getByTestId('workflow-palette-input')).toBeTruthy();
  });

  it('assigns the selected stage to a palette node', () => {
    render(<WorkflowNodePalette />);
    act(() => useWorkflowStore.setState({ selectedNodeId: 'stage-1' }));
    fireEvent.click(screen.getByTestId('workflow-palette-transcode'));

    const state = useWorkflowStore.getState();
    const created = state.activeDefinition?.graph.nodes.at(-1);
    expect(created?.stageId).toBe('stage-1');
    expect(state.activeDefinition?.graph.edges.some((edge) => edge.source === 'stage-1' && edge.target === created?.id)).toBe(true);
  });

  it('rewires the incoming edges when a node is inserted before the selected output node', () => {
    const definition = graphDefinition();
    definition.graph.edges = [createWorkflowEdge('input-1', 'op-1', 'edge-1'), createWorkflowEdge('op-1', 'output-1', 'edge-2')];
    resetStore(definition);
    render(<WorkflowNodePalette />);
    act(() => useWorkflowStore.setState({ selectedNodeId: 'output-1' }));
    fireEvent.click(screen.getByTestId('workflow-palette-transcode'));

    const state = useWorkflowStore.getState();
    const created = state.activeDefinition?.graph.nodes.at(-1);
    const edges = state.activeDefinition?.graph.edges ?? [];
    expect(created?.kind).toBe('transcode');
    // The old edge into the output node is replaced by an edge into the new node.
    expect(edges.some((edge) => edge.source === 'op-1' && edge.target === created?.id)).toBe(true);
    // The new node then feeds the output node it was inserted in front of.
    expect(edges.some((edge) => edge.source === created?.id && edge.target === 'output-1')).toBe(true);
    expect(edges.some((edge) => edge.source === 'op-1' && edge.target === 'output-1')).toBe(false);
  });

  it('holds the canvas in place during a drag and resyncs once the drag ends', () => {
    render(<WorkflowCanvas />);
    const props = flow.props as CanvasProps;

    act(() => {
      props.onNodeDragStart?.();
      // The store moves underneath the canvas while the drag is in flight.
      useWorkflowStore.getState().updateNode('stage-1', { position: { x: 42, y: 43 } });
    });

    // A drag in progress keeps the local copy, so the canvas does not jump.
    const duringDrag = (flow.props as CanvasProps).nodes?.find((node) => node.id === 'stage-1');
    expect(duringDrag?.position).toEqual({ x: 1, y: 0 });

    act(() => {
      (flow.props as CanvasProps).onNodeDragStop?.();
    });

    const afterDrag = (flow.props as CanvasProps).nodes?.find((node) => node.id === 'stage-1');
    expect(afterDrag?.position).toEqual({ x: 42, y: 43 });
  });

  it('edits operation fields and backend selection', async () => {
    const definition = graphDefinition();
    const operation = definition.graph.nodes.find((node) => node.id === 'op-1')!;
    render(<WorkflowOperationFields node={operation} defaultBackend="FFMPEG" />);

    await chooseSelect('workflow-backend', 'BMF');
    expect(useWorkflowStore.getState().activeDefinition?.graph.nodes.find((node) => node.id === 'op-1')?.data).toMatchObject({
      backend: 'BMF',
    });
    const currentData = () => useWorkflowStore.getState().activeDefinition?.graph.nodes.find((node) => node.id === 'op-1')?.data;

    fireEvent.change(screen.getByLabelText('workflows.fields.videoCodec'), { target: { value: 'h264' } });
    expect(currentData()).toMatchObject({ options: { videoCodec: 'h264' } });
    fireEvent.change(screen.getByLabelText('workflows.fields.audioCodec'), { target: { value: 'aac' } });
    expect(currentData()).toMatchObject({ options: { audioCodec: 'aac' } });
    fireEvent.change(screen.getByLabelText('workflows.fields.startTime'), { target: { value: '1' } });
    expect(currentData()).toMatchObject({ options: { startTime: '1' } });
    fireEvent.change(screen.getByLabelText('workflows.fields.endTime'), { target: { value: '2' } });
    expect(currentData()).toMatchObject({ options: { endTime: '2' } });
    fireEvent.click(screen.getByRole('switch'));
    expect(currentData()).toMatchObject({ options: { copy: true } });
  });

  it('runs library actions and drag-to-add from the palette', async () => {
    const api = window.electronAPI as unknown as Record<string, unknown>;
    (api.workflowDuplicate as ReturnType<typeof vi.fn>).mockResolvedValue(null);
    (api.workflowDelete as ReturnType<typeof vi.fn>).mockResolvedValue(true);
    (api.workflowExport as ReturnType<typeof vi.fn>).mockResolvedValue('/export.json');
    const onClose = vi.fn();
    render(<WorkflowLibraryDrawer open onClose={onClose} />);

    await act(async () => {
      fireEvent.click(screen.getAllByLabelText('workflows.duplicate')[0]);
      fireEvent.click(screen.getAllByLabelText('workflows.delete')[0]);
      fireEvent.click(screen.getAllByLabelText('workflows.exportDefinition')[0]);
      fireEvent.click(screen.getByText('workflows.new'));
      fireEvent.click(screen.getByText('workflows.save'));
      fireEvent.click(screen.getByText('workflows.import'));
      fireEvent.click(screen.getByText('workflows.export'));
    });

    expect(onClose).toHaveBeenCalled();
    expect(api.workflowSave).toHaveBeenCalled();
    expect(api.workflowImport).toHaveBeenCalled();
    expect(api.workflowExport).toHaveBeenCalled();
    expect(api.workflowDuplicate).toHaveBeenCalled();
    expect(api.workflowDelete).toHaveBeenCalled();

    render(<WorkflowNodePalette />);
    const setData = vi.fn();
    fireEvent.dragStart(screen.getByTestId('workflow-palette-transcode'), {
      dataTransfer: { setData, effectAllowed: 'none' },
    });
    expect(setData).toHaveBeenCalledWith('application/x-encodex-workflow-node', 'transcode');
  });

  it('selects, cancels, and edits runtime input in the run panel', async () => {
    const definition = graphDefinition();
    const running = {
      runId: 'run-1',
      status: WORKFLOW_RUN_STATUS.RUNNING,
      progress: 20,
      workflowId: 'auto-1',
      workflowName: 'Pipeline',
      startedAt: 1,
      updatedAt: 2,
      nodeStatuses: {},
      stageStatuses: { 'stage-1': WORKFLOW_RUN_STATUS.RUNNING, 'ghost-stage': WORKFLOW_RUN_STATUS.QUEUED },
      events: [],
    };
    useWorkflowStore.setState({
      activeDefinition: definition,
      runs: {
        'run-1': running,
        'run-2': { ...running, runId: 'run-2', startedAt: 0, updatedAt: 1 },
      },
      selectedRunId: 'run-1',
    });
    const onCancel = vi.fn();
    render(<WorkflowRunPanel onCancel={onCancel} onRerun={vi.fn()} onProbeInput={vi.fn()} onSelectRuntimeInput={vi.fn()} />);

    await chooseSelect('workflow-run-history', undefined, 1);
    fireEvent.click(screen.getByTestId('workflow-cancel-run-panel'));
    fireEvent.change(inputFor('workflow-runtime-input'), { target: { value: '/runtime.mp4' } });

    expect(onCancel).toHaveBeenCalledWith(expect.any(String));
    expect(useWorkflowStore.getState().runtimeInputPath).toBe('/runtime.mp4');
    expect(screen.getByTestId('workflow-stage-ghost-stage')).toBeTruthy();
  });

  it('switches the merged detail dock between inspector and console', () => {
    render(<WorkflowDetailPanel onCancel={vi.fn()} onRerun={vi.fn()} onProbeInput={vi.fn()} onSelectRuntimeInput={vi.fn()} />);

    expect(screen.getByTestId('workflow-tabpanel-console')).not.toHaveAttribute('hidden');
    expect(screen.getByTestId('workflow-tabpanel-inspector')).toHaveAttribute('hidden');

    fireEvent.click(screen.getByTestId('workflow-tab-inspector'));
    expect(screen.getByTestId('workflow-tabpanel-inspector')).not.toHaveAttribute('hidden');
    expect(screen.getByTestId('workflow-tabpanel-console')).toHaveAttribute('hidden');

    fireEvent.click(screen.getByTestId('workflow-tab-console'));
    act(() => useWorkflowStore.setState({ selectedNodeId: 'op-1' }));
    expect(screen.getByTestId('workflow-tabpanel-inspector')).not.toHaveAttribute('hidden');

    act(() =>
      useWorkflowStore.setState({
        runs: {
          'run-active': {
            runId: 'run-active',
            workflowId: 'auto-1',
            workflowName: 'Pipeline',
            status: WORKFLOW_RUN_STATUS.RUNNING,
            progress: 0,
            startedAt: 1,
            updatedAt: 2,
            nodeStatuses: {},
            stageStatuses: {},
            events: [],
          },
        },
        selectedRunId: 'run-active',
      }),
    );
    expect(screen.getByTestId('workflow-tabpanel-console')).not.toHaveAttribute('hidden');
  });

  it('adds, renames, and focuses stages', () => {
    render(<WorkflowStageList />);
    fireEvent.click(screen.getByTestId('workflow-add-stage'));
    const inputs = screen.getAllByRole('textbox');
    fireEvent.change(inputs[0], { target: { value: 'Renamed stage' } });
    fireEvent.focus(inputs[0]);

    const state = useWorkflowStore.getState();
    expect(state.activeDefinition?.graph.nodes.filter((node) => node.kind === WORKFLOW_KIND.STAGE)).toHaveLength(2);
    expect(state.activeDefinition?.graph.nodes[1].data).toEqual({ kind: 'stage', name: 'Renamed stage' });
    expect(state.selectedNodeId).toBe('stage-1');
  });

  it('starts a stage drag from its handle', () => {
    render(<WorkflowStageList />);
    const setData = vi.fn();
    fireEvent.dragStart(screen.getByTestId('workflow-stage-drag-stage-1'), {
      dataTransfer: { setData, effectAllowed: 'none' },
    });
    expect(setData).toHaveBeenCalledWith('application/x-encodex-workflow-stage', 'stage-1');
  });

  it('groups the node palette and stages in one card with a divider', () => {
    render(<WorkflowNodeLibrary />);
    const region = screen.getByLabelText('workflows.libraryPanelLabel');
    expect(within(region).getByText('workflows.paletteTitle')).toBeTruthy();
    expect(within(region).getByText('workflows.stagesTitle')).toBeTruthy();
    expect(within(region).getByRole('separator')).toBeTruthy();
  });

  it('opens settings from the toolbar', () => {
    const onSettings = vi.fn();
    render(
      <WorkflowToolbar
        issueCount={0}
        isDirty={false}
        hasDefinition
        onNew={vi.fn()}
        onOpenLibrary={vi.fn()}
        onSave={vi.fn()}
        onSaveAs={vi.fn()}
        onDuplicate={vi.fn()}
        onDelete={vi.fn()}
        onImport={vi.fn()}
        onExport={vi.fn()}
        onSelectInput={vi.fn()}
        onSettings={onSettings}
        onRun={vi.fn()}
        isRunning={false}
        onCancel={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByTestId('workflow-settings'));
    expect(onSettings).toHaveBeenCalled();
  });

  it('renders a selected stage node with issue badge', () => {
    render(
      <StageNode
        {...({
          id: 'stage-1',
          selected: true,
          data: {
            workflowNode: createWorkflowNode('stage-1', 'stage', { x: 0, y: 0 }),
            label: 'Stage A',
            status: WORKFLOW_RUN_STATUS.RUNNING,
            issueCodes: ['cycle'],
          },
        } as unknown as ComponentProps<typeof StageNode>)}
      />,
    );
    expect(screen.getByTestId('workflow-canvas-node-stage-1').textContent).toContain('Stage A');
  });

  it('renders an unselected stage node with default status and no issues', () => {
    render(
      <StageNode
        {...({
          id: 'stage-2',
          selected: false,
          data: {
            workflowNode: createWorkflowNode('stage-2', 'stage', { x: 0, y: 0 }),
            label: 'Stage B',
            issueCodes: [],
          },
        } as unknown as ComponentProps<typeof StageNode>)}
      />,
    );
    expect(screen.getByTestId('workflow-canvas-node-stage-2').textContent).toContain('workflows.status.queued');
  });
});
