/** Operation node rendered on the Workflows React Flow canvas. */

import { Handle, Position } from '@xyflow/react';
import type { NodeProps } from '@xyflow/react';
import { Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { WORKFLOW_RUN_STATUS } from '../../../../shared/workflows/types';
import type { WorkflowFlowNode } from '../WorkflowNode.types';
import { KindBadge, NodeCard, NodeHeader, StatusChip } from '../../../styles/Workflows.styles';

/** Renders an executable workflow operation node. */
export default function OperationNode({ id, data, selected }: NodeProps<WorkflowFlowNode>) {
  const { t } = useTranslation();
  return (
    <NodeCard
      data-testid={`workflow-canvas-node-${id}`}
      $selected={selected}
      $status={data.status}
      $hasIssue={data.issueCodes.length > 0}
    >
      <Handle type="target" position={Position.Left} />
      <Handle type="source" position={Position.Right} />
      <NodeHeader>
        <Typography variant="subtitle2">{data.label}</Typography>
        <StatusChip
          label={t(`workflows.status.${data.status ?? WORKFLOW_RUN_STATUS.QUEUED}`)}
          $status={data.status ?? WORKFLOW_RUN_STATUS.QUEUED}
          variant="outlined"
        />
      </NodeHeader>
      <KindBadge $code={data.issueCodes[0]}>{t(`workflows.node.${data.workflowNode.kind}`)}</KindBadge>
    </NodeCard>
  );
}
