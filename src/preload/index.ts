/**
 * @fileoverview Preload script for the EncodeX application that acts as the secure,
 * sandboxed bridge between the renderer process and the main process.
 *
 * The script runs in an isolated preload context (Electron `contextIsolation` is
 * enabled) before any renderer page scripts execute. It exposes a curated, whitelisted
 * API surface to the renderer via `contextBridge.exposeInMainWorld('electronAPI', api)`;
 * the renderer never receives raw Electron primitives such as `ipcRenderer`,
 * `NodeIntegration`, or the `remote` module.
 *
 * Security model:
 * - Renderer-to-main communication flows only through `ipcRenderer.invoke` /
 *   `ipcRenderer.send` using the fixed channel constants in `IPC`
 *   (src/shared/ipc-channels.ts). The renderer never supplies channel names itself,
 *   so no arbitrary channels can be reached from page context.
 * - Main-to-renderer push events flow only through `ipcRenderer.on` subscriptions.
 *   Every subscription method returns an unsubscribe function so the renderer can
 *   remove the listener and prevent leaks.
 * - `webUtils.getPathForFile` is the only Electron web API surfaced to the renderer;
 *   it lets the renderer resolve the native path of a user-picked `File` object
 *   without granting filesystem access.
 *
 * Error handling:
 * - Main-process IPC handlers wrap failures with `formatError` (src/shared/errors.ts)
 *   and throw the resulting error. Electron serializes errors across IPC by
 *   transferring only the `message` property, so the `ipcRenderer.invoke` promise
 *   returned to the renderer rejects with a plain `Error` whose `message` holds the
 *   formatted AppError text (including error code and detail, when present).
 * - Fire-and-forget `ipcRenderer.send` calls (window controls) are unidirectional:
 *   the renderer cannot observe their outcome and no error can be returned.
 *
 * Exposed API (`window.electronAPI`):
 * - File system & dialogs: `getPathForFile`, `selectFile`, `selectFiles`,
 *   `selectFolderFiles`, `expandPaths`, `selectOutput`, `getOutputFolder`,
 *   `getDefaultOutputFolder`, `setOutputFolder`.
 * - Media/image metadata & previews: `getMediaInfo`, `getImageInfo`, `getImagePreview`,
 *   `getImageFileInfo`, `getVideoPreview`, `getCapabilities`.
 * - Single-file conversion: `convertFile`, `pauseConversion`, `resumeConversion`,
 *   `cancelConversion`.
 * - Batch queue: `queueAdd`, `queueRemove`, `queueList`, `queueGetState`, `queueCancelAll`, `queueClearCompleted`, `queueSetConcurrency`, `queueSetWhenDone`, `queueMoveTo`, `queueUpdateOptions`, `queueStart`, `queuePause`, `queueResume`, `queueExport`, `queueImport`.
 * - Media player: `playerOpen`, `playerSeek`, `playerClose`, `playerGetFrame`.
 * - Timeline tools: `extractWaveform`, `extractThumbnails`.
 * - Window controls: `windowMinimize`, `windowMaximizeToggle`, `windowClose`,
 *   `windowSetAlwaysOnTop`, `setLaunchAtLogin`.
 * - Monitoring consent: `monitoringGetState`, `monitoringSetEnabled`.
 * - MCP server settings: `mcpGetSettings`, `mcpSetSettings`.
 * - Event subscriptions (each returns an unsubscribe function): `onWindowMaximizedChange`,
 *   `onConversionProgress`, `onQueueAdded`, `onQueueRemoved`, `onQueueStatusChange`,
 *   `onQueueProgress`, `onQueueCancelled`, `onQueueMoved`, `onPlayerFrame`, `onPlayerAudio`,
 *   `onPlayerError`, `onLogMessage`, `onLogsCleared`.
 */

import { contextBridge, ipcRenderer, IpcRendererEvent, webUtils } from 'electron';
import { Logger } from '../shared/logger';
import { logDroppedPayload } from './event-drop-log';
import { coalescingSubscription } from './coalesce';
import { IPC } from '../shared/ipc-channels';
import type { CopilotPlan, CopilotPlanRequest } from '../shared/copilot';
import {
  isAutomationProgressEvent,
  isBoolean,
  isConversionProgressEvent,
  isAuditEntry,
  isLogEntry,
  isPlayerAudioChunk,
  isPlayerFrame,
  isQueueJob,
  isQueueMovedEvent,
  isQueueProgressEvent,
  isString,
  isUpdateInfo,
  isUpdateProgress,
} from '../shared/ipc-guards';
import type { DesktopNotificationsSettings, NotificationClickPayload } from '../shared/types';
import { isMuxQueueJob, isMuxQueueMovedEvent, isMuxQueueProgressEvent } from '../shared/mux-queue-guards';
import {
  ConversionOptions,
  ConversionProgress,
  QueueJob,
  MuxQueueAddPayload,
  MuxQueueJob,
  PlayerFrame,
  PlayerAudioChunk,
  MediaInfo,
  ImageExifData,
  ImageFileInfo,
  LogEntry,
  EncoderCapabilities,
  BmfStatus,
  WaveformData,
  ThumbnailStrip,
  WhenDoneAction,
  UpdateInfo,
  UpdateProgress,
  PendingInstall,
  FolderSelection,
} from '../shared/types';
import type { McpSettings } from '../shared/mcp-settings';
import type { AiConnectTestResult, AiModelsListResult, AiSettingsUpdate, AiSettingsView } from '../shared/ai/settings';
import type { AuditEntry } from '../shared/audit';
import type { HistoryContext, HistoryEntry } from '../shared/history/types';
import type { AnalyticsEvent } from '../shared/analytics/events';
import type { AnalyticsExceptionPayload } from '../shared/analytics/types';
import type {
  AutomationCancelRequest,
  AutomationDefinition,
  AutomationDuplicateRequest,
  AutomationProgressEvent,
  AutomationStartRequest,
} from '../shared/automations/types';
import {
  LOG_ARROW,
  LOG_CANCEL_CONVERSION_CALLED,
  LOG_CONVERT_FILE,
  LOG_DURATION,
  LOG_EVENT_PAYLOAD_INVALID,
  LOG_EVENT_PAYLOAD_INVALID_SUPPRESSED,
  LOG_EXTRACT_THUMBNAILS,
  LOG_EXTRACT_WAVEFORM,
  LOG_GET_CAPABILITIES_CALLED,
  LOG_GET_IMAGE_FILE_INFO,
  LOG_GET_IMAGE_INFO,
  LOG_GET_IMAGE_PREVIEW,
  LOG_GET_MEDIA_INFO,
  LOG_GET_VIDEO_PREVIEW,
  LOG_ON_CONVERSION_PROGRESS,
  LOG_ON_QUEUE_ADDED,
  LOG_ON_QUEUE_CANCELLED,
  LOG_ON_QUEUE_MOVED,
  LOG_ON_QUEUE_REMOVED,
  LOG_ON_QUEUE_STATUS_CHANGE,
  LOG_ON_MUX_QUEUE_ADDED,
  LOG_ON_MUX_QUEUE_CANCELLED,
  LOG_ON_MUX_QUEUE_MOVED,
  LOG_ON_MUX_QUEUE_REMOVED,
  LOG_ON_MUX_QUEUE_STATUS_CHANGE,
  LOG_IPC_MUX_QUEUE_ADD,
  LOG_IPC_MUX_QUEUE_CANCEL_ALL_CALLED,
  LOG_IPC_MUX_QUEUE_CLEAR_COMPLETED_CALLED,
  LOG_IPC_MUX_QUEUE_GET_STATE,
  LOG_IPC_MUX_QUEUE_LIST,
  LOG_IPC_MUX_QUEUE_MOVE_TO,
  LOG_IPC_MUX_QUEUE_PAUSE_CALLED,
  LOG_IPC_MUX_QUEUE_REMOVE,
  LOG_IPC_MUX_QUEUE_RESUME_CALLED,
  LOG_IPC_MUX_QUEUE_SET_CONCURRENCY,
  LOG_IPC_MUX_QUEUE_START_CALLED,
  LOG_ON_WINDOW_MAXIMIZED_CHANGE,
  LOG_OUTPUT_FOLDER_DEFAULT_CALLED,
  LOG_OUTPUT_FOLDER_GET_CALLED,
  LOG_OUTPUT_FOLDER_SET_CALLED,
  LOG_PAUSE_CONVERSION_CALLED,
  LOG_PLAYER_CLOSE_CALLED,
  LOG_PLAYER_OPEN,
  LOG_PLAYER_SEEK,
  LOG_QUEUE_ADD,
  LOG_QUEUE_CANCEL_ALL_CALLED,
  LOG_QUEUE_CLEAR_COMPLETED,
  LOG_QUEUE_EXPORT,
  LOG_QUEUE_IMPORT,
  LOG_QUEUE_LIST_CALLED,
  LOG_QUEUE_GET_STATE_CALLED,
  LOG_QUEUE_MOVE_TO,
  LOG_QUEUE_UPDATE_OPTIONS,
  LOG_QUEUE_PAUSE_CALLED,
  LOG_QUEUE_REMOVE,
  LOG_QUEUE_RESUME_CALLED,
  LOG_QUEUE_SET_CONCURRENCY,
  LOG_QUEUE_SET_WHEN_DONE,
  LOG_QUEUE_START_CALLED,
  LOG_RESUME_CONVERSION_CALLED,
  LOG_REVEAL_FILE,
  LOG_SELECT_DIRECTORY_CALLED,
  LOG_SELECT_FILES_CALLED,
  LOG_SELECT_FILE_CALLED,
  LOG_SELECT_FOLDER_FILES_CALLED,
  LOG_EXPAND_PATHS_CALLED,
  LOG_SELECT_OUTPUT_CALLED,
  LOG_TRANSCODER,
  LOG_WINDOW_CLOSE_CALLED,
  LOG_WINDOW_CONFIRM_CLOSE_CALLED,
  LOG_ON_WINDOW_CLOSE_REQUESTED,
  LOG_IPC_TERMS_REJECT,
  LOG_WINDOW_MAXIMIZE_TOGGLE_CALLED,
  LOG_WINDOW_MINIMIZE_CALLED,
  LOG_WINDOW_SET_ALWAYS_ON_TOP_CALLED,
  LOG_SET_LAUNCH_AT_LOGIN_CALLED,
  LOG_IPC_CHECK_FOR_UPDATES,
  LOG_IPC_DOWNLOAD_UPDATE,
  LOG_IPC_INSTALL_UPDATE,
  LOG_UPDATER_OPEN_RELEASE_NOTES,
  LOG_IPC_CANCEL_DOWNLOAD,
  LOG_IPC_MONITORING_GET_STATE,
  LOG_IPC_MONITORING_SET_ENABLED,
  LOG_IPC_ANALYTICS_GET_STATE,
  LOG_IPC_ANALYTICS_SET_ENABLED,
  LOG_IPC_NOTIFICATIONS_GET_SETTINGS,
  LOG_IPC_NOTIFICATIONS_SET_ENABLED,
  LOG_ON_NOTIFICATION_CLICKED,
  LOG_IPC_ANALYTICS_TRACK_EVENT,
  LOG_IPC_ANALYTICS_CAPTURE_EXCEPTION,
  LOG_IPC_MCP_GET_SETTINGS,
  LOG_IPC_MCP_SET_SETTINGS,
  LOG_IPC_MCP_UI_CALL_TOOL,
  LOG_IPC_AI_GET_SETTINGS,
  LOG_IPC_AI_SET_SETTINGS,
  LOG_IPC_AI_CONNECT_TEST,
  LOG_IPC_AI_LIST_MODELS,
  LOG_IPC_AUTOMATION_START,
  LOG_IPC_AUTOMATION_CANCEL,
  LOG_ON_AUTOMATION_STATUS,
  LOG_ON_AUTOMATION_PROGRESS,
  LOG_ON_AUTOMATION_EVENT,
  LOG_LOGS_WINDOW_OPEN,
  LOG_LOGS_GET_HISTORY,
  LOG_LOGS_PUBLISH,
  LOG_LOGS_CLEAR,
} from '../shared/log-constants';

/**
 * Logger instance scoped to the 'preload' context. Every IPC interaction initiated
 * by the renderer is logged through this instance so the bridge activity is visible
 * in the main process log output. Severity filtering is controlled by the `LOG_LEVEL`
 * environment variable (see src/shared/logger.ts).
 * @const {Logger} log
 */
const log = new Logger('preload');

contextBridge.exposeInMainWorld(
  '__ENCODEX_E2E__',
  process.env.E2E === 'true' ||
    process.env.E2E_REAL === '1' ||
    process.env.ENCODEX_TEST_MODE === '1' ||
    process.env.ENCODEX_HOSTILE_MODE !== undefined,
);

/**
 * Coalescing window, in milliseconds, per high-frequency push channel.
 *
 * These are the channels Phase 3.3 identified as the plausible real-world saturation source. Each
 * window caps the renderer-applied event rate to roughly `1 / intervalMs` no matter how fast main
 * pushes - the renderer never re-applies every frame/progress event again. The windows are chosen so
 * that normal cadence is untouched (events spaced wider than the window still pass through
 * immediately) while a flood collapses into latest-wins:
 *
 * - `queueProgress`/`conversionProgress` at 50 ms: ~20 snapshots/s, far more than a progress bar
 *   shows, and normal progress pushes (a few a second) are never coalesced.
 * - `playerFrame` at 16 ms: keeps preview near video rate (~60/s) while a hostile frame flood stops
 *   at 60/s instead of saturating the canvas.
 * - `playerAudio` at 10 ms: audio is the one channel where dropping is audible, so the window is
 *   kept tight - real chunk cadence (~40/s) passes through effectively untouched, and only a flood
 *   is capped, at ~100/s.
 * @const {object} EVENT_COALESCE_INTERVALS
 */
const EVENT_COALESCE_INTERVALS = {
  conversionProgress: 50,
  queueProgress: 50,
  automationProgress: 50,
  playerFrame: 16,
  playerAudio: 10,
} as const;

/**
 * The full API surface exposed to the renderer as `window.electronAPI` via
 * `contextBridge.exposeInMainWorld`. Grouped by concern:
 *
 * - File system & dialogs: `getPathForFile`, `selectFile`, `selectFiles`, `selectOutput`.
 * - Media/image metadata & previews: `getMediaInfo`, `getImageInfo`, `getImagePreview`,
 *   `getImageFileInfo`, `getVideoPreview`, `getCapabilities`.
 * - Single-file conversion: `convertFile`, `pauseConversion`, `resumeConversion`,
 *   `cancelConversion`.
 * - Batch queue: `queueAdd`, `queueRemove`, `queueList`, `queueGetState`, `queueCancelAll`, `queueClearCompleted`, `queueSetConcurrency`, `queueSetWhenDone`, `queueMoveTo`, `queueUpdateOptions`, `queueStart`, `queuePause`, `queueResume`, `queueExport`, `queueImport`.
 * - Media player: `playerOpen`, `playerSeek`, `playerClose`, `playerGetFrame`.
 * - Timeline tools: `extractWaveform`, `extractThumbnails`.
 * - Window controls: `windowMinimize`, `windowMaximizeToggle`, `windowClose`,
 *   `windowSetAlwaysOnTop`, `setLaunchAtLogin`.
 * - Event subscriptions (each returns an unsubscribe function): `onWindowMaximizedChange`,
 *   `onConversionProgress`, `onQueueAdded`, `onQueueRemoved`, `onQueueStatusChange`,
 *   `onQueueProgress`, `onQueueCancelled`, `onQueueMoved`, `onPlayerFrame`, `onPlayerAudio`,
 *   `onPlayerError`, `onLogMessage`, `onLogsCleared`.
 *
 * Request/response methods use `ipcRenderer.invoke` and reject with the error the main
 * process throws (see the file-level note on error forwarding). Fire-and-forget window
 * controls use `ipcRenderer.send`. Every channel is a constant from `IPC`
 * (src/shared/ipc-channels.ts); the renderer never supplies channel names itself.
 * @const {object} api
 */

/**
 * Why every `on*` listener below validates its payload before using it.
 *
 * A request channel can reject a bad argument, so handlers validate at the boundary and the
 * renderer's `.catch()` sees the failure. An `on*` channel has no reply: a payload that does not
 * match its declared shape is handed to store code and to React unconditionally, and the only
 * outcome is a `TypeError` that takes the renderer down. `Phase 3.3`
 * (`e2e/specs/ipc-events.spec.ts`) found exactly that by pushing `null` down `conversion-progress`:
 * the log line dereferenced `data.input` and threw before any consumer ran.
 *
 * Dropping is deliberate. Forwarding a payload that fails its guard would only move the crash from
 * here into the consumer, which is harder to attribute and can corrupt a store before it throws -
 * and `main` is trusted, so the realistic cause is version skew between the two halves rather than
 * an attacker, which makes a warning plus a skipped event the recoverable outcome.
 *
 * The checks are inlined rather than wrapped in a `guardEvent` helper because several of these
 * handlers log from the payload *before* forwarding it, and those logs are the very first thing
 * that throws. See `src/shared/ipc-guards.ts` for why each guard checks the fields it does.
 */

const api = {
  isStoreManagedBuild: () => process.platform === 'win32' && (process as NodeJS.Process & { windowsStore?: boolean }).windowsStore === true,
  /**
   * Resolves the absolute file system path for a File object picked in the renderer.
   * Uses the Electron WebUtils API (the successor to the removed `File.path` property)
   * so the renderer can obtain native paths without being granted raw filesystem access.
   *
   * @param {File} file - The DOM File object selected by the user.
   * @returns {string} The absolute path of the file on disk.
   * @throws {Error} Throws if the File object did not originate from the operating
   *   system (for example a programmatically constructed or synthetic file), in which
   *   case no path exists.
   */
  getPathForFile: (file: File) => {
    return webUtils.getPathForFile(file);
  },
  /**
   * Opens a native open-file dialog with single selection in the main process.
   * Logs the call at debug level, then invokes the main process over the
   * `IPC.SELECT_FILE` ('select-file') channel.
   *
   * @param {Electron.FileFilter[]} [filters] - Optional file-type filters restricting
   *   which extensions are selectable in the dialog.
   * @returns {Promise<string|null>} Resolves with the absolute path of the chosen file,
   *   or null if the user cancelled the dialog.
   * @throws {Error} Rejects if the dialog could not be opened in the main process.
   */
  selectFile: (filters?: Electron.FileFilter[]) => {
    log.debug(LOG_SELECT_FILE_CALLED);
    return ipcRenderer.invoke(IPC.SELECT_FILE, filters) as Promise<string | null>;
  },
  /**
   * Opens a native open-file dialog with multi-selection enabled in the main process.
   * Logs the call at debug level, then invokes the main process over the
   * `IPC.SELECT_FILES` ('select-files') channel.
   *
   * @param {Electron.FileFilter[]} [filters] - Optional file-type filters restricting
   *   which extensions are selectable in the dialog.
   * @returns {Promise<string[]>} Resolves with the absolute paths of all chosen files
   *   (an empty array if the user cancelled the dialog).
   * @throws {Error} Rejects if the dialog could not be opened in the main process.
   */
  selectFiles: (filters?: Electron.FileFilter[]) => {
    log.debug(LOG_SELECT_FILES_CALLED);
    return ipcRenderer.invoke(IPC.SELECT_FILES, filters) as Promise<string[]>;
  },
  /**
   * Opens a native folder-selection dialog in the main process to import a
   * source folder into the batch queue. Logs the call at debug level, then
   * invokes the main process over the `IPC.SELECT_FOLDER_FILES`
   * ('select-folder-files') channel.
   *
   * @returns {Promise<FolderSelection>} Resolves with the chosen folder and
   *   every supported media file found inside it (recursively). The folder is
   *   null when the user cancelled the dialog.
   * @throws {Error} Rejects if the dialog could not be opened in the main process.
   */
  selectFolderFiles: () => {
    log.debug(LOG_SELECT_FOLDER_FILES_CALLED);
    return ipcRenderer.invoke(IPC.SELECT_FOLDER_FILES) as Promise<FolderSelection>;
  },
  /**
   * Builds a deterministic conversion plan for a goal against a folder of
   * media. Invokes the main process over the `IPC.COPILOT_PLAN`
   * ('copilot-plan') channel; main scans and probes the inputs, plans one
   * conversion per file with the shared AI layer, and returns the actions plus
   * their ready-to-enqueue options. The plan is a proposal only.
   *
   * @param {CopilotPlanRequest} request - The goal and the inputs to plan.
   * @returns {Promise<CopilotPlan>} The planned actions, skips and workflow
   *   dry-run. Rejects with a formatted AppError when planning fails.
   */
  copilotPlan: (request: CopilotPlanRequest) => {
    return ipcRenderer.invoke(IPC.COPILOT_PLAN, request) as Promise<CopilotPlan>;
  },
  /**
   * Expands a mixed list of existing file/directory paths (e.g. drag-and-drop
   * targets) into the supported media files they contain. Logs the call at
   * debug level, then invokes the main process over the `IPC.EXPAND_PATHS`
   * ('expand-paths') channel.
   *
   * @param {string[]} paths - File/directory paths to expand.
   * @returns {Promise<string[]>} Resolves with the sorted media file paths
   *   contained in the given paths (an empty array when none are found).
   * @throws {Error} Rejects if the expansion fails in the main process.
   */
  expandPaths: (paths: string[]) => {
    log.debug(LOG_EXPAND_PATHS_CALLED);
    return ipcRenderer.invoke(IPC.EXPAND_PATHS, paths) as Promise<string[]>;
  },
  /**
   * Opens a native save-file dialog in the main process to choose an output
   * destination. Logs the call at debug level, then invokes the main process over
   * the `IPC.SELECT_OUTPUT` ('select-output') channel.
   *
   * @returns {Promise<string|null>} Resolves with the absolute path of the chosen
   *   output file, or null if the user cancelled the dialog.
   * @throws {Error} Rejects if the dialog could not be opened in the main process.
   */
  selectOutput: () => {
    log.debug(LOG_SELECT_OUTPUT_CALLED);
    return ipcRenderer.invoke(IPC.SELECT_OUTPUT) as Promise<string | null>;
  },
  /**
   * Opens a native folder-selection dialog in the main process to choose an
   * output directory for batch conversions. Logs the call at debug level, then
   * invokes the main process over the `IPC.SELECT_DIRECTORY`
   * ('select-directory') channel.
   *
   * @returns {Promise<string|null>} Resolves with the absolute path of the
   *   chosen directory, or null if the user cancelled the dialog.
   * @throws {Error} Rejects if the dialog could not be opened in the main process.
   */
  selectDirectory: () => {
    log.debug(LOG_SELECT_DIRECTORY_CALLED);
    return ipcRenderer.invoke(IPC.SELECT_DIRECTORY) as Promise<string | null>;
  },
  /**
   * Reads the effective global output folder (user choice or OS Videos folder)
   * from the main process over `IPC.OUTPUT_FOLDER_GET`.
   * @returns {Promise<string>} Resolves with the folder all jobs use by default.
   */
  getOutputFolder: () => {
    log.debug(LOG_OUTPUT_FOLDER_GET_CALLED);
    return ipcRenderer.invoke(IPC.OUTPUT_FOLDER_GET) as Promise<string>;
  },
  /**
   * Reads the OS-specific default output folder (Electron's Videos folder).
   * @returns {Promise<string>} Resolves with the platform Videos folder.
   */
  getDefaultOutputFolder: () => {
    log.debug(LOG_OUTPUT_FOLDER_DEFAULT_CALLED);
    return ipcRenderer.invoke(IPC.OUTPUT_FOLDER_DEFAULT) as Promise<string>;
  },
  /**
   * Persists a new global output folder in the main process. An empty string
   * restores the OS Videos folder as the effective default.
   * @param {string} folder - Folder to use for every job unless overridden.
   * @returns {Promise<string>} Resolves with the sanitized folder that was stored.
   */
  setOutputFolder: (folder: string) => {
    log.debug(LOG_OUTPUT_FOLDER_SET_CALLED, folder);
    return ipcRenderer.invoke(IPC.OUTPUT_FOLDER_SET, folder) as Promise<string>;
  },
  /**
   * Reads detailed technical metadata (container format, streams, duration, bitrate)
   * from a media file using the requested transcoder backend. Logs the request at
   * info level, then invokes the main process over the `IPC.GET_MEDIA_INFO`
   * ('get-media-info') channel.
   *
   * @param {string} filePath - Absolute path to the media file to probe.
   * @param {string} transcoderType - Transcoder backend used for probing (one of
   *   TRANSCODER_TYPES in src/shared/transcoder-constants.ts).
   * @returns {Promise<MediaInfo>} Resolves with the probed media information.
   * @throws {Error} Rejects with a formatted AppError (src/shared/errors.ts) if the
   *   file cannot be found, read, or probed successfully.
   */
  getMediaInfo: (filePath: string, transcoderType: string) => {
    log.info(LOG_GET_MEDIA_INFO, filePath, LOG_TRANSCODER, transcoderType);
    return ipcRenderer.invoke(IPC.GET_MEDIA_INFO, filePath, transcoderType) as Promise<MediaInfo>;
  },
  /**
   * Extracts EXIF metadata and an RGB/luminance histogram from an image file. Logs
   * the request at info level, then invokes the main process over the
   * `IPC.GET_IMAGE_INFO` ('get-image-info') channel.
   *
   * @param {string} filePath - Absolute path to the image file to analyze.
   * @returns {Promise<ImageExifData|null>} Resolves with the extracted EXIF data and
   *   histogram, or null when the image carries no EXIF metadata to report.
   * @throws {Error} Rejects with a formatted AppError if the image cannot be read.
   */
  getImageInfo: (filePath: string) => {
    log.info(LOG_GET_IMAGE_INFO, filePath);
    return ipcRenderer.invoke(IPC.GET_IMAGE_INFO, filePath) as Promise<ImageExifData | null>;
  },
  /**
   * Generates a data-URL preview of an image file for direct display in the renderer.
   * Logs the request at info level, then invokes the main process over the
   * `IPC.GET_IMAGE_PREVIEW` ('get-image-preview') channel.
   *
   * @param {string} filePath - Absolute path to the image file.
   * @returns {Promise<string|null>} Resolves with a data URL of the preview
   *   (e.g. `data:image/png;base64,...`), or null if a preview could not be generated.
   * @throws {Error} Rejects with a formatted AppError if the image cannot be read.
   */
  getImagePreview: (filePath: string) => {
    log.info(LOG_GET_IMAGE_PREVIEW, filePath);
    return ipcRenderer.invoke(IPC.GET_IMAGE_PREVIEW, filePath) as Promise<string | null>;
  },
  /**
   * Reads basic information (dimensions and byte size) about an image file. Logs the
   * request at info level, then invokes the main process over the
   * `IPC.GET_IMAGE_FILE_INFO` ('get-image-file-info') channel.
   *
   * @param {string} filePath - Absolute path to the image file.
   * @returns {Promise<ImageFileInfo|null>} Resolves with the image width, height, and
   *   size, or null if the file could not be inspected.
   * @throws {Error} Rejects with a formatted AppError if the image cannot be read.
   */
  getImageFileInfo: (filePath: string) => {
    log.info(LOG_GET_IMAGE_FILE_INFO, filePath);
    return ipcRenderer.invoke(IPC.GET_IMAGE_FILE_INFO, filePath) as Promise<ImageFileInfo | null>;
  },
  /**
   * Extracts a preview frame from a video file and returns it as a data URL. Logs the
   * request at info level, then invokes the main process over the
   * `IPC.GET_VIDEO_PREVIEW` ('get-video-preview') channel.
   *
   * @param {string} filePath - Absolute path to the video file.
   * @returns {Promise<string|null>} Resolves with a data URL of the preview frame, or
   *   null if no preview could be generated.
   * @throws {Error} Rejects with a formatted AppError if the video cannot be decoded.
   */
  getVideoPreview: (filePath: string) => {
    log.info(LOG_GET_VIDEO_PREVIEW, filePath);
    return ipcRenderer.invoke(IPC.GET_VIDEO_PREVIEW, filePath) as Promise<string | null>;
  },
  /**
   * Queries the transcoder backends for their supported encoders and hardware
   * acceleration features. Logs the call at debug level, then invokes the main
   * process over the `IPC.GET_CAPABILITIES` ('get-capabilities') channel.
   *
   * @returns {Promise<EncoderCapabilities|null>} Resolves with the available video
   *   encoders, audio encoders, and hwaccels, or null if the capability probe failed.
   * @throws {Error} Rejects if the backend capability probe errors.
   */
  getCapabilities: () => {
    log.debug(LOG_GET_CAPABILITIES_CALLED);
    return ipcRenderer.invoke(IPC.GET_CAPABILITIES) as Promise<EncoderCapabilities | null>;
  },
  /**
   * Checks whether the BMF CLI tools (`bmf_ffmpeg`, `bmf_ffprobe`) are on PATH.
   * @returns {Promise<BmfStatus>} Availability plus the names of any missing executables.
   */
  getBmfStatus: () => ipcRenderer.invoke(IPC.GET_BMF_STATUS) as Promise<BmfStatus>,
  automationList: () => ipcRenderer.invoke(IPC.AUTOMATION_LIST) as Promise<AutomationDefinition[]>,
  automationGet: (id: string) => ipcRenderer.invoke(IPC.AUTOMATION_GET, id) as Promise<AutomationDefinition | null>,
  automationSave: (definition: AutomationDefinition) =>
    ipcRenderer.invoke(IPC.AUTOMATION_SAVE, definition) as Promise<AutomationDefinition>,
  automationDelete: (id: string) => ipcRenderer.invoke(IPC.AUTOMATION_DELETE, id) as Promise<boolean>,
  automationDuplicate: (request: AutomationDuplicateRequest) =>
    ipcRenderer.invoke(IPC.AUTOMATION_DUPLICATE, request) as Promise<AutomationDefinition | null>,
  automationImport: () => ipcRenderer.invoke(IPC.AUTOMATION_IMPORT) as Promise<AutomationDefinition | null>,
  automationExport: (id: string) => ipcRenderer.invoke(IPC.AUTOMATION_EXPORT, id) as Promise<string | null>,
  automationStart: (request: AutomationStartRequest) => {
    log.debug(LOG_IPC_AUTOMATION_START, request?.definition?.id);
    return ipcRenderer.invoke(IPC.AUTOMATION_START, request) as Promise<string>;
  },
  automationCancel: (runId: string) => {
    const request: AutomationCancelRequest = { runId };
    log.debug(LOG_IPC_AUTOMATION_CANCEL, runId);
    return ipcRenderer.invoke(IPC.AUTOMATION_CANCEL, request) as Promise<boolean>;
  },
  /**
   * Starts a single-file media conversion. Progress is reported asynchronously through
   * the `onConversionProgress` subscription; the returned promise settles only when the
   * conversion finishes or fails. Logs the request at info level, then invokes the main
   * process over the `IPC.CONVERT_FILE` ('convert-file') channel.
   *
   * @param {string} input - Absolute path of the source file.
   * @param {string} output - Absolute path of the destination file.
   * @param {ConversionOptions} options - Encoding options (codecs, bitrate, scaling,
   *   trimming, hardware acceleration, etc.).
   * @param {string} transcoderType - Transcoder backend to use (one of TRANSCODER_TYPES).
   * @returns {Promise<void>} Resolves when the conversion completes successfully.
   * @throws {Error} Rejects with a formatted AppError if conversion fails; the main
   *   process also removes any partially written output file.
   */
  convertFile: (input: string, output: string, options: ConversionOptions, transcoderType: string, context?: HistoryContext) => {
    log.info(LOG_CONVERT_FILE, input, LOG_ARROW, output, LOG_TRANSCODER, transcoderType);
    return ipcRenderer.invoke(IPC.CONVERT_FILE, input, output, options, transcoderType, context) as Promise<void>;
  },
  historyList: () => ipcRenderer.invoke(IPC.HISTORY_LIST) as Promise<HistoryEntry[]>,
  historyGetThumbnail: (id: string) => ipcRenderer.invoke(IPC.HISTORY_GET_THUMBNAIL, id) as Promise<string | null>,
  historyClear: () => ipcRenderer.invoke(IPC.HISTORY_CLEAR) as Promise<void>,
  historyRemove: (id: string) => ipcRenderer.invoke(IPC.HISTORY_REMOVE, id) as Promise<boolean>,
  /**
   * Pauses the currently running single-file conversion. Logs the call at info level,
   * then invokes the main process over the `IPC.PAUSE_CONVERSION` ('pause-conversion')
   * channel. Safe to call even when no conversion is active; the main process no-ops.
   *
   * @returns {Promise<void>} Resolves once the pause request has been handled.
   */
  pauseConversion: () => {
    log.info(LOG_PAUSE_CONVERSION_CALLED);
    return ipcRenderer.invoke(IPC.PAUSE_CONVERSION) as Promise<void>;
  },
  /**
   * Resumes a previously paused single-file conversion. Logs the call at info level,
   * then invokes the main process over the `IPC.RESUME_CONVERSION` ('resume-conversion')
   * channel. Safe to call when no conversion is paused; the main process no-ops.
   *
   * @returns {Promise<void>} Resolves once the resume request has been handled.
   */
  resumeConversion: () => {
    log.info(LOG_RESUME_CONVERSION_CALLED);
    return ipcRenderer.invoke(IPC.RESUME_CONVERSION) as Promise<void>;
  },
  /**
   * Cancels the currently running single-file conversion. Logs the call at info level,
   * then invokes the main process over the `IPC.CANCEL_CONVERSION` ('cancel-conversion')
   * channel. The main process stops the transcoder and clears its reference.
   *
   * @returns {Promise<void>} Resolves once the cancel request has been handled.
   */
  cancelConversion: () => {
    log.info(LOG_CANCEL_CONVERSION_CALLED);
    return ipcRenderer.invoke(IPC.CANCEL_CONVERSION) as Promise<void>;
  },
  /**
   * Adds a conversion job to the batch queue managed in the main process. Jobs are
   * processed independently of this call; progress arrives via the `onQueueProgress`
   * and `onQueueStatusChange` subscriptions. Logs the request at info level, then
   * invokes the main process over the `IPC.QUEUE_ADD` ('queue-add') channel.
   *
   * @param {string} input - Absolute path of the source file.
   * @param {string} output - Absolute path of the destination file.
   * @param {ConversionOptions} options - Encoding options for the job.
   * @param {string} transcoder - Transcoder backend to use (one of TRANSCODER_TYPES).
   * @param {boolean} [overwrite] - When true, an existing output file is
   *   replaced; otherwise the main process rejects the job when the output
   *   already exists.
   * @returns {Promise<string>} Resolves with the unique id assigned to the queued job.
   * @throws {Error} Rejects with a formatted AppError if the job could not be added.
   */
  queueAdd: (input: string, output: string, options: ConversionOptions, transcoder: string, overwrite?: boolean) => {
    log.info(LOG_QUEUE_ADD, input, LOG_ARROW, output, 'overwrite:', overwrite === true);
    return ipcRenderer.invoke(IPC.QUEUE_ADD, input, output, options, transcoder, overwrite) as Promise<string>;
  },
  /**
   * Removes a job from the conversion queue by id. If the job is currently processing
   * it is cancelled; otherwise it is dropped from the queue. Logs the request at info
   * level, then invokes the main process over the `IPC.QUEUE_REMOVE` ('queue-remove')
   * channel.
   *
   * @param {string} id - Id of the job to remove (as returned by `queueAdd`).
   * @returns {Promise<void>} Resolves once the removal request has been handled.
   */
  queueRemove: (id: string) => {
    log.info(LOG_QUEUE_REMOVE, id);
    return ipcRenderer.invoke(IPC.QUEUE_REMOVE, id) as Promise<void>;
  },
  /**
   * Returns the current list of jobs in the conversion queue. Logs the call at debug
   * level, then invokes the main process over the `IPC.QUEUE_LIST` ('queue-list')
   * channel.
   *
   * @returns {Promise<QueueJob[]>} Resolves with the full array of queued jobs.
   */
  queueList: () => {
    log.debug(LOG_QUEUE_LIST_CALLED);
    return ipcRenderer.invoke(IPC.QUEUE_LIST) as Promise<QueueJob[]>;
  },
  /**
   * Reads the queue's runtime state (paused flag and concurrency cap). Logs the
   * call at debug level, then invokes the main process over the
   * `IPC.QUEUE_GET_STATE` ('queue-get-state') channel.
   *
   * @returns {Promise<{paused: boolean, concurrency: number}>} Resolves with
   *   whether the queue is paused and the parallel-job cap.
   */
  queueGetState: () => {
    log.debug(LOG_QUEUE_GET_STATE_CALLED);
    return ipcRenderer.invoke(IPC.QUEUE_GET_STATE) as Promise<{ paused: boolean; concurrency: number }>;
  },
  /**
   * Cancels every job in the conversion queue. Logs the call at info level, then
   * invokes the main process over the `IPC.QUEUE_CANCEL_ALL` ('queue-cancel-all')
   * channel.
   *
   * @returns {Promise<void>} Resolves once all jobs have been cancelled.
   */
  queueCancelAll: () => {
    log.info(LOG_QUEUE_CANCEL_ALL_CALLED);
    return ipcRenderer.invoke(IPC.QUEUE_CANCEL_ALL) as Promise<void>;
  },
  /**
   * Removes every completed (DONE) and failed (ERROR) job from the queue. Logs the
   * call at info level, then invokes the main process over the
   * `IPC.QUEUE_CLEAR_COMPLETED` ('queue-clear-completed') channel.
   *
   * @returns {Promise<number>} Resolves with the number of jobs removed.
   */
  queueClearCompleted: () => {
    log.info(LOG_QUEUE_CLEAR_COMPLETED);
    return ipcRenderer.invoke(IPC.QUEUE_CLEAR_COMPLETED) as Promise<number>;
  },
  /**
   * Sets how many batch conversions run in parallel (1-4). Logs the call at info
   * level, then invokes the main process over the `IPC.QUEUE_SET_CONCURRENCY`
   * ('queue-set-concurrency') channel.
   *
   * @param {number} concurrency - The concurrency cap (1-4).
   * @returns {Promise<void>} Resolves once the cap has been applied.
   */
  queueSetConcurrency: (concurrency: number) => {
    log.info(LOG_QUEUE_SET_CONCURRENCY, concurrency);
    return ipcRenderer.invoke(IPC.QUEUE_SET_CONCURRENCY, concurrency) as Promise<void>;
  },
  /**
   * Sets the when-done power action for the batch queue. Logs the call
   * at info level, then invokes the main process over the
   * `IPC.QUEUE_SET_WHEN_DONE` ('queue-set-when-done') channel. The main
   * process records the action and runs it when the queue drains.
   *
   * @param {WhenDoneAction} action - The power action to run when the queue
   *   drains ('none' leaves the machine alone).
   * @returns {Promise<void>} Resolves once the action has been recorded.
   */
  queueSetWhenDone: (action: WhenDoneAction) => {
    // The action is handed to the logger unserialised on purpose. `JSON.stringify` here threw on a
    // cyclic payload - and structured clone preserves cycles, so a cyclic object really does reach
    // the preload - which made this Promise-returning method throw *synchronously* instead of
    // rejecting. A renderer `.catch()` never sees that, so the error escaped as an unhandled
    // renderer exception before the main process was involved at all. `sanitizeLogArg` already
    // falls back to `String(value)` for a value it cannot serialise.
    log.info(LOG_QUEUE_SET_WHEN_DONE, action);
    return ipcRenderer.invoke(IPC.QUEUE_SET_WHEN_DONE, action) as Promise<void>;
  },
  /**
   * Reorders a QUEUED batch job to a target position within the QUEUED
   * subsequence. Logs the call at info level, then invokes the main process
   * over the `IPC.QUEUE_MOVE_TO` ('queue-move-to') channel.
   *
   * @param {string} id - Id of the QUEUED job to move.
   * @param {number} toPosition - Target index within the QUEUED subsequence.
   * @returns {Promise<boolean>} Resolves true when the job was moved, false
   *   when it is missing, not queued, or already at the target position.
   */
  queueMoveTo: (id: string, toPosition: number) => {
    log.info(LOG_QUEUE_MOVE_TO, id, toPosition);
    return ipcRenderer.invoke(IPC.QUEUE_MOVE_TO, id, toPosition) as Promise<boolean>;
  },
  /**
   * Replaces the encoding options (and optionally the output path) of a QUEUED
   * batch job. Jobs that are running or already completed are left untouched.
   * Logs the call at info level, then invokes the main process over the
   * `IPC.QUEUE_UPDATE_OPTIONS` ('queue-update-options') channel.
   *
   * @param {string} id - Id of the QUEUED job to update.
   * @param {ConversionOptions} options - The full replacement options object.
   * @param {string} [output] - Optional new absolute output path.
   * @returns {Promise<boolean>} Resolves true when the job was updated, false
   *   when the id is unknown or the job is no longer QUEUED.
   */
  queueUpdateOptions: (id: string, options: ConversionOptions, output?: string) => {
    log.info(LOG_QUEUE_UPDATE_OPTIONS, id);
    return ipcRenderer.invoke(IPC.QUEUE_UPDATE_OPTIONS, id, options, output) as Promise<boolean>;
  },
  /**
   * Pauses the batch queue: the main process suspends every active conversion
   * and blocks queued jobs from starting until `queueResume` is called. Logs
   * the call at info level, then invokes the main process over the
   * `IPC.QUEUE_PAUSE` ('queue-pause') channel.
   *
   * @returns {Promise<void>} Resolves once the queue is paused.
   */
  queuePause: () => {
    log.info(LOG_QUEUE_PAUSE_CALLED);
    return ipcRenderer.invoke(IPC.QUEUE_PAUSE) as Promise<void>;
  },
  /**
   * Resumes a paused batch queue: the main process resumes every suspended
   * conversion and starts queued jobs the concurrency cap allows. Logs the
   * call at info level, then invokes the main process over the
   * `IPC.QUEUE_RESUME` ('queue-resume') channel.
   *
   * @returns {Promise<void>} Resolves once the queue is resumed.
   */
  queueResume: () => {
    log.info(LOG_QUEUE_RESUME_CALLED);
    return ipcRenderer.invoke(IPC.QUEUE_RESUME) as Promise<void>;
  },
  /**
   * Starts processing the batch queue: the main process begins running the
   * QUEUED jobs up to the concurrency cap. Logs the call at info level, then
   * invokes the main process over the `IPC.QUEUE_START` ('queue-start')
   * channel.
   *
   * @returns {Promise<void>} Resolves once processing is kicked off.
   */
  queueStart: () => {
    log.info(LOG_QUEUE_START_CALLED);
    return ipcRenderer.invoke(IPC.QUEUE_START) as Promise<void>;
  },
  /**
   * Adds a remux or demux job to the dedicated mux queue managed in the main
   * process. The job stays QUEUED until the user starts the mux queue.
   * Logs the request at info level, then invokes the main process over the
   * `IPC.MUX_QUEUE_ADD` ('mux-queue-add') channel.
   *
   * @param {MuxQueueAddPayload} payload - The remux or demux job description.
   * @returns {Promise<string>} Resolves with the unique id assigned to the job.
   * @throws {Error} Rejects with a formatted AppError if the job could not be added.
   */
  muxQueueAdd: (payload: MuxQueueAddPayload) => {
    log.info(LOG_IPC_MUX_QUEUE_ADD, payload?.kind);
    return ipcRenderer.invoke(IPC.MUX_QUEUE_ADD, payload) as Promise<string>;
  },
  /**
   * Cancels a running mux job and removes it from the mux queue.
   * Logs the call at info level, then invokes the main process over the
   * `IPC.MUX_QUEUE_REMOVE` ('mux-queue-remove') channel.
   *
   * @param {string} id - Id of the job to cancel and remove.
   * @returns {Promise<void>} Resolves once the removal request has been handled.
   */
  muxQueueRemove: (id: string) => {
    log.info(LOG_IPC_MUX_QUEUE_REMOVE, id);
    return ipcRenderer.invoke(IPC.MUX_QUEUE_REMOVE, id) as Promise<void>;
  },
  /**
   * Returns the current list of jobs in the mux queue.
   *
   * @returns {Promise<MuxQueueJob[]>} Resolves with the full array of mux jobs.
   */
  muxQueueList: () => {
    log.debug(LOG_IPC_MUX_QUEUE_LIST);
    return ipcRenderer.invoke(IPC.MUX_QUEUE_LIST) as Promise<MuxQueueJob[]>;
  },
  /**
   * Reads the mux queue's runtime state (paused flag and concurrency cap).
   *
   * @returns {Promise<{paused: boolean, concurrency: number}>} Resolves with
   *   whether the queue is paused and the parallel-job cap.
   */
  muxQueueGetState: () => {
    log.debug(LOG_IPC_MUX_QUEUE_GET_STATE);
    return ipcRenderer.invoke(IPC.MUX_QUEUE_GET_STATE) as Promise<{ paused: boolean; concurrency: number }>;
  },
  /**
   * Starts processing the queued mux jobs.
   *
   * @returns {Promise<void>} Resolves once processing is kicked off.
   */
  muxQueueStart: () => {
    log.info(LOG_IPC_MUX_QUEUE_START_CALLED);
    return ipcRenderer.invoke(IPC.MUX_QUEUE_START) as Promise<void>;
  },
  /**
   * Pauses the mux queue: the main process suspends every active mux job and
   * blocks queued jobs until `muxQueueResume` is called.
   *
   * @returns {Promise<void>} Resolves once the queue is paused.
   */
  muxQueuePause: () => {
    log.info(LOG_IPC_MUX_QUEUE_PAUSE_CALLED);
    return ipcRenderer.invoke(IPC.MUX_QUEUE_PAUSE) as Promise<void>;
  },
  /**
   * Resumes a paused mux queue.
   *
   * @returns {Promise<void>} Resolves once the queue is resumed.
   */
  muxQueueResume: () => {
    log.info(LOG_IPC_MUX_QUEUE_RESUME_CALLED);
    return ipcRenderer.invoke(IPC.MUX_QUEUE_RESUME) as Promise<void>;
  },
  /**
   * Cancels every job in the mux queue.
   *
   * @returns {Promise<void>} Resolves once all jobs have been cancelled.
   */
  muxQueueCancelAll: () => {
    log.info(LOG_IPC_MUX_QUEUE_CANCEL_ALL_CALLED);
    return ipcRenderer.invoke(IPC.MUX_QUEUE_CANCEL_ALL) as Promise<void>;
  },
  /**
   * Removes every completed and failed job from the mux queue.
   *
   * @returns {Promise<number>} Resolves with the number of jobs removed.
   */
  muxQueueClearCompleted: () => {
    log.info(LOG_IPC_MUX_QUEUE_CLEAR_COMPLETED_CALLED);
    return ipcRenderer.invoke(IPC.MUX_QUEUE_CLEAR_COMPLETED) as Promise<number>;
  },
  /**
   * Sets how many mux jobs run in parallel.
   *
   * @param {number} concurrency - The concurrency cap.
   * @returns {Promise<void>} Resolves once the cap is applied.
   */
  muxQueueSetConcurrency: (concurrency: number) => {
    log.info(LOG_IPC_MUX_QUEUE_SET_CONCURRENCY, concurrency);
    return ipcRenderer.invoke(IPC.MUX_QUEUE_SET_CONCURRENCY, concurrency) as Promise<void>;
  },
  /**
   * Reorders a QUEUED mux job to a target position within the QUEUED
   * subsequence.
   *
   * @param {string} id - Id of the QUEUED job to move.
   * @param {number} toPosition - Target index within the QUEUED subsequence.
   * @returns {Promise<boolean>} Resolves true when the job was moved.
   */
  muxQueueMoveTo: (id: string, toPosition: number) => {
    log.info(LOG_IPC_MUX_QUEUE_MOVE_TO, id, toPosition);
    return ipcRenderer.invoke(IPC.MUX_QUEUE_MOVE_TO, id, toPosition) as Promise<boolean>;
  },
  /**
   * Exports the current batch queue to a JSON file chosen with a native save
   * dialog. Logs the call at info level, then invokes the main process over
   * the `IPC.QUEUE_EXPORT` ('queue-export') channel.
   *
   * @returns {Promise<number>} Resolves with the number of jobs exported, or
   *   0 when the dialog was cancelled.
   * @throws {Error} Rejects if the file could not be written.
   */
  queueExport: () => {
    log.info(LOG_QUEUE_EXPORT);
    return ipcRenderer.invoke(IPC.QUEUE_EXPORT) as Promise<number>;
  },
  /**
   * Imports jobs from a JSON queue file chosen with a native open dialog.
   * Logs the call at info level, then invokes the main process over the
   * `IPC.QUEUE_IMPORT` ('queue-import') channel.
   *
   * @returns {Promise<number>} Resolves with the number of jobs imported, or
   *   0 when the dialog was cancelled.
   * @throws {Error} Rejects with a formatted AppError if the file is
   *   unreadable or does not match the expected queue format.
   */
  queueImport: () => {
    log.info(LOG_QUEUE_IMPORT);
    return ipcRenderer.invoke(IPC.QUEUE_IMPORT) as Promise<number>;
  },
  /**
   * Reveals a file (or folder) in the operating system's file manager. Logs the
   * call at debug level, then invokes the main process over the
   * `IPC.REVEAL_FILE` ('queue-reveal') channel.
   *
   * @param {string} filePath - Absolute path of the file or folder to reveal.
   * @returns {Promise<void>} Resolves once the reveal request has been handled.
   */
  revealFile: (filePath: string) => {
    log.debug(LOG_REVEAL_FILE, filePath);
    return ipcRenderer.invoke(IPC.REVEAL_FILE, filePath) as Promise<void>;
  },
  /**
   * Opens a media file in the native player and starts decoding both video and audio
   * streams. Logs the request at info level, then invokes the main process over the
   * `IPC.PLAYER_OPEN` ('player-open') channel.
   *
   * @param {string} filePath - Absolute path of the media file to play.
   * @returns {Promise<number>} Resolves with the new player generation counter. Frames
   *   and audio chunks emitted after this call carry this generation tag; the renderer
   *   should discard anything tagged with an older generation.
   * @throws {Error} Rejects with a formatted AppError if the file cannot be opened or
   *   decoded.
   */
  playerOpen: (filePath: string) => {
    log.info(LOG_PLAYER_OPEN, filePath);
    return ipcRenderer.invoke(IPC.PLAYER_OPEN, filePath) as Promise<number>;
  },
  /**
   * Seeks the open player to a specific position. Logs the request at debug level, then
   * invokes the main process over the `IPC.PLAYER_SEEK` ('player-seek') channel.
   *
   * @param {string} time - Target position in the media, typically formatted as
   *   `HH:MM:SS`.
   * @returns {Promise<number>} Resolves with the new player generation counter. After a
   *   seek, frames and audio chunks tagged with older generations are stale and should
   *   be discarded by the renderer.
   */
  playerSeek: (time: string) => {
    log.debug(LOG_PLAYER_SEEK, time);
    return ipcRenderer.invoke(IPC.PLAYER_SEEK, time) as Promise<number>;
  },
  /**
   * Closes the open player and releases its decoder resources. Logs the call at debug
   * level, then invokes the main process over the `IPC.PLAYER_CLOSE` ('player-close')
   * channel.
   *
   * @returns {Promise<void>} Resolves once the player has been closed.
   */
  playerClose: () => {
    log.debug(LOG_PLAYER_CLOSE_CALLED);
    return ipcRenderer.invoke(IPC.PLAYER_CLOSE) as Promise<void>;
  },
  /**
   * Retrieves the next decoded video frame from the open player. Invokes the main
   * process over the `IPC.PLAYER_GET_FRAME` ('player-get-frame') channel. The raw frame
   * pixels are transferred as an ArrayBuffer; the caller must draw them (e.g. into a
   * canvas) and respect the generation id.
   *
   * @returns {Promise<PlayerFrame|null>} Resolves with the next decoded frame (pixel
   *   data, dimensions, presentation timestamp, and generation), or null if no frame
   *   arrived before the frame timeout.
   */
  playerGetFrame: () => {
    return ipcRenderer.invoke(IPC.PLAYER_GET_FRAME) as Promise<PlayerFrame | null>;
  },
  /**
   * Analyzes the audio of a media file and produces a downsampled waveform for the
   * timeline visualizer. Logs the request at info level, then invokes the main process
   * over the `IPC.EXTRACT_WAVEFORM` ('extract-waveform') channel.
   *
   * @param {string} filePath - Absolute path of the media file.
   * @param {number} duration - Media duration in seconds; used to size the waveform
   *   buckets.
   * @returns {Promise<WaveformData|null>} Resolves with the waveform sample rate,
   *   samples-per-bucket, and min/max buckets, or null if the waveform could not be
   *   extracted.
   * @throws {Error} Rejects with a formatted AppError if the media cannot be decoded.
   */
  extractWaveform: (filePath: string, duration: number) => {
    log.info(LOG_EXTRACT_WAVEFORM, filePath, LOG_DURATION, duration);
    return ipcRenderer.invoke(IPC.EXTRACT_WAVEFORM, filePath, duration) as Promise<WaveformData | null>;
  },
  /**
   * Extracts a grid of evenly spaced thumbnail frames from a video for the timeline
   * preview. Logs the request at info level, then invokes the main process over the
   * `IPC.EXTRACT_THUMBNAILS` ('extract-thumbnails') channel.
   *
   * @param {string} filePath - Absolute path of the video file.
   * @param {number} duration - Video duration in seconds; used to space the thumbnails
   *   evenly across the timeline.
   * @returns {Promise<ThumbnailStrip|null>} Resolves with a thumbnail strip (a single
   *   data-URL image containing `cols` x `rows` tiles), or null on failure.
   * @throws {Error} Rejects with a formatted AppError if the video cannot be decoded.
   */
  extractThumbnails: (filePath: string, duration: number) => {
    log.info(LOG_EXTRACT_THUMBNAILS, filePath, LOG_DURATION, duration);
    return ipcRenderer.invoke(IPC.EXTRACT_THUMBNAILS, filePath, duration) as Promise<ThumbnailStrip | null>;
  },

  /**
   * Minimizes the application window. Fire-and-forget: logs the call at debug level and
   * sends `IPC.WINDOW_MINIMIZE` ('window-minimize') via `ipcRenderer.send`. No response
   * is awaited, so the renderer cannot observe the outcome.
   *
   * @returns {void}
   */
  windowMinimize: () => {
    log.debug(LOG_WINDOW_MINIMIZE_CALLED);
    ipcRenderer.send(IPC.WINDOW_MINIMIZE);
  },
  /**
   * Toggles the application window between maximized and normal state. Fire-and-forget:
   * logs the call at debug level and sends `IPC.WINDOW_MAXIMIZE_TOGGLE`
   * ('window-maximize-toggle') via `ipcRenderer.send`.
   *
   * @returns {void}
   */
  windowMaximizeToggle: () => {
    log.debug(LOG_WINDOW_MAXIMIZE_TOGGLE_CALLED);
    ipcRenderer.send(IPC.WINDOW_MAXIMIZE_TOGGLE);
  },
  /**
   * Closes the application window. Fire-and-forget: logs the call at debug level and
   * sends `IPC.WINDOW_CLOSE` ('window-close') via `ipcRenderer.send`.
   *
   * @returns {void}
   */
  windowClose: () => {
    log.debug(LOG_WINDOW_CLOSE_CALLED);
    ipcRenderer.send(IPC.WINDOW_CLOSE);
  },
  /**
   * Confirms that the window may close after the renderer verified no jobs are
   * in progress (or the user chose to close anyway). Fire-and-forget: logs the
   * call at debug level and sends `IPC.WINDOW_CONFIRM_CLOSE`
   * ('window-confirm-close') via `ipcRenderer.send`. The main process marks the
   * close as confirmed and re-invokes the window close.
   *
   * @returns {void}
   */
  windowCloseConfirmed: () => {
    log.debug(LOG_WINDOW_CONFIRM_CLOSE_CALLED);
    ipcRenderer.send(IPC.WINDOW_CONFIRM_CLOSE);
  },
  /**
   * Asks the main process to quit the application because the user rejected the
   * Terms & Conditions. Fire-and-forget: logs the call at debug level and sends
   * `IPC.TERMS_REJECT` ('terms-reject') via `ipcRenderer.send`. The main process
   * handles it with `app.quit()` directly, bypassing the close-confirmation
   * round-trip so rejecting always quits regardless of renderer state.
   *
   * @returns {void}
   */
  rejectTerms: () => {
    log.debug(LOG_IPC_TERMS_REJECT);
    ipcRenderer.send(IPC.TERMS_REJECT);
  },
  /**
   * Subscribes to window close requests pushed by the main process over
   * `IPC.WINDOW_CLOSE_REQUESTED` ('window-close-requested'). The main process
   * sends this whenever a close is attempted, asking the renderer to verify
   * whether any jobs are still in progress. The renderer should either close
   * immediately (via `windowCloseConfirmed`) or ask the user for confirmation.
   * Logs each request at info level.
   *
   * @param {() => void} cb - Callback invoked when a close request arrives.
   * @returns {() => void} An unsubscribe function that removes the listener.
   */
  onWindowCloseRequested: (cb: () => void) => {
    const handler = (_event: IpcRendererEvent) => {
      log.info(LOG_ON_WINDOW_CLOSE_REQUESTED);
      cb();
    };
    ipcRenderer.on(IPC.WINDOW_CLOSE_REQUESTED, handler);
    return () => ipcRenderer.removeListener(IPC.WINDOW_CLOSE_REQUESTED, handler);
  },
  /**
   * Sets whether the application window should stay on top of other windows.
   * Fire-and-forget: logs the call at debug level and sends
   * `IPC.WINDOW_SET_ALWAYS_ON_TOP` ('window-set-always-on-top') with the flag via
   * `ipcRenderer.send`.
   *
   * @param {boolean} flag - true to keep the window always-on-top, false to disable it.
   * @returns {void}
   */
  windowSetAlwaysOnTop: (flag: boolean) => {
    log.debug(LOG_WINDOW_SET_ALWAYS_ON_TOP_CALLED, { flag });
    ipcRenderer.send(IPC.WINDOW_SET_ALWAYS_ON_TOP, flag);
  },
  /**
   * Adds or removes the app from the operating system's login items (launch at
   * startup). Fire-and-forget: logs the call at debug level and sends
   * `IPC.SET_LAUNCH_AT_LOGIN` ('set-launch-at-login') with the flag via
   * `ipcRenderer.send`.
   *
   * @param {boolean} enabled - true to start the app at login, false to remove it.
   * @returns {void}
   */
  setLaunchAtLogin: (enabled: boolean) => {
    log.debug(LOG_SET_LAUNCH_AT_LOGIN_CALLED, { enabled });
    ipcRenderer.send(IPC.SET_LAUNCH_AT_LOGIN, enabled);
  },

  notificationsGetSettings: () => {
    log.debug(LOG_IPC_NOTIFICATIONS_GET_SETTINGS);
    return ipcRenderer.invoke(IPC.NOTIFICATIONS_GET_SETTINGS) as Promise<DesktopNotificationsSettings>;
  },
  notificationsSetEnabled: (enabled: boolean) => {
    log.debug(LOG_IPC_NOTIFICATIONS_SET_ENABLED, { enabled });
    return ipcRenderer.invoke(IPC.NOTIFICATIONS_SET_ENABLED, enabled) as Promise<DesktopNotificationsSettings>;
  },
  onNotificationClicked: (cb: (payload: NotificationClickPayload) => void) => {
    const handler = (_event: IpcRendererEvent, payload: unknown) => {
      const safe = payload && typeof payload === 'object' ? (payload as { target?: unknown }) : {};
      const target = safe.target === 'queue' || safe.target === 'mux' ? safe.target : undefined;
      log.debug(LOG_ON_NOTIFICATION_CLICKED, { target });
      cb({ target });
    };
    ipcRenderer.on(IPC.NOTIFICATIONS_CLICKED, handler);
    return () => ipcRenderer.removeListener(IPC.NOTIFICATIONS_CLICKED, handler);
  },

  /**
   * Queries the current error-monitoring consent state. Logs the call at debug
   * level and invokes `IPC.MONITORING_GET_STATE` ('monitoring-get-state').
   *
   * @returns {Promise<{ enabled: boolean }>} The monitoring consent state.
   */
  monitoringGetState: () => {
    log.debug(LOG_IPC_MONITORING_GET_STATE);
    return ipcRenderer.invoke(IPC.MONITORING_GET_STATE) as Promise<{ enabled: boolean }>;
  },

  /**
   * Updates the error-monitoring consent (Settings toggle). Persists the new
   * state in the main process and live-toggles the backend. Invokes
   * `IPC.MONITORING_SET_ENABLED` ('monitoring-set-enabled') with the flag.
   *
   * @param {boolean} enabled - true to enable error reporting, false to disable.
   * @returns {Promise<{ enabled: boolean }}> The resulting consent state.
   */
  monitoringSetEnabled: (enabled: boolean) => {
    log.debug(LOG_IPC_MONITORING_SET_ENABLED, { enabled });
    return ipcRenderer.invoke(IPC.MONITORING_SET_ENABLED, enabled) as Promise<{ enabled: boolean; backend: string }>;
  },

  /**
   * Queries the current usage-analytics consent state. Logs the call at debug
   * level and invokes `IPC.ANALYTICS_GET_STATE` ('analytics-get-state').
   *
   * @returns {Promise<{ enabled: boolean }>} The analytics consent state.
   */
  analyticsGetState: () => {
    log.debug(LOG_IPC_ANALYTICS_GET_STATE);
    return ipcRenderer.invoke(IPC.ANALYTICS_GET_STATE) as Promise<{
      enabled: boolean;
      backend: string;
      featureFlags?: Record<string, boolean | string | number>;
    }>;
  },

  /**
   * Updates the usage-analytics consent (Settings toggle). Persists the new
   * state in the main process and live-toggles the backend. Invokes
   * `IPC.ANALYTICS_SET_ENABLED` ('analytics-set-enabled') with the flag.
   *
   * @param {boolean} enabled - true to enable usage analytics, false to disable.
   * @returns {Promise<{ enabled: boolean }}> The resulting consent state.
   */
  analyticsSetEnabled: (enabled: boolean) => {
    log.debug(LOG_IPC_ANALYTICS_SET_ENABLED, { enabled });
    return ipcRenderer.invoke(IPC.ANALYTICS_SET_ENABLED, enabled) as Promise<{
      enabled: boolean;
      backend: string;
      featureFlags?: Record<string, boolean | string | number>;
    }>;
  },

  /**
   * Relays one renderer analytics event to the active main-process backend.
   * Invokes `IPC.ANALYTICS_TRACK_EVENT` ('analytics-track-event'). Backend
   * credentials stay in main; the renderer only sends the typed event.
   *
   * @param {AnalyticsEvent} event - The already-consented, sanitized event.
   * @returns {Promise<void>} Resolves once main has accepted the event.
   */
  analyticsTrackEvent: (event: AnalyticsEvent) => {
    log.debug(LOG_IPC_ANALYTICS_TRACK_EVENT, { event: event?.name });
    return ipcRenderer.invoke(IPC.ANALYTICS_TRACK_EVENT, event) as Promise<void>;
  },
  analyticsCaptureException: (payload: AnalyticsExceptionPayload) => {
    log.debug(LOG_IPC_ANALYTICS_CAPTURE_EXCEPTION);
    return ipcRenderer.invoke(IPC.ANALYTICS_CAPTURE_EXCEPTION, payload) as Promise<void>;
  },
  analyticsGetPosthogConfig: () =>
    ipcRenderer.invoke(IPC.ANALYTICS_GET_POSTHOG_CONFIG) as Promise<{
      projectToken?: string;
      host?: string;
      surveysEnabled?: boolean;
      environment?: string;
      channel?: string;
      appVersion?: string;
      platform?: string;
      arch?: string;
    }>,

  /**
   * Queries the stored embedded MCP server settings from the main process. Logs
   * the call at debug level and invokes `IPC.MCP_SETTINGS_GET`
   * ('mcp-settings-get').
   *
   * @returns {Promise<McpSettings>} The persisted (sanitized) MCP settings.
   */
  mcpGetSettings: () => {
    log.debug(LOG_IPC_MCP_GET_SETTINGS);
    return ipcRenderer.invoke(IPC.MCP_SETTINGS_GET) as Promise<McpSettings>;
  },

  /**
   * Updates the embedded MCP server settings (Settings UI). Persists the new
   * snapshot in the main process and live-reconciles the running server, then
   * returns the authoritative sanitized settings. Invokes
   * `IPC.MCP_SETTINGS_SET` ('mcp-settings-set') with the candidate snapshot.
   *
   * @param {McpSettings} settings - The candidate settings to store.
   * @returns {Promise<McpSettings>} The resulting sanitized settings.
   */
  mcpSetSettings: (settings: McpSettings) => {
    log.debug(LOG_IPC_MCP_SET_SETTINGS, settings);
    return ipcRenderer.invoke(IPC.MCP_SETTINGS_SET, settings) as Promise<McpSettings>;
  },

  /**
   * Calls an MCP tool on behalf of an in-app MCP App view (the Copilot renders
   * the same views an external MCP Apps host renders, and those views call
   * tools back). Invokes `IPC.MCP_UI_CALL_TOOL` ('mcp-ui-call-tool').
   *
   * @param {string} name - The MCP tool to call.
   * @param {Record<string, unknown>} [args] - The tool arguments.
   * @returns {Promise<unknown>} The tool result (text plus `structuredContent`).
   */
  mcpUiCallTool: (name: string, args?: Record<string, unknown>) => {
    log.debug(LOG_IPC_MCP_UI_CALL_TOOL, name);
    return ipcRenderer.invoke(IPC.MCP_UI_CALL_TOOL, { name, args }) as Promise<unknown>;
  },

  /**
   * Lists the MCP App views the in-app host can render. Invokes
   * `IPC.MCP_UI_LIST_VIEWS` ('mcp-ui-list-views').
   *
   * @returns {Promise<Array<{viewId: string; uri: string; title: string}>>} The available views.
   */
  mcpUiListViews: () => {
    return ipcRenderer.invoke(IPC.MCP_UI_LIST_VIEWS) as Promise<Array<{ viewId: string; uri: string; title: string }>>;
  },

  /**
   * Queries the Copilot's AI provider settings from the main process. The API
   * key never crosses IPC; the view reports `hasKey` and a masked `keyHint`
   * instead. Invokes `IPC.AI_SETTINGS_GET` ('ai-settings-get').
   *
   * @returns {Promise<AiSettingsView>} The sanitized AI provider settings.
   */
  aiGetSettings: () => {
    log.debug(LOG_IPC_AI_GET_SETTINGS);
    return ipcRenderer.invoke(IPC.AI_SETTINGS_GET) as Promise<AiSettingsView>;
  },

  /**
   * Updates the Copilot's AI provider settings. A supplied `apiKey` is
   * encrypted in the main process before it is stored; `clearKey` removes any
   * stored key. Invokes `IPC.AI_SETTINGS_SET` ('ai-settings-set').
   *
   * @param {AiSettingsUpdate} update - The provider/model/baseUrl/key change.
   * @returns {Promise<AiSettingsView>} The resulting sanitized settings.
   */
  aiSetSettings: (update: AiSettingsUpdate) => {
    log.debug(LOG_IPC_AI_SET_SETTINGS, { providerId: update?.providerId });
    return ipcRenderer.invoke(IPC.AI_SETTINGS_SET, update) as Promise<AiSettingsView>;
  },

  aiResetSettings: () => {
    return ipcRenderer.invoke(IPC.AI_SETTINGS_RESET) as Promise<AiSettingsView>;
  },

  /**
   * Tests connectivity to the configured AI provider by sending a one-token
   * ping. Uses the supplied `apiKey` when present, else the stored key. Invokes
   * `IPC.AI_CONNECT_TEST` ('ai-connect-test').
   *
   * @param {Partial<AiSettingsUpdate>} [candidate] - Optional override to test.
   * @returns {Promise<AiConnectTestResult>} Whether the provider answered.
   */
  aiConnectTest: (candidate?: Partial<AiSettingsUpdate>) => {
    log.debug(LOG_IPC_AI_CONNECT_TEST, { providerId: candidate?.providerId });
    return ipcRenderer.invoke(IPC.AI_CONNECT_TEST, candidate) as Promise<AiConnectTestResult>;
  },

  /**
   * Lists the models the configured provider's own API reports, so the settings
   * editor can offer a live pick-list instead of a hardcoded catalog. Uses the
   * supplied `apiKey` when present, else the stored key (decrypted in main - the
   * key never crosses this boundary). Invokes `IPC.AI_MODELS_LIST`
   * ('ai-models-list').
   *
   * @param {Partial<AiSettingsUpdate>} [candidate] - Optional provider/baseUrl/key override.
   * @returns {Promise<AiModelsListResult>} The model ids, or a classified failure.
   */
  aiListModels: (candidate?: Partial<AiSettingsUpdate>) => {
    log.debug(LOG_IPC_AI_LIST_MODELS, { providerId: candidate?.providerId });
    return ipcRenderer.invoke(IPC.AI_MODELS_LIST, candidate) as Promise<AiModelsListResult>;
  },

  /**
   * Captures the current window contents and saves them as a PNG in the
   * project's `screenshots/dev/` directory (development mode only; the main
   * process registers no handler for this channel outside of dev, so the
   * promise rejects there). Invokes `IPC.DEV_CAPTURE_SCREENSHOT`
   * ('dev-capture-screenshot').
   *
   * @returns {Promise<string>} Resolves with the absolute path of the saved PNG.
   * @throws {Error} Rejects when not in dev mode or the capture fails.
   */
  captureDevScreenshot: () => {
    return ipcRenderer.invoke(IPC.DEV_CAPTURE_SCREENSHOT) as Promise<string>;
  },

  /**
   * Subscribes to window maximized / un-maximized state changes pushed by the main
   * process over `IPC.WINDOW_MAXIMIZED_CHANGED` ('window-maximized-changed'). Logs each
   * event at debug level.
   *
   * @param {(maximized: boolean) => void} cb - Callback invoked with the new maximized
   *   state whenever it changes.
   * @returns {() => void} An unsubscribe function that removes the listener; call it
   *   during cleanup to prevent leaks.
   */
  onWindowMaximizedChange: (cb: (maximized: boolean) => void) => {
    const handler = (_event: IpcRendererEvent, maximized: unknown) => {
      // `TitleBar` stores this straight into layout state, so anything other than a boolean has to
      // be dropped rather than forwarded.
      //
      // The guard has to come *before* the log line, not after it. This handler used to log the raw
      // payload first, which made a hostile sender able to write arbitrary bytes into the log store:
      // the Tier B `big-blob` sweep pushed 5 MB strings here at 5 Hz, `sanitizeLogArg` serialised them
      // happily, and the store filled with multi-megabyte entries. Every later route in the sweep was
      // then measurably slower - `/logs` took 7.7 s to answer a round-trip while `/about` took 0.6 s -
      // so the blast radius was the whole session, not this channel. Logging a value you have not yet
      // checked is how untrusted data gets into your diagnostics.
      if (!isBoolean(maximized)) {
        logDroppedPayload({
          log,
          constant: LOG_EVENT_PAYLOAD_INVALID,
          summaryConstant: LOG_EVENT_PAYLOAD_INVALID_SUPPRESSED,
          channel: IPC.WINDOW_MAXIMIZED_CHANGED,
          observed: typeof maximized,
        });
        return;
      }
      log.debug(LOG_ON_WINDOW_MAXIMIZED_CHANGE, maximized);
      cb(maximized);
    };
    ipcRenderer.on(IPC.WINDOW_MAXIMIZED_CHANGED, handler);
    return () => ipcRenderer.removeListener(IPC.WINDOW_MAXIMIZED_CHANGED, handler);
  },

  /**
   * Subscribes to real-time progress events for the active single-file conversion,
   * pushed over `IPC.CONVERSION_PROGRESS` ('conversion-progress'). Coalesced to the
   * latest snapshot per `EVENT_COALESCE_INTERVALS.conversionProgress` ms so a flood of
   * progress events cannot re-render the app once per event; the debug log line below
   * is written on delivery, at the coalesced rate, for the same reason.
   *
   * @param {(data: { input: string; output: string; progress: ConversionProgress }) => void} cb -
   *   Callback receiving the source path, destination path, and the progress snapshot
   *   (percent, elapsed time, fps, speed, ETA, bitrate).
   * @returns {() => void} An unsubscribe function that removes the listener.
   */
  onConversionProgress: (cb: (data: { input: string; output: string; progress: ConversionProgress }) => void) =>
    coalescingSubscription((deliver: (data: { input: string; output: string; progress: ConversionProgress }) => void) => {
      const handler = (_event: IpcRendererEvent, data: unknown) => {
        // Guarded *before* the log line, which dereferences `data.input` and `data.progress.percent`.
        // That log statement is the one thing every payload reaches first, so an unguarded read there
        // is what turned a null event into a renderer crash (found by Phase 3.3).
        if (!isConversionProgressEvent(data)) {
          logDroppedPayload({
            log,
            constant: LOG_EVENT_PAYLOAD_INVALID,
            summaryConstant: LOG_EVENT_PAYLOAD_INVALID_SUPPRESSED,
            channel: IPC.CONVERSION_PROGRESS,
            observed: typeof data,
          });
          return;
        }
        deliver(data);
      };
      ipcRenderer.on(IPC.CONVERSION_PROGRESS, handler);
      return () => ipcRenderer.removeListener(IPC.CONVERSION_PROGRESS, handler);
    }, EVENT_COALESCE_INTERVALS.conversionProgress)((data: { input: string; output: string; progress: ConversionProgress }) => {
      log.debug(LOG_ON_CONVERSION_PROGRESS, data.input, data.progress.percent.toFixed(1) + '%');
      cb(data);
    }),
  /**
   * Subscribes to job-added events from the conversion queue, pushed over
   * `IPC.QUEUE_ADDED` ('queue-added'). Logs the job id and input path at info level.
   *
   * @param {(job: QueueJob) => void} cb - Callback invoked with the newly added job.
   * @returns {() => void} An unsubscribe function that removes the listener.
   */
  onQueueAdded: (cb: (job: QueueJob) => void) => {
    const handler = (_event: IpcRendererEvent, job: unknown) => {
      if (!isQueueJob(job)) {
        logDroppedPayload({
          log,
          constant: LOG_EVENT_PAYLOAD_INVALID,
          summaryConstant: LOG_EVENT_PAYLOAD_INVALID_SUPPRESSED,
          channel: IPC.QUEUE_ADDED,
          observed: typeof job,
        });
        return;
      }
      log.info(LOG_ON_QUEUE_ADDED, job.id, job.input);
      cb(job);
    };
    ipcRenderer.on(IPC.QUEUE_ADDED, handler);
    return () => ipcRenderer.removeListener(IPC.QUEUE_ADDED, handler);
  },
  /**
   * Subscribes to job-removed events from the conversion queue, pushed over
   * `IPC.QUEUE_REMOVED` ('queue-removed'). Logs the removed job id at info level.
   *
   * @param {(id: string) => void} cb - Callback invoked with the id of the removed job.
   * @returns {() => void} An unsubscribe function that removes the listener.
   */
  onQueueRemoved: (cb: (id: string) => void) => {
    const handler = (_event: IpcRendererEvent, id: unknown) => {
      if (!isString(id)) {
        logDroppedPayload({
          log,
          constant: LOG_EVENT_PAYLOAD_INVALID,
          summaryConstant: LOG_EVENT_PAYLOAD_INVALID_SUPPRESSED,
          channel: IPC.QUEUE_REMOVED,
          observed: typeof id,
        });
        return;
      }
      log.info(LOG_ON_QUEUE_REMOVED, id);
      cb(id);
    };
    ipcRenderer.on(IPC.QUEUE_REMOVED, handler);
    return () => ipcRenderer.removeListener(IPC.QUEUE_REMOVED, handler);
  },
  /**
   * Subscribes to queue job status transitions (queued, running, finished, failed),
   * pushed over `IPC.QUEUE_STATUS_CHANGE` ('queue-status-change'). Logs the job id and
   * new status at debug level.
   *
   * @param {(job: QueueJob) => void} cb - Callback invoked with the job in its new status.
   * @returns {() => void} An unsubscribe function that removes the listener.
   */
  onQueueStatusChange: (cb: (job: QueueJob) => void) => {
    const handler = (_event: IpcRendererEvent, job: unknown) => {
      if (!isQueueJob(job)) {
        logDroppedPayload({
          log,
          constant: LOG_EVENT_PAYLOAD_INVALID,
          summaryConstant: LOG_EVENT_PAYLOAD_INVALID_SUPPRESSED,
          channel: IPC.QUEUE_STATUS_CHANGE,
          observed: typeof job,
        });
        return;
      }
      log.debug(LOG_ON_QUEUE_STATUS_CHANGE, job.id, job.status);
      cb(job);
    };
    ipcRenderer.on(IPC.QUEUE_STATUS_CHANGE, handler);
    return () => ipcRenderer.removeListener(IPC.QUEUE_STATUS_CHANGE, handler);
  },
  /**
   * Subscribes to per-job progress events from the conversion queue, pushed over
   * `IPC.QUEUE_PROGRESS` ('queue-progress'). Unlike `onConversionProgress`, which covers
   * only the standalone conversion, this covers jobs managed by the queue manager.
   * Coalesced to the latest snapshot per `EVENT_COALESCE_INTERVALS.queueProgress` ms.
   *
   * @param {(data: { job: QueueJob; progress: ConversionProgress }) => void} cb - Callback
   *   receiving the queued job and its progress snapshot.
   * @returns {() => void} An unsubscribe function that removes the listener.
   */
  onQueueProgress: coalescingSubscription((deliver: (data: { job: QueueJob; progress: ConversionProgress }) => void) => {
    const handler = (_event: IpcRendererEvent, data: unknown) => {
      // BatchQueue destructures { job, progress } on arrival, so an unguarded payload throws
      // inside the consumer rather than in the bridge.
      if (!isQueueProgressEvent(data)) {
        logDroppedPayload({
          log,
          constant: LOG_EVENT_PAYLOAD_INVALID,
          summaryConstant: LOG_EVENT_PAYLOAD_INVALID_SUPPRESSED,
          channel: IPC.QUEUE_PROGRESS,
          observed: typeof data,
        });
        return;
      }
      deliver(data);
    };
    ipcRenderer.on(IPC.QUEUE_PROGRESS, handler);
    return () => ipcRenderer.removeListener(IPC.QUEUE_PROGRESS, handler);
  }, EVENT_COALESCE_INTERVALS.queueProgress),
  /**
   * Subscribes to the notification that the whole queue has been cancelled, pushed over
   * `IPC.QUEUE_CANCELLED` ('queue-cancelled'). Logs the event at info level.
   *
   * @param {() => void} cb - Callback invoked once when the queue is cancelled.
   * @returns {() => void} An unsubscribe function that removes the listener.
   */
  onQueueCancelled: (cb: () => void) => {
    const handler = (_event: IpcRendererEvent) => {
      log.info(LOG_ON_QUEUE_CANCELLED);
      cb();
    };
    ipcRenderer.on(IPC.QUEUE_CANCELLED, handler);
    return () => ipcRenderer.removeListener(IPC.QUEUE_CANCELLED, handler);
  },
  onHistoryUpdated: (cb: () => void) => {
    const handler = (_event: IpcRendererEvent) => cb();
    ipcRenderer.on(IPC.HISTORY_UPDATED, handler);
    return () => ipcRenderer.removeListener(IPC.HISTORY_UPDATED, handler);
  },
  /**
   * Subscribes to the notification that a QUEUED job was reordered, pushed over
   * `IPC.QUEUE_MOVED` ('queue-moved').
   *
   * @param {(data: { id: string; toPosition: number }) => void} cb - Callback
   *   receiving the moved job id and its new index within the QUEUED
   *   subsequence.
   * @returns {() => void} An unsubscribe function that removes the listener.
   */
  onQueueMoved: (cb: (data: { id: string; toPosition: number }) => void) => {
    const handler = (_event: IpcRendererEvent, data: unknown) => {
      if (!isQueueMovedEvent(data)) {
        logDroppedPayload({
          log,
          constant: LOG_EVENT_PAYLOAD_INVALID,
          summaryConstant: LOG_EVENT_PAYLOAD_INVALID_SUPPRESSED,
          channel: IPC.QUEUE_MOVED,
          observed: typeof data,
        });
        return;
      }
      log.debug(LOG_ON_QUEUE_MOVED, data.id, data.toPosition);
      cb(data);
    };
    ipcRenderer.on(IPC.QUEUE_MOVED, handler);
    return () => ipcRenderer.removeListener(IPC.QUEUE_MOVED, handler);
  },
  onAutomationStatus: (cb: (event: AutomationProgressEvent) => void) => {
    const handler = (_event: IpcRendererEvent, data: unknown) => {
      if (!isAutomationProgressEvent(data)) {
        logDroppedPayload({
          log,
          constant: LOG_EVENT_PAYLOAD_INVALID,
          summaryConstant: LOG_EVENT_PAYLOAD_INVALID_SUPPRESSED,
          channel: IPC.AUTOMATION_STATUS,
          observed: typeof data,
        });
        return;
      }
      log.debug(LOG_ON_AUTOMATION_STATUS, data.runId, data.status);
      cb(data);
    };
    ipcRenderer.on(IPC.AUTOMATION_STATUS, handler);
    return () => ipcRenderer.removeListener(IPC.AUTOMATION_STATUS, handler);
  },
  onAutomationProgress: (cb: (event: AutomationProgressEvent) => void) =>
    coalescingSubscription((deliver: (event: AutomationProgressEvent) => void) => {
      const handler = (_event: IpcRendererEvent, data: unknown) => {
        if (!isAutomationProgressEvent(data)) {
          logDroppedPayload({
            log,
            constant: LOG_EVENT_PAYLOAD_INVALID,
            summaryConstant: LOG_EVENT_PAYLOAD_INVALID_SUPPRESSED,
            channel: IPC.AUTOMATION_PROGRESS,
            observed: typeof data,
          });
          return;
        }
        deliver(data);
      };
      ipcRenderer.on(IPC.AUTOMATION_PROGRESS, handler);
      return () => ipcRenderer.removeListener(IPC.AUTOMATION_PROGRESS, handler);
    }, EVENT_COALESCE_INTERVALS.automationProgress)((event: AutomationProgressEvent) => {
      log.debug(LOG_ON_AUTOMATION_PROGRESS, event.runId, event.nodeId, event.progress);
      cb(event);
    }),
  onAutomationEvent: (cb: (event: AutomationProgressEvent) => void) => {
    const handler = (_event: IpcRendererEvent, data: unknown) => {
      if (!isAutomationProgressEvent(data)) {
        logDroppedPayload({
          log,
          constant: LOG_EVENT_PAYLOAD_INVALID,
          summaryConstant: LOG_EVENT_PAYLOAD_INVALID_SUPPRESSED,
          channel: IPC.AUTOMATION_EVENT,
          observed: typeof data,
        });
        return;
      }
      log.debug(LOG_ON_AUTOMATION_EVENT, data.runId, data.status);
      cb(data);
    };
    ipcRenderer.on(IPC.AUTOMATION_EVENT, handler);
    return () => ipcRenderer.removeListener(IPC.AUTOMATION_EVENT, handler);
  },
  /**
   * Subscribes to job-added events from the mux queue, pushed over
   * `IPC.MUX_QUEUE_ADDED` ('mux-queue-added').
   *
   * @param {(job: MuxQueueJob) => void} cb - Callback invoked with the newly added job.
   * @returns {() => void} An unsubscribe function that removes the listener.
   */
  onMuxQueueAdded: (cb: (job: MuxQueueJob) => void) => {
    const handler = (_event: IpcRendererEvent, job: unknown) => {
      if (!isMuxQueueJob(job)) {
        logDroppedPayload({
          log,
          constant: LOG_EVENT_PAYLOAD_INVALID,
          summaryConstant: LOG_EVENT_PAYLOAD_INVALID_SUPPRESSED,
          channel: IPC.MUX_QUEUE_ADDED,
          observed: typeof job,
        });
        return;
      }
      log.info(LOG_ON_MUX_QUEUE_ADDED, job.id);
      cb(job);
    };
    ipcRenderer.on(IPC.MUX_QUEUE_ADDED, handler);
    return () => ipcRenderer.removeListener(IPC.MUX_QUEUE_ADDED, handler);
  },
  /**
   * Subscribes to job-removed events from the mux queue, pushed over
   * `IPC.MUX_QUEUE_REMOVED` ('mux-queue-removed').
   *
   * @param {(id: string) => void} cb - Callback invoked with the id of the removed job.
   * @returns {() => void} An unsubscribe function that removes the listener.
   */
  onMuxQueueRemoved: (cb: (id: string) => void) => {
    const handler = (_event: IpcRendererEvent, id: unknown) => {
      if (!isString(id)) {
        logDroppedPayload({
          log,
          constant: LOG_EVENT_PAYLOAD_INVALID,
          summaryConstant: LOG_EVENT_PAYLOAD_INVALID_SUPPRESSED,
          channel: IPC.MUX_QUEUE_REMOVED,
          observed: typeof id,
        });
        return;
      }
      log.info(LOG_ON_MUX_QUEUE_REMOVED, id);
      cb(id);
    };
    ipcRenderer.on(IPC.MUX_QUEUE_REMOVED, handler);
    return () => ipcRenderer.removeListener(IPC.MUX_QUEUE_REMOVED, handler);
  },
  /**
   * Subscribes to mux queue job status transitions, pushed over
   * `IPC.MUX_QUEUE_STATUS_CHANGE` ('mux-queue-status-change').
   *
   * @param {(job: MuxQueueJob) => void} cb - Callback invoked with the job in its new status.
   * @returns {() => void} An unsubscribe function that removes the listener.
   */
  onMuxQueueStatusChange: (cb: (job: MuxQueueJob) => void) => {
    const handler = (_event: IpcRendererEvent, job: unknown) => {
      if (!isMuxQueueJob(job)) {
        logDroppedPayload({
          log,
          constant: LOG_EVENT_PAYLOAD_INVALID,
          summaryConstant: LOG_EVENT_PAYLOAD_INVALID_SUPPRESSED,
          channel: IPC.MUX_QUEUE_STATUS_CHANGE,
          observed: typeof job,
        });
        return;
      }
      log.debug(LOG_ON_MUX_QUEUE_STATUS_CHANGE, job.id, job.status);
      cb(job);
    };
    ipcRenderer.on(IPC.MUX_QUEUE_STATUS_CHANGE, handler);
    return () => ipcRenderer.removeListener(IPC.MUX_QUEUE_STATUS_CHANGE, handler);
  },
  /**
   * Subscribes to per-job progress events from the mux queue, pushed over
   * `IPC.MUX_QUEUE_PROGRESS` ('mux-queue-progress').
   *
   * @param {(data: { job: MuxQueueJob; progress: ConversionProgress }) => void} cb - Callback
   *   receiving the mux job and its aggregated progress snapshot.
   * @returns {() => void} An unsubscribe function that removes the listener.
   */
  onMuxQueueProgress: (cb: (data: { job: MuxQueueJob; progress: ConversionProgress }) => void) => {
    const handler = (_event: IpcRendererEvent, data: unknown) => {
      if (!isMuxQueueProgressEvent(data)) {
        logDroppedPayload({
          log,
          constant: LOG_EVENT_PAYLOAD_INVALID,
          summaryConstant: LOG_EVENT_PAYLOAD_INVALID_SUPPRESSED,
          channel: IPC.MUX_QUEUE_PROGRESS,
          observed: typeof data,
        });
        return;
      }
      cb(data);
    };
    ipcRenderer.on(IPC.MUX_QUEUE_PROGRESS, handler);
    return () => ipcRenderer.removeListener(IPC.MUX_QUEUE_PROGRESS, handler);
  },
  /**
   * Subscribes to the notification that the whole mux queue has been cancelled,
   * pushed over `IPC.MUX_QUEUE_CANCELLED` ('mux-queue-cancelled').
   *
   * @param {() => void} cb - Callback invoked once when the mux queue is cancelled.
   * @returns {() => void} An unsubscribe function that removes the listener.
   */
  onMuxQueueCancelled: (cb: () => void) => {
    const handler = (_event: IpcRendererEvent) => {
      log.info(LOG_ON_MUX_QUEUE_CANCELLED);
      cb();
    };
    ipcRenderer.on(IPC.MUX_QUEUE_CANCELLED, handler);
    return () => ipcRenderer.removeListener(IPC.MUX_QUEUE_CANCELLED, handler);
  },
  /**
   * Subscribes to the notification that a QUEUED mux job was reordered, pushed
   * over `IPC.MUX_QUEUE_MOVED` ('mux-queue-moved').
   *
   * @param {(data: { id: string; toPosition: number }) => void} cb - Callback
   *   receiving the moved job id and its new index within the QUEUED subsequence.
   * @returns {() => void} An unsubscribe function that removes the listener.
   */
  onMuxQueueMoved: (cb: (data: { id: string; toPosition: number }) => void) => {
    const handler = (_event: IpcRendererEvent, data: unknown) => {
      if (!isMuxQueueMovedEvent(data)) {
        logDroppedPayload({
          log,
          constant: LOG_EVENT_PAYLOAD_INVALID,
          summaryConstant: LOG_EVENT_PAYLOAD_INVALID_SUPPRESSED,
          channel: IPC.MUX_QUEUE_MOVED,
          observed: typeof data,
        });
        return;
      }
      log.debug(LOG_ON_MUX_QUEUE_MOVED, data.id, data.toPosition);
      cb(data);
    };
    ipcRenderer.on(IPC.MUX_QUEUE_MOVED, handler);
    return () => ipcRenderer.removeListener(IPC.MUX_QUEUE_MOVED, handler);
  },
  /**
   * Subscribes to decoded video frames emitted by the native player, pushed over
   * `IPC.PLAYER_FRAME` ('player-frame'). Frames carry raw pixel data as an ArrayBuffer
   * and must be drawn by the renderer (e.g. into a canvas); frames tagged with a stale
   * generation should be discarded after a seek or reopen. Coalesced to the latest
   * frame per `EVENT_COALESCE_INTERVALS.playerFrame` ms - the preview draws the newest
   * frame, so intermediate frames are safe to skip.
   *
   * @param {(frame: PlayerFrame) => void} cb - Callback invoked for each delivered frame.
   * @returns {() => void} An unsubscribe function that removes the listener.
   */
  onPlayerFrame: coalescingSubscription((deliver: (frame: PlayerFrame) => void) => {
    const handler = (_event: IpcRendererEvent, frame: unknown) => {
      if (!isPlayerFrame(frame)) {
        logDroppedPayload({
          log,
          constant: LOG_EVENT_PAYLOAD_INVALID,
          summaryConstant: LOG_EVENT_PAYLOAD_INVALID_SUPPRESSED,
          channel: IPC.PLAYER_FRAME,
          observed: typeof frame,
        });
        return;
      }
      deliver(frame);
    };
    ipcRenderer.on(IPC.PLAYER_FRAME, handler);
    return () => ipcRenderer.removeListener(IPC.PLAYER_FRAME, handler);
  }, EVENT_COALESCE_INTERVALS.playerFrame),
  /**
   * Subscribes to decoded audio chunks emitted by the native player, pushed over
   * `IPC.PLAYER_AUDIO` ('player-audio'). Chunks carry raw PCM data as an ArrayBuffer
   * that the renderer feeds to the Web Audio API; chunks tagged with a stale generation
   * should be discarded after a seek or reopen. Coalesced per
   * `EVENT_COALESCE_INTERVALS.playerAudio` ms - the tightest window of the four channels,
   * because dropping audio is audible, so only floods are capped.
   *
   * @param {(chunk: PlayerAudioChunk) => void} cb - Callback invoked for each delivered chunk.
   * @returns {() => void} An unsubscribe function that removes the listener.
   */
  onPlayerAudio: coalescingSubscription((deliver: (chunk: PlayerAudioChunk) => void) => {
    const handler = (_event: IpcRendererEvent, chunk: unknown) => {
      if (!isPlayerAudioChunk(chunk)) {
        logDroppedPayload({
          log,
          constant: LOG_EVENT_PAYLOAD_INVALID,
          summaryConstant: LOG_EVENT_PAYLOAD_INVALID_SUPPRESSED,
          channel: IPC.PLAYER_AUDIO,
          observed: typeof chunk,
        });
        return;
      }
      deliver(chunk);
    };
    ipcRenderer.on(IPC.PLAYER_AUDIO, handler);
    return () => ipcRenderer.removeListener(IPC.PLAYER_AUDIO, handler);
  }, EVENT_COALESCE_INTERVALS.playerAudio),
  /**
   * Subscribes to player error notifications, pushed over `IPC.PLAYER_ERROR`
   * ('player-error'). The main process forwards the decoder's error message text.
   *
   * @param {(message: string) => void} cb - Callback invoked with the human-readable
   *   error message.
   * @returns {() => void} An unsubscribe function that removes the listener.
   */
  onPlayerError: (cb: (message: string) => void) => {
    const handler = (_event: IpcRendererEvent, message: unknown) => {
      if (!isString(message)) {
        logDroppedPayload({
          log,
          constant: LOG_EVENT_PAYLOAD_INVALID,
          summaryConstant: LOG_EVENT_PAYLOAD_INVALID_SUPPRESSED,
          channel: IPC.PLAYER_ERROR,
          observed: typeof message,
        });
        return;
      }
      cb(message);
    };
    ipcRenderer.on(IPC.PLAYER_ERROR, handler);
    return () => ipcRenderer.removeListener(IPC.PLAYER_ERROR, handler);
  },
  /**
   * Subscribes to the main process log stream, pushed over `IPC.LOG_MESSAGE`
   * ('log-message'). Each entry includes a timestamp, severity level, text, and source
   * (always 'main'; see `LogEntry` in src/shared/types.ts), enabling the renderer to
   * render a live log panel.
   *
   * @param {(entry: LogEntry) => void} cb - Callback invoked for each forwarded log entry.
   * @returns {() => void} An unsubscribe function that removes the listener.
   */
  onLogMessage: (cb: (entry: LogEntry) => void) => {
    const handler = (_event: IpcRendererEvent, entry: unknown) => {
      // The Logs page filters on level and renders source, so a payload missing either
      // produces a row the filter cannot classify.
      if (!isLogEntry(entry)) {
        logDroppedPayload({
          log,
          constant: LOG_EVENT_PAYLOAD_INVALID,
          summaryConstant: LOG_EVENT_PAYLOAD_INVALID_SUPPRESSED,
          channel: IPC.LOG_MESSAGE,
          observed: typeof entry,
        });
        return;
      }
      cb(entry);
    };
    ipcRenderer.on(IPC.LOG_MESSAGE, handler);
    return () => ipcRenderer.removeListener(IPC.LOG_MESSAGE, handler);
  },

  /**
   * Asks the main process to open the Logs page in a separate window.
   * Fire-and-forget: logs the call and sends `IPC.LOGS_WINDOW_OPEN`.
   * @returns {void}
   */
  openLogsWindow: () => {
    log.debug(LOG_LOGS_WINDOW_OPEN);
    ipcRenderer.send(IPC.LOGS_WINDOW_OPEN);
  },

  /**
   * Fetches the log history the main process has buffered.
   *
   * The main-process log hub keeps the entries it has distributed, so a
   * window that opens later can show what it missed. The entries carry the
   * hub's monotonic `seq`, which lets the caller order them and drop the ones
   * it already applied.
   *
   * @returns {Promise<LogEntry[]>} The buffered entries, oldest first.
   */
  logsGetHistory: () => {
    log.debug(LOG_LOGS_GET_HISTORY);
    return ipcRenderer.invoke(IPC.LOGS_HISTORY) as Promise<LogEntry[]>;
  },

  /**
   * Publishes renderer-produced log entries into the main-process log hub.
   *
   * Fire-and-forget: the entries are sent as one batch over
   * `IPC.LOGS_PUBLISH`, so a burst of console output costs one IPC message
   * rather than one per entry. The main process assigns the sequence numbers
   * and distributes them to the windows that show the log.
   *
   * @param {LogEntry[]} entries - The entries to publish.
   * @returns {void}
   */
  logsPublishEntries: (entries: LogEntry[]) => {
    const batch = Array.isArray(entries) ? entries : [];
    log.debug(LOG_LOGS_PUBLISH, batch.length);
    ipcRenderer.send(IPC.LOGS_PUBLISH, batch);
  },

  /**
   * Clears the shared log history in the main process.
   *
   * Fire-and-forget: the main process empties the hub and broadcasts
   * `IPC.LOGS_CLEARED`, so every Logs window drops the same entries. The
   * renderer also clears its local store immediately; the event keeps the
   * other windows in step.
   *
   * @returns {void}
   */
  logsClear: () => {
    log.debug(LOG_LOGS_CLEAR);
    ipcRenderer.send(IPC.LOGS_CLEAR);
  },

  /**
   * Subscribes to shared-log clear events pushed over `IPC.LOGS_CLEARED`.
   *
   * The event has no payload: receiving it means the hub history was emptied,
   * so the consumer should drop every entry it currently holds.
   *
   * @param {() => void} cb - Called after the shared log was cleared.
   * @returns {() => void} unsubscribe
   */
  onLogsCleared: (cb: () => void) => {
    const handler = () => cb();
    ipcRenderer.on(IPC.LOGS_CLEARED, handler);
    return () => ipcRenderer.removeListener(IPC.LOGS_CLEARED, handler);
  },

  /**
   * Subscribes to logs-window open/close state changes pushed over
   * `IPC.LOGS_WINDOW_STATE`.
   *
   * The payload is the id of the open detached window, or `null` when none is
   * open. A payload that is neither is not a state this main process could
   * have sent, so it is dropped rather than turned into a state of its own:
   * the drawer would then hide a navigation entry that is still there.
   *
   * @param {(open: boolean) => void} cb - Called with `true` while a detached
   *   Logs window is open.
   * @returns {() => void} unsubscribe
   */
  onLogsWindowState: (cb: (open: boolean) => void) => {
    const handler = (_event: IpcRendererEvent, payload: unknown) => {
      if (payload === null) {
        cb(false);
        return;
      }
      if (typeof payload === 'number' && Number.isInteger(payload) && payload > 0) {
        cb(true);
      }
    };
    ipcRenderer.on(IPC.LOGS_WINDOW_STATE, handler);
    return () => ipcRenderer.removeListener(IPC.LOGS_WINDOW_STATE, handler);
  },

  /**
   * Subscribes to the mutating-operation audit stream, pushed over
   * `IPC.AUDIT_ENTRY` ('audit-entry'). Each entry records the tool that ran,
   * its safety tier, a digest of its arguments, and whether it was accepted -
   * so the renderer can show an audit trail without any Electron in the MCP
   * server layer.
   *
   * @param {(entry: AuditEntry) => void} cb - Callback invoked for each audit entry.
   * @returns {() => void} An unsubscribe function that removes the listener.
   */
  onAuditEntry: (cb: (entry: AuditEntry) => void) => {
    const handler = (_event: IpcRendererEvent, entry: unknown) => {
      if (!isAuditEntry(entry)) {
        logDroppedPayload({
          log,
          constant: LOG_EVENT_PAYLOAD_INVALID,
          summaryConstant: LOG_EVENT_PAYLOAD_INVALID_SUPPRESSED,
          channel: IPC.AUDIT_ENTRY,
          observed: typeof entry,
        });
        return;
      }
      cb(entry);
    };
    ipcRenderer.on(IPC.AUDIT_ENTRY, handler);
    return () => ipcRenderer.removeListener(IPC.AUDIT_ENTRY, handler);
  },

  checkForUpdates: () => {
    log.debug(LOG_IPC_CHECK_FOR_UPDATES);
    return ipcRenderer.invoke(IPC.CHECK_FOR_UPDATES) as Promise<void>;
  },
  downloadUpdate: () => {
    log.debug(LOG_IPC_DOWNLOAD_UPDATE);
    return ipcRenderer.invoke(IPC.DOWNLOAD_UPDATE) as Promise<void>;
  },
  installUpdate: (installerPath: string) => {
    log.debug(LOG_IPC_INSTALL_UPDATE, installerPath);
    return ipcRenderer.invoke(IPC.INSTALL_UPDATE, installerPath) as Promise<void>;
  },
  cancelDownload: () => {
    log.debug(LOG_IPC_CANCEL_DOWNLOAD);
    return ipcRenderer.invoke(IPC.CANCEL_DOWNLOAD) as Promise<void>;
  },
  openReleaseNotes: (url: string) => {
    log.debug(LOG_UPDATER_OPEN_RELEASE_NOTES, url);
    return ipcRenderer.invoke(IPC.OPEN_RELEASE_NOTES, url) as Promise<void>;
  },
  scheduleInstallOnRestart: (installerPath: string, version: string) => {
    log.debug('scheduleInstallOnRestart:', installerPath, version);
    return ipcRenderer.invoke(IPC.SCHEDULE_RESTART_INSTALL, installerPath, version) as Promise<void>;
  },
  cancelRestartInstall: () => {
    log.debug('cancelRestartInstall');
    return ipcRenderer.invoke(IPC.CANCEL_RESTART_INSTALL) as Promise<void>;
  },
  getPendingInstall: () => {
    log.debug('getPendingInstall');
    return ipcRenderer.invoke(IPC.GET_PENDING_INSTALL) as Promise<PendingInstall | null>;
  },
  onUpdateAvailable: (cb: (info: UpdateInfo) => void) => {
    const handler = (_event: IpcRendererEvent, info: unknown) => {
      if (!isUpdateInfo(info)) {
        logDroppedPayload({
          log,
          constant: LOG_EVENT_PAYLOAD_INVALID,
          summaryConstant: LOG_EVENT_PAYLOAD_INVALID_SUPPRESSED,
          channel: IPC.UPDATE_AVAILABLE,
          observed: typeof info,
        });
        return;
      }
      cb(info);
    };
    ipcRenderer.on(IPC.UPDATE_AVAILABLE, handler);
    return () => ipcRenderer.removeListener(IPC.UPDATE_AVAILABLE, handler);
  },
  onUpdateNotAvailable: (cb: () => void) => {
    const handler = (_event: IpcRendererEvent) => {
      cb();
    };
    ipcRenderer.on(IPC.UPDATE_NOT_AVAILABLE, handler);
    return () => ipcRenderer.removeListener(IPC.UPDATE_NOT_AVAILABLE, handler);
  },
  onUpdateProgress: (cb: (progress: UpdateProgress) => void) => {
    const handler = (_event: IpcRendererEvent, progress: unknown) => {
      if (!isUpdateProgress(progress)) {
        logDroppedPayload({
          log,
          constant: LOG_EVENT_PAYLOAD_INVALID,
          summaryConstant: LOG_EVENT_PAYLOAD_INVALID_SUPPRESSED,
          channel: IPC.UPDATE_PROGRESS,
          observed: typeof progress,
        });
        return;
      }
      cb(progress);
    };
    ipcRenderer.on(IPC.UPDATE_PROGRESS, handler);
    return () => ipcRenderer.removeListener(IPC.UPDATE_PROGRESS, handler);
  },
  onUpdateDownloaded: (cb: (installerPath: string) => void) => {
    const handler = (_event: IpcRendererEvent, installerPath: unknown) => {
      if (!isString(installerPath)) {
        logDroppedPayload({
          log,
          constant: LOG_EVENT_PAYLOAD_INVALID,
          summaryConstant: LOG_EVENT_PAYLOAD_INVALID_SUPPRESSED,
          channel: IPC.UPDATE_DOWNLOADED,
          observed: typeof installerPath,
        });
        return;
      }
      cb(installerPath);
    };
    ipcRenderer.on(IPC.UPDATE_DOWNLOADED, handler);
    return () => ipcRenderer.removeListener(IPC.UPDATE_DOWNLOADED, handler);
  },
  onUpdateError: (cb: (message: string) => void) => {
    const handler = (_event: IpcRendererEvent, message: unknown) => {
      if (!isString(message)) {
        logDroppedPayload({
          log,
          constant: LOG_EVENT_PAYLOAD_INVALID,
          summaryConstant: LOG_EVENT_PAYLOAD_INVALID_SUPPRESSED,
          channel: IPC.UPDATE_ERROR,
          observed: typeof message,
        });
        return;
      }
      cb(message);
    };
    ipcRenderer.on(IPC.UPDATE_ERROR, handler);
    return () => ipcRenderer.removeListener(IPC.UPDATE_ERROR, handler);
  },
};

/**
 * Exposes the secure `api` surface to the renderer process as `window.electronAPI`.
 * `contextBridge` guarantees that the object crossing the context-isolation boundary
 * is a frozen, structured-cloneable snapshot of the API: functions and values are
 * copied, and the renderer cannot reach past them into the preload context or the
 * main process.
 */
contextBridge.exposeInMainWorld('electronAPI', api);
