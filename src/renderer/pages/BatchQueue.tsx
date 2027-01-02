/**
 * @fileoverview Batch conversion queue page. Manages a list of queued
 * conversion jobs that are processed by the main process. Corresponds to the
 * `/batch` route and is the destination of the Dashboard "Batch Convert"
 * feature card.
 *
 * The page shows configuration controls (operation, transcoder, output suffix)
 * via the `BatchControls` component and a scrollable list of jobs rendered as
 * `QueueJobCard`s. Jobs are added by selecting multiple files; each is enqueued
 * with `window.electronAPI.queueAdd` using options built from the active
 * operation, transcoder, and the hardware-acceleration settings stored in
 * `useSettingsStore`.
 *
 * Options that apply to every queue (currently the "Action when done"
 * power-action setting) live in the `GlobalQueueOptions` select grouped with
 * the condense toggle and the view-logs action to the right of the queue tab
 * list, so they stay visible and unambiguous for both the general and the mux
 * queue.
 *
 * The in-memory job list is kept in sync with the main process queue via
 * `window.electronAPI.queueList` (initial load) and the push subscriptions
 * `onQueueAdded`, `onQueueRemoved`, `onQueueStatusChange`, and `onQueueMoved`,
 * which feed the `useQueueStore` zustand store.
 */

import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import { bridgePromise, fireAndForgetBridge } from '../utils/bridge-call';
import { Logger } from '../../shared/logger';

/** Logger instance used by this module. @const {Logger} */
const log = new Logger('renderer/BatchQueue');
import { Box, Stack, Typography, Collapse, IconButton, Tooltip, Tab } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faListOl, faLayerGroup, faTrashCan } from '@fortawesome/free-solid-svg-icons';
import { DndContext, DragOverlay, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors } from '@dnd-kit/core';
import type { DragEndEvent, DragStartEvent, Modifier } from '@dnd-kit/core';
import { SortableContext, arrayMove, sortableKeyboardCoordinates, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { useWindowVirtualizer } from '@tanstack/react-virtual';

const BATCH_QUEUE_ROW_ESTIMATE = 132;
const BATCH_QUEUE_ROW_GAP = 16;
import BatchControls from '../components/BatchControls';
import BatchEncodingPanel from '../components/BatchEncodingPanel';
import GlobalQueueOptions from '../components/GlobalQueueOptions';
import MuxQueuePanel from '../components/MuxQueuePanel';
import QueueJobCard, { QueueJobCardContent } from '../components/QueueJobCard';
import QueueDropArea from '../components/QueueDropArea';
import QueueAddReviewDialog from '../components/QueueAddReviewDialog';
import QueueJobOptionsDialog from '../components/QueueJobOptionsDialog';
import ConfirmDialog from '../components/ConfirmDialog';
import ViewLogsButton from '../components/ViewLogsButton';
import { useHotkeys } from '../hooks/useHotkeys';
import { useMuxQueueStatus } from '../hooks/useMuxQueueStatus';
import { useQueueStore } from '../stores/queueStore';
import { notify } from '../utils/notify';
import { useProfileStore } from '../stores/profileStore';
import { DEFAULT_SUFFIX, QUEUE_STATUS } from '../../shared/media-options';
import { TRANSCODER_TYPES } from '../../shared/transcoder-constants';
import { FILE_FILTERS } from '../../shared/file-extensions';
import { getAudioCodecContainers, getVideoCodecContainer } from '../../shared/codec-containers';
import { estimateRemaining, formatDurationCompact } from '../../shared/estimate';
import { QueueJob, ConversionProfile, TranscoderType } from '../../shared/types';
import { useSettingsStore } from '../stores/settingsStore';
import { readStoredBatchConfig, persistBatchConfig, type BatchConfig } from '../stores/batchConfig';
import type { QueueAddReviewSelection } from '../components/types';
import { buildBatchOptions, inferJobOperation, recomputeJobOutput, recomputeJobOutputDir, sameBatchOptions } from '../utils/batch-options';
import { planEnqueues } from '../utils/queue-job-utils';
import { formatError } from '../../shared/errors';
import { computeQueuedTargetPosition, reorderJob } from '../utils/queue-reorder';
import { basename, normalizePath } from '../utils/path-utils';
import { JobCard } from '../styles/QueueJobCard.styles';
import {
  PageTitle,
  EmptyText,
  FilterRow,
  FilterChip,
  FilterEta,
  SearchField,
  DropOverlay,
  AnimatedSection,
  CondenseIcon,
  ClearAllBox,
  QueueHeaderActions,
  QueueHeaderRow,
  QueueTabs,
  TabLabelRow,
  TabCountChip,
  QueueVirtualCanvas,
  QueueVirtualRow,
} from '../styles/BatchQueue.styles';
import { TitleIcon } from '../styles/PageContainer.styles';
import { pageIcons } from '../pageIcons';
import { showNativeCompletionNotification } from '../utils/desktop-utils';
import { recordAnalyticsEvent } from '../../shared/analytics/AnalyticsService';
import { createAnalyticsEvent } from '../../shared/analytics/events';
import type { InputSource } from '../../shared/analytics/events';

/**
 * Restricts the dragged card to vertical movement only, so reordering a queued
 * job cannot shift the card sideways while it is being dragged.
 * @type {Modifier}
 */
const restrictToVerticalAxis: Modifier = ({ transform }) => ({ ...transform, x: 0 });

/**
 * Renders the batch conversion queue page (`/batch`).
 *
 * Holds the batch configuration as controlled state (`operation`, `videoCodec`,
 * `audioCodec`, `container`, bitrates, `scale`, `pixelFormat`) bound to the
 * `BatchControls` toolbar and the `BatchEncodingPanel`, plus refs for the
 * transcoder and output suffix that never need to re-render. The visible job
 * list is read from `useQueueStore`.
 *
 * Side-effects on mount: the full job list is fetched with `queueList()`, and
 * the `onQueueAdded`, `onQueueRemoved`, and `onQueueStatusChange`
 * subscriptions are registered; each returns an unsubscribe that is run on
 * unmount.
 *
 * IPC interactions:
 *  - `selectFiles()` - multi-select dialog for the source files.
 *  - `queueAdd(input, output, options, transcoder)` - enqueue each file.
 *  - `queueRemove(id)` - remove/cancel a single job (per QueueJobCard).
 *  - `queueCancelAll()` - cancel every queued job.
 *  - `queueClearCompleted()` - drop every done and errored job.
 *  - `queueMoveTo(id, toPosition)` - reorder a queued job via drag-and-drop
 *    (per QueueJobCard's grip handle).
 *  - `queueList()` / `onQueueAdded` / `onQueueRemoved` / `onQueueStatusChange` /
 *    `onQueueMoved` - keep the in-memory job list in sync with the main process.
 *
 * Drag-and-drop reordering is powered by @dnd-kit: the visible card stack is a
 * SortableContext, the drop computes the dragged job's target position within
 * the QUEUED subsequence via `computeQueuedTargetPosition`, and the reorder is
 * committed by reordering the store optimistically (so the card snaps to its
 * new slot on release) and calling `queueMoveTo`. The `onQueueMoved` echo then
 * confirms the authoritative main-process order (an idempotent no-op here).
 *
 * @returns {JSX.Element} The page content.
 */
export default function BatchQueue() {
  const { t } = useTranslation();
  // The page subscribes to the two slices it renders instead of the whole
  // store: a whole-store subscription wakes the page on every write to the
  // store, including the progress ticks it does not care about.
  const jobs = useQueueStore((s) => s.jobs);
  const progress = useQueueStore((s) => s.progress);
  const addJob = useQueueStore((s) => s.addJob);
  const removeJob = useQueueStore((s) => s.removeJob);
  const updateJob = useQueueStore((s) => s.updateJob);
  const updateProgress = useQueueStore((s) => s.updateProgress);
  const clearJobs = useQueueStore((s) => s.clearJobs);
  const muxStatus = useMuxQueueStatus();
  const [searchParams, setSearchParams] = useSearchParams();
  const queueConcurrency = useSettingsStore((s) => s.queueConcurrency);
  const whenDone = useSettingsStore((s) => s.whenDone);
  const setWhenDone = useSettingsStore((s) => s.setWhenDone);
  const settingsHardwareAcceleration = useSettingsStore((s) => s.hardwareAcceleration);
  const globalOutputFolder = useSettingsStore((s) => s.outputFolder);

  /**
   * Active status filter ('all' shows every job; otherwise one of QUEUE_STATUS).
   * @type {[string, React.Dispatch<React.SetStateAction<string>>]}
   */
  const [filter, setFilter] = useState('all');

  /**
   * True while the general queue tab is condensed: the batch controls and the
   * encoding options panel are collapsed so the page shows only the queue.
   * Seeded from localStorage and persisted there so the preference survives
   * navigation. The mux tab keeps its own independent state so condensing one
   * queue never changes the other.
   * @type {[boolean, React.Dispatch<React.SetStateAction<boolean>>]}
   */
  const [condensed, setCondensed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('encodex-batch-condensed') === '1';
    } catch {
      return false;
    }
  });

  /**
   * True while the mux queue tab is condensed: the mux toolbar and filter row
   * are collapsed so the tab shows only the job list. Independent of the
   * general queue's condensed preference and persisted under its own key.
   * @type {[boolean, React.Dispatch<React.SetStateAction<boolean>>]}
   */
  const [muxCondensed, setMuxCondensed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('encodex-batch-mux-condensed') === '1';
    } catch {
      return false;
    }
  });

  /**
   * True once the collapse animation of the controls/options sections has fully
   * completed. Removes the section wrappers from the layout (display: none) so
   * a condensed page leaves no leftover empty space behind; reset back to false
   * the moment the expand animation starts so the sections can grow back.
   * @type {[boolean, React.Dispatch<React.SetStateAction<boolean>>]}
   */
  const [sectionsGone, setSectionsGone] = useState(false);

  /**
   * Persists the general tab's condensed preference to localStorage whenever
   * it changes. Failures are swallowed so a storage error can never break the
   * page.
   * @returns {void}
   */
  useEffect(() => {
    try {
      localStorage.setItem('encodex-batch-condensed', condensed ? '1' : '0');
    } catch {
      // Storage unavailable; the preference simply will not persist.
    }
  }, [condensed]);

  /**
   * Persists the mux tab's condensed preference under its own storage key,
   * keeping it independent from the general tab.
   * @returns {void}
   */
  useEffect(() => {
    try {
      localStorage.setItem('encodex-batch-mux-condensed', muxCondensed ? '1' : '0');
    } catch {
      // Storage unavailable; the preference simply will not persist.
    }
  }, [muxCondensed]);

  /**
   * Filename search term; jobs whose input basename includes it (case-insensitive)
   * are shown.
   * @type {[string, React.Dispatch<React.SetStateAction<string>>]}
   */
  const [search, setSearch] = useState('');
  /**
   * The tab shown by the page: 'general' for the batch conversion queue,
   * 'mux' for the dedicated remux/demux queue. Read from the `?tab=` query
   * parameter so the tab can be deep-linked (e.g. `/batch?tab=mux`); an
   * unknown or missing value falls back to 'general'.
   * @type {'general' | 'mux'}
   */
  const tab = searchParams.get('tab') === 'mux' ? 'mux' : 'general';

  /**
   * The facts about the queue that the page renders, derived from the job
   * list in a single pass.
   *
   * The queue re-renders on every progress tick, so the derivations must not
   * walk the job list once per flag: the page used to scan the list a dozen
   * times per render.
   * @type {{queued: number, running: number, completed: number, visible: QueueJob[]}}
   */
  const queueFacts = useMemo(() => {
    let queued = 0;
    let running = 0;
    let completed = 0;
    const visible: QueueJob[] = [];
    const needle = search.toLowerCase();
    for (const job of jobs) {
      if (job.status === QUEUE_STATUS.QUEUED) queued += 1;
      else if (job.status === QUEUE_STATUS.RUNNING) running += 1;
      else if (job.status === QUEUE_STATUS.DONE || job.status === QUEUE_STATUS.ERROR) completed += 1;
      if (filter !== 'all' && job.status !== filter) continue;
      if (search && !basename(job.input).toLowerCase().includes(needle)) continue;
      visible.push(job);
    }
    return { queued, running, completed, visible };
  }, [jobs, filter, search]);

  /**
   * The number of jobs per status, used by the filter chips.
   * @type {Record<string, number>}
   */
  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const job of jobs) counts[job.status] = (counts[job.status] ?? 0) + 1;
    return counts;
  }, [jobs]);

  /**
   * Switches the active tab, writing the choice into the `?tab=` query
   * parameter so the view is linkable and survives a reload.
   * @param {'general' | 'mux'} next - The tab to switch to.
   * @returns {void}
   */
  const handleTabChange = useCallback(
    (next: 'general' | 'mux') => {
      setSearchParams(
        (previous) => {
          const params = new URLSearchParams(previous);
          if (next === 'mux') {
            params.set('tab', 'mux');
          } else {
            params.delete('tab');
          }
          return params;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  /**
   * Ref to the queue search input, so the page's "focus search" shortcut (F)
   * can move focus into it.
   * @type {React.MutableRefObject<HTMLInputElement | null>}
   */
  const searchRef = useRef<HTMLInputElement>(null);

  /**
   * Ref to the mux queue's filename search input, so the same "focus search"
   * shortcut targets the search field of whichever tab is active.
   * @type {React.MutableRefObject<HTMLInputElement | null>}
   */
  const muxSearchRef = useRef<HTMLInputElement>(null);

  /** Scroll anchor for the virtualized general queue list. */
  const listParentRef = useRef<HTMLDivElement | null>(null);

  /**
   * True while the user is dragging files over the window; shows the drop overlay.
   * @type {[boolean, React.Dispatch<React.SetStateAction<boolean>>]}
   */
  const [dragging, setDragging] = useState(false);

  /**
   * Id of the job currently being drag-reordered (null when idle). Drives the
   * DragOverlay preview while a queued job is lifted.
   * @type {[string | null, React.Dispatch<React.SetStateAction<string | null>>]}
   */
  const [activeDragId, setActiveDragId] = useState<string | null>(null);

  /**
   * dnd-kit sensors: a pointer sensor that needs a small move before a drag
   * starts (so card clicks still work), and a keyboard sensor with vertical-list
   * coordinate getter so sortable reordering stays keyboard accessible.
   */
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 2 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  /**
   * True while the main-process queue is paused (active conversions suspended,
   * queued jobs blocked). Mirrors the state the user toggles via BatchControls.
   * @type {[boolean, React.Dispatch<React.SetStateAction<boolean>>]}
   */
  const [paused, setPaused] = useState(false);

  /**
   * True while the Cancel All confirmation dialog is open; the destructive
   * queue-clear only runs after the user confirms.
   * @type {[boolean, React.Dispatch<React.SetStateAction<boolean>>]}
   */
  const [cancelConfirmOpen, setCancelConfirmOpen] = useState(false);

  /**
   * Last-used batch configuration read from localStorage once on mount, used to
   * seed every `useState` below (encoding fields, output folder and overwrite
   * toggle) so the page restores the previous session's settings.
   * @type {[BatchConfig, React.Dispatch<React.SetStateAction<BatchConfig>>]}
   */
  const [initialConfig] = useState<BatchConfig>(readStoredBatchConfig);

  /**
   * Optional per-batch output override for newly added jobs. When empty, the
   * global output folder from Settings is used (then source-adjacent). Restored
   * from the persisted batch config so the override survives page re-entry.
   * @type {[string, React.Dispatch<React.SetStateAction<string>>]}
   */
  const [outputDir, setOutputDir] = useState(initialConfig.outputDir);

  /**
   * Whether newly added jobs may replace existing output files. When false,
   * the main process rejects a job whose output already exists. Restored from
   * the persisted batch config so the toggle survives page re-entry.
   * @type {[boolean, React.Dispatch<React.SetStateAction<boolean>>]}
   */
  const [overwrite, setOverwrite] = useState(initialConfig.overwrite);

  /**
   * Files pending review in the add-files dialog, or null when the dialog is
   * closed. Setting an array opens the review dialog; confirming or cancelling
   * resets it to null.
   * @type {[string[] | null, React.Dispatch<React.SetStateAction<string[] | null>>]}
   */
  const [reviewFiles, setReviewFiles] = useState<string[] | null>(null);

  /**
   * Video codec applied to jobs created under operations that keep video
   * ('transcode'); not part of the queued options otherwise. Selectable via the
   * encoding options panel.
   * @type {[string, React.Dispatch<React.SetStateAction<string>>]}
   */
  const [videoCodec, setVideoCodec] = useState(initialConfig.videoCodec);

  /**
   * Audio codec applied to jobs created under 'transcode' and 'extract_audio'
   * operations. Selectable via the encoding options panel.
   * @type {[string, React.Dispatch<React.SetStateAction<string>>]}
   */
  const [audioCodec, setAudioCodec] = useState(initialConfig.audioCodec);

  /**
   * Batch operation currently selected (one of BATCH_OPERATIONS values, e.g.
   * 'transcode', 'extract_audio', ...). Determines which codecs and encoding
   * controls are applied to the queued jobs.
   * @type {[string, React.Dispatch<React.SetStateAction<string>>]}
   */
  const [operation, setOperation] = useState<string>(initialConfig.operation);

  /**
   * Ref mirroring the current operation so the window drop handler, which is
   * registered once, always sees the latest value.
   * @type {React.MutableRefObject<string>}
   */
  const operationRef = useRef(operation);
  operationRef.current = operation;

  /**
   * Output container/extension applied to transcode and extract-audio jobs;
   * empty means the source file's extension is kept.
   * @type {[string, React.Dispatch<React.SetStateAction<string>>]}
   */
  const [container, setContainer] = useState(initialConfig.container);

  /**
   * Target video bitrate for transcode jobs (e.g. '2000k'); empty means the
   * encoder default is used.
   * @type {[string, React.Dispatch<React.SetStateAction<string>>]}
   */
  const [videoBitrate, setVideoBitrate] = useState(initialConfig.videoBitrate);

  /**
   * Target audio bitrate for transcode and extract-audio jobs (e.g. '192k');
   * empty means the encoder default is used.
   * @type {[string, React.Dispatch<React.SetStateAction<string>>]}
   */
  const [audioBitrate, setAudioBitrate] = useState(initialConfig.audioBitrate);

  /**
   * Image compression quality (qscale, 1-31) for compress_image jobs; empty
   * means the encoder default is used.
   * @type {[string, React.Dispatch<React.SetStateAction<string>>]}
   */
  const [quality, setQuality] = useState(initialConfig.quality);

  /**
   * Output resolution as WIDTHxHEIGHT for transcode and compress_image jobs;
   * empty keeps the source resolution.
   * @type {[string, React.Dispatch<React.SetStateAction<string>>]}
   */
  const [scale, setScale] = useState(initialConfig.scale);

  /**
   * Output rotation angle ('' | '90' | '180' | '270') for transcode and
   * compress_image jobs; empty disables rotation.
   * @type {[string, React.Dispatch<React.SetStateAction<string>>]}
   */
  const [rotate, setRotate] = useState(initialConfig.rotate);

  /**
   * Whether to mirror transcode and compress_image outputs horizontally.
   * @type {[boolean, React.Dispatch<React.SetStateAction<boolean>>]}
   */
  const [flipH, setFlipH] = useState(initialConfig.flipH);

  /**
   * Whether to mirror transcode and compress_image outputs vertically.
   * @type {[boolean, React.Dispatch<React.SetStateAction<boolean>>]}
   */
  const [flipV, setFlipV] = useState(initialConfig.flipV);

  /**
   * Output pixel format (e.g. 'yuv420p') for transcode jobs.
   * @type {[string, React.Dispatch<React.SetStateAction<string>>]}
   */
  const [pixelFormat, setPixelFormat] = useState(initialConfig.pixelFormat);

  /**
   * Ordered video filter chain entries applied to transcode jobs (combined into
   * a single `-vf` argument, after scale and rotation/mirror).
   * @type {[string[], React.Dispatch<React.SetStateAction<string[]>>]}
   */
  const [videoFilters, setVideoFilters] = useState(initialConfig.videoFilters);

  /**
   * True while any job is RUNNING. Options editing (global propagation and the
   * per-job dialog) is disabled once a batch has started, because the running
   * jobs are already executing with the options they were given.
   * @type {boolean}
   */
  const batchStarted = jobs.some((job: QueueJob) => job.status === QUEUE_STATUS.RUNNING);

  /**
   * Ids of jobs whose options were customized via the per-job dialog. Global
   * panel propagation skips these so an explicit edit is never overwritten.
   * @type {[Set<string>, React.Dispatch<React.SetStateAction<Set<string>>>]}
   */
  const [customizedIds, setCustomizedIds] = useState<Set<string>>(new Set());

  /**
   * Ref mirroring `customizedIds` so the propagation effect (which must not
   * depend on the set, or it would re-run on every customization) sees the
   * latest customized ids.
   * @type {React.MutableRefObject<Set<string>>}
   */
  const customizedIdsRef = useRef<Set<string>>(new Set());

  /**
   * Job whose options are being edited in the per-job dialog, or null when the
   * dialog is closed. Setting a job opens the dialog; saving or cancelling
   * resets it to null.
   * @type {[QueueJob | null, React.Dispatch<React.SetStateAction<QueueJob | null>>]}
   */
  const [editJob, setEditJob] = useState<QueueJob | null>(null);

  /**
   * Transcoder backend used for every job added from this page. Initialized to
   * the first entry of TRANSCODER_TYPES and selectable via BatchControls.
   * @type {React.MutableRefObject<string>}
   */
  const transcoderRef = useRef<TranscoderType>(TRANSCODER_TYPES[0]);

  /**
   * Origin of the pending add-files review (dialog/folder), used to attribute
   * `batch_files_added` analytics after the review confirm enqueues selections.
   * @type {React.MutableRefObject<InputSource>}
   */
  const lastAddSourceRef = useRef<InputSource>('dialog');

  /**
   * Suffix inserted into every generated output file name (e.g. `_encodex_converted`),
   * producing `name<suffix>.ext` next to the source file.
   * @type {React.MutableRefObject<string>}
   */
  const suffixRef = useRef<string>(DEFAULT_SUFFIX);

  /**
   * Ids of jobs observed in the RUNNING state during this page session; used to
   * determine which terminal (DONE/ERROR) transitions belong to the current run.
   * @type {React.MutableRefObject<Set<string>>}
   */
  const runningSeenRef = useRef<Set<string>>(new Set());

  /**
   * Jobs that transitioned RUNNING -> DONE/ERROR this session, mapped to their
   * outcome. Cleared after the batch-finished toast fires.
   * @type {React.MutableRefObject<Map<string, 'done' | 'error'>>}
   */
  const finishedRef = useRef<Map<string, 'done' | 'error'>>(new Map());

  /**
   * Number of RUNNING jobs in the previous render; used to detect the moment the
   * running count drops back to zero.
   * @type {React.MutableRefObject<number>}
   */
  const runningCountRef = useRef(0);

  /**
   * On mount, fetches the current job list from the main process and replaces
   * the store contents, so the page reflects jobs that existed before it was
   * opened.
   * @returns {void}
   */
  useEffect(() => {
    // `bridgePromise` so a synchronous throw from the bridge reaches the same `.catch`: `contextBridge`
    // propagates those straight into the caller, and without it the page logs an unhandled error while
    // silently keeping the previous job list.
    bridgePromise(() => window.electronAPI?.queueList() ?? Promise.resolve<QueueJob[]>([]))
      .then((jobs: QueueJob[]) => useQueueStore.getState().setJobs(jobs))
      .catch((err) => log.warn('Failed to refresh queue jobs:', err));
  }, []);

  /**
   * On mount, reads the queue's paused state from the main process so the
   * toolbar reflects a queue that was already paused before the page opened.
   * @returns {void}
   */
  useEffect(() => {
    bridgePromise(() => window.electronAPI?.queueGetState() ?? Promise.resolve({ paused: false }))
      .then((state: { paused: boolean }) => setPaused(state.paused))
      .catch((err) => log.warn('Failed to read queue paused state:', err));
  }, []);

  /**
   * Persists the current batch configuration (encoding fields plus the output
   * folder and overwrite toggle) to localStorage whenever any of those controls
   * change, so re-entering the page restores the last session's settings.
   * @returns {void}
   */
  useEffect(() => {
    persistBatchConfig({
      operation,
      videoCodec,
      audioCodec,
      container,
      videoBitrate,
      audioBitrate,
      quality,
      scale,
      rotate,
      flipH,
      flipV,
      pixelFormat,
      videoFilters,
      outputDir,
      overwrite,
    });
  }, [
    operation,
    videoCodec,
    audioCodec,
    container,
    videoBitrate,
    audioBitrate,
    quality,
    scale,
    rotate,
    flipH,
    flipV,
    pixelFormat,
    videoFilters,
    outputDir,
    overwrite,
  ]);

  /**
   * Propagates the panel's encoding fields and the output folder to every queued
   * job that has not been customized through the per-job dialog. Skipped
   * entirely once the batch has started (running jobs must keep the options they
   * were given), and customized jobs are excluded so an explicit per-job edit is
   * never overwritten. Each job keeps the operation it was created under
   * (recovered from its options), its parent directory is updated to the current
    * output folder when either the batch override or the global setting changes,
    * and its output extension is

   * recomputed when the selected container is compatible. A job whose recomputed
   * output would collide with another job's output is skipped and reported in a
   * single warning toast.
   * @returns {void}
   */
  const prevOutputDirRef = useRef(outputDir);
  const prevGlobalOutputFolderRef = useRef(globalOutputFolder);
  useEffect(() => {
    if (batchStarted) return;
    const { hardwareAcceleration, hwaccelMode } = useSettingsStore.getState();
    const customized = customizedIdsRef.current;
    const currentJobs = useQueueStore.getState().jobs;
    const effectiveDir = outputDir || globalOutputFolder;
    const dirChanged = prevOutputDirRef.current !== outputDir || prevGlobalOutputFolderRef.current !== globalOutputFolder;
    prevOutputDirRef.current = outputDir;
    prevGlobalOutputFolderRef.current = globalOutputFolder;
    const claimedBy = new Map<string, string>();
    for (const job of currentJobs) claimedBy.set(normalizePath(job.output), job.id);
    const skippedNames: string[] = [];
    for (const job of currentJobs) {
      if (job.status !== QUEUE_STATUS.QUEUED) continue;
      if (customized.has(job.id)) continue;
      const options = buildBatchOptions(
        inferJobOperation(job.options),
        {
          videoCodec,
          audioCodec,
          container,
          videoBitrate,
          audioBitrate,
          quality,
          scale,
          rotate,
          flipH,
          flipV,
          pixelFormat,
          videoFilters,
        },
        { hardwareAcceleration, hwaccelMode },
      );
      let output = job.output;
      if (dirChanged) output = recomputeJobOutputDir(job, effectiveDir);
      output = recomputeJobOutput({ ...job, output }, container);
      const ownedBy = claimedBy.get(normalizePath(output));
      if (ownedBy && ownedBy !== job.id) {
        skippedNames.push(basename(job.input));
        continue;
      }
      // A job that already carries these options does not need the round-trip:
      // the update comes back as a status change and re-renders the page.
      if (!dirChanged && output === job.output && sameBatchOptions(options, job.options)) continue;
      fireAndForgetBridge(() => window.electronAPI?.queueUpdateOptions(job.id, options, output), 'queueUpdateOptions');
    }
    if (skippedNames.length > 0) {
      notify.warning('batchQueue.outputCollisionSkipped', {
        values: { count: skippedNames.length, names: skippedNames.join(', ') },
      });
    }
  }, [
    videoCodec,
    audioCodec,
    container,
    videoBitrate,
    audioBitrate,
    quality,
    scale,
    rotate,
    flipH,
    flipV,
    pixelFormat,
    videoFilters,
    outputDir,
    globalOutputFolder,
    batchStarted,
  ]);

  /**
   * On mount, pushes the persisted concurrency cap to the main process so the
   * queue processes at most that many jobs in parallel. Queued jobs are not
   * started by this - the batch only begins when the user presses Start.
   * @returns {void}
   */
  useEffect(() => {
    fireAndForgetBridge(() => window.electronAPI?.queueSetConcurrency(useSettingsStore.getState().queueConcurrency), 'queueSetConcurrency');
  }, []);

  /**
   * On mount, pushes the persisted when-done config to the main process so the
   * power action armed for a previous session is still recorded (and performs
   * its action when the queue drains while enabled).
   * @returns {void}
   */
  useEffect(() => {
    fireAndForgetBridge(() => window.electronAPI?.queueSetWhenDone(useSettingsStore.getState().whenDone), 'queueSetWhenDone');
  }, []);

  /**
   * Subscribes to `onQueueAdded` events; each newly queued job is appended to
   * the store. Returns the unsubscribe function for cleanup.
   * @returns {() => void}
   */
  useEffect(() => {
    return window.electronAPI?.onQueueAdded(addJob);
  }, []);

  /**
   * Subscribes to `onQueueRemoved` events; the matching job is dropped from the
   * store by id. Returns the unsubscribe function for cleanup.
   * @returns {() => void}
   */
  useEffect(() => {
    return window.electronAPI?.onQueueRemoved((id: string) => removeJob(id));
  }, []);

  /**
   * Subscribes to `onQueueStatusChange` events; the job is replaced in the store
   * with its latest status/progress snapshot. Jobs that transition RUNNING to a
   * terminal state are tracked so the batch-finished toast can summarize the run.
   * Returns the unsubscribe function.
   * @returns {() => void}
   */
  useEffect(() => {
    return window.electronAPI?.onQueueStatusChange((job: QueueJob) => {
      if (job.status === QUEUE_STATUS.RUNNING) {
        runningSeenRef.current.add(job.id);
      } else if ((job.status === QUEUE_STATUS.DONE || job.status === QUEUE_STATUS.ERROR) && runningSeenRef.current.has(job.id)) {
        finishedRef.current.set(job.id, job.status === QUEUE_STATUS.DONE ? 'done' : 'error');
      }
      updateJob(job);
    });
  }, []);

  /**
   * Subscribes to `onQueueMoved` events and mirrors the main-process reorder in
   * the local store by repositioning the moved job within the QUEUED
   * subsequence (non-queued jobs keep their slots). Returns the unsubscribe.
   * @returns {() => void}
   */
  useEffect(() => {
    return window.electronAPI?.onQueueMoved(({ id, toPosition }) => {
      useQueueStore.setState((state) => {
        const jobs = reorderJob(state.jobs, id, toPosition);
        return jobs === state.jobs ? {} : { jobs };
      });
    });
  }, []);

  /**
   * When the running count drops from >0 to 0 and at least one job finished
   * during this session, shows a batch-completion toast summarizing the run and
   * raises a native OS notification with the same summary, then resets the
   * per-run tracking.
   * @returns {void}
   */
  useEffect(() => {
    const runningCount = jobs.filter((job: QueueJob) => job.status === QUEUE_STATUS.RUNNING).length;
    const wasRunning = runningCountRef.current > 0;
    runningCountRef.current = runningCount;
    if (wasRunning && runningCount === 0 && finishedRef.current.size > 0) {
      const outcomes = [...finishedRef.current.values()];
      const doneCount = outcomes.filter((outcome) => outcome === 'done').length;
      const failedCount = outcomes.filter((outcome) => outcome === 'error').length;
      const message = t('batchQueue.finished', { done: doneCount, failed: failedCount });
      notify.success('batchQueue.finished', { values: { done: doneCount, failed: failedCount } });
      showNativeCompletionNotification(t('batchQueue.notificationTitle'), message);
      finishedRef.current.clear();
    }
  }, [jobs, t]);

  /**
   * Subscribes to `onQueueProgress` events; the job's live progress snapshot
   * (percent, time, fps, speed, eta, bitrate) is stored so running cards can
   * render captions. The job's percent is refreshed from the same payload.
   * Returns the unsubscribe function.
   * @returns {() => void}
   */
  useEffect(() => {
    return window.electronAPI?.onQueueProgress(({ job, progress }) => {
      updateJob(job);
      updateProgress(job.id, progress);
    });
  }, []);

  /**
   * Registers window-level drag listeners so files dropped anywhere on the page
   * are enqueued through the same path as the Add Files dialog. Shows a drop
   * overlay while dragging. Returns the cleanup that removes the listeners.
   * @returns {() => void}
   */
  useEffect(() => {
    const handleDragOver = (e: DragEvent) => {
      e.preventDefault();
      setDragging(true);
    };
    const handleDragLeave = (e: DragEvent) => {
      e.preventDefault();
      setDragging(false);
    };
    const handleDrop = async (e: DragEvent) => {
      e.preventDefault();
      setDragging(false);
      const paths: string[] = [];
      if (e.dataTransfer?.files) {
        for (const file of Array.from(e.dataTransfer.files)) {
          const filePath = window.electronAPI?.getPathForFile(file);
          if (filePath) paths.push(filePath);
        }
      }
      if (paths.length === 0) return;
      const mediaFiles = await window.electronAPI?.expandPaths(paths);
      if (!mediaFiles || mediaFiles.length === 0) {
        notify.warning('batchQueue.noMediaFound');
        return;
      }
      enqueueSelectionsRef.current(
        mediaFiles.map((file) => ({ file, operation: operationRef.current })),
        'drop',
      );
    };
    window.addEventListener('dragover', handleDragOver);
    window.addEventListener('dragleave', handleDragLeave);
    window.addEventListener('drop', handleDrop);
    return () => {
      window.removeEventListener('dragover', handleDragOver);
      window.removeEventListener('dragleave', handleDragLeave);
      window.removeEventListener('drop', handleDrop);
    };
  }, []);

  /**
   * Enqueues every given selection as a batch job using its per-file operation,
   * the shared suffix/transcoder/codec refs, and the hardware-acceleration
   * settings. The output path for each file is derived by inserting the
   * configured suffix before the chosen extension, inside the optional output
   * folder when one is set.
   *
   * Selections are validated and de-duplicated before any IPC call: files whose
   * extension does not fit their operation (images for compress-image,
   * non-images otherwise), files outside the supported media-extension set,
   * files whose input+output pair is already queued, and files whose computed
   * output path is already claimed by another queued or batched job are skipped
   * and reported by name in a single warning toast. Every successfully enqueued
   * file is summarized in one success toast instead of one toast per file.
   * @param {QueueAddReviewSelection[]} selections - One entry per source file
   *   with its chosen operation.
   * @returns {Promise<void>} Resolves once every enqueue request settled.
   */
  const enqueueSelections = async (selections: QueueAddReviewSelection[], source: InputSource = lastAddSourceRef.current) => {
    if (transcoderRef.current === 'BMF') {
      // Fresh PATH check at enqueue time: BMF may have been removed since the
      // toolbar last checked. Unknown status (IPC failure) does not block.
      const status = await window.electronAPI?.getBmfStatus?.().catch(() => null);
      if (status?.available === false) {
        notify.error('batchQueue.bmfNotFound', { values: { missing: status.missing.join(', ') } });
        return;
      }
    }
    const { hardwareAcceleration, hwaccelMode } = useSettingsStore.getState();
    const currentJobs = useQueueStore.getState().jobs;
    const plan = await planEnqueues({
      selections,
      currentJobs,
      outputDir,
      enc: {
        videoCodec,
        audioCodec,
        container,
        videoBitrate,
        audioBitrate,
        quality,
        scale,
        rotate,
        flipH,
        flipV,
        pixelFormat,
        videoFilters,
      },
      hw: { hardwareAcceleration, hwaccelMode },
      suffix: suffixRef.current,
      transcoder: transcoderRef.current,
      overwrite,
    });
    let added = 0;
    const enqueues = plan.enqueues.map((draft) =>
      window.electronAPI
        .queueAdd(draft.file, draft.output, draft.options, draft.transcoder, draft.overwrite)
        .then(() => {
          added += 1;
        })
        .catch((err: unknown) => {
          const appError = formatError(err);
          notify.fromError(appError);
        }),
    );
    await Promise.all(enqueues);
    if (added > 0) {
      notify.success('batchQueue.enqueued', { values: { count: added } });
      recordAnalyticsEvent(createAnalyticsEvent('batch_files_added', { source: source, count: added }));
    }
    if (plan.skippedNames.length > 0) {
      notify.warning('batchQueue.skippedDuplicates', {
        values: { count: plan.skippedNames.length, names: plan.skippedNames.join(', ') },
      });
    }
  };

  /**
   * Latest `enqueueSelections` so window-level drag-and-drop listeners
   * (registered once on mount) always call the current closure.
   * @type {React.MutableRefObject<(selections: QueueAddReviewSelection[]) => void>}
   */
  const enqueueSelectionsRef = useRef(enqueueSelections);
  enqueueSelectionsRef.current = enqueueSelections;

  /**
   * Opens a multi-file selection dialog restricted to supported media
   * extensions; every chosen file is staged for the per-file review dialog
   * rather than enqueued immediately.
   * @returns {Promise<void>} Resolves once the file picker closes.
   */
  const handleAddFiles = async () => {
    const files = await window.electronAPI.selectFiles([
      { name: FILE_FILTERS.MEDIA_FILES.name, extensions: [...FILE_FILTERS.MEDIA_FILES.extensions] },
    ]);
    if (!files || files.length === 0) return;
    lastAddSourceRef.current = 'dialog';
    setReviewFiles(files);
  };

  /**
   * Opens a folder-selection dialog; every supported media file found inside
   * (recursively) is staged for the per-file review dialog.
   * @returns {Promise<void>} Resolves once the folder picker closes.
   */
  const handleAddFolder = async () => {
    const selection = await window.electronAPI.selectFolderFiles();
    const files = selection?.files ?? [];
    if (files.length === 0) return;
    lastAddSourceRef.current = 'folder';
    setReviewFiles(files);
  };

  /**
   * Enqueues the per-file selections confirmed in the review dialog, then closes
   * it.
   * @param {QueueAddReviewSelection[]} selections - One entry per file with its
   *   chosen operation.
   * @returns {void}
   */
  const handleReviewConfirm = (selections: QueueAddReviewSelection[]) => {
    enqueueSelections(selections);
    setReviewFiles(null);
    recordAnalyticsEvent(createAnalyticsEvent('batch_review_confirmed', { count: selections.length }));
  };

  /**
   * Closes the review dialog without enqueuing anything.
   * @returns {void}
   */
  const handleReviewCancel = () => {
    setReviewFiles(null);
  };

  /**
   * Re-enqueues a previously failed job with its original options, then drops
   * the errored entry from the queue so the retried job starts fresh. Failures
   * surface as an error toast instead of an unhandled rejection.
   * @param {QueueJob} failedJob - The errored job to retry.
   * @returns {Promise<void>} Resolves once the retry has been enqueued.
   */
  const handleRetry = async (failedJob: QueueJob) => {
    try {
      await window.electronAPI.queueAdd(failedJob.input, failedJob.output, failedJob.options, failedJob.transcoder, true);
      removeJob(failedJob.id);
      fireAndForgetBridge(() => window.electronAPI.queueRemove(failedJob.id), 'queueRemove');
      notify.success('toast.jobAdded');
      recordAnalyticsEvent(createAnalyticsEvent('batch_job_retried', { operation: inferJobOperation(failedJob.options) }));
    } catch (err) {
      const appError = formatError(err);
      notify.fromError(appError);
    }
  };

  /**
   * Opens a directory picker for the optional output folder. When a directory is
   * chosen, newly added jobs write their outputs into it.
   * @returns {Promise<void>} Resolves once the picker closes (null when cancelled).
   */
  const handleBrowseDir = async () => {
    const dir = await window.electronAPI.selectDirectory();
    if (dir) setOutputDir(dir);
  };

  /**
   * Opens the Cancel All confirmation dialog. The destructive queue clear is
   * deferred to `handleCancelAllConfirm`.
   * @returns {void}
   */
  const handleCancelAll = () => {
    setCancelConfirmOpen(true);
  };

  /**
   * Cancels every job in the queue via `window.electronAPI.queueCancelAll`
   * after the user confirmed the dialog, clears the local job list, and shows
   * an info toast.
   * @returns {Promise<void>} Resolves once the cancel request has been handled.
   */
  const handleCancelAllConfirm = async () => {
    const cancelledCount = useQueueStore.getState().jobs.length;
    setCancelConfirmOpen(false);
    await window.electronAPI.queueCancelAll();
    clearJobs();
    notify.info('toast.allCancelled');
    recordAnalyticsEvent(createAnalyticsEvent('batch_queue_cancelled_all', { count: cancelledCount }));
  };

  /**
   * Removes every done and errored job via `window.electronAPI.queueClearCompleted`
   * and prunes the local store to match. Queued and running jobs are untouched.
   * @returns {Promise<void>} Resolves once the completed jobs are dropped.
   */
  const handleClearCompleted = async () => {
    await window.electronAPI.queueClearCompleted();
    const completedJobs = useQueueStore
      .getState()
      .jobs.filter((job: QueueJob) => job.status === QUEUE_STATUS.DONE || job.status === QUEUE_STATUS.ERROR);
    completedJobs.forEach((job: QueueJob) => removeJob(job.id));
    recordAnalyticsEvent(createAnalyticsEvent('batch_clear_completed', { count: completedJobs.length }));
  };

  /**
   * Opens the per-job options dialog for a queued job (a no-op once the batch
   * has started; the edit button is hidden then, so this is defensive).
   * @param {QueueJob} job - The job whose options should be edited.
   * @returns {void}
   */
  const handleEditOptions = (job: QueueJob) => {
    if (batchStarted) return;
    setEditJob(job);
    recordAnalyticsEvent(createAnalyticsEvent('batch_job_options_edited', { operation: inferJobOperation(job.options) }));
  };

  /**
   * Persists a per-job options edit: rejects outputs that collide with another
   * job's output path (the dialog stays open with a warning), applies the
   * change via `queueUpdateOptions`, marks the job as customized so global
   * propagation skips it, and closes the dialog. A failed update (job left the
   * QUEUED state between opening the dialog and saving) surfaces an error toast.
   * @param {QueueJob} job - The edited job.
   * @param {object} options - The built conversion options.
   * @param {string} output - The recomputed output path.
   * @returns {Promise<void>} Resolves once the update request settled.
   */
  const handleEditSave = async (job: QueueJob, options: QueueJob['options'], output: string) => {
    const collides = useQueueStore
      .getState()
      .jobs.some((other: QueueJob) => other.id !== job.id && normalizePath(other.output) === normalizePath(output));
    if (collides) {
      notify.warning('batchQueue.outputCollision');
      return;
    }
    try {
      const updated = await window.electronAPI.queueUpdateOptions(job.id, options, output);
      if (!updated) {
        notify.error('batchQueue.optionsUpdateFailed');
        return;
      }
      setCustomizedIds((prev) => {
        const next = new Set(prev);
        next.add(job.id);
        customizedIdsRef.current = next;
        return next;
      });
      notify.success('batchQueue.optionsUpdated');
      setEditJob(null);
      recordAnalyticsEvent(createAnalyticsEvent('batch_job_options_edited', { operation: inferJobOperation(options) }));
    } catch (err) {
      const appError = formatError(err);
      notify.fromError(appError);
    }
  };

  /**
   * Persists a new concurrency cap to settings and applies it to the main
   * process queue, which immediately starts as many queued jobs as the new cap
   * allows.
   * @param {number} concurrency - The parallel-job count (1-4).
   * @returns {void}
   */
  const handleConcurrencyChange = (concurrency: number) => {
    useSettingsStore.getState().setQueueConcurrency(concurrency);
    recordAnalyticsEvent(createAnalyticsEvent('batch_concurrency_changed', { concurrency }));
  };

  /**
   * Applies a new batch operation and resets the container/format selection.
   * The container state has different semantics per operation (video/audio
   * containers vs image formats), so a stale value must not leak across
   * switches.
   * @param {string} value - The newly selected batch operation value.
   * @returns {void}
   */
  const handleOperationChange = (value: string) => {
    setOperation(value);
    setContainer('');
    recordAnalyticsEvent(createAnalyticsEvent('batch_operation_changed', { operation: value }));
  };

  /**
   * Applies a new video codec selection and clears the chosen container when it
   * is no longer compatible with that codec, so jobs never mux into a container
   * the encoder cannot write.
   * @param {string} codec - The newly selected video encoder name.
   * @returns {void}
   */
  const handleVideoCodecChange = (codec: string) => {
    setVideoCodec(codec);
    if (container && !getVideoCodecContainer(codec).containers.includes(container)) {
      setContainer('');
    }
  };

  /**
   * Applies a new audio codec selection and clears the chosen container when it
   * is no longer compatible with that codec, so extract-audio jobs never mux
   * into a container the encoder cannot write.
   * @param {string} codec - The newly selected audio encoder name.
   * @returns {void}
   */
  const handleAudioCodecChange = (codec: string) => {
    setAudioCodec(codec);
    if (container && !getAudioCodecContainers(codec).includes(container)) {
      setContainer('');
    }
  };

  /**
   * Applies a conversion profile to the batch encoding options by copying its
   * defined fields onto the page's on-page state, mirroring how the Convert
   * page applies a profile to the conversion form but staying local to this
   * page's batch configuration. Records the profile id as recently used.
   * @param {ConversionProfile} profile - The profile to apply.
   * @returns {void}
   */
  const handleApplyBatchProfile = useCallback(
    (profile: ConversionProfile) => {
      if (profile.container) setContainer(profile.container);
      if (profile.videoCodec) setVideoCodec(profile.videoCodec);
      if (profile.audioCodec) setAudioCodec(profile.audioCodec);
      if (profile.videoBitrate) setVideoBitrate(profile.videoBitrate);
      if (profile.audioBitrate) setAudioBitrate(profile.audioBitrate);
      if (profile.crf !== undefined) setQuality(String(profile.crf));
      if (profile.scale) setScale(profile.scale);
      if (profile.pixelFormat) setPixelFormat(profile.pixelFormat);
      useProfileStore.getState().recordRecentProfile(profile.id);
      recordAnalyticsEvent(createAnalyticsEvent('batch_profile_applied', { profileId: profile.id }));
    },
    [setContainer, setVideoCodec, setAudioCodec, setVideoBitrate, setAudioBitrate, setQuality, setScale, setPixelFormat],
  );

  /**
   * Pauses the main-process queue (suspending active conversions and blocking
   * queued jobs) and reflects the paused state in the toolbar.
   * @returns {Promise<void>} Resolves once the pause request is handled.
   */
  const handlePause = async () => {
    await window.electronAPI.queuePause();
    setPaused(true);
    recordAnalyticsEvent(createAnalyticsEvent('batch_queue_paused', {}));
  };

  /**
   * Resumes the main-process queue (resuming suspended conversions and starting
   * any queued jobs the concurrency cap allows) and clears the toolbar state.
   * @returns {Promise<void>} Resolves once the resume request is handled.
   */
  const handleResume = async () => {
    await window.electronAPI.queueResume();
    setPaused(false);
    recordAnalyticsEvent(createAnalyticsEvent('batch_queue_resumed', {}));
  };

  /**
   * Starts processing the queued batch in the main process (a no-op when the
   * queue is already running or has nothing queued) and clears any paused
   * toolbar state.
   * @returns {Promise<void>} Resolves once the start request is handled.
   */
  const handleStart = async () => {
    await window.electronAPI.queueStart();
    setPaused(false);
    const pending = useQueueStore.getState().jobs.filter((job: QueueJob) => job.status === QUEUE_STATUS.QUEUED);
    if (pending.length > 0) {
      const mix = [...new Set(pending.map((j) => inferJobOperation(j.options)))].sort().join(',');
      recordAnalyticsEvent(
        createAnalyticsEvent('batch_queue_started', {
          jobCount: pending.length,
          operationMix: mix,
          concurrency: queueConcurrency,
        }),
      );
    }
  };

  /**
   * Exports the current queue to a JSON file via the native save dialog. When
   * at least one job was written, shows a success toast; a cancelled dialog
   * (count 0) is silently ignored.
   * @returns {Promise<void>} Resolves once the export request is handled.
   */
  const handleExport = async () => {
    const count = await window.electronAPI.queueExport();
    if (count > 0) {
      notify.success('batchQueue.exported', { values: { count } });
      recordAnalyticsEvent(createAnalyticsEvent('batch_export', { count }));
    }
  };

  /**
   * Imports jobs from a JSON queue file via the native open dialog. When at
   * least one job was enqueued, shows a success toast; a cancelled dialog
   * (count 0) is silently ignored, while a malformed or unreadable file
   * surfaces an error toast.
   * @returns {Promise<void>} Resolves once the import request is handled.
   */
  const handleImport = async () => {
    try {
      const count = await window.electronAPI.queueImport();
      if (count > 0) {
        notify.success('batchQueue.imported', { values: { count } });
        recordAnalyticsEvent(createAnalyticsEvent('batch_import', { count }));
      }
    } catch (err) {
      const appError = formatError(err);
      notify.fromError(appError);
    }
  };

  const hasQueued = queueFacts.queued > 0;
  const hasRunning = queueFacts.running > 0;
  const hasActive = hasQueued || hasRunning;
  const hasCompleted = queueFacts.completed > 0;

  /**
   * The condensed state of the tab currently on screen. The condense toggle and
   * the C shortcut act on this tab only.
   * @type {boolean}
   */
  const activeCondensed = tab === 'mux' ? muxCondensed : condensed;

  /**
   * Flips the condensed state of the active tab, leaving the other tab's queue
   * layout untouched, and records the change.
   * @returns {void}
   */
  const toggleCondensed = () => {
    if (tab === 'mux') {
      setMuxCondensed((prev) => !prev);
    } else {
      setCondensed((prev) => !prev);
    }
    recordAnalyticsEvent(createAnalyticsEvent('batch_condense_toggled', { condensed: !activeCondensed }));
  };

  /**
   * Registers the page keyboard shortcuts (Ctrl+O add files, Ctrl+Enter start,
   * Ctrl+Shift+P pause, Ctrl+Shift+C cancel all, Ctrl+Shift+X clear completed,
   * Ctrl+E export, Ctrl+I import, C condense, F focus search, 1-5 status
   * filters). Bindings mirror the enabled state of the equivalent on-page
   * controls; bare-key bindings (C/F/1-5) are ignored while the focus is inside
   * the search input or another interactive control.
   * @returns {void}
   */
  useHotkeys([
    { id: 'batchQueue.add', handler: () => handleAddFiles() },
    { id: 'batchQueue.start', handler: () => handleStart(), enabled: hasQueued && !paused },
    { id: 'batchQueue.pause', handler: () => handlePause(), enabled: hasActive && !paused },
    { id: 'batchQueue.cancelAll', handler: () => handleCancelAll(), enabled: hasActive },
    { id: 'batchQueue.clearCompleted', handler: () => handleClearCompleted(), enabled: hasCompleted },
    { id: 'batchQueue.export', handler: () => handleExport(), enabled: jobs.length > 0 },
    { id: 'batchQueue.import', handler: () => handleImport() },
    {
      id: 'batchQueue.condense',
      handler: () => toggleCondensed(),
    },
    { id: 'batchQueue.focusSearch', handler: () => (tab === 'mux' ? muxSearchRef.current : searchRef.current)?.focus() },
    {
      id: 'batchQueue.filterAll',
      handler: () => {
        setFilter('all');
        recordAnalyticsEvent(createAnalyticsEvent('batch_filter_changed', { filter: 'all' }));
      },
      enabled: jobs.length > 0,
    },
    {
      id: 'batchQueue.filterQueued',
      handler: () => {
        setFilter(QUEUE_STATUS.QUEUED);
        recordAnalyticsEvent(createAnalyticsEvent('batch_filter_changed', { filter: QUEUE_STATUS.QUEUED }));
      },
      enabled: jobs.length > 0,
    },
    {
      id: 'batchQueue.filterRunning',
      handler: () => {
        setFilter(QUEUE_STATUS.RUNNING);
        recordAnalyticsEvent(createAnalyticsEvent('batch_filter_changed', { filter: QUEUE_STATUS.RUNNING }));
      },
      enabled: jobs.length > 0,
    },
    {
      id: 'batchQueue.filterDone',
      handler: () => {
        setFilter(QUEUE_STATUS.DONE);
        recordAnalyticsEvent(createAnalyticsEvent('batch_filter_changed', { filter: QUEUE_STATUS.DONE }));
      },
      enabled: jobs.length > 0,
    },
    {
      id: 'batchQueue.filterFailed',
      handler: () => {
        setFilter(QUEUE_STATUS.ERROR);
        recordAnalyticsEvent(createAnalyticsEvent('batch_filter_changed', { filter: 'failed' }));
      },
      enabled: jobs.length > 0,
    },
  ]);

  const remainingSeconds = useMemo(() => estimateRemaining(jobs, progress), [jobs, progress]);

  /**
   * True when every job in the batch has finished (done or failed) and there
   * are no queued or running jobs left. Drives the "Clear All" button in the
   * filter row.
   * @type {boolean}
   */
  const allDone = jobs.length > 0 && !hasActive && hasCompleted;

  /**
   * Jobs shown after applying the active status filter and search term. Their
   * order mirrors the store's queue order (filtering preserves relative order).
   * @type {QueueJob[]}
   */
  const visibleJobs = queueFacts.visible;

  const batchScrollMargin = listParentRef.current?.offsetTop ?? 0;
  const batchVirtualizer = useWindowVirtualizer({
    count: visibleJobs.length,
    estimateSize: () => BATCH_QUEUE_ROW_ESTIMATE,
    overscan: 6,
    gap: BATCH_QUEUE_ROW_GAP,
    getItemKey: (index) => visibleJobs[index]?.id ?? index,
    scrollMargin: batchScrollMargin,
  });
  const batchVirtualItems = batchVirtualizer.getVirtualItems();
  const batchVirtualRows =
    batchVirtualItems.length > 0
      ? batchVirtualItems
      : visibleJobs.map((job: QueueJob, index) => ({
          index,
          key: job.id,
          start: index * (BATCH_QUEUE_ROW_ESTIMATE + BATCH_QUEUE_ROW_GAP),
        }));
  const batchTotalSize =
    batchVirtualItems.length > 0 ? batchVirtualizer.getTotalSize() : visibleJobs.length * (BATCH_QUEUE_ROW_ESTIMATE + BATCH_QUEUE_ROW_GAP);

  /**
   * Records which job is being dragged so the DragOverlay can preview it.
   * @param {DragStartEvent} event - The dnd-kit drag start event.
   * @returns {void}
   */
  const handleDragStart = (event: DragStartEvent) => {
    setActiveDragId(String(event.active.id));
  };

  /**
   * Commits a drag-and-drop reorder: reorders the visible list, derives the
   * dragged job's target position within the QUEUED subsequence, applies it to
   * the store immediately (so the card snaps to its slot on release), and tells
   * the main process to commit it (`queueMoveTo`). The `onQueueMoved` echo is
   * an idempotent confirmation. Drops that land on the same card are no-ops.
   * @param {DragEndEvent} event - The dnd-kit drag end event.
   * @returns {void}
   */
  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveDragId(null);
    if (!over) return;
    const activeId = String(active.id);
    const overId = String(over.id);
    if (activeId === overId) return;
    const visibleIds = visibleJobs.map((job: QueueJob) => job.id);
    const from = visibleIds.indexOf(activeId);
    const to = visibleIds.indexOf(overId);
    if (from === -1 || to === -1) return;
    const newVisibleIds = arrayMove(visibleIds, from, to);
    const toPosition = computeQueuedTargetPosition(jobs, activeId, newVisibleIds);
    useQueueStore.setState((state) => {
      const reordered = reorderJob(state.jobs, activeId, toPosition);
      return reordered === state.jobs ? {} : { jobs: reordered };
    });
    fireAndForgetBridge(() => window.electronAPI.queueMoveTo(activeId, toPosition), 'queueMoveTo');
    const moved = jobs.find((job: QueueJob) => job.id === activeId);
    if (moved) {
      recordAnalyticsEvent(createAnalyticsEvent('batch_job_reordered', { movedBy: Math.abs(to - from) }));
    }
  };

  const activeJob = activeDragId ? jobs.find((job: QueueJob) => job.id === activeDragId) : null;
  // True while a card is being dragged. The cards read it from a prop, so a
  // drag does not re-render every card in the list on every pointer move.
  const dragActive = activeDragId !== null;

  /**
   * Removes a job from the queue. The job is read from the store rather than
   * from the render scope, so the callback keeps its identity and the memoized
   * job cards are not re-rendered on every progress tick.
   * @param {string} id - The id of the job to remove.
   * @returns {void}
   */
  const handleRemoveJob = useCallback((id: string): void => {
    const removed = useQueueStore.getState().jobs.find((j: QueueJob) => j.id === id);
    fireAndForgetBridge(() => window.electronAPI.queueRemove(id), 'queueRemove');
    if (removed) {
      recordAnalyticsEvent(createAnalyticsEvent('batch_job_removed', { status: removed.status }));
    }
  }, []);

  return (
    <Box>
      <PageTitle variant="h5" component="h1">
        <TitleIcon>{pageIcons['/batch']}</TitleIcon>
        {t('batchQueue.title')}
      </PageTitle>

      <QueueHeaderRow data-testid="batch-queue-header-row">
        <QueueTabs
          value={tab}
          onChange={(_event, next: 'general' | 'mux') => handleTabChange(next)}
          aria-label={t('batchQueue.title')}
          textColor="inherit"
          data-testid="batch-queue-tabs"
        >
          <Tab
            value="general"
            label={
              <TabLabelRow>
                {t('muxQueue.tabGeneral')}
                <TabCountChip label={jobs.length} size="small" data-testid="batch-queue-tab-general-count" />
              </TabLabelRow>
            }
            data-testid="batch-queue-tab-general"
          />
          <Tab
            value="mux"
            label={
              <TabLabelRow>
                {t('muxQueue.tabMux')}
                <TabCountChip label={muxStatus.total} size="small" data-testid="batch-queue-tab-mux-count" />
              </TabLabelRow>
            }
            data-testid="batch-queue-tab-mux"
          />
        </QueueTabs>

        <QueueHeaderActions data-testid="batch-queue-header-actions">
          <GlobalQueueOptions whenDone={whenDone} onWhenDoneChange={setWhenDone} />
          <Tooltip title={activeCondensed ? t('batchQueue.expand') : t('batchQueue.condense')} placement="bottom">
            <IconButton
              size="small"
              aria-label={activeCondensed ? t('batchQueue.expand') : t('batchQueue.condense')}
              aria-expanded={!activeCondensed}
              aria-controls={tab === 'mux' ? 'mux-queue-controls-section' : 'batch-controls-section encoding-options-section'}
              onClick={toggleCondensed}
              data-testid="batch-queue-condense"
            >
              <CondenseIcon $rotated={activeCondensed}>
                <FontAwesomeIcon icon={activeCondensed ? faLayerGroup : faListOl} />
              </CondenseIcon>
            </IconButton>
          </Tooltip>
          <ViewLogsButton iconOnly />
        </QueueHeaderActions>
      </QueueHeaderRow>

      {tab === 'mux' ? (
        <MuxQueuePanel searchRef={muxSearchRef} condensed={muxCondensed} />
      ) : (
        <>
          <Stack spacing={2}>
            <AnimatedSection id="batch-controls-section" $hidden={condensed} $gone={sectionsGone} aria-hidden={condensed}>
              <Collapse in={!condensed} onEntering={() => setSectionsGone(false)} onExited={() => setSectionsGone(true)}>
                <BatchControls
                  operation={operation}
                  onOperationChange={handleOperationChange}
                  transcoderRef={transcoderRef}
                  suffixRef={suffixRef}
                  onAddFiles={handleAddFiles}
                  onAddFolder={handleAddFolder}
                  onCancelAll={handleCancelAll}
                  onClearCompleted={handleClearCompleted}
                  hasCompleted={hasCompleted}
                  concurrency={queueConcurrency}
                  onConcurrencyChange={handleConcurrencyChange}
                  paused={paused}
                  onPause={handlePause}
                  onResume={handleResume}
                  hasRunning={hasRunning}
                  hasQueued={hasQueued}
                  onStart={handleStart}
                  hasActive={hasActive}
                  outputDir={outputDir}
                  onOutputDirChange={setOutputDir}
                  onBrowseDir={handleBrowseDir}
                  overwrite={overwrite}
                  onOverwriteChange={setOverwrite}
                  onExport={handleExport}
                  onImport={handleImport}
                  hardwareAccelAlert={settingsHardwareAcceleration}
                />
              </Collapse>
            </AnimatedSection>

            <AnimatedSection id="encoding-options-section" $hidden={condensed} $gone={sectionsGone} aria-hidden={condensed}>
              <Collapse in={!condensed} onEntering={() => setSectionsGone(false)} onExited={() => setSectionsGone(true)}>
                <BatchEncodingPanel
                  operation={operation}
                  videoCodec={videoCodec}
                  audioCodec={audioCodec}
                  container={container}
                  videoBitrate={videoBitrate}
                  audioBitrate={audioBitrate}
                  quality={quality}
                  scale={scale}
                  rotate={rotate}
                  flipH={flipH}
                  flipV={flipV}
                  pixelFormat={pixelFormat}
                  videoFilters={videoFilters}
                  optionsLocked={batchStarted}
                  optionsEditable={!batchStarted && jobs.some((job: QueueJob) => job.status === QUEUE_STATUS.QUEUED)}
                  onVideoCodecChange={handleVideoCodecChange}
                  onAudioCodecChange={handleAudioCodecChange}
                  onContainerChange={setContainer}
                  onVideoBitrateChange={setVideoBitrate}
                  onAudioBitrateChange={setAudioBitrate}
                  onQualityChange={setQuality}
                  onScaleChange={setScale}
                  onRotateChange={setRotate}
                  onFlipHChange={setFlipH}
                  onFlipVChange={setFlipV}
                  onPixelFormatChange={setPixelFormat}
                  onVideoFiltersChange={setVideoFilters}
                  onApplyProfile={handleApplyBatchProfile}
                />
              </Collapse>
            </AnimatedSection>

            {jobs.length > 0 && (
              <FilterRow>
                {['all', QUEUE_STATUS.QUEUED, QUEUE_STATUS.RUNNING, QUEUE_STATUS.DONE, QUEUE_STATUS.ERROR].map((value) => {
                  const count = value === 'all' ? jobs.length : (statusCounts[value] ?? 0);
                  const labelKey = value === 'all' ? 'all' : value === QUEUE_STATUS.ERROR ? 'failed' : value;
                  const label = t(`batchQueue.filters.${labelKey}`);
                  return (
                    <FilterChip
                      key={value}
                      size="small"
                      label={`${label} (${count})`}
                      color={filter === value ? 'primary' : 'default'}
                      aria-pressed={filter === value}
                      onClick={() => {
                        setFilter(value);
                        recordAnalyticsEvent(
                          createAnalyticsEvent('batch_filter_changed', {
                            filter: (value === QUEUE_STATUS.ERROR ? 'failed' : value) as 'all' | 'queued' | 'running' | 'done' | 'failed',
                          }),
                        );
                      }}
                    />
                  );
                })}
                <SearchField
                  size="small"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t('batchQueue.search')}
                  slotProps={{ htmlInput: { 'aria-label': t('batchQueue.search'), ref: searchRef } }}
                />
                {remainingSeconds !== null && (
                  <FilterEta variant="body2" color="text.secondary">
                    {t('batchQueue.etaEstimate', { eta: formatDurationCompact(remainingSeconds) })}
                  </FilterEta>
                )}
                {allDone && (
                  <ClearAllBox>
                    <Tooltip title={t('batchQueue.clearAll')}>
                      <IconButton size="small" color="error" aria-label={t('batchQueue.clearAll')} onClick={handleClearCompleted}>
                        <FontAwesomeIcon icon={faTrashCan} />
                      </IconButton>
                    </Tooltip>
                  </ClearAllBox>
                )}
              </FilterRow>
            )}
            {jobs.length === 0 ? (
              <EmptyText color="text.secondary">{t('batchQueue.empty')}</EmptyText>
            ) : visibleJobs.length === 0 ? (
              <EmptyText color="text.secondary">{t('batchQueue.noResults')}</EmptyText>
            ) : (
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                modifiers={[restrictToVerticalAxis]}
                onDragStart={handleDragStart}
                onDragEnd={handleDragEnd}
                onDragCancel={() => setActiveDragId(null)}
              >
                <SortableContext items={visibleJobs.map((job: QueueJob) => job.id)} strategy={verticalListSortingStrategy}>
                  <QueueDropArea>
                    <Box ref={listParentRef} data-testid="batch-queue-list-scroll">
                      <QueueVirtualCanvas $height={batchTotalSize}>
                        {batchVirtualRows.map((virtualRow) => {
                          const job = visibleJobs[virtualRow.index];
                          if (!job) return null;
                          return (
                            <QueueVirtualRow
                              key={virtualRow.key}
                              data-index={virtualRow.index}
                              ref={batchVirtualizer.measureElement}
                              $offset={virtualRow.start - batchScrollMargin}
                            >
                              <QueueJobCard
                                job={job}
                                progress={progress[job.id]}
                                onRemove={handleRemoveJob}
                                onRetry={handleRetry}
                                onEditOptions={handleEditOptions}
                                editLocked={batchStarted}
                                customized={customizedIds.has(job.id)}
                                dragActive={dragActive}
                              />
                            </QueueVirtualRow>
                          );
                        })}
                      </QueueVirtualCanvas>
                    </Box>
                  </QueueDropArea>
                </SortableContext>
                <DragOverlay
                  dropAnimation={{
                    duration: 200,
                    easing: 'cubic-bezier(0.25, 1, 0.5, 1)',
                  }}
                >
                  {activeJob && (
                    <JobCard $status={activeJob.status} $dragOverlay variant="outlined">
                      <QueueJobCardContent job={activeJob} onRemove={() => {}} dragOverlay />
                    </JobCard>
                  )}
                </DragOverlay>
              </DndContext>
            )}
          </Stack>

          {dragging && (
            <DropOverlay>
              <Typography variant="h6">{t('batchQueue.dropHint')}</Typography>
            </DropOverlay>
          )}

          <QueueAddReviewDialog
            open={reviewFiles !== null}
            files={reviewFiles ?? []}
            defaultOperation={operation}
            onConfirm={handleReviewConfirm}
            onCancel={handleReviewCancel}
          />

          <ConfirmDialog
            open={cancelConfirmOpen}
            title={t('batchQueue.cancelAllTitle')}
            message={t('batchQueue.cancelAllMessage')}
            confirmLabel={t('batchQueue.confirmCancelAll')}
            cancelLabel={t('batchQueue.dialogCancel')}
            onClose={() => setCancelConfirmOpen(false)}
            onConfirm={handleCancelAllConfirm}
          />

          <QueueJobOptionsDialog
            key={editJob?.id ?? 'none'}
            open={editJob !== null}
            job={editJob}
            defaults={{
              videoCodec,
              audioCodec,
              container,
              videoBitrate,
              audioBitrate,
              quality,
              scale,
              rotate,
              flipH,
              flipV,
              pixelFormat,
              videoFilters,
            }}
            onSave={handleEditSave}
            onClose={() => setEditJob(null)}
          />
        </>
      )}
    </Box>
  );
}
