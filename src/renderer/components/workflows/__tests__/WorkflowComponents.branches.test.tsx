import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { ThemeProvider } from '@mui/material/styles';
import type { ComponentProps } from 'react';
import { WORKFLOW_BACKENDS, createWorkflowDefinition, createWorkflowEdge, createWorkflowNode } from '../../../../shared/workflows/defaults';
import { WORKFLOW_KIND, WORKFLOW_RUN_STATUS } from '../../../../shared/workflows/types';
import type { WorkflowBackend, WorkflowDefinition } from '../../../../shared/workflows/types';
import { createAppTheme } from '../../../../shared/theme/theme';
import { useWorkflowStore } from '../../../stores/workflowStore';
import WorkflowCanvas from '../WorkflowCanvas';
import WorkflowEdge from '../WorkflowEdge';
import WorkflowDetailPanel from '../WorkflowDetailPanel';
import WorkflowInspector from '../WorkflowInspector';
import WorkflowLibraryDrawer from '../WorkflowLibraryDrawer';
import WorkflowNodePalette from '../WorkflowNodePalette';
import WorkflowOperationFields from '../WorkflowOperationFields';
import WorkflowRunPanel from '../WorkflowRunPanel';
import WorkflowToolbar from '../WorkflowToolbar';
import InputNode from '../nodes/InputNode';
import OperationNode from '../nodes/OperationNode';

const flow = vi.hoisted(() => ({ props: {} as Record<string, unknown> }));

vi.mock('@xyflow/react', async () => {
  const React = await import('react');
  const passthrough = ({ children, ...props }: { children?: React.ReactNode }) => React.createElement('div', props, children);
  return {
    ReactFlow: (props: Record<string, unknown>) => {
      flow.props = props;
      return React.createElement('div', { 'data-testid': 'react-flow' });
    },
    Background: passthrough,
    Controls: passthrough,
    ControlButton: ({ children, ...props }: { children?: React.ReactNode }) => React.createElement('button', props, children),
    MiniMap: passthrough,
    BaseEdge: () => React.createElement('div', { 'data-testid': 'base-edge' }),
    EdgeToolbar: ({ children }: { children?: React.ReactNode }) => React.createElement('div', { 'data-testid': 'edge-toolbar' }, children),
    getBezierPath: () => ['M 0 0', 1, 2],
    useReactFlow: () => ({ screenToFlowPosition: (point: { x: number; y: number }) => ({ x: point.x + 10, y: point.y + 20 }) }),
    Handle: () => React.createElement('div'),
    Position: { Left: 'left', Right: 'right' },
    MarkerType: { ArrowClosed: 'arrowclosed', Arrow: 'arrow' },
  };
});

interface CanvasProps {
  onNodesChange?: (changes: Array<Record<string, unknown>>) => void;
  onEdgesChange?: (changes: Array<Record<string, unknown>>) => void;
  onConnect?: (connection: Record<string, unknown>) => void;
  onReconnect?: (oldEdge: Record<string, unknown>, connection: Record<string, unknown>) => void;
  onDragOver?: (event: Record<string, unknown>) => void;
  onDrop?: (event: Record<string, unknown>) => void;
  onEdgeClick?: (event: unknown, edge: { id: string }) => void;
  onNodeClick?: (event: unknown, node: { id: string }) => void;
  onPaneClick?: () => void;
  onNodeDragStart?: () => void;
  onNodeDragStop?: () => void;
  nodes?: Array<{ id: string; position: { x: number; y: number }; data?: { progress?: number } }>;
  edges?: Array<{
    id?: string;
    type?: string;
    selected?: boolean;
    animated?: boolean;
    style?: { stroke?: string };
    markerEnd?: { type?: string; color?: string };
  }>;
  ariaLabelConfig?: Record<string, unknown>;
  deleteKeyCode?: unknown;
  edgeTypes?: Record<string, unknown>;
  edgesReconnectable?: boolean;
  reconnectRadius?: number;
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

  it('applies position and selection changes and connects nodes without handles', () => {
    render(<WorkflowCanvas />);
    const props = flow.props as CanvasProps;

    act(() => {
      props.onNodesChange?.([{ id: 'op-1', type: 'position', position: { x: 7, y: 8 } }]);
    });
    expect(useWorkflowStore.getState().activeDefinition?.graph.nodes.find((node) => node.id === 'op-1')?.position).toEqual({
      x: 7,
      y: 8,
    });

    act(() => {
      props.onNodesChange?.([{ id: 'input-1', type: 'select', selected: true }]);
    });
    expect(useWorkflowStore.getState().selectedNodeId).toBe('input-1');

    act(() => {
      props.onNodesChange?.([{ id: 'input-1', type: 'select', selected: false }]);
    });
    expect(useWorkflowStore.getState().selectedNodeId).toBe('input-1');

    act(() => {
      props.onConnect?.({ source: 'input-1', target: 'op-1' });
    });
    const edge = useWorkflowStore.getState().activeDefinition?.graph.edges.at(-1);
    expect(edge?.sourceHandle).toBeUndefined();
    expect(edge?.targetHandle).toBeUndefined();
  });

  it('passes the per-node run progress to the canvas nodes', () => {
    useWorkflowStore.setState({
      runs: {
        'run-1': {
          runId: 'run-1',
          status: WORKFLOW_RUN_STATUS.RUNNING,
          progress: 10,
          workflowId: 'auto-1',
          workflowName: 'Pipeline',
          startedAt: 0,
          updatedAt: 0,
          nodeStatuses: { 'op-1': WORKFLOW_RUN_STATUS.RUNNING },
          nodeProgress: { 'op-1': 55 },
          events: [],
        },
      },
      selectedRunId: 'run-1',
    });

    render(<WorkflowCanvas />);
    const props = flow.props as CanvasProps & { nodes?: Array<{ id: string; data: { progress?: number } }> };
    const node = props.nodes?.find((entry) => entry.id === 'op-1');
    expect(node?.data?.progress).toBe(55);
  });

  it('commits canvas node, edge, connect, drop, click, and accessibility callbacks', () => {
    render(<WorkflowCanvas />);
    const props = flow.props as CanvasProps;
    expect(props.deleteKeyCode).toEqual(['Delete', 'Backspace']);

    act(() => {
      props.onNodesChange?.([{ id: 'op-1', type: 'remove' }]);
      props.onEdgesChange?.([{ id: 'edge-1', type: 'remove' }]);
      props.onConnect?.({ source: undefined, target: 'output-1' });
      props.onConnect?.({ source: 'input-1', target: 'output-1', sourceHandle: 'out', targetHandle: 'in' });
      props.onNodeClick?.(null, { id: 'input-1' });
      props.onPaneClick?.();
    });

    const state = useWorkflowStore.getState();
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
          getData: () => '',
        },
      });
    });

    expect(
      (props.ariaLabelConfig?.['node.a11yDescription.ariaLiveMessage'] as (value: unknown) => unknown)({
        direction: 'up',
        x: 1,
        y: 2,
      }),
    ).toBe('workflows.canvasNodeMove');
  });

  it('selects and reconnects canvas edges without changing their ids', () => {
    render(<WorkflowCanvas />);
    const props = flow.props as CanvasProps;
    expect(props.edgeTypes?.workflow).toBe(WorkflowEdge);
    expect(props.edgesReconnectable).toBe(true);
    expect(props.reconnectRadius).toBe(20);

    act(() => {
      props.onEdgeClick?.(null, { id: 'edge-1' });
    });
    expect(((flow.props as CanvasProps).edges ?? []).find((edge) => edge.id === 'edge-1')?.selected).toBe(true);
    expect(useWorkflowStore.getState().selectedNodeId).toBeNull();

    act(() => {
      props.onReconnect?.({ id: 'edge-1', source: 'input-1', target: 'op-1' }, { source: 'input-1', target: 'output-1' });
    });
    const edges = useWorkflowStore.getState().activeDefinition?.graph.edges ?? [];
    expect(edges).toHaveLength(1);
    expect(edges[0]).toMatchObject({ id: 'edge-1', source: 'input-1', target: 'output-1' });

    act(() => {
      props.onReconnect?.(edges[0] as unknown as Record<string, unknown>, { source: 'input-1', target: 'output-1' });
    });
    expect(useWorkflowStore.getState().activeDefinition?.graph.edges).toHaveLength(1);
  });

  function workflowEdgeProps(overrides: Partial<ComponentProps<typeof WorkflowEdge>> = {}): ComponentProps<typeof WorkflowEdge> {
    return {
      id: 'edge-1',
      type: 'workflow',
      source: 'input-1',
      target: 'op-1',
      selected: true,
      sourceX: 0,
      sourceY: 0,
      targetX: 10,
      targetY: 10,
      sourcePosition: 'right',
      targetPosition: 'left',
      ...overrides,
    } as ComponentProps<typeof WorkflowEdge>;
  }

  it('deletes an edge from the visible edge toolbar', () => {
    render(<WorkflowEdge {...workflowEdgeProps()} />);
    expect(screen.getByTestId('base-edge')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('workflow-delete-edge'));
    expect(useWorkflowStore.getState().activeDefinition?.graph.edges).toHaveLength(0);
  });

  it('reroutes an edge from the visible edge toolbar', () => {
    render(<WorkflowEdge {...workflowEdgeProps()} />);

    fireEvent.mouseDown(screen.getByTestId('workflow-edge-toolbar'));
    fireEvent.click(screen.getByTestId('workflow-edge-toolbar'));
    fireEvent.click(screen.getByTestId('workflow-reroute-edge'));
    expect(screen.getByTestId('workflow-edge-reroute-panel')).toBeInTheDocument();
    fireEvent.change(within(screen.getByTestId('workflow-edge-source')).getByRole('combobox'), {
      target: { value: 'op-1' },
    });
    fireEvent.change(within(screen.getByTestId('workflow-edge-target')).getByRole('combobox'), {
      target: { value: 'output-1' },
    });
    fireEvent.click(screen.getByTestId('workflow-apply-edge-reroute'));

    const edge = useWorkflowStore.getState().activeDefinition?.graph.edges[0];
    expect(edge).toMatchObject({ id: 'edge-1', source: 'op-1', target: 'output-1' });
    expect(screen.queryByTestId('workflow-edge-reroute-panel')).not.toBeInTheDocument();
  });

  it('cancels edge reroute from the toolbar', () => {
    render(<WorkflowEdge {...workflowEdgeProps()} />);

    fireEvent.click(screen.getByTestId('workflow-reroute-edge'));
    fireEvent.change(within(screen.getByTestId('workflow-edge-target')).getByRole('combobox'), {
      target: { value: 'output-1' },
    });
    fireEvent.click(screen.getByTestId('workflow-cancel-edge-reroute'));

    const edge = useWorkflowStore.getState().activeDefinition?.graph.edges[0];
    expect(edge).toMatchObject({ id: 'edge-1', source: 'input-1', target: 'op-1' });
    expect(screen.queryByTestId('workflow-edge-reroute-panel')).not.toBeInTheDocument();
  });

  it('toggles edge reroute panel closed', () => {
    useWorkflowStore.setState({ activeDefinition: null });
    render(<WorkflowEdge {...workflowEdgeProps({ selected: false })} />);
    fireEvent.click(screen.getByTestId('workflow-reroute-edge'));
    expect(screen.getByTestId('workflow-edge-reroute-panel')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('workflow-reroute-edge'));
    expect(screen.queryByTestId('workflow-edge-reroute-panel')).not.toBeInTheDocument();
  });

  it('offers a browse button on the input path field of an input node', () => {
    const onBrowseInput = vi.fn().mockResolvedValue(null);
    render(<WorkflowInspector onBrowseInput={onBrowseInput} />);
    act(() => useWorkflowStore.setState({ selectedNodeId: 'input-1' }));

    expect(screen.getByTestId('workflow-browse-input')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('workflow-browse-input'));
    expect(onBrowseInput).toHaveBeenCalledWith('input-1');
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

  it('appends a palette output after a selected operation without rewiring into another output', () => {
    const definition = graphDefinition();
    definition.graph.edges = [createWorkflowEdge('input-1', 'op-1', 'edge-1'), createWorkflowEdge('op-1', 'output-1', 'edge-2')];
    resetStore(definition);
    render(<WorkflowNodePalette />);
    act(() => useWorkflowStore.setState({ selectedNodeId: 'op-1' }));

    fireEvent.click(screen.getByTestId('workflow-palette-output'));

    const state = useWorkflowStore.getState();
    const created = state.activeDefinition?.graph.nodes.at(-1);
    const edges = state.activeDefinition?.graph.edges ?? [];
    expect(created?.kind).toBe('output');
    expect(edges.some((edge) => edge.source === 'op-1' && edge.target === created?.id)).toBe(true);
    expect(edges.some((edge) => edge.source === created?.id && edge.target === 'output-1')).toBe(false);
    expect(edges.some((edge) => edge.source === 'output-1' && edge.target === created?.id)).toBe(false);
    expect(edges.some((edge) => edge.source === 'op-1' && edge.target === 'output-1')).toBe(true);
  });

  it('narrows palette entries to the successors of the selected node kind', () => {
    const audioDef = graphDefinition();
    audioDef.graph.nodes = [
      createWorkflowNode(
        'input-1',
        WORKFLOW_KIND.INPUT,
        { x: 0, y: 0 },
        {
          data: { kind: WORKFLOW_KIND.INPUT, path: '/in.mp4', mediaKind: 'video' },
        },
      ),
      createWorkflowNode('ea', WORKFLOW_KIND.EXTRACT_AUDIO, { x: 1, y: 0 }, { data: { kind: WORKFLOW_KIND.EXTRACT_AUDIO, options: {} } }),
      createWorkflowNode('output-1', WORKFLOW_KIND.OUTPUT, { x: 2, y: 0 }, { data: { kind: WORKFLOW_KIND.OUTPUT, path: '/out.mp3' } }),
    ];
    audioDef.graph.edges = [createWorkflowEdge('input-1', 'ea', 'edge-1'), createWorkflowEdge('ea', 'output-1', 'edge-2')];
    resetStore(audioDef);
    render(<WorkflowNodePalette />);
    act(() => useWorkflowStore.setState({ selectedNodeId: 'ea' }));

    expect(screen.getByTestId('workflow-palette-output')).toBeTruthy();
    expect(screen.queryByTestId('workflow-palette-input')).toBeNull();
    expect(screen.queryByTestId('workflow-palette-transcode')).toBeNull();
    expect(screen.queryByTestId('workflow-palette-extractAudio')).toBeNull();
    expect(screen.queryByTestId('workflow-palette-compressImage')).toBeNull();

    const imageDef = graphDefinition();
    imageDef.graph.nodes = [
      createWorkflowNode(
        'input-1',
        WORKFLOW_KIND.INPUT,
        { x: 0, y: 0 },
        {
          data: { kind: WORKFLOW_KIND.INPUT, path: '/in.png', mediaKind: 'image' },
        },
      ),
      createWorkflowNode('ci', WORKFLOW_KIND.COMPRESS_IMAGE, { x: 1, y: 0 }, { data: { kind: WORKFLOW_KIND.COMPRESS_IMAGE, options: {} } }),
      createWorkflowNode('output-1', WORKFLOW_KIND.OUTPUT, { x: 2, y: 0 }, { data: { kind: WORKFLOW_KIND.OUTPUT, path: '/out.jpg' } }),
    ];
    imageDef.graph.edges = [createWorkflowEdge('input-1', 'ci', 'edge-1'), createWorkflowEdge('ci', 'output-1', 'edge-2')];
    act(() => {
      resetStore(imageDef);
      useWorkflowStore.setState({ selectedNodeId: 'ci' });
    });

    expect(screen.getByTestId('workflow-palette-compressImage')).toBeTruthy();
    expect(screen.getByTestId('workflow-palette-output')).toBeTruthy();
    expect(screen.queryByTestId('workflow-palette-input')).toBeNull();
    expect(screen.queryByTestId('workflow-palette-transcode')).toBeNull();
  });

  it('holds the canvas in place during a drag and resyncs once the drag ends', () => {
    const definition = graphDefinition();
    resetStore(definition);
    render(<WorkflowCanvas />);
    const getOp = () => {
      const nodes = ((flow.props as CanvasProps).nodes ?? []) as Array<{ id: string; position: { x: number; y: number } }>;
      const node = nodes.find((entry) => entry.id === 'op-1');
      if (!node) throw new Error('missing op-1');
      return node;
    };
    const initialPosition = getOp().position;

    act(() => {
      (flow.props as CanvasProps).onNodeDragStart?.();
      useWorkflowStore.getState().updateNode('op-1', { position: { x: 9, y: 9 } });
    });

    // A drag in progress keeps the local copy, so the canvas does not jump.
    expect(getOp()?.position).toEqual(initialPosition);

    act(() => {
      (flow.props as CanvasProps).onNodeDragStop?.();
    });

    expect(getOp()?.position).toEqual({ x: 9, y: 9 });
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

    await chooseSelect('workflow-video-codec', 'H.264 (libx264)');
    expect(currentData()).toMatchObject({ options: { videoCodec: 'libx264' } });
    await chooseSelect('workflow-audio-codec', 'AAC (native)');
    expect(currentData()).toMatchObject({ options: { audioCodec: 'aac' } });
    fireEvent.change(screen.getByLabelText('workflows.fields.qscale'), { target: { value: '20' } });
    expect(currentData()).toMatchObject({ options: { qscale: 20 } });
    fireEvent.click(screen.getByLabelText('workflows.fields.copy'));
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

  it('confirms before discarding unsaved changes when a new workflow is started', async () => {
    useWorkflowStore.setState({ isDirty: true });
    const onClose = vi.fn();
    render(<WorkflowLibraryDrawer open onClose={onClose} />);

    fireEvent.click(screen.getByText('workflows.new'));
    expect(screen.getByTestId('confirm-dialog')).toBeTruthy();

    fireEvent.click(screen.getByTestId('confirm-cancel'));
    await waitFor(() => expect(screen.queryByTestId('confirm-dialog')).toBeNull());

    fireEvent.click(screen.getByText('workflows.new'));
    fireEvent.click(screen.getByTestId('confirm-confirm'));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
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
      nodeStatuses: { 'ghost-node': WORKFLOW_RUN_STATUS.QUEUED },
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
    expect(screen.getByTestId('workflow-run-history')).toHaveTextContent('run-2');
    fireEvent.click(screen.getByTestId('workflow-cancel-run-panel'));
    fireEvent.change(inputFor('workflow-runtime-input'), { target: { value: '/runtime.mp4' } });

    expect(onCancel).toHaveBeenCalledWith(expect.any(String));
    expect(useWorkflowStore.getState().runtimeInputPath).toBe('/runtime.mp4');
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

            events: [],
          },
        },
        selectedRunId: 'run-active',
      }),
    );
    expect(screen.getByTestId('workflow-tabpanel-console')).not.toHaveAttribute('hidden');
  });

  it('minimizes and restores the whole detail card', () => {
    render(<WorkflowDetailPanel onCancel={vi.fn()} onRerun={vi.fn()} onProbeInput={vi.fn()} onSelectRuntimeInput={vi.fn()} />);

    const minimize = screen.getByTestId('workflow-detail-minimize');
    expect(minimize).toHaveAttribute('aria-label', 'workflows.minimizeDetails');
    expect(minimize).toHaveAttribute('aria-expanded', 'true');

    fireEvent.click(minimize);

    expect(screen.getByTestId('workflow-detail-minimize')).toHaveAttribute('aria-label', 'workflows.restoreDetails');
    expect(screen.getByTestId('workflow-detail-minimize')).toHaveAttribute('aria-expanded', 'false');
    // The card collapses as a whole: the tall tab strip gives way to two
    // compact icon-and-text buttons, and the panels stay closed.
    expect(screen.queryByTestId('workflow-detail-tabs')).not.toBeInTheDocument();
    expect(screen.getByRole('tablist', { name: 'workflows.detailTabsLabel' })).toBeInTheDocument();
    expect(screen.getByTestId('workflow-tab-console')).toHaveTextContent('workflows.runPanelTitle');
    expect(screen.getByTestId('workflow-tab-inspector')).toHaveTextContent('workflows.inspectorTitle');

    // Clicking a compact tab also restores the card.
    fireEvent.click(screen.getByTestId('workflow-tab-inspector'));
    expect(screen.getByTestId('workflow-detail-minimize')).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByTestId('workflow-detail-tabs')).toBeInTheDocument();
    expect(screen.getByTestId('workflow-tab-inspector')).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByTestId('workflow-tabpanel-inspector')).not.toHaveAttribute('hidden');
  });

  it('restores the detail card when the compact console tab is clicked', () => {
    render(<WorkflowDetailPanel onCancel={vi.fn()} onRerun={vi.fn()} onProbeInput={vi.fn()} onSelectRuntimeInput={vi.fn()} />);

    fireEvent.click(screen.getByTestId('workflow-detail-minimize'));
    fireEvent.click(screen.getByTestId('workflow-tab-console'));

    expect(screen.getByTestId('workflow-detail-minimize')).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByTestId('workflow-detail-tabs')).toBeInTheDocument();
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

  it('titles a node with its kind and lists what the node does', () => {
    render(
      <InputNode
        {...({
          id: 'input-1',
          selected: false,
          data: {
            workflowNode: createWorkflowNode(
              'input-1',
              'input',
              { x: 0, y: 0 },
              {
                data: { kind: 'input', path: '/in.mp4', mediaKind: 'video' },
              },
            ),
            label: 'Source clip',
            issueCodes: [],
          },
        } as unknown as ComponentProps<typeof InputNode>)}
      />,
    );
    const card = screen.getByTestId('workflow-canvas-node-input-1');
    expect(card.textContent).toContain('workflows.node.input');
    expect(card.textContent).toContain('Source clip');
    expect(card.textContent).toContain('/in.mp4');
    expect(card.textContent).toContain('workflows.mediaKind.video');
    expect(within(card).getByTestId('workflow-node-status')).toBeTruthy();
  });

  it('shows a progress bar and percentage for a running node', () => {
    render(
      <OperationNode
        {...({
          id: 'op-2',
          selected: false,
          data: {
            workflowNode: createWorkflowNode('op-2', 'remux', { x: 0, y: 0 }),
            label: 'Remux',
            status: WORKFLOW_RUN_STATUS.RUNNING,
            progress: 42,
            backend: 'FFmpeg',
            issueCodes: [],
          },
        } as unknown as ComponentProps<typeof OperationNode>)}
      />,
    );
    const card = screen.getByTestId('workflow-canvas-node-op-2');
    expect(card.textContent).toContain('42%');
    expect(within(card).getByTestId('workflow-node-progress')).toHaveAttribute('aria-valuenow', '42');
    expect(within(card).getByTestId('workflow-node-spinner')).toBeTruthy();
  });

  it('shows the golden spinner for a queued node and a badge for a finished one', () => {
    render(
      <>
        <OperationNode
          {...({
            id: 'op-3',
            selected: false,
            data: {
              workflowNode: createWorkflowNode('op-3', 'cut', { x: 0, y: 0 }),
              label: 'Cut',
              status: WORKFLOW_RUN_STATUS.QUEUED,
              issueCodes: [],
            },
          } as unknown as ComponentProps<typeof OperationNode>)}
        />
        <OperationNode
          {...({
            id: 'op-4',
            selected: false,
            data: {
              workflowNode: createWorkflowNode('op-4', 'cut', { x: 0, y: 0 }),
              label: 'Cut',
              status: WORKFLOW_RUN_STATUS.SUCCEEDED,
              issueCodes: [],
            },
          } as unknown as ComponentProps<typeof OperationNode>)}
        />
      </>,
    );
    expect(within(screen.getByTestId('workflow-canvas-node-op-3')).getByTestId('workflow-node-spinner')).toBeTruthy();
    expect(within(screen.getByTestId('workflow-canvas-node-op-4')).queryByTestId('workflow-node-spinner')).toBeNull();
  });

  it('arrows every edge and animates it until the source node completed', () => {
    const definition = graphDefinition();
    definition.graph.nodes[0].data = { kind: WORKFLOW_KIND.INPUT };
    resetStore(definition);
    const run = {
      runId: 'run-1',
      status: WORKFLOW_RUN_STATUS.RUNNING,
      progress: 0,
      workflowId: 'auto-1',
      workflowName: 'Pipeline',
      startedAt: 1,
      updatedAt: 2,
      nodeStatuses: {},

      events: [],
    };
    useWorkflowStore.setState({ runs: { 'run-1': run }, selectedRunId: 'run-1' });

    render(<WorkflowCanvas />);
    const pending = (flow.props as CanvasProps).edges?.[0];
    expect(pending?.markerEnd?.type).toBe('arrowclosed');
    expect(pending?.animated).toBe(true);
    expect(pending?.style?.stroke).toBe('rgba(0, 0, 0, 0.4)');
    expect(pending?.markerEnd?.color).toBe('rgba(0, 0, 0, 0.4)');

    act(() => {
      useWorkflowStore.setState({
        runs: { 'run-1': { ...run, nodeStatuses: { 'input-1': WORKFLOW_RUN_STATUS.SUCCEEDED } } },
      });
    });

    const completed = (flow.props as CanvasProps).edges?.[0];
    expect(completed?.animated).toBe(false);
    expect(completed?.style?.stroke).toBe('#2e7d32');
    expect(completed?.markerEnd?.color).toBe('#2e7d32');
  });

  it('marks the input node complete once it has a file and the output node once every node is complete', () => {
    resetStore();
    render(<WorkflowCanvas />);
    const statusOf = (id: string) => {
      const nodes = ((flow.props as CanvasProps).nodes ?? []) as Array<{ id: string; data?: { status?: string } }>;
      return nodes.find((node) => node.id === id)?.data?.status;
    };

    expect(statusOf('input-1')).toBe(WORKFLOW_RUN_STATUS.SUCCEEDED);
    expect(statusOf('op-1')).toBeUndefined();
    expect(statusOf('output-1')).toBeUndefined();

    const run = {
      runId: 'run-1',
      status: WORKFLOW_RUN_STATUS.SUCCEEDED,
      progress: 100,
      workflowId: 'auto-1',
      workflowName: 'Pipeline',
      startedAt: 1,
      updatedAt: 2,
      nodeStatuses: { 'op-1': WORKFLOW_RUN_STATUS.SUCCEEDED },
      events: [],
    };
    act(() => {
      useWorkflowStore.setState({ runs: { 'run-1': run }, selectedRunId: 'run-1' });
    });

    expect(statusOf('output-1')).toBe(WORKFLOW_RUN_STATUS.SUCCEEDED);
  });

  it('renders node card details across node kinds', async () => {
    vi.mocked(window.electronAPI.getVideoPreview).mockResolvedValue('data:image/png;base64,vid');
    vi.mocked(window.electronAPI.getImagePreview).mockResolvedValue('data:image/png;base64,img');

    const base = (id: string, node: ReturnType<typeof createWorkflowNode>, extra: Record<string, unknown> = {}) =>
      ({
        id,
        selected: false,
        data: { workflowNode: node, label: id, status: WORKFLOW_RUN_STATUS.QUEUED, issueCodes: [], ...extra },
      }) as unknown as ComponentProps<typeof OperationNode>;

    render(
      <>
        <InputNode
          {...base(
            'in-missing',
            createWorkflowNode(
              'in-missing',
              WORKFLOW_KIND.INPUT,
              { x: 0, y: 0 },
              { data: { kind: WORKFLOW_KIND.INPUT, path: '', mediaKind: 'unknown' } },
            ),
          )}
        />
        <InputNode
          {...base(
            'in-video',
            createWorkflowNode(
              'in-video',
              WORKFLOW_KIND.INPUT,
              { x: 0, y: 0 },
              { data: { kind: WORKFLOW_KIND.INPUT, path: '/in.mp4', mediaKind: 'video' } },
            ),
          )}
        />
        <InputNode
          {...base(
            'in-image',
            createWorkflowNode(
              'in-image',
              WORKFLOW_KIND.INPUT,
              { x: 0, y: 0 },
              { data: { kind: WORKFLOW_KIND.INPUT, path: '/in.png', mediaKind: 'image' } },
            ),
          )}
        />
        <InputNode
          {...base(
            'in-audio',
            createWorkflowNode(
              'in-audio',
              WORKFLOW_KIND.INPUT,
              { x: 0, y: 0 },
              { data: { kind: WORKFLOW_KIND.INPUT, path: '/in.mp3', mediaKind: 'audio' } },
            ),
          )}
        />
        <OperationNode
          {...base(
            'out-1',
            createWorkflowNode(
              'out-1',
              WORKFLOW_KIND.OUTPUT,
              { x: 0, y: 0 },
              { data: { kind: WORKFLOW_KIND.OUTPUT, path: '', extension: 'mkv' } },
            ),
          )}
        />
        <OperationNode
          {...base(
            'tx-1',
            createWorkflowNode(
              'tx-1',
              WORKFLOW_KIND.TRANSCODE,
              { x: 0, y: 0 },
              {
                data: {
                  kind: WORKFLOW_KIND.TRANSCODE,
                  backend: 'FFMPEG',
                  options: {
                    copy: true,
                    videoCodec: 'libx264',
                    audioCodec: 'aac',
                    videoBitrate: '1000k',
                    audioBitrate: '128k',
                    scale: '1280:-2',
                    qscale: 2,
                    pixelFormat: 'yuv420p',
                    rotate: '90',
                    flipH: true,
                    flipV: true,
                    videoFilters: ['hqdn3d'],
                  },
                },
              },
            ),
            { backend: 'FFMPEG' },
          )}
        />
        <OperationNode
          {...base(
            'cut-1',
            createWorkflowNode(
              'cut-1',
              WORKFLOW_KIND.CUT,
              { x: 0, y: 0 },
              {
                data: {
                  kind: WORKFLOW_KIND.CUT,
                  backend: 'FFMPEG',
                  options: { startTime: '00:01', endTime: '00:02', duration: '5', audio: false },
                },
              },
            ),
          )}
        />
        <OperationNode
          {...base(
            'remux-1',
            createWorkflowNode(
              'remux-1',
              WORKFLOW_KIND.REMUX,
              { x: 0, y: 0 },
              {
                data: {
                  kind: WORKFLOW_KIND.REMUX,
                  backend: 'FFMPEG',
                  options: {
                    map: ['0:v:0'],
                    additionalInputs: [{ path: '/s.srt', map: [] }],
                    copyChapters: true,
                    chaptersFile: '/c.txt',
                    audioSyncSeconds: 1,
                    videoFilters: ['scale=2'],
                  },
                },
              },
            ),
          )}
        />
        <OperationNode
          {...base(
            'demux-1',
            createWorkflowNode(
              'demux-1',
              WORKFLOW_KIND.DEMUX,
              { x: 0, y: 0 },
              {
                data: {
                  kind: WORKFLOW_KIND.DEMUX,
                  backend: 'FFMPEG',
                  options: {
                    map: ['0:a:0'],
                    videoCodec: 'copy',
                    audioCodec: 'copy',
                    subtitleCodec: 'copy',
                    audioFilters: ['pan=mono|c0=c0'],
                    videoFilters: ['fps=30'],
                  },
                },
              },
            ),
          )}
        />
        <OperationNode
          {...base(
            'demux-2',
            createWorkflowNode(
              'demux-2',
              WORKFLOW_KIND.DEMUX,
              { x: 0, y: 0 },
              {
                data: {
                  kind: WORKFLOW_KIND.DEMUX,
                  backend: 'FFMPEG',
                  options: { map: ['0:a:0'], demuxSplitChannels: ['0:a:0'] },
                },
              },
            ),
          )}
        />
        <OperationNode
          {...base(
            'img-1',
            createWorkflowNode(
              'img-1',
              WORKFLOW_KIND.COMPRESS_IMAGE,
              { x: 0, y: 0 },
              {
                data: {
                  kind: WORKFLOW_KIND.COMPRESS_IMAGE,
                  backend: 'FFMPEG',
                  options: { videoCodec: 'mjpeg', qscale: 3, scale: '800:-1', keepAspectRatio: true },
                },
              },
            ),
          )}
        />
        <OperationNode
          {...base(
            'ea-1',
            createWorkflowNode(
              'ea-1',
              WORKFLOW_KIND.EXTRACT_AUDIO,
              { x: 0, y: 0 },
              { data: { kind: WORKFLOW_KIND.EXTRACT_AUDIO, backend: 'FFMPEG', options: { audioCodec: 'aac', audioBitrate: '128k' } } },
            ),
          )}
        />
        <OperationNode
          {...base(
            'empty-1',
            createWorkflowNode(
              'empty-1',
              WORKFLOW_KIND.TRANSCODE,
              { x: 0, y: 0 },
              { data: { kind: WORKFLOW_KIND.TRANSCODE, backend: 'FFMPEG', options: {} } },
            ),
          )}
        />
      </>,
    );

    expect(screen.getByTestId('workflow-canvas-node-in-missing').textContent).toContain('workflows.nodeMissingPath');
    expect(screen.getByTestId('workflow-canvas-node-out-1').textContent).toContain('mkv');
    expect(screen.getByTestId('workflow-canvas-node-tx-1').textContent).toContain('libx264');
    expect(screen.getByTestId('workflow-canvas-node-remux-1').textContent).toContain('workflows.fields.copyChapters');
    expect(screen.getByTestId('workflow-canvas-node-demux-1').textContent).toContain('demux.splitChannels');
    expect(screen.getByTestId('workflow-canvas-node-demux-2').textContent).toContain('demux.splitChannels');
    expect(screen.getByTestId('workflow-canvas-node-img-1').textContent).toContain('mjpeg');
    expect(screen.getByTestId('workflow-canvas-node-empty-1').textContent).toContain('workflows.nodeMissingBackend');
    await screen.findByTestId('workflow-canvas-node-in-video');
  });
});
