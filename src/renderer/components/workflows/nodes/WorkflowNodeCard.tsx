/**
 * @fileoverview Shared card for every node rendered on the Workflows canvas.
 */

import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faClock,
  faClosedCaptioning,
  faCopy,
  faFile,
  faFilm,
  faFilter,
  faGaugeHigh,
  faGears,
  faImage,
  faLink,
  faMicrochip,
  faMusic,
  faPhotoFilm,
  faRightLeft,
  faRotate,
  faRulerCombined,
  faScissors,
  faTag,
  faVolumeHigh,
  faVolumeXmark,
} from '@fortawesome/free-solid-svg-icons';
import { Tooltip } from '@mui/material';
import type { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import { WORKFLOW_KIND, WORKFLOW_RUN_STATUS } from '../../../../shared/workflows/types';
import {
  IssueCode,
  NodeBody,
  NodeCard,
  NodeDetailList,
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
  NodePropertyChip,
  NodePropertyIcon,
  NodePropertyLabel,
} from '../../../styles/Workflows.styles';
import WorkflowNodeStatus from './WorkflowNodeStatus';
import { WORKFLOW_KIND_ICON } from '../workflowKindIcons';
import type { WorkflowNodeCardProps } from '../WorkflowNode.types';

/** Renders the shared card of a canvas node. */
export default function WorkflowNodeCard({ id, data, selected, children }: WorkflowNodeCardProps) {
  const { t } = useTranslation();
  const node = data.workflowNode;
  const status = data.status ?? WORKFLOW_RUN_STATUS.QUEUED;
  const details: { icon: IconDefinition; text: string; tooltip?: string }[] = [];
  const [previewSrc, setPreviewSrc] = useState<string | null>(null);

  const add = (icon: IconDefinition, text: string | undefined, tooltip?: string) => {
    if (!text) return;
    details.push({ icon, text, tooltip: tooltip ?? text });
  };

  if (node.data.kind === WORKFLOW_KIND.INPUT) {
    const p = node.data.path?.trim();
    add(faFile, p || t('workflows.nodeMissingPath'), p || undefined);
    if (node.data.mediaKind && node.data.mediaKind !== 'unknown') {
      const mediaIcon = node.data.mediaKind === 'video' ? faFilm : node.data.mediaKind === 'audio' ? faMusic : faImage;
      add(mediaIcon, t(`workflows.mediaKind.${node.data.mediaKind}`));
    }
  } else if (node.data.kind === WORKFLOW_KIND.OUTPUT) {
    const p = node.data.path?.trim();
    add(faFile, p || t('workflows.nodeMissingPath'), p || undefined);
    if (node.data.extension) add(faTag, node.data.extension);
  } else {
    const opts = node.data.options;
    if (data.backend) add(faMicrochip, data.backend);
    if (node.data.kind === WORKFLOW_KIND.TRANSCODE) {
      if (opts.copy) add(faCopy, t('workflows.fields.copy'));
      if (opts.videoCodec) add(faFilm, opts.videoCodec);
      if (opts.audioCodec) add(faMusic, opts.audioCodec);
      if (opts.videoBitrate) add(faGaugeHigh, opts.videoBitrate);
      if (opts.audioBitrate) add(faGaugeHigh, opts.audioBitrate);
      if (opts.scale) add(faRulerCombined, opts.scale);
      if (opts.qscale !== undefined) add(faGears, `q=${opts.qscale}`);
      if (opts.pixelFormat) add(faPhotoFilm, opts.pixelFormat);
      if (opts.rotate) add(faRotate, `${opts.rotate}�`);
      if (opts.flipH) add(faRightLeft, t('workflows.fields.flipH'));
      if (opts.flipV) add(faRightLeft, t('workflows.fields.flipV'));
      if (opts.videoFilters?.length) add(faFilter, `${t('workflows.fields.videoFilters')}: ${opts.videoFilters.length}`);
    } else if (node.data.kind === WORKFLOW_KIND.EXTRACT_AUDIO) {
      if (opts.audioCodec) add(faMusic, opts.audioCodec);
      if (opts.audioBitrate) add(faGaugeHigh, opts.audioBitrate);
    } else if (node.data.kind === WORKFLOW_KIND.CUT) {
      if (opts.startTime) add(faClock, `${t('workflows.fields.startTime')}: ${opts.startTime}`);
      if (opts.endTime) add(faClock, `${t('workflows.fields.endTime')}: ${opts.endTime}`);
      if (opts.duration) add(faClock, `${t('workflows.fields.duration')}: ${opts.duration}`);
      if (opts.audio === false) add(faVolumeXmark, `${t('workflows.fields.includeAudio')}: off`);
    } else if (node.data.kind === WORKFLOW_KIND.REMUX) {
      if (opts.map?.length) add(faLink, `${t('workflows.fields.map')}: ${opts.map.length}`);
      if (opts.additionalInputs?.length)
        add(faFile, `${t('workflows.fields.additionalInputs', { defaultValue: 'Inputs' })}: ${opts.additionalInputs.length}`);
      if (opts.copyChapters) add(faCopy, t('workflows.fields.copyChapters'));
      if (opts.chaptersFile) add(faFile, t('workflows.fields.chaptersFile'));
      if (opts.audioSyncSeconds !== undefined) add(faClock, `${t('workflows.fields.audioSyncSeconds')}: ${opts.audioSyncSeconds}`);
      if (opts.videoFilters?.length) add(faFilter, `${t('workflows.fields.videoFilters')}: ${opts.videoFilters.length}`);
    } else if (node.data.kind === WORKFLOW_KIND.DEMUX) {
      if (opts.map?.length) add(faLink, `${t('workflows.fields.map')}: ${opts.map.length}`);
      if (opts.videoCodec) add(faFilm, `${t('workflows.fields.videoCodec')}: ${opts.videoCodec}`);
      if (opts.audioCodec) add(faMusic, `${t('workflows.fields.audioCodec')}: ${opts.audioCodec}`);
      if (opts.subtitleCodec) add(faClosedCaptioning, `${t('workflows.fields.subtitleCodec')}: ${opts.subtitleCodec}`);
      if (opts.audioFilters?.length || opts.demuxSplitChannels?.length) add(faScissors, t('demux.splitChannels'));
      if (opts.videoFilters?.length) add(faFilter, `${t('workflows.fields.videoFilters')}: ${opts.videoFilters.length}`);
    } else if (node.data.kind === WORKFLOW_KIND.COMPRESS_IMAGE) {
      if (opts.videoCodec) add(faImage, opts.videoCodec);
      if (opts.qscale !== undefined) add(faGears, `q=${opts.qscale}`);
      if (opts.scale) add(faRulerCombined, opts.scale);
      if (opts.keepAspectRatio) add(faRulerCombined, t('workflows.fields.keepAspectRatio'));
    }
    if (details.length === 0) add(faMicrochip, t('workflows.nodeMissingBackend'));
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
        {(() => {
          const detailChips = (
            <NodeDetailList data-testid="workflow-node-details">
              {details.map((detail, idx) => {
                const chip = (
                  <NodePropertyChip>
                    <NodePropertyIcon>
                      <FontAwesomeIcon icon={detail.icon} />
                    </NodePropertyIcon>
                    <NodePropertyLabel>{detail.text}</NodePropertyLabel>
                  </NodePropertyChip>
                );
                return detail.tooltip ? (
                  <Tooltip key={`${detail.text}-${idx}`} title={detail.tooltip} placement="top" arrow>
                    {chip}
                  </Tooltip>
                ) : (
                  <span key={`${detail.text}-${idx}`}>{chip}</span>
                );
              })}
            </NodeDetailList>
          );
          if (showVideoImagePreview || showAudioPreview) {
            return (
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
                <NodePreviewDetails>{detailChips}</NodePreviewDetails>
              </NodePreviewRow>
            );
          }
          return detailChips;
        })()}
        {data.issueCodes.length > 0 && (
          <Tooltip title={data.issueMessages?.length ? data.issueMessages.join('\n') : data.issueCodes.join(', ')} placement="top" arrow>
            <IssueCode data-testid="workflow-node-issue">{data.issueMessages?.[0] ?? data.issueCodes.join(', ')}</IssueCode>
          </Tooltip>
        )}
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
