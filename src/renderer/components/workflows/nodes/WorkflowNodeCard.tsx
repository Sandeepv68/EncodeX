/**
 * @fileoverview Shared card for every node rendered on the Workflows canvas.
 */

import { useTranslation } from 'react-i18next';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { WORKFLOW_KIND, WORKFLOW_RUN_STATUS } from '../../../../shared/workflows/types';
import {
  IssueCode,
  NodeBody,
  NodeCard,
  NodeDetail,
  NodeHeader,
  NodeKindIcon,
  NodeKindTitle,
  NodeLabel,
  NodeProgress,
  NodeProgressRow,
  NodeProgressValue,
} from '../../../styles/Workflows.styles';
import WorkflowNodeStatus from './WorkflowNodeStatus';
import { WORKFLOW_KIND_ICON } from '../workflowKindIcons';
import type { WorkflowNodeCardProps } from '../WorkflowNode.types';

/** Renders the shared card of a canvas node. */
export default function WorkflowNodeCard({ id, data, selected, children }: WorkflowNodeCardProps) {
  const { t } = useTranslation();
  const node = data.workflowNode;
  const status = data.status ?? WORKFLOW_RUN_STATUS.QUEUED;
  const details: string[] = [];

  if (node.data.kind === WORKFLOW_KIND.INPUT) {
    details.push(node.data.path || t('workflows.nodeMissingPath'));
    if (node.data.mediaKind && node.data.mediaKind !== 'unknown') {
      details.push(t(`workflows.mediaKind.${node.data.mediaKind}`));
    }
  } else if (node.data.kind === WORKFLOW_KIND.OUTPUT) {
    details.push(node.data.path || t('workflows.nodeMissingPath'));
    if (node.data.extension) details.push(node.data.extension);
  } else {
    const parts = [data.backend, node.data.options.videoCodec, node.data.options.audioCodec].filter(
      (part): part is string => typeof part === 'string' && part.length > 0,
    );
    details.push(parts.length > 0 ? parts.join(' · ') : t('workflows.nodeMissingBackend'));
  }

  const progress = data.progress;
  const showProgress = status === WORKFLOW_RUN_STATUS.RUNNING && progress !== undefined;

  return (
    <NodeCard
      data-testid={`workflow-canvas-node-${id}`}
      $selected={selected}
      $status={data.status}
      $hasIssue={data.issueCodes.length > 0}
    >
      {children}
      <NodeHeader>
        <NodeKindIcon>
          <FontAwesomeIcon icon={WORKFLOW_KIND_ICON[node.kind]} />
        </NodeKindIcon>
        <NodeKindTitle>{t(`workflows.node.${node.kind}`)}</NodeKindTitle>
        <WorkflowNodeStatus status={status} progress={progress} />
      </NodeHeader>
      <NodeBody>
        <NodeLabel>{data.label}</NodeLabel>
        {details.map((detail) => (
          <NodeDetail key={detail}>{detail}</NodeDetail>
        ))}
        {data.issueCodes.length > 0 && <IssueCode>{data.issueCodes.join(', ')}</IssueCode>}
        {showProgress && (
          <NodeProgressRow>
            <NodeProgress
              variant="determinate"
              value={progress}
              aria-label={t('workflows.nodeProgressLabel')}
              data-testid="workflow-node-progress"
            />
            <NodeProgressValue>{`${Math.round(progress)}%`}</NodeProgressValue>
          </NodeProgressRow>
        )}
      </NodeBody>
    </NodeCard>
  );
}
