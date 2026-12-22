/**
 * @fileoverview Type definitions for the renderer Zustand stores.
 * Declares the full state shapes (fields plus action signatures) consumed by
 * the settings, toast, queue, log, conversion, error, and audio-extraction
 * stores. The concrete store instances are created in the sibling store files
 * (settingsStore.ts, toastStore.ts, queueStore.ts, logStore.ts,
 * conversionStore.ts, errorStore.ts, audioExtractStore.ts) and are shared by
 * the React UI components in the renderer process.
 *
 * Exports:
 *  - HwAccelStored()      - persisted hardware acceleration snapshot
 *  - SettingsState()      - settings store state + actions
 *  - ToastType            - union of toast severities
 *  - Toast()              - a single toast notification
 *  - ToastState()         - toast store state + actions
 *  - DismissedAlertsState() - dismissed alert banner state + actions
 *  - QueueState()         - conversion queue store state + actions
 *  - LogState()           - log store state + actions
 *  - ProgressData()       - progress subset tracked during conversion
 *  - ConversionState()    - conversion form store state + actions
 *  - ErrorState()         - error store state + actions
 *  - TaskProgress         - progress subset surfaced for audio extraction
 *  - AudioExtractState()  - audio extraction store state + actions
 *  - VideoCutState()      - video cut form draft store state + actions
 */

import type {
  AppError,
  ConversionProfile,
  ConversionProgress,
  EncoderType,
  ErrorCodeType,
  HwAccelMode,
  LogEntry,
  MediaStreamInfo,
  ProfileCategory,
  QueueJob,
  MuxQueueJob,
  RemuxInput,
  ThumbnailStrip,
  UpdateInfo,
  UpdateProgress,
  WaveformData,
  WhenDoneAction,
} from '../../shared/types';
import type { DemuxMediaPreferences, DemuxTarget, RemuxWarning } from '../../shared/codec-containers';
import type { AuditEntry } from '../../shared/audit';
import type { AiSettingsView } from '../../shared/ai/settings';
import type { AIProviderId } from '../../shared/ai/types';
import type { ConversationMessage } from '../components/copilot/types';
import type {
  WorkflowBackend,
  WorkflowDefinition,
  WorkflowEdge,
  WorkflowIssue,
  WorkflowMediaKind,
  WorkflowNode,
  WorkflowNodeKind,
  WorkflowPosition,
  WorkflowProgressEvent,
  WorkflowRunState,
  WorkflowSettings,
  WorkflowStartRequest,
} from '../../shared/workflows/types';
import type { HistoryEntry, HistoryFamily, HistorySource, HistoryStatus } from '../../shared/history/types';

/**
 * Persisted hardware acceleration settings.
 * Stored as JSON in localStorage under HWACCEL_STORAGE_KEY ('encodex-hwaccel')
 * and read back on startup by the settings store. Each field is validated
 * against the known option lists during reads; invalid values fall back to the
 * defaults from HWACCEL_DEFAULTS / ENCODER_TYPE_DEFAULT.
 * @interface HwAccelStored
 * @property {boolean} hardwareAcceleration - Whether hardware acceleration is enabled.
 * @property {HwAccelMode} hwaccelMode - Selected acceleration mode ('auto' or 'encode').
 * @property {EncoderType} encoderType - Encoder preference ('auto', 'hardware', or 'software').
 */
export interface HwAccelStored {
  hardwareAcceleration: boolean;
  hwaccelMode: HwAccelMode;
  encoderType: EncoderType;
}

/**
 * State of the settings store.
 * Holds the user-configurable application settings: the transcoder backend,
 * hardware acceleration preferences (persisted to localStorage), and the
 * always-on-top window flag (persisted to localStorage and forwarded to the
 * main process). Initialized from TRANSCODER_TYPES[0] ('FFMPEG') and the
 * persisted values read at module load time.
 * @interface SettingsState
 * @property {string} transcoder - Active transcoder backend identifier ('FFMPEG' | 'FFTOOL' | 'BMF').
 * @property {(t: string) => void} setTranscoder - Sets the active transcoder backend.
 * @property {boolean} hardwareAcceleration - Whether hardware acceleration is enabled.
 * @property {HwAccelMode} hwaccelMode - Hardware acceleration mode ('auto' or 'encode').
 * @property {EncoderType} encoderType - Encoder preference ('auto' | 'hardware' | 'software').
 * @property {(enabled: boolean) => void} setHardwareAcceleration - Enables/disables hardware acceleration and persists the change.
 * @property {(mode: HwAccelMode) => void} setHwaccelMode - Sets the acceleration mode and persists the change.
 * @property {(type: EncoderType) => void} setEncoderType - Sets the encoder preference and persists the change.
 * @property {boolean} alwaysOnTop - Whether the window should stay on top of other windows.
 * @property {(flag: boolean) => void} setAlwaysOnTop - Sets always-on-top and persists it via localStorage + electronAPI.
 * @property {boolean} drawerCondensed - Whether the navigation drawer is condensed (icons only).
 * @property {(condensed: boolean) => void} setDrawerCondensed - Sets the drawer condensed flag and persists it.
 * @property {boolean} launchAtLogin - Whether the app should launch at OS startup.
 * @property {(enabled: boolean) => void} setLaunchAtLogin - Sets launch-at-login, persists it, and forwards it to the main process.
 * @property {string} outputFolder - Global output folder used when a job has no override.
 * @property {string} defaultOutputFolder - OS-specific Videos folder used when the global setting is cleared.
 * @property {(folder: string) => void} setOutputFolder - Persists the global output folder via the main process.
 * @property {boolean} monitoringEnabled - Whether error reporting (monitoring) is consented.
 * @property {(enabled: boolean) => void} setMonitoringEnabled - Sets monitoring consent, forwards it to the main process, and adopts the authoritative result.
 * @property {boolean} mcpEnabled - Whether the embedded MCP HTTP server is enabled.
 * @property {number} mcpPort - TCP port the embedded MCP server binds on 127.0.0.1.
 * @property {string} mcpToken - Optional bearer token MCP clients must send.
 * @property {(enabled: boolean) => void} setMcpEnabled - Enables/disables the MCP server, persists it, and live-reconciles it in the main process.
 * @property {(port: number) => void} setMcpPort - Sets the MCP server port, persists it, and adopts the sanitized result.
 * @property {(token: string) => void} setMcpToken - Sets the MCP server bearer token, persists it, and adopts the sanitized result.
 * @property {number} queueConcurrency - Number of batch jobs run in parallel (1-4).
 * @property {(concurrency: number) => void} setQueueConcurrency - Sets the batch concurrency, persists it, and forwards it to the main process.
 * @property {WhenDoneAction} whenDone - Power action performed when the batch queue drains ('none' leaves the machine alone).
 * @property {(action: WhenDoneAction) => void} setWhenDone - Sets the when-done action, persists it, and forwards it to the main process.
 */
export interface SettingsState {
  transcoder: string;
  setTranscoder: (t: string) => void;
  hardwareAcceleration: boolean;
  hwaccelMode: HwAccelMode;
  encoderType: EncoderType;
  setHardwareAcceleration: (enabled: boolean) => void;
  setHwaccelMode: (mode: HwAccelMode) => void;
  setEncoderType: (type: EncoderType) => void;
  alwaysOnTop: boolean;
  setAlwaysOnTop: (flag: boolean) => void;
  drawerCondensed: boolean;
  setDrawerCondensed: (condensed: boolean) => void;
  launchAtLogin: boolean;
  setLaunchAtLogin: (enabled: boolean) => void;
  outputFolder: string;
  defaultOutputFolder: string;
  setOutputFolder: (folder: string) => void;
  desktopNotificationsEnabled: boolean;
  setDesktopNotificationsEnabled: (enabled: boolean) => void;
  analyticsEnabled: boolean;
  analyticsBackend: string;
  telemetryConsentAnswered: boolean;
  setTelemetryConsentAnswered: (answered: boolean) => void;
  setTelemetryEnabled: (enabled: boolean) => void;
  mcpEnabled: boolean;
  mcpPort: number;
  mcpToken: string;
  setMcpEnabled: (enabled: boolean) => void;
  setMcpPort: (port: number) => void;
  setMcpToken: (token: string) => void;
  queueConcurrency: number;
  setQueueConcurrency: (concurrency: number) => void;
  whenDone: WhenDoneAction;
  setWhenDone: (action: WhenDoneAction) => void;
}

/**
 * Toast notification type.
 * @typedef {string} ToastType
 * @property {'success'} success - Success notification.
 * @property {'error'} error - Error notification.
 * @property {'warning'} warning - Warning notification.
 * @property {'info'} info - Informational notification.
 */
export type ToastType = 'success' | 'error' | 'warning' | 'info';

/**
 * A toast notification message.
 * Created by the toast store with a monotonically increasing `toast-<n>` id.
 * @interface Toast
 * @property {string} id - Unique identifier (format 'toast-<counter>').
 * @property {ToastType} type - Severity/kind of the toast.
 * @property {string} message - Main toast text.
 * @property {string} [detail] - Optional secondary detail line.
 * @property {number} [duration] - Optional display duration in milliseconds; the UI falls back to a default when omitted.
 */
/** Interpolation values for a translated toast message or detail line. */
export type ToastValues = Record<string, string | number>;

/** Action button metadata that can be attached to a toast notification. */
export interface ToastAction {
  label: string;
  labelKey?: string;
  onClick: () => void;
}

/** Toast notification payload stored and rendered by the toast store/UI. */
export interface Toast {
  id: string;
  type: ToastType;
  message: string;
  values?: ToastValues;
  detail?: string;
  detailValues?: ToastValues;
  duration?: number;
  action?: ToastAction;
}

/**
 * State of the toast store.
 * Maintains the list of active toasts and the actions used to add (including
 * the convenience wrappers success/error/warning/info) and remove them.
 * @interface ToastState
 * @property {Toast[]} toasts - Active toasts in the order they were added.
 * @property {(type: ToastType, message: string, detail?: string, duration?: number) => void} addToast - Appends a new toast with an auto-generated id.
 * @property {(id: string) => void} removeToast - Removes the toast with the given id.
 * @property {(message: string, detail?: string, duration?: number) => void} success - Adds a 'success' toast.
 * @property {(message: string, detail?: string, duration?: number) => void} error - Adds an 'error' toast.
 * @property {(message: string, detail?: string, duration?: number) => void} warning - Adds a 'warning' toast.
 * @property {(message: string, detail?: string, duration?: number) => void} info - Adds an 'info' toast.
 */
export interface ToastState {
  toasts: Toast[];
  addToast: (
    type: ToastType,
    message: string,
    detail?: string,
    duration?: number,
    action?: ToastAction,
    values?: ToastValues,
    detailValues?: ToastValues,
  ) => void;
  removeToast: (id: string) => void;
  success: (
    message: string,
    detail?: string,
    duration?: number,
    action?: ToastAction,
    values?: ToastValues,
    detailValues?: ToastValues,
  ) => void;
  error: (
    message: string,
    detail?: string,
    duration?: number,
    action?: ToastAction,
    values?: ToastValues,
    detailValues?: ToastValues,
  ) => void;
  warning: (
    message: string,
    detail?: string,
    duration?: number,
    action?: ToastAction,
    values?: ToastValues,
    detailValues?: ToastValues,
  ) => void;
  info: (
    message: string,
    detail?: string,
    duration?: number,
    action?: ToastAction,
    values?: ToastValues,
    detailValues?: ToastValues,
  ) => void;
}

/**
 * State of the dismissed-alerts store.
 * Remembers which inline alert banners the user has dismissed so they do not
 * reappear on page navigation. Held in memory only (not persisted to
 * localStorage), so dismissals survive navigating between pages but are reset
 * when the app closes.
 * @interface DismissedAlertsState
 * @property {string[]} dismissed - Alert keys the user has dismissed this session.
 * @property {(key: string) => boolean} isDismissed - Whether the alert with the given key has been dismissed.
 * @property {(key: string) => void} dismiss - Marks the alert with the given key as dismissed.
 */
export interface DismissedAlertsState {
  dismissed: string[];
  isDismissed: (key: string) => boolean;
  dismiss: (key: string) => void;
}

/**
 * State of the conversion queue store.
 * Holds the ordered list of pending/completed conversion jobs (QueueJob) and
 * the actions for bulk-setting, adding, removing, updating, and clearing them.
 * Live per-job progress snapshots (ConversionProgress) are kept separately so
 * the queue list can render fps/speed/ETA without replacing job records.
 * @interface QueueState
 * @property {QueueJob[]} jobs - The list of conversion jobs in the queue.
 * @property {Record<string, ConversionProgress>} progress - Live progress
 *   snapshots keyed by job id (percent, time, fps, speed, eta, bitrate).
 * @property {(jobs: QueueJob[]) => void} setJobs - Replaces the entire job list.
 * @property {(job: QueueJob) => void} addJob - Appends a job to the end of the queue.
 * @property {(id: string) => void} removeJob - Removes the job with the given id.
 * @property {(job: QueueJob) => void} updateJob - Replaces the job matching job.id (no-op if not found).
 * @property {(id: string, data: ConversionProgress) => void} updateProgress -
 *   Stores the latest progress snapshot for the job with the given id.
 * @property {() => void} clearJobs - Removes all jobs from the queue.
 */
export interface QueueState {
  jobs: QueueJob[];
  progress: Record<string, ConversionProgress>;
  setJobs: (jobs: QueueJob[]) => void;
  addJob: (job: QueueJob) => void;
  removeJob: (id: string) => void;
  updateJob: (job: QueueJob) => void;
  updateProgress: (id: string, data: ConversionProgress) => void;
  clearJobs: () => void;
}

/** Preload bridge contract used by the workflow store to access workflow IPC operations. */
export interface WorkflowBridge {
  workflowList?: () => Promise<WorkflowDefinition[]>;
  workflowGet?: (id: string) => Promise<WorkflowDefinition | null>;
  workflowSave?: (definition: WorkflowDefinition) => Promise<WorkflowDefinition>;
  workflowDelete?: (id: string) => Promise<boolean>;
  workflowDuplicate?: (request: { id: string; name?: string }) => Promise<WorkflowDefinition | null>;
  workflowImport?: () => Promise<WorkflowDefinition | null>;
  workflowExport?: (id: string) => Promise<string | null>;
  workflowStart?: (request: WorkflowStartRequest) => Promise<string>;
  workflowCancel?: (runId: string) => Promise<boolean>;
  onWorkflowStatus?: (cb: (event: WorkflowProgressEvent) => void) => () => void;
  onWorkflowProgress?: (cb: (event: WorkflowProgressEvent) => void) => () => void;
  onWorkflowEvent?: (cb: (event: WorkflowProgressEvent) => void) => () => void;
}

/**
 * State of the Workflows graph editor store.
 *
 * Holds the saved definition library, the graph currently being edited,
 * validation issues, selection state, and local run progress. Library
 * operations are routed through the preload bridge with in-memory fallbacks.
 * @interface WorkflowState
 */
export interface WorkflowState {
  definitions: WorkflowDefinition[];
  activeDefinition: WorkflowDefinition | null;
  selectedNodeId: string | null;
  validationIssues: WorkflowIssue[];
  isDirty: boolean;
  isInitialized: boolean;
  runs: Record<string, WorkflowRunState>;
  runtimeInputPath: string | null;
  detectedMediaKind: WorkflowMediaKind | null;
  selectedRunId: string | null;
  backendStatus: Record<WorkflowBackend, boolean>;
  setDefinitions: (definitions: WorkflowDefinition[]) => void;
  initialize: () => Promise<WorkflowDefinition[]>;
  newWorkflow: () => void;
  loadWorkflow: (id: string) => Promise<WorkflowDefinition | null>;
  saveWorkflow: () => Promise<WorkflowDefinition | null>;
  saveWorkflowAs: (name: string) => Promise<WorkflowDefinition | null>;
  deleteWorkflow: (id: string) => Promise<boolean>;
  duplicateWorkflow: (id: string) => Promise<WorkflowDefinition | null>;
  importWorkflow: () => Promise<WorkflowDefinition | null>;
  exportWorkflow: (id: string) => Promise<string | null>;
  renameWorkflow: (name: string) => void;
  updateSettings: (patch: Partial<WorkflowSettings>) => void;
  selectNode: (id: string | null) => void;
  addNode: (kind: WorkflowNodeKind, position: WorkflowPosition) => string;
  removeNode: (id: string) => void;
  updateNode: (id: string, patch: Partial<WorkflowNode>) => void;
  addEdge: (edge: WorkflowEdge) => void;
  replaceEdge: (id: string, patch: Partial<WorkflowEdge>) => void;
  removeEdge: (id: string) => void;
  validate: () => WorkflowIssue[];
  setBackendStatus: (backend: WorkflowBackend, available: boolean) => void;
  setRuntimeInputPath: (path: string | null) => void;
  setDetectedMediaKind: (mediaKind: WorkflowMediaKind | null) => void;
  selectRun: (runId: string | null) => void;
  clearRuns: () => void;
  startRun: (runId: string, workflowId?: string, workflowName?: string) => void;
  updateRun: (event: WorkflowProgressEvent) => void;
}

/**
 * State of the dedicated remux/demux mux queue store.
 * Mirrors {@link QueueState} and adds the queue's paused flag and concurrency
 * cap so the Remux/Demux pages can show queue status without being on the
 * queue page.
 * @interface MuxQueueState
 * @property {MuxQueueJob[]} jobs - The list of mux queue jobs.
 * @property {Record<string, ConversionProgress>} progress - Live progress
 *   snapshots keyed by job id.
 * @property {boolean} paused - True while the mux queue is paused.
 * @property {number} concurrency - The mux queue's parallel-job cap.
 * @property {(jobs: MuxQueueJob[]) => void} setJobs - Replaces the entire job list.
 * @property {(job: MuxQueueJob) => void} addJob - Appends a job to the queue.
 * @property {(id: string) => void} removeJob - Removes the job with the given id.
 * @property {(job: MuxQueueJob) => void} updateJob - Replaces the job matching job.id.
 * @property {(id: string, data: ConversionProgress) => void} updateProgress -
 *   Stores the latest progress snapshot for the job with the given id.
 * @property {() => void} clearJobs - Removes all jobs from the queue.
 * @property {(paused: boolean) => void} setPaused - Records the paused flag.
 * @property {(concurrency: number) => void} setConcurrency - Records the cap.
 */
export interface MuxQueueState {
  jobs: MuxQueueJob[];
  progress: Record<string, ConversionProgress>;
  paused: boolean;
  concurrency: number;
  setJobs: (jobs: MuxQueueJob[]) => void;
  addJob: (job: MuxQueueJob) => void;
  removeJob: (id: string) => void;
  updateJob: (job: MuxQueueJob) => void;
  updateProgress: (id: string, data: ConversionProgress) => void;
  clearJobs: () => void;
  setPaused: (paused: boolean) => void;
  setConcurrency: (concurrency: number) => void;
}

/**
 * State of the application log store.
 * Holds the in-memory ring of log entries shown in the log viewer. Entries are
 * capped at LOG_MAX_ENTRIES (2000); older entries are dropped when new ones are
 * appended.
 * @interface LogState
 * @property {LogEntry[]} entries - Log entries in chronological order.
 * @property {(entry: LogEntry) => void} addEntry - Appends an entry, trimming the oldest entry when at capacity.
 * @property {() => void} clear - Empties the log.
 * @property {(entries: LogEntry[]) => void} replaceEntries - Replaces the whole list, used by the detached Logs window to seed its store from the shared history.
 */
export interface LogState {
  entries: LogEntry[];
  addEntry: (entry: LogEntry) => void;
  clear: () => void;
  replaceEntries: (entries: LogEntry[]) => void;
}

/**
 * State of the audit store.
 * Holds the in-memory ring of mutating-operation audit records (AuditEntry)
 * surfaced by the embedded MCP server, capped at LOG_MAX_ENTRIES (2000).
 * @interface AuditState
 * @property {AuditEntry[]} entries - Audit records in chronological order, oldest first.
 * @property {(entry: AuditEntry) => void} addEntry - Appends a record, trimming the oldest when at capacity.
 * @property {() => void} clear - Empties the audit trail.
 */
export interface AuditState {
  entries: AuditEntry[];
  addEntry: (entry: AuditEntry) => void;
  clear: () => void;
}

/**
 * Conversion progress subset tracked by the conversion store.
 * A trimmed-down view of ConversionProgress (fps and bitrate are dropped) that
 * is also the shape used by the audio extraction task progress.
 * @interface ProgressData
 * @property {number} percent - Progress percentage (0-100).
 * @property {string} time - Current output timestamp (HH:MM:SS).
 * @property {string} speed - Speed relative to realtime (e.g. '3.5x').
 * @property {string} eta - Estimated remaining time.
 */
export interface ProgressData {
  percent: number;
  time: string;
  speed: string;
  eta: string;
}

/**
 * State of the conversion form store.
 * Holds every user-editable field of the main conversion form plus the live
 * progress of the current conversion. All setter actions mark the form as
 * dirty (isDirty = true) so the UI can warn about unsaved changes. Defaults are
 * taken from CONVERSION_DEFAULTS, TRANSCODER_TYPES[0] ('FFMPEG') and
 * ENCODER_TYPE_DEFAULT ('auto').
 * @interface ConversionState
 * @property {string | null} inputFile - Absolute path of the input file, or null.
 * @property {string | null} outputFile - Absolute path of the output file, or null.
 * @property {boolean} outputUserSet - Whether the user chose the output manually (vs. auto-suggested).
 * @property {string} videoCodec - Selected video encoder (default 'libx264').
 * @property {string} audioCodec - Selected audio encoder (default 'aac').
 * @property {string} videoBitrate - Target video bitrate (default '2000k').
 * @property {string} audioBitrate - Target audio bitrate (default '192k').
 * @property {number} qscale - Video quality scale, 1 (best) to 31 (worst); default 23.
 * @property {string} scale - Output resolution WIDTHxHEIGHT (default '1920x1080').
 * @property {string} rotate - Output rotation angle ('' | '90' | '180' | '270'); default ''.
 * @property {boolean} flipH - Whether to mirror the output horizontally; default false.
 * @property {boolean} flipV - Whether to mirror the output vertically; default false.
 * @property {string} pixelFormat - Output pixel format (default 'yuv420p').
 * @property {string[]} videoFilters - Ordered user video-filter expressions
 *   merged into the single `-vf` chain after scale/rotation; only honored in
 *   re-encode mode; default empty.
 * @property {boolean} copyMode - Whether to stream-copy streams instead of re-encoding.
 * @property {string} transcoder - Active transcoder backend ('FFMPEG' | 'FFTOOL' | 'BMF').
 * @property {EncoderType} encoderType - Encoder preference ('auto' | 'hardware' | 'software').
 * @property {boolean} isConverting - Whether a conversion is currently running.
 * @property {boolean} isPaused - Whether the current conversion is paused.
 * @property {boolean} isDirty - Whether the form differs from the initial state (unsaved edits).
 * @property {ProgressData | null} progress - Live progress of the current conversion, or null.
 * @property {(file: string | null) => void} setInputFile - Sets the input file and marks the form dirty.
 * @property {(file: string | null) => void} setOutputFile - Sets a user-chosen output file, marks outputUserSet, and marks the form dirty.
 * @property {(file: string | null) => void} setOutputAuto - Sets an auto-suggested output file and marks the form dirty (does not set outputUserSet).
 * @property {(codec: string) => void} setVideoCodec - Sets the video codec and marks the form dirty.
 * @property {(codec: string) => void} setAudioCodec - Sets the audio codec and marks the form dirty.
 * @property {(bitrate: string) => void} setVideoBitrate - Sets the video bitrate and marks the form dirty.
 * @property {(bitrate: string) => void} setAudioBitrate - Sets the audio bitrate and marks the form dirty.
 * @property {(q: number) => void} setQscale - Sets the qscale and marks the form dirty.
 * @property {(s: string) => void} setScale - Sets the output scale and marks the form dirty.
 * @property {(a: string) => void} setRotate - Sets the rotation angle ('', '90', '180', '270') and marks the form dirty.
 * @property {(v: boolean) => void} setFlipH - Toggles horizontal mirroring and marks the form dirty.
 * @property {(v: boolean) => void} setFlipV - Toggles vertical mirroring and marks the form dirty.
 * @property {(f: string) => void} setPixelFormat - Sets the pixel format and marks the form dirty.
 * @property {(filters: string[]) => void} setVideoFilters - Replaces the ordered video-filter entries and marks the form dirty.
 * @property {(entry: string) => void} addVideoFilter - Appends a video-filter entry and marks the form dirty.
 * @property {(index: number) => void} removeVideoFilter - Removes the filter entry at the given index and marks the form dirty.
 * @property {(c: boolean) => void} setCopyMode - Sets copy mode and marks the form dirty.
 * @property {(t: string) => void} setTranscoder - Sets the transcoder and marks the form dirty.
 * @property {(type: EncoderType) => void} setEncoderType - Sets the encoder type and marks the form dirty.
 * @property {(v: boolean) => void} setIsConverting - Sets the converting flag; clearing it also resets isPaused to false.
 * @property {(v: boolean) => void} setIsPaused - Sets the paused flag.
 * @property {(p: ProgressData | null) => void} setProgress - Sets the live conversion progress (or null to clear).
 * @property {() => void} resetForm - Restores all form fields and progress to their initial values.
 */
export interface ConversionState {
  inputFile: string | null;
  outputFile: string | null;
  outputUserSet: boolean;
  videoCodec: string;
  audioCodec: string;
  videoBitrate: string;
  audioBitrate: string;
  qscale: number;
  scale: string;
  rotate: string;
  flipH: boolean;
  flipV: boolean;
  pixelFormat: string;
  videoFilters: string[];
  copyMode: boolean;
  transcoder: string;
  encoderType: EncoderType;
  isConverting: boolean;
  isPaused: boolean;
  isDirty: boolean;
  progress: ProgressData | null;
  setInputFile: (file: string | null) => void;
  setOutputFile: (file: string | null) => void;
  setOutputAuto: (file: string | null) => void;
  setVideoCodec: (codec: string) => void;
  setAudioCodec: (codec: string) => void;
  setVideoBitrate: (bitrate: string) => void;
  setAudioBitrate: (bitrate: string) => void;
  setQscale: (q: number) => void;
  setScale: (s: string) => void;
  setRotate: (a: string) => void;
  setFlipH: (v: boolean) => void;
  setFlipV: (v: boolean) => void;
  setPixelFormat: (f: string) => void;
  setVideoFilters: (filters: string[]) => void;
  addVideoFilter: (entry: string) => void;
  removeVideoFilter: (index: number) => void;
  setCopyMode: (c: boolean) => void;
  setTranscoder: (t: string) => void;
  setEncoderType: (type: EncoderType) => void;
  setIsConverting: (v: boolean) => void;
  setIsPaused: (v: boolean) => void;
  setProgress: (p: ProgressData | null) => void;
  resetForm: () => void;
}

/**
 * State of the application error store.
 * Holds the currently displayed error and a bounded history of recent errors
 * (capped at ERROR_HISTORY_MAX, i.e. 50 entries). Errors are normalized into
 * AppError instances via formatError / createError before being stored.
 * @interface ErrorState
 * @property {AppError | null} currentError - The error currently displayed, or null when none.
 * @property {AppError[]} errorHistory - Recent errors in chronological order, oldest first, capped at ERROR_HISTORY_MAX.
 * @property {(err: unknown) => void} showError - Normalizes an unknown thrown value, records it, and forwards it to the unified toast viewport.
 * @property {(code: ErrorCodeType, detail?: string) => void} showErrorMessage - Builds an AppError from a code, records it, and forwards it to the unified toast viewport.
 * @property {(err: unknown) => void} recordError - Records an error without emitting a toast, for callers that already showed a domain-specific toast.
 * @property {() => void} clearError - Clears the current error.
 * @property {() => void} clearHistory - Clears the entire error history.
 */
export interface ErrorState {
  currentError: AppError | null;
  errorHistory: AppError[];
  showError: (err: unknown) => void;
  showErrorMessage: (code: ErrorCodeType, detail?: string) => void;
  recordError: (err: unknown) => void;
  clearError: () => void;
  clearHistory: () => void;
}

/**
 * Subset of conversion progress surfaced to audio extraction tasks.
 * Picks the percent/time/speed/eta fields from ConversionProgress, matching
 * ProgressData (the two shapes are structurally identical).
 * @typedef {Pick<ConversionProgress, 'percent'|'time'|'speed'|'eta'>} TaskProgress
 */
export type TaskProgress = Pick<ConversionProgress, 'percent' | 'time' | 'speed' | 'eta'>;

/**
 * State of the audio extraction store.
 * Holds the audio extraction form (input file, preview, audio streams, output)
 * and settings (codec/bitrate), plus the live state and progress of the running
 * extraction. The extraction itself is delegated to
 * window.electronAPI.convertFile with transcoder TRANSCODER_TYPES[0] ('FFMPEG').
 * @interface AudioExtractState
 * @property {string} input - Absolute path of the input media file.
 * @property {string | null} preview - Data URL of a preview frame/image, or null.
 * @property {MediaStreamInfo[]} audioStreams - Audio streams detected in the input file.
 * @property {string} output - Absolute path of the output audio file.
 * @property {string} audioCodec - Audio encoder used for extraction (default AUDIO_EXTRACT_DEFAULT_CODEC, 'libmp3lame').
 * @property {string} audioBitrate - Target audio bitrate (default BITRATE_OPTIONS[1], '192k').
 * @property {boolean} isDirty - Whether the form has been configured/edited by the user (unsaved work).
 * @property {boolean} isConverting - Whether an extraction is currently running.
 * @property {boolean} isPaused - Whether the running extraction is paused.
 * @property {TaskProgress | null} progress - Live extraction progress, or null.
 * @property {(file: string) => void} setInput - Sets the input file path.
 * @property {(preview: string | null) => void} setPreview - Sets the preview data URL (or null to clear).
 * @property {(streams: MediaStreamInfo[]) => void} setAudioStreams - Sets the detected audio streams.
 * @property {(output: string) => void} setOutput - Sets the output file path.
 * @property {(codec: string) => void} setAudioCodec - Sets the audio codec.
 * @property {(bitrate: string) => void} setAudioBitrate - Sets the audio bitrate.
 * @property {(v: boolean) => void} setIsPaused - Sets the paused flag.
 * @property {(p: TaskProgress | null) => void} setProgress - Sets the live extraction progress (or null to clear).
 * @property {() => void} clearSelection - Resets input, preview, audio streams, and output.
 * @property {() => Promise<void>} startExtract - Validates input/output, shows errors if missing, and starts the extraction via electronAPI.convertFile.
 * @property {() => Promise<void>} pauseExtract - Pauses the running extraction via electronAPI.pauseConversion.
 * @property {() => Promise<void>} resumeExtract - Resumes the extraction via electronAPI.resumeConversion.
 * @property {() => Promise<void>} cancelExtract - Cancels the extraction via electronAPI.cancelConversion and resets conversion flags.
 */
export interface AudioExtractState {
  input: string;
  preview: string | null;
  audioStreams: MediaStreamInfo[];
  output: string;
  audioCodec: string;
  audioBitrate: string;
  isDirty: boolean;
  isConverting: boolean;
  isPaused: boolean;
  progress: TaskProgress | null;
  setInput: (file: string) => void;
  setPreview: (preview: string | null) => void;
  setAudioStreams: (streams: MediaStreamInfo[]) => void;
  setOutput: (output: string) => void;
  setAudioCodec: (codec: string) => void;
  setAudioBitrate: (bitrate: string) => void;
  setIsPaused: (v: boolean) => void;
  setProgress: (p: TaskProgress | null) => void;
  clearSelection: () => void;
  startExtract: () => Promise<void>;
  pauseExtract: () => Promise<void>;
  resumeExtract: () => Promise<void>;
  cancelExtract: () => Promise<void>;
}

/**
 * State of the video cut form draft store.
 * Holds the user-editable cut form fields (source/output paths, cut window,
 * audio toggle) persisted to localStorage under VIDEO_CUT_DRAFT_STORAGE_KEY so
 * the draft survives navigating away and back. Media-derived state (playhead,
 * waveform, thumbnails) is NOT part of this store - it is re-derived on
 * remount. The only run state tracked here is `isCutting`, a boolean mirror of
 * the live cut job that drives the navigation drawer's activity blip.
 * @interface VideoCutState
 * @property {string} input - Absolute path of the selected source video, or '' when none.
 * @property {string} output - Absolute path of the output file, or '' when none.
 * @property {string} startTime - Cut start time as an `HH:MM:SS[.mmm]` string.
 * @property {string} endTime - Cut end time, or '' when using the duration mode.
 * @property {string} duration - Cut duration (used when `useDuration` is on).
 * @property {boolean} useDuration - Whether the cut window uses start + duration instead of start/end.
 * @property {boolean} includeAudio - Whether the audio stream is kept in the output.
 * @property {boolean} isCutting - Whether a cut job is currently running (mirrors the live cut task; drives the nav blip).
 * @property {TaskProgress | null} progress - Live cut progress, or null when idle.
 * @property {WaveformData | null} waveform - Cached timeline waveform, or null until extracted. Kept in memory only.
 * @property {string | null} waveformKey - Cache key (`input::duration`) the waveform belongs to, or null.
 * @property {ThumbnailStrip | null} thumbnails - Cached timeline thumbnail strip, or null until extracted. Kept in memory only.
 * @property {string | null} thumbnailsKey - Cache key (`input::duration`) the thumbnails belong to, or null.
 * @property {number | null} zoom - Cached timeline zoom level (pixels per second), or null. Kept in memory only.
 * @property {string | null} zoomKey - Cache key (`input::duration`) the zoom belongs to, or null.
 * @property {(file: string) => void} setInput - Sets the source video path and persists the draft.
 * @property {(file: string) => void} setOutput - Sets the output path and persists the draft.
 * @property {(time: string) => void} setStartTime - Sets the start time and persists the draft.
 * @property {(time: string) => void} setEndTime - Sets the end time and persists the draft.
 * @property {(duration: string) => void} setDuration - Sets the duration and persists the draft.
 * @property {(use: boolean) => void} setUseDuration - Sets the use-duration flag and persists the draft.
 * @property {(include: boolean) => void} setIncludeAudio - Sets the audio toggle and persists the draft.
 * @property {(data: WaveformData | null, key?: string | null) => void} cacheWaveform - Caches the waveform (and its key), or clears it.
 * @property {(data: ThumbnailStrip | null, key?: string | null) => void} cacheThumbnails - Caches the thumbnails (and their key), or clears them.
 * @property {(zoom: number | null, key?: string | null) => void} cacheZoom - Caches the timeline zoom (and its key), or clears it.
 * @property {(v: boolean) => void} setIsCutting - Sets the running-cut flag.
 * @property {(p: TaskProgress | null) => void} setProgress - Sets the live cut progress (or null to clear).
 * @property {() => void} resetForm - Clears every draft field, the media cache, and the persisted snapshot.
 */
export interface VideoCutState {
  input: string;
  output: string;
  startTime: string;
  endTime: string;
  duration: string;
  useDuration: boolean;
  includeAudio: boolean;
  isCutting: boolean;
  progress: TaskProgress | null;
  waveform: WaveformData | null;
  waveformKey: string | null;
  thumbnails: ThumbnailStrip | null;
  thumbnailsKey: string | null;
  zoom: number | null;
  zoomKey: string | null;
  setInput: (file: string) => void;
  setOutput: (file: string) => void;
  setStartTime: (time: string) => void;
  setEndTime: (time: string) => void;
  setDuration: (duration: string) => void;
  setUseDuration: (use: boolean) => void;
  setIncludeAudio: (include: boolean) => void;
  cacheWaveform: (data: WaveformData | null, key?: string | null) => void;
  cacheThumbnails: (data: ThumbnailStrip | null, key?: string | null) => void;
  cacheZoom: (zoom: number | null, key?: string | null) => void;
  setIsCutting: (v: boolean) => void;
  setProgress: (p: TaskProgress | null) => void;
  resetForm: () => void;
}

/**
 * State of the remux store.
 * Holds the remux form (input file, target container, probed source streams,
 * selected `-map` specs, added subtitle/audio/cover assets, chapters file) plus
 * the live warnings and run state of the remux operation. Remux is always a
 * lossless `-c copy` re-mux; form changes rebuild `selectedMaps`/`additionalInputs`
 * that `buildRemuxPlan` turns into `ConversionOptions`.
 * @interface RemuxState
 * @property {string} input - Absolute path of the source media file.
 * @property {string} container - Target container extension (default 'mkv').
 * @property {MediaStreamInfo[]} streams - Probed source streams.
 * @property {string[]} selectedMaps - Ordered `-map` specs for the primary input.
 * @property {RemuxInput[]} addedSubtitles - Added subtitle track inputs.
 * @property {RemuxInput[]} addedAudio - Added audio track inputs.
 * @property {MediaStreamInfo[]} addedAudioInfo - Probed info of added audio streams, parallel to addedAudio.
 * @property {RemuxInput | null} thumbnail - Cover-art input, if any.
 * @property {string | null} chaptersFile - FFMETADATA chapters file, if any.
 * @property {boolean} copyChapters - Whether source chapters are preserved.
 * @property {number | null} audioSyncSeconds - Signed audio delay (lossless re-read).
 * @property {string[]} videoFilters - Ordered video filter chain; a non-empty
 *   chain turns the remux into a re-encode.
 * @property {string} output - Absolute path of the remuxed output file.
 * @property {RemuxWarning[]} warnings - Live container-compatibility warnings.
 * @property {boolean} isDirty - Whether the form has been configured by the user.
 * @property {boolean} isConverting - Whether a remux is currently running.
 * @property {boolean} isPaused - Whether the running remux is paused.
 * @property {TaskProgress | null} progress - Live remux progress, or null.
 * @property {(file: string) => void} setInput - Probes the input and populates streams.
 * @property {(container: string) => void} setContainer - Sets the target container and recomputes warnings.
 * @property {(map: string) => void} toggleStream - Adds/removes a `-map` spec.
 * @property {(selected: boolean) => void} setAllStreamsSelected - Selects all (or none) source streams.
 * @property {(input: RemuxInput) => void} addSubtitleFile - Adds Subtitle track.
 * @property {(input: RemuxInput, info?: MediaStreamInfo) => void} addAudioFile - Adds an audio track.
 * @property {(index: number) => void} removeAddedStream - Removes an added subtitle/audio input.
 * @property {(index: number, seconds: number) => void} setAddedStreamSync - Sets per-input sync.
 * @property {(index: number, codec: string) => void} setAddedStreamCodec - Sets per-input codec.
 * @property {(seconds: number | null) => void} setAudioSync - Sets primary audio delay.
 * @property {(input: RemuxInput | null) => void} setThumbnail - Sets/clears cover art.
 * @property {(file: string | null) => void} setChaptersFile - Sets/clears the chapters file.
 * @property {(v: boolean) => void} setCopyChapters - Toggles chapter copy.
 * @property {(filters: string[]) => void} setVideoFilters - Replaces the video filter chain (a non-empty chain forces re-encoding).
 * @property {(output: string) => void} setOutput - Sets the output path.
 * @property {(p: TaskProgress | null) => void} setProgress - Sets the live remux progress (or null to clear).
 * @property {() => Promise<void>} startRemux - Validates and runs the remux via convertFile.
 * @property {() => Promise<void>} pause - Pauses the running remux.
 * @property {() => Promise<void>} resume - Resumes the remux.
 * @property {() => Promise<void>} cancel - Cancels the remux.
 * @property {() => void} clearSelection - Resets the form to its initial state.
 */
export interface RemuxState {
  input: string;
  container: string;
  streams: MediaStreamInfo[];
  selectedMaps: string[];
  addedSubtitles: RemuxInput[];
  addedAudio: RemuxInput[];
  addedAudioInfo: MediaStreamInfo[];
  thumbnail: RemuxInput | null;
  chaptersFile: string | null;
  copyChapters: boolean;
  audioSyncSeconds: number | null;
  videoFilters: string[];
  output: string;
  warnings: RemuxWarning[];
  isDirty: boolean;
  isConverting: boolean;
  isPaused: boolean;
  progress: TaskProgress | null;
  setInput: (file: string) => Promise<void>;
  setContainer: (container: string) => void;
  toggleStream: (map: string) => void;
  setAllStreamsSelected: (selected: boolean) => void;
  addSubtitleFile: (input: RemuxInput) => void;
  addAudioFile: (input: RemuxInput, info?: MediaStreamInfo) => void;
  removeAddedStream: (index: number) => void;
  setAddedStreamSync: (index: number, seconds: number) => void;
  setAddedStreamCodec: (index: number, codec: string) => void;
  setAudioSync: (seconds: number | null) => void;
  setThumbnail: (input: RemuxInput | null) => void;
  setChaptersFile: (file: string | null) => void;
  setCopyChapters: (v: boolean) => void;
  setVideoFilters: (filters: string[]) => void;
  setOutput: (output: string) => void;
  setProgress: (p: TaskProgress | null) => void;
  startRemux: () => Promise<void>;
  enqueueRemux: () => Promise<void>;
  pause: () => Promise<void>;
  resume: () => Promise<void>;
  cancel: () => Promise<void>;
  clearSelection: () => void;
}

/**
 * State of the demux store.
 * Demux extracts *multiple* streams at once (one `convertFile` per selected
 * stream); the store owns the sequential runner and aggregates progress over
 * the individual targets.
 * @interface DemuxState
 * @property {string} input - Absolute path of the source media file.
 * @property {MediaStreamInfo[]} streams - Probed source streams.
 * @property {number[]} selectedIndices - Indices of streams selected for extraction.
 * @property {number[]} splitIndices - Indices of audio streams split into per-channel outputs.
 * @property {string} outputDir - Directory where extracted streams are written.
 * @property {boolean} outputToFolder - Whether the extracted streams go into a dedicated sub-folder.
 * @property {string} folderName - Label of the dedicated sub-folder (defaults to the source file's name).
 * @property {DemuxTarget[]} targets - Per-stream extraction targets.
 * @property {RemuxWarning[]} warnings - Live subtitle-conversion fallback warnings.
 * @property {DemuxMediaPreferences} media - Per-kind conversion preferences.
 * @property {boolean} isConverting - Whether a demux is currently running.
 * @property {boolean} isPaused - Whether the running demux is paused.
 * @property {TaskProgress | null} progress - Aggregated demux progress, or null.
 * @property {string | null} current - Label of the stream currently being extracted.
 * @property {(file: string) => void} setInput - Probes the input and generates targets.
 * @property {(index: number) => void} toggleStream - Selects/deselects a stream.
 * @property {(index: number) => void} toggleSplitChannel - Toggles per-channel splitting for an audio stream.
 * @property {(media: DemuxMediaPreferences) => void} setMedia - Sets conversion prefs and regenerates targets.
 * @property {(dir: string) => void} setOutputDir - Sets the output directory.
 * @property {(enabled: boolean) => void} setOutputToFolder - Enables/disables the dedicated output sub-folder.
 * @property {(name: string) => void} setFolderName - Sets the label of the dedicated output sub-folder.
 * @property {(p: TaskProgress | null) => void} setProgress - Sets the aggregated demux progress (or null to clear).
 * @property {() => Promise<void>} startDemux - Runs each target sequentially.
 * @property {() => Promise<void>} pause - Pauses the running demux.
 * @property {() => Promise<void>} resume - Resumes the demux.
 * @property {() => Promise<void>} cancel - Cancels the demux.
 * @property {() => void} clearSelection - Resets the form to its initial state.
 */
export interface DemuxState {
  input: string;
  streams: MediaStreamInfo[];
  selectedIndices: number[];
  splitIndices: number[];
  outputDir: string;
  outputToFolder: boolean;
  folderName: string;
  targets: DemuxTarget[];
  warnings: RemuxWarning[];
  media: DemuxMediaPreferences;
  isConverting: boolean;
  isPaused: boolean;
  progress: TaskProgress | null;
  current: string | null;
  setInput: (file: string) => Promise<void>;
  toggleStream: (index: number) => void;
  toggleSplitChannel: (index: number) => void;
  setMedia: (media: DemuxMediaPreferences) => void;
  setOutputDir: (dir: string) => void;
  setOutputToFolder: (enabled: boolean) => void;
  setFolderName: (name: string) => void;
  setProgress: (p: TaskProgress | null) => void;
  startDemux: () => Promise<void>;
  enqueueDemux: () => Promise<void>;
  pause: () => Promise<void>;
  resume: () => Promise<void>;
  cancel: () => Promise<void>;
  clearSelection: () => void;
}

/* ------------------------------------------------------------------ *
 * aiConnectionStore
 * ------------------------------------------------------------------ */

/**
 * The store state: the last sanitized settings view seen by the app.
 * @interface AiConnectionState
 * @property {AiSettingsView | null} view - The last view, or null when nothing
 *   has loaded (or the bridge failed).
 * @property {(view: AiSettingsView) => void} patch - Adopts a freshly loaded or
 *   saved view.
 * @property {() => void} reset - Clears the mirror (tests).
 */
export interface AiConnectionState {
  view: AiSettingsView | null;
  patch: (view: AiSettingsView) => void;
  reset: () => void;
}

/* ------------------------------------------------------------------ *
 * aiSettingsStore
 * ------------------------------------------------------------------ */

/**
 * The snapshot of the AI-provider editor cached for the session.
 * @interface AiSettingsSnapshot
 * @property {AiSettingsView | null} view - The last sanitized settings view,
 *   or null when nothing was ever loaded (or the bridge failed).
 * @property {AIProviderId} providerId - The provider tile currently selected
 *   in the editor (may differ from `view.providerId` before connecting).
 * @property {string} model - The in-progress model id.
 * @property {string} baseUrl - The in-progress base URL override.
 */
export interface AiSettingsSnapshot {
  view: AiSettingsView | null;
  providerId: AIProviderId;
  model: string;
  baseUrl: string;
}

/**
 * The store: the cached snapshot plus mutators.
 * @interface AiSettingsState
 * @property {AiSettingsView | null} view - See {@link AiSettingsSnapshot}.
 * @property {AIProviderId} providerId - See {@link AiSettingsSnapshot}.
 * @property {string} model - See {@link AiSettingsSnapshot}.
 * @property {string} baseUrl - See {@link AiSettingsSnapshot}.
 * @property {(partial: Partial<AiSettingsSnapshot>) => void} patch - Merges a
 *   partial snapshot into the cache (used by the section on every change).
 * @property {() => void} reset - Restores the initial snapshot (tests).
 */
export interface AiSettingsState extends AiSettingsSnapshot {
  patch: (partial: Partial<AiSettingsSnapshot>) => void;
  reset: () => void;
}

/* ------------------------------------------------------------------ *
 * batchConfig
 * ------------------------------------------------------------------ */

/**
 * The persisted batch encoding configuration snapshot.
 * @typedef {Object} BatchConfig
 * @property {string} operation - Batch operation value (one of BATCH_OPERATIONS).
 * @property {string} videoCodec - Selected video encoder name.
 * @property {string} audioCodec - Selected audio encoder name.
 * @property {string} container - Output container/format extension ('' = keep source).
 * @property {string} videoBitrate - Target video bitrate ('' = auto).
 * @property {string} audioBitrate - Target audio bitrate ('' = auto).
 * @property {string} quality - Image compression quality 1-31 ('' = auto).
 * @property {string} scale - Output resolution ('' = original).
 * @property {string} rotate - Output rotation angle ('' | '90' | '180' | '270').
 * @property {boolean} flipH - Whether to mirror the output horizontally.
 * @property {boolean} flipV - Whether to mirror the output vertically.
 * @property {string} pixelFormat - Output pixel format.
 * @property {string[]} videoFilters - Ordered video-filter chain entries
 *   (transcode only).
 * @property {string} outputDir - Optional output folder for new jobs; '' means
 *   outputs are written next to their source files.
 * @property {boolean} overwrite - Whether new jobs may replace existing output
 *   files.
 */
export interface BatchConfig {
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
  outputDir: string;
  overwrite: boolean;
}

/* ------------------------------------------------------------------ *
 * copilotChats
 * ------------------------------------------------------------------ */

/**
 * A conversation the user chose to keep.
 * @interface SavedCopilotChat
 * @property {string} id - Stable identifier; re-saving the same chat updates it.
 * @property {string} title - Short label derived from the first user message.
 * @property {number} savedAt - Epoch milliseconds of the last save.
 * @property {ConversationMessage[]} messages - The full transcript.
 */
export interface SavedCopilotChat {
  id: string;
  title: string;
  savedAt: number;
  messages: ConversationMessage[];
}

/* ------------------------------------------------------------------ *
 * profileStore
 * ------------------------------------------------------------------ */

/** State of the conversion-profile store. */
export interface ProfileState {
  profiles: ConversionProfile[];
  selectedCategory: ProfileCategory | null;
  recentProfileIds: string[];
  setSelectedCategory: (cat: ProfileCategory | null) => void;
  saveCustomProfile: (profile: Omit<ConversionProfile, 'id' | 'builtin'>) => string;
  updateCustomProfile: (id: string, updates: Partial<ConversionProfile>) => void;
  deleteCustomProfile: (id: string) => void;
  getProfileById: (id: string) => ConversionProfile | undefined;
  getProfilesByCategory: (cat: ProfileCategory) => ConversionProfile[];
  getRecentProfiles: () => ConversionProfile[];
  applyProfileToConversionStore: (profile: ConversionProfile) => void;
  recordRecentProfile: (id: string) => void;
}

/* ------------------------------------------------------------------ *
 * termsStore
 * ------------------------------------------------------------------ */

/**
 * A persisted acceptance record: which terms version was accepted and when.
 * @interface AcceptedTermsRecord
 * @property {string} version - The accepted TERMS_VERSION.
 * @property {string} acceptedAt - ISO timestamp of the acceptance.
 */
export interface AcceptedTermsRecord {
  version: string;
  acceptedAt: string;
}

/**
 * Terms gate store type.
 * @interface TermsState
 * @property {string | null} acceptedVersion - Version of the terms the user accepted.
 * @property {boolean} requiresAcceptance - True while the stored version !== TERMS_VERSION.
 * @property {boolean} dialogOpen - Whether the TermsDialog is visible.
 * @property {'accept' | 'view'} mode - Dialog behaviour mode.
 * @property {() => void} accept - Records acceptance of the current terms and closes the dialog.
 * @property {() => void} rejectTerms - Asks the main process to quit the app.
 * @property {() => void} openViewer - Opens the dialog in read-only view mode.
 * @property {() => void} closeDialog - Closes the dialog (view mode only).
 */
export interface TermsState {
  acceptedVersion: string | null;
  acceptedAt: string | null;
  requiresAcceptance: boolean;
  dialogOpen: boolean;
  mode: 'accept' | 'view';
  accept: () => void;
  rejectTerms: () => void;
  openViewer: () => void;
  closeDialog: () => void;
}

/* ------------------------------------------------------------------ *
 * updateStore
 * ------------------------------------------------------------------ */

/**
 * Possible states of the update manager UI flow.
 * @typedef {string} UpdateStatus
 */
export type UpdateStatus =
  'idle' | 'checking' | 'available' | 'not-available' | 'downloading' | 'downloaded' | 'restart-scheduled' | 'error';

/**
 * State of the update store.
 * @interface UpdateState
 * @property {UpdateStatus} status - Current update lifecycle state.
 * @property {UpdateInfo | null} info - Available update metadata, or null.
 * @property {UpdateProgress | null} progress - Live download progress, or null.
 * @property {string | null} installerPath - Path to the downloaded installer, or null.
 * @property {string | null} scheduledVersion - Version scheduled for next-restart install, or null.
 * @property {boolean} restartScheduled - Whether a next-restart install is armed.
 * @property {string | null} errorMessage - Error message when status is 'error', or null.
 * @property {boolean} dialogOpen - Whether the update dialog is visible.
 * @property {() => void} checkForUpdates - Triggers an update check via IPC.
 * @property {() => void} downloadUpdate - Starts downloading the matched asset.
 * @property {() => void} cancelDownload - Cancels an in-progress download.
 * @property {() => void} installUpdate - Launches the downloaded installer.
 * @property {() => void} installOnRestart - Arms a next-restart install via IPC.
 * @property {() => void} cancelRestartInstall - Disarms a next-restart install via IPC.
 * @property {(url: string) => void} openReleaseNotes - Opens the release page in the browser.
 * @property {() => void} openDialog - Shows the update dialog.
 * @property {() => void} closeDialog - Hides the update dialog.
 * @property {() => void} hydratePendingInstall - Restores an armed next-restart install from the persisted marker.
 * @property {() => void} reset - Resets the store to idle state.
 */
export interface UpdateState {
  status: UpdateStatus;
  info: UpdateInfo | null;
  progress: UpdateProgress | null;
  installerPath: string | null;
  scheduledVersion: string | null;
  restartScheduled: boolean;
  errorMessage: string | null;
  dialogOpen: boolean;
  checkForUpdates: () => void;
  downloadUpdate: () => void;
  cancelDownload: () => void;
  installUpdate: () => void;
  installOnRestart: () => void;
  cancelRestartInstall: () => void;
  openReleaseNotes: (url: string) => void;
  openDialog: () => void;
  closeDialog: () => void;
  hydratePendingInstall: () => void;
  reset: () => void;
}

/**
 * Identifier of a dashboard card group: the built-in `favourites` id or a
 * user-created custom group id.
 */
export type DashboardGroupId = string;

/** A user-created dashboard card group. */
export interface DashboardCustomGroup {
  id: DashboardGroupId;
  name: string;
}

/** Persisted part of the dashboard layout: card order, groups and assignments. */
export interface DashboardLayoutSnapshot {
  order: string[];
  assignments: Record<string, DashboardGroupId | null>;
  customGroups: DashboardCustomGroup[];
}

/** Dashboard layout store: persisted snapshot plus its mutation actions. */
export interface DashboardLayoutState extends DashboardLayoutSnapshot {
  reorder: (activeRoute: string, overRoute: string) => void;
  assignGroup: (route: string, groupId: DashboardGroupId | null) => void;
  createGroup: (name: string) => DashboardGroupId | null;
  renameGroup: (id: DashboardGroupId, name: string) => void;
  deleteGroup: (id: DashboardGroupId) => void;
  resetLayout: () => void;
}

/** Supported icon identifiers for configurable dashboard quick links. */
export type QuickLinkIconKey =
  | 'about'
  | 'ai'
  | 'audio'
  | 'workflow'
  | 'bolt'
  | 'caption'
  | 'chat'
  | 'clock'
  | 'compress'
  | 'container'
  | 'copy'
  | 'cut'
  | 'download'
  | 'edit'
  | 'errors'
  | 'export'
  | 'file'
  | 'folder'
  | 'format'
  | 'goal'
  | 'history'
  | 'import'
  | 'inspect'
  | 'language'
  | 'list'
  | 'logs'
  | 'merge'
  | 'metadata'
  | 'mute'
  | 'play'
  | 'plug'
  | 'plus'
  | 'power'
  | 'quality'
  | 'queue'
  | 'redo'
  | 'resize'
  | 'run'
  | 'save'
  | 'search'
  | 'split'
  | 'streams'
  | 'sync'
  | 'theme'
  | 'transcript'
  | 'version'
  | 'video';

/** User-configurable quick link shown on the dashboard. */
export interface QuickLink {
  id: string;
  to: string;
  labelKey: string;
  descriptionKey: string;
  iconKey: QuickLinkIconKey;
  featureFlag?: string;
}

/** Load lifecycle state for the history view data. */
export type HistoryLoadState = 'idle' | 'loading' | 'ready' | 'error';

/** Sort options supported by the history list. */
export type HistorySortKey = 'newest' | 'oldest' | 'longest' | 'shortest' | 'name';

/** Filter and sort criteria applied to history entries. */
export interface HistoryQuery {
  search: string;
  status: HistoryStatus | 'all';
  family: HistoryFamily | 'all';
  source: HistorySource | 'all';
  sort: HistorySortKey;
}

/** Zustand state and actions for loading, filtering, and selecting history entries. */
export interface HistoryState {
  entries: HistoryEntry[];
  loadState: HistoryLoadState;
  error: string | null;
  query: HistoryQuery;
  selectedId: string | null;
  thumbnails: Record<string, string | null>;
  load: () => Promise<void>;
  refresh: () => Promise<void>;
  clear: () => Promise<void>;
  remove: (id: string) => Promise<void>;
  loadThumbnail: (entry: HistoryEntry) => Promise<void>;
  setQuery: (patch: Partial<HistoryQuery>) => void;
  select: (id: string | null) => void;
  reset: () => void;
}

/** Identifiers for the resizable panels on the Convert page. */
export type ConvertPanelId = 'form' | 'preview';

/** Width map for each Convert page panel. */
export type ConvertPanelWidths = Record<ConvertPanelId, number>;

/** Persisted snapshot of Convert panel widths. */
export interface ConvertLayoutSnapshot {
  widths: ConvertPanelWidths;
  order: ConvertPanelId[];
  activePanel: ConvertPanelId | null;
}

/** Zustand state and actions for persisting and updating Convert panel layout widths. */
export interface ConvertLayoutState extends ConvertLayoutSnapshot {
  setPanelWidths: (widths: ConvertPanelWidths) => void;
  reorderPanels: (id: ConvertPanelId, overId: ConvertPanelId) => void;
  focusPanel: (id: ConvertPanelId) => void;
  resetLayout: () => void;
}
