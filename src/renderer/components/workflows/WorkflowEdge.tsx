import { useEffect, useState } from 'react';
import type { MouseEvent } from 'react';
import { BaseEdge, EdgeToolbar, getBezierPath } from '@xyflow/react';
import type { EdgeProps } from '@xyflow/react';
import { IconButton, Tooltip } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCheck, faRightLeft, faTrashCan, faXmark } from '@fortawesome/free-solid-svg-icons';
import { useTranslation } from 'react-i18next';
import { useWorkflowStore } from '../../stores/workflowStore';
import { WorkflowEdgeReroutePanel, WorkflowEdgeSelect, WorkflowEdgeSelectLabel, WorkflowEdgeToolbar } from '../../styles/Workflows.styles';

/**
 * Renders a workflow graph edge with selection toolbar actions for rerouting or deletion.
 *
 * @param props - React Flow edge props for position, selection, and endpoint metadata.
 * @returns The rendered edge path and optional edge action toolbar.
 */
export default function WorkflowEdge({
  id,
  source,
  target,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  selected,
  style,
  markerStart,
  markerEnd,
  interactionWidth,
}: EdgeProps) {
  const { t } = useTranslation();
  const removeEdge = useWorkflowStore((state) => state.removeEdge);
  const replaceEdge = useWorkflowStore((state) => state.replaceEdge);
  const nodes = useWorkflowStore((state) => state.activeDefinition?.graph.nodes);
  const [rerouting, setRerouting] = useState(false);
  const [draftSource, setDraftSource] = useState(source);
  const [draftTarget, setDraftTarget] = useState(target);

  useEffect(() => {
    setDraftSource(source);
    setDraftTarget(target);
  }, [source, target]);

  useEffect(() => {
    if (!selected) setRerouting(false);
  }, [selected]);

  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });

  const handleDelete = (event: MouseEvent) => {
    event.stopPropagation();
    removeEdge(id);
    setRerouting(false);
  };

  const handleToggleReroute = (event: MouseEvent) => {
    event.stopPropagation();
    setDraftSource(source);
    setDraftTarget(target);
    setRerouting((visible) => !visible);
  };

  const handleApply = (event: MouseEvent) => {
    event.stopPropagation();
    replaceEdge(id, { source: draftSource, target: draftTarget });
    setRerouting(false);
  };

  const handleCancel = (event: MouseEvent) => {
    event.stopPropagation();
    setDraftSource(source);
    setDraftTarget(target);
    setRerouting(false);
  };

  return (
    <>
      <BaseEdge id={id} path={edgePath} style={style} markerStart={markerStart} markerEnd={markerEnd} interactionWidth={interactionWidth} />
      <EdgeToolbar edgeId={id} x={labelX} y={labelY} isVisible={selected || rerouting}>
        <WorkflowEdgeToolbar
          className="nodrag nopan"
          data-testid="workflow-edge-toolbar"
          onMouseDown={(event) => event.stopPropagation()}
          onClick={(event) => event.stopPropagation()}
        >
          <Tooltip title={t('workflows.canvasDeleteEdge')}>
            <IconButton size="small" aria-label={t('workflows.canvasDeleteEdge')} data-testid="workflow-delete-edge" onClick={handleDelete}>
              <FontAwesomeIcon icon={faTrashCan} size="sm" />
            </IconButton>
          </Tooltip>
          <Tooltip title={t('workflows.canvasRerouteEdge')}>
            <IconButton
              size="small"
              aria-label={t('workflows.canvasRerouteEdge')}
              data-testid="workflow-reroute-edge"
              onClick={handleToggleReroute}
            >
              <FontAwesomeIcon icon={faRightLeft} size="sm" />
            </IconButton>
          </Tooltip>
          {rerouting && (
            <WorkflowEdgeReroutePanel data-testid="workflow-edge-reroute-panel">
              <WorkflowEdgeSelectLabel>{t('workflows.canvasEdgeFrom')}</WorkflowEdgeSelectLabel>
              <WorkflowEdgeSelect
                native
                size="small"
                value={draftSource}
                onChange={(event) => setDraftSource(String(event.target.value))}
                inputProps={{ 'aria-label': t('workflows.canvasEdgeFrom') }}
                data-testid="workflow-edge-source"
              >
                {nodes?.map((node) => (
                  <option key={node.id} value={node.id}>
                    {node.label}
                  </option>
                ))}
              </WorkflowEdgeSelect>
              <WorkflowEdgeSelectLabel>{t('workflows.canvasEdgeTo')}</WorkflowEdgeSelectLabel>
              <WorkflowEdgeSelect
                native
                size="small"
                value={draftTarget}
                onChange={(event) => setDraftTarget(String(event.target.value))}
                inputProps={{ 'aria-label': t('workflows.canvasEdgeTo') }}
                data-testid="workflow-edge-target"
              >
                {nodes?.map((node) => (
                  <option key={node.id} value={node.id}>
                    {node.label}
                  </option>
                ))}
              </WorkflowEdgeSelect>
              <Tooltip title={t('workflows.canvasApplyEdgeReroute')}>
                <IconButton
                  size="small"
                  aria-label={t('workflows.canvasApplyEdgeReroute')}
                  data-testid="workflow-apply-edge-reroute"
                  onClick={handleApply}
                >
                  <FontAwesomeIcon icon={faCheck} size="sm" />
                </IconButton>
              </Tooltip>
              <Tooltip title={t('workflows.canvasCancelEdgeReroute')}>
                <IconButton
                  size="small"
                  aria-label={t('workflows.canvasCancelEdgeReroute')}
                  data-testid="workflow-cancel-edge-reroute"
                  onClick={handleCancel}
                >
                  <FontAwesomeIcon icon={faXmark} size="sm" />
                </IconButton>
              </Tooltip>
            </WorkflowEdgeReroutePanel>
          )}
        </WorkflowEdgeToolbar>
      </EdgeToolbar>
    </>
  );
}
