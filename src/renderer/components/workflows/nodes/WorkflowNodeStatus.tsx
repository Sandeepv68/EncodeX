/**
 * @fileoverview Circular run-status indicator for a canvas node.
 *
 * A node that is queued or running shows an animated circular progress: a
 * determinate arc once the node reports its own progress, and an indeterminate
 * spinner until then. Finished runs show a small round badge instead, because a
 * stopped spinner would suggest work that is no longer happening.
 *
 * The status label itself is kept in the accessibility tree (and in the card's
 * text) so the state is never conveyed by the animation alone.
 */

import { useTranslation } from 'react-i18next';
import { CircularProgress } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faBan, faCheck, faXmark } from '@fortawesome/free-solid-svg-icons';
import type { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import { WORKFLOW_RUN_STATUS } from '../../../../shared/workflows/types';
import type { WorkflowRunStatus } from '../../../../shared/workflows/types';
import { NodeSpinner, NodeSpinnerSpot, NodeStatusBadge, NodeStatusSlot } from '../../../styles/Workflows.styles';
import { VisuallyHidden } from '../../../styles/a11y.styles';
import type { WorkflowNodeStatusProps } from '../WorkflowNode.types';

/** Glyph shown for each finished run status. @const {Record<string, IconDefinition>} */
const STATUS_ICON: Partial<Record<WorkflowRunStatus, IconDefinition>> = {
  [WORKFLOW_RUN_STATUS.SUCCEEDED]: faCheck,
  [WORKFLOW_RUN_STATUS.FAILED]: faXmark,
  [WORKFLOW_RUN_STATUS.CANCELLED]: faBan,
};

/** Renders the run status of a node as a circular progress indicator. */
export default function WorkflowNodeStatus({ status, progress }: WorkflowNodeStatusProps) {
  const { t } = useTranslation();
  const label = t(`workflows.status.${status}`);
  const isActive = status === WORKFLOW_RUN_STATUS.RUNNING || status === WORKFLOW_RUN_STATUS.QUEUED;
  return (
    <NodeStatusSlot $status={status} data-testid="workflow-node-status">
      {isActive ? (
        <NodeSpinner data-testid="workflow-node-spinner">
          <CircularProgress
            size={16}
            thickness={5}
            variant={progress === undefined ? 'indeterminate' : 'determinate'}
            value={progress ?? 0}
            color="inherit"
            aria-label={label}
          />
          <NodeSpinnerSpot />
        </NodeSpinner>
      ) : (
        <NodeStatusBadge $status={status}>
          <FontAwesomeIcon icon={STATUS_ICON[status] ?? faCheck} />
        </NodeStatusBadge>
      )}
      <VisuallyHidden>{label}</VisuallyHidden>
    </NodeStatusSlot>
  );
}
