/**
 * @fileoverview Type definitions for renderer components.
 * Defines prop shapes and shared types used across the component layer.
 */

import type { ComponentProps, MouseEvent, ReactNode, Ref, RefObject, ReactElement } from 'react';
import type { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import type { Skeleton } from '@mui/material';
import type { DraggableAttributes } from '@dnd-kit/core';
import type { useSortable } from '@dnd-kit/sortable';
import type { SimpleIcon } from 'simple-icons';
import type {
  AppError,
  ConversionOptions,
  ConversionProgress,
  ConversionProfile,
  EncoderType,
  MediaInfo,
  MediaStreamInfo,
  MuxQueueJob,
  QueueJob,
  ThumbnailStrip,
  TranscoderType,
  WaveformData,
  WhenDoneAction,
} from '../../shared/types';
import type { AIProviderId } from '../../shared/ai/types';
import type { OnboardingGoal } from '../../shared/analytics/events';
import type { HistoryEntry } from '../../shared/history/types';
import type { ConvertPanelId, ConvertPanelWidths, HistoryLoadState, HistoryQuery } from '../stores/types';
import type { TooltipProps } from '@mui/material/Tooltip';
import type { BatchEncodingValues } from '../utils/types';
import type { DashboardCardSpec } from '../pages/types';

/**
 * Which navigation blip the job popover currently describes.
 * @typedef {null | 'convert' | 'audio' | 'cut' | 'batch' | 'workflow'} NavBlipId
 */
export type NavBlipId = null | 'convert' | 'audio' | 'cut' | 'batch' | 'workflow';

/**
 * Progress subset rendered inside the navigation job popover, matching the
 * shared ProgressData / TaskProgress shapes used by the conversion stores.
 * @interface NavJobProgress
 * @property {number} percent - Completion percentage (clamped to 0-100 by ProgressBar).
 * @property {string} time - Current output timestamp.
 * @property {string} speed - Speed relative to realtime (e.g. '3.5x').
 * @property {string} eta - Estimated remaining time.
 */
export interface NavJobProgress {
  percent: number;
  time: string;
  speed: string;
  eta: string;
}

/**
 * Resolved content for the navigation job popover, computed by the caller
 * (AppDrawer) from the active blip's store so the popover stays presentational.
 * @interface NavJobPopoverContent
 * @property {string} title - Localized page label (e.g. 'Convert').
 * @property {string} status - Localized status line (e.g. 'Converting' or a queue summary).
 * @property {string} fileName - Source file basename, or '' when none is available.
 * @property {NavJobProgress | null} progress - Live job progress, or null when the
 *   job is starting.
 * @property {boolean} [paused] - Whether the running job is paused.
 */
export interface NavJobPopoverContent {
  title: string;
  status: string;
  fileName: string;
  progress: NavJobProgress | null;
  paused?: boolean;
  /** Absolute path of the job's input file, used to resolve its thumbnail. */
  input?: string;
  /** Stable identity of the currently shown job, used to key the progress bar so
   *  it resets to zero (fresh start) when the displayed job changes instead of
   *  animating backward from a finished job's 100%. Falls back to `input`. */
  jobId?: string;
  /** Configured batch concurrency when greater than 1, shown as a small badge
   *  so the user can see at a glance that several jobs run in parallel. */
  parallel?: number;
  /** Absolute input paths of further pending jobs, shown as an overlapping
   *  thumbnail pile below the progress bar (batch queue only). */
  pendingThumbnails?: string[];
}

/** Identifier for a selectable tab in the navigation job popover. */
export type NavJobPopoverTabId = 'general' | 'mux';

/**
 * Describes a selectable tab in the navigation job popover.
 * @interface NavJobPopoverTab
 * @property {NavJobPopoverTabId} id - Tab identifier.
 * @property {string} label - Localized tab label.
 * @property {number} count - Badge count shown next to the tab label.
 * @property {NavJobPopoverContent} content - Popover content displayed when the tab is active.
 */
export interface NavJobPopoverTab {
  id: NavJobPopoverTabId;
  label: string;
  count: number;
  content: NavJobPopoverContent;
}

/**
 * Minimal queue job shape used to derive batch popover content.
 * @interface NavJobQueueJob
 * @property {string} id - Stable job identifier.
 * @property {string} input - Absolute source file path for the job.
 * @property {string} status - Current queue status value.
 * @property {number} progress - Completion percentage for the job.
 * @property {boolean} [paused] - Whether the job is currently paused.
 */
export interface NavJobQueueJob {
  id: string;
  input: string;
  status: string;
  progress: number;
  paused?: boolean;
}

/**
 * Props for the navigation blip job popover.
 * @interface NavJobPopoverProps
 * @property {NavBlipId} active - The active blip id, or null when closed.
 * @property {HTMLElement | null} anchorEl - The nav row the popover pins to.
 * @property {() => void} onClose - Closes the popover (Escape / focus-out).
 * @property {NavJobPopoverContent | null} content - Resolved popover content, or
 *   null when nothing should render.
 * @property {() => void} [onMouseEnter] - Forwarded to the popover paper; the
 *   host uses it to cancel a pending close while the cursor rests on the card.
 * @property {() => void} [onMouseLeave] - Forwarded to the popover paper; the
 *   host uses it to schedule a close when the cursor leaves the card.
 * @property {() => void} [onFocus] - Forwarded to the popover paper; the host
 *   uses it to cancel a pending close when focus moves into the card.
 * @property {() => void} [onClick] - Forwarded to the popover paper; the host
 *   uses it to cancel a pending close when a non-focusable part is clicked.
 */
export interface NavJobPopoverProps {
  active: NavBlipId;
  anchorEl: HTMLElement | null;
  onClose: () => void;
  content: NavJobPopoverContent | null;
  tabs?: NavJobPopoverTab[] | null;
  defaultTab?: NavJobPopoverTabId;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
  onFocus?: () => void;
  onClick?: () => void;
}

/**
 * Props for the application navigation drawer.
 * @interface AppDrawerProps
 */
export interface AppDrawerProps {
  isMobile: boolean;
  onNavigate: () => void;
  condensed: boolean;
  onToggleCondense: () => void;
}

/**
 * Props for the audio stream summary component.
 * @interface AudioStreamInfoProps
 */
export interface AudioStreamInfoProps {
  streams: MediaStreamInfo[];
}

/**
 * Props for the batch conversion controls.
 * @interface BatchControlsProps
 */
export interface BatchControlsProps {
  operation: string;
  onOperationChange: (operation: string) => void;
  transcoderRef: RefObject<TranscoderType>;
  suffixRef: RefObject<string>;
  onAddFiles: () => void;
  onAddFolder: () => void;
  onCancelAll: () => void;
  onClearCompleted: () => void;
  hasCompleted: boolean;
  concurrency: number;
  onConcurrencyChange: (concurrency: number) => void;
  paused: boolean;
  onPause: () => void;
  onResume: () => void;
  hasRunning: boolean;
  hasQueued: boolean;
  onStart: () => void;
  hasActive: boolean;
  outputDir: string;
  onOutputDirChange: (dir: string) => void;
  onBrowseDir: () => void;
  overwrite: boolean;
  onOverwriteChange: (overwrite: boolean) => void;
  onExport: () => void;
  onImport: () => void;
  /**
   * Whether the hardware-acceleration info alert should be shown inside the
   * controls box. Dismissal state is tracked by the shared dismissed-alerts
   * store.
   */
  hardwareAccelAlert?: boolean;
}

/**
 * Props for the global (all-queues) options bar.
 * @interface GlobalQueueOptionsProps
 */
export interface GlobalQueueOptionsProps {
  /** Power action performed when a queue drains ('none' leaves the machine alone). */
  whenDone: WhenDoneAction;
  /** Fired with the new action whenever the selection changes. */
  onWhenDoneChange: (action: WhenDoneAction) => void;
}

/**
 * A single decoded video frame held in the player frame buffer.
 * @interface BufferedFrame
 */
export interface BufferedFrame {
  data: Uint8Array;
  width: number;
  height: number;
  pts: number;
}

/**
 * Props for the batch encoding options panel.
 * @interface BatchEncodingPanelProps
 * @property {string} operation - The selected batch operation value; the panel
 *   shows video controls for 'transcode', audio controls for 'extract_audio',
 *   and image controls (format/quality/scale) for 'compress_image'.
 * @property {string} videoCodec - Selected video encoder name.
 * @property {string} audioCodec - Selected audio encoder name.
 * @property {string} container - Selected output container/format extension; ''
 *   means keep the source file's extension.
 * @property {string} videoBitrate - Target video bitrate ('' = encoder default).
 * @property {string} audioBitrate - Target audio bitrate ('' = encoder default).
 * @property {string} quality - Image compression quality 1-31 ('' = encoder default).
 * @property {string} scale - Output resolution as WIDTHxHEIGHT ('' = original).
 * @property {string} rotate - Output rotation angle ('' | '90' | '180' | '270').
 * @property {boolean} flipH - Whether to mirror horizontally.
 * @property {boolean} flipV - Whether to mirror vertically.
 * @property {string} pixelFormat - Output pixel format (e.g. 'yuv420p').
 * @property {string[]} videoFilters - Ordered video-filter chain entries shown
 *   for 'transcode'; each entry is an FFmpeg filter expression.
 * @property {boolean} [optionsLocked] - Whether the batch is running, locking the
 *   options; shows the options-locked warning alert inside the panel.
 * @property {boolean} [optionsEditable] - Whether queued jobs allow their options
 *   to be changed; shows the options-editable info alert inside the panel.
 * @property {(value: string) => void} onVideoCodecChange - Fired on video codec change.
 * @property {(value: string) => void} onAudioCodecChange - Fired on audio codec change.
 * @property {(value: string) => void} onContainerChange - Fired on container change.
 * @property {(value: string) => void} onVideoBitrateChange - Fired on video bitrate change.
 * @property {(value: string) => void} onAudioBitrateChange - Fired on audio bitrate change.
 * @property {(value: string) => void} onQualityChange - Fired on quality change.
 * @property {(value: string) => void} onScaleChange - Fired on scale change.
 * @property {(value: string) => void} onRotateChange - Fired on rotation change.
 * @property {(value: boolean) => void} onFlipHChange - Fired on horizontal-mirror change.
 * @property {(value: boolean) => void} onFlipVChange - Fired on vertical-mirror change.
 * @property {(value: string) => void} onPixelFormatChange - Fired on pixel format change.
 * @property {(value: string[]) => void} onVideoFiltersChange - Fired when the
 *   ordered video-filter chain is replaced.
 */
export interface BatchEncodingPanelProps {
  operation: string;
  videoCodec: string;
  audioCodec: string;
  container: string;
  videoBitrate: string;
  audioBitrate: string;
  quality: string;
  scale: string;
  rotate: string;
  flipH: boolean;
  flipV: boolean;
  pixelFormat: string;
  videoFilters: string[];
  optionsLocked?: boolean;
  optionsEditable?: boolean;
  onVideoCodecChange: (value: string) => void;
  onAudioCodecChange: (value: string) => void;
  onContainerChange: (value: string) => void;
  onVideoBitrateChange: (value: string) => void;
  onAudioBitrateChange: (value: string) => void;
  onQualityChange: (value: string) => void;
  onScaleChange: (value: string) => void;
  onRotateChange: (value: string) => void;
  onFlipHChange: (value: boolean) => void;
  onFlipVChange: (value: boolean) => void;
  onPixelFormatChange: (value: string) => void;
  onVideoFiltersChange: (value: string[]) => void;
  onApplyProfile?: (profile: ConversionProfile) => void;
}

/**
 * Props for the codec selection dropdown.
 * @interface CodecSelectProps
 */
export interface CodecSelectProps {
  type: 'video' | 'audio';
  value: string;
  onChange: (value: string) => void;
  encoderType?: EncoderType;
  id?: string;
  ariaLabel?: string;
  testId?: string;
}

/**
 * Props for the confirmation dialog.
 * @interface ConfirmDialogProps
 */
export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  onClose: () => void;
  onConfirm: () => void;
}

/**
 * A single per-file selection made in the batch add review dialog.
 * @interface QueueAddReviewSelection
 * @property {string} file - Absolute path of the source file.
 * @property {string} operation - The batch operation chosen for this file
 *   (one of the BATCH_OPERATIONS values).
 */
export interface QueueAddReviewSelection {
  file: string;
  operation: string;
}

/**
 * Props for the batch add review dialog.
 * @interface QueueAddReviewDialogProps
 * @property {boolean} open - Whether the dialog is shown.
 * @property {string[]} files - Absolute paths of the files to review; each is
 *   rendered as a row with its own operation dropdown.
 * @property {string} defaultOperation - Operation value pre-filled on every row
 *   (the current toolbar operation).
 * @property {(selections: QueueAddReviewSelection[]) => void} onConfirm - Fired
 *   with one selection per file when the user confirms.
 * @property {() => void} onCancel - Fired when the dialog is dismissed without
 *   confirming.
 */
export interface QueueAddReviewDialogProps {
  open: boolean;
  files: string[];
  defaultOperation: string;
  onConfirm: (selections: QueueAddReviewSelection[]) => void;
  onCancel: () => void;
}

/**
 * Kind of drag interaction currently active on the timeline.
 * @typedef {string} DragKind
 */
export type DragKind = 'playhead' | 'start' | 'end' | 'move' | 'scrub';

/**
 * Props for the ellipsis tooltip component.
 * @interface EllipsisTooltipProps
 */
export interface EllipsisTooltipProps {
  title: string;
  children: ReactElement<{ ref?: Ref<HTMLElement> }>;
}

/**
 * Props for the disabled-safe tooltip component.
 *
 * `placement` is optional rather than required because most call sites do not
 * set it, and MUI already defaults it; making it required would push
 * `placement="bottom"` noise into every one of them.
 * @interface TooltipIfEnabledProps
 */
export interface TooltipIfEnabledProps {
  title: TooltipProps['title'];
  placement?: TooltipProps['placement'];
  children: ReactElement;
}

/**
 * Props for the dismissible error banner.
 * @interface ErrorBannerProps
 */
export interface ErrorBannerProps {
  error: AppError | null;
  onClose?: () => void;
}

/**
 * Props for the error boundary wrapper.
 * @interface ErrorBoundaryProps
 */
export interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
}

/**
 * Internal state of the error boundary.
 * @interface ErrorBoundaryState
 */
export interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

/**
 * Props for the drag-and-drop file zone.
 * @interface FileDropZoneProps
 */
export interface FileDropZoneProps {
  onFileSelect: (path: string) => void;
  label?: string;
  accept?: string;
}

/**
 * Props for the shared labeled form field wrapper.
 * @interface FormFieldProps
 * @property {string} label - Field label text rendered as a real `<label>`.
 * @property {string} [hint] - Optional tooltip text shown next to the label.
 * @property {boolean} [required] - When true an `aria-hidden` required marker
 *   (`*`) is rendered after the label without breaking exact text queries.
 * @property {string} [error] - Optional error message shown as an error helper
 *   line below the control.
 * @property {string} [helperText] - Optional helper text shown below the control
 *   (a single space can be used to reserve a helper line).
 * @property {string} [htmlFor] - Optional explicit control id; defaults to a
 *   `useId`-generated id used for label↔input association.
 * @property {string} [testId] - Test id applied to the wrapping box.
 * @property {(id: string) => ReactNode} children - Render-prop receiving the
 *   control id so the caller can wire `id` onto the actual input.
 */
export interface FormFieldProps {
  label: string;
  hint?: string;
  required?: boolean;
  error?: string;
  helperText?: string;
  htmlFor?: string;
  testId?: string;
  children: (id: string) => ReactNode;
}

/**
 * Props for the file path input with browse button.
 * @interface FilePathFieldProps
 */
export interface FilePathFieldProps {
  label: string;
  value: string;
  placeholder: string;
  buttonLabel: string;
  onBrowse: () => void;
  onChange?: (value: string) => void;
  onBlur?: () => void;
  error?: string;
  hint?: string;
  required?: boolean;
  testId?: string;
}

/**
 * Props for the shared media preview thumbnail box.
 * @interface MediaPreviewProps
 * @property {string | null} imageSrc - Data URL of the preview thumbnail, or
 *   null while loading (no `<img>` is rendered then).
 * @property {string} alt - Alt text for the preview image (the source file name).
 * @property {string} removeLabel - Accessible label for the remove button.
 * @property {string} testId - Test id applied to the wrapping preview box.
 * @property {string} removeTestId - Test id applied to the remove button.
 * @property {'square' | 'wide'} [variant] - Aspect of the thumbnail: 'square'
 *   (96x96, used for images) or 'wide' (160x90, used for videos).
 * @property {() => void} onRemove - Fired when the remove button is clicked.
 * @property {ReactNode} children - Info content rendered beside the thumbnail.
 */
export interface MediaPreviewProps {
  imageSrc: string | null;
  alt: string;
  removeLabel: string;
  testId: string;
  removeTestId: string;
  variant?: 'square' | 'wide';
  onRemove: () => void;
  children: ReactNode;
}

/**
 * Props for the media file summary grid.
 * @interface FileSummaryProps
 */
export interface FileSummaryProps {
  info: MediaInfo;
  compact?: boolean;
}

/**
 * A single label/value row rendered by the file summary.
 * @interface SummaryRow
 */
export interface SummaryRow {
  label: string;
  value: string;
  size: { xs: number; sm?: number; md?: number; lg?: number };
}

/**
 * A grouped selectable option.
 * @interface GroupedOption
 */
export interface GroupedOption {
  value: string;
  label: string;
  group: string;
}

/**
 * Props for the grouped select dropdown.
 * @interface GroupedSelectProps
 */
export interface GroupedSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: readonly GroupedOption[];
  groupIcons: Record<string, IconDefinition>;
  id?: string;
  ariaLabel?: string;
  testId?: string;
}

/**
 * Props for the info tooltip icon.
 * @interface InfoTooltipProps
 */
export interface InfoTooltipProps {
  title: string;
}

/**
 * Props for the reusable detached-logs action button.
 * @interface ViewLogsButtonProps
 * @property {boolean} [iconOnly] - Renders a compact icon button instead of a
 *   labelled action button.
 */
export interface ViewLogsButtonProps {
  iconOnly?: boolean;
}

/**
 * Imperative handle exposed by the media player.
 * @interface MediaPlayerHandle
 */
export interface MediaPlayerHandle {
  seekTo: (time: number) => void;
}

/**
 * Props for the media player component.
 * @interface MediaPlayerProps
 */
export interface MediaPlayerProps {
  filePath: string;
  onTimeUpdate?: (time: number) => void;
  onDurationChange?: (duration: number) => void;
  onMediaInfo?: (info: MediaInfo) => void;
  onTogglePlay?: (playing: boolean) => void;
}

/**
 * Props for the page layout container.
 * @interface PageContainerProps
 */
export interface PageContainerProps {
  title: ReactNode;
  icon?: ReactNode;
  aside?: ReactNode;
  paper?: boolean;
  /**
   * When true, the page is constrained to the available viewport height instead
   * of growing with its content. Used by full-height pages (e.g. Copilot) so an
   * inner scroller owns the overflow and the composer stays pinned.
   */
  fill?: boolean;
  headerActions?: ReactNode;
  children: ReactNode;
}

/**
 * Props for the progress bar component.
 * @interface ProgressBarProps
 */
export interface ProgressBarProps {
  percent: number;
  time?: string;
  speed?: string;
  eta?: string;
  paused?: boolean;
  /** When true, the progress track is rendered with a soft resting shadow. */
  shadowed?: boolean;
  /** When true, only the progress track is rendered without the percentage
   *  and time/speed/ETA detail row. */
  minimal?: boolean;
}

/**
 * Props for a single job card in the batch queue.
 * @interface QueueJobCardProps
 * @property {QueueJob} job - The conversion job to display.
 * @property {ConversionProgress | null | undefined} [progress] - Latest live
 *   progress snapshot (time/speed/eta captions) for the running job.
 * @property {(id: string) => void} onRemove - Fired with the job id on remove.
 * @property {(job: QueueJob) => void} [onRetry] - Fired with the failed job when
 *   the retry action is used.
 * @property {(job: QueueJob) => void} [onEditOptions] - Fired with the QUEUED job
 *   when the edit-options action is used.
 * @property {boolean} [editLocked] - When true the edit-options action is
 *   disabled (the batch is already running) and a tooltip explains why.
 * @property {boolean} [customized] - When true the card shows a small marker
 *   indicating the job's options differ from the current panel values.
 * @property {boolean} [dragOverlay] - When true the card is rendered as a static
 *   clone for the drag overlay (no sortable wiring, no drag handle).
 */
export interface QueueJobCardProps {
  job: QueueJob;
  progress?: ConversionProgress | null;
  onRemove: (id: string) => void;
  onRetry?: (job: QueueJob) => void;
  onEditOptions?: (job: QueueJob) => void;
  editLocked?: boolean;
  customized?: boolean;
  dragOverlay?: boolean;
  /**
   * True while a drag is in progress anywhere in the list. The card reads it
   * from a prop instead of the drag context so that a drag does not re-render
   * every card on every pointer move.
   */
  dragActive?: boolean;
}

/**
 * Props for a single job card in the mux queue.
 * @interface MuxQueueJobCardProps
 * @property {MuxQueueJob} job - The mux queue job to display.
 * @property {ConversionProgress | null | undefined} [progress] - Latest live
 *   progress snapshot (time/speed/eta captions) for the running job.
 * @property {(id: string) => void} onRemove - Fired with the job id on remove.
 * @property {(job: MuxQueueJob) => void} [onRetry] - Fired with the failed job
 *   when the retry action is used.
 */
export interface MuxQueueJobCardProps {
  job: MuxQueueJob;
  progress?: ConversionProgress | null;
  onRemove: (id: string) => void;
  onRetry?: (job: MuxQueueJob) => void;
}

/**
 * Props for the mux queue panel.
 * @interface MuxQueuePanelProps
 * @property {RefObject<HTMLInputElement | null>} [searchRef] - Ref forwarded to
 *   the filename search input, so the page-level "focus search" shortcut can
 *   target the mux queue search while the mux tab is active.
 * @property {boolean} [condensed] - True while the mux tab is condensed: the
 *   queue toolbar collapses so only the filter row and the job list remain.
 */
export interface MuxQueuePanelProps {
  searchRef?: RefObject<HTMLInputElement | null>;
  condensed?: boolean;
}

/**
 * Props for the per-job encoding options dialog.
 * @interface QueueJobOptionsDialogProps
 * @property {boolean} open - Whether the dialog is shown.
 * @property {QueueJob | null} job - The job being edited; null hides the dialog.
 * @property {BatchEncodingValues} defaults - The page's current encoding field
 *   values, used to seed any field the job's options do not carry.
 * @property {(job: QueueJob, options: ConversionOptions, output: string) => void}
 *   onSave - Fired with the job, the built options, and the recomputed output
 *   path when the user confirms.
 * @property {() => void} onClose - Fired when the dialog is dismissed without
 *   saving.
 */
export interface QueueJobOptionsDialogProps {
  open: boolean;
  job: QueueJob | null;
  defaults: BatchEncodingValues;
  onSave: (job: QueueJob, options: ConversionOptions, output: string) => void;
  onClose: () => void;
}

/**
 * Props for the stream details panel.
 * @interface StreamDetailsProps
 */
export interface StreamDetailsProps {
  streams: MediaStreamInfo[];
  compact?: boolean;
}

/**
 * Props for the time input field.
 * @interface TimeFieldProps
 */
export interface TimeFieldProps {
  label: string;
  value: string;
  placeholder?: string;
  error?: string;
  hint?: string;
  formatHint?: string;
  required?: boolean;
  testId?: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
}

/**
 * Props for the video cutting timeline.
 * @interface VideoTimelineProps
 * @property {number} duration - Clip duration in seconds.
 * @property {number} currentTime - Current playhead time in seconds.
 * @property {number} start - Start (in) trim point in seconds.
 * @property {number} end - End (out) trim point in seconds.
 * @property {WaveformData | null} [waveform] - Waveform data for the audio track.
 * @property {ThumbnailStrip | null} [thumbnails] - Thumbnail strip data for the video track.
 * @property {boolean} [waveformLoading] - Shows a skeleton while true.
 * @property {boolean} [thumbnailsLoading] - Shows a skeleton while true.
 * @property {boolean} [audioEnabled] - Whether the audio track is retained in the cut.
 * @property {MediaStreamInfo | null} [videoStream] - Video stream summary bubble.
 * @property {MediaStreamInfo | null} [audioStream] - Audio stream summary bubble.
 * @property {number | null} [zoom] - Controlled zoom level (pixels per second). When a
 *   number is provided the timeline is zoom-controlled by the parent (it ignores
 *   its internal duration-based initialization); null keeps the internal
 *   auto-fit zoom behavior.
 * @property {(zoom: number) => void} [onZoomChange] - Called with the next zoom level
 *   when the zoom buttons are used (in controlled mode).
 * @property {(time: number) => void} onSeek - Called when the playhead is scrubbed.
 * @property {(time: number) => void} onStartChange - Called when the start trim point changes.
 * @property {(time: number) => void} onEndChange - Called when the end trim point changes.
 * @property {(enabled: boolean) => void} [onAudioEnabledChange] - Called when the audio-enabled checkbox is toggled.
 */
export interface VideoTimelineProps {
  duration: number;
  currentTime: number;
  start: number;
  end: number;
  waveform?: WaveformData | null;
  thumbnails?: ThumbnailStrip | null;
  waveformLoading?: boolean;
  thumbnailsLoading?: boolean;
  audioEnabled?: boolean;
  videoStream?: MediaStreamInfo | null;
  audioStream?: MediaStreamInfo | null;
  zoom?: number | null;
  onZoomChange?: (zoom: number) => void;
  onSeek: (time: number) => void;
  onStartChange: (time: number) => void;
  onEndChange: (time: number) => void;
  onAudioEnabledChange?: (enabled: boolean) => void;
}

/* ------------------------------------------------------------------ *
 * AiConnectionStatus
 * ------------------------------------------------------------------ */

/** Props for {@link AiConnectionStatus}. */
export interface AiConnectionStatusProps {
  connected: boolean;
  providerId?: AIProviderId;
  model?: string;
  /** Test id applied to the pill's outer element. */
  testId?: string;
  /** Show the caption without waiting for hover. */
  expanded?: boolean;
  /** Adds a soft drop shadow to the pill. */
  elevated?: boolean;
}

/** Props for {@link TranscoderBackendLogo}. */
export interface TranscoderBackendLogoProps {
  /** Backend whose mark should be drawn. */
  type: TranscoderType;
  /** Square size of the mark in pixels. */
  size?: number;
}

/** Props for {@link TranscoderBackendsSection}. */
export interface TranscoderBackendsSectionProps {
  /** True when the section is on the visible tab; the probe runs only then. */
  active: boolean;
}

/** Props for {@link AdvancedSettingsTab}. */
export interface AdvancedSettingsTabProps {
  /** True when the Advanced tab is the selected one. */
  active: boolean;
}

/* ------------------------------------------------------------------ *
 * GettingStartedCard
 * ------------------------------------------------------------------ */

/**
 * Maps each onboarding goal to its tool route and i18n key suffix.
 * @interface GoalSpec
 */
export interface GoalSpec {
  goal: OnboardingGoal;
  to: string;
  i18nKey: string;
}

/* ------------------------------------------------------------------ *
 * PageSkeletons
 * ------------------------------------------------------------------ */

/** Props forwarded to the shared skeleton "bone" primitive. */
export type BoneProps = ComponentProps<typeof Skeleton>;

/* ------------------------------------------------------------------ *
 * ProfileBadge / ProfileEditorDialog / ProfileIcon / ProfileSelector
 * ------------------------------------------------------------------ */

/** Props for the inline active-profile chip. */
export interface ProfileBadgeProps {
  profile: ConversionProfile;
  onClear?: () => void;
  testId?: string;
}

/** Props for the create/edit conversion-profile dialog. */
export interface ProfileEditorDialogProps {
  open: boolean;
  onClose: () => void;
  editProfile?: ConversionProfile | null;
}

/** A resolved profile icon, rendered by <ProfileIcon />. */
export type ResolvedIcon =
  | { kind: 'brand'; icon: SimpleIcon }
  | { kind: 'fa'; icon: IconDefinition; color: string }
  | { kind: 'badge'; label: string; color: string };

/** Fallback FontAwesome entry (brand has no simple-icons glyph). */
export interface FallbackEntry {
  test: (name: string) => boolean;
  icon: IconDefinition;
  color: string;
}

/** Format-badge entry: matches a profile name and renders its abbreviation. */
export interface BadgeEntry {
  test: (name: string) => boolean;
  label: string;
  color: string;
}

/** Props for the searchable profile selector dropdown. */
export interface ProfileSelectorProps {
  onCreateNew?: () => void;
  onApplyProfile?: (profile: ConversionProfile) => void;
  testId?: string;
}

/* ------------------------------------------------------------------ *
 * QueueJobCard
 * ------------------------------------------------------------------ */

/**
 * Handle props forwarded from {@link QueueJobCard} to the presentational body.
 * @interface DragHandleProps
 * @property {DraggableAttributes} attributes - dnd-kit attributes for the handle.
 * @property {ReturnType<typeof useSortable>['listeners']} listeners - dnd-kit
 *   pointer/keyboard listeners for the handle.
 */
export interface DragHandleProps {
  attributes: DraggableAttributes;
  listeners: ReturnType<typeof useSortable>['listeners'];
}

/* ------------------------------------------------------------------ *
 * ShortcutsHelpDialog
 * ------------------------------------------------------------------ */

/**
 * Props for the shortcuts help dialog.
 * @interface ShortcutsHelpDialogProps
 * @property {boolean} open - Controls dialog visibility.
 * @property {() => void} onClose - Fired when the dialog is dismissed.
 */
export interface ShortcutsHelpDialogProps {
  open: boolean;
  onClose: () => void;
}

/* ------------------------------------------------------------------ *
 * VideoFiltersSection
 * ------------------------------------------------------------------ */

/** Shape of the transient parameter values for the pending preset. */
export type PendingValues = Record<string, string>;

/* ------------------------------------------------------------------ *
 * Dashboard actions row
 * ------------------------------------------------------------------ */

/** Which of the two dashboard-family panels is currently active. */
export type DashboardView = 'dashboard' | 'quick-links';

/** Props for the shared Dashboard / Quick Links actions row. */
export interface DashboardActionsRowProps {
  view: DashboardView;
  editing?: boolean;
  onToggleView: () => void;
  onToggleEdit?: () => void;
}

/** Props for a sortable dashboard card in edit mode. */
export interface SortableDashboardCardProps {
  card: DashboardCardSpec;
  index: number;
  onGroupMenu: (event: MouseEvent<HTMLElement>, route: string) => void;
}

/** Props for the edit-mode group bar. */
export interface DashboardGroupBarProps {
  groups: Array<{ id: string; name: string; count: number }>;
  onGroupMenu: (event: MouseEvent<HTMLElement>, id: string) => void;
  onNewGroup: () => void;
  onReset: () => void;
}

/**
 * Props for the history toolbar controls.
 * @interface HistoryToolbarProps
 * @property {HistoryQuery} query - Current search/filter/sort query state.
 * @property {number} resultCount - Number of entries matching the current query.
 * @property {number} totalCount - Total number of available history entries.
 * @property {(patch: Partial<HistoryQuery>) => void} onQueryChange - Applies a partial query update.
 * @property {() => void} onRefresh - Reloads history entries from the store/backend.
 * @property {() => void} onClear - Clears all history entries.
 */
export interface HistoryToolbarProps {
  query: HistoryQuery;
  resultCount: number;
  totalCount: number;
  onQueryChange: (patch: Partial<HistoryQuery>) => void;
  onRefresh: () => void;
  onClear: () => void;
}

/**
 * Props for the history results list.
 * @interface HistoryListProps
 * @property {HistoryEntry[]} entries - Filtered history entries to render.
 * @property {string | null} selectedId - Currently selected entry id, if any.
 * @property {Record<string, string | null>} thumbnails - Thumbnail data URLs keyed by entry id.
 * @property {HistoryLoadState} loadState - Current loading state for the history view.
 * @property {string | null} error - Error message to show when loading fails.
 * @property {(id: string) => void} onSelect - Selects an entry by id.
 * @property {(id: string) => void} onRemove - Removes an entry by id.
 * @property {(entry: HistoryEntry) => void} onLoadThumbnail - Requests thumbnail loading for an entry.
 */
export interface HistoryListProps {
  entries: HistoryEntry[];
  selectedId: string | null;
  thumbnails: Record<string, string | null>;
  loadState: HistoryLoadState;
  error: string | null;
  onSelect: (id: string) => void;
  onRemove: (id: string) => void;
  onLoadThumbnail: (entry: HistoryEntry) => void;
}

/**
 * Props for a single selectable history list row.
 * @interface HistoryRowProps
 * @property {HistoryEntry} entry - History entry rendered by the row.
 * @property {boolean} selected - Whether the row is currently selected.
 * @property {string | null | undefined} thumbnail - Resolved thumbnail for the entry.
 * @property {(id: string) => void} onSelect - Selects the row's entry.
 * @property {(id: string) => void} onRemove - Removes the row's entry.
 * @property {(entry: HistoryEntry) => void} onLoadThumbnail - Requests thumbnail loading for the entry.
 */
export interface HistoryRowProps {
  entry: HistoryEntry;
  selected: boolean;
  thumbnail: string | null | undefined;
  onSelect: (id: string) => void;
  onRemove: (id: string) => void;
  onLoadThumbnail: (entry: HistoryEntry) => void;
}

/**
 * Props for the history details dialog.
 * @interface HistoryDetailsProps
 * @property {HistoryEntry | null} entry - Selected history entry to display, or null when closed.
 * @property {string | null | undefined} thumbnail - Resolved thumbnail for the selected entry.
 * @property {() => void} onClose - Closes the details dialog.
 * @property {(id: string) => void} onRemove - Removes the displayed entry by id.
 */
export interface HistoryDetailsProps {
  entry: HistoryEntry | null;
  thumbnail: string | null | undefined;
  onClose: () => void;
  onRemove: (id: string) => void;
}

/**
 * Props for the lazy-loaded history entry thumbnail.
 * @interface HistoryThumbnailProps
 * @property {HistoryEntry} entry - History entry whose thumbnail may be loaded.
 * @property {string | null | undefined} thumbnail - Resolved thumbnail data URL; null/undefined when unavailable or not loaded.
 * @property {(entry: HistoryEntry) => void} onLoadThumbnail - Requests thumbnail loading for the entry.
 */
export interface HistoryThumbnailProps {
  entry: HistoryEntry;
  thumbnail: string | null | undefined;
  onLoadThumbnail: (entry: HistoryEntry) => void;
}

/** Resize handle edge used when resizing a Convert workspace panel. */
export type ConvertResizeEdge = 'e' | 'w';

/** Pointer interaction mode for a Convert workspace panel: drag-to-move or resize from an edge. */
export type ConvertPanelInteractionMode = 'move' | ConvertResizeEdge;

/**
 * Captured pointer state for an in-progress Convert panel drag or resize interaction.
 * @interface ConvertPanelInteraction
 * @property {number} pointerId - Active pointer identifier used to filter pointer events.
 * @property {ConvertPanelId} panel - Panel being dragged or resized.
 * @property {ConvertPanelInteractionMode} mode - Interaction mode (`move` or a resize edge).
 * @property {number} originX - Pointer X position at interaction start.
 * @property {number} originY - Pointer Y position at interaction start.
 * @property {ConvertPanelWidths} widths - Panel widths snapshot captured at interaction start.
 */
export interface ConvertPanelInteraction {
  pointerId: number;
  panel: ConvertPanelId;
  mode: ConvertPanelInteractionMode;
  originX: number;
  originY: number;
  widths: ConvertPanelWidths;
}

/**
 * Props for the resizable Convert workspace layout.
 * @interface ConvertWorkspaceProps
 * @property {string} formTitle - Header title for the form panel.
 * @property {string} previewTitle - Header title for the preview panel.
 * @property {ReactNode} formContent - Content rendered inside the form panel.
 * @property {ReactNode} previewContent - Content rendered inside the preview panel.
 * @property {ReactNode} [previewActions] - Optional actions shown in the preview panel header.
 * @property {boolean} [showPreview] - When false, hides the preview panel and shows only the form.
 */
export interface ConvertWorkspaceProps {
  formTitle: string;
  previewTitle: string;
  formContent: ReactNode;
  previewContent: ReactNode;
  previewActions?: ReactNode;
  showPreview?: boolean;
}
