/**
 * @fileoverview Shared card for every node rendered on the Workflows canvas.
 */

import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faVolumeHigh, faFilm, faImage } from '@fortawesome/free-solid-svg-icons';
import { Tooltip } from '@mui/material';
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
  NodePreviewAudio,
  NodePreviewDetails,
  NodePreviewImage,
  NodePreviewRow,
  NodePreviewWrap,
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
  const details: { text: string; tooltip?: string }[] = [];
  const [previewSrc, setPreviewSrc] = useState<string | null>(null);

  if (node.data.kind === WORKFLOW_KIND.INPUT) {
    const p = node.data.path?.trim();
    details.push({ text: p || t('workflows.nodeMissingPath'), tooltip: p || undefined });
    if (node.data.mediaKind && node.data.mediaKind !== 'unknown') {
      details.push({ text: t(`workflows.mediaKind.${node.data.mediaKind}`) });
    }
  } else if (node.data.kind === WORKFLOW_KIND.OUTPUT) {
    const p = node.data.path?.trim();
    details.push({ text: p || t('workflows.nodeMissingPath'), tooltip: p || undefined });
    if (node.data.extension) details.push({ text: node.data.extension });
  } else {
    const parts = [data.backend, node.data.options.videoCodec, node.data.options.audioCodec].filter(
      (part): part is string => typeof part === 'string' && part.length > 0,
    );
    details.push({ text: parts.length > 0 ? parts.join(' · ') : t('workflows.nodeMissingBackend') });
  }

  const progress = data.progress;
  const showProgress = status === WORKFLOW_RUN_STATUS.RUNNING && progress !== undefined;
  const inputPath = node.data.kind === WORKFLOW_KIND.INPUT ? node.data.path?.trim() : undefined;
  const inputMediaKind = node.data.kind === WORKFLOW_KIND.INPUT ? node.data.mediaKind : undefined;

  useEffect(() => {
    let cancelled = false;
    setPreviewSrc(null);
    if (node.data.kind !== WORKFLOW_KIND.INPUT || !inputPath || !window.electronAPI) return undefined;
    const kind = inputMediaKind;
    if (kind === 'video') {
      void window.electronAPI.getVideoPreview(inputPath).then((src) => {
        if (!cancelled) setPreviewSrc(src ?? null);
      });
      return () => {
        cancelled = true;
      };
    }
    if (kind === 'image') {
      void window.electronAPI.getImagePreview(inputPath).then((src) => {
        if (!cancelled) setPreviewSrc(src ?? null);
      });
      return () => {
        cancelled = true;
      };
    }
    return undefined;
  }, [node.data.kind, inputPath, inputMediaKind]);

  const showVideoImagePreview =
    node.data.kind === WORKFLOW_KIND.INPUT && (inputMediaKind === 'video' || inputMediaKind === 'image') && Boolean(inputPath);
  const showAudioPreview = node.data.kind === WORKFLOW_KIND.INPUT && inputMediaKind === 'audio' && Boolean(inputPath);

  return (
    <NodeCard data-testid={`workflow-canvas-node-${id}`} $selected={selected} $status={data.status} $hasIssue={data.issueCodes.length > 0}>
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
        {showVideoImagePreview || showAudioPreview ? (
          <NodePreviewRow>
            <NodePreviewWrap>
              {showVideoImagePreview && previewSrc ? (
                <NodePreviewImage src={previewSrc} alt="" />
              ) : (
                <NodePreviewAudio aria-hidden>
                  <FontAwesomeIcon icon={showAudioPreview ? faVolumeHigh : inputMediaKind === 'video' ? faFilm : faImage} />
                </NodePreviewAudio>
              )}
            </NodePreviewWrap>
            <NodePreviewDetails>
              {details.map((detail, idx) =>
                detail.tooltip ? (
                  <Tooltip key={`${detail.text}-${idx}`} title={detail.tooltip} placement="top" arrow>
                    <NodeDetail>{detail.text}</NodeDetail>
                  </Tooltip>
                ) : (
                  <NodeDetail key={`${detail.text}-${idx}`}>{detail.text}</NodeDetail>
                ),
              )}
            </NodePreviewDetails>
          </NodePreviewRow>
        ) : (
          <>
            {details.map((detail, idx) =>
              detail.tooltip ? (
                <Tooltip key={`${detail.text}-${idx}`} title={detail.tooltip} placement="top" arrow>
                  <NodeDetail>{detail.text}</NodeDetail>
                </Tooltip>
              ) : (
                <NodeDetail key={`${detail.text}-${idx}`}>{detail.text}</NodeDetail>
              ),
            )}
          </>
        )}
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
