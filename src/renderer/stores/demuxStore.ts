/**
 * @fileoverview Zustand store for demux task state.
 * Demux extracts *multiple* streams at once (one `convertFile` per selected
 * stream); this store owns the sequential runner and aggregates progress over
 * the individual targets.
 *
 * State held:
 *  - input / streams / selectedIndices / splitIndices / outputDir / targets /
 *    warnings / media: the demux form fields
 *  - isConverting / isPaused / progress / current: live operation state
 *
 * Consumers:
 *  - The Demux page UI components (renderer)
 *  - The useToastStore for success notifications and useErrorStore for errors
 *  - The analytics facade for demux_started / demux_completed / demux_failed
 *    lifecycle events (categorical counts only; no paths or identifiers)
 *
 * Behavior notes:
 *  - setInput probes the file via window.electronAPI.getMediaInfo (FFMPEG),
 *    selects every stream by default, and pre-generates the extraction targets
 *    into the global output folder.
 *  - Targets are always derived from the FULL probed stream list (so `-map`
 *    specs keep their per-kind ordinal even when intermediate streams are
 *    deselected) and then filtered to the selected indices.
 *  - startDemux runs each selected target sequentially via
 *    window.electronAPI.convertFile with the FFMPEG transcoder, aggregating
 *    per-target conversion progress into an overall percentage.
 *  - pause/resume/cancel delegate to window.electronAPI.pauseConversion /
 *    resumeConversion / cancelConversion.
 *  - A module-level window.electronAPI.onConversionProgress subscription
 *    (registered once at load) forwards progress events into the store only
 *    while isConverting is true. The subscription is not torn down when the
 *    store unmounts because the store is a module-level singleton.
 */

import { create } from 'zustand';
import { Logger } from '../../shared/logger';
import { TRANSCODER_TYPES } from '../../shared/transcoder-constants';
import type { ConversionOptions, ConversionProgress, MediaStreamInfo } from '../../shared/types';
import { optionsForDemuxTarget, demuxTargetLabel } from '../../shared/demux-utils';
import { toTaskProgress } from '../../shared/progress';
import { callBridgeVoid } from '../utils/bridge-call';
import { ErrorCode } from '../../shared/errors';
import {
  buildDemuxTargets,
  demuxWarnings,
  type DemuxMediaPreferences,
  type DemuxTarget,
  type RemuxWarning,
} from '../../shared/codec-containers';
import { useErrorStore } from './errorStore';
import { notify } from '../utils/notify';
import { navigateToMuxQueue } from '../utils/mux-queue-navigation';
import { recordAnalyticsEvent } from '../../shared/analytics/AnalyticsService';
import { createAnalyticsEvent } from '../../shared/analytics/events';
import { demuxAnalyticsSummary } from '../../shared/analytics/analytics-summaries';
import type { DemuxState, TaskProgress } from './types';
import { stem as pathStem, joinPath } from '../utils/path-utils';
import { defaultOutputDir } from '../utils/output-path';
import { defaultFolderNameForFile, sanitizeFolderName } from '../../shared/folder-naming';
import {
  LOG_ARROW,
  LOG_CANCEL_CONVERSION_CALLED,
  LOG_DEMUX_COMPLETE,
  LOG_DEMUX_CONVERT_KIND,
  LOG_DEMUX_ENQUEUE,
  LOG_DEMUX_FAILED,
  LOG_DEMUX_STREAM,
  LOG_FAILED_TO_GET_MEDIA_INFO,
  LOG_PAUSE_CONVERSION_CALLED,
  LOG_RESUME_CONVERSION_CALLED,
  LOG_SET_INPUT,
  LOG_START_CONVERSION_NO_INPUT_FILE,
  LOG_START_DEMUX,
} from '../../shared/log-constants';

/**
 * Per-store logger for the demux store.
 * @const {Logger} log
 */
const log = new Logger('renderer/stores/demuxStore');

/**
 * Disposition flag marking cover-art (attached picture) streams, which are
 * pictures rather than playable video and are skipped for demux.
 * @const {string} ATTACHED_PIC_DISPOSITION
 */
const ATTACHED_PIC_DISPOSITION = 'attached_pic';

/**
 * Initial (and reset) values for the demux form and run state.
 * @const {Object} INITIAL_STATE
 * @property {string} input - Empty input path.
 * @property {MediaStreamInfo[]} streams - No probed streams.
 * @property {number[]} selectedIndices - No selected stream indices.
 * @property {number[]} splitIndices - No audio streams split into channels.
 * @property {string} outputDir - Empty output directory.
 * @property {boolean} outputToFolder - Whether the extracted streams go into a dedicated sub-folder.
 * @property {string} folderName - Label of the dedicated sub-folder.
 * @property {DemuxTarget[]} targets - No extraction targets.
 * @property {RemuxWarning[]} warnings - No subtitle-conversion warnings.
 * @property {DemuxMediaPreferences} media - No conversion prefs (all copy).
 * @property {boolean} isConverting - Not converting.
 * @property {boolean} isPaused - Not paused.
 * @property {TaskProgress | null} progress - No progress.
 * @property {string | null} current - No active sub-task.
 */
const INITIAL_STATE = {
  input: '',
  streams: [] as MediaStreamInfo[],
  selectedIndices: [] as number[],
  splitIndices: [] as number[],
  outputDir: '',
  outputToFolder: false,
  folderName: '',
  targets: [] as DemuxTarget[],
  warnings: [] as RemuxWarning[],
  media: {} as DemuxMediaPreferences,
  isConverting: false,
  isPaused: false,
  progress: null as TaskProgress | null,
  current: null as string | null,
};

/**
 * Module-level runner bookkeeping: whether a demux is running. The progress
 * subscription consults it (plus the store's isConverting flag) before
 * forwarding raw conversion progress into the store.
 * @type {boolean}
 */
let demuxActive = false;

/**
 * Builds the absolute output path for a target inside the output directory.
 * `buildDemuxTargets` returns file names relative to the source directory because
 * it does not know the target directory, so the store joins them here.
 * @param {string} outputDir - The output directory.
 * @param {string} name - Target-relative file name (e.g. 'movie.audio_0.m4a').
 * @returns {string} The absolute output path.
 */
function resolveTargetOutput(outputDir: string, name: string): string {
  return outputDir ? joinPath(outputDir, name) : name;
}

/**
 * Resolves the directory the extracted streams are actually written to.
 *
 * When the "new folder" option is enabled, a dedicated sub-folder named after
 * the source file (or after the user-supplied label) is created inside the
 * output directory; otherwise the streams land directly in the output
 * directory. The folder label is sanitized so it is a valid folder name on
 * every platform.
 * @param {Object} state - The relevant parts of the demux state.
 * @param {string} state.outputDir - The chosen output directory.
 * @param {boolean} state.outputToFolder - Whether a dedicated sub-folder is used.
 * @param {string} state.folderName - Label of the dedicated sub-folder.
 * @param {string} state.input - Absolute path of the source file.
 * @returns {string} The directory the extracted files are written to.
 */
function resolveOutputDir(state: { outputDir: string; outputToFolder: boolean; folderName: string; input: string }): string {
  if (!state.outputToFolder) return state.outputDir;
  const name = sanitizeFolderName(state.folderName) || defaultFolderNameForFile(state.input);
  return state.outputDir ? joinPath(state.outputDir, name) : name;
}

/**
 * Zustand store for demux task state.
 * Implemented as a module-level singleton so the React components and the
 * onConversionProgress IPC subscription can read the store outside of React via
 * useDemuxStore.getState().
 * @const {UseBoundStore<StoreApi<DemuxState>>} useDemuxStore
 */
export const useDemuxStore = create<DemuxState>((set, get) => ({
  ...INITIAL_STATE,
  /**
   * Probes the input file, selects all non-cover streams by default, and
   * pre-generates the extraction targets into the global output folder.
   * @param {string} file - Absolute path of the source media file.
   * @returns {Promise<void>} Resolves once the probe completes.
   */
  setInput: async (file) => {
    log.debug(LOG_SET_INPUT, file);
    try {
      const info = await window.electronAPI.getMediaInfo(file, TRANSCODER_TYPES[0]);
      const streams = (info.streams ?? []).filter((s) => !s.disposition?.includes(ATTACHED_PIC_DISPOSITION));
      const selectedIndices = streams.map((s) => s.index);
      const splitIndices: number[] = [];
      const outputDir = defaultOutputDir(file);
      const folderName = defaultFolderNameForFile(file);
      const { targets, warnings } = buildTargets(
        file,
        streams,
        selectedIndices,
        get().media,
        resolveOutputDir({ ...get(), input: file, outputDir, folderName }),
        splitIndices,
      );
      set({ input: file, streams, selectedIndices, splitIndices, outputDir, folderName, targets, warnings });
    } catch (err: unknown) {
      log.error(LOG_FAILED_TO_GET_MEDIA_INFO, err);
      useErrorStore.getState().showError(err);
    }
  },
  /**
   * Selects/deselects a probed stream and regenerates the extractable targets.
   * @param {number} index - Source stream (ffprobe global) index to toggle.
   */
  toggleStream: (index) => {
    const state = get();
    const selectedIndices = state.selectedIndices.includes(index)
      ? state.selectedIndices.filter((i) => i !== index)
      : [...state.selectedIndices, index].sort((a, b) => a - b);
    const { targets, warnings } = buildTargets(
      state.input,
      state.streams,
      selectedIndices,
      state.media,
      resolveOutputDir(state),
      state.splitIndices,
    );
    set({ selectedIndices, targets, warnings });
  },
  /**
   * Toggles per-channel splitting for an audio stream and regenerates the
   * targets. When enabled the stream expands into one mono output per channel
   * (re-encoded with the selected audio codec, or FLAC when Copy is active);
   * when disabled the stream returns to a single output. Non-audio streams and
   * single-channel streams are ignored.
   * @param {number} index - Source stream (ffprobe global) index to toggle.
   */
  toggleSplitChannel: (index) => {
    const state = get();
    const stream = state.streams.find((s) => s.index === index && s.type === 'audio');
    if (!stream || (stream.channels ?? 0) < 2) return;
    const splitIndices = state.splitIndices.includes(index)
      ? state.splitIndices.filter((i) => i !== index)
      : [...state.splitIndices, index].sort((a, b) => a - b);
    const { targets, warnings } = buildTargets(
      state.input,
      state.streams,
      state.selectedIndices,
      state.media,
      resolveOutputDir(state),
      splitIndices,
    );
    set({ splitIndices, targets, warnings });
  },
  /**
   * Sets the per-kind conversion preferences and regenerates the targets.
   * Any kind left unset falls back to lossless stream copy.
   * @param {DemuxMediaPreferences} media - Per-kind conversion targets.
   */
  setMedia: (media) => {
    const state = get();
    const { targets, warnings } = buildTargets(
      state.input,
      state.streams,
      state.selectedIndices,
      media,
      resolveOutputDir(state),
      state.splitIndices,
    );
    set({ media, targets, warnings });
  },
  /**
   * Sets the output directory and regenerates the absolute target paths.
   * @param {string} dir - Absolute directory where extracted streams are written.
   */
  setOutputDir: (dir) => {
    const state = get();
    const { targets, warnings } = buildTargets(
      state.input,
      state.streams,
      state.selectedIndices,
      state.media,
      resolveOutputDir({ ...state, outputDir: dir }),
      state.splitIndices,
    );
    set({ outputDir: dir, targets, warnings });
  },
  /**
   * Enables or disables the dedicated output sub-folder. When it is enabled
   * the label defaults to the source file's name, and the extracted files are
   * written into that folder instead of directly into the output directory.
   * @param {boolean} enabled - Whether the extracted streams go into their own folder.
   */
  setOutputToFolder: (enabled) => {
    const state = get();
    const folderName = state.folderName || defaultFolderNameForFile(state.input);
    const { targets, warnings } = buildTargets(
      state.input,
      state.streams,
      state.selectedIndices,
      state.media,
      resolveOutputDir({ ...state, outputToFolder: enabled, folderName }),
      state.splitIndices,
    );
    set({ outputToFolder: enabled, folderName, targets, warnings });
  },
  /**
   * Sets the label of the dedicated output sub-folder. The label is sanitized
   * into a valid folder name before it is used, so illegal characters are
   * replaced automatically.
   * @param {string} name - The raw folder label.
   */
  setFolderName: (name) => {
    const state = get();
    const { targets, warnings } = buildTargets(
      state.input,
      state.streams,
      state.selectedIndices,
      state.media,
      resolveOutputDir({ ...state, folderName: name }),
      state.splitIndices,
    );
    set({ folderName: name, targets, warnings });
  },
  /**
   * Runs each selected target sequentially via window.electronAPI.convertFile,
   * aggregating per-target progress into an overall percentage. Aborts early
   * with a user-facing error when the input is missing or no stream is selected.
   * @returns {Promise<void>} Resolves when every target finishes or a target fails.
   */
  startDemux: async () => {
    const { input, targets } = get();
    if (!input) {
      log.warn(LOG_START_CONVERSION_NO_INPUT_FILE);
      useErrorStore.getState().showErrorMessage(ErrorCode.INPUT_NOT_SPECIFIED);
      return;
    }
    if (targets.length === 0) {
      useErrorStore.getState().showErrorMessage(ErrorCode.STREAM_NOT_FOUND);
      return;
    }
    log.info(LOG_START_DEMUX, input, LOG_ARROW, targets.length, 'targets');
    useErrorStore.getState().clearError();
    const summary = demuxAnalyticsSummary(targets);
    const demuxStartedAt = Date.now();
    recordAnalyticsEvent(createAnalyticsEvent('demux_started', summary));
    set({ isConverting: true, isPaused: false, progress: null, current: null });
    demuxActive = true;

    let completed = 0;
    let failed = false;
    for (const target of targets) {
      if (!get().isConverting) break;
      set({ current: `${target.kind}:${target.index}` });
      log.info(LOG_DEMUX_STREAM, target.kind, target.index, LOG_ARROW, target.output);
      log.info(LOG_DEMUX_CONVERT_KIND, target.copy ? 'copy' : 're-encode');
      try {
        await window.electronAPI.convertFile(input, target.output, optionsForTarget(target), TRANSCODER_TYPES[0], {
          family: 'demux',
          source: 'gui',
          metadata: { kind: target.kind, index: target.index, copy: target.copy },
        });
        completed += 1;
      } catch (err: unknown) {
        const code = typeof (err as { code?: string })?.code === 'string' ? (err as { code: string }).code : undefined;
        if (code === ErrorCode.CANCELLED) break;
        failed = true;
        recordAnalyticsEvent(createAnalyticsEvent('demux_failed', { ...summary, code }));
        log.error(LOG_DEMUX_FAILED, err);
        useErrorStore.getState().showError(err);
        break;
      }
    }

    if (failed) {
      demuxActive = false;
      set({ isConverting: false, progress: null, current: null });
      return;
    }

    demuxActive = false;
    set({ isConverting: false, current: null, progress: null });
    if (completed === targets.length) {
      log.info(LOG_DEMUX_COMPLETE, input, LOG_ARROW, targets.length, 'streams');
      recordAnalyticsEvent(
        createAnalyticsEvent('demux_completed', {
          ...summary,
          durationSec: Math.round((Date.now() - demuxStartedAt) / 1000),
        }),
      );
      notify.success('toast.demuxed', {
        action: {
          labelKey: 'batchQueue.revealInFolder',
          onClick: () => {
            const firstOutput = get().targets[0]?.output;
            if (firstOutput) void window.electronAPI.revealFile(firstOutput);
          },
        },
      });
    }
  },
  /**
   * Validates the current demux form and adds it to the dedicated mux queue.
   *
   * The whole extraction is one queue job: the mux queue runs its targets
   * sequentially, so a multi-stream demux behaves exactly like the direct
   * runner. The job is queued, not started; the form is left untouched so the
   * user can adjust the selection afterwards.
   * @returns {Promise<void>} Resolves once the job was enqueued (or rejected).
   */
  enqueueDemux: async () => {
    const { input, targets } = get();
    const outputDir = resolveOutputDir(get());
    if (!input) {
      log.warn(LOG_START_CONVERSION_NO_INPUT_FILE);
      useErrorStore.getState().showErrorMessage(ErrorCode.INPUT_NOT_SPECIFIED);
      return;
    }
    if (targets.length === 0) {
      useErrorStore.getState().showErrorMessage(ErrorCode.STREAM_NOT_FOUND);
      return;
    }
    useErrorStore.getState().clearError();
    log.info(LOG_DEMUX_ENQUEUE, input, LOG_ARROW, targets.length, 'targets');
    try {
      await window.electronAPI.muxQueueAdd({
        kind: 'demux',
        input,
        output: outputDir,
        targets: targets.map((target) => ({
          output: target.output,
          options: optionsForTarget(target),
          label: demuxTargetLabel(target),
          sourceIndex: target.index,
        })),
        transcoder: TRANSCODER_TYPES[0],
      });
      notify.success('toast.demuxQueued', {
        action: {
          labelKey: 'muxQueue.viewQueue',
          onClick: () => navigateToMuxQueue(),
        },
      });
      // The job now lives in the mux queue: reset the form so the next file
      // can be picked right away. The per-kind conversion prefs are kept.
      get().clearSelection();
    } catch (err: unknown) {
      log.error(LOG_DEMUX_FAILED, err);
      useErrorStore.getState().showError(err);
    }
  },
  /**
   * Pauses the running demux via window.electronAPI.pauseConversion().
   * @returns {Promise<void>} Resolves once the main process confirms the pause.
   */
  pause: async () => {
    log.info(LOG_PAUSE_CONVERSION_CALLED);
    await window.electronAPI.pauseConversion();
    set({ isPaused: true });
  },
  /**
   * Resumes the demux via window.electronAPI.resumeConversion().
   * @returns {Promise<void>} Resolves once the main process confirms the resume.
   */
  resume: async () => {
    log.info(LOG_RESUME_CONVERSION_CALLED);
    await window.electronAPI.resumeConversion();
    set({ isPaused: false });
  },
  /**
   * Cancels the demux via window.electronAPI.cancelConversion() and resets the
   * sequential runner and run state.
   * @returns {Promise<void>} Resolves once the main process confirms the cancel.
   */
  cancel: async () => {
    log.info(LOG_CANCEL_CONVERSION_CALLED);
    demuxActive = false;
    set({ isConverting: false });
    await window.electronAPI.cancelConversion();
    set({ isPaused: false, progress: null, current: null });
  },
  /**
   * Clears the input, streams, selection, targets, and output directory.
   * Keeps the per-kind conversion preferences and run state untouched.
   */
  clearSelection: () => {
    set({
      input: '',
      streams: [],
      selectedIndices: [],
      splitIndices: [],
      outputDir: '',
      folderName: '',
      targets: [],
      warnings: [],
      current: null,
    });
  },
  /**
   * Sets the live aggregated demux progress (or null to clear it).
   * @param {TaskProgress | null} p - Progress data, or null when idle/complete.
   */
  setProgress: (p) => set({ progress: p }),
}));

/**
 * Builds the extraction targets for the currently selected streams, deriving
 * the `-map` specs against the FULL (non-cover) stream list so per-kind
 * ordinals always match the source file even when intermediate same-kind
 * streams are deselected, then filtering to the selection and joining the
 * output directory.
 * @param {string} input - Absolute path of the source file.
 * @param {MediaStreamInfo[]} streams - All probed non-cover streams.
 * @param {number[]} selectedIndices - Source stream indices selected for extraction.
 * @param {DemuxMediaPreferences} media - Per-kind conversion preferences.
 * @param {string} outputDir - Absolute output directory.
 * @param {number[]} splitIndices - Source indices of audio streams split per channel.
 * @returns {DemuxTarget[]} Extraction targets for the selected streams.
 */
function buildTargets(
  input: string,
  streams: MediaStreamInfo[],
  selectedIndices: number[],
  media: DemuxMediaPreferences,
  outputDir: string,
  splitIndices: number[],
): { targets: DemuxTarget[]; warnings: RemuxWarning[] } {
  if (!input || streams.length === 0) return { targets: [], warnings: [] };
  const baseName = pathStem(input);
  const fullTargets = buildDemuxTargets(input, baseName, streams, media, new Set(splitIndices));
  const selected = new Set(selectedIndices);
  const targets = fullTargets.filter((t) => selected.has(t.index)).map((t) => ({ ...t, output: resolveTargetOutput(outputDir, t.output) }));
  const selectedStreams = streams.filter((s) => selected.has(s.index));
  const warnings = demuxWarnings(selectedStreams, media);
  return { targets, warnings };
}

/**
 * Composes the `ConversionOptions` for a single demux target: stream-copy by
 * default, per-kind encoder when converting, `-vn`/`-an` guards so only the
 * mapped stream kind is written, and the video filter chain when the target
 * re-encodes video.
 * @param {DemuxTarget} target - The extraction target.
 * @returns {ConversionOptions} Ready-to-run conversion options.
 */
function optionsForTarget(target: DemuxTarget): ConversionOptions {
  return optionsForDemuxTarget(target);
}

/**
 * IPC subscription that forwards conversion progress events into the store.
 * Registered once at module load via window.electronAPI.onConversionProgress.
 * The callback ignores events while no demux is running (guarded by
 * state.isConverting) and otherwise maps the raw ConversionProgress payload into
 * a TaskProgress, weighting the running target equally among all active targets
 * so the reported percentage is the overall demux progress. Because the store
 * is a module-level singleton, the subscription is never unsubscribed.
 * @type {void}
 */
callBridgeVoid(() => {
  window.electronAPI?.onConversionProgress((data: { input: string; output: string; progress: ConversionProgress }) => {
    const state = useDemuxStore.getState();
    if (!demuxActive || !state.isConverting) return;
    const total = state.targets.length;
    if (total === 0) return;
    const idx = state.targets.findIndex((t) => t.output === data.output);
    if (idx < 0) return;
    const perTarget = 100 / total;
    const overall = Math.round(idx * perTarget + (data.progress.percent * perTarget) / 100);
    useDemuxStore.getState().setProgress({ ...toTaskProgress(data.progress), percent: overall });
  });
}, 'demux conversion progress subscription');
