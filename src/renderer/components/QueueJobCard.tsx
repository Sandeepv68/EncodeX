/**
 * @fileoverview Single job card in the batch queue list.
 *
 * Renders one conversion job as an outlined card showing the input filename
 * (with a preview thumbnail for image/video inputs), its queue status as a
 * colored chip, the output path, an in-card progress bar while running, and
 * any error text. Per-job actions include removing the job, revealing its
 * output in the OS file manager, copying the output path, drag-and-drop
 * reordering of queued jobs (via a grip handle), and (for failed jobs)
 * retrying.
 *
 * Status colors map QUEUE_STATUS values to MUI chip colors (queued = warning,
 * running = primary, done = success, error = error). A running job whose queue
 * is paused additionally shows a warning "paused" chip next to the status chip.
 * The progress bar is wrapped in an ErrorBoundary so a renderer failure in one
 * card never breaks the queue list.
 *
 * The default export wires the card into @dnd-kit's sortable context so QUEUED
 * jobs can be reordered by dragging the grip handle (non-queued jobs are not
 * draggable). The exported {@link QueueJobCardContent} is the presentational
 * body reused by the drag overlay preview.
 *
 * Props (see {@link QueueJobCardProps}):
 *  - job: the QueueJob to display.
 *  - progress: optional live ConversionProgress snapshot (time/speed/eta).
 *  - onRemove: callback invoked with the job id when the user removes it.
 *  - onRetry: callback invoked with the failed job when retrying.
 *  - dragOverlay: renders a static clone for the drag overlay (no sortable
 *    wiring, no drag handle).
 *
 * Every card has a chevron toggle that expands an MUI Collapse panel with the
 * full error (when present), a compact summary of the encoding options
 * (codecs, bitrates, scale, hwaccel, ...), the transcoder, and the creation
 * timestamp.
 *
 * Thumbnails are lazy: the expensive preview IPC call (which spawns ffmpeg for
 * videos) is deferred until the card scrolls near the viewport via
 * {@link useLazyThumbnail}, so large queues only pay for previews the user can
 * actually see. Once a thumbnail is generated it is cached per input path for
 * the whole session and re-seeded synchronously on remount, so remounting a
 * card — during drags, reordering, or page navigation — shows the thumbnail
 * instantly and never regenerates it.
 */

import { memo, useState } from 'react';
import { Collapse, IconButton, TableBody, TableRow, Tooltip, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  faTrashCan,
  faRotateRight,
  faFolderOpen,
  faCopy,
  faGripVertical,
  faChevronUp,
  faChevronDown,
  faPencil,
  faSliders,
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { ErrorBoundary } from './ErrorBoundary';
import EllipsisTooltip from './EllipsisTooltip';
import ProgressBar from './ProgressBar';
import type { DragHandleProps, QueueJobCardProps } from './types';
import type { ConversionOptions } from '../../shared/types';
import { QUEUE_STATUS } from '../../shared/media-options';
import { notify } from '../utils/notify';
import { recordAnalyticsEvent } from '../../shared/analytics/AnalyticsService';
import { createAnalyticsEvent } from '../../shared/analytics/events';
import { useLazyThumbnail } from '../hooks/useLazyThumbnail';
import { basename } from '../utils/path-utils';
import { statusChipColor } from '../utils/queue-job-utils';
import {
  JobCard,
  CardBody,
  CardContent,
  ThumbWrap,
  ThumbImg,
  CardHeaderRow,
  JobNameText,
  JobTitleWrapper,
  CustomizedIconButton,
  StatusChip,
  CardActionsStack,
  DragHandleButton,
  DetailsBox,
  DetailsTable,
  DetailsCellLabel,
  DetailsCellValue,
  DetailsSectionCell,
  DetailsPath,
} from '../styles/QueueJobCard.styles';

/**
 * Presentational body of a batch queue job card.
 *
 * Renders everything except the sortable wiring: thumbnail, header row
 * (filename, status chip, drag handle, actions), progress bar, error text, and
 * the expandable details panel. Shared between the live card and the drag
 * overlay clone (see {@link QueueJobCard}).
 * @param {QueueJobCardProps & { handleProps?: DragHandleProps }} props - Props.
 * @returns {JSX.Element} The card body.
 */
export function QueueJobCardContent({
  job,
  progress,
  onRemove,
  onRetry,
  onEditOptions,
  editLocked,
  customized,
  dragOverlay,
  handleProps,
}: QueueJobCardProps & { handleProps?: DragHandleProps }) {
  const { t } = useTranslation();

  /**
   * True while the expandable details panel is shown.
   * @type {[boolean, React.Dispatch<React.SetStateAction<boolean>>]}
   */
  const [expanded, setExpanded] = useState(false);

  /**
   * Lazy preview thumbnail of the job's input (video frame or scaled image)
   * together with the ref that marks the card as visible. The thumbnail is
   * fetched once the card scrolls near the viewport and reused from the
   * session cache on remount.
   * @type {{ thumbnail: string | null; anchorRef: React.RefObject<HTMLDivElement | null> }}
   */
  const { thumbnail, anchorRef } = useLazyThumbnail(job.input);

  /**
   * Builds the compact label/value rows summarizing a job's encoding options.
   * Only options that are actually set on the job are listed, so the summary
   * stays short; booleans render as Yes/No.
   * @param {ConversionOptions} options - The job's conversion options.
   * @returns {{label: string, value: string}[]} The ordered summary rows.
   */
  const buildOptionRows = (options: ConversionOptions): { label: string; value: string }[] => {
    const rows: { label: string; value: string }[] = [];
    const yes = t('batchQueue.yes');
    const no = t('batchQueue.no');
    if (options.videoCodec) rows.push({ label: t('batchQueue.optionVideoCodec'), value: options.videoCodec });
    if (options.audioCodec) rows.push({ label: t('batchQueue.optionAudioCodec'), value: options.audioCodec });
    if (options.videoBitrate) rows.push({ label: t('batchQueue.optionVideoBitrate'), value: options.videoBitrate });
    if (options.audioBitrate) rows.push({ label: t('batchQueue.optionAudioBitrate'), value: options.audioBitrate });
    if (options.qscale !== undefined) rows.push({ label: t('batchQueue.optionQscale'), value: String(options.qscale) });
    if (options.scale) rows.push({ label: t('batchQueue.optionScale'), value: options.scale });
    if (options.pixelFormat) rows.push({ label: t('batchQueue.optionPixelFormat'), value: options.pixelFormat });
    if (options.startTime || options.endTime) {
      rows.push({ label: t('batchQueue.optionTrim'), value: [options.startTime, options.endTime].filter(Boolean).join(' \u2192 ') });
    }
    if (options.duration) rows.push({ label: t('batchQueue.optionDuration'), value: options.duration });
    if (options.copy !== undefined) rows.push({ label: t('batchQueue.optionCopy'), value: options.copy ? yes : no });
    if (options.audio !== undefined) rows.push({ label: t('batchQueue.optionAudio'), value: options.audio ? yes : no });
    if (options.hardwareAcceleration !== undefined) {
      rows.push({ label: t('batchQueue.optionHwaccel'), value: options.hardwareAcceleration ? yes : no });
    }
    if (options.hwaccelMode) rows.push({ label: t('batchQueue.optionHwaccelMode'), value: options.hwaccelMode });
    return rows;
  };

  /**
   * Reveals the job's output file in the OS file manager via the main process.
   * @returns {Promise<void>} Resolves once the reveal request is issued.
   */
  const handleReveal = async () => {
    await window.electronAPI.revealFile(job.output);
    recordAnalyticsEvent(createAnalyticsEvent('batch_job_reveal_in_folder', {}));
  };

  /**
   * Copies the job's output path to the clipboard and confirms via a toast.
   * @returns {Promise<void>} Resolves once the path is copied (or fails).
   */
  const handleCopyPath = async () => {
    await navigator.clipboard.writeText(job.output);
    notify.success('toast.pathCopied');
    recordAnalyticsEvent(createAnalyticsEvent('batch_job_path_copied', {}));
  };

  const optionRows = buildOptionRows(job.options);
  const detailsLabel = expanded ? t('batchQueue.collapseDetails') : t('batchQueue.expandDetails');

  return (
    <>
      <CardBody ref={anchorRef}>
        {thumbnail && (
          <ThumbWrap>
            <ThumbImg src={thumbnail} alt="" data-testid="queue-job-thumbnail" />
          </ThumbWrap>
        )}
        <CardContent>
          <CardHeaderRow>
            <JobTitleWrapper>
              <EllipsisTooltip title={job.input}>
                <JobNameText variant="body2">{basename(job.input)}</JobNameText>
              </EllipsisTooltip>
            </JobTitleWrapper>
            <CardActionsStack direction="row" spacing={1}>
              {job.status === QUEUE_STATUS.QUEUED && handleProps && !dragOverlay && !expanded && (
                <Tooltip title={t('batchQueue.dragHandle')}>
                  <DragHandleButton
                    size="small"
                    aria-label={t('batchQueue.dragHandle')}
                    {...handleProps.attributes}
                    {...handleProps.listeners}
                  >
                    <FontAwesomeIcon icon={faGripVertical} />
                  </DragHandleButton>
                </Tooltip>
              )}
              {job.status === QUEUE_STATUS.QUEUED && onEditOptions && (
                <Tooltip title={editLocked ? t('batchQueue.optionsLocked') : t('batchQueue.editOptions')}>
                  <span>
                    <IconButton
                      size="small"
                      aria-label={t('batchQueue.editOptions')}
                      disabled={editLocked}
                      onClick={() => onEditOptions(job)}
                    >
                      <FontAwesomeIcon icon={faPencil} />
                    </IconButton>
                  </span>
                </Tooltip>
              )}
              {customized && (
                <Tooltip title={t('batchQueue.jobCustomized')}>
                  <CustomizedIconButton size="small" aria-label={t('batchQueue.jobCustomized')} color="primary">
                    <FontAwesomeIcon icon={faSliders} />
                  </CustomizedIconButton>
                </Tooltip>
              )}
              <StatusChip label={job.status} color={statusChipColor(job.status)} variant="outlined" />
              {job.status === QUEUE_STATUS.RUNNING && job.paused && (
                <StatusChip label={t('batchQueue.paused')} color="info" variant="outlined" data-testid="queue-job-paused-badge" />
              )}
              {job.status === QUEUE_STATUS.ERROR && onRetry && (
                <Tooltip title={t('batchQueue.retry')}>
                  <IconButton size="small" aria-label={t('batchQueue.retry')} onClick={() => onRetry(job)}>
                    <FontAwesomeIcon icon={faRotateRight} />
                  </IconButton>
                </Tooltip>
              )}
              <Tooltip title={t('batchQueue.revealInFolder')}>
                <IconButton size="small" aria-label={t('batchQueue.revealInFolder')} onClick={handleReveal}>
                  <FontAwesomeIcon icon={faFolderOpen} />
                </IconButton>
              </Tooltip>
              <Tooltip title={t('batchQueue.copyPath')}>
                <IconButton size="small" aria-label={t('batchQueue.copyPath')} onClick={handleCopyPath}>
                  <FontAwesomeIcon icon={faCopy} />
                </IconButton>
              </Tooltip>
              <Tooltip title={detailsLabel}>
                <IconButton size="small" aria-label={detailsLabel} aria-expanded={expanded} onClick={() => setExpanded((prev) => !prev)}>
                  <FontAwesomeIcon icon={expanded ? faChevronUp : faChevronDown} />
                </IconButton>
              </Tooltip>
              <Tooltip title={t('batchQueue.remove')}>
                <IconButton size="small" color="error" aria-label={t('batchQueue.remove')} onClick={() => onRemove(job.id)}>
                  <FontAwesomeIcon icon={faTrashCan} />
                </IconButton>
              </Tooltip>
            </CardActionsStack>
          </CardHeaderRow>
          {job.status === QUEUE_STATUS.RUNNING && (
            <ErrorBoundary fallback={null}>
              <ProgressBar
                percent={job.progress}
                time={progress?.time}
                speed={progress?.speed}
                eta={progress?.eta}
                paused={job.paused}
                shadowed
              />
            </ErrorBoundary>
          )}
          <Typography variant="caption" color="text.secondary" data-testid="queue-job-output-summary">
            {`${t('batchQueue.detailsOutput')}: ${basename(job.output)}`}
          </Typography>
          {job.error && !expanded && (
            <Typography variant="caption" color="error">
              {job.error}
            </Typography>
          )}
        </CardContent>
      </CardBody>
      <Collapse in={expanded} unmountOnExit>
        <DetailsBox>
          <DetailsTable>
            <TableBody>
              <TableRow>
                <DetailsCellLabel>{t('batchQueue.detailsOutput')}</DetailsCellLabel>
                <DetailsCellValue>
                  <DetailsPath>{job.output}</DetailsPath>
                </DetailsCellValue>
              </TableRow>
              {job.error && (
                <TableRow>
                  <DetailsCellLabel>{t('batchQueue.detailsError')}</DetailsCellLabel>
                  <DetailsCellValue color="error">{job.error}</DetailsCellValue>
                </TableRow>
              )}
              {optionRows.length > 0 && (
                <>
                  <TableRow>
                    <DetailsSectionCell colSpan={2}>{t('batchQueue.detailsOptions')}</DetailsSectionCell>
                  </TableRow>
                  {optionRows.map((row) => (
                    <TableRow key={row.label}>
                      <DetailsCellLabel>{row.label}</DetailsCellLabel>
                      <DetailsCellValue>{row.value}</DetailsCellValue>
                    </TableRow>
                  ))}
                  <TableRow>
                    <DetailsCellLabel>{t('batchQueue.detailsTranscoder')}</DetailsCellLabel>
                    <DetailsCellValue>{job.transcoder}</DetailsCellValue>
                  </TableRow>
                </>
              )}
              <TableRow>
                <DetailsCellLabel>{t('batchQueue.detailsCreatedAt')}</DetailsCellLabel>
                <DetailsCellValue>{new Date(job.createdAt).toLocaleString()}</DetailsCellValue>
              </TableRow>
            </TableBody>
          </DetailsTable>
        </DetailsBox>
      </Collapse>
    </>
  );
}

/**
 * Renders a single batch queue job card as a dnd-kit sortable item.
 *
 * QUEUED jobs expose a grip handle that starts a drag (pointer or keyboard);
 * non-queued jobs are sortable items but not draggable, so they act as static
 * drop targets. While dragging, the source card is faded out and the floating
 * preview is provided by the parent's DragOverlay.
 *
 * The card is memoized: the queue re-renders on every progress tick, and only
 * the card of the running job has new props. It also reads the drag state from
 * a prop rather than from the drag context, because the context changes on
 * every pointer move and would re-render every card in the list.
 * @param {QueueJobCardProps} props - Component props.
 * @returns {JSX.Element} The sortable job card.
 */
const QueueJobCard = memo(function QueueJobCard({
  job,
  progress,
  onRemove,
  onRetry,
  onEditOptions,
  editLocked,
  customized,
  dragActive = false,
}: QueueJobCardProps) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useSortable({
    id: job.id,
    disabled: job.status !== QUEUE_STATUS.QUEUED,
  });

  return (
    <JobCard
      ref={setNodeRef}
      data-testid={`queue-job-card-${job.id}`}
      $status={job.status}
      $transform={CSS.Transform.toString(transform)}
      $dragActive={dragActive}
      $dragging={isDragging}
      variant="outlined"
    >
      <QueueJobCardContent
        job={job}
        progress={progress}
        onRemove={onRemove}
        onRetry={onRetry}
        onEditOptions={onEditOptions}
        editLocked={editLocked}
        customized={customized}
        handleProps={{ attributes, listeners }}
      />
    </JobCard>
  );
});

export default QueueJobCard;
