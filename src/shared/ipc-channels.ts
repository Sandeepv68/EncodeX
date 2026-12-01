/**
 * @fileoverview IPC channel names used for inter-process communication.
 * Defines the canonical channel identifiers shared by the main process (ipcMain
 * handlers) and the renderer/preload layer (ipcRenderer invocations and event
 * subscriptions). Keeping them in one place prevents drift across the IPC boundary.
 */

/**
 * Inter-process communication channel names.
 * @const {Object} IPC
 * @property {string} SELECT_FILE - Open a single-file selection dialog.
 * @property {string} SELECT_FILES - Open a multi-file selection dialog.
 * @property {string} SELECT_FOLDER_FILES - Pick a source folder and return the
 *   media files it contains (recursively).
 * @property {string} SELECT_OUTPUT - Choose an output file location.
 * @property {string} SELECT_DIRECTORY - Choose an output directory.
 * @property {string} EXPAND_PATHS - Expand a mixed list of file/directory paths
 *   into the media files they contain.
 * @property {string} GET_MEDIA_INFO - Probe a media file for format and stream info.
 * @property {string} GET_IMAGE_INFO - Read image dimensions and format info.
 * @property {string} GET_IMAGE_PREVIEW - Generate a preview of an image.
 * @property {string} GET_IMAGE_FILE_INFO - Read image file size and dimensions.
 * @property {string} GET_VIDEO_PREVIEW - Extract a preview frame from a video.
 * @property {string} GET_CAPABILITIES - Enumerate encoder and hwaccel capabilities.
 * @property {string} GET_BMF_STATUS - Check whether the BMF CLI tools are on PATH.
 * @property {string} COPILOT_PLAN - Build a deterministic conversion plan for a
 *   goal against a folder of media files.
 * @property {string} CONVERT_FILE - Start a conversion job.
 * @property {string} CANCEL_CONVERSION - Cancel the active conversion.
 * @property {string} PAUSE_CONVERSION - Pause the active conversion.
 * @property {string} RESUME_CONVERSION - Resume a paused conversion.
 * @property {string} QUEUE_ADD - Add a job to the batch queue.
 * @property {string} QUEUE_REMOVE - Remove a job from the batch queue.
 * @property {string} QUEUE_LIST - List all batch queue jobs.
 * @property {string} QUEUE_GET_STATE - Read the queue's paused flag and concurrency.
 * @property {string} QUEUE_CANCEL_ALL - Cancel every queued and running job.
 * @property {string} QUEUE_CLEAR_COMPLETED - Remove every done and errored job.
 * @property {string} QUEUE_SET_CONCURRENCY - Set the number of jobs run in parallel.
 * @property {string} QUEUE_SET_WHEN_DONE - Set the power action to run when the queue drains.
 * @property {string} QUEUE_MOVE_TO - Reorder a queued job to a target position.
 * @property {string} QUEUE_UPDATE_OPTIONS - Replace the options (and optionally
 *   the output path) of a queued job. Payload: `{ id, options, output? }`.
 * @property {string} QUEUE_START - Start processing the queued jobs.
 * @property {string} QUEUE_PAUSE - Pause the queue and all active conversions.
 * @property {string} QUEUE_RESUME - Resume a paused queue and start queued jobs.
 * @property {string} QUEUE_EXPORT - Export the queue to a JSON file.
 * @property {string} QUEUE_IMPORT - Import a JSON queue file.
 * @property {string} MUX_QUEUE_ADD - Add a remux or demux job to the mux queue.
 *   Payload: `MuxQueueAddPayload`.
 * @property {string} MUX_QUEUE_REMOVE - Remove a job from the mux queue.
 * @property {string} MUX_QUEUE_LIST - List all mux queue jobs.
 * @property {string} MUX_QUEUE_GET_STATE - Read the mux queue's paused flag and concurrency.
 * @property {string} MUX_QUEUE_START - Start processing the mux queue's queued jobs.
 * @property {string} MUX_QUEUE_PAUSE - Pause the mux queue and all active mux jobs.
 * @property {string} MUX_QUEUE_RESUME - Resume a paused mux queue.
 * @property {string} MUX_QUEUE_CANCEL_ALL - Cancel every queued and running mux job.
 * @property {string} MUX_QUEUE_CLEAR_COMPLETED - Remove every done and errored mux job.
 * @property {string} MUX_QUEUE_SET_CONCURRENCY - Set how many mux jobs run in parallel.
 * @property {string} MUX_QUEUE_MOVE_TO - Reorder a queued mux job to a target position.
 * @property {string} MUX_QUEUE_ADDED - Notify that a job was added to the mux queue.
 * @property {string} MUX_QUEUE_REMOVED - Notify that a job was removed from the mux queue.
 * @property {string} MUX_QUEUE_STATUS_CHANGE - Notify of a mux queue job status change.
 * @property {string} MUX_QUEUE_PROGRESS - Push per-job mux queue progress updates.
 * @property {string} MUX_QUEUE_CANCELLED - Notify that the mux queue was cancelled.
 * @property {string} MUX_QUEUE_MOVED - Notify that a queued mux job was reordered.
 *   Payload: `{ id, toPosition }`.
 * @property {string} REVEAL_FILE - Reveal a file in the OS file manager.
 * @property {string} SET_LAUNCH_AT_LOGIN - Set whether the app launches at OS startup.
 * @property {string} OUTPUT_FOLDER_GET - Read the effective global output folder.
 * @property {string} OUTPUT_FOLDER_DEFAULT - Read the OS Videos folder.
 * @property {string} OUTPUT_FOLDER_SET - Persist the global output folder ('' = OS default).
 * @property {string} PLAYER_OPEN - Open a video in the player.
 * @property {string} PLAYER_SEEK - Seek the player to a timestamp.
 * @property {string} PLAYER_CLOSE - Close the player.
 * @property {string} PLAYER_GET_FRAME - Request a single decoded frame.
 * @property {string} PLAYER_AUDIO - Push decoded audio to the player.
 * @property {string} PLAYER_ERROR - Report a player error to the renderer.
 * @property {string} EXTRACT_WAVEFORM - Extract waveform data for a file.
 * @property {string} EXTRACT_THUMBNAILS - Extract a thumbnail strip for a file.
 * @property {string} WINDOW_MINIMIZE - Minimize the main window.
 * @property {string} WINDOW_MAXIMIZE_TOGGLE - Toggle the window maximize state.
 * @property {string} WINDOW_CLOSE - Close the main window.
 * @property {string} WINDOW_CLOSE_REQUESTED - Ask the renderer to verify active jobs before closing.
 * @property {string} WINDOW_CONFIRM_CLOSE - Confirm the close after active-job verification.
 * @property {string} TERMS_REJECT - Quit the app because the user rejected the terms.
 * @property {string} WINDOW_SET_ALWAYS_ON_TOP - Set the always-on-top window flag.
 * @property {string} WINDOW_MAXIMIZED_CHANGED - Notify that the maximize state changed.
 * @property {string} CONVERSION_PROGRESS - Push conversion progress updates.
 * @property {string} QUEUE_ADDED - Notify that a job was added to the queue.
 * @property {string} QUEUE_REMOVED - Notify that a job was removed from the queue.
 * @property {string} QUEUE_STATUS_CHANGE - Notify of a queue job status change.
 * @property {string} QUEUE_PROGRESS - Push per-job progress updates.
 * @property {string} QUEUE_CANCELLED - Notify that the queue was cancelled.
 * @property {string} QUEUE_MOVED - Notify that a queued job was reordered.
 *   Payload: `{ id, toPosition }` where `toPosition` is the job's new index
 *   within the QUEUED subsequence.
 * @property {string} PLAYER_FRAME - Push a decoded frame to the renderer player.
 * @property {string} LOG_MESSAGE - Forward a log entry to the renderer.
 * @property {string} AUDIT_ENTRY - Forward a mutating-operation audit record to the renderer.
 * @property {string} LOGS_WINDOW_OPEN - Ask the main process to open the detached Logs window.
 * @property {string} LOGS_WINDOW_STATE - Push the open/closed state of the detached Logs window.
 *   Payload: the id of the open window, or `null` when none is open.
 * @property {string} LOGS_HISTORY - Request the buffered log history from the main process.
 * @property {string} LOGS_PUBLISH - Publish a renderer log entry to the main process log hub.
 * @property {string} LOGS_CLEAR - Ask the main process to clear the shared log history.
 * @property {string} LOGS_CLEARED - Notify every window that the shared log history was cleared.
 * @property {string} CHECK_FOR_UPDATES - Start an update check.
 * @property {string} DOWNLOAD_UPDATE - Download the matched update asset.
 * @property {string} INSTALL_UPDATE - Launch the downloaded installer and quit.
 * @property {string} CANCEL_DOWNLOAD - Cancel an in-progress update download.
 * @property {string} OPEN_RELEASE_NOTES - Open the release page in the browser.
 * @property {string} SCHEDULE_RESTART_INSTALL - Persist a marker that installs
 *   the downloaded update on the next app restart.
 * @property {string} CANCEL_RESTART_INSTALL - Remove a pending restart-install marker.
 * @property {string} GET_PENDING_INSTALL - Read any pending restart-install marker.
 * @property {string} UPDATE_AVAILABLE - Notify that an update is available.
 * @property {string} UPDATE_NOT_AVAILABLE - Notify that the app is up to date.
 * @property {string} UPDATE_PROGRESS - Push update download progress.
 * @property {string} UPDATE_DOWNLOADED - Notify that the installer finished downloading.
 * @property {string} UPDATE_ERROR - Notify that an update operation failed.
 * @property {string} MONITORING_GET_STATE - Query the monitoring consent state from main.
 * @property {string} MONITORING_SET_ENABLED - Update the monitoring consent (user toggle).
 * @property {string} ANALYTICS_GET_STATE - Query the usage-analytics consent state from main.
 * @property {string} ANALYTICS_SET_ENABLED - Update the usage-analytics consent (user toggle).
 * @property {string} ANALYTICS_TRACK_EVENT - Relay a renderer analytics event to the active main backend.
 * @property {string} MCP_SETTINGS_GET - Query the embedded MCP server settings from main.
 * @property {string} MCP_SETTINGS_SET - Update the embedded MCP server settings (user toggle).
 * @property {string} MCP_UI_CALL_TOOL - Call an MCP tool on behalf of an in-app MCP App view.
 * @property {string} MCP_UI_LIST_VIEWS - List the MCP App views the in-app host can render.
 * @property {string} AI_SETTINGS_GET - Query the Copilot AI provider settings (key redacted).
 * @property {string} AI_SETTINGS_SET - Update the AI provider settings (key encrypted in main).
 * @property {string} AI_CONNECT_TEST - Test connectivity to the configured AI provider.
 * @property {string} AI_MODELS_LIST - List the models a provider's API reports (key never crosses IPC).
 * @property {string} AUTOMATION_LIST - List persisted automation definitions.
 * @property {string} AUTOMATION_GET - Read one persisted automation definition.
 * @property {string} AUTOMATION_SAVE - Create or update a persisted automation definition.
 * @property {string} AUTOMATION_DELETE - Delete a persisted automation definition.
 * @property {string} AUTOMATION_DUPLICATE - Duplicate a persisted automation definition.
 * @property {string} AUTOMATION_IMPORT - Import a portable automation JSON export.
 * @property {string} AUTOMATION_EXPORT - Export one automation definition to JSON.
 * @property {string} DEV_CAPTURE_SCREENSHOT - Dev-only: capture the window and save a PNG.
 */
export const IPC = {
  SELECT_FILE: 'select-file',
  SELECT_FILES: 'select-files',
  SELECT_FOLDER_FILES: 'select-folder-files',
  SELECT_OUTPUT: 'select-output',
  SELECT_DIRECTORY: 'select-directory',
  EXPAND_PATHS: 'expand-paths',
  GET_MEDIA_INFO: 'get-media-info',
  GET_IMAGE_INFO: 'get-image-info',
  GET_IMAGE_PREVIEW: 'get-image-preview',
  GET_IMAGE_FILE_INFO: 'get-image-file-info',
  GET_VIDEO_PREVIEW: 'get-video-preview',
  GET_CAPABILITIES: 'get-capabilities',
  GET_BMF_STATUS: 'get-bmf-status',
  COPILOT_PLAN: 'copilot-plan',
  CONVERT_FILE: 'convert-file',
  HISTORY_LIST: 'history-list',
  HISTORY_GET_THUMBNAIL: 'history-get-thumbnail',
  HISTORY_CLEAR: 'history-clear',
  HISTORY_REMOVE: 'history-remove',
  CANCEL_CONVERSION: 'cancel-conversion',
  PAUSE_CONVERSION: 'pause-conversion',
  RESUME_CONVERSION: 'resume-conversion',
  QUEUE_ADD: 'queue-add',
  QUEUE_REMOVE: 'queue-remove',
  QUEUE_LIST: 'queue-list',
  QUEUE_GET_STATE: 'queue-get-state',
  QUEUE_CANCEL_ALL: 'queue-cancel-all',
  QUEUE_CLEAR_COMPLETED: 'queue-clear-completed',
  QUEUE_SET_CONCURRENCY: 'queue-set-concurrency',
  QUEUE_SET_WHEN_DONE: 'queue-set-when-done',
  QUEUE_MOVE_TO: 'queue-move-to',
  QUEUE_UPDATE_OPTIONS: 'queue-update-options',
  QUEUE_START: 'queue-start',
  QUEUE_PAUSE: 'queue-pause',
  QUEUE_RESUME: 'queue-resume',
  QUEUE_EXPORT: 'queue-export',
  QUEUE_IMPORT: 'queue-import',
  MUX_QUEUE_ADD: 'mux-queue-add',
  MUX_QUEUE_REMOVE: 'mux-queue-remove',
  MUX_QUEUE_LIST: 'mux-queue-list',
  MUX_QUEUE_GET_STATE: 'mux-queue-get-state',
  MUX_QUEUE_START: 'mux-queue-start',
  MUX_QUEUE_PAUSE: 'mux-queue-pause',
  MUX_QUEUE_RESUME: 'mux-queue-resume',
  MUX_QUEUE_CANCEL_ALL: 'mux-queue-cancel-all',
  MUX_QUEUE_CLEAR_COMPLETED: 'mux-queue-clear-completed',
  MUX_QUEUE_SET_CONCURRENCY: 'mux-queue-set-concurrency',
  MUX_QUEUE_MOVE_TO: 'mux-queue-move-to',
  REVEAL_FILE: 'queue-reveal',
  SET_LAUNCH_AT_LOGIN: 'set-launch-at-login',
  OUTPUT_FOLDER_GET: 'output-folder-get',
  OUTPUT_FOLDER_DEFAULT: 'output-folder-default',
  OUTPUT_FOLDER_SET: 'output-folder-set',
  NOTIFICATIONS_GET_SETTINGS: 'notifications-get-settings',
  NOTIFICATIONS_SET_ENABLED: 'notifications-set-enabled',
  NOTIFICATIONS_CLICKED: 'notifications-clicked',
  PLAYER_OPEN: 'player-open',
  PLAYER_SEEK: 'player-seek',
  PLAYER_CLOSE: 'player-close',
  PLAYER_GET_FRAME: 'player-get-frame',
  PLAYER_AUDIO: 'player-audio',
  PLAYER_ERROR: 'player-error',
  EXTRACT_WAVEFORM: 'extract-waveform',
  EXTRACT_THUMBNAILS: 'extract-thumbnails',

  WINDOW_MINIMIZE: 'window-minimize',
  WINDOW_MAXIMIZE_TOGGLE: 'window-maximize-toggle',
  WINDOW_CLOSE: 'window-close',
  WINDOW_CLOSE_REQUESTED: 'window-close-requested',
  WINDOW_CONFIRM_CLOSE: 'window-confirm-close',
  TERMS_REJECT: 'terms-reject',
  WINDOW_SET_ALWAYS_ON_TOP: 'window-set-always-on-top',
  WINDOW_MAXIMIZED_CHANGED: 'window-maximized-changed',

  CONVERSION_PROGRESS: 'conversion-progress',
  QUEUE_ADDED: 'queue-added',
  QUEUE_REMOVED: 'queue-removed',
  QUEUE_STATUS_CHANGE: 'queue-status-change',
  QUEUE_PROGRESS: 'queue-progress',
  QUEUE_CANCELLED: 'queue-cancelled',
  QUEUE_MOVED: 'queue-moved',
  MUX_QUEUE_ADDED: 'mux-queue-added',
  MUX_QUEUE_REMOVED: 'mux-queue-removed',
  MUX_QUEUE_STATUS_CHANGE: 'mux-queue-status-change',
  MUX_QUEUE_PROGRESS: 'mux-queue-progress',
  MUX_QUEUE_CANCELLED: 'mux-queue-cancelled',
  MUX_QUEUE_MOVED: 'mux-queue-moved',
  PLAYER_FRAME: 'player-frame',
  LOG_MESSAGE: 'log-message',
  HISTORY_UPDATED: 'history-updated',
  AUDIT_ENTRY: 'audit-entry',
  LOGS_WINDOW_OPEN: 'logs-window-open',
  LOGS_WINDOW_STATE: 'logs-window-state',
  LOGS_HISTORY: 'logs-history',
  LOGS_PUBLISH: 'logs-publish',
  LOGS_CLEAR: 'logs-clear',
  LOGS_CLEARED: 'logs-cleared',

  CHECK_FOR_UPDATES: 'check-for-updates',
  DOWNLOAD_UPDATE: 'download-update',
  INSTALL_UPDATE: 'install-update',
  CANCEL_DOWNLOAD: 'cancel-download',
  OPEN_RELEASE_NOTES: 'open-release-notes',
  SCHEDULE_RESTART_INSTALL: 'schedule-install-on-restart',
  CANCEL_RESTART_INSTALL: 'cancel-install-on-restart',
  GET_PENDING_INSTALL: 'get-pending-install',
  UPDATE_AVAILABLE: 'update-available',
  UPDATE_NOT_AVAILABLE: 'update-not-available',
  UPDATE_PROGRESS: 'update-progress',
  UPDATE_DOWNLOADED: 'update-downloaded',
  UPDATE_ERROR: 'update-error',

  MONITORING_GET_STATE: 'monitoring-get-state',
  MONITORING_SET_ENABLED: 'monitoring-set-enabled',

  ANALYTICS_GET_STATE: 'analytics-get-state',
  ANALYTICS_SET_ENABLED: 'analytics-set-enabled',
  ANALYTICS_TRACK_EVENT: 'analytics-track-event',
  ANALYTICS_CAPTURE_EXCEPTION: 'analytics-capture-exception',
  /** Returns the public PostHog project token and host for survey rendering (CP5). Renderer-only, never a secret. */
  ANALYTICS_GET_POSTHOG_CONFIG: 'analytics-get-posthog-config',

  MCP_SETTINGS_GET: 'mcp-settings-get',
  MCP_SETTINGS_SET: 'mcp-settings-set',

  MCP_UI_CALL_TOOL: 'mcp-ui-call-tool',
  MCP_UI_LIST_VIEWS: 'mcp-ui-list-views',

  AI_SETTINGS_GET: 'ai-settings-get',
  AI_SETTINGS_SET: 'ai-settings-set',
  AI_SETTINGS_RESET: 'ai-settings-reset',
  AI_CONNECT_TEST: 'ai-connect-test',
  AI_MODELS_LIST: 'ai-models-list',

  AUTOMATION_LIST: 'automation-list',
  AUTOMATION_GET: 'automation-get',
  AUTOMATION_SAVE: 'automation-save',
  AUTOMATION_DELETE: 'automation-delete',
  AUTOMATION_DUPLICATE: 'automation-duplicate',
  AUTOMATION_IMPORT: 'automation-import',
  AUTOMATION_EXPORT: 'automation-export',
  /** Start executing an automation definition. */
  AUTOMATION_START: 'automation-start',
  /** Cancel an active automation run. */
  AUTOMATION_CANCEL: 'automation-cancel',
  /** Push automation run status changes to the renderer. */
  AUTOMATION_STATUS: 'automation-status',
  /** Push per-node automation progress updates to the renderer. */
  AUTOMATION_PROGRESS: 'automation-progress',
  /** Push generic automation lifecycle events to the renderer. */
  AUTOMATION_EVENT: 'automation-event',

  DEV_CAPTURE_SCREENSHOT: 'dev-capture-screenshot',
} as const;
