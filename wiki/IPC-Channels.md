# 🔌 IPC Channels

All channel names are centralized in `src/shared/ipc-channels.ts` (128 channels). <!-- drift:ipc-channels=135 --> The preload script (`src/preload/index.ts`) exposes everything through `window.electronAPI`.

## 📥 Requests (invoke from renderer)

| Channel               | Arguments                                | Returns                       |
| --------------------- | ---------------------------------------- | ----------------------------- |
| `select-file`         | `filters?`                               | `string \| null`              |
| `select-files`        | `filters?`                               | `string[]`                    |
| `select-folder-files` | —                                        | `string[]` (media files)      |
| `select-output`       | —                                        | `string \| null`              |
| `select-directory`    | —                                        | `string \| null`              |
| `output-folder-get`   | —                                        | `string`                      |
| `output-folder-default` | —                                      | `string`                      |
| `output-folder-set`   | `folder` (`''` restores the default)     | `string`                      |
| `expand-paths`        | `paths[]` (files + directories)          | `string[]` (media files)      |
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
| `queue-add`           | `input, output, options, transcoder`     | `string` (job id)             |
| `queue-remove`        | `id`                                     | `void`                        |
| `queue-list`          | —                                        | `QueueJob[]`                  |
| `queue-get-state`     | —                                        | `{ paused, concurrency }`     |
| `queue-cancel-all`    | —                                        | `void`                        |
| `queue-clear-completed` | —                                      | `number` (count removed)      |
| `queue-set-concurrency` | `concurrency`                           | `void`                        |
| `queue-set-when-done` | `config`                                 | `void`                        |
| `queue-move-to`       | `id, toPosition`                         | `boolean`                     |
| `queue-update-options` | `id, options, output?`                  | `boolean`                     |
| `queue-start`         | —                                        | `void`                        |
| `queue-pause`         | —                                        | `void`                        |
| `queue-resume`        | —                                        | `void`                        |
| `queue-export`        | —                                        | `number` (count exported)     |
| `queue-import`        | —                                        | `number` (count imported)     |
| `mux-queue-add`       | `MuxQueueAddPayload`                     | `string` (job id)             |
| `mux-queue-remove`    | `id`                                     | `void`                        |
| `mux-queue-list`      | —                                        | `MuxQueueJob[]`               |
| `mux-queue-get-state` | —                                        | `{ paused, concurrency }`     |
| `mux-queue-start`     | —                                        | `void`                        |
| `mux-queue-pause`     | —                                        | `void`                        |
| `mux-queue-resume`    | —                                        | `void`                        |
| `mux-queue-cancel-all` | —                                       | `void`                        |
| `mux-queue-clear-completed` | —                                   | `number` (count removed)      |
| `mux-queue-set-concurrency` | `concurrency`                       | `void`                        |
| `mux-queue-move-to`   | `id, toPosition`                         | `boolean`                     |
| `queue-reveal`        | `filePath`                               | `void`                        |
| `set-launch-at-login` | `enabled`                                | `void`                        |
| `notifications-get-settings` | —                                 | `DesktopNotificationsSettings` |
| `notifications-set-enabled` | `enabled`                          | `DesktopNotificationsSettings` |
| `player-open`         | `filePath`                               | `number` (generation token)   |
| `player-seek`         | `time`                                   | `number` (generation token)   |
| `player-close`        | —                                        | `void`                        |
| `player-get-frame`    | —                                        | `PlayerFrame \| null`         |
| `extract-waveform`    | `filePath, duration`                     | `WaveformData \| null`        |
| `extract-thumbnails`  | `filePath, duration`                     | `ThumbnailStrip \| null`      |
| `check-for-updates`   | —                                        | `void`                        |
| `download-update`     | —                                        | `void`                        |
| `install-update`      | `installerPath`                          | `void`                        |
| `cancel-download`     | —                                        | `void`                        |
| `open-release-notes`  | `url`                                    | `void`                        |
| `schedule-install-on-restart` | `installerPath, version`          | `void`                        |
| `cancel-install-on-restart` | —                                  | `void`                        |
| `get-pending-install` | —                                        | `PendingInstall \| null`      |
| `monitoring-get-state` | —                                       | `{ enabled, backend }`        |
| `monitoring-set-enabled` | `enabled`                              | `{ enabled, backend }`        |
| `analytics-get-state` | —                                        | `{ enabled, backend }`        |
| `analytics-set-enabled` | `enabled`                              | `{ enabled, backend }`        |
| `analytics-track-event` | `event`                                | `void`                        |
| `analytics-get-posthog-config` | —                                | `{ projectToken?, host? }`    |
| `mcp-settings-get`    | —                                        | `McpSettings`                 |
| `mcp-settings-set`    | `settings`                               | `McpSettings` (sanitized)     |
| `mcp-ui-call-tool`    | `{ name?, args? }`                       | `unknown`                     |
| `mcp-ui-list-views`   | —                                        | `Array<{ viewId, uri, title }>` |
| `ai-settings-get`     | —                                        | `AiSettingsView` (key redacted) |
| `ai-settings-set`     | `AiSettingsUpdate`                       | `AiSettingsView` (sanitized)  |
| `ai-connect-test`     | `candidate?`                             | `AiConnectTestResult`         |
| `ai-models-list`      | `candidate?`                             | `AiModelsListResult`          |
| `automation-list`     | —                                        | `AutomationDefinition[]`      |
| `automation-get`      | `id`                                     | `AutomationDefinition \| null` |
| `automation-save`     | `definition`                             | `AutomationDefinition`        |
| `automation-delete`   | `id`                                     | `boolean`                     |
| `automation-duplicate` | `{ id, name? }`                         | `AutomationDefinition \| null` |
| `automation-import`   | —                                        | `AutomationDefinition \| null` (native dialog) |
| `automation-export`   | `id`                                     | `string \| null` (path, native dialog) |
| `automation-start`    | `AutomationStartRequest`                 | `string` (run id)                      |
| `automation-cancel`   | `{ runId }`                              | `boolean`                              |
| `dev-capture-screenshot` | —                                     | `string` (dev-mode only PNG path) |
| `logs-history`         | —                                        | `LogEntry[]` (buffered history) |

## 📤 Send-only (renderer to main)

| Channel                    | Payload   |
| -------------------------- | --------- |
| `window-minimize`          | —         |
| `window-maximize-toggle`   | —         |
| `window-close`             | —         |
| `window-confirm-close`     | —         |
| `window-set-always-on-top` | `boolean` |
| `terms-reject`             | —         |
| `logs-window-open`         | -         |
| `logs-publish`             | `LogEntry[]` |
| `logs-clear`               | —            |

## 📡 Events (main to renderer)

| Channel                    | Payload                       |
| -------------------------- | ----------------------------- |
| `window-maximized-changed` | `boolean`                     |
| `window-close-requested`   | —                             |
| `conversion-progress`      | `{ input, output, progress }` |
| `queue-added`              | `QueueJob`                    |
| `queue-removed`            | `string` (job id)             |
| `queue-status-change`      | `QueueJob`                    |
| `queue-progress`           | `{ job, progress }`           |
| `queue-cancelled`          | —                             |
| `queue-moved`              | `{ id, toPosition }`          |
| `mux-queue-added`          | `MuxQueueJob`                 |
| `mux-queue-removed`        | `string` (job id)             |
| `mux-queue-status-change`  | `MuxQueueJob`                 |
| `mux-queue-progress`       | `{ job, progress }`           |
| `mux-queue-cancelled`      | —                             |
| `mux-queue-moved`          | `{ id, toPosition }`          |
| `player-frame`             | `PlayerFrame`                 |
| `player-audio`             | `PlayerAudioChunk`            |
| `player-error`             | `string`                      |
| `log-message`              | `LogEntry`                    |
| `update-available`         | `UpdateInfo`                  |
| `update-not-available`     | —                             |
| `update-progress`          | `UpdateProgress`              |
| `update-downloaded`        | `string` (installer path)     |
| `update-error`             | `string` (error message)      |
| `audit-entry`              | `AuditEntry`                  |
| `automation-status`        | `AutomationProgressEvent`     |
| `automation-progress`      | `AutomationProgressEvent`     |
| `automation-event`         | `AutomationProgressEvent`     |
| `logs-window-state`        | `number \| null` (detached window id, `null` when closed) |
| `logs-cleared`             | —                             |
| `notifications-clicked`    | `{ target }`                  |

## 🧩 `window.electronAPI` (contextBridge API)

The preload script exposes all IPC via `window.electronAPI` (typed in `src/renderer/electron-api.d.ts`).

### Invocation methods

- `getPathForFile(file)` — resolve dropped `File` to absolute path
- `selectFile(filters?)` — open file dialog, return path
- `selectFiles(filters?)` — open multi-file dialog, return paths
- `selectFolderFiles()` — pick a source folder, return the folder and its media files (recursive)
- `selectOutput()` — open save dialog
- `selectDirectory()` — open directory picker
- `expandPaths(paths)` — expand a mixed list of files/directories into media files
- `getMediaInfo(filePath, transcoderType)` — probe media file
- `getImageInfo(filePath)` — get EXIF + histograms
- `getImagePreview(filePath)` — downscale preview
- `getImageFileInfo(filePath)` — dimensions + size
- `getVideoPreview(filePath)` — single-frame thumbnail
- `getCapabilities()` — probe available encoders
- `getBmfStatus()` — check whether the BMF CLI tools are on `PATH`
- `copilotPlan(request)` — build a deterministic conversion plan for the given inputs and goal
- `convertFile(input, output, options, transcoderType)` — start conversion
- `pauseConversion()` / `resumeConversion()` / `cancelConversion()`
- `queueAdd(...)` / `queueRemove(id)` / `queueList()` / `queueCancelAll()`
- `queueGetState()` / `queueClearCompleted()` / `queueSetConcurrency(n)`
- `queueSetWhenDone(config)` / `queueMoveTo(id, pos)` / `queueUpdateOptions(id, opts)`
- `queueStart()` / `queuePause()` / `queueResume()`
- `queueExport()` / `queueImport()`
- `muxQueueAdd(payload)` / `muxQueueRemove(id)` / `muxQueueList()` / `muxQueueCancelAll()`
- `muxQueueGetState()` / `muxQueueClearCompleted()` / `muxQueueSetConcurrency(n)`
- `muxQueueStart()` / `muxQueuePause()` / `muxQueueResume()`
- `muxQueueMoveTo(id, pos)` — reorder a queued remux/demux job
- `revealFile(filePath)` — open in system file manager (channel `queue-reveal`)
- `setLaunchAtLogin(enabled)` — toggle launch at login
- `notificationsGetSettings()` / `notificationsSetEnabled(enabled)` — query/toggle desktop notifications
- `playerOpen(filePath)` / `playerSeek(time)` / `playerClose()` / `playerGetFrame()`
- `extractWaveform(filePath, duration)` / `extractThumbnails(filePath, duration)`
- `windowMinimize()` / `windowMaximizeToggle()` / `windowClose()` / `windowCloseConfirmed()`
- `windowSetAlwaysOnTop(flag)`
- `rejectTerms()` — quit the app (used when the terms gate is declined; bypasses close confirmation)
- `monitoringGetState()` / `monitoringSetEnabled(enabled)` — query/toggle error-monitoring consent
- `analyticsGetState()` / `analyticsSetEnabled(enabled)` — query/toggle usage analytics
- `analyticsTrackEvent(event)` / `analyticsGetPosthogConfig()` — relay renderer analytics and read the public PostHog config
- `mcpGetSettings()` / `mcpSetSettings(settings)` — read/update embedded MCP server settings
- `mcpUiCallTool({ name, args })` / `mcpUiListViews()` — in-app MCP App view bridge
- `aiGetSettings()` / `aiSetSettings(update)` / `aiConnectTest(candidate?)` / `aiListModels(candidate?)` — read/update and probe the Copilot AI provider
- `automationList()` / `automationGet(id)` / `automationSave(definition)` / `automationDelete(id)` / `automationDuplicate({ id, name? })` / `automationImport()` / `automationExport(id)` — manage the persisted automation library
- `automationStart(request)` / `automationCancel(runId)` — start a compiled pipeline or cancel an active run
- `captureDevScreenshot()` — save a PNG of the window (dev mode only; rejects otherwise)
- `checkForUpdates()` / `downloadUpdate()` / `installUpdate(path)` / `cancelDownload()` / `openReleaseNotes(url)`
- `scheduleInstallOnRestart(path, version)` / `cancelRestartInstall()` / `getPendingInstall()` — manage a deferred update install
- `openLogsWindow()` — open the Logs page in its own window
- `logsGetHistory()` — the buffered log history the main process holds
- `logsPublishEntries(entries)` — publish renderer log entries into the shared log hub
- `logsClear()` — clear the shared log history in every window

### Event listeners (each returns a cleanup function)

- `onWindowCloseRequested(cb)`
- `onWindowMaximizedChange(cb)`
- `onConversionProgress(cb)`
- `onQueueAdded(cb)` / `onQueueRemoved(cb)` / `onQueueStatusChange(cb)` / `onQueueProgress(cb)` / `onQueueCancelled(cb)` / `onQueueMoved(cb)`
- `onMuxQueueAdded(cb)` / `onMuxQueueRemoved(cb)` / `onMuxQueueStatusChange(cb)` / `onMuxQueueProgress(cb)` / `onMuxQueueCancelled(cb)` / `onMuxQueueMoved(cb)`
- `onPlayerFrame(cb)` / `onPlayerAudio(cb)` / `onPlayerError(cb)`
- `onLogMessage(cb)`
- `onUpdateAvailable(cb)` / `onUpdateNotAvailable(cb)` / `onUpdateProgress(cb)` / `onUpdateDownloaded(cb)` / `onUpdateError(cb)`
- `onAuditEntry(cb)` — mutating-operation audit stream
- `onAutomationStatus(cb)` / `onAutomationProgress(cb)` / `onAutomationEvent(cb)` — run/node status and progress
- `onLogsWindowState(cb)` — detached Logs window id or `null`
- `onLogsCleared(cb)` — shared log history was cleared
- `onNotificationClicked(cb)` — notification click with its `target`
