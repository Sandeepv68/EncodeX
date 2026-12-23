# Canales IPC y electronAPI

<!-- drift:ipc-channels=135 -->

Todos los nombres de canal están centralizados en `src/shared/ipc-channels.ts`.

## Peticiones (invoke desde el renderer)

| Canal                 | Argumentos                               | Devuelve                      |
| --------------------- | ---------------------------------------- | ----------------------------- |
| `select-file`         | `filters?`                               | `string \| null`              |
| `select-files`        | `filters?`                               | `string[]`                    |
| `select-folder-files` | —                                        | `string[]`                    |
| `select-output`       | —                                        | `string \| null`              |
| `select-directory`    | —                                        | `string \| null`              |
| `output-folder-get`   | —                                        | `string` (carpeta de salida global efectiva) |
| `output-folder-default` | —                                      | `string` (carpeta multimedia de la plataforma más `EncodeX`) |
| `output-folder-set`   | `folder` (`''` restaura el valor predeterminado) | `string` (carpeta saneada y persistente) |
| `expand-paths`        | `paths`                                  | `string[]`                    |
| `get-media-info`      | `filePath, transcoderType`               | `MediaInfo`                   |
| `get-image-info`      | `filePath`                               | `ImageExifData \| null`       |
| `get-image-preview`   | `filePath`                               | `string \| null` (data URL)   |
| `get-image-file-info` | `filePath`                               | `ImageFileInfo \| null`       |
| `get-video-preview`   | `filePath`                               | `string \| null` (data URL)   |
| `get-capabilities`    | —                                        | `EncoderCapabilities \| null` |
| `get-bmf-status`      | —                                        | `BmfStatus`                   |
| `copilot-plan`        | `CopilotPlanRequest`                     | `CopilotPlan`                 |
| `convert-file`        | `input, output, options, transcoderType` | `void`                        |
| `cancel-conversion`   | —                                        | `void`                        |
| `pause-conversion`    | —                                        | `void`                        |
| `resume-conversion`   | —                                        | `void`                        |
| `queue-add`           | `input, output, options, transcoder`     | `string` (id del trabajo)             |
| `queue-remove`        | `id`                                     | `void`                        |
| `queue-list`          | —                                        | `QueueJob[]`                  |
| `queue-get-state`     | —                                        | `{ paused, concurrency }`     |
| `queue-cancel-all`    | —                                        | `void`                        |
| `queue-clear-completed` | —                                      | `number` (cantidad eliminada)      |
| `queue-set-concurrency` | `concurrency`                           | `void`                        |
| `queue-set-when-done` | `config`                                 | `void`                        |
| `queue-move-to`       | `id, toPosition`                         | `boolean`                     |
| `queue-update-options` | `id, options, output?`                  | `boolean`                     |
| `queue-start`         | —                                        | `void`                        |
| `queue-pause`         | —                                        | `void`                        |
| `queue-resume`        | —                                        | `void`                        |
| `queue-export`        | —                                        | `number` (cantidad exportada)     |
| `queue-import`        | —                                        | `number` (cantidad importada)     |
| `queue-reveal`        | `filePath`                               | `void`                        |
| `set-launch-at-login` | `enabled`                                | `void`                        |
| `player-open`         | `filePath`                               | `number` (token de generación)   |
| `player-seek`         | `time`                                   | `number` (token de generación)   |
| `player-close`        | —                                        | `void`                        |
| `player-get-frame`    | —                                        | `PlayerFrame \| null`         |
| `extract-waveform`    | `filePath, duration`                     | `WaveformData \| null`        |
| `extract-thumbnails`  | `filePath, duration`                     | `ThumbnailStrip \| null`      |
| `check-for-updates`   | —                                        | `void`                        |
| `download-update`     | —                                        | `void`                        |
| `install-update`      | `installerPath`                          | `void`                        |
| `cancel-download`     | —                                        | `void`                        |
| `open-release-notes`  | `url`                                    | `void`                        |
| `schedule-install-on-restart` | `installerPath, version`         | `void`                        |
| `cancel-install-on-restart` | —                                  | `void`                        |
| `get-pending-install` | —                                        | `PendingInstall \| null`      |
| `analytics-get-state` | —                                        | `{ enabled, backend }`        |
| `analytics-set-enabled` | `enabled`                              | `{ enabled, backend }`        |
| `analytics-track-event`       | `event`                                          | `void`                                                       |
| `analytics-capture-exception` | `payload`                                        | `void`                                                       |
| `analytics-get-posthog-config` | —                                                | `{ projectToken?, host? }`                                   |
| `mcp-settings-get`    | —                                        | `McpSettings`                 |
| `mcp-settings-set`    | `settings`                               | `McpSettings`                 |
| `ai-settings-get`     | —                                        | `AiSettingsView`              |
| `ai-settings-set`     | `update`                                 | `AiSettingsView`              |
| `ai-connect-test`     | `candidate?`                             | `AiConnectTestResult`         |
| `ai-models-list`      | `candidate?`                             | `AiModelsListResult`          |
| `dev-capture-screenshot` | —                                     | `string` (ruta del PNG)       |
| `workflow-list`                | —                                                | `WorkflowDefinition[]`                                       |
| `workflow-get`                 | `id`                                             | `WorkflowDefinition \| null`                                 |
| `workflow-save`                | `definition`                                     | `WorkflowDefinition`                                         |
| `workflow-delete`              | `id`                                             | `boolean`                                                    |
| `workflow-duplicate`           | `{ id, name? }`                                  | `WorkflowDefinition \| null`                                 |
| `workflow-import`              | —                                                | `WorkflowDefinition \| null` (native dialog)                 |
| `workflow-export`              | `id`                                             | `string \| null` (path, native dialog)                       |
| `workflow-start`               | `WorkflowStartRequest`                           | `string` (run id)                                            |
| `workflow-cancel`              | `{ runId }`                                      | `boolean`                                                    |
| `logs-history`                 | —                                                | `LogEntry[]`                                                 |

## Send-only (renderer a main)

| Canal                      | Carga útil   |
| -------------------------- | --------- |
| `window-minimize`          | —         |
| `window-maximize-toggle`   | —         |
| `window-close`             | —         |
| `window-confirm-close`     | —         |
| `window-set-always-on-top` | `boolean` |
| `terms-reject`             | —         |
| `logs-window-open`         | —          |
| `logs-publish`             | `LogEntry[]` |
| `logs-clear`               | —          |

## Eventos (main a renderer)

| Canal                      | Carga útil                       |
| -------------------------- | ----------------------------- |
| `window-maximized-changed` | `boolean`                     |
| `window-close-requested`   | —                             |
| `conversion-progress`      | `{ input, output, progress }` |
| `queue-added`              | `QueueJob`                    |
| `queue-removed`            | `string` (id del trabajo)             |
| `queue-status-change`      | `QueueJob`                    |
| `queue-progress`           | `{ job, progress }`           |
| `queue-cancelled`          | —                             |
| `queue-moved`              | `{ id, toPosition }`          |
| `player-frame`             | `PlayerFrame`                 |
| `player-audio`             | `PlayerAudioChunk`            |
| `player-error`             | `string`                      |
| `log-message`              | `LogEntry`                    |
| `logs-window-state`        | `number \| null` (detached window id) |
| `logs-cleared`             | —                              |
| `workflow-status`          | `WorkflowProgressEvent`        |
| `workflow-progress`        | `WorkflowProgressEvent`        |
| `workflow-event`           | `WorkflowProgressEvent`        |
| `audit-entry`              | `AuditEntry`                  |
| `update-available`         | `UpdateInfo`                  |
| `update-not-available`     | —                             |
| `update-progress`          | `UpdateProgress`              |
| `update-downloaded`        | `string` (ruta del instalador)     |
| `update-error`             | `string` (mensaje de error)      |

## `window.electronAPI` (API contextBridge)

El script preload expone todo el IPC vía `window.electronAPI` (tipado en `src/renderer/electron-api.d.ts`):

### Métodos de invocación

- `getPathForFile(file) -> string`
- `selectFile(filters?) -> Promise<string | null>`
- `selectFiles(filters?) -> Promise<string[]>`
- `selectFolderFiles() -> Promise<FolderSelection>`
- `selectOutput() -> Promise<string | null>`
- `selectDirectory() -> Promise<string | null>`
- `expandPaths(paths) -> Promise<string[]>`
- `copilotPlan(request) -> Promise<CopilotPlan>`
- `getMediaInfo(filePath, transcoderType) -> Promise<MediaInfo>`
- `getImageInfo(filePath) -> Promise<ImageExifData | null>`
- `getImagePreview(filePath) -> Promise<string | null>`
- `getImageFileInfo(filePath) -> Promise<ImageFileInfo | null>`
- `getVideoPreview(filePath) -> Promise<string | null>`
- `getCapabilities() -> Promise<EncoderCapabilities | null>`
- `getBmfStatus() -> Promise<BmfStatus>`
- `convertFile(input, output, options, transcoderType) -> Promise<void>`
- `pauseConversion() -> Promise<void>`
- `resumeConversion() -> Promise<void>`
- `cancelConversion() -> Promise<void>`
- `queueAdd(input, output, options, transcoder) -> Promise<string>`
- `queueRemove(id) -> Promise<void>`
- `queueList() -> Promise<QueueJob[]>`
- `queueGetState() -> Promise<{ paused, concurrency }>`
- `queueCancelAll() -> Promise<void>`
- `queueClearCompleted() -> Promise<number>`
- `queueSetConcurrency(concurrency) -> Promise<void>`
- `queueSetWhenDone(config) -> Promise<void>`
- `queueMoveTo(id, toPosition) -> Promise<boolean>`
- `queueUpdateOptions(id, options, output?) -> Promise<boolean>`
- `queueStart() -> Promise<void>`
- `queuePause() -> Promise<void>`
- `queueResume() -> Promise<void>`
- `queueExport() -> Promise<number>`
- `queueImport() -> Promise<number>`
- `revealFile(filePath) -> Promise<void>`
- `setLaunchAtLogin(enabled) -> void`
- `playerOpen(filePath) -> Promise<number>` (token de generación)
- `playerSeek(time) -> Promise<number>` (token de generación)
- `playerClose() -> Promise<void>`
- `playerGetFrame() -> Promise<PlayerFrame | null>`
- `extractWaveform(filePath, duration) -> Promise<WaveformData | null>`
- `extractThumbnails(filePath, duration) -> Promise<ThumbnailStrip | null>`
- `windowMinimize() -> void`
- `windowMaximizeToggle() -> void`
- `windowClose() -> void`
- `windowCloseConfirmed() -> void`
- `windowSetAlwaysOnTop(flag) -> void`
- `checkForUpdates() -> Promise<void>`
- `downloadUpdate() -> Promise<void>`
- `installUpdate(installerPath) -> Promise<void>`
- `cancelDownload() -> Promise<void>`
- `openReleaseNotes(url) -> Promise<void>`
- `scheduleInstallOnRestart(installerPath, version) -> Promise<void>`
- `cancelRestartInstall() -> Promise<void>`
- `getPendingInstall() -> Promise<PendingInstall | null>`
- `rejectTerms() -> void`
- `analyticsGetState() -> Promise<{ enabled, backend }>`
- `analyticsSetEnabled(enabled) -> Promise<{ enabled, backend }>`
- `analyticsTrackEvent(event) -> Promise<void>`
- `analyticsCaptureException(payload) -> Promise<void>`
- `analyticsGetPosthogConfig() -> Promise<{ projectToken?, host? }>`
- `openLogsWindow() -> void`
- `logsGetHistory() -> Promise<LogEntry[]>`
- `logsPublishEntries(entries) -> void`
- `logsClear() -> void`
- `mcpGetSettings() -> Promise<McpSettings>`
- `mcpSetSettings(settings) -> Promise<McpSettings>`
- `aiGetSettings() -> Promise<AiSettingsView>`
- `aiSetSettings(update) -> Promise<AiSettingsView>`
- `aiConnectTest(candidate?) -> Promise<AiConnectTestResult>`
- `aiListModels(candidate?) -> Promise<AiModelsListResult>`
- `workflowList() -> Promise<WorkflowDefinition[]>`
- `workflowGet(id) -> Promise<WorkflowDefinition | null>`
- `workflowSave(definition) -> Promise<WorkflowDefinition>`
- `workflowDelete(id) -> Promise<boolean>`
- `workflowDuplicate({ id, name? }) -> Promise<WorkflowDefinition | null>`
- `workflowImport() -> Promise<WorkflowDefinition | null>`
- `workflowExport(id) -> Promise<string | null>`
- `workflowStart(request) -> Promise<string>`
- `workflowCancel(runId) -> Promise<boolean>`
- `captureDevScreenshot() -> Promise<string>`

### Listeners de eventos (cada uno devuelve una función de limpieza)

- `onWindowCloseRequested(cb) -> () => void`
- `onWindowMaximizedChange(cb) -> () => void`
- `onConversionProgress(cb) -> () => void`
- `onQueueAdded(cb) -> () => void`
- `onQueueRemoved(cb) -> () => void`
- `onQueueStatusChange(cb) -> () => void`
- `onQueueProgress(cb) -> () => void`
- `onQueueCancelled(cb) -> () => void`
- `onQueueMoved(cb) -> () => void`
- `onPlayerFrame(cb) -> () => void`
- `onPlayerAudio(cb) -> () => void`
- `onPlayerError(cb) -> () => void`
- `onLogMessage(cb) -> () => void`
- `onLogsWindowState(cb) -> () => void`
- `onLogsCleared(cb) -> () => void`
- `onWorkflowStatus(cb) -> () => void`
- `onWorkflowProgress(cb) -> () => void`
- `onWorkflowEvent(cb) -> () => void`
- `onAuditEntry(cb) -> () => void`
- `onUpdateAvailable(cb) -> () => void`
- `onUpdateNotAvailable(cb) -> () => void`
- `onUpdateProgress(cb) -> () => void`
- `onUpdateDownloaded(cb) -> () => void`
- `onUpdateError(cb) -> () => void`
