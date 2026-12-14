/** React Flow canvas for the Workflows graph editor. */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { DragEvent } from 'react';
import { Background, Controls, MiniMap, ReactFlow, useReactFlow } from '@xyflow/react';
import type { Edge, NodeChange, NodeTypes, OnConnect, OnEdgesChange, OnNodesChange } from '@xyflow/react';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@mui/material/styles';
import { CanvasPanel, CanvasSurface } from '../../styles/Workflows.styles';
import { currentWorkflowRun, useWorkflowStore } from '../../stores/workflowStore';
import { WORKFLOW_KIND } from '../../../shared/workflows/types';
import type { WorkflowNodeKind } from '../../../shared/workflows/types';
import { newWorkflowNodeId } from '../../../shared/workflows/defaults';
import type { WorkflowFlowNode } from './WorkflowNode.types';
import { WORKFLOW_DND_MIME, WORKFLOW_STAGE_DND_MIME } from './WorkflowNode.types';
import InputNode from './nodes/InputNode';
import StageNode from './nodes/StageNode';
import OperationNode from './nodes/OperationNode';
import OutputNode from './nodes/OutputNode';

/** Custom node renderer registry. @const {NodeTypes} */
const nodeTypes: NodeTypes = {
  input: InputNode,
  stage: StageNode,
  transcode: OperationNode,
  extractAudio: OperationNode,
  cut: OperationNode,
  remux: OperationNode,
  demux: OperationNode,
  compressImage: OperationNode,
  output: OutputNode,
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
  const removeEdge = useWorkflowStore((state) => state.removeEdge);
  const addNode = useWorkflowStore((state) => state.addNode);

  const storeNodes = useMemo<WorkflowFlowNode[]>(() => {
    if (!activeDefinition) return [];
    return activeDefinition.graph.nodes.map((workflowNode) => ({
      id: workflowNode.id,
      type: workflowNode.kind,
      position: workflowNode.position,
      selected: workflowNode.id === selectedNodeId,
      data: {
        workflowNode,
        label: workflowNode.label,
        status:
          workflowNode.kind === 'stage'
            ? (currentRun?.stageStatuses[workflowNode.id] ?? currentRun?.nodeStatuses[workflowNode.id])
            : currentRun?.nodeStatuses[workflowNode.id],
        issueCodes: validationIssues.filter((issue) => issue.nodeId === workflowNode.id).map((issue) => issue.code),
      },
    }));
  }, [activeDefinition, currentRun, selectedNodeId, validationIssues]);

  const [flowNodes, setFlowNodes] = useState<WorkflowFlowNode[]>(storeNodes);
  const draggingRef = useRef(false);
  const [dragVersion, setDragVersion] = useState(0);

  useEffect(() => {
    if (!draggingRef.current) setFlowNodes(storeNodes);
  }, [storeNodes, dragVersion]);

  const edges = useMemo<Edge[]>(() => activeDefinition?.graph.edges ?? [], [activeDefinition]);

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
        if (change.type === 'remove') removeEdge(change.id);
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

  const onDragOver = useCallback((event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const onDrop = useCallback(
    (event: DragEvent<HTMLDivElement>) => {
      event.preventDefault();
      const position = screenToFlowPosition({ x: event.clientX, y: event.clientY });
      const stageId = event.dataTransfer.getData(WORKFLOW_STAGE_DND_MIME);
      const stageNode = stageId
        ? activeDefinition?.graph.nodes.find((node) => node.id === stageId && node.kind === WORKFLOW_KIND.STAGE)
        : undefined;
      if (stageNode) {
        updateNode(stageNode.id, { position });
        selectNode(stageNode.id);
        return;
      }
      const kind = event.dataTransfer.getData(WORKFLOW_DND_MIME);
      if (!kind) return;
      addNode(kind as WorkflowNodeKind, position);
    },
    [activeDefinition, addNode, screenToFlowPosition, selectNode, updateNode],
  );

  return (
    <CanvasPanel data-testid="workflow-canvas">
      <CanvasSurface>
        <ReactFlow<WorkflowFlowNode>
          nodes={flowNodes}
          edges={edges}
          nodeTypes={nodeTypes}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          onNodeClick={(_, node) => selectNode(node.id)}
          onPaneClick={() => selectNode(null)}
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
          deleteKeyCode="Delete"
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
          <Controls />
          <MiniMap ariaLabel={t('workflows.canvasMiniMapLabel')} />
        </ReactFlow>
      </CanvasSurface>
    </CanvasPanel>
  );
}
