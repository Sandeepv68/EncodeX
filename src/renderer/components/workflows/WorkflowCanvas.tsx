/** React Flow canvas for the Workflows graph editor. */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { DragEvent } from 'react';
import { Background, ControlButton, Controls, MarkerType, MiniMap, ReactFlow, useReactFlow } from '@xyflow/react';
import type { Edge, EdgeTypes, NodeChange, NodeTypes, OnConnect, OnEdgesChange, OnNodesChange, OnReconnect } from '@xyflow/react';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@mui/material/styles';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faMap } from '@fortawesome/free-solid-svg-icons';
import { CanvasPanel, CanvasSurface, pendingEdgeColor } from '../../styles/Workflows.styles';
import { currentWorkflowRun, useWorkflowStore } from '../../stores/workflowStore';
import { WORKFLOW_KIND, WORKFLOW_RUN_STATUS } from '../../../shared/workflows/types';
import type { WorkflowNodeKind } from '../../../shared/workflows/types';
import { newWorkflowNodeId } from '../../../shared/workflows/defaults';
import { workflowNodeStatuses } from '../../../shared/workflows/node-status';
import type { WorkflowFlowNode } from './WorkflowNode.types';
import { WORKFLOW_DND_MIME } from './WorkflowNode.types';
import WorkflowEdge from './WorkflowEdge';
import InputNode from './nodes/InputNode';
import OperationNode from './nodes/OperationNode';
import OutputNode from './nodes/OutputNode';

/** Custom node renderer registry. @const {NodeTypes} */
const nodeTypes: NodeTypes = {
  input: InputNode,
  transcode: OperationNode,
  extractAudio: OperationNode,
  cut: OperationNode,
  remux: OperationNode,
  demux: OperationNode,
  compressImage: OperationNode,
  output: OutputNode,
};

const edgeTypes: EdgeTypes = {
  workflow: WorkflowEdge,
};

/**
 * Applies React Flow node changes to a local copy so the canvas reflects drag
 * movement immediately while the store commit happens alongside it.
 */
function applyLocalNodeChanges(nodes: WorkflowFlowNode[], changes: Iterable<NodeChange<WorkflowFlowNode>>): WorkflowFlowNode[] {
  let next = nodes;
  for (const change of changes) {
    if (change.type === 'position' && change.position) {
      const position = change.position;
      next = next.map((node) => (node.id === change.id ? { ...node, position } : node));
    } else if (change.type === 'select') {
      next = next.map((node) => (node.id === change.id ? { ...node, selected: change.selected } : node));
    } else if (change.type === 'remove') {
      next = next.filter((node) => node.id !== change.id);
    }
  }
  return next;
}

/** Renders the visual graph and commits user edits to the workflow store. */
export default function WorkflowCanvas() {
  const { t } = useTranslation();
  const theme = useTheme();
  const { screenToFlowPosition } = useReactFlow();
  const activeDefinition = useWorkflowStore((state) => state.activeDefinition);
  const selectedNodeId = useWorkflowStore((state) => state.selectedNodeId);
  const validationIssues = useWorkflowStore((state) => state.validationIssues);
  const currentRun = useWorkflowStore(currentWorkflowRun);
  const updateNode = useWorkflowStore((state) => state.updateNode);
  const removeNode = useWorkflowStore((state) => state.removeNode);
  const selectNode = useWorkflowStore((state) => state.selectNode);
  const addEdge = useWorkflowStore((state) => state.addEdge);
  const replaceEdge = useWorkflowStore((state) => state.replaceEdge);
  const removeEdge = useWorkflowStore((state) => state.removeEdge);
  const addNode = useWorkflowStore((state) => state.addNode);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [showMiniMap, setShowMiniMap] = useState(true);
  const toggleMiniMap = useCallback(() => setShowMiniMap((visible) => !visible), []);

  const storeNodes = useMemo<WorkflowFlowNode[]>(() => {
    if (!activeDefinition) return [];
    const defaultBackend = activeDefinition.settings.defaultBackend;
    const statuses = workflowNodeStatuses(activeDefinition, currentRun?.nodeStatuses);
    return activeDefinition.graph.nodes.map((workflowNode) => ({
      id: workflowNode.id,
      type: workflowNode.kind,
      position: workflowNode.position,
      selected: workflowNode.id === selectedNodeId,
      data: {
        workflowNode,
        label: workflowNode.label,
        status: statuses.get(workflowNode.id),
        issueCodes: validationIssues.filter((issue) => issue.nodeId === workflowNode.id).map((issue) => issue.code),
        issueMessages: validationIssues.filter((issue) => issue.nodeId === workflowNode.id).map((issue) => issue.message),
        ...(currentRun?.nodeProgress?.[workflowNode.id] !== undefined ? { progress: currentRun.nodeProgress[workflowNode.id] } : {}),
        ...(workflowNode.data.kind === WORKFLOW_KIND.INPUT || workflowNode.data.kind === WORKFLOW_KIND.OUTPUT
          ? {}
          : { backend: workflowNode.data.backend ?? defaultBackend }),
      },
    }));
  }, [activeDefinition, currentRun, selectedNodeId, validationIssues]);

  const [flowNodes, setFlowNodes] = useState<WorkflowFlowNode[]>(storeNodes);
  const draggingRef = useRef(false);
  const [dragVersion, setDragVersion] = useState(0);

  useEffect(() => {
    if (!draggingRef.current) setFlowNodes(storeNodes);
  }, [storeNodes, dragVersion]);

  const edges = useMemo<Edge[]>(() => {
    if (!activeDefinition) return [];
    const done = theme.palette.success.main;
    const pending = pendingEdgeColor(theme);
    const statuses = workflowNodeStatuses(activeDefinition, currentRun?.nodeStatuses);
    return activeDefinition.graph.edges.map((edge) => {
      const sourceStatus = statuses.get(edge.source);
      const complete = sourceStatus === WORKFLOW_RUN_STATUS.SUCCEEDED;
      const selected = edge.id === selectedEdgeId;
      const color = selected ? theme.palette.primary.main : complete ? done : pending;
      return {
        ...edge,
        type: 'workflow',
        selected,
        animated: !complete && !selected,
        interactionWidth: 24,
        style: { stroke: color, strokeWidth: selected ? 2.5 : 1.5 },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color,
        },
      };
    });
  }, [activeDefinition, currentRun, selectedEdgeId, theme]);

  const onNodesChange = useCallback<OnNodesChange<WorkflowFlowNode>>(
    (changes) => {
      setFlowNodes((previous) => applyLocalNodeChanges(previous, changes));
      for (const change of changes) {
        if (change.type === 'position' && change.position) {
          updateNode(change.id, { position: change.position });
        } else if (change.type === 'remove') {
          removeNode(change.id);
        } else if (change.type === 'select') {
          if (change.selected) selectNode(change.id);
        }
      }
    },
    [removeNode, selectNode, updateNode],
  );

  const onEdgesChange = useCallback<OnEdgesChange>(
    (changes) => {
      for (const change of changes) {
        if (change.type === 'remove') {
          removeEdge(change.id);
          setSelectedEdgeId((prev) => (prev === change.id ? null : prev));
        } else if (change.type === 'select') {
          setSelectedEdgeId(change.selected ? change.id : null);
        }
      }
    },
    [removeEdge],
  );

  const onConnect = useCallback<OnConnect>(
    (connection) => {
      if (!connection.source || !connection.target) return;
      addEdge({
        id: newWorkflowNodeId(),
        source: connection.source,
        target: connection.target,
        sourceHandle: connection.sourceHandle ?? undefined,
        targetHandle: connection.targetHandle ?? undefined,
      });
    },
    [addEdge],
  );

  const onReconnect = useCallback<OnReconnect>(
    (oldEdge, newConnection) => {
      if (!newConnection.source || !newConnection.target) return;
      if (
        oldEdge.source === newConnection.source &&
        oldEdge.target === newConnection.target &&
        (oldEdge.sourceHandle ?? null) === (newConnection.sourceHandle ?? null) &&
        (oldEdge.targetHandle ?? null) === (newConnection.targetHandle ?? null)
      ) {
        return;
      }
      const edges = useWorkflowStore.getState().activeDefinition?.graph.edges ?? [];
      const duplicate = edges.some(
        (edge) => edge.id !== oldEdge.id && edge.source === newConnection.source && edge.target === newConnection.target,
      );
      if (duplicate) return;
      replaceEdge(oldEdge.id, {
        source: newConnection.source,
        target: newConnection.target,
        sourceHandle: newConnection.sourceHandle ?? undefined,
        targetHandle: newConnection.targetHandle ?? undefined,
      });
      setSelectedEdgeId(oldEdge.id);
    },
    [replaceEdge],
  );

  const onDragOver = useCallback((event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const onDrop = useCallback(
    (event: DragEvent<HTMLDivElement>) => {
      event.preventDefault();
      const kind = event.dataTransfer.getData(WORKFLOW_DND_MIME);
      if (!kind) return;
      const position = screenToFlowPosition({ x: event.clientX, y: event.clientY });
      addNode(kind as WorkflowNodeKind, position);
    },
    [addNode, screenToFlowPosition],
  );

  return (
    <CanvasPanel data-testid="workflow-canvas">
      <CanvasSurface>
        <ReactFlow<WorkflowFlowNode>
          nodes={flowNodes}
          edges={edges}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          onReconnect={onReconnect}
          edgesReconnectable
          reconnectRadius={20}
          onEdgeClick={(_, edge) => {
            selectNode(null);
            setSelectedEdgeId(edge.id);
          }}
          onNodeClick={(_, node) => {
            setSelectedEdgeId(null);
            selectNode(node.id);
          }}
          onPaneClick={() => {
            setSelectedEdgeId(null);
            selectNode(null);
          }}
          onNodeDragStart={() => {
            draggingRef.current = true;
          }}
          onNodeDragStop={() => {
            draggingRef.current = false;
            setDragVersion((version) => version + 1);
          }}
          onDragOver={onDragOver}
          onDrop={onDrop}
          forceColorMode={theme.palette.mode}
          defaultMarkerColor={null}
          fitView
          deleteKeyCode={['Delete', 'Backspace']}
          proOptions={{ hideAttribution: true }}
          aria-label={t('workflows.canvasLabel')}
          ariaLabelConfig={{
            'node.a11yDescription.default': t('workflows.canvasNodeDescription'),
            'node.a11yDescription.keyboardDisabled': t('workflows.canvasNodeKeyboardDescription'),
            'node.a11yDescription.ariaLiveMessage': ({ direction, x, y }) => t('workflows.canvasNodeMove', { direction, x, y }),
            'edge.a11yDescription.default': t('workflows.canvasEdgeDescription'),
            'controls.ariaLabel': t('workflows.canvasControlsLabel'),
            'controls.zoomIn.ariaLabel': t('workflows.canvasZoomIn'),
            'controls.zoomOut.ariaLabel': t('workflows.canvasZoomOut'),
            'controls.fitView.ariaLabel': t('workflows.canvasFitView'),
            'controls.interactive.ariaLabel': t('workflows.canvasInteractive'),
            'minimap.ariaLabel': t('workflows.canvasMiniMapLabel'),
            'handle.ariaLabel': t('workflows.canvasHandleLabel'),
          }}
        >
          <Background />
          <Controls>
            <ControlButton
              data-testid="workflow-minimap-toggle"
              aria-label={t('workflows.canvasMiniMapLabel')}
              aria-pressed={showMiniMap}
              onClick={toggleMiniMap}
              title={t('workflows.canvasMiniMapLabel')}
              className="nodrag nopan"
            >
              <FontAwesomeIcon icon={faMap} />
            </ControlButton>
          </Controls>
          {showMiniMap && <MiniMap ariaLabel={t('workflows.canvasMiniMapLabel')} />}
        </ReactFlow>
      </CanvasSurface>
    </CanvasPanel>
  );
}
