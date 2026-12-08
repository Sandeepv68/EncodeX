/** React Flow canvas for the Workflows graph editor. */

import { useCallback, useMemo } from 'react';
import type { DragEvent } from 'react';
import { Background, Controls, MiniMap, ReactFlow, useReactFlow } from '@xyflow/react';
import type { Edge, NodeTypes, OnConnect, OnEdgesChange, OnNodesChange } from '@xyflow/react';
import { useTranslation } from 'react-i18next';
import { CanvasSurface } from '../../styles/Workflows.styles';
import { currentWorkflowRun, useWorkflowStore } from '../../stores/workflowStore';
import type { WorkflowNodeKind } from '../../../shared/workflows/types';
import { newWorkflowNodeId } from '../../../shared/workflows/defaults';
import type { WorkflowFlowNode } from './WorkflowNode.types';
import { WORKFLOW_DND_MIME } from './WorkflowNode.types';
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

/** Renders the visual graph and commits user edits to the workflow store. */
export default function WorkflowCanvas() {
  const { t } = useTranslation();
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

  const nodes = useMemo<WorkflowFlowNode[]>(() => {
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

  const edges = useMemo<Edge[]>(() => activeDefinition?.graph.edges ?? [], [activeDefinition]);

  const onNodesChange = useCallback<OnNodesChange<WorkflowFlowNode>>(
    (changes) => {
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
      const kind = event.dataTransfer.getData(WORKFLOW_DND_MIME);
      if (!kind) return;
      const position = screenToFlowPosition({ x: event.clientX, y: event.clientY });
      addNode(kind as WorkflowNodeKind, position);
    },
    [addNode, screenToFlowPosition],
  );

  return (
    <CanvasSurface data-testid="workflow-canvas">
      <ReactFlow<WorkflowFlowNode>
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onNodeClick={(_, node) => selectNode(node.id)}
        onPaneClick={() => selectNode(null)}
        onDragOver={onDragOver}
        onDrop={onDrop}
        fitView
        deleteKeyCode={null}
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
  );
}
